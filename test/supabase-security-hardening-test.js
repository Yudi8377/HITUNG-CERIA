"use strict";

const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const sql = read("supabase/security-hardening.sql");
const schema = read("supabase/schema.sql");
const adminSchema = read("supabase/admin-sync.sql");
const installer = read("supabase/PASANG-SUPABASE.sql");
const app = read("app/js/supabase.js");
const game = read("app/js/game.js");

assert.match(sql, /\bbegin;[\s\S]*\bcommit;\s*$/i,
  "hardening runs atomically and commits only after every guard succeeds");
assert.match(sql, /current_setting\('server_version_num'\)::integer < 150000/i,
  "security_invoker view support is checked before changing live objects");
assert.match(sql, /pg_catalog\.to_regclass[\s\S]*Required object % is missing/i,
  "the migration fails closed when its reviewed baseline is incomplete");

for (const table of [
  "schools", "teachers", "classes", "students", "level_results", "skill_mastery",
  "license_keys", "app_events", "admin_sekolah", "admin_paket", "admin_langganan",
  "admin_tiket", "admin_pengumuman", "admin_audit", "admins"
]){
  assert.match(sql, new RegExp(`public\\.${table}\\b`, "i"), `${table} is explicitly considered`);
}
assert.match(sql, /revoke all on table[\s\S]*public\.schools[\s\S]*public\.app_events[\s\S]*from public, anon, authenticated/i,
  "public and anonymous grants are removed from school business tables");
assert.match(sql, /grant update \(full_name\) on table public\.teachers to authenticated/i,
  "teachers retain only the intended self-service profile field");
assert.match(sql, /revoke update \(id, school_id, full_name, role, created_at\)[\s\S]*public\.teachers from public, anon, authenticated/i,
  "legacy column-level teacher UPDATE grants are cleared before re-granting full_name");
assert.match(sql, /create policy p_teacher_self[\s\S]*using \(id = auth\.uid\(\)\)[\s\S]*with check \(id = auth\.uid\(\)\)/i,
  "teacher self-update remains scoped to the authenticated row");
assert.match(sql, /create policy p_class_write[\s\S]*using \(school_id = public\.my_school_id\(\) and public\.is_head_or_admin\(\)\)[\s\S]*with check \(school_id = public\.my_school_id\(\) and public\.is_head_or_admin\(\)\)/i,
  "class mutations require the same-school head/admin role on both old and new rows");

for (const functionName of ["my_school_id", "is_head_or_admin", "is_admin", "class_info", "submit_progress", "track_event"]){
  const escaped = functionName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const start = new RegExp(`create or replace function public\\.${escaped}\\([\\s\\S]*?\\$\\$;`, "i");
  const match = sql.match(start);
  assert.ok(match, `${functionName} is explicitly replaced for the existing live function`);
  assert.match(match[0], /security definer/i, `${functionName} keeps the expected definer behavior`);
  assert.match(match[0], /set search_path = pg_catalog/i, `${functionName} pins its search_path`);
}
assert.match(sql, /revoke all on function public\.my_school_id\(\) from public, anon, authenticated, service_role[\s\S]*grant execute on function public\.my_school_id\(\) to authenticated, service_role/i,
  "school helpers are executable by authenticated callers only");
assert.match(sql, /revoke all on function public\.class_info\(text\) from public, anon, authenticated, service_role[\s\S]*grant execute on function public\.class_info\(text\) to anon, authenticated, service_role/i,
  "the code lookup RPC is not executable through PUBLIC and remains available to the child app");
assert.match(sql, /p_nickname is null or char_length\(btrim\(p_nickname\)\) not between 1 and 14/i,
  "anonymous progress payloads bound nickname length");
assert.match(sql, /p_skills := coalesce\(p_skills, '\[\]'::jsonb\)[\s\S]*jsonb_typeof\(p_skills\) is distinct from 'array'[\s\S]*jsonb_array_length\(p_skills\) > 8/i,
  "anonymous skill payloads validate type, size, and item count before iteration");
assert.match(sql, /v_key not in \('island', 'level', 'skill', 'stars', 'acc'\)/i,
  "telemetry payload keys are allowlisted rather than accepting arbitrary child data");
assert.match(sql, /revoke all on function public\.track_event\(text,text,text,jsonb\) from public, anon, authenticated, service_role[\s\S]*grant execute on function public\.track_event\(text,text,text,jsonb\) to anon, authenticated, service_role/i,
  "telemetry remains a narrow RPC with no PUBLIC execute grant");

for (const view of ["v_class_overview", "v_student_progress", "v_skill_mastery"]){
  assert.match(sql, new RegExp(`alter view public\\.${view} set \\(security_invoker = true\\)`, "i"),
    `${view} uses invoker permissions and RLS`);
}
assert.match(sql, /alter view public\.v_laporan_bulanan set \(security_invoker = true\)[\s\S]*revoke all on table public\.v_laporan_bulanan from public, anon, authenticated[\s\S]*grant select on table public\.v_laporan_bulanan to authenticated/i,
  "the internal aggregate report is no longer anonymous or owner-bypass readable");
assert.match(sql, /create policy p_admin_all_%i[\s\S]*public\.is_admin\(\)/i,
  "admin data policies are restored to authenticated admins only");
assert.match(sql, /create policy p_pg_baca_anon[\s\S]*for select to anon, authenticated using \(aktif = true\)/i,
  "the sole anonymous table read remains active public announcements");
assert.match(sql, /revoke all on sequence public\.level_results_id_seq from public, anon, authenticated/i,
  "the child app cannot bypass RPC validation through the result sequence");
assert.match(sql, /revoke all on sequence public\.app_events_id_seq from public, anon, authenticated/i,
  "the child app cannot bypass telemetry RPC validation through the event sequence");

// Keep the telemetry allowlist compatible with the app's current event payloads.
const trackCalls = [...game.matchAll(/track\("([^"]+)"\s*(?:,\s*\{([^}]*)\})?\)/g)];
const allowedEvents = new Set([
  "app_open", "level_start", "answer_correct", "answer_wrong", "level_complete",
  "teacher_voice_record", "worksheet_print", "report_print", "teacher_dashboard_open"
]);
assert.ok(trackCalls.length > 0, "the game has telemetry call sites to review");
for (const [, event, payload = ""] of trackCalls){
  assert.ok(allowedEvents.has(event), `track_event allows current event ${event}`);
  for (const [, key] of payload.matchAll(/\b([a-zA-Z_][a-zA-Z0-9_]*)\s*:/g)){
    assert.ok(["island", "level", "skill", "stars", "acc"].includes(key),
      `track_event allowlist covers current payload field ${key}`);
  }
}
assert.match(app, /rpc\("class_info"/i, "the app's class lookup still uses the public RPC");
assert.match(app, /rpc\("submit_progress"/i, "the app's child progress sync still uses the public RPC");
assert.match(app, /rpc\("track_event"/i, "the app's opt-in telemetry still uses the public RPC");
assert.match(schema, /create policy p_class_write[\s\S]*with check \(school_id = public\.my_school_id\(\) and public\.is_head_or_admin\(\)\)/i,
  "the standalone schema has the same class authorization rule");
for (const [name, source] of [["schema.sql", schema], ["PASANG-SUPABASE.sql", installer]]){
  assert.match(source, /revoke all on function public\.my_school_id\(\) from public, anon, authenticated, service_role[\s\S]*grant execute on function public\.my_school_id\(\) to authenticated, service_role/i,
    `${name} does not leave the school helper executable by PUBLIC/anon`);
  assert.match(source, /revoke all on function public\.is_head_or_admin\(\) from public, anon, authenticated, service_role[\s\S]*grant execute on function public\.is_head_or_admin\(\) to authenticated, service_role/i,
    `${name} does not leave the role helper executable by PUBLIC/anon`);
}
for (const [name, source] of [["schema.sql", schema], ["PASANG-SUPABASE.sql", installer]]){
  assert.match(source, /v_key not in \('island', 'level', 'skill', 'stars', 'acc'\)/i,
    `${name} uses the same privacy-preserving telemetry field allowlist`);
}
for (const [name, source] of [["admin-sync.sql", adminSchema], ["PASANG-SUPABASE.sql", installer]]){
  assert.match(source, /revoke all on function public\.is_admin\(\) from public, anon, authenticated, service_role[\s\S]*grant execute on function public\.is_admin\(\) to authenticated, service_role/i,
    `${name} protects the admin helper while preserving RLS execution`);
  assert.match(source, /create policy p_admin_all_%i[\s\S]*public\.is_admin\(\)/i,
    `${name} has compatible admin-only row policies`);
}

console.log("supabase-security-hardening-test: reviewed ACL, tenant policy, invoker views, RPC boundaries, and app compatibility pass");
