# Hitung Ceria — konsep platform sekolah modular

## 1. Tujuan dan batas produk

Satu produk inti yang dipelihara berkelanjutan, dengan paket berbeda per sekolah (tenant). Sekolah tidak memodifikasi kode: mereka meminta konfigurasi. Pengembang menentukan ketersediaan, memberi penawaran, lalu mengaktifkan hak akses yang disetujui. Guru menggunakan dashboard guru yang sudah ada untuk pembelajaran; bukan untuk mengubah harga atau kontrak.

Modul yang dicabut dari paket **dinonaktifkan aksesnya, bukan dihapus kode atau riwayat belajarnya**. Memasang kembali mengembalikan akses sesuai retensi data. Paket APK khusus yang benar-benar membuang aset adalah opsi distribusi lain, bukan arti default aktivasi.

Dashboard baru terpisah dari aplikasi anak, CMS situs publik, dan dashboard guru. Tidak ada perubahan isi/fungsi enam modul pembelajaran maupun pilihan bahasa global.

## 2. Peran dan kewenangan produksi

| Peran | Cakupan | Tidak boleh |
|---|---|---|
| Admin pengembang | Katalog/versi modul, penawaran, aktivasi tenant, rilis/rollback | Menganggap semua staf otomatis berhak melihat data anak |
| Admin sekolah | Paket sekolahnya, ajukan perubahan, terima/tolak penawaran, kelola guru sesuai izin | Mengaktifkan sendiri, mengubah tarif resmi, melihat sekolah lain |
| Guru | Kelas, kegiatan, kemajuan anak pada lingkup tugas | Harga/kontrak atau akses admin platform |
| Keuangan (tahap berikut) | Rekonsiliasi invoice, pajak, pembayaran | Memodifikasi materi atau data belajar |

Peran dihasilkan server dari membership terverifikasi, tidak dari URL, localStorage, nama sekolah, atau metadata pengguna yang dapat diedit sendiri. Provisioning admin pengembang dilakukan operator tepercaya. Identitas sekolah harus terkait user Auth; pilihan sekolah hanya menampilkan tenant yang menjadi wewenangnya.

## 3. Alur perubahan paket

1. Sekolah memilih paket target lengkap (modul tambahan dan yang dilepas), kapasitas siswa, periode, dan catatan kebutuhan.
2. Sistem menghitung estimasi berdasarkan versi tarif. Tidak langsung menambah akses.
3. Pengembang meninjau lalu mengirim snapshot penawaran: komponen biaya, diskon/tambahan, alasan, pajak, periode, tenggat, versi konfigurasi awal, serta syarat layanan.
4. Sekolah menerima atau menolak snapshot tersebut. Perubahan isi penawaran wajib menghasilkan versi/persetujuan baru.
5. Sesudah persetujuan dan syarat pembayaran diverifikasi sesuai kontrak, admin mengaktifkan paket melalui transaksi server.
6. Server menulis entitlement tenant dan audit secara atomik, menambah revisi konfigurasi, lalu perangkat menyinkronkan konfigurasi bertanda tangan.
7. Sekolah dan guru melihat akses baru. Pencabutan tidak menghapus rekam kemajuan.

Status: `submitted → quoted → accepted → active`; alternatif `rejected` atau `declined`. Penawaran kedaluwarsa tidak dapat disetujui/diaktifkan. Permintaan dibatalkan lalu diajukan ulang bila perlu. Cegah permintaan berjalan ganda dan aktivasi ganda. Jika revisi paket berubah sejak pengajuan, hentikan aktivasi dan minta persetujuan baru.

## 4. Model harga yang diusulkan — BELUM tarif resmi

Model awal: **biaya platform dasar + jumlah tarif modul + biaya kapasitas siswa**, dikalikan periode kontrak. Biaya implementasi, pelatihan, integrasi, materi pesanan, dan branding terpisah. Bahasa yang sudah tersedia tidak dipotong atau dijual ulang tanpa keputusan produk yang jelas.

Demo menggunakan Rp100.000/sekolah/bulan + tarif 6 modul (Rp20.000–Rp40.000/modul/bulan) + Rp2.000/kapasitas siswa/bulan, periode 1 atau 12 bulan. Angka ini hanya contoh mekanisme, bukan rekomendasi harga akhir maupun tagihan. Tidak ada diskon tahunan otomatis.

Penyesuaian harga oleh pengembang perlu alasan dan tercatat. Penawaran menyimpan snapshot agar perubahan katalog tidak mengubah kontrak lama. Produksi memerlukan tabel invoice, item biaya, jatuh tempo, pajak, settlement, refund dan pembaruan kontrak. Pencabutan tengah periode sebaiknya berlaku saat perpanjangan kecuali ada kesepakatan prorata tertulis. Tidak ada pembayaran otomatis di demo.

## 5. Arsitektur berkelanjutan

### Registry modul

Setiap modul memiliki ID stabil, nama, kategori, versi, status aktif/deprecated, minimal versi sistem, dependencies, harga dengan periode berlaku, manifest aset dan checksum. Enam ID demo: `pusat`, `flash`, `menulis`, `warna`, `cerita`, `cetak`. Ini unit paket bisnis awal; modul submateri dapat dipisah setelah audit dependensi. Jangan menyembunyikan navigasi saja lalu menganggap akses sudah aman.

### Pemisahan pembaruan

- **Sistem:** kode aplikasi/API, migrasi skema, kompatibilitas, kanal staging/pilot/stable, rilis bertahap dan rollback.
- **Materi:** konten/ilustrasi/audio berversi dengan checksum, peninjauan bahasa dan usia, asal/lisensi aset; referensi ke versi modul kompatibel.
- **Konfigurasi sekolah:** hak akses, kuota, periode kontrak, revisi dan masa berlaku; bukan salinan kode per sekolah.

Update materi harus bisa kembali ke versi sebelumnya. Jangan memuat skrip sewenang-wenang dari konten. Perubahan sistem yang tidak kompatibel memerlukan migrasi teruji dan minimum client version. Aktivasi tenant tidak berarti sudah merilis materi baru.

### Entitlement dan offline

API memeriksa tenant + role + entitlement pada setiap akses terlindungi. Client memeriksa manifest tersign untuk navigasi dan rute langsung. Konten offline yang sudah diunduh tidak dapat ditarik seketika; perlu lease/grace period (usulan 7 hari, belum keputusan final), waktu server, refresh, dan UX saat offline. Jangan menghapus hasil belajar saat lisensi berakhir. Materi publik yang telah masuk APK bukan DRM; bila perlindungan konten ketat dibutuhkan, evaluasi enkripsi/key lifecycle dan batasan perangkat.

### Data produksi yang diperlukan

`schools`, `school_memberships`, `module_catalog`, `module_releases`, `price_versions`, `package_requests`, `request_items`, `quotes`, `quote_items`, `contracts`, `school_entitlements`, `invoices`, `payment_events`, `release_channels`, `audit_events`. Gunakan foreign key tenant, RLS deny-by-default, RPC server dengan pemeriksaan peran dan row lock, harga dihitung ulang di server, idempotency key untuk aktivasi/webhook, audit append-only dan pengujian lintas tenant.

Selaraskan dengan `supabase/schema.sql`, `ems-platform-foundation.sql`, dan `security-hardening.sql` yang sudah ada setelah audit skema database sebenarnya. Jangan membuat identitas sekolah ganda tanpa rencana migrasi. Service role tidak pernah ada dalam browser. CMS publik tetap terpisah satu arah dari sistem sekolah.

## 6. Implementasi pada iterasi ini

**Sudah dapat dicoba:** dua dashboard landscape-first terpisah secara tampilan, katalog 6 modul, pilih/lepas modul, estimasi, kapasitas/periode, permintaan, penawaran dan diskon beralasan, terima/tolak/batal, tenggat penawaran, aktivasi paket demo, pemeriksaan revisi, dua sekolah contoh, riwayat aktivitas, filter dan ekspor JSON. Data demo bertahan di localStorage dan tersinkron antar-tab pada origin yang sama.

**Belum diimplementasikan/diaktifkan:** login/peran server, Supabase persistence, RLS lintas tenant, integrasi hak akses ke aplikasi anak/dashboard guru, manajemen staf sekolah, editor/upload/publikasi materi, pembayaran/pajak, rilis/rollback aktual, provisioning, dan deployment produksi dashboard. Katalog/harga demo tetap di kode; bukan panel pengubah tarif resmi. Audit lokal dapat diedit pengguna dan bukan bukti transaksi. Tidak ada migrasi database produksi atau perubahan paket pelanggan sebenarnya pada iterasi ini.

Dashboard ini adalah **prototipe fungsional alur bisnis**, bukan sistem SaaS komersial yang sudah aman untuk akun/data sekolah nyata. Peralihan peran melalui URL hanya alat demonstrasi, bukan autentikasi.

## 7. Tahapan berikutnya dan kriteria selesai

1. Konfirmasi unit modul, harga, model kuota, pajak, kontrak, serta grace period.
2. Audit Supabase aktual; staging dan migrasi membership/penawaran/entitlement. Uji admin palsu, akses lintas tenant dan penawaran yang dimanipulasi.
3. Hubungkan kedua dashboard ke Auth + API server; hapus pergantian peran demo dari produksi.
4. Integrasikan entitlement di beranda/rute/API dan dashboard guru tanpa mengubah bahasa global atau data belajar. Uji offline/pencabutan/perpanjangan.
5. Tambahkan registry rilis materi/sistem, preview, approval, kanal pilot, rollback dan audit.
6. Keuangan, invoice dan pembayaran terverifikasi; uji perangkat fisik dan pilot sekolah sebelum dijual luas.

Selesai produksi bila sekolah A tidak bisa membaca/menulis B, browser tidak bisa memalsukan harga/aktivasi, modul yang dilepas tertutup lewat rute langsung dan API sesuai kebijakan offline, kontrak lama tidak berubah saat tarif baru diterbitkan, rollback tidak merusak progres, dan seluruh alur memiliki audit server.

## Ekspansi back office dan bank materi

Kelanjutan konsep serta status implementasi terbaru berada di `docs/ERP-DAN-BANK-MODUL.md`: area ERP, CRM, Accounting, HRD & Payroll, Master Sekolah/Sales, bank submodul, serta prototipe numerasi 10–100 dan lembar bermain. Semua tetap di lingkungan demo internal, terpisah dari aplikasi publik.
