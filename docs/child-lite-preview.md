# Edisi inti + paket opsional (preview teknis)

Inti terpisah dari v101/v102, identitas Android `id.hitungceria.lite`. Jangan hapus aplikasi/data lama: tidak ada migrasi otomatis. Inti berbahasa Indonesia: angka 0–10, penjumlahan/pengurangan, A–Z, 12 kosakata bergambar, penghitung latihan lokal. Bukan pengganti setara semua fitur 3D, cetak, menulis, mewarnai, kurikulum atau laporan aplikasi lengkap.

28 paket opsional: kosakata 11 bahasa dan 17 cerita Indonesia. Ini penggunaan rekaman yang sudah ada, bukan sertifikasi baru lisensi/pelafalan. Pendamping dapat mengunduh atau mengimpor `.hcpack` lokal, memakai offline, menghapus paket tanpa menghapus penghitung latihan. Tantangan hitung hanya pembatas UI anak, bukan autentikasi. Paket belum membatasi hak langganan sekolah dan belum ada adegan sekolah baru.

## Integritas dan publikasi pengembang

Paket hanya JSON data, audio MP3 dan font WOFF2; tidak ada skrip dari paket. Manifest/konten ditandatangani ECDSA P-256 SHA-256, setiap aset diperiksa SHA-256 dan ukuran. Katalog unduhan ditandatangani, transfer dibatasi 20 MiB, hasil 12 MiB/paket, total aset terpasang 100 MiB. IndexedDB memperbarui atomik; transaksi gagal mempertahankan versi lama. Versi sama/lebih tua ditolak. Menghapus paket tidak menyentuh progres; menghapus data browser/uninstall tetap dapat menghilangkan keduanya.

Sumber kepercayaan publik `lite-app/trust.json`; kunci privat di **`.signing/` yang diabaikan Git**, tidak dimasukkan CI/APK/Pages. Cadangkan privat secara aman di luar repo sebelum rilis produksi. Tanpa privat asli paket baru tidak dapat ditandatangani untuk instalasi ini. Rotasi/revokasi kunci dan penandatanganan Android produksi belum dioperasionalkan. Paket lama masih dapat diimpor setelah penghapusan: ini integritas konten, bukan pencabutan lisensi.

Pengembang: ubah materi, naikkan versi di `content-packs/versions.json`, jalankan `node scripts/prepare-lite-content.js` dengan privat lokal, review hasil, `npm test`, tes browser Chromium/WebKit, `node scripts/build-lite.js --packs`. CI hanya merakit definisi yang sudah ditandatangani; tidak memerlukan privat. Jangan regenerasi trust root untuk mengatasi kehilangan kunci. APK preview debug-signed, bukan Play Store; kunci debug CI belum dijamin stabil lintas rilis, sehingga pembaruan produksi non-destruktif belum dijanjikan.

## Pengujian dan ukuran

`node test/lite-content-test.js`: 28 paket, 11 bahasa, anggaran inti <5 MiB, signature/tamper, tidak ada dashboard/backend dalam payload. `node test/lite-browser-test.js`: tiga viewport, audio tanpa TTS sistem, gate/import/download/cancel, hash/tanda tangan, simulasi kuota gagal dan rollback atomik, update/downgrade, progres terjaga, reload offline. Jalankan juga `HC_LITE_BROWSER=webkit node test/lite-browser-test.js`. Bukan QA perangkat fisik J7 Pro/iPhone/iPad.

Aset web inti sekitar 2,62 MB, **bukan ukuran APK**. CI mengukur APK asli, memeriksa identitas dan kecocokan setiap berkas web, menolak APK ≥20 MiB atau paket opsional yang terbundel, memublikasikan laporan JSON + SHA-256. APK v102 lama 462.898.853 byte tidak diubah. Footer inti memakai pengontrol auto-collapse yang sama dengan web lengkap; Dengar/Lanjut/Hapus tetap terlihat.

Web: https://yudi8377.github.io/HITUNG-CERIA/lite/ setelah deployment Pages berhasil. HTTPS/offline browser bergantung penyimpanan perangkat; pastikan kunjungan awal selesai. Pembaruan cache inti memakai digest build; paket berada di IndexedDB terpisah.

## Hasil rilis terukur

CI [50006605695](https://github.com/Yudi8377/HITUNG-CERIA/actions/runs/50006605695) berhasil: Chromium, WebKit, Android build dan audit APK. APK **6.669.292 byte (6,67 MB)**, 540 berkas ZIP; paket opsional terbundel **0**. Inti web 2.617.467 byte, 98 berkas inti (ditambah daftar cache). SHA-256 APK `54ea7aaff50d4f879f5dd874dc663305b92841d0f785c32d84ee71463af13418`. Ukuran lebih kecil tidak berarti kesetaraan fitur dengan v102.

[Unduh APK inti v103](https://github.com/Yudi8377/HITUNG-CERIA/releases/download/child-core-50006605695/HC-Anak-Inti-v103-preview.apk) · [28 paket, checksum dan laporan JSON](https://github.com/Yudi8377/HITUNG-CERIA/releases/tag/child-core-50006605695). Pemeriksaan browser lokal tambahan memverifikasi seluruh 28 paket melalui validator browser, hash dan signature; footer inti mulai terlipat.

## Pembaruan visual v104

Versi 103 di atas adalah riwayat rilis. Versi terbaru **HC Anak Inti 3D v104** berukuran **7.172.325 byte**, memakai 350 gambar WebP. Lihat [audit visual dan batas migrasi](child-lite-3d-audit.md). [Unduh v104](https://github.com/Yudi8377/HITUNG-CERIA/releases/download/child-core-50042511830/HC-Anak-Inti-v104-preview.apk). Identitas Android baru `id.hitungceria.lite.art104` menjaga versi lama tetap terpasang; bukan pembaruan penimpa v103 dan tidak menyalin progres otomatis.
