# Hasil uji dan distribusi Hitung Ceria v99

## Artefak yang benar-benar tersedia

- Aplikasi web: https://yudi8377.github.io/HITUNG-CERIA/app/index.html
- Cerita Rakyat: https://yudi8377.github.io/HITUNG-CERIA/app/story.html
- Installer APK: https://github.com/Yudi8377/HITUNG-CERIA/releases/download/sandbox-v99-34/Hitung-Ceria-v99-Android.apk
- Halaman rilis: https://github.com/Yudi8377/HITUNG-CERIA/releases/tag/sandbox-v99-34
- Ukuran APK menurut GitHub Releases API: 222976117 byte (sekitar 223 MB).
- SHA-256 APK menurut digest GitHub: 45948cf1322f580589f600f5a679147ada5a5858fb2529f12e3394511609db74
- Ini APK uji dengan debug signing, bukan rilis Play Store. Memerlukan izin pemasangan dari sumber unduhan pada Android.

PR #7 berhasil digabungkan. Workflow delivery 49715488366 berhasil pada job Android dan website. Verifikasi APK pada runner memastikan seluruh 222 MP3 Arab dan kode player terkini benar-benar ada di dalam APK dan byte-nya sesuai sumber.

Halaman story.html publik telah diambil setelah publikasi; teks pemutar Arab dan label versi aplikasi v99 terkonfirmasi. Unduhan APK melalui sandbox terhalang host penyimpanan GitHub release-assets; berkas tidak diklaim tersedia sebagai lampiran lokal. Tautan publik installer berasal dari metadata aset rilis yang sudah selesai diterbitkan.

## Sandbox dan narasi Arab

Preview baru berjalan pada port 4180 dengan judul “Hitung Ceria v99 — audio Arab dan aplikasi”, menyajikan output www terbaru. Ini menghindari tertukarnya beberapa preview lama pada port berbeda.

Pemutar native HTML audio kini terlihat untuk bahasa Arab, dengan instruksi Arab dan kontrol ▶ langsung. Tidak hanya bergantung ikon speaker atau autoplay. Ketika browser memblokir autoplay, pengguna tetap bisa mengaktifkan pemutar secara eksplisit. File yang dipakai adalah MP3 Arab lokal per sampul/halaman, bukan suara default perangkat.

## Pengujian yang dijalankan

- Seluruh `npm test` lulus; termasuk cakupan 17 cerita, 11 bahasa, 205 halaman, dan 2.442 tampilan/rute narasi.
- `npm audit --audit-level=moderate`: 0 kerentanan saat dijalankan.
- Pengujian Chromium nyata pada www: seluruh 222 audio Arab mulai diputar, currentTime bertambah, tidak error/muted, dan hasil dekode PCM tidak hening.
- Uji iframe sandbox tanpa atribut izin autoplay: klik di dalam iframe berhasil memutar audio Arab dan kontrol native terlihat.
- Kasus autoplay ditolak, ketuk ulang, kembali ke rak, dan pembaruan service worker saat buku terbuka telah diuji.
- Smoke test browser 14 halaman utama × 11 bahasa = 154 pembukaan layar, tanpa pageerror, HTTP error, atau halaman kosong. Halaman: beranda, belajar, matematika, literasi, huruf, kosakata, hijaiyah, flashcard, tracing, mewarnai, cerita, cetak, dashboard, laporan. Ini uji pemuatan layar, bukan seluruh interaksi kombinatorial pada setiap permainan.
- `npm run deploy:build` dan `npx cap sync android` lulus.
- GitHub runner mengulang npm test dan pengujian Chromium semua audio sebelum publikasi website. Build APK dan pemeriksaan isi APK lulus.

## Batas yang tetap berlaku

Belum ada uji pada perangkat Android fisik maupun akses ke speaker/volume/mute tab pengguna. Kualitas pelafalan Arab sintetis belum ditinjau penutur asli. Sembilan bahasa tambahan selain Arab masih memerlukan suara TTS perangkat yang cocok. Uji ini tidak mengklaim semua layanan cloud/role/database produksi telah diuji end-to-end atau mengaplikasikan migrasi Supabase. Paket Android membawa audio lokal; website memerlukan jaringan pada akses media pertama.
