# Ekspansi dashboard pengembang dan bank materi

## A. Dua jenis modul yang berbeda

**Modul bisnis**: ERP, CRM, Accounting, HRD & Payroll, dan Master Data adalah perangkat internal perusahaan pengembang. Sekolah tidak otomatis mendapat akses ke data keuangan/pegawai perusahaan.

**Modul belajar**: produk yang dapat dilisensikan per sekolah. Struktur: keluarga modul → submodul → paket materi → versi rilis. Modul induk menampung dependensi; submodul dapat dijual terpisah hanya setelah hak akses, materi, harga dan kontraknya benar-benar mendukung hal itu.

Tidak mencabut fungsi pembelajaran yang telah ada, tidak mengganti dashboard guru, dan tidak mengubah bahasa global.

## B. Dashboard pengembang yang dibuat pada iterasi ini

| Area | Fungsi demo yang berjalan | Masih diperlukan untuk produksi |
|---|---|---|
| Ringkasan platform | Permintaan paket, penawaran, persetujuan, aktivasi demo, riwayat dan ekspor | Auth, RPC transaksi, RLS, entitlement aplikasi |
| ERP / operasional | Tambah pekerjaan, PIC, tenggat dan ubah status | Proyek/implementasi sekolah, pengadaan, vendor, stok cetak, fulfillment, SLA, persetujuan biaya |
| CRM | Tambah prospek sekolah, kontak contoh, penugasan sales, pipeline dan catatan | Histori komunikasi, reminder, consent, konversi tenant/kontrak terverifikasi |
| Accounting | Jurnal dua baris seimbang, referensi unik, rekap akun dan saldo D−K | COA berhierarki, periode/tutup buku, koreksi melalui reversal, AP/AR, rekonsiliasi bank, pajak, invoice, accrual/deferred revenue, laporan resmi dan audit server |
| HRD & Payroll | Master pegawai contoh, gaji/tunjangan/potongan, snapshot neto per pegawai-periode, cegah duplikasi simulasi | Kontrak, absensi, cuti, lembur, prorata, THR, BPJS, PPh 21, persetujuan payroll, slip resmi, transfer dan retensi data pegawai |
| Master Modul & Submodul | Katalog berjenjang, status, tujuan, dependensi, pencarian, filter dan minat pengembangan | CRUD katalog terotorisasi, harga efektif, produksi/upload/review/rilis/rollback dan penjualan submodul |
| Master Sekolah | Daftar dan konfigurasi dari sumber demo paket yang sama | Provisioning, verifikasi sekolah, akun/staf dan isolasi tenant |
| Master Sales | Tambah sales contoh, wilayah, persentase komisi usulan, jumlah prospek | Penugasan berbasis ID, target, rekonsiliasi komisi, payout dan clawback |

Data disimpan lokal dan dapat dimodifikasi oleh pengguna browser. Ini bukan ERP atau pembukuan produksi. Tidak boleh diisi data sekolah, pegawai, rekening, gaji atau kontak pribadi nyata.

### Integrasi bisnis produksi yang dituju

Prospek CRM → demo/negosiasi → permintaan paket → penawaran disetujui → kontrak → invoice → pembayaran terverifikasi → aktivasi sesuai kontrak → implementasi ERP → pemantauan dan perpanjangan. Komisi sales bukan persentase nilai prospek; basis dan waktunya harus ditentukan dalam kebijakan tertulis, misalnya atas penerimaan bersih yang memenuhi syarat.

Payroll yang disetujui menghasilkan accrual beban/utang gaji sesuai kebijakan akuntansi; pembayaran menutup utang tersebut. Demo **tidak melakukan posting otomatis**. Nilai kontrak di dashboard tidak boleh dianggap pendapatan tunai. Pengakuan pendapatan langganan dipisahkan dari penerimaan uang dan ditinjau akuntan.

Pembagian akses produksi: owner/platform admin, operasi, sales/CRM, keuangan, HR/payroll, editor materi, reviewer/publisher, auditor. Terapkan least privilege dan pemisahan pembuat–pemeriksa; data gaji dibatasi HR/keuangan berwenang, bukan semua admin.

## C. Katalog materi yang dipersiapkan

### Tersedia dalam aplikasi yang ada

Pusat Belajar, Flash Card, Latihan Menulis, Mewarnai, Cerita Rakyat dan Cetak. Koleksi **Cerita Rakyat Nusantara 17 cerita** adalah subkoleksi dari pembaca cerita yang sudah ada, bukan konten baru. Status tersedia tidak menyatakan materi telah lolos review pedagogis/native-speaker baru.

### Prototipe tambahan yang sudah bisa dicoba di lab internal

**Tangga Angka 10–100**, dengan submodul:

10–20, 20–30, 30–40, 40–50, 50–60, 60–70, 70–80, 80–90, 90–100.

- Setiap tahap mempunyai aktivitas hitung kelompok sepuluh dan angka berikutnya.
- Batas rentang diulang untuk penguatan, bukan dua produk yang dihitung ganda dalam harga.
- Representasi jumlah benar-benar terdiri dari objek sesuai jumlah, dikelompokkan maksimal sepuluh.
- Umpan balik mencoba lagi tanpa hukuman/skor peringkat.
- Level di atas 50 tidak dipaksakan untuk semua anak PAUD: gunakan asesmen kesiapan dan pendampingan.
- **Lembar Bermain**: lembar A4 cetak sesuai tahap, kegiatan hitung kelompok, lengkapi urutan, serta kreasi permainan sendiri dan catatan observasi guru.

Buka `internal/platform/numerasi.html` melalui server demo atau tombol di katalog. Ini contoh materi interaktif dan cetak yang berfungsi, **belum masuk aplikasi anak, belum terhubung lisensi, belum merupakan paket materi lengkap, dan belum siap dijual**. Level dapat dipilih di lab. Template cetak memakai dialog cetak browser, bukan editor PDF produksi.

### Rancangan pembeda untuk dikembangkan

| Modul / submodul | Nilai pembeda yang dituju | Bentuk |
|---|---|---|
| Petualangan Pilihan Baik | Cerita bercabang dengan alasan pilihan dan diskusi akibat, bukan sekadar kuis benar/salah | Submodul cerita |
| Cerita dari Kampungku | Cerita lokal sekolah yang dikurasi tanpa data pribadi anak | Submodul cerita |
| Lab Benda Sehari-hari | Siklus prediksi → eksperimen nyata → refleksi | Layar + aktivitas offline |
| Detektif Pola & Langkah | Logika langkah diteruskan ke permainan lantai | Interaktif + kartu arah |
| Kota Ramah Semua | Merancang rute untuk beragam kebutuhan dengan tinjauan inklusi | Kolaboratif |
| Kebun Mini Kelas | Proyek tanaman nyata beberapa minggu tanpa unggah foto anak | Observasi jangka panjang |
| Orkestra Benda Aman | Membuat ritme dengan tepuk/benda aman, tanpa merekam suara anak | Musik dan kreasi |
| Pasar Mini Nusantara | Numerasi kontekstual, berbagi dan percakapan lewat bermain peran | Simulasi + cetak |
| Peta Rasa & Ruang Tenang | Bahasa emosi dan meminta bantuan, bukan diagnosis psikologis | Cerita + panduan guru |
| Studio Cerita Tanpa Jawaban Tunggal | Kreasi alur/tokoh bebas dan dokumentasi proses tanpa peringkat | Studio visual |
| Kartu Misi Rumah–Sekolah | Menghubungkan kegiatan kelas dan percakapan keluarga | Submodul cetak |
| Panggung Cerita Kertas | Tokoh/panggung kertas untuk menceritakan ulang | Submodul cetak |

Ini **usulan diferensiasi**, bukan klaim eksklusif atau hasil riset pasar bahwa pesaing tidak memilikinya. Modul-modul tersebut belum dibuat kecuali prototipe numerasi/lembar bermain yang dijelaskan di atas.

## D. Agar benar-benar siap ketika diminta sekolah

Bank siap jual harus memuat lebih dari judul: tujuan pembelajaran, indikator kesiapan, storyboard, jumlah sesi/aktivitas, konten lengkap, aset dan lisensi, audio/terjemahan, panduan guru, lembar offline, aksesibilitas, hasil QA perangkat, dependensi, manifest checksum, versi rilis, harga dan kontrak.

Lifecycle: **rancangan → produksi → review ahli/bahasa/lisensi → QA → pilot sekolah → siap rilis → deprecated**. Prototipe adalah cabang uji sebelum rilis, bukan jalan pintas mengubah label “rancangan” menjadi “siap”.

Sebelum rilis, uji bahwa dependensi lengkap, batas level tepat, jumlah objek benar, output cetak terbaca, tidak menyimpan pilihan materi sebagai bahasa global, akses tenant tidak bocor, dan pelepasan submodul tidak menghapus progres. Jangan aktifkan label “siap” hanya karena ada permintaan penjualan.

## E. Pengujian iterasi

- `npm test`: regresi aplikasi dan domain paket demo/katalog.
- `npm run test:platform:browser`: alur paket sekolah sampai aktivasi demo.
- `npm run test:backoffice`: CRM, ERP, sales, jurnal seimbang/duplikat, payroll/duplikat periode, pencarian/hierarki katalog, semua 9 tahap numerasi, mode cetak, reset, serta 24 kombinasi halaman/ukuran layar.

Belum ada koneksi database/pembayaran atau rilis dashboard produksi. Halaman anak, materi lama dan dashboard guru tidak diubah.

## Kelanjutan implementasi

Tujuh rancangan pembeda kini memiliki prototipe fungsional pada `internal/platform/explorers.html`. Backend paket multi-sekolah dan portal Auth juga telah dibuat dan diuji terisolasi (belum diterapkan pada Supabase aktif). Status aktual dan batasannya diperinci dalam `docs/PLATFORM-DAN-TUJUH-EKSPLORASI.md`; status prototipe tidak berarti siap dijual atau sudah masuk APK.
