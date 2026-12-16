# Build Android — Hitung Ceria

## 1. Prasyarat (sekali saja)
- **Node.js 22+** (sesuai `package.json` dan CI)
- **Android Studio** (Ladybug/2024.2 atau lebih baru) + **Android SDK 35**
- **JDK 17+** (CI proyek memakai JDK 21)

## 2. Jalankan di emulator / HP
```bash
cd hitung-ceria
npm install
npm run build:web        # menyalin app/ -> www/
npx cap sync android     # menyalin www/ -> android/app/src/main/assets/public
npx cap open android     # membuka Android Studio -> tombol Run ▶
```

## 3. Buat file untuk Play Store
```bash
# APK untuk uji coba (bisa langsung dipasang)
cd android && ./gradlew assembleDebug
# hasil: android/app/build/outputs/apk/debug/app-debug.apk

# AAB untuk unggah ke Play Console (wajib untuk rilis baru)
cd android && ./gradlew bundleRelease
# hasil: android/app/build/outputs/bundle/release/app-release.aab
```

## 4. Tanda tangan rilis (keystore) — WAJIB sebelum unggah
```bash
keytool -genkey -v -keystore hitung-ceria.keystore -alias hitungceria \
        -keyalg RSA -keysize 2048 -validity 10000
```
Buat `android/keystore.properties` (jangan di-commit ke Git):
```
storeFile=../hitung-ceria.keystore
storePassword=RAHASIA
keyAlias=hitungceria
keyPassword=RAHASIA
```
Tambahkan di `android/app/build.gradle` → `android { signingConfigs { release { ... } } }`.
**Simpan keystore & password baik-baik**: tanpa itu aplikasi tidak bisa diperbarui.

## 5. Checklist Play Store (Kids Category)
| Item | Status di proyek ini |
|---|---|
| Tanpa iklan pihak ketiga | ✅ tidak ada SDK iklan |
| Pembelian dalam aplikasi | Tidak ada checkout di aplikasi saat ini; jangan klaim lisensi berbayar sudah diotomatisasi |
| Kebijakan privasi | ✅ halaman tersedia; tinjauan hukum/Play Console tetap diperlukan |
| Data Safety form | ⚠️ Isi sesuai alur nyata: cloud Supabase dan telemetri opsional dapat mengirim data saat diaktifkan |
| Izin | `INTERNET` untuk cloud/layanan daring; `RECORD_AUDIO` opsional untuk rekam suara guru |
| Dukungan tablet & orientasi | Perlu diverifikasi pada perangkat sasaran |
| Paket rilis bertanda tangan | ❌ belum dikonfigurasi; siapkan keystore secara aman sebelum unggah |
| CI rilis | Saat ini workflow membangun APK debug; belum menghasilkan AAB rilis bertanda tangan |
| Rating konten | Isi formulir sesuai konten aktual aplikasi |
| Uji internal → tertutup → produksi | Belum dibuktikan; lakukan uji internal dan closed testing sebelum produksi |

## 6. Catatan teknis
- Fitur inti dapat digunakan offline; sinkronisasi kelas Supabase dan layanan daring yang dikonfigurasi memerlukan internet. Service worker tidak diperlukan di APK.
- Data belajar disimpan di `localStorage` WebView; bila cloud kelas diaktifkan, nama panggilan/avatar dan hasil belajar dapat dikirim ke project Supabase yang dikonfigurasi. Lihat `app/privacy.html` dan `docs/PRIVACY-POLICY.md`.
- `android:allowBackup="false"` menonaktifkan pencadangan Android otomatis, tetapi tidak menghapus data yang telah dikirim ke Supabase.
- Build rilis belum dapat dianggap siap sampai keystore dikonfigurasi, AAB bertanda tangan dibangun, dan berkas diuji melalui Play Console internal/tertutup.
