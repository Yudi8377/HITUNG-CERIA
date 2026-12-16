-- ============================================================================
-- HITUNG CERIA — Security hardening for the deployed Supabase baseline
--
-- Read-only audit on 2026-12-14 found broad table ACLs, a teacher profile
-- UPDATE policy that could permit role/school changes, a class INSERT policy
-- missing the head/admin check, and v_laporan_bulanan exposed to anon with
-- security_invoker disabled. This file corrects those gaps without deleting data.
--
-- Apply first on a disposable staging database, exercise teacher/head/admin +
-- child RPC flows, and obtain review before scheduling production. This file has
-- NOT been applied to the connected project. Do not run it against production.
-- Prerequisite: schema.sql and admin-sync.sql already installed; PostgreSQL 15+
-- for security_invoker views. Keep service_role server-side only.
-- ============================================================================

begin;

do $preflight$
declare
  v_object text;
begin
  if current_setting('server_version_num')::integer < 150000 then
    raise exception 'security-hardening requires PostgreSQL 15+ for security_invoker views';
  end if;

  foreach v_object in array array[
    'public.schools', 'public.teachers', 'public.classes', 'public.students',
    'public.level_results', 'public.skill_mastery', 'public.license_keys',
    'public.app_events', 'public.v_class_overview', 'public.v_student_progress',
    'public.v_skill_mastery', 'public.admins', 'public.admin_sekolah',
    'public.admin_paket', 'public.admin_langganan', 'public.admin_tiket',
    'public.admin_pengumuman', 'public.admin_audit', 'public.v_laporan_bulanan'
  ] loop
    if pg_catalog.to_regclass(v_object) is null then
      raise exception 'Required object % is missing; install and review the base schema first', v_object;
    end if;
  end loop;
end;
$preflight$;

-- ---------------------------------------------------------------------------
-- SECURITY DEFINER helpers use a fixed, minimal search_path and fully-qualified
-- objects. No browser-controlled user_metadata grants platform/school roles.
-- ---------------------------------------------------------------------------
create or replace function public.my_school_id()
returns uuid
language sql
stable
security definer
set search_path = pg_catalog
as $$
  select teacher.school_id
  from public.teachers as teacher
  where teacher.id = auth.uid()
$$;

create or replace function public.is_head_or_admin()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog
as $$
  select coalesce((
    select teacher.role in ('head', 'admin')
    from public.teachers as teacher
    where teacher.id = auth.uid()
  ), false)
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog
as $$
  select exists (
    select 1 from public.admins as platform_admin
    where platform_admin.user_id = auth.uid()
  )
$$;

revoke all on function public.my_school_id() from public, anon, authenticated, service_role;
grant execute on function public.my_school_id() to authenticated, service_role;
revoke all on function public.is_head_or_admin() from public, anon, authenticated, service_role;
grant execute on function public.is_head_or_admin() to authenticated, service_role;
revoke all on function public.is_admin() from public, anon, authenticated, service_role;
grant execute on function public.is_admin() to authenticated, service_role;

-- Fail closed if a table was created without RLS; existing read/tenant policies
-- from schema.sql remain in place except for the explicit policy repairs below.
alter table public.schools enable row level security;
alter table public.teachers enable row level security;
alter table public.classes enable row level security;
alter table public.students enable row level security;
alter table public.level_results enable row level security;
alter table public.skill_mastery enable row level security;
alter table public.license_keys enable row level security;
alter table public.app_events enable row level security;

alter table public.admins enable row level security;
alter table public.admin_sekolah enable row level security;
alter table public.admin_paket enable row level security;
alter table public.admin_langganan enable row level security;
alter table public.admin_tiket enable row level security;
alter table public.admin_pengumuman enable row level security;
alter table public.admin_audit enable row level security;

do $admin_policies$
declare
  v_table text;
begin
  foreach v_table in array array[
    'admin_sekolah', 'admin_paket', 'admin_langganan', 'admin_tiket', 'admin_audit'
  ] loop
    execute format('drop policy if exists p_admin_all_%I on public.%I', v_table, v_table);
    execute format(
      'create policy p_admin_all_%I on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())',
      v_table, v_table
    );
  end loop;

  execute 'drop policy if exists p_pg_baca_anon on public.admin_pengumuman';
  execute 'create policy p_pg_baca_anon on public.admin_pengumuman for select to anon, authenticated using (aktif = true)';
  execute 'drop policy if exists p_admin_tulis_pg on public.admin_pengumuman';
  execute 'create policy p_admin_tulis_pg on public.admin_pengumuman for all to authenticated using (public.is_admin()) with check (public.is_admin())';
end;
$admin_policies$;

-- A teacher may edit their display name only. They cannot move themselves to a
-- different school or elevate their role using PostgREST UPDATE.
drop policy if exists p_teacher_self on public.teachers;
create policy p_teacher_self on public.teachers
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Class creation/changes require a school head/admin in BOTH USING and
-- WITH CHECK. The old live WITH CHECK checked only school_id and allowed any
-- authenticated teacher to insert a class into their own school.
drop policy if exists p_class_write on public.classes;
create policy p_class_write on public.classes
  for all to authenticated
  using (school_id = public.my_school_id() and public.is_head_or_admin())
  with check (school_id = public.my_school_id() and public.is_head_or_admin());

-- ---------------------------------------------------------------------------
-- Replace anonymous RPCs with the validated definitions from the current
-- hardened schema. Browser clients may use only these narrowly-scoped functions.
-- ---------------------------------------------------------------------------
create or replace function public.class_info(p_code text)
returns table (class_name text, school_name text, students integer, license_active boolean)
language plpgsql
stable
security definer
set search_path = pg_catalog
as $$
begin
  if p_code is null or upper(btrim(p_code)) !~ '^[A-Z0-9]{6}$' then
    return;
  end if;

  return query
  select c.name,
         s.name,
         (select count(*)::integer from public.students as st where st.class_id = c.id),
         coalesce(s.is_active and (s.license_until is null or s.license_until >= current_date), false)
  from public.classes as c
  join public.schools as s on s.id = c.school_id
  where upper(c.join_code) = upper(btrim(p_code))
  limit 1;
end;
$$;

create or replace function public.submit_progress(
  p_code text,
  p_nickname text,
  p_avatar text,
  p_device text,
  p_island text,
  p_level integer,
  p_stars integer,
  p_correct integer,
  p_wrong integer,
  p_seconds integer,
  p_lang text default 'id',
  p_skills jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  v_class       public.classes%rowtype;
  v_school      public.schools%rowtype;
  v_student     uuid;
  v_count       integer;
  v_item        jsonb;
  v_skill       text;
  v_attempts    integer;
  v_correct     integer;
  v_seen_skills text[] := array[]::text[];
begin
  if p_code is null or upper(btrim(p_code)) !~ '^[A-Z0-9]{6}$'
     or p_nickname is null or char_length(btrim(p_nickname)) not between 1 and 14
     or (p_avatar is not null and (btrim(p_avatar) = '' or char_length(p_avatar) > 8))
     or (p_device is not null and (btrim(p_device) = '' or char_length(p_device) > 64))
     or p_island is null or p_island not in ('count','compare','add','sub','pattern','shape','letters','story')
     or p_level is null or p_level not between 1 and 6
     or p_stars is null or p_stars not between 0 and 3
     or p_correct is null or p_correct not between 0 and 100
     or p_wrong is null or p_wrong not between 0 and 100
     or (p_correct::bigint + p_wrong::bigint) > 100
     or p_seconds is null or p_seconds not between 0 and 36000
     or coalesce(p_lang, 'id') not in ('id','en','ar') then
    return jsonb_build_object('ok', false, 'error', 'PAYLOAD_TIDAK_VALID');
  end if;

  p_skills := coalesce(p_skills, '[]'::jsonb);
  if jsonb_typeof(p_skills) is distinct from 'array'
     or octet_length(p_skills::text) > 2048 then
    return jsonb_build_object('ok', false, 'error', 'SKILL_TIDAK_VALID');
  end if;
  if jsonb_array_length(p_skills) > 8 then
    return jsonb_build_object('ok', false, 'error', 'SKILL_TIDAK_VALID');
  end if;

  for v_item in select value from jsonb_array_elements(p_skills) as items(value) loop
    if jsonb_typeof(v_item) is distinct from 'object' then
      return jsonb_build_object('ok', false, 'error', 'SKILL_TIDAK_VALID');
    end if;
    v_skill := v_item->>'skill';
    if coalesce(v_skill, '') not in ('count','compare','add','sub','pattern','shape','letter','spelling')
       or v_skill = any(v_seen_skills)
       or coalesce(v_item->>'attempts', '') !~ '^[0-9]{1,3}$'
       or coalesce(v_item->>'correct', '') !~ '^[0-9]{1,3}$' then
      return jsonb_build_object('ok', false, 'error', 'SKILL_TIDAK_VALID');
    end if;
    v_attempts := (v_item->>'attempts')::integer;
    v_correct := (v_item->>'correct')::integer;
    if v_attempts > 500 or v_correct > v_attempts then
      return jsonb_build_object('ok', false, 'error', 'SKILL_TIDAK_VALID');
    end if;
    v_seen_skills := array_append(v_seen_skills, v_skill);
  end loop;

  select * into v_class
  from public.classes
  where upper(join_code) = upper(btrim(p_code));
  if not found then
    return jsonb_build_object('ok', false, 'error', 'KODE_KELAS_TIDAK_DITEMUKAN');
  end if;

  select * into v_school from public.schools where id = v_class.school_id;
  if not coalesce(v_school.is_active, false)
     or (v_school.license_until is not null and v_school.license_until < current_date) then
    return jsonb_build_object('ok', false, 'error', 'LISENSI_TIDAK_AKTIF');
  end if;

  select count(*) into v_count
  from public.students
  where class_id = v_class.id;
  if v_count >= v_school.max_students then
    return jsonb_build_object('ok', false, 'error', 'KUOTA_SISWA_PENUH');
  end if;

  insert into public.students (class_id, nickname, avatar, device_id)
  values (v_class.id, btrim(p_nickname), coalesce(p_avatar, '🐰'), p_device)
  on conflict (class_id, nickname) do update
    set avatar = excluded.avatar,
        device_id = coalesce(excluded.device_id, public.students.device_id)
  returning id into v_student;

  insert into public.level_results (student_id, island, level, stars, correct, wrong, seconds, lang)
  values (v_student, p_island, p_level, p_stars, p_correct, p_wrong, p_seconds, coalesce(p_lang, 'id'));

  for v_item in select value from jsonb_array_elements(p_skills) as items(value) loop
    insert into public.skill_mastery (student_id, skill, attempts, correct, updated_at)
    values (v_student, v_item->>'skill',
            (v_item->>'attempts')::integer,
            (v_item->>'correct')::integer,
            pg_catalog.now())
    on conflict (student_id, skill) do update
      set attempts = public.skill_mastery.attempts + excluded.attempts,
          correct = public.skill_mastery.correct + excluded.correct,
          updated_at = pg_catalog.now();
  end loop;

  return jsonb_build_object('ok', true, 'student_id', v_student);
end;
$$;

create or replace function public.track_event(
  p_anon text,
  p_event text,
  p_island text default null,
  p_payload jsonb default null
)
returns void
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  v_anon text;
  v_key text;
  v_value jsonb;
begin
  if coalesce(p_event, '') not in (
       'app_open','level_start','answer_correct','answer_wrong','level_complete',
       'teacher_voice_record','worksheet_print','report_print','teacher_dashboard_open'
     )
     or (p_island is not null and p_island not in ('count','compare','add','sub','pattern','shape','letters','story'))
     or (p_payload is not null and jsonb_typeof(p_payload) is distinct from 'object')
     or (p_payload is not null and octet_length(p_payload::text) > 1024) then
    raise exception 'invalid telemetry payload' using errcode = '22023';
  end if;

  if p_payload is not null then
    for v_key, v_value in select key, value from jsonb_each(p_payload) as item(key, value) loop
      if v_key not in ('island', 'level', 'skill', 'stars', 'acc') then
        raise exception 'invalid telemetry field' using errcode = '22023';
      end if;
      if v_key in ('island', 'skill') and jsonb_typeof(v_value) is distinct from 'string' then
        raise exception 'invalid telemetry field type' using errcode = '22023';
      end if;
      if v_key in ('level', 'stars', 'acc') and jsonb_typeof(v_value) is distinct from 'number' then
        raise exception 'invalid telemetry field type' using errcode = '22023';
      end if;
      if v_key = 'island' and v_value #>> '{}' not in ('count','compare','add','sub','pattern','shape','letters','story') then
        raise exception 'invalid telemetry island' using errcode = '22023';
      end if;
      if v_key = 'skill' and (char_length(v_value #>> '{}') > 32 or v_value #>> '{}' !~ '^[a-z0-9_-]+$') then
        raise exception 'invalid telemetry skill' using errcode = '22023';
      end if;
      if v_key = 'level' and (v_value #>> '{}') !~ '^[1-6]$' then
        raise exception 'invalid telemetry level' using errcode = '22023';
      end if;
      if v_key = 'stars' and (v_value #>> '{}') !~ '^[0-3]$' then
        raise exception 'invalid telemetry stars' using errcode = '22023';
      end if;
      if v_key = 'acc' and (v_value #>> '{}') !~ '^(100|[0-9]{1,2})$' then
        raise exception 'invalid telemetry accuracy' using errcode = '22023';
      end if;
    end loop;
  end if;

  v_anon := left(coalesce(p_anon, 'anon'), 40);
  if v_anon !~ '^[A-Za-z0-9_-]{1,40}$' then v_anon := 'anon'; end if;

  insert into public.app_events (anon_id, event, island, payload)
  values (v_anon, p_event, p_island, p_payload);
end;
$$;

-- No default PUBLIC execution. Child app is limited to three narrow RPCs.
revoke all on function public.class_info(text) from public, anon, authenticated, service_role;
revoke all on function public.submit_progress(text,text,text,text,text,integer,integer,integer,integer,integer,text,jsonb) from public, anon, authenticated, service_role;
revoke all on function public.track_event(text,text,text,jsonb) from public, anon, authenticated, service_role;
grant execute on function public.class_info(text) to anon, authenticated, service_role;
grant execute on function public.submit_progress(text,text,text,text,text,integer,integer,integer,integer,integer,text,jsonb) to anon, authenticated, service_role;
grant execute on function public.track_event(text,text,text,jsonb) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Least-privilege PostgREST ACLs. RLS remains the row boundary; ACLs prevent
-- anonymous callers from reaching business tables/views in the first place.
-- ---------------------------------------------------------------------------
revoke all on table
  public.schools, public.teachers, public.classes, public.students,
  public.level_results, public.skill_mastery, public.license_keys, public.app_events
from public, anon, authenticated;
-- Explicitly clear legacy per-column UPDATE grants before granting only the
-- editable profile field. The live ACL currently grants updates across columns.
revoke update (id, school_id, full_name, role, created_at)
  on table public.teachers from public, anon, authenticated;

grant select on table public.schools to authenticated;
grant select on table public.teachers to authenticated;
grant update (full_name) on table public.teachers to authenticated;
grant select, insert, update, delete on table public.classes to authenticated;
grant select, insert, update, delete on table public.students to authenticated;
grant select on table public.level_results, public.skill_mastery,
  public.license_keys, public.app_events to authenticated;

-- Security-invoker views preserve the underlying tenant RLS. They are never
-- exposed to anon, even if a future table policy changes.
alter view public.v_class_overview set (security_invoker = true);
alter view public.v_student_progress set (security_invoker = true);
alter view public.v_skill_mastery set (security_invoker = true);
revoke all on table public.v_class_overview, public.v_student_progress, public.v_skill_mastery
  from public, anon, authenticated;
grant select on table public.v_class_overview, public.v_student_progress, public.v_skill_mastery
  to authenticated;

-- Legacy enterprise tables remain available only to authenticated admins under
-- their existing is_admin() RLS policies. Public announcements are read-only.
revoke all on table public.admins from public, anon, authenticated;
revoke all on table
  public.admin_sekolah, public.admin_paket, public.admin_langganan,
  public.admin_tiket, public.admin_audit
from public, anon, authenticated;
grant select, insert, update, delete on table
  public.admin_sekolah, public.admin_paket, public.admin_langganan,
  public.admin_tiket, public.admin_audit
  to authenticated;
revoke all on table public.admin_pengumuman from public, anon, authenticated;
grant select on table public.admin_pengumuman to anon, authenticated;
grant insert, update, delete on table public.admin_pengumuman to authenticated;

-- The live report view was security_invoker=false and anon-readable. Enable
-- caller RLS before restoring authenticated-only access.
alter view public.v_laporan_bulanan set (security_invoker = true);
revoke all on table public.v_laporan_bulanan from public, anon, authenticated;
grant select on table public.v_laporan_bulanan to authenticated;

-- Direct sequence access is not needed: child writes go through SECURITY DEFINER
-- RPCs; teacher/report screens are read-only.
do $$
begin
  if to_regclass('public.level_results_id_seq') is not null then
    execute 'revoke all on sequence public.level_results_id_seq from public, anon, authenticated';
  end if;
  if to_regclass('public.app_events_id_seq') is not null then
    execute 'revoke all on sequence public.app_events_id_seq from public, anon, authenticated';
  end if;
end;
$$;

commit;
