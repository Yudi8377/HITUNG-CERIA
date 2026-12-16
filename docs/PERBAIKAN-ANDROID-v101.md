# Android v101 — ukuran layar dan kelengkapan bahasa

## Masalah yang ditemukan melalui audit kode

1. Activity Android dikunci landscape; ini mengabaikan orientasi yang dikehendaki pengguna/perangkat.
2. Sejumlah modul memakai tinggi tetap `100% - 54px` atau `100% - 198px`, padahal toolbar berubah tinggi akibat terjemahan, pembungkusan, dan ukuran layar.
3. Halaman matematika/literasi memakai stylesheet mandiri yang tidak mewarisi `box-sizing:border-box`; lebar 100% ditambah padding/border meluap dari viewport.
4. Tombol bahasa berada dalam strip horizontal dengan scrollbar disembunyikan, sehingga bahasa di ujung sulit ditemukan. Beranda memiliki panel tersembunyi/tinggi terbatas pada layar pendek; banner pengumuman juga dapat menutupi pilihan.
5. Font CJK/Hindi bergantung pada font perangkat; tidak semua Android mempunyai cakupan glif yang sama.
6. Konfigurasi resource Android hanya menyebut `id,en`. Ini **tidak menghapus JS terjemahan dalam assets/public**, sehingga tidak tepat menyebutnya sebagai bukti hilangnya data bahasa web. Namun daftar resource kini diselaraskan dengan 11 bahasa.
7. APK sebelumnya dapat memasang service worker web yang bertahan di penyimpanan aplikasi. Saat upgrade, salinan lama berisiko menimpa aset APK baru.

Tanpa model HP/screenshot atau uji langsung pada perangkat pelapor, penyebab spesifik yang dialami pengguna tidak dapat dipastikan hanya dari audit ini. Perbaikan menutup seluruh kondisi di atas, bukan mengklaim reproduksi perangkat fisik tersebut.

## Perubahan

- Orientasi `fullUser` dan `adjustResize`: mengikuti rotasi/lock pengguna, bukan selalu memaksa landscape. Tablet dan landscape tetap didukung; portrait kini dapat digunakan.
- Ukuran layout berdasarkan `visualViewport`/viewport aktual, diamati ketika rotasi, resize, safe area, dan perubahan tinggi toolbar. Tidak memakai deteksi merek HP atau mengubah CSS scale seluruh aplikasi.
- Layout fleksibel dengan `min-width:0`, border-box, panel yang dapat digulir, serta pilihan bahasa membungkus. Semua 11 pilihan dapat dijangkau tanpa terpotong.
- Kanvas menyesuaikan stage via ResizeObserver; koordinat tulisan/goresan disesuaikan saat resize. Isi warna raster disimpan sebagai operasi sehingga tidak hilang saat redraw/rotasi.
- Font Noto Sans SC/JP/KR/Devanagari lokal: 352 subset WOFF2, sekitar 7,7 MB, Fontsource 5.3.2, lisensi OFL dan provenance disertakan. Tidak bergantung Google Fonts/internet pada Android.
- Label umum pada Menulis/Mewarnai/Cetak/Hijaiyah mengikuti bahasa beranda. Tidak menambahkan pemilih global ke modul atau menyimpan pilihan lokal sebagai bahasa global.
- Upgrade native v101 membersihkan **cache aset milik aplikasi dan pendaftaran service worker**, bukan localStorage/IndexedDB/progres anak. Native APK tidak lagi mendaftarkan SW web; website tetap memakai SW v101.
- `versionCode=101`, `versionName=1.0.101`; varian pengujian tetap package `.debug`.

## Batas dukungan bahasa — jangan disamakan

- Pemilih bahasa: 11 bahasa pada beranda dan modul dengan pemilih lokal (Pusat Belajar, Matematika, Literasi, Huruf, Kosakata, Flashcard, Cerita).
- Konten Cerita: 17 cerita dalam 11 bahasa tetap dipertahankan, termasuk 222 MP3 Arab neural.
- Menulis tetap latihan alfabet Latin/angka; Hijaiyah tetap mengajarkan Arab. Mengubah bahasa label tidak mengubah materi menjadi alfabet bahasa lain.
- PDF cetak yang sudah ada bukan otomatis menjadi terjemahan PDF 11 bahasa; dashboard/laporan administrasi dan dunia 3D lama juga bukan klaim lokalisasi penuh 11 bahasa.
- Font bundel memperbaiki tampilan aksara, bukan memasang mesin suara TTS. Suara di luar audio yang memang dibundel masih dapat bergantung pada voice pack/mesin TTS perangkat. Tidak mengklaim seluruh audio 11 bahasa tersedia offline.
- Terjemahan label baru belum ditinjau penutur asli masing-masing bahasa.

## Verifikasi dan penerbitan

`npm test` mencakup regresi fungsi dan pengamanan paket. Suite `test/android-responsive-browser-test.js` menguji 14 halaman × 11 bahasa × 4 viewport = **616 kombinasi**, tidak ada page overflow horizontal, pemilih 11 bahasa, pilihan bahasa terakhir dapat dijangkau, sumber font/JS/CSS tidak 404, rotasi tanpa reload, bahasa cerita dan isolasi bahasa global. Ada pemeriksaan APK native tidak mendaftarkan SW dan tidak menghapus penyimpanan progres.

Ukuran CSS pixel: HP 360×640 dan 640×360; tablet 800×1280 dan 1280×800. Scroll vertikal digunakan jika isi tidak mungkin muat tanpa mengecilkan sasaran sentuh secara berlebihan.

Pipeline rilis menjalankan `tools/verify-apk-assets.py`: semua berkas `www` dicocokkan SHA-256 dengan `assets/public` dalam APK, lalu payload APK diekstrak dan **suite 616 kombinasi dijalankan terhadap byte dari APK tersebut**, bukan hanya sumber repository. APK baru dipublikasikan bila gate ini lulus. Browser gate website juga mempertahankan uji seluruh 222 audio Arab.

Ini bukan emulator Android atau uji perangkat fisik. Pengujian Chromium memastikan perilaku web bundle; rotasi Activity, keyboard, GPU/WebView OEM, dan upgrade di perangkat nyata tetap memerlukan QA fisik.
