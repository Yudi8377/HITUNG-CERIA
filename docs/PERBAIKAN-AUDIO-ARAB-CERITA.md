# Perbaikan narasi Arab Cerita Rakyat — v98

## Masalah yang diperiksa

Keluhan pengguna: terjemahan Arab tampil tetapi suara tidak keluar. Tes sebelumnya memakai mock Audio/DOM serta dekode berkas; itu belum membuktikan pemutaran browser sebenarnya.

Pada pemeriksaan awal browser nyata, klik pertama yang berdekatan dengan pemasangan service worker menghasilkan pembaca yang dimuat ulang dan daftar audio kosong. Setelah halaman stabil, MP3 yang sama dapat diputar. Kode juga menunda pemanggilan play() 300–420 ms setelah interaksi; batas gesture/autoplay browser mobile dapat menolak pemutaran yang dimulai di timer. Ini celah yang teramati/ditemukan di lingkungan uji, bukan bukti konfigurasi persis perangkat pengguna.

## Perbaikan

- Narasi dimulai langsung dalam interaksi membuka cerita, berpindah halaman, atau mengganti bahasa. Tidak lagi ditunda sampai animasi selesai.
- Pembaruan service worker ditunda selama buku masih terbuka. Pembaruan dilanjutkan setelah kembali ke rak, sehingga pembaca dan audio tidak dihancurkan diam-diam saat pembaruan terpasang.
- Jalur 222 MP3 Arab dapat ditentukan langsung dari ID cerita dan nomor halaman. Ketiadaan manifest audio tidak memaksa fallback ke suara perangkat.
- Penolakan autoplay dibedakan dari kesalahan media. Pesan Arab tetap terlihat, meminta ketukan tombol dengar untuk mencoba kembali. Tidak lagi hanya toast sebentar atau dianggap paket suara Arab hilang.
- Volume pemutar disetel 1 dan muted=false. Berkas MP3 Arab tetap menjadi sumber narasi, tanpa pengganti bahasa Indonesia.
- Sumber, www, deploy/app dan salinan aset Capacitor Android disamakan. Sebelum sinkronisasi pada pemeriksaan ini, direktori aset Android tidak memiliki folder audio Arab.

## Pengujian nyata yang lulus

Dependensi pustaka Chromium diperoleh dari arsip npm @sparticuz/chromium di folder cache pengujian, bukan ditambahkan ke bundle aplikasi. Chromium 158 berhasil dijalankan dengan pustaka tersebut. Batas Chromium pada laporan v97 kini teratasi untuk pengujian ini.

Perintah uji: `CHROMIUM_EXECUTABLE=/path/to/chromium node test/story-browser-audio-test.js` (tambahkan LD_LIBRARY_PATH sesuai pemasangan pustaka). Server hanya menyajikan aset lokal. Kebijakan autoplay: user-gesture-required.

1. Sumber app: 222/222 MP3 Arab pada seluruh 17 cerita berhasil mulai diputar, currentTime bertambah, readyState >= 2, tanpa media error, tidak muted, volume > 0.
2. Berkas yang sama didekode oleh decoder Chromium: setiap klip berdurasi > 1 detik dan PCM RMS > 0,001 (tidak hening).
3. Buka cerita segera setelah halaman pertama dimuat: pembaca tetap terbuka melewati aktivasi service worker.
4. Putar ulang dengan tombol dengar saat narasi otomatis mati: lulus. Kembali ke rak menghentikan semua audio aktif.
5. Uji diulang terhadap `android/app/src/main/assets/public`: 222/222 lulus, termasuk simulasi NotAllowedError yang menghasilkan petunjuk tetap terlihat; ketukan ulang setelah izin pulih berhasil memutar suara dan menyembunyikan pesan.
6. `npm test`: semua suite lulus, termasuk 2.442 rute tampilan/narasi dalam 11 bahasa.
7. `npm run deploy:build` dan `npx cap sync android`: lulus. Perbandingan byte story.html, player, updater, manifest, dan 222 MP3 antara sumber dan tiga output: cocok.
8. `git diff --check`: lulus; peringatan CRLF hanya untuk BAT lama.

## Batas yang masih harus dinyatakan

- Tidak ada akses langsung ke speaker, volume sistem, browser, WebView atau APK yang sedang dipakai pengguna. Uji Chromium membuktikan pemutaran dan data PCM, bukan suara fisik di perangkat tersebut.
- Ini belum publikasi live, build APK baru, maupun pemasangan APK di perangkat pengguna. APK/website lama tidak otomatis berubah hanya karena sumber dan salinan build lokal sudah diperbaiki.
- Pelafalan dan kualitas suara eSpeak NG belum ditinjau penutur asli. Berkas tidak hening, tetapi tetap suara sintetis.
- Pada web, aset media yang belum pernah dimuat tetap memerlukan jaringan. Paket Android yang disinkronkan berisi seluruh berkas untuk pemutaran lokal.
