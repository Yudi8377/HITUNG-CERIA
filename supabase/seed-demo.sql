-- DATA DEMO untuk project PENGEMBANGAN TERISOLASI saja.
-- Jangan jalankan di project produksi: kode kelas CERIA1 diketahui publik dan
-- data contoh dapat menerima hasil kiriman anonim melalui RPC submit_progress.
-- File pemasangan produksi tidak lagi membuat sekolah/siswa contoh otomatis.

do $$
declare
  v_school uuid;
  v_class uuid;
begin
  if not exists (select 1 from public.schools) then
    insert into public.schools (name, city, plan, max_students, license_until, is_active)
    values ('TK Contoh Ceria', 'Mojokerto', 'small', 60, current_date + interval '1 year', true)
    returning id into v_school;

    insert into public.classes (school_id, name, academic_year, join_code)
    values (v_school, 'TK A - Mawar', '2026/2027', 'CERIA1')
    returning id into v_class;

    insert into public.students (class_id, nickname, avatar) values
      (v_class, 'Nia', '🐱'),
      (v_class, 'Budi', '🐯'),
      (v_class, 'Sari', '🦊');
  end if;
end $$;
