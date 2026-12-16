# Hasil rilis v100 — narasi Arab neural

- PR #8 merged: https://github.com/Yudi8377/HITUNG-CERIA/pull/8
- Commit publikasi main: `3b948ac09a22ead0683e0c3d3944fa687d1be678`.
- Generasi final 222 MP3 dengan parameter model card: Actions `49723998328`, sukses; commit audio `87984544ef0509a73c11453bb861c8fdae0c26f3`.
- `npm test`, build web dan Capacitor sync: lulus lokal.
- Chromium lokal pada hasil build final: 222/222 klip Arab mulai, waktu pemutaran maju, semua decode PCM tidak hening, 17 cerita, first-install service worker, replay dan shelf cancellation lulus.
- PR Android CI: `49724559184`, lulus.
- Publikasi website dan installer: Actions `49724983788`, sukses termasuk npm test, gate Chromium seluruh audio dan deploy Pages; APK diverifikasi memuat 222 MP3 neural yang cocok byte-for-byte.
- Website: https://yudi8377.github.io/HITUNG-CERIA/app/index.html
- Provenance neural publik telah dibaca kembali melalui HTTPS sesudah deploy: https://yudi8377.github.io/HITUNG-CERIA/app/audio/cerita/ar-neural-v1/PROVENANCE.json
- APK pengujian: https://github.com/Yudi8377/HITUNG-CERIA/releases/download/sandbox-v100-41/Hitung-Ceria-v100-Android.apk

Suara robotik eSpeak telah diganti model akustik neural Kareem pada seluruh narasi Arab Cerita Rakyat. Teks Arab dan pemetaan halaman tetap sama. Versi cache v100 dan jalur MP3 baru mencegah penggunaan ulang audio robotik lama. Peninjauan dengar penutur asli dan uji perangkat Android fisik belum dilakukan; kelulusan media tidak membuktikan pelafalan/intonasi sempurna.
