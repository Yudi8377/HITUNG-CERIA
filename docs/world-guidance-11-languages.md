# Narasi pembimbing Dunia 3D — 11 bahasa (branch lanjutan)

## Implementasi

`world-narration.js` menambahkan template pembimbing untuk Arab, Mandarin, Hindi, Spanyol, Prancis, Jepang, Korea, Portugis dan Rusia, selain Indonesia–Inggris yang sudah ada. Teks soal dan instruksi dilokalkan berdasarkan metadata adegan, bukan menerjemahkan HTML atau mengubah jawaban. Cakupannya: menghitung, ketuk-semua, mengenali angka, membandingkan kelompok/bilangan, urutan, tambah, kurang, bilangan hilang, dadu, pola, bentuk, huruf awal, susun kata, besar–kecil dan cerita tambah/kurang.

- Bahasa narasi dipilih dari 11 pilihan pada pengaturan Dunia 3D, bukan siklus tiga bahasa lama.
- Masuk ke Dunia 3D melalui jalur belajar meneruskan bahasa yang dipilih di beranda. Mengganti bahasa di dalam Dunia 3D tidak mengubah preferensi global beranda.
- Jika bahasa diganti saat bermain, sisa soal digenerasikan kembali dalam bahasa baru tanpa menghapus skor/progres. Pemutar lama dibatalkan.
- `Audio3` kini memakai semua locale yang sudah didukung, bukan memaksa semua selain Inggris menjadi Indonesia.
- Nama objek diambil dari kamus 11 bahasa yang sudah ada; nama bentuk, feedback dan petunjuk disesuaikan. Jawaban bentuk/benda dibaca sebagai nama, bukan emoji atau kode Inggris.
- Angka dan logika penilaian tidak berubah. Rekaman Indonesia–Inggris dan pin korpus lama dipertahankan.
- Soal cerita pada bahasa tambahan menyebut **benda/objek** secara umum, dengan pelaku dan angka yang sama; bukan terjemahan nama benda spesifik. Contoh matematisnya tetap sesuai adegan.

## Batas pedagogis dan kualitas

**Terjemahan masih draft; belum disetujui penutur asli.** Pengujian routing tidak membuktikan tata bahasa, kewajaran intonasi atau kualitas suara di perangkat. Khusus cerita dengan variasi angka, bentuk kata/infleksi memerlukan review bahasa.

**Pulau Huruf tetap latihan target Latin A–Z dan kata dari bank yang sudah ada.** Bahasa pembimbing dapat diganti, tetapi tidak mengubah bank kata/alfabet menjadi Mandarin, Arab atau bahasa lain. Template pada bahasa tambahan secara eksplisit menyebut huruf Latin. Rekaman kata target Indonesia tetap digunakan sebagai kata target, bukan diklaim sebagai terjemahan. Untuk materi aksara/kosakata lokal, gunakan modul literasi 11 bahasa yang terpisah.

**Dukungan 11 bahasa bukan 11 paket rekaman offline baru.** Pemutar mempertahankan rekaman yang tersedia, lalu memakai korpus offline/voice perangkat yang cocok untuk teks lain. Tidak ada voice perangkat yang cocok berarti suara mungkin tidak tersedia; jangan mengklaim seluruh kalimat baru sudah bisa diputar offline pada setiap Android. Rekaman utuh baru dan review perangkat masih diperlukan sebelum penerimaan penuh/komersial.

Sebagian label pengaturan dan nama pulau tetap memakai fallback antarmuka lama; pekerjaan ini memperluas bahasa pembimbing/soal, bukan mengklaim seluruh backoffice/UI telah diterjemahkan.

## Bukti pengujian

- `world-language-test.js`: 15.840 pemeriksaan soal di 11 bahasa × delapan pulau × 48 level; tidak ada placeholder kosong; jawaban, pilihan dan adegan tetap sama setelah lokalisasi; nama objek/bentuk dan feedback tersedia.
- `learning-speech-browser-test.js`: 88 kombinasi pulau/bahasa di browser, cocoknya teks soal dan locale narasi; 11 pilihan pengaturan dan pergantian bahasa saat soal aktif; ditambah uji Matematika/Pusat Belajar/Huruf & Bunyi dari batch sebelumnya. Memakai mock audio/TTS untuk routing, bukan review dengar.
- `npm test`, build output lokal dan `git diff --check` lulus.

Branch ini belum di-push, di-merge atau dipublikasikan. Produksi tetap pada patch v111 sebelumnya. Versi cache yang disiapkan untuk branch lanjutan adalah `v112-learning-speech`.
