# Audit visual HC Anak Inti 104

## Penyebab dan perbaikan

Versi 103 memakai emoji sistem untuk tiga kartu beranda, benda hitung, huruf A–Z dan kosakata paket; 12 kata inti sudah memiliki gambar PNG. Cerita paket berupa teks/audio tanpa ilustrasi. Penghematan APK tidak mengharuskan penggantian ilustrasi menjadi emoji.

Versi 104 menggunakan ilustrasi animasi 3D yang dioptimalkan, bukan emoji untuk materi belajar:

- Tiga kartu menu dan kartu materi terpasang memakai ilustrasi.
- Angka: jumlah gambar apel tepat sesuai soal; tambah menampilkan kelompok benda, kurang menandai benda yang diambil. Nol tidak menampilkan apel.
- Seluruh 26 huruf mempunyai ilustrasi kata yang cocok, termasuk delapan ilustrasi baru untuk foto, obor, Quran, ular, vas, xilofon, yoyo dan zebra.
- Seluruh 115 makna kosakata berbagi ilustrasi yang sama pada 11 paket bahasa, sehingga tidak menduplikasi gambar sebelas kali. Paket bertanda tangan lama tetap kompatibel; audio/tanda tangan/konten paket tidak diubah.
- 17 cerita memiliki 222 sampul/halaman ilustrasi yang diambil dari sumber cerita lama, dipetakan menurut ID cerita dan nomor halaman.
- Ikon kontrol suara tetap simbol UI, bukan gambar materi belajar. Kata, huruf dan angka tetap teks yang dapat dibaca, tidak dibakar ke gambar.

`lite-app/art/index.json`: pemetaan, sumber dan SHA-256 seluruh 350 gambar WebP maksimal 256 piksel. Total gambar terpakai 2.103.320 byte; bukan ukuran APK. Gambar baru dihasilkan AI, sumber resolusi tinggi disimpan di cache lokal, hanya WebP teroptimasi masuk Git. Ilustrasi lama digunakan kembali; audit ini tidak menyertifikasi ulang asal/lisensi historis. Ini gaya animasi 3D, bukan aset resmi atau afiliasi studio Pixar.

`node scripts/prepare-lite-art.js` dengan sharp menyiapkan gambar teroptimasi dari sumber repo, termasuk delapan WebP custom yang dikomit. CI tidak memanggil layanan generasi gambar dan hanya menyalin gambar yang cocok dengan digest manifest. Inti menyertakan pustaka visual bersama sekitar 2,1 MB; audio/teks paket opsional tetap terpisah. Batas aset inti 5 MiB dan APK 20 MiB dipertahankan. Dimensi ini untuk layar ponsel/perangkat belajar, bukan cetak resolusi tinggi.

## Pemeriksaan

`node test/lite-art-browser-test.js`, juga `HC_LITE_BROWSER=webkit ...`: dekode semua 350 gambar, tiga kartu menu, 26 huruf, jumlah benda pada tambah/kurang/hitung, 12 kata inti, seluruh 115 kata paket Inggris, 13 halaman Danau Toba, tiga viewport dan galat halaman. `node test/lite-browser-test.js`: audio, pemasangan atomik, tanda tangan/hash, pembatalan, impor, progres dan gambar/audio setelah reload offline. `npm test` mencakup audit core/pack dan regresi produk lama.

## Pengiriman Android

Preview visual **HC Anak Inti 3D**, versionCode 104, `id.hitungceria.lite.art104`, dipasang terpisah agar tidak meminta pengguna menghapus APK 103/data lama akibat perbedaan kunci debug CI. Tidak ada migrasi progres antar paket Android. Jangan uninstall versi lama. Progres versi web tetap pada key dan origin yang sama. Produksi tetap memerlukan kunci Android stabil dan migrasi yang dirancang terpisah. Web baru tidak mengubah APK yang sudah terpasang.

Status ukuran APK dan tautan final diisi setelah build dan audit CI berhasil. Belum QA fisik J7 Pro/iOS; uji WebKit bukan sertifikasi perangkat.
