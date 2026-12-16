# Kelanjutan platform multi-sekolah + tujuh modul pembeda

## Ringkasan status yang benar

Dua jalur dikerjakan dan diuji secara terpisah: (1) backend paket multi-sekolah + portal Auth, (2) tujuh prototipe pembelajaran interaktif. Kedua jalur memiliki batas kepercayaan berbeda. Aplikasi anak v101 dan dashboard guru tidak diubah dalam iterasi ini.

**Bukan klaim selesai SaaS komersial:** ERP/CRM/Accounting/HRD/Payroll yang terdahulu masih demo lokal. Backend baru pada iterasi ini mencakup paket sekolah/penawaran/hak akses peran/audit, bukan seluruh pembukuan atau payroll. Paket server belum menjadi enforcement pada aplikasi anak/API konten.

## Jalur 1 — backend yang bukan lagi logika localStorage

### Artefak

- `supabase/modular-platform.sql`: migrasi PostgreSQL aditif, menggunakan sekolah dan Auth yang ada.
- `internal/platform/connected.html` dan `connected.js`: portal login Auth; tidak mengambil peran dari URL atau data demo.
- `scripts/build-platform.js`: build portal internal terpisah; tidak menyertakan skrip domain demo.
- `test/modular-platform-db-test.js`: tes PostgreSQL terisolasi dengan PGlite, shim Auth lokal dan dua sekolah fiktif.
- `test/connected-portal-test.js`: tes kontrak UI dengan HTTP/Auth mock, bukan login pengguna nyata.

### Yang diimplementasikan

- Membership pengembang dan sekolah dikelola operator tepercaya, bukan browser. Hanya `platform_superadmin` boleh memberi penawaran/aktivasi; hanya `school_admin` tenant terkait boleh mengajukan/menyetujui/membatalkan. Viewer hanya membaca.
- RLS deny-by-default, tidak ada grant anon, business writes melalui RPC security-definer yang memeriksa Auth, role dan tenant. Guru/admin lama tidak otomatis menjadi admin platform.
- Harga dihitung server dari tarif aktif dan katalog siap rilis. Menolak modul draf, dependensi/induk yang hilang, jumlah ganda, kapasitas/periode invalid, serta tarif belum disahkan.
- Snapshot penawaran mempertahankan harga, nama, versi, periode dan item asli walau harga katalog berikutnya berubah. Perubahan versi materi setelah persetujuan memblokir aktivasi dan membutuhkan persetujuan baru.
- Alur submit → quote → accept → activate; alternatif reject/cancel; batas 7 hari. Lock dan indeks unik mencegah request berjalan ganda. Aktivasi dapat di-retry tanpa menggandakan perpanjangan.
- Pemeriksaan revisi paket dan sekolah aktif sebelum aktivasi. Audit append-only mencatat aktor server.
- Kontrak awal ini **mengganti paket lama dan memulai periode baru saat aktivasi**, tidak melakukan prorata/refund/perpanjangan otomatis. Informasi ini disimpan di snapshot. Harga belum termasuk pajak; syarat pembayaran harus diperiksa manual. Jangan pakai sebagai kontrak produksi tanpa peninjauan komersial.
- Token Auth hanya di memori tab, tidak localStorage. Session refresh otomatis belum ada; pengguna masuk lagi bila token kedaluwarsa. Logout membersihkan tampilan dan token, termasuk bila panggilan logout jaringan gagal.
- Tanpa konfigurasi portal menolak login, **tidak fallback ke akun/demo**. Browser tidak menerima service-role key.

### Audit koneksi dan deployment

Connector Supabase berhasil memeriksa metadata project `HITUNG CERIA 3D` yang aktif. Tabel `schools`, `teachers` dan skema kolom yang dibutuhkan telah dikonfirmasi; tabel platform baru belum ada pada project saat audit.

**Tidak ada migrasi atau perubahan data pada project Supabase aktif dalam iterasi ini.** Migrasi diuji pada PostgreSQL lokal terisolasi terlebih dahulu. Tidak mengambil kredensial atau isi data anak. Akun operator, anggota sekolah, katalog rilis dan tarif nyata sengaja tidak dibuat/diisi otomatis.

Deployment berikutnya memerlukan backup/review perubahan pada staging, penerapan migrasi sekali, provisioning user Auth yang benar, persetujuan tarif, serta hosting internal. Jangan mengisi email/UUID contoh tes ke produksi. Role tidak dapat diangkat sendiri dari browser. Skrip migrasi ini bukan migrasi idempoten untuk dijalankan berulang.

Build dari root dengan environment `PLATFORM_SUPABASE_URL` dan `PLATFORM_SUPABASE_ANON_KEY` (publishable/anon, bukan service role): `npm run build:platform`. Output `internal-platform-dist/` hanya portal terautentikasi; deploy pada origin internal terpisah, bukan GitHub Pages/aplikasi anak. Tambahkan konfigurasi Auth origin sesuai host saat deployment. Halaman `connected.html` pada preview sumber sengaja terkunci tanpa konfigurasi.

Belum tersedia: provisioning UI, master harga/rilis via UI, email notifikasi, invoice/pembayaran, pencabutan lease offline, entitlement enforcement pada aplikasi anak, pengamanan seluruh ERP lama, serta audit keamanan project Supabase menyeluruh.

## Jalur 2 — tujuh modul yang sekarang dapat dimainkan

Buka Live Preview dashboard → Master Modul & Submodul → tombol prototipe terkait. Semua juga dapat dipilih melalui `explorers.html`. Status katalog berubah **rancangan → prototipe**, bukan menjadi produk siap rilis.

| Modul | Fungsi yang benar-benar berjalan | Batas akurasi/keselamatan |
|---|---|---|
| Lab Benda Sehari-hari | 3 percobaan (apung/tenggelam, bayangan, campur cat), dugaan, konfirmasi pendamping, hasil pengamatan dan refleksi tersimpan | Mengizinkan hasil berbeda; konteks eksperimen dijelaskan, bukan memaksakan tebakan benar. Air dangkal/senter sejuk/cat aman dengan pengawasan; tanpa api/bahan kimia rumah tangga |
| Kota Ramah Semua | Graf jalur yang dapat dipilih, rute dengan tangga dibandingkan taman–ramp–perpustakaan, reset dan diskusi | Penyederhanaan; tidak mengklaim tanpa tangga otomatis memenuhi standar bangunan aksesibel nyata |
| Kebun Mini Kelas | Rencana fleksibel 4 minggu, catatan tanggal/tahap/tinggi opsional, urut waktu, persistensi, hapus dan cetak | Tidak mengarang pertumbuhan; tanggal masa depan/duplikat dan ukuran invalid ditolak. Pilih tanaman aman, cuci tangan dan hindari pestisida |
| Orkestra Benda Aman | 8 ketukan dengan jeda/bunyi, tempo 50–120, audio satu putaran, stop, pola tersimpan | Bunyi sintetis sebagai penanda ritme, bukan rekaman instrumen. Audio berhenti saat keluar modul/tab; tanpa mikrofon |
| Studio Cerita Tanpa Jawaban Tunggal | Tokoh/latar fiksi, teks adegan bebas, tambah hingga 12 adegan, ubah urutan, hapus, simpan dan cetak | Tidak mengklaim studio menggambar bebas atau narasi otomatis; pendamping dapat menulis cerita anak tanpa identitas pribadi |
| Pasar Mini Nusantara | 4 jenis barang, kuantitas, hitung total, bekal 10 keping, tolak saat kurang, kembalian tepat, struk mainan | Harga latihan/keping mainan, bukan jual-beli nyata; tidak ada integrasi checkout/iklan belanja |
| Peta Rasa & Ruang Tenang | Pilihan emosi tokoh fiksi, strategi dukungan, latihan meminta bantuan, jeda 20 detik opsional dan tombol berhenti | Pilihan perasaan **tidak disimpan**. Bukan diagnosis, asesmen psikologis atau terapi; tidak memaksa napas/pengungkapan perasaan anak |

### Privasi dan akses

Data prototipe lain tersimpan lokal pada satu browser: pengamatan eksperimen/tanaman, pola, adegan dan struk mainan. Tidak ada nama/profil anak yang diminta, unggah foto, rekaman suara atau koneksi keluar. Catatan bebas tetap harus dijaga dari data pribadi. Tombol hapus menghapus hanya namespace prototipe, tidak menghapus progres aplikasi anak. Data lokal bukan bukti aktivitas sekolah atau audit server. Jangan pakai prototipe untuk menyimpan data pribadi anak atau pegawai.

### Kesiapan materi

Bahasa tujuh prototipe ini **Indonesia**, belum seluruh 11 bahasa. Materi lama 11 bahasa tidak dikurangi. Ilustrasi/animasi final, variasi aktivitas lengkap, aksesibilitas pendamping, review guru PAUD/ahli inklusi, native-speaker review, uji fisik bersama anak dan lisensi distribusi harus dituntaskan sebelum status ready. Prototipe tidak ikut APK/public build dan tidak otomatis dapat ditawarkan sebagai modul berbayar.

## Pengujian yang lulus

- `npm test`: seluruh regresi aplikasi yang ada + domain eksplorasi + PostgreSQL backend.
- Backend PostgreSQL: **28 pemeriksaan** keamanan/alur, termasuk anonim, lintas tenant, viewer, self-promotion, direct writes, harga server, dependencies, consent, kedaluwarsa, snapshot harga/versi, revisi usang, audit dan retry aktivasi.
- `npm run test:connected`: build tanpa demo, penolakan secret key, fail-closed, kontrak Auth/RPC, tidak mengirim harga/peran dari klien, token tidak dipersist dan logout. HTTP/Auth mock; bukan uji Auth Supabase live.
- `npm run test:explorers:browser`: tujuh alur aktivitas, persistensi, aritmetika tepat, no emotion storage, stop audio, XSS escaping, **21 kombinasi modul/viewport**, mode cetak dan tidak ada request ke luar origin.
- Regresi dashboard paket dan back office lama tetap lulus.

Tes backend dan tes UI dijalankan pada jalur paralel yang independen. Kelulusan otomatis tidak menyatakan efektivitas pedagogis atau keamanan semua project produksi telah tervalidasi.
