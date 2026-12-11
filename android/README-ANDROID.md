# Build Android — Hitung Ceria

## 1. Prasyarat (sekali saja)
- **Node.js 18+**
- **Android Studio** (Ladybug/2024.2 atau lebih baru) + **Android SDK 35**
- **JDK 17** (bawaan Android Studio)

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
| Tanpa pembelian dalam aplikasi pada versi gratis | ✅ |
| Kebijakan privasi | ✅ `docs/PRIVACY-POLICY.md` |
| Data Safety form | ✅ tidak ada data dikirim ke server |
| Izin minimum | ✅ hanya `RECORD_AUDIO` (opsional, untuk fitur rekam suara guru) |
| Dukungan tablet & orientasi | ✅ `supports-screens`, `fullSensor` |
| Rating konten | Isi formulir "Education, ages 3+" |
| Uji internal → tertutup → produksi | Disarankan 2–4 minggu |

## 6. Catatan teknis
- Aplikasi berjalan **100% offline** (WebView + aset lokal, service worker tidak diperlukan di APK).
- Data belajar anak disimpan di `localStorage` WebView di perangkat.
- `android:allowBackup="false"` agar data anak tidak ikut backup cloud otomatis.
- Untuk edisi sekolah dengan sinkronisasi server, tambahkan plugin
  `@capacitor/preferences` atau `@capacitor-community/http` dan hubungkan ke API sekolah.
