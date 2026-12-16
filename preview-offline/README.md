# Preview offline — tujuh modul

Buka file `Hitung-Ceria-Preview-Offline.zip` di GitHub lalu pilih **Download raw file** (ikon unduh). Setelah diunduh, ekstrak seluruh ZIP, kemudian buka `index.html` untuk dashboard atau `explorers.html` untuk tujuh modul.

Alternatif: unduh `Tujuh-Modul-Eksplorasi.html` dengan tombol **Download raw file**, lalu buka berkas hasil unduhan di browser. Versi HTML mandiri tidak memerlukan ekstraksi maupun server.

Prototipe Bahasa Indonesia untuk dicoba bersama pendamping; belum ditinjau ahli. Bukan APK atau rilis produksi. Data lokal bergantung browser; gunakan cadangan JSON. Portal database memang terkunci tanpa konfigurasi.

Berkas ini sengaja disimpan untuk menyediakan unduhan peninjauan ketika preview/lampiran percakapan tidak dapat diakses.

## Kurikulum dan laporan

Dalam ZIP terbaru, buka `education.html`. Alternatif satu berkas: unduh `Kurikulum-dan-Laporan.html` lalu buka di browser. Pilih peran demo pengembang untuk membuat versi kurikulum, penelaah untuk meninjau, pengembang untuk aktivasi, lalu guru untuk mencatat bukti dan menyetujui laporan. Wajib memakai data fiktif: pergantian peran lokal bukan autentikasi. Seluruh alur ini belum terhubung ke Supabase atau AI eksternal.

Paket dibangun ulang dengan `python3 scripts/build-offline-preview.py`.

## Form detail back-office

ZIP terbaru memuat delapan area form detail pada dashboard pengembang. Alternatif unduh `Form-Enterprise.html` sebagai satu berkas mandiri. Gunakan data fiktif. Alur persetujuan, revisi, arsip dan ekspor masih lokal, bukan otorisasi atau transaksi produksi.

## Bank lengkap terbaru

Buka `bank.html` di ZIP untuk 35 entri atau unduh `Bank-Lengkap.html`. Sebelas kegiatan tambahan ada di `Kegiatan-Tambahan.html`; rentang angka di `Tangga-Angka.html`. Tujuh entri aplikasi lama menuju aplikasi online (butuh internet), sedangkan prototipe baru di ZIP dapat dibuka lokal. Status prototipe bukan review ahli/sertifikasi atau layanan produksi.
