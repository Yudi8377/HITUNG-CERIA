# Uji Cerita Rakyat Nusantara — v97

**Pembaruan v98:** hambatan pustaka Chromium telah diatasi untuk uji browser nyata. Seluruh 222 MP3 Arab kini diuji mulai putar, kemajuan waktu dan PCM tidak hening pada sumber dan salinan aset Android. Lihat `PERBAIKAN-AUDIO-ARAB-CERITA.md` untuk hasil terbaru, koreksi jalur autoplay/pembaruan, dan batas perangkat pengguna.

## Cakupan selesai

- 17 cerita, 205 halaman sumber, 11 bahasa: id, en, ar, zh, hi, es, fr, ja, ko, pt, ru.
- 170/170 pasangan cerita/bahasa tambahan lengkap dengan judul, moral, dan halaman sejajar sumber. Tidak menghitung fallback sebagai terjemahan.
- Narasi Indonesia: 222 MP3 asli. Narasi Arab: 222 MP3 sintetis lokal (17 sampul + 205 halaman), tanpa ketergantungan paket suara perangkat.
- Sembilan bahasa tambahan selain Arab masih menggunakan speechSynthesis dengan suara perangkat yang bahasanya cocok. Bukan rekaman offline untuk semua bahasa. Kegagalan suara diberitahukan, tidak diganti diam-diam ke bahasa Indonesia.
- Pemilih bahasa bersifat lokal dalam sesi modul. Preferensi global tetap hanya di beranda. Ilustrasi dan isi sumber Indonesia dipertahankan.

## Hasil pengujian yang dijalankan

1. `node tools/audit-story-languages.js`: 170/170, lengkap. Matriks per cerita ada di `STATUS-TERJEMAHAN-CERITA.md`.
2. `node test/story-language-test.js`: seluruh 17 cerita wajib lengkap dalam 11 bahasa; SHA-256 teks untuk 222 audio Arab cocok; setiap berkas ada; rute audio tanpa suara Arab perangkat lulus. Kegagalan audio, penggantian bahasa, dan kegagalan sintesis perangkat ditangani tanpa bahasa pengganti yang salah.
3. `node test/story-complete-test.js`: integrasi DOM memakai HTML dan urutan script asli, bukan daftar ID elemen buatan. Memeriksa 187 kombinasi cerita/bahasa dan 2.442 tampilan sampul/halaman beserta 2.442 rute narasi. Mencakup sebelumnya, berikutnya, selesai, ulang, cerita lanjut (termasuk putaran ke cerita pertama), rak, 11 preferensi awal, RTL, aset gambar, perubahan bahasa cepat saat animasi, dan pembatalan audio saat meninggalkan halaman.
4. Dekode FFmpeg seluruh 444 MP3 Indonesia + Arab: lulus. Ini uji integritas berkas, bukan mendengarkan atau memverifikasi pelafalan.
5. `npm test`: seluruh suite lulus.
6. `npm run deploy:build`: www dan deploy/app, masing-masing 5.508 berkas / 215,8 MB, mode offline tanpa konfigurasi cloud.
7. Perbandingan byte sumber terhadap kedua output build untuk 245 berkas cerita/terjemahan/audio Arab: cocok. Build terakhir juga menyalin perbaikan pemberitahuan kegagalan speechSynthesis.
8. `npm audit --audit-level=moderate`: 0 kerentanan saat dijalankan. `git diff --check`: lulus; hanya peringatan normalisasi CRLF pada berkas BAT lama.

## Perbaikan tambahan yang ditemukan saat audit

- Tiga cerita terakhir (Sangkuriang, Lutung Kasarung, Jaka Tarub) dilengkapi sembilan terjemahan lain, tanpa menimpa versi Arab yang sudah memiliki audio.
- Label video, pesan video belum tersedia, tutup, sumber, dan lisensi dilokalkan ke 11 bahasa. Nama sumber dan kode lisensi asli tetap dipertahankan.
- Penanda sesi animasi mencegah callback animasi lama membuka kunci sesi baru secara keliru setelah berganti bahasa/cerita.
- Error sintesis suara perangkat kini menampilkan pemberitahuan; error lama setelah navigasi diabaikan.

## Batas verifikasi

- Peluncuran Chromium dicoba tetapi gagal karena pustaka sistem libnspr4.so tidak tersedia. Pengujian DOM tidak membuktikan tata letak visual, gesture perangkat nyata, autoplay, atau keluaran suara speaker Android/browser.
- Belum ada uji dengar penutur asli untuk semua terjemahan dan narasi. Suara Arab menggunakan eSpeak NG, bukan rekaman manusia.
- Cerita mengikuti edisi sumber aplikasi, termasuk detail/alur/nama yang dapat berbeda dari edisi cerita rakyat lain; penyuntingan editorial sumber bukan bagian perubahan ini.
- Audio dan gambar termasuk dalam paket lokal build. Pada web PWA, aset media besar dicache setelah diakses, bukan semua otomatis diunduh pada pemasangan pertama. Tidak mengklaim seluruh media web tersedia offline sebelum pernah dimuat.
- Belum diterbitkan ke live, belum dibuat atau dipasang APK baru, dan tidak ada perubahan Supabase untuk tugas statis ini.
