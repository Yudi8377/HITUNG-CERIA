# Status perbaikan narasi legacy — 14 Desember 2026

## Cakupan saat ini

Paket tambahan memuat **60 rekaman Indonesia (kalimat utuh dan hitungan lepas)** dengan suara sintetis voice-02 yang dipilih pengguna:

| Kategori | Klip |
|---|---:|
| Sapaan navigasi | 2 |
| Pertanyaan menghitung benda | 8 |
| Instruksi ketuk-semua | 8 |
| Instruksi bilangan 1–10 | 10 |
| Pertanyaan/instruksi perbandingan | 3 |
| Pujian dan ajakan mencoba lagi | 5 |
| Pesan hasil permainan | 3 |
| Petunjuk hitung satu per satu | 1 |
| Pertanyaan pola | 1 |
| Pertanyaan bentuk | 7 |
| Konfirmasi suara aktif | 1 |
| Pertanyaan huruf awal apel | 1 |
| Hitungan lepas 1–10, satu pembicara | 10 |

Teks UI digit tetap digunakan untuk pencocokan bilangan; `spokenText` dalam manifest menunjukkan angka diucapkan sebagai kata. Daftar lengkap, ukuran dan SHA-256: `app/audio/narration-id-v1/manifest.json`.

Rekaman guru tetap prioritas pertama. Korpus 11 bahasa dan pin `audio-release.json` tidak diganti. Pemilihan klip baru berdasarkan bahasa dan teks tepat, bukan penggantian suara menyeluruh.

## Perbaikan runtime

- Pertanyaan seperti “Ada berapa bebek?” memakai satu rekaman, bukan gabungan suara pembuka dan nama benda.
- Pembatalan melindungi pergantian layar/soal dan pembacaan IndexedDB yang terlambat. Rekaman huruf/kata memakai pemutar yang sama.
- Petunjuk menunggu akhir klip, tidak memotong setiap 520 ms. Pujian menunggu akhir suara dan jeda minimum, dengan batas penantian delapan detik agar perangkat bermasalah tidak mengunci permainan.
- TTS cadangan hanya memilih bahasa yang cocok, dengan pitch normal dan laju dibatasi. Ini bukan jaminan semua suara perangkat menjadi alami.
- Cache `v111-narration-id6`; daftar precache klip dihasilkan otomatis dari manifest saat build, dengan pemeriksaan build berulang tidak menduplikasi entri.

## Belum selesai seluruh pulau

`npm run audit:narration` menyampel deterministik 400 soal per level, delapan pulau, bahasa aktivitas legacy Indonesia/Inggris. Laporan lengkap ditulis ke `.cache/curriculum-narration-audit.json`, termasuk daftar teks yang belum tercakup, pesan gameplay tetap dan keterbatasan feedback dinamis. Ini bukan enumerasi seluruh kombinasi acak, dan pilihan 11 bahasa aplikasi tidak sama dengan dua bahasa generator aktivitas legacy.

Pada sampel Indonesia, masing-masing 2.400 pertanyaan Pulau Angka, Membandingkan, Pola dan Bentuk seluruhnya terpetakan ke klip baru. **Ini tidak berarti semua ucapan di keempat pulau sudah selesai**: hitungan lepas, nama objek dan feedback jawaban dinamis berbeda dari narasi pertanyaan. Tambah, kurang, sebagian besar huruf dan cerita masih menggunakan audio lama/cadangan; tidak semua audio lama otomatis buruk. Bahasa lain tidak direkam ulang.

Khusus `Hampir benar! + displayAnswer(q)`, hasilnya satu kalimat dinamis yang belum punya rekaman kurasi utuh. Tidak ditambal dengan menggabungkan potongan suara berbeda. Masih perlu penanganan dan review untuk jawaban angka, huruf, bentuk, nama benda, soal aritmetika dan cerita.

**Belum ada persetujuan dengar manusia, review pengucapan atau penerimaan Android.** Tes decode bukan penilaian intonasi. Permintaan pengguna adalah tuntaskan seluruh cakupan dahulu lalu merge/publikasi Pages; merge masih ditahan karena cakupan di atas belum selesai.

## Reproduksi dan pengujian terakhir

`node scripts/build-natural-narration.js` membangun ulang resolver, hash dan precache dari MP3 yang disimpan, bukan mensintesis suara. Kedua jalur build web/deploy memanggilnya. Klip dinormalisasi mono 44,1 kHz MP3 64 kbps, target -18 LUFS / -2 dBTP; build tidak perlu layanan suara berbayar.

- `npm test`: lulus; tes narasi memiliki 154 pemeriksaan, termasuk hash/routing semua 60 klip, teks feedback cocok UI, pembatalan, petunjuk/pujian dan bahasa.
- `node scripts/deploy.js`: lulus, `www` dan `deploy/app` diperbarui.
- `npm run test:narration:browser`: semua 60 MP3 decode/play tanpa TTS/fragmen, seluruhnya berhasil lagi setelah reload service worker offline; penanda penyimpanan tes tetap ada.
- `node test/child-browser-test.js`: boot anak, pilihan 11 bahasa dan batas menu guru lulus.
- `git diff --check`: lulus.

Tes browser juga terpasang pada CI Android. Tidak ada reset progres, perubahan database, push, merge atau publikasi produksi pada batch ini.

Kesiapan deploy penuh dan komersial sekarang dicatat di `release-readiness.md`; jalankan `npm run audit:release`. Gerbang tidak menyatakan lisensi atau penerimaan manusia berdasarkan keberhasilan tes teknis.

## Temuan jalur Dunia 3D

Saat diperiksa melalui GitHub pada batch ini, sumber `main/app/sw.js` masih v101; versi branch perbaikan belum dipublikasikan. Ini membuktikan perbedaan sumber branch/main, bukan inspeksi suara atau cache di perangkat pengguna.

Penyebab di runtime: audio legacy dirangkai per kata diprioritaskan sebelum TTS perangkat. Sekarang, sesudah rekaman guru/eksplisit/kurasi, ucapan Indonesia yang belum dicakup memakai satu utterance lengkap jika tersedia suara berbahasa Indonesia dengan label natural/neural/online/Google. Tidak ada pemilihan pembicara ulang per kata. Jalur bahasa lain tetap offline-first. Nama/label suara perangkat adalah heuristik, bukan jaminan kualitas. Suara jaringan bisa gagal saat offline; kegagalan dilaporkan, bukan beralih mendadak ke suara lain.

Pada perangkat tanpa suara berlabel natural, audio offline lama tetap tersedia untuk kompatibilitas; **robotik belum dijamin hilang pada kondisi tersebut**. Ini tidak disembunyikan dengan membisukan seluruh narasi. Kebutuhan rekaman seluruh kalimat dinamis offline dan review dengar tetap terbuka.

`world-narration-routing-test.js` memeriksa 480 pertanyaan dari delapan pulau/48 level, nama benda, hitungan dan feedback dinamis: saat suara natural Indonesia tersedia, semuanya memakai klip kurasi atau satu TTS utuh, bukan komposisi lama. Tes ini memakai mock TTS dan tidak membuktikan mutu audio perangkat sebenarnya. Tes browser nyata memutar semua 60 MP3 online dan sesudah reload offline.

Pengguna kini mengotorisasi publikasi patch yang sudah ada untuk mengatasi perbedaan versi branch/main. Keterbatasan narasi di atas tetap berlaku. Lihat bagian otorisasi publikasi patch pada `release-readiness.md`; ini tidak mengubah status commercialReady.
