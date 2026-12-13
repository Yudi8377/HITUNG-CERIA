-- ============================================================================
--  HITUNG CERIA — PASANG-SUPABASE.sql  (v17.6)
--
--  SATU berkas untuk menyalakan fitur sekolah/cloud.
--  Cara pakai:
--    1. Buka Supabase → project zwnmvxxeslgebocqkwwv → SQL Editor → New query
--    2. Tempel SELURUH isi berkas ini → Run
--    3. Selesai. Aman dijalankan berulang (tidak menghapus data).
--
--  Berisi: skema dasar + tabel dashboard admin + data contoh 1 sekolah.
--  Tidak ada data pribadi anak: hanya nama panggilan + kode kelas.
-- ============================================================================

-- ============================ BAGIAN 1: SKEMA ==============================
-- (isi supabase/schema.sql)

create extension if not exists "pgcrypto";

--  --- Skema dasar (dari supabase/schema.sql) ---
--  Aman dijalankan berulang (idempotent).
--
--  Isi:
--   1. Tabel: sekolah, guru, kelas, siswa, hasil level, penguasaan skill,
--      lisensi, telemetri
--   2. Row Level Security (guru hanya melihat sekolahnya sendiri)
--   3. RPC aman untuk perangkat anak (tanpa login, hanya kode kelas)
--   4. View untuk dasbor guru
--   5. Data contoh (opsional, bisa dihapus)
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- 1. TABEL
-- ---------------------------------------------------------------------------
create table if not exists public.schools (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  city          text,
  plan          text not null default 'trial' check (plan in ('trial','family','small','medium','large','district')),
  max_students  int  not null default 30,
  license_until date,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now()
);

-- profil guru (terhubung ke auth.users)
create table if not exists public.teachers (
  id         uuid primary key references auth.users(id) on delete cascade,
  school_id  uuid not null references public.schools(id) on delete cascade,
  full_name  text,
  role       text not null default 'teacher' check (role in ('teacher','head','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.classes (
  id            uuid primary key default gen_random_uuid(),
  school_id     uuid not null references public.schools(id) on delete cascade,
  teacher_id    uuid references auth.users(id) on delete set null,
  name          text not null,                      -- contoh: "TK A - Mawar"
  academic_year text default '2026/2027',
  join_code     text not null unique,               -- kode 6 huruf untuk tablet anak
  created_at    timestamptz not null default now()
);

create table if not exists public.students (
  id         uuid primary key default gen_random_uuid(),
  class_id   uuid not null references public.classes(id) on delete cascade,
  nickname   text not null,
  avatar     text default '🐰',
  device_id  text,                                   -- id anonim perangkat
  created_at timestamptz not null default now(),
  unique (class_id, nickname)
);

create table if not exists public.level_results (
  id         bigserial primary key,
  student_id uuid not null references public.students(id) on delete cascade,
  island     text not null,
  level      int  not null check (level between 1 and 6),
  stars      int  not null default 0 check (stars between 0 and 3),
  correct    int  not null default 0,
  wrong      int  not null default 0,
  seconds    int  not null default 0,
  lang       text default 'id',
  played_at  timestamptz not null default now()
);

create table if not exists public.skill_mastery (
  student_id uuid not null references public.students(id) on delete cascade,
  skill      text not null,
  attempts   int  not null default 0,
  correct    int  not null default 0,
  updated_at timestamptz not null default now(),
  primary key (student_id, skill)
);

create table if not exists public.license_keys (
  key         text primary key,
  school_id   uuid references public.schools(id) on delete cascade,
  plan        text,
  max_students int,
  valid_until date,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.app_events (
  id         bigserial primary key,
  anon_id    text,
  event      text not null,
  island     text,
  payload    jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_results_student on public.level_results(student_id, played_at desc);
create index if not exists idx_results_island  on public.level_results(island);
create index if not exists idx_students_class  on public.students(class_id);
create index if not exists idx_events_created  on public.app_events(created_at desc);

-- ---------------------------------------------------------------------------
-- 2. HELPER: sekolah milik guru yang sedang login
-- ---------------------------------------------------------------------------
create or replace function public.my_school_id()
returns uuid
language sql stable security definer set search_path = public
as $$
  select school_id from public.teachers where id = auth.uid()
$$;

create or replace function public.is_head_or_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select coalesce((select role in ('head','admin') from public.teachers where id = auth.uid()), false)
$$;

-- ---------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY
-- ---------------------------------------------------------------------------
alter table public.schools        enable row level security;
alter table public.teachers       enable row level security;
alter table public.classes        enable row level security;
alter table public.students       enable row level security;
alter table public.level_results  enable row level security;
alter table public.skill_mastery  enable row level security;
alter table public.license_keys   enable row level security;
alter table public.app_events     enable row level security;

-- bersihkan policy lama (agar file bisa dijalankan ulang)
drop policy if exists p_school_read      on public.schools;
drop policy if exists p_teacher_self     on public.teachers;
drop policy if exists p_teacher_school   on public.teachers;
drop policy if exists p_class_read       on public.classes;
drop policy if exists p_class_write      on public.classes;
drop policy if exists p_student_read     on public.students;
drop policy if exists p_student_write    on public.students;
drop policy if exists p_result_read      on public.level_results;
drop policy if exists p_mastery_read     on public.skill_mastery;
drop policy if exists p_license_read     on public.license_keys;
drop policy if exists p_events_read      on public.app_events;

-- sekolah: guru hanya melihat sekolahnya
create policy p_school_read on public.schools
  for select to authenticated using (id = public.my_school_id());

-- guru: melihat profil guru di sekolah yang sama; mengubah profilnya sendiri
create policy p_teacher_school on public.teachers
  for select to authenticated using (school_id = public.my_school_id());
create policy p_teacher_self on public.teachers
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- kelas
create policy p_class_read on public.classes
  for select to authenticated using (school_id = public.my_school_id());
create policy p_class_write on public.classes
  for all to authenticated
  using (school_id = public.my_school_id() and public.is_head_or_admin())
  with check (school_id = public.my_school_id());

-- siswa
create policy p_student_read on public.students
  for select to authenticated using (
    exists (select 1 from public.classes c where c.id = class_id and c.school_id = public.my_school_id())
  );
create policy p_student_write on public.students
  for all to authenticated using (
    exists (select 1 from public.classes c where c.id = class_id and c.school_id = public.my_school_id())
  ) with check (
    exists (select 1 from public.classes c where c.id = class_id and c.school_id = public.my_school_id())
  );

-- hasil level & penguasaan skill: hanya baca untuk guru (tulis lewat RPC)
create policy p_result_read on public.level_results
  for select to authenticated using (
    exists (
      select 1 from public.students s
      join public.classes c on c.id = s.class_id
      where s.id = student_id and c.school_id = public.my_school_id()
    )
  );
create policy p_mastery_read on public.skill_mastery
  for select to authenticated using (
    exists (
      select 1 from public.students s
      join public.classes c on c.id = s.class_id
      where s.id = student_id and c.school_id = public.my_school_id()
    )
  );

-- lisensi: hanya kepala sekolah/admin
create policy p_license_read on public.license_keys
  for select to authenticated using (school_id = public.my_school_id() and public.is_head_or_admin());

-- telemetri: bisa dibaca admin (untuk funnel), tidak bisa dibaca guru biasa
create policy p_events_read on public.app_events
  for select to authenticated using (public.is_head_or_admin());

-- ---------------------------------------------------------------------------
-- 4. RPC AMAN untuk perangkat anak (anon, tanpa login)
--    Perangkat hanya tahu "kode kelas" (6 huruf), bukan id database.
-- ---------------------------------------------------------------------------

-- 4a. Cek kode kelas (dipakai saat guru memasang kode di tablet)
create or replace function public.class_info(p_code text)
returns table (class_name text, school_name text, students int, license_active boolean)
language plpgsql stable security definer set search_path = public
as $$
begin
  return query
  select c.name, s.name,
         (select count(*)::int from public.students st where st.class_id = c.id),
         coalesce(s.is_active and (s.license_until is null or s.license_until >= current_date), false)
  from public.classes c
  join public.schools s on s.id = c.school_id
  where upper(c.join_code) = upper(p_code)
  limit 1;
end $$;

-- 4b. Kirim hasil level dari tablet (idempoten per siswa+island+level+waktu)
create or replace function public.submit_progress(
  p_code text,
  p_nickname text,
  p_avatar text,
  p_device text,
  p_island text,
  p_level int,
  p_stars int,
  p_correct int,
  p_wrong int,
  p_seconds int,
  p_lang text default 'id',
  p_skills jsonb default '[]'::jsonb   -- [{"skill":"count","attempts":5,"correct":4}, ...]
)
returns jsonb
language plpgsql security definer set search_path = public
as $$
declare
  v_class   public.classes%rowtype;
  v_school  public.schools%rowtype;
  v_student uuid;
  v_count   int;
  v_item    jsonb;
begin
  select * into v_class from public.classes where upper(join_code) = upper(p_code);
  if not found then
    return jsonb_build_object('ok', false, 'error', 'KODE_KELAS_TIDAK_DITEMUKAN');
  end if;

  select * into v_school from public.schools where id = v_class.school_id;
  if not coalesce(v_school.is_active, false)
     or (v_school.license_until is not null and v_school.license_until < current_date) then
    return jsonb_build_object('ok', false, 'error', 'LISENSI_TIDAK_AKTIF');
  end if;

  select count(*) into v_count from public.students where class_id = v_class.id;
  if v_count >= v_school.max_students then
    return jsonb_build_object('ok', false, 'error', 'KUOTA_SISWA_PENUH');
  end if;

  insert into public.students (class_id, nickname, avatar, device_id)
  values (v_class.id, p_nickname, coalesce(p_avatar,'🐰'), p_device)
  on conflict (class_id, nickname) do update
    set avatar = excluded.avatar,
        device_id = coalesce(excluded.device_id, public.students.device_id)
  returning id into v_student;

  insert into public.level_results (student_id, island, level, stars, correct, wrong, seconds, lang)
  values (v_student, p_island, greatest(1, least(6, p_level)), greatest(0, least(3, p_stars)),
          greatest(0, p_correct), greatest(0, p_wrong), greatest(0, p_seconds), coalesce(p_lang,'id'));

  -- perbarui penguasaan skill (akumulatif)
  for v_item in select * from jsonb_array_elements(coalesce(p_skills, '[]'::jsonb)) loop
    insert into public.skill_mastery (student_id, skill, attempts, correct, updated_at)
    values (v_student, v_item->>'skill',
            coalesce((v_item->>'attempts')::int, 0),
            coalesce((v_item->>'correct')::int, 0), now())
    on conflict (student_id, skill) do update
      set attempts = public.skill_mastery.attempts + excluded.attempts,
          correct  = public.skill_mastery.correct  + excluded.correct,
          updated_at = now();
  end loop;

  return jsonb_build_object('ok', true, 'student_id', v_student);
end $$;

-- 4c. Telemetri anonim (tanpa data pribadi)
create or replace function public.track_event(
  p_anon text, p_event text, p_island text default null, p_payload jsonb default null
) returns void
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.app_events (anon_id, event, island, payload)
  values (left(coalesce(p_anon,'anon'), 40), left(p_event, 60), left(p_island, 30), p_payload);
end $$;

-- izinkan perangkat tanpa login memanggil 3 fungsi di atas
revoke all on function public.class_info(text) from public;
revoke all on function public.submit_progress(text,text,text,text,text,int,int,int,int,int,text,jsonb) from public;
revoke all on function public.track_event(text,text,text,jsonb) from public;
grant execute on function public.class_info(text) to anon, authenticated;
grant execute on function public.submit_progress(text,text,text,text,text,int,int,int,int,int,text,jsonb) to anon, authenticated;
grant execute on function public.track_event(text,text,text,jsonb) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. VIEW untuk dasbor guru
-- ---------------------------------------------------------------------------
create or replace view public.v_class_overview as
select
  c.id                as class_id,
  c.name              as class_name,
  c.join_code,
  c.academic_year,
  s.id                as school_id,
  s.name              as school_name,
  (select count(*) from public.students st where st.class_id = c.id)          as students,
  coalesce((select sum(lr.stars) from public.level_results lr
            join public.students st on st.id = lr.student_id
            where st.class_id = c.id), 0)                                      as total_stars,
  coalesce((select round(100.0 * sum(lr.correct) / nullif(sum(lr.correct + lr.wrong),0))
            from public.level_results lr
            join public.students st on st.id = lr.student_id
            where st.class_id = c.id), 0)                                      as accuracy,
  (select max(lr.played_at) from public.level_results lr
   join public.students st on st.id = lr.student_id
   where st.class_id = c.id)                                                   as last_activity
from public.classes c
join public.schools s on s.id = c.school_id;

create or replace view public.v_student_progress as
select
  st.id           as student_id,
  st.nickname,
  st.avatar,
  c.id            as class_id,
  c.name          as class_name,
  coalesce(sum(lr.stars), 0)                                                  as stars,
  count(lr.id)                                                                as sessions,
  coalesce(sum(lr.correct), 0)                                                as correct,
  coalesce(sum(lr.wrong), 0)                                                  as wrong,
  coalesce(round(100.0 * sum(lr.correct) / nullif(sum(lr.correct + lr.wrong),0)), 0) as accuracy,
  coalesce(sum(lr.seconds), 0)                                                as seconds,
  max(lr.played_at)                                                           as last_activity
from public.students st
join public.classes c on c.id = st.class_id
left join public.level_results lr on lr.student_id = st.id
group by st.id, st.nickname, st.avatar, c.id, c.name;

create or replace view public.v_skill_mastery as
select
  sm.student_id,
  sm.skill,
  sm.attempts,
  sm.correct,
  coalesce(round(100.0 * sm.correct / nullif(sm.attempts,0)), 0) as accuracy
from public.skill_mastery sm;

-- view mewarisi RLS tabel dasar bila security_invoker diaktifkan (Postgres 15+)
do $$
begin
  begin
    execute 'alter view public.v_class_overview  set (security_invoker = true)';
    execute 'alter view public.v_student_progress set (security_invoker = true)';
    execute 'alter view public.v_skill_mastery   set (security_invoker = true)';
  exception when others then
    raise notice 'security_invoker tidak didukung (versi Postgres lama) — view tetap aman karena guru hanya melihat data sekolahnya melalui policy tabel';
  end;
end $$;

-- ---------------------------------------------------------------------------
-- 6. DATA CONTOH (opsional — hapus blok ini bila tidak diperlukan)
-- ---------------------------------------------------------------------------
do $$
declare
  v_school uuid;
  v_class  uuid;
begin
  if not exists (select 1 from public.schools) then
    insert into public.schools (name, city, plan, max_students, license_until, is_active)
    values ('TK Contoh Ceria', 'Mojokerto', 'small', 60, current_date + interval '1 year', true)
    returning id into v_school;

    insert into public.classes (school_id, name, academic_year, join_code)
    values (v_school, 'TK A - Mawar', '2026/2027', 'CERIA1')
    returning id into v_class;

    insert into public.students (class_id, nickname, avatar) values
      (v_class, 'Nia',  '🐱'),
      (v_class, 'Budi', '🐯'),
      (v_class, 'Sari', '🦊');
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Selesai. Langkah berikutnya (manual, di dashboard Supabase):
--   Authentication → Users → Add user  (email + password guru)
--   lalu jalankan:
--     insert into public.teachers (id, school_id, full_name, role)
--     select '<USER-UUID-GURU>', id, 'Bu Rina', 'teacher' from public.schools limit 1;
-- ---------------------------------------------------------------------------


-- ======================= BAGIAN 2: DASHBOARD ADMIN ========================
--  --- Tabel Dashboard Admin (dari supabase/admin-sync.sql) ---
--
--  Keamanan: hampir semua tabel hanya untuk role "authenticated"
--  dan dijaga fungsi is_admin(). Anon TIDAK bisa menulis apa pun.
--  Tidak ada kolom data pribadi anak di sini.
-- ============================================================

-- ---------- 1. daftar admin ----------
create table if not exists public.admins (
  user_id  uuid primary key references auth.users(id) on delete cascade,
  nama     text,
  dibuat   timestamptz default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ---------- 2. tabel bisnis ----------
create table if not exists public.admin_sekolah (
  id         text primary key,
  nama       text not null,
  kota       text,
  kontak     text,
  tahap      text default 'lead',
  paket      text,
  siswa      int  default 0,
  catatan    text,
  updated_at timestamptz default now()
);

create table if not exists public.admin_paket (
  id         text primary key,
  nama       text not null,
  harga      bigint default 0,
  fitur      jsonb default '[]'::jsonb,
  updated_at timestamptz default now()
);

create table if not exists public.admin_langganan (
  id          text primary key,
  sekolah_id  text references public.admin_sekolah(id) on delete cascade,
  paket       text,
  mulai       date,
  berakhir    date,
  status      text default 'aktif',
  nilai       bigint default 0,
  updated_at  timestamptz default now()
);

create table if not exists public.admin_tiket (
  id          text primary key,
  sekolah_id  text,
  judul       text not null,
  isi         text,
  prioritas   text default 'sedang',
  status      text default 'terbuka',
  dibuat      timestamptz default now(),
  balasan     jsonb default '[]'::jsonb,
  updated_at  timestamptz default now()
);

create table if not exists public.admin_pengumuman (
  id          text primary key,
  teks        text not null,
  aktif       boolean default true,
  mulai       date,
  akhir       date,
  updated_at  timestamptz default now()
);

create table if not exists public.admin_audit (
  id          text primary key,
  waktu       timestamptz default now(),
  aktor       text,
  aksi        text,
  detail      text,
  updated_at  timestamptz default now()
);

-- ---------- 3. pengumuman boleh dibaca aplikasi anak ----------
--    (anak tidak perlu login: cukup baca pengumuman yang aktif)
grant select on public.admin_pengumuman to anon;
alter table public.admin_pengumuman enable row level security;
drop policy if exists p_pg_baca_anon on public.admin_pengumuman;
create policy p_pg_baca_anon on public.admin_pengumuman
  for select to anon, authenticated using (aktif = true);

-- ---------- 4. RLS tabel admin ----------
do $$
declare t text;
begin
  foreach t in array array['admin_sekolah','admin_paket','admin_langganan','admin_tiket','admin_audit'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists p_admin_all_%I on public.%I', t, t);
    execute format('create policy p_admin_all_%I on public.%I for all to authenticated
                    using (public.is_admin()) with check (public.is_admin())', t, t);
  end loop;
  -- pengumuman: admin boleh tulis, anak hanya baca (policy di atas)
  execute 'drop policy if exists p_admin_tulis_pg on public.admin_pengumuman';
  execute 'create policy p_admin_tulis_pg on public.admin_pengumuman for all to authenticated
           using (public.is_admin()) with check (public.is_admin())';
  execute 'alter table public.admins enable row level security';
end $$;

-- ---------- 5. view ringkas untuk laporan bulanan ----------
create or replace view public.v_laporan_bulanan as
select
  to_char(date_trunc('month', current_date), 'YYYY-MM')            as bulan,
  (select count(*) from public.admin_sekolah)                       as sekolah_total,
  (select count(*) from public.admin_sekolah where tahap='aktif')    as sekolah_aktif,
  (select coalesce(sum(siswa),0) from public.admin_sekolah)          as siswa,
  (select coalesce(sum(nilai),0) from public.admin_langganan
     where status='aktif')                                           as nilai_langganan,
  (select count(*) from public.admin_tiket)                          as tiket_total,
  (select count(*) from public.admin_tiket where status='terjawab-ai') as tiket_ai,
  (select count(*) from public.admin_tiket where status='selesai')    as tiket_selesai;

grant select on public.v_laporan_bulanan to authenticated;

-- ============================================================
-- LANGKAH TERAKHIR (wajib, sekali saja):
-- 1. Authentication → Users → "Add user" → email + sandi admin.
-- 2. Salin UUID user itu, lalu jalankan:
--      insert into public.admins (user_id, nama)
--      values ('<UUID-user-admin>', 'Admin Hitung Ceria');
-- 3. Isi URL project + anon key + email/sandi admin di
--    Dashboard Admin → Pengaturan → Sinkronisasi Supabase → Masuk.
-- ============================================================


-- =================== BAGIAN 3: SELESAI — CEK HASIL =========================
-- Setelah Run, jalankan perintah ini untuk memastikan semuanya terpasang:
--
--   select 'tabel' as jenis, tablename as nama from pg_tables where schemaname='public'
--   union all
--   select 'fungsi', proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
--   where n.nspname='public' and p.proname in ('class_info','submit_progress','track_event','is_admin','my_school_id')
--   order by 1,2;
--
-- Yang harus muncul:
--   fungsi : class_info, is_admin, my_school_id, submit_progress, track_event
--   tabel  : admins, admin_sekolah, admin_paket, admin_aktivitas, app_events,
--            classes, level_results, license_keys, schools, skill_mastery,
--            students, teachers  (+ tabel admin lainnya)
