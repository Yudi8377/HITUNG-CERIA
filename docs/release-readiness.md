# Gerbang rilis dan kesiapan komersial

Status pemeriksaan 14 Desember 2026: **HOLD untuk rilis penuh yang diminta; belum disetujui komersial**. Build lokal berhasil bukan berarti seluruh cakupan narasi, lisensi atau penerimaan pengguna selesai.

## Bukti teknis terakhir

- Paket narasi tambahan: 60 rekaman Indonesia (kalimat utuh dan hitungan lepas), voice-02; manifest beserta hash di `app/audio/narration-id-v1/manifest.json`.
- `npm test` lulus, termasuk tes gerbang rilis. Integritas dan precache seluruh 60 klip cocok.
- `node scripts/deploy.js` lulus. Ini hanya membuat output lokal, bukan publikasi.
- Browser memainkan seluruh 60 MP3 tanpa TTS/fragmen, lalu seluruhnya sekali lagi setelah reload offline. Penanda penyimpanan tes tetap ada.
- Tes browser anak lulus: boot, pilihan 11 bahasa dan batas menu guru.
- Rekaman bahasa lain tidak ditimpa; tidak ada reset progres atau migrasi database.

## Penghambat dan penanggung jawab

| Penghambat | Penyelesaian yang dibutuhkan | Penanggung jawab |
|---|---|---|
| Narasi tambah, kurang, huruf dan cerita | Audit audio yang masih baik, rekam ulang hanya yang perlu, petakan teks dinamis tanpa campuran pembicara | Konten/audio + engineering |
| Feedback jawaban dinamis | Tangani kalimat `Hampir benar!` beserta jawaban secara konsisten, bukan menyambung klip suara berbeda | Audio + engineering |
| Mutu dengar | Review semua pulau: pengucapan, intonasi, tempo, volume, tombol ulang, petunjuk dan feedback; catat penilai dan hasil | Penilai konten |
| Android nyata | Uji online/offline, upgrade versi lama, audio, navigasi cepat, penyimpanan/progres yang sudah ada | Penguji perangkat |
| Hak distribusi | Verifikasi ketentuan komersial semua sumber suara, ilustrasi, font dan materi. Pemilihan suara saja bukan bukti lisensi | Pemilik produk/legal |
| Pilot & transaksi | Persetujuan sekolah, ruang lingkup paket, harga, dukungan, privasi dan prosedur wali anak terdokumentasi | Pemilik produk/sekolah |
| Produksi | CI terbaru, konfigurasi publik yang benar, otorisasi per peran, smoke test produksi dan rencana pemulihan | Operator rilis |

`npm run audit:release` menulis `.cache/release-readiness.json`. `npm run check:release` sengaja keluar nonzero selama hold aktif. Alat ini inventaris penghambat, bukan sertifikasi dan bukan pengganti penilaian manusia; **belum ada mekanisme persetujuan rilis otomatis**. Jangan menghapus hold atau mengubah boolean agar sekadar tampak lulus. Setelah bukti penerimaan tersedia, lakukan review perubahan gerbang bersama bukti tersebut.

## Urutan menuju publikasi

1. Tutup atau review seluruh cakupan audio tersisa; simpan hasil dengar dan uji perangkat yang nyata.
2. Jalankan `npm ci`, `npm test`, `npm run audit:narration`, build dengan overlay audio pin yang terverifikasi dan pengujian browser online/offline. Jangan mengubah pin korpus tanpa audit terpisah.
3. Review diff dan buat PR dari branch sesi ini. Jangan memasukkan cache, virtualenv, kredensial atau hasil build besar.
4. Setelah bukti penerimaan lengkap dan pemeriksaan PR berhasil, merge PR dengan nomor eksplisit. Workflow Pages pada `main` melakukan restore overlay, tes, build, dan publikasi.
5. Periksa hasil workflow dan URL produksi: cache versi baru, contoh pertanyaan setiap pulau, suara ulang, bahasa lain, progres pengguna lama, serta batas akses per peran. Path yang tersembunyi bukan otorisasi. Jangan menjanjikan pencabutan salinan offline.
6. Baru nyatakan versi tertentu diterima untuk pilot/komersial sesuai perjanjian; jangan mengekstrapolasi tes lokal menjadi bukti produksi atau validitas pajak/payroll statutory.

Tidak ada push, merge atau publikasi produksi pada batch ini. Dokumen `SIAP-JUALAN.md` sebelumnya adalah audit historis; instruksi database di sana tidak boleh dipakai untuk menerapkan ulang migrasi yang sudah berjalan.

Perbaikan routing Dunia 3D: natural-labelled Indonesian device voice now precedes uncurated legacy speech. This is device-dependent, not proof of natural offline narration for all utterances. Main source remained v101 when checked; branch fixes are not yet published. See `natural-narration-status.md`.

## Otorisasi publikasi patch

Pengguna selanjutnya secara eksplisit meminta agar perbaikan yang tertahan di branch ditayangkan. Karena itu patch teknis boleh dipublikasikan setelah pemeriksaan PR/Pages berhasil, **tanpa menyatakan rilis narasi menyeluruh atau kesiapan komersial**. Hold di `check:release` tetap berlaku untuk klaim rilis penuh/komersial, bukan larangan publikasi patch yang kini diotorisasi. Workflow Pages menjalankan tes MP3 dan reload offline pada output build sebelum mengunggah artefak. Status publikasi final dibuktikan oleh PR dan hasil workflow, bukan keberadaan catatan ini.
