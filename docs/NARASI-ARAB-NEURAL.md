# Narasi Arab neural — v100

## Perubahan

Keluhan kualitas suara v99 valid: gelombang suara eSpeak NG masih terdengar mekanis meskipun berkas dapat diputar. v100 mengganti **seluruh 222 klip** dari 17 cerita dengan sintesis akustik neural VITS/Piper, suara `ar_JO-kareem-medium` melalui sherpa-onnx 1.12.40. Ini penggantian mesin suara, bukan hanya pitch/rate atau klaim bahwa dekode MP3 membuktikan suara alami.

- Teks, judul, moral dan pemetaan halaman tidak diubah.
- Fonemisasi eSpeak tetap merupakan komponen model, tetapi waveform dihasilkan model neural, bukan synthesizer robotik eSpeak.
- Pengaturan mengikuti model card: noise_scale 0,5; noise_scale_w 0,333; kecepatan 1,0.
- MP3 mono 22.050 Hz, 96 kbps; loudness -18 LUFS dengan true peak -2 dB.
- Jalur berkas baru `audio/cerita/ar-neural-v1/` mencegah cache web mengembalikan rekaman robotik lama. Manifest tetap mencatat hash teks persis yang tampil.
- Generator eSpeak lama dinonaktifkan agar tidak menimpa kembali paket neural tanpa sengaja.

## Reproduksi dan asal model

Gunakan job `neural-arabic` pada Android CI dengan input `neural_arabic=true` pada branch kerja yang ditetapkan. Generator: `tools/gen-story-ar-neural.py`. Model build-time diunduh dari release sherpa-onnx dan checksum SHA-256 diverifikasi sebelum dipakai. Model puluhan MB tidak ikut paket aplikasi, hanya MP3 hasilnya. Model card upstream disertakan sebagai `MODEL_CARD.txt`, dan konfigurasi generasi sebagai `PROVENANCE.json`.

Model card menyebut bahasa ar_JO, satu pembicara, kualitas medium, dan dataset https://github.com/AliMokhammad/arabicttstrain/ dengan petunjuk lisensi merujuk repositori tersebut. Repositori dataset tidak menyediakan metadata lisensi yang terdeteksi API saat diperiksa; dokumen ini tidak menyatakan audit hak/lisensi komersial telah selesai.

## Validasi dan batas

Tes otomatis memastikan seluruh 17 cerita dan 205 halaman Arab tetap lengkap, 222 hash teks sesuai, setiap rute mengarah ke berkas neural, dan player tidak lagi menunjuk MP3 robotik lama. Uji Chromium memeriksa pemutaran, non-silent PCM, dan kontrol iframe. Ini uji teknis, **bukan penilaian kealamian/pelafalan oleh penutur asli**. Suara masih sintetis; nama tokoh Nusantara dan vokal Arab yang tidak diberi harakat tetap dapat memerlukan koreksi dengar.
