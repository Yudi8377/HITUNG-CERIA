-- ============================================================
--  admin-sync.sql — tabel untuk Dashboard Admin Enterprise
--  TEMPEL di Supabase → SQL Editor → Run (sekali saja, aman diulang).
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
returns boolean language sql stable security definer set search_path = pg_catalog as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public, anon, authenticated, service_role;
grant execute on function public.is_admin() to authenticated, service_role;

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

-- Hak API diberikan eksplisit; RLS di atas tetap membatasi tabel bisnis kepada admin.
-- Tanpa grant SELECT pada tabel dasar, view security_invoker tidak dapat dibaca.
grant usage on schema public to authenticated, anon;
revoke all on table public.admins from public, anon, authenticated;
revoke all on table public.admin_sekolah, public.admin_paket, public.admin_langganan,
  public.admin_tiket, public.admin_audit from public, anon, authenticated;
grant select, insert, update, delete on table public.admin_sekolah, public.admin_paket,
  public.admin_langganan, public.admin_tiket, public.admin_audit to authenticated;
revoke all on table public.admin_pengumuman from public, anon, authenticated;
grant select on table public.admin_pengumuman to anon, authenticated;
grant insert, update, delete on table public.admin_pengumuman to authenticated;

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

-- View harus memakai hak pemanggil agar RLS tabel admin berlaku; jangan
-- biarkan grant default Supabase membuat agregat bisnis terbaca publik.
alter view public.v_laporan_bulanan set (security_invoker = true);
revoke all on public.v_laporan_bulanan from public, anon, authenticated;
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
