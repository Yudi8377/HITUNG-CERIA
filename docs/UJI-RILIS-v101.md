# Rilis v101 — Android adaptif dan bahasa

## Artefak terbit

- PR #9 merged: https://github.com/Yudi8377/HITUNG-CERIA/pull/9
- Commit main: `c3a6147c0bca61fdaea4f99dcf1e7c986427e2a8`.
- Delivery Actions `49745036027`: **success**, kedua job website dan Android berhasil.
- Website: https://yudi8377.github.io/HITUNG-CERIA/app/index.html
- APK: https://github.com/Yudi8377/HITUNG-CERIA/releases/download/sandbox-v101-45/Hitung-Ceria-v101-Android.apk
- Release: https://github.com/Yudi8377/HITUNG-CERIA/releases/tag/sandbox-v101-45
- Ukuran APK: 264032977 byte.
- Digest GitHub: `sha256:4587bf973241cea341457af09a05f95cdd0ca92f67fe31f4c0e083bf24d69289`.
- versionCode 101, versionName 1.0.101, varian debug.

## Hasil terverifikasi

- Seluruh `npm test` lokal dan CI lulus.
- Build web + Capacitor sync lokal lulus; build Android CI lulus.
- Chromium lokal: **616/616** kombinasi 14 halaman × 11 bahasa × 4 ukuran viewport lulus. Semua pemilih yang mendukung 11 bahasa lengkap, pilihan terakhir dapat dijangkau, tidak ada page overflow horizontal, berkas font/JS/CSS tidak hilang, rotasi memperbarui layout dan pilihan lokal tidak mengubah bahasa global.
- Simulasi native dalam Chromium: halaman beranda/kosakata tidak mendaftarkan SW, penanda progres localStorage tetap ada.
- Browser audio lokal hasil build: **222/222** klip Arab maju waktunya dan PCM tidak hening; 17 cerita, first-install SW, replay dan pembatalan saat kembali ke rak lulus.
- Delivery Android: seluruh aset webDir dibanding SHA-256 dengan isi APK; langkah `Verify complete installer and extract actual APK web payload` sukses.
- Delivery Android: suite **616 kombinasi dijalankan ulang pada berkas yang diekstrak dari APK**, langkah `Audit all module languages and phone/tablet layouts from APK` sukses sebelum release dipublikasikan.
- Delivery website: gate browser seluruh audio Arab dan deploy Pages sukses.
- Berkas `app/js/adaptive-layout.js` publik dibaca kembali lewat HTTPS setelah deploy dan cocok dengan fitur layout baru.

## Batas dan pemasangan

Tidak ada uji perangkat fisik atau emulator Android. Suite Chromium memvalidasi payload web, bukan perilaku semua versi WebView/OEM. Detail perbaikan dan batas bahasa ada di `PERBAIKAN-ANDROID-v101.md`.

APK ini masih debug-signed untuk pengujian, bukan rilis Play Store. Kompatibilitas tanda tangan untuk upgrade dari APK debug lama belum diverifikasi; jangan menyarankan uninstall/clear data tanpa backup karena itu dapat menghapus progres. Migrasi cache v101 sendiri tidak memanggil penghapusan localStorage/IndexedDB.

Dukungan aksara/font dan kelengkapan pilihan bahasa bukan janji bahwa semua PDF, fitur administrasi, dunia 3D lama, atau voice pack TTS sudah diterjemahkan/dibundel dalam 11 bahasa.
