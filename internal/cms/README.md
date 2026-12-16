# CMS Internal Hitung Ceria

Panel CMS terpisah untuk draf dan publikasi konten situs. Panel ini **tidak termasuk** dalam workflow GitHub Pages publik dan harus di-host pada origin internal yang berbeda dari pemasaran/aplikasi, dengan TLS serta kontrol akses organisasi.

## Prasyarat

1. Tinjau dan uji `supabase/ems-platform-foundation.sql` di project staging sebelum menerapkannya ke Supabase.
2. Matikan pendaftaran publik Supabase Auth; buat akun staf dengan proses undangan terkontrol.
3. Operator menambahkan keanggotaan `cms_editor` atau `cms_publisher` di `public.platform_memberships`. Superadmin memakai `platform_superadmin`. Peran platform bukan peran guru.
4. Aktifkan MFA untuk akun publisher/superadmin di proses operasional. Jangan memakai akun pribadi bersama.

## Build untuk hosting internal

```sh
CMS_SUPABASE_URL='https://<project-ref>.supabase.co' \
CMS_SUPABASE_ANON_KEY='<anon/publishable-key>' \
CMS_OUTPUT_DIR='/tmp/hitung-ceria-cms' \
npm run build:cms
```

URL harus HTTPS. Build menolak key dengan pola Supabase `service_role`/`sb_secret_`. Anon/publishable key bukan rahasia; semua otorisasi tetap harus ditegakkan oleh Auth, RLS, dan fungsi SQL. Kata sandi tidak disimpan; access token hanya hidup di memori tab dan perlu login ulang setelah refresh.

Unggah **isi folder output** ke hosting internal dengan origin terpisah, misalnya subdomain internal milik organisasi. Jangan menaruh `CMS_OUTPUT_DIR` di dalam situs publik. Jangan menambahkan langkah copy folder ini ke workflow Pages.

## Alur rilis konten satu arah

1. Editor masuk, mengedit JSON `home`, lalu **Simpan draf**. Ini hanya menulis ke tabel internal yang dilindungi RLS.
2. Publisher meninjau draf lalu memilih **Terbitkan versi**. RPC memeriksa allowlist payload dan menyimpan snapshot immutable serta audit log.
3. Publisher memilih **Unduh ekspor publik**. Panel hanya dapat mengekspor snapshot terakhir setelah login dan role check.
4. Tinjau file `content.json` dan buat PR yang mengganti `public-site/content.json`. GitHub Actions memvalidasi konten dan membangun HTML statis.
5. Merge PR menjalankan Pages; website publik hanya menerima HTML/CSS. Ia tidak memuat token, konfigurasi Supabase, API CMS, draf, atau data sekolah.

Situs publik tidak otomatis menerima data dari Supabase. Pemindahan file melalui PR adalah gerbang review dan rollback yang disengaja. Jangan pernah menaruh access token atau key internal ke repository atau artefak publik.

## Batas implementasi

Panel ini menangani konten halaman beranda saja. Ia bukan CRM/ERP, sistem penagihan, akuntansi, payroll, atau pengelolaan data sekolah. SQL belum diterapkan ke Supabase dan panel belum dideploy. Jangan gunakan dengan data produksi sebelum migration, kebijakan Auth/RLS, pengujian role, backup, dan prosedur insiden ditinjau.