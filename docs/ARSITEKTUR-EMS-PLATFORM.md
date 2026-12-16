# Arsitektur Platform Hitung Ceria (EMS)

**Status saat ini: fondasi publik dan CMS internal sudah dibuat di branch; migration fondasi EMS/CMS dan hardening Supabase masih berupa file lokal yang belum diterapkan. Project Supabase yang sudah ada diaudit read-only; staging belum dipastikan dan panel belum di-host.** Dokumen ini membedakan implementasi repository dari bagian yang masih harus dilengkapi sebelum produksi.

## 1. Batas sistem

- **Situs umum** adalah HTML/CSS statis hasil kontrak konten yang disetujui. Tidak ada JavaScript runtime, Supabase client, token, login, atau koneksi jaringan dari halaman publik.
- **Aplikasi anak** hanya menjalankan pengalaman belajar dan sinkronisasi minimum.
- **Portal sekolah** memakai identitas terautentikasi dan RLS per `school_id`; peran sekolah tidak sama dengan peran tim platform.
- **EMS internal** mengelola operasi platform. Akses data anak bukan hak bawaan staf; akses khusus memerlukan tujuan, pembatasan waktu, dan audit.
- **CMS** menulis draf internal dan menerbitkan snapshot yang lolos allowlist. Snapshot diekspor melalui staf berwenang, ditinjau melalui PR, lalu dibangun menjadi situs publik statis. Tidak ada jalur balik dari situs publik ke EMS.

Path GitHub Pages saat ini masih berada pada satu origin. Walaupun halaman publik tidak menjalankan koneksi atau script, pemisahan path **bukan** batas origin. Karena itu prototipe superadmin localStorage tidak lagi disertakan pada bundle publik/Android, dan CMS internal hanya dibangun sebagai artefak terpisah yang harus di-host pada origin internal berbeda.

## 2. Kondisi dan perubahan repository

- Workflow Pages membangun landing dari `public-site/content.json` melalui `scripts/build-public-site.js`, lalu menaruh aplikasi pada `/app/`.
- `scripts/deploy.js` dan `scripts/build-web.js` mengecualikan `/admin/` serta `admin-dashboard.html` dari output publik/Android. Versi service worker dinaikkan agar cache lama yang memuat panel lokal dibersihkan.
- Sumber `/app/admin/` dan `/app/admin-dashboard.html` masih ada untuk kompatibilitas/pengujian lokal, tetapi keduanya memakai `localStorage`; **bukan panel EMS produksi** dan bukan sumber data pelanggan.
- Dasbor Guru `/app/dashboard.html` membaca data Supabase. Portal `/app/guru/` masih memiliki fitur penyimpanan lokal; pematangan portal sekolah dan uji RLS lintas tenant tetap diperlukan.
- Skema dasar Supabase mencakup `schools`, `teachers`, `classes`, `students`, hasil belajar, lisensi, dan telemetri. Audit live read-only menemukan ACL luas untuk `anon`/`authenticated`, helper `SECURITY DEFINER` ber-`search_path=public`, kolom `teachers.role`/`school_id` dapat di-update, dan policy insert kelas belum mewajibkan kepala/admin.
- `supabase/security-hardening.sql` menyiapkan perbaikan untuk ACL/RLS, helper dan RPC, view `security_invoker`, serta grants minimum. Uji read-only dengan `SET LOCAL ROLE anon` membuktikan anon dapat membaca baris view `v_laporan_bulanan`; nilai agregat tidak diambil. Preflight PGlite in-memory mengeksekusi migration pada schema dummy dan meluluskan 25 pemeriksaan, tetapi memakai PostgreSQL 19.0/auth shim, bukan Supabase Auth/PostgREST atau versi live 17.12. **Migration belum diterapkan; staging cloud ditolak oleh batas paket Pro; akses dengan token pengguna nyata belum diuji.**
- `supabase/ems-platform-foundation.sql` menambah rancangan terpisah untuk `platform_memberships`, audit, draf CMS, snapshot publik, validasi payload dan RPC publish/export. **File tersebut juga belum diterapkan ke Supabase.**
- `internal/cms/` menyediakan panel login CMS internal. `npm run build:cms` membuat bundle terpisah yang memerlukan URL dan anon/publishable key. Output tersebut tidak disertakan oleh workflow Pages publik.

## 3. Permukaan aplikasi yang dituju

| Permukaan | Tujuan | Batas akses |
|---|---|---|
| Situs publik | Produk, paket, bantuan, kebijakan | HTML/CSS statis; CSP melarang script dan koneksi; tidak memuat key |
| Aplikasi anak | Aktivitas belajar | API minimum untuk kelas/progres; data anak diminimalkan |
| Portal sekolah | Admin sekolah dan guru | Auth pengguna; RLS membatasi data pada sekolah/kelasnya |
| EMS + CMS | Superadmin dan staf internal | Origin internal; role platform terpisah; tindakan dicatat |

Situs pemasaran dan CMS tidak boleh dipasang pada origin yang sama untuk produksi. Domain/origin internal dan kebijakan hosting perlu disiapkan sebelum CMS dipakai.

## 4. Alur CMS satu arah

Kontrak statis adalah `public-site/content.json` dengan field allowlist `schemaVersion`, `brand`, `headline`, `intro`, `primaryAction`, `features`, dan `footerLinks`.

1. Editor menulis/memperbarui draf di panel `internal/cms/`; draf tersimpan di tabel Supabase yang hanya dapat dibaca/ditulis role CMS.
2. Publisher meninjau draf lalu memanggil RPC `cms_publish_public_site_home()`. Server memvalidasi struktur/tautan, membuat snapshot immutable berversi, dan menulis audit log.
3. Publisher memanggil RPC ekspor dari panel. Panel mengunduh hanya snapshot rilis terakhir sebagai `content.json`.
4. File hasil ekspor ditinjau melalui PR yang memperbarui `public-site/content.json`. CI menjalankan validasi dan membangun HTML dengan escaping. Merge PR adalah gerbang publikasi ke GitHub Pages.
5. Situs umum hanya menerima artefak HTML/CSS statis; ia tidak memanggil Supabase atau membaca draft/rilis melalui API. Rollback publik dilakukan lewat PR yang mengembalikan ekspor ke versi sebelumnya; histori snapshot CMS tetap tersimpan internal.

`PUBLIC_SITE_CONTENT_PATH` dapat menunjuk ke file ekspor pada proses build tepercaya. Jalur rilis saat ini sengaja memerlukan PR/review; otomatisasi pemindahan dari CMS ke repository belum dibuat.

## 5. Peran platform dan tenant

Fondasi SQL mendefinisikan `platform_superadmin`, `cms_editor`, `cms_publisher`, `finance`, `support`, dan `platform_auditor` pada tabel terpisah dari `teachers.role`. Keanggotaan harus diprovisikan operator tepercaya, bukan dari form/browser. CMS editor dapat mengelola draf; publisher dapat menerbitkan; anon tidak mendapat grant pada tabel CMS atau RPC.

Peran CRM/finance/support belum memiliki modul database yang lengkap. Jangan menerima `role`, `school_id`, atau `tenant_id` dari form/browser sebagai otoritas. RLS dan fungsi server harus mengambil otoritas dari JWT tervalidasi. `service_role`/`sb_secret_` hanya boleh berada pada secret server/CI; tidak pernah pada HTML, bundle, atau perangkat pengguna.

## 6. Cakupan EMS bertahap

1. **Fondasi identitas & tenant** — staging, keanggotaan, MFA platform, audit log, RLS dan tes negatif lintas sekolah.
2. **School Admin + Superadmin MVP** — onboarding sekolah, guru/kelas, trial/langganan, kuota, dukungan dan dashboard statistik agregat.
3. **CMS publik** — tersedia panel/source dan skema awal untuk beranda; perlu migrasi staging, uji akses, hosting internal, proses review dan promosi konten.
4. **CRM, tiket dan billing** — lead sekolah, paket, invoice, status pembayaran dan notifikasi belum diimplementasikan sebagai sistem terpusat.
5. **Akuntansi, HR dan payroll** — perlu kebutuhan, alur persetujuan, retensi data, kontrol akses dan kajian profesional sebelum dibuat/dioperasikan.
6. **ERP/integrasi** — inventori, pengadaan, rekonsiliasi dan integrasi berikutnya diprioritaskan setelah kebutuhan pilot.

Akuntansi perlu mengikuti SAK/PSAK dan aturan perpajakan Indonesia yang relevan. SNI umumnya bukan standar akuntansi. Payroll dan pengelolaan data karyawan memerlukan tinjauan hukum/akuntansi sebelum rilis.

## 7. Gerbang sebelum data nyata

- Jangan jalankan `supabase/security-hardening.sql` atau `supabase/ems-platform-foundation.sql` pada project produksi sebelum diff ditinjau dan migration identik lolos di staging terisolasi. Preflight PGlite lokal bukan staging Supabase; branching cloud memerlukan paket Pro atau lebih tinggi, dan tidak ada database yang diubah dalam audit ini.
- Di staging, uji dengan peran anon, guru biasa, kepala sekolah, admin sekolah, dan staf platform: `v_laporan_bulanan` tertolak untuk anon; view guru hanya mengembalikan tenant sendiri; guru biasa tidak dapat mengubah `role`/`school_id` atau membuat kelas; kepala sekolah bisa membuat kelas; pengguna admin hanya melihat tabel admin; pengumuman aktif tetap terbaca publik.
- Uji RPC anak (`class_info`, `submit_progress`, `track_event`) dengan payload valid dan invalid, lalu cek hasil sinkronisasi, antrean offline, laporan, dan view setelah hardening. Uji lintas tenant memakai data dummy staging, bukan data siswa produksi.
- Pastikan superadmin/support tidak otomatis melihat data pribadi anak; akses pengecualian harus terbatas dan diaudit.
- Matikan pendaftaran umum untuk akun internal; aktifkan MFA dan proses pemulihan akun.
- Tetapkan persetujuan sekolah/orang tua, retensi dan penghapusan data, backup/restore, monitoring, serta prosedur insiden.
- Uji validasi CMS di database dan build, penanganan XSS/tautan, rollback, dan alur PR.
- Host CMS hanya pada origin internal TLS terpisah dan jangan menambahkan artefaknya ke workflow Pages publik.

## 8. Yang belum selesai

Belum ada migration fondasi EMS/CMS atau security-hardening yang dijalankan, anggota platform yang diprovisikan, CMS yang di-host, deploy produksi, atau perubahan database live selama audit ini. Preflight PGlite lokal lulus, tetapi staging Supabase dan pengujian dengan token pengguna nyata belum dikonfirmasi. CRM, ERP, akuntansi, HR/payroll, ticketing, subscriptions, dan superadmin terpusat belum siap produksi. Perubahan repository ini menyiapkan fondasi dan jalur CMS satu arah, bukan klaim bahwa seluruh sistem enterprise telah selesai. Prototipe `localStorage` tidak boleh dipakai sebagai panel produksi atau sumber data pelanggan.
