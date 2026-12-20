# Tindak lanjut suara pembimbing — branch lanjutan

## Keluhan pengguna

1. Perluas narasi Dunia 3D ke 11 bahasa yang digunakan modul lain.
2. Suara pembimbing penjumlahan, pengurangan dan perbandingan tidak ada.
3. Pusat Belajar tidak bersuara; Huruf & Bunyi membacakan penerjemah ganda.

## Perubahan pada batch ini

- `matematika.js` sebelumnya hanya menyediakan suara untuk pengenalan angka; operasi dan perbandingan tidak memanggil pemutar. Kini keempat aktivitas mempunyai tombol Dengarkan yang mengulang narasi soal, pemanggilan otomatis (tetap tunduk pada autoplay browser), dan feedback suara. Angka serta nama operator memakai bahasa pilihan dari 11 bahasa; tidak memilih suara default bahasa lain. Pergantian soal/bahasa membatalkan suara sebelumnya; feedback menunggu suara dengan batas enam detik dan guard agar timer lama tidak memajukan soal baru.
- `learning-speech.js` merupakan satu pemilik audio untuk halaman Matematika dan Pusat Belajar: rekaman yang sudah ada → resolver offline → TTS bahasa yang cocok. Rekaman bahasa lain tidak ditimpa. Ada pembatalan file/TTS, callback yang terlambat, listener voiceschanged, fallback tunggal untuk pasangan onerror/rejected play, dan penghentian saat keluar halaman.
- Pusat Belajar (`belajar.html`) sekarang mempunyai tombol ulang suara, pembacaan instruksi dan feedback kuis. Pemilihan bahasa atau penutupan arena menghentikan pemutar dan membatalkan timer soal lama. Kuis huruf awal tidak lagi mengasumsikan semua bahasa memakai alfabet Latin, sehingga pemilihan Arab/China/Jepang/Korea/Hindi tidak mengakses daftar kosong.
- Huruf & Bunyi (`huruf.html`): tombol Kata dan Dengar tidak lagi otomatis menambahkan pembicara penerjemah Indonesia. Arti tetap terlihat. Tombol terpisah **Arti Indonesia** meminta pembacaan arti secara eksplisit. Ini menghindari penambahan glos kedua ketika rekaman sumber sudah bilingual, tanpa mengubah file rekaman yang baik. Tombol arti disembunyikan untuk Indonesia.
- Versi cache branch `v112-learning-speech`; helper baru masuk precache.

## Hasil verifikasi

- `npm test` lulus, termasuk tes baru learning-speech (11 locale, pembatalan, fallback tunggal, cleanup listener).
- `node scripts/deploy.js` lulus — hanya output lokal.
- `learning-speech-browser-test.js` lulus untuk 11 bahasa × 3 aktivitas operasi/perbandingan, tombol ulang Pusat Belajar, kuis huruf non-Latin dan pemisahan terjemahan eksplisit.
- Tes browser anak dan literacy-session-test lulus; `git diff --check` lulus.
- Tes browser baru memakai mock audio/TTS untuk mengukur routing, bukan review dengar atau bukti tersedianya semua suara pada Android pengguna. CI Pages dan Android menjalankannya bersama tes MP3 offline yang sudah ada.

## Batas dan pekerjaan tersisa

**Poin 1 belum selesai:** generator soal dan cerita Dunia 3D (`curriculum.js`) masih berisi teks Indonesia/Inggris. Tidak menambah pilihan 11 bahasa yang diam-diam membacakan Indonesia sebagai bahasa lain. Perlu terjemahan konten generator, objek, petunjuk, feedback dan cerita, pemetaan rekaman dan pengujian per bahasa.

Untuk halaman Matematika/Pusat Belajar, dukungan routing 11 bahasa tidak sama dengan tersedianya rekaman offline utuh untuk semua kalimat. Bila rekaman/corpus dan suara perangkat bahasa yang diminta sama-sama tidak tersedia, halaman menampilkan pesan kegagalan sesuai bahasa. Tidak mengganti bahasa secara diam-diam. Instruksi pada layar Pusat Belajar yang lama masih ada yang berbahasa Indonesia; narasi pembimbing menggunakan teks dari kamus bahasa terpilih, bukan terjemahan otomatis HTML lama. Review pedagogis, terjemahan dan pengucapan tetap dibutuhkan.

Perubahan batch ini belum di-push, di-merge atau dipublikasikan. Versi produksi sebelumnya tetap v111 sampai publikasi baru berhasil. Tidak ada migrasi DB, reset progres, penggantian pin audio, atau sertifikasi kesiapan komersial.

## Pembaruan batch berikutnya

Keterangan “poin 1 belum selesai” di atas adalah status batch awal. Implementasi lanjutan kini menyediakan **template pembimbing 11 bahasa pada semua delapan pulau**, pilihan bahasa Dunia 3D dan perbaikan locale pemutar. Detail, bukti tes dan batas penerimaan ada di `world-guidance-11-languages.md`. Terjemahan belum direview penutur asli; ini bukan penyelesaian seluruh rekaman offline, kurikulum aksara native, atau klaim siap komersial. Publikasi belum dilakukan.

## Penguatan jalur rilis

- Pemutar pembelajaran kini menutup handler setelah klip selesai; error media terlambat tidak dapat membangkitkan pembicara kedua. Pengujian mencakup kondisi ini.
- Narasi yang macet dibatasi 30 detik pada halaman pembelajaran, termasuk pembersihan listener voice yang tertunda. Ini bukan jaminan suara perangkat tersedia.
- Pesan kegagalan suara dipusatkan di kamus bahasa dan dipakai juga oleh Dunia 3D; perangkat tanpa API TTS tidak lagi sekadar mengembalikan `false` tanpa pemberitahuan di Dunia 3D.
- Tes browser menerima baik rekaman yang cocok maupun TTS yang cocok. Mode `HC_TEST_OFFLINE_FIXTURE=1` menambahkan manifest rekaman sintetis khusus tes agar jalur rekaman terpasang diuji, bukan secara keliru mewajibkan TTS. Fixture bukan paket rekaman produksi atau bukti ketersediaan file/audio asli.
- Kedua mode tes browser lulus secara lokal. CI Android dan Pages menjalankan keduanya; pemeriksaan dekode/pemutaran MP3 nyata yang sudah ada tetap dipertahankan.
- `npm test`, build lokal dan pemeriksaan diff lulus lagi. Belum ada deployment produksi pada batch ini.

### Verifikasi media nyata tambahan

Tes `natural-narration-browser-test.js` sekarang juga memuat pemutar pembelajaran dan mendekode/memainkan rekaman angka satu asli dari **masing-masing 11 bahasa** (`audio/kamus/<bahasa>/angka-n1.mp3`). Setiap permintaan menggunakan satu file yang benar tanpa TTS pengganti; tes ini lulus lokal bersama 60 klip kurasi yang sudah ada. Sebelas rekaman angka diuji online; pengujian reload offline yang sama masih mencakup 60 klip kurasi, bukan seluruh korpus angka atau seluruh kalimat baru 11 bahasa. Ini bukti decode/play media, bukan penilaian dengar manusia.

## Penyerahan ke repositori

Pengguna mengotorisasi pemeriksaan voice Pulau Angka dan pulau lain serta memasukkan perubahan ke repo secara mandiri. Pemeriksaan terakhir: `npm test`, build lokal, kedua mode tes routing browser, tes media nyata 60 klip kurasi + 11 rekaman angka bahasa, tes anak dan diff check lulus. Watchdog juga membatalkan engine TTS, bukan hanya menyelesaikan Promise. Perubahan disiapkan sebagai PR review karena terjemahan dan uji dengar/Android masih pending. Status “belum di-push” pada bagian terdahulu adalah snapshot sebelum penyerahan; status PR/GitHub menjadi bukti penyerahan. Publikasi Pages belum diotorisasi oleh PR review itu sendiri dan tidak dinyatakan selesai dalam dokumen ini.
