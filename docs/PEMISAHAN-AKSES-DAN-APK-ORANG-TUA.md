# Pemisahan akses dan APK orang tua

## Empat ruang

| Kelompok | Ruang | Isi dan batas |
|---|---|---|
| Client: sekolah/guru | `/akses/sekolah.html` | Tautan dashboard guru lama; peninjauan kegiatan dan demo kurikulum/laporan. Tidak memuat operasional pengembang sebagai fitur sekolah. |
| User: anak/pelajar | `/akses/anak.html`, `/app/`, APK anak `id.hitungceria.app` | Materi belajar lama dipertahankan. APK tidak diganti oleh APK orang tua. Materi baru belum otomatis masuk APK. |
| Orang tua/wali | `/akses/orang-tua.html`, `/orang-tua/`, APK baru `id.hitungceria.parent` | Pembaca laporan saja. Tidak ada pergantian peran ke guru/developer, pencarian anak publik, ERP, permainan, atau impor JSON guru yang belum diverifikasi. |
| Pengembang | `/akses/pengembang.html` | Delapan area back-office demo. Portal bisnis produksi tetap belum dipublikasikan; URL publik bukan pemberian hak admin. |

Pintu pengelompokan: `/akses/index.html`. Situs utama menautkannya. Semua halaman eksplorasi diberi tautan kembali dan keterangan area peninjauan/demo. Pemisahan halaman **bukan** otorisasi server atau pemisahan origin. Data nyata tidak boleh disimpan dalam form demo yang masih menggunakan localStorage.

## APK orang tua v0.1.0-preview

Dibangun di proyek Android baru yang digenerasikan dalam `.cache/parent-android`, bukan menimpa direktori Android anak. ID aplikasi berbeda sehingga dapat dipasang berdampingan. Hanya empat berkas sumber web orang tua dimasukkan; tidak ada web payload anak atau back-office. Build memeriksa kecocokan byte dan identitas native serta izin sensitif.

- Contoh fiktif dapat dibuka tanpa akun dan selalu dilabeli contoh.
- Login riil memakai Auth dan RPC `hc_family_feed`, bukan parameter ID anak dari klien.
- Konfigurasi sumber sengaja `null`: login terkunci sampai backend keluarga serta penautan wali diverifikasi.
- Token dan laporan hanya di memori, tidak disimpan localStorage/sessionStorage. Logout, app disembunyikan, kedaluwarsa atau 10 menit tanpa aktivitas membersihkan sesi.
- Native Android menonaktifkan backup, cleartext, debugging WebView dan memakai FLAG_SECURE untuk membatasi tangkapan layar/rekaman. Ini bukan jaminan terhadap perangkat yang sudah dikompromikan.
- Tidak ada kamera, mikrofon, lokasi, kontak, analitik, iklan atau push notification.
- Mendukung orientasi mengikuti perangkat dan layout ponsel/tablet. Belum pengujian perangkat fisik.
- APK masih debug-signed pratinjau, bukan paket Play Store atau aplikasi dengan layanan laporan nyata yang sudah aktif.

## Backend yang disiapkan, belum diterapkan

`supabase/family-reports.sql` terpisah dari demo pendidikan dan migrasi platform sebelumnya:

- Daftar pelajar, staf sekolah dan hubungan wali dikelola melalui provisioning tepercaya, bukan pendaftaran mandiri klien. Link aktif memerlukan tanggal verifikasi.
- Guru berwenang di sekolah membuat draf bukti, bantuan, tujuan, tindak lanjut dan label kurikulum.
- Penelaah sekolah dengan identitas berbeda menerbitkan draf setelah mencatat hasil telaah. Hanya laporan terbit tersedia di feed.
- Wali hanya menerima laporan anak yang masih ditautkan aktif ke akun Auth-nya. Pencabutan tautan berlaku pada permintaan feed berikutnya; sesi layar lama juga ditutup ketika aplikasi disembunyikan/tidak aktif, tetapi pencabutan tidak dapat menarik kembali data yang sudah sempat dilihat.
- Tidak ada grant baca/tulis tabel langsung ke klien atau fungsi self-link. Feed membatasi maksimal 200 laporan terbaru per permintaan; paginasi riwayat belum dibuat.
- RLS semua tabel aktif; fungsi SECURITY DEFINER memiliki search_path tetap dan pemeriksaan sekolah/aktor.

Migrasi ini **belum dieksekusi di Supabase aktif**. Tidak ada data anak, orang tua, akun atau hubungan keluarga yang dibuat otomatis. Demo kurikulum/laporan lokal tidak mengirim laporan ke APK. Aktivasi nyata memerlukan staging, alur penerbitan guru terautentikasi, verifikasi wali oleh sekolah, kebijakan privasi/retensi dan persetujuan yang sesuai, mekanisme koreksi laporan, audit operasional dan pengujian akun riil lintas sekolah. Setelah itu saja konfigurasi aplikasi diisi ulang dan APK dirilis ulang dengan signing produksi.

## Pengujian

- `npm test` mencakup batas bundle audiens dan 20 pemeriksaan PostgreSQL terisolasi untuk akses wali, draf tersembunyi, lintas sekolah, penelaah independen, larangan self-link/tulis langsung, pencabutan dan publikasi idempoten.
- `test/parent-browser-test.js`: layar terkunci, contoh fiktif, mock Auth/RPC, escaping, penyimpanan kosong, logout/pembersihan saat disembunyikan dan empat ukuran/orientasi. Bukan E2E Supabase langsung.
- Pipeline terpisah membangun APK, memeriksa payload dan menerbitkan prerelease orang tua tanpa mengganti penanda Latest APK anak.

## Installer terbit

Build Android CI `49859225288` berhasil, termasuk verifikasi byte payload dan application ID/versi native/izin melalui aapt. APK berukuran 4.060.805 byte tersedia pada prerelease `parent-preview-49859225288`:

https://github.com/Yudi8377/HITUNG-CERIA/releases/download/parent-preview-49859225288/Hitung-Ceria-Orang-Tua-v0.1.0-preview.apk

Checksum SHA-256 disediakan sebagai aset `.apk.sha256` pada rilis yang sama. Build dari sumber `7449b289e05ba742951dbcb545d348872b038728`. Pengujian ini tidak menggantikan uji perangkat fisik atau aktivasi backend.
