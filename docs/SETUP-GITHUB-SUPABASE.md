# Setup GitHub + Supabase

Panduan ini untuk menyiapkan situs dan sinkronisasi cloud Hitung Ceria. Aplikasi tetap dapat digunakan offline tanpa Supabase.

- Repository: <https://github.com/Yudi8377/HITUNG-CERIA>
- Project Supabase: <https://supabase.com/dashboard/project/zwnmvxxeslgebocqkwwv>

## 1. Push ke GitHub

Gunakan GitHub CLI atau Git Credential Manager agar autentikasi ditangani secara aman. Jangan menaruh token di URL remote, perintah shell, berkas, atau log.

```bash
gh auth login
gh auth setup-git
git remote set-url origin https://github.com/Yudi8377/HITUNG-CERIA.git
git status --short --branch
git diff --check
branch="$(git branch --show-current)"
printf 'Branch yang akan dikirim: %s\n' "$branch"
git push -u origin "$branch"
```

Tinjau diff dan pastikan branch yang tercetak memang tujuan yang benar sebelum push. Perintah ini hanya mengirim branch aktif; jangan mengganti nama branch atau memakai `--force` tanpa pemeriksaan.

## 2. Siapkan Supabase

### Project baru / staging terisolasi

1. Gunakan project disposable non-produksi. Tinjau `supabase/PASANG-SUPABASE.sql`, lalu terapkan hanya pada staging; bundle membuat skema dasar dan tabel dashboard admin tanpa siswa/sekolah demo.
2. Setelah baseline dan `admin-sync.sql` tersedia, review `supabase/security-hardening.sql` secara terpisah dan terapkan di staging. File ini mengubah policy, grants, helper/RPC, serta view; jangan menjalankannya di project produksi.
3. Jalankan tes role dan alur aplikasi pada checklist staging di bawah sebelum mempertimbangkan promosi. Staging belum dikonfirmasi atau diuji.
4. Jangan jalankan `supabase/seed-demo.sql` pada project produksi; kode `CERIA1` diketahui publik dan RPC menerima pengiriman anonim. File itu hanya untuk project pengembangan terisolasi.

### Project yang sudah pernah dipasang

Jangan menjalankan ulang `schema.sql`, `admin-sync.sql`, bundle pemasangan, atau security-hardening langsung ke project live hanya karena file idempoten. Database yang sudah ada dapat berbeda dari sumber lokal. Untuk project ini, siapkan staging yang terisolasi, bandingkan skema, tinjau migration dan backup/rollback, kemudian validasi semuanya sebelum ada keputusan penerapan produksi. Tidak ada migration atau DDL/DML yang dijalankan selama audit.

**Temuan live read-only (14 Desember 2026; belum diperbaiki):** view `v_laporan_bulanan` dimiliki `postgres`, `reloptions = NULL`, dan privilege SELECT tersedia untuk `anon`; simulasi `SET LOCAL ROLE anon` membuktikan anon dapat SELECT view tersebut. Pengujian hanya memeriksa keberadaan baris, bukan membaca nilai agregat. Empat view aplikasi dan tabel-tabel bisnis/admin juga memiliki grants luas `anon`/`authenticated`; RLS mengurangi sebagian akses tabel, tetapi bukan pengganti ACL least-privilege. `v_laporan_bulanan` melewati RLS karena view dimiliki `postgres` dan `security_invoker` belum aktif. Policy live `p_class_write` memeriksa `is_head_or_admin()` pada `USING` tetapi tidak pada `WITH CHECK`, sehingga guru biasa dapat mencoba membuat kelas. `p_teacher_self` membatasi baris ke `auth.uid()`, tetapi grants UPDATE mencakup `role` dan `school_id`, sehingga self-promotion/perpindahan sekolah tampak mungkin secara policy; belum diuji memakai token akun guru. Helper `is_admin`, `is_head_or_admin`, dan `my_school_id` memberi EXECUTE kepada PUBLIC serta memakai `search_path=public`. Semua risiko ini tetap terbuka sampai staging membuktikan perbaikan. Pembuatan branch staging pada project ditolak karena branching memerlukan paket Pro atau lebih tinggi; tidak ada branch atau perubahan database yang dibuat. Jangan membuat project lain hanya untuk menghindari batas paket.

### Preflight lokal tanpa upgrade

`npm test` kini menjalankan `test/supabase-hardening-pglite-test.js`: test ini membuat database PGlite in-memory, memakai schema/auth shim dan data dummy, merekonstruksi ACL/policy berisiko yang ditemukan, lalu mengeksekusi `security-hardening.sql` dan menguji grants, RLS, view, helper, serta RPC. Tidak ada koneksi ke Supabase, data siswa, atau kredensial yang dipakai.

Hasil lokal terakhir: **25 pemeriksaan lulus** di PGlite/PostgreSQL 19.0. Ini hanya preflight mesin PostgreSQL; project Supabase live menggunakan PostgreSQL 17.12, dan test ini tidak menjalankan Supabase Auth/PostgREST atau token nyata. Jadi hasilnya bukan persetujuan produksi atau pengganti staging. Untuk validasi akhir, gunakan branching setelah paket yang sesuai diaktifkan atau staging resmi yang sudah tersedia dan disetujui.

### Checklist verifikasi staging (wajib sebelum mempertimbangkan produksi)

Jalankan pemeriksaan metadata berikut setelah migration diuji pada staging:

```sql
select c.relname, pg_get_userbyid(c.relowner) as owner, c.reloptions,
       has_table_privilege('anon', c.oid, 'select') as anon_select,
       has_table_privilege('authenticated', c.oid, 'select') as authenticated_select
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('v_laporan_bulanan', 'v_class_overview', 'v_student_progress', 'v_skill_mastery');

select
  has_column_privilege('anon', 'public.teachers', 'role', 'UPDATE') as anon_can_update_role,
  has_column_privilege('authenticated', 'public.teachers', 'role', 'UPDATE') as teacher_can_update_role,
  has_column_privilege('authenticated', 'public.teachers', 'school_id', 'UPDATE') as teacher_can_move_school,
  has_column_privilege('authenticated', 'public.teachers', 'full_name', 'UPDATE') as teacher_can_update_name,
  has_table_privilege('anon', 'public.admin_sekolah', 'SELECT') as anon_can_select_admin_table;

select policyname, qual, with_check
from pg_policies
where schemaname='public' and tablename='classes' and policyname='p_class_write';

select proname, has_function_privilege('anon', p.oid, 'EXECUTE') as anon_exec,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') as authenticated_exec
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname='public' and proname in ('is_admin','is_head_or_admin','my_school_id');
```

`v_laporan_bulanan` dan semua view aplikasi harus memuat `security_invoker=true`; SELECT view laporan dan tabel admin harus `false` bagi anon. `teacher_can_update_role`, `teacher_can_move_school`, `anon_can_update_role`, `anon_can_select_admin_table`, serta `anon_exec` untuk tiga helper harus `false`; `teacher_can_update_name` harus `true`; `with_check` policy kelas harus memuat `is_head_or_admin()`. Peran aplikasi internal tetap dapat mengeksekusi helper yang dibutuhkan oleh RLS.

Di staging, coba juga akses view laporan sebagai anon dan pastikan ditolak; jangan mengambil data agregat sensitif untuk menguji hal ini. Dengan akun dummy terpisah, verifikasi guru biasa tidak dapat membuat kelas, mengubah `role`/`school_id`, atau membaca/mengubah data sekolah lain; kepala sekolah dapat membuat kelas; dan RPC anak yang valid tetap berjalan sementara payload invalid ditolak. Uji pengumuman aktif untuk anon serta operasi dashboard admin hanya untuk akun admin.

### Buat sekolah, akun guru, dan kelas

1. **Project Settings → API**: salin Project URL dan **anon/public key** (atau publishable key).
2. Jangan pernah menyalin `service_role` atau secret key ke aplikasi web/APK, GitHub Pages, atau berkas repository.
3. Setelah staging lolos checklist, review dan persetujuan penerapan produksi selesai, barulah buat sekolah produksi dengan pemilik project dan simpan UUID hasilnya. Skrip pemasangan tidak membuat sekolah, kelas, atau siswa demo:

```sql
insert into public.schools (name, city, plan, max_students)
values ('Nama Sekolah', 'Kota', 'trial', 30)
returning id;
```

4. Buat akun di **Authentication → Users**, salin UID, lalu buat profil guru dengan UUID sekolah tersebut. Gunakan `head` untuk kepala sekolah yang perlu membuat kelas; gunakan `teacher` untuk guru biasa.

```sql
insert into public.teachers (id, school_id, full_name, role)
values ('USER-UID-GURU', 'SCHOOL-UUID', 'Nama Guru', 'head');
```

5. Buat kelas dengan kode acak enam karakter huruf/angka; jangan gunakan kode demo `CERIA1` di produksi. Untuk dashboard admin enterprise, tambahkan UID admin ke `public.admins` sesuai komentar di akhir `supabase/admin-sync.sql`.

## 3. Aktifkan GitHub Pages

Untuk project live yang diaudit, tunda sinkronisasi Supabase dari web/APK dengan data sekolah nyata sampai hardening lulus di staging dan penerapannya disetujui. Situs pemasaran statis tetap terpisah dan tidak memerlukan key Supabase.

1. Repository → **Settings → Pages** → **Source: GitHub Actions**.
2. Repository → **Settings → Secrets and variables → Actions**, buat secret:
   - `SUPABASE_URL`: URL project Supabase.
   - `SUPABASE_ANON_KEY`: anon/public key atau publishable key.
3. Jalankan workflow **Deploy ke GitHub Pages** atau push ke branch `main`.

Key publik memang akan muncul di bundle web karena aplikasi browser harus menggunakannya. Keamanan harus berasal dari RLS dan grant yang benar; GitHub Secrets hanya mengatur proses build, bukan menyembunyikan key di hasil situs.

URL setelah deploy:

| Halaman | URL |
|---|---|
| Situs produk | `https://yudi8377.github.io/HITUNG-CERIA/` |
| Aplikasi anak | `https://yudi8377.github.io/HITUNG-CERIA/app/index.html` |
| Dasbor guru | `https://yudi8377.github.io/HITUNG-CERIA/app/dashboard.html` |

## 4. Hubungkan tablet ke kelas

1. Buka aplikasi → **Pengaturan → Kode kelas → Atur**.
2. Masukkan kode kelas yang diberikan guru dan pilih **Simpan**.
3. Hasil belajar akan dikirim ke project Supabase saat online; hasil offline dapat masuk antrean lokal sampai koneksi kembali.

Saat cloud aktif, aplikasi mengirim nama panggilan, avatar, ID perangkat acak, dan hasil belajar (pulau/level, bintang, jumlah benar/salah, durasi, bahasa, dan delta keterampilan). Telemetri penggunaan terpisah dan **nonaktif secara default**; lihat `privacy.html` untuk rinciannya.

## Catatan keamanan

- Kebijakan RLS membatasi akses sesuai peran/sekolah hanya setelah skrip terbaru berhasil diterapkan dan diuji pada project aktif.
- RPC publik menerima kode kelas 6 karakter (sekitar 30 bit; kode dibuat dengan Web Crypto). Anggap kode sebagai capability, bukan autentikasi kuat. Validasi payload bukan rate limiting; sebelum penggunaan luas dengan data siswa, lindungi RPC melalui rate limit/API gateway atau Edge Function dan pantau penyalahgunaan.
- PIN dashboard lokal hanya pengunci kasual pada perangkat dan tidak mengenkripsi data.
- Untuk penghapusan data cloud, gunakan akun administrator project/sekolah dan kebijakan retensi yang disepakati.
