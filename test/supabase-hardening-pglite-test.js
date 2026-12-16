"use strict";

// Isolated PostgreSQL-engine preflight for the hardening migration.
// This uses PGlite, not a Supabase project: auth.uid() and Supabase roles are
// local test shims, and no production data or credentials are loaded.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { PGlite } = require("@electric-sql/pglite");

const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const baseSchema = read("supabase/schema.sql").replace(
  /create extension if not exists "pgcrypto";\s*/i,
  ""
);
const adminSchema = read("supabase/admin-sync.sql");
const hardening = read("supabase/security-hardening.sql");
const ids = {
  schoolOne: "10000000-0000-0000-0000-000000000001",
  schoolTwo: "10000000-0000-0000-0000-000000000002",
  teacher:   "20000000-0000-0000-0000-000000000001",
  head:      "20000000-0000-0000-0000-000000000002",
  other:     "20000000-0000-0000-0000-000000000003",
  platform:  "20000000-0000-0000-0000-000000000004",
  classOne:  "30000000-0000-0000-0000-000000000001",
  classTwo:  "30000000-0000-0000-0000-000000000002"
};

let checks = 0;
function check(name, actual, expected){
  assert.deepStrictEqual(actual, expected, name);
  checks++;
}
function ok(name, condition){
  assert.ok(condition, name);
  checks++;
}

const db = new PGlite();

async function asRole(role, userId, callback){
  assert.ok(["anon", "authenticated"].includes(role), "test role is allowlisted");
  await db.query("begin");
  try{
    await db.query(`set local role ${role}`);
    if (userId){
      await db.query("select set_config('request.jwt.claim.sub', $1, true)", [userId]);
    }
    return await callback();
  }finally{
    await db.query("rollback");
  }
}

async function expectPgError(role, userId, sql, pattern, message){
  let caught = null;
  await asRole(role, userId, async()=>{
    try{ await db.query(sql); }
    catch(error){ caught = error; }
  });
  ok(message, !!caught);
  assert.match(caught.message, pattern, message);
  checks++;
}

async function bootstrap(){
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid
      language sql stable
      as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated, service_role;
    grant execute on function auth.uid() to public;
  `);

  // PGlite does not bundle pgcrypto; modern PostgreSQL exposes gen_random_uuid()
  // in pg_catalog, so omit only the extension installation in this disposable DB.
  await db.exec(baseSchema);
  await db.exec(adminSchema);

  // Recreate the audited live privilege/policy state to make the test meaningful:
  // broad API grants, PUBLIC helper execution, self-updatable teacher columns,
  // the missing class INSERT role check, and an owner-bypass report view.
  await db.exec(`
    grant all privileges on all tables in schema public to anon, authenticated;
    grant all privileges on all sequences in schema public to anon, authenticated;
    grant execute on all functions in schema public to public;
    grant update on table public.teachers to anon, authenticated;
    alter function public.my_school_id() set search_path = public;
    alter function public.is_head_or_admin() set search_path = public;
    alter function public.is_admin() set search_path = public;
    alter function public.class_info(text) set search_path = public;
    alter function public.submit_progress(text,text,text,text,text,integer,integer,integer,integer,integer,text,jsonb)
      set search_path = public;
    alter function public.track_event(text,text,text,jsonb) set search_path = public;
    alter view public.v_laporan_bulanan set (security_invoker = false);
    drop policy if exists p_class_write on public.classes;
    create policy p_class_write on public.classes
      for all to authenticated
      using (school_id = public.my_school_id() and public.is_head_or_admin())
      with check (school_id = public.my_school_id());
  `);

  const before = await db.query(`
    select has_table_privilege('anon', 'public.v_laporan_bulanan', 'select') as anon_report,
           has_column_privilege('authenticated', 'public.teachers', 'role', 'update') as teacher_role_update,
           has_function_privilege('anon', 'public.my_school_id()', 'execute') as anon_helper
  `);
  check("fixture reproduces the known anonymous report grant", before.rows[0].anon_report, true);
  check("fixture reproduces the known teacher role-column grant", before.rows[0].teacher_role_update, true);
  check("fixture reproduces PUBLIC helper execution", before.rows[0].anon_helper, true);
}

async function seedDummyRows(){
  await db.exec(`
    insert into auth.users (id) values
      ('${ids.teacher}'), ('${ids.head}'), ('${ids.other}'), ('${ids.platform}');

    insert into public.schools (id, name, city, plan, max_students, is_active) values
      ('${ids.schoolOne}', 'Staging School One', 'Test City', 'trial', 30, true),
      ('${ids.schoolTwo}', 'Staging School Two', 'Test City', 'trial', 30, true);

    insert into public.teachers (id, school_id, full_name, role) values
      ('${ids.teacher}', '${ids.schoolOne}', 'Test Teacher', 'teacher'),
      ('${ids.head}', '${ids.schoolOne}', 'Test Head', 'head'),
      ('${ids.other}', '${ids.schoolTwo}', 'Other Teacher', 'teacher');

    insert into public.classes (id, school_id, teacher_id, name, academic_year, join_code) values
      ('${ids.classOne}', '${ids.schoolOne}', '${ids.teacher}', 'Test Class One', '2026/2027', 'A1B2C3'),
      ('${ids.classTwo}', '${ids.schoolTwo}', '${ids.other}', 'Test Class Two', '2026/2027', 'D4E5F6');

    insert into public.admins (user_id, nama) values ('${ids.platform}', 'Staging Admin');
    insert into public.admin_sekolah (id, nama, tahap, siswa) values ('staging-one', 'Staging School One', 'aktif', 1);
    insert into public.admin_pengumuman (id, teks, aktif) values
      ('active-notice', 'Public staging notice', true),
      ('inactive-notice', 'Private inactive notice', false);
  `);
}

async function run(){
  try{
    await bootstrap();
    await db.exec(hardening);
    await seedDummyRows();

    const grants = await db.query(`
      select
        has_table_privilege('anon', 'public.v_laporan_bulanan', 'select') as anon_report,
        has_table_privilege('anon', 'public.v_class_overview', 'select') as anon_class_view,
        has_table_privilege('anon', 'public.admin_sekolah', 'select') as anon_admin_table,
        has_table_privilege('anon', 'public.classes', 'select') as anon_classes,
        has_table_privilege('authenticated', 'public.classes', 'insert') as auth_class_insert,
        has_column_privilege('authenticated', 'public.teachers', 'role', 'update') as auth_role_update,
        has_column_privilege('authenticated', 'public.teachers', 'school_id', 'update') as auth_school_update,
        has_column_privilege('authenticated', 'public.teachers', 'full_name', 'update') as auth_name_update,
        has_function_privilege('anon', 'public.my_school_id()', 'execute') as anon_school_helper,
        has_function_privilege('authenticated', 'public.my_school_id()', 'execute') as auth_school_helper,
        has_function_privilege('anon', 'public.class_info(text)', 'execute') as anon_class_rpc,
        has_function_privilege('anon', 'public.submit_progress(text,text,text,text,text,integer,integer,integer,integer,integer,text,jsonb)', 'execute') as anon_progress_rpc,
        has_function_privilege('anon', 'public.track_event(text,text,text,jsonb)', 'execute') as anon_event_rpc
    `);
    check("anonymous access to reports/views/admin/business tables is revoked", grants.rows[0], {
      anon_report:false,
      anon_class_view:false,
      anon_admin_table:false,
      anon_classes:false,
      auth_class_insert:true,
      auth_role_update:false,
      auth_school_update:false,
      auth_name_update:true,
      anon_school_helper:false,
      auth_school_helper:true,
      anon_class_rpc:true,
      anon_progress_rpc:true,
      anon_event_rpc:true
    });

    const view = await db.query(`
      select c.relname, c.reloptions
      from pg_class c join pg_namespace n on n.oid=c.relnamespace
      where n.nspname='public' and c.relname in (
        'v_laporan_bulanan','v_class_overview','v_student_progress','v_skill_mastery'
      ) order by c.relname
    `);
    check("all four views use security_invoker", view.rows.map(row=>[row.relname, row.reloptions]), [
      ["v_class_overview", ["security_invoker=true"]],
      ["v_laporan_bulanan", ["security_invoker=true"]],
      ["v_skill_mastery", ["security_invoker=true"]],
      ["v_student_progress", ["security_invoker=true"]]
    ]);

    const classPolicy = await db.query(`
      select with_check from pg_policies
      where schemaname='public' and tablename='classes' and policyname='p_class_write'
    `);
    ok("class policy WITH CHECK enforces head/admin", /is_head_or_admin\(\)/i.test(classPolicy.rows[0].with_check));

    const announcements = await asRole("anon", null, async()=>
      db.query("select id from public.admin_pengumuman order by id")
    );
    check("anon reads active announcements only", announcements.rows.map(row=>row.id), ["active-notice"]);

    const classInfo = await asRole("anon", null, async()=>
      db.query("select * from public.class_info($1)", ["A1B2C3"])
    );
    check("anonymous class_info RPC still returns the intended class summary", classInfo.rows.map(row=>({
      class_name:row.class_name,
      school_name:row.school_name,
      students:Number(row.students),
      license_active:row.license_active
    })), [{
      class_name:"Test Class One",
      school_name:"Staging School One",
      students:0,
      license_active:true
    }]);

    const progress = await asRole("anon", null, async()=>db.query(`
      select public.submit_progress(
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb
      ) as result
    `, [
      "A1B2C3", "Murid Satu", "🐰", "device-local-1", "count",
      1, 2, 1, 1, 20, "id",
      JSON.stringify([{skill:"count", attempts:2, correct:1}])
    ]));
    check("valid anonymous progress submission succeeds", progress.rows[0].result.ok, true);

    await asRole("anon", null, async()=>db.query(`
      select public.track_event('device-local-1', 'level_start', 'count',
        '{"island":"count","level":1}'::jsonb)
    `));
    checks++;
    await expectPgError("anon", null, `
      select public.track_event('device-local-1', 'level_start', 'count',
        '{"email":"not-allowed"}'::jsonb)
    `, /invalid telemetry field/i, "telemetry rejects fields outside its privacy allowlist");
    await expectPgError("anon", null,
      "select * from public.v_laporan_bulanan",
      /permission denied|privilege/i,
      "anonymous SELECT on the internal report is rejected");

    const teacherClasses = await asRole("authenticated", ids.teacher, async()=>
      db.query("select join_code from public.classes order by join_code")
    );
    check("school teacher reads only classes in their own school", teacherClasses.rows.map(row=>row.join_code), ["A1B2C3"]);

    const helper = await asRole("authenticated", ids.teacher, async()=>
      db.query("select public.my_school_id() as school_id, public.is_head_or_admin() as can_manage_classes")
    );
    check("authenticated helper context is bound to the JWT subject", helper.rows[0], {
      school_id:ids.schoolOne,
      can_manage_classes:false
    });

    await expectPgError("authenticated", ids.teacher, `
      insert into public.classes (school_id, teacher_id, name, academic_year, join_code)
      values ('${ids.schoolOne}', '${ids.teacher}', 'Unauthorized class', '2026/2027', 'BAD001')
    `, /row-level security|permission denied/i, "ordinary teacher cannot create a class");
    await expectPgError("authenticated", ids.teacher, `
      update public.teachers set role='head' where id='${ids.teacher}'
    `, /permission denied/i, "ordinary teacher cannot elevate their role");

    const profileUpdate = await asRole("authenticated", ids.teacher, async()=>
      db.query(`update public.teachers set full_name='Updated Test Teacher' where id='${ids.teacher}' returning full_name`)
    );
    check("teacher may update only their display name", profileUpdate.rows[0].full_name, "Updated Test Teacher");

    const headClass = await asRole("authenticated", ids.head, async()=>db.query(`
      insert into public.classes (school_id, teacher_id, name, academic_year, join_code)
      values ('${ids.schoolOne}', '${ids.head}', 'Authorized head class', '2026/2027', 'HEAD01')
      returning join_code
    `));
    check("school head can create a class", headClass.rows[0].join_code, "HEAD01");

    const nonAdminRows = await asRole("authenticated", ids.teacher, async()=>
      db.query("select id from public.admin_sekolah")
    );
    check("ordinary school teacher cannot read admin business data", nonAdminRows.rows, []);

    const adminRows = await asRole("authenticated", ids.platform, async()=>
      db.query("select id from public.admin_sekolah")
    );
    check("authenticated admin can read admin business data", adminRows.rows.map(row=>row.id), ["staging-one"]);

    const report = await asRole("authenticated", ids.platform, async()=>
      db.query("select sekolah_total, sekolah_aktif from public.v_laporan_bulanan")
    );
    check("authenticated admin can read the invoker-protected aggregate report", report.rows[0], {
      sekolah_total:1,
      sekolah_aktif:1
    });

    console.log(`supabase-hardening-pglite-test: ${checks} checks passed in isolated PostgreSQL ${ (await db.query("select current_setting('server_version') as v")).rows[0].v }; NOT a Supabase staging deployment`);
  }finally{
    await db.close();
  }
}

run().catch(error=>{
  console.error(error);
  process.exitCode = 1;
});
