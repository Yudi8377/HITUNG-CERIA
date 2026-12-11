# Hitung Ceria 3D 🐰

**Simulasi 3D belajar berhitung & membaca untuk anak TK/PAUD** — aplikasi **web** + **Android**, siap dinilai untuk dijual ke sekolah.

## 🔗 GitHub & Supabase (siap, tinggal 2 kredensial)

| | |
|---|---|
| **Repo GitHub** | https://github.com/Yudi8377/HITUNG-CERIA (kode sudah di-commit di `main`, siap `git push`) |
| **Supabase** | project `zwnmvxxeslgebocqkwwv` — skema siap di `supabase/schema.sql` |
| **Panduan lengkap** | **`docs/SETUP-GITHUB-SUPABASE.md`** (15 menit: token → push → jalankan SQL → aktifkan Pages) |
| Setelah aktif | aplikasi `…/app/index.html` · dasbor guru `…/app/dashboard.html` · situs `…/` |
| CI/CD | `.github/workflows/deploy-pages.yml` (deploy otomatis tiap push) + `android-build.yml` (APK otomatis) |

**Yang perlu Anda tempel:** (1) GitHub token → untuk `git push`, (2) `SUPABASE_URL` + `SUPABASE_ANON_KEY`
sebagai *repository secret* (untuk Pages) atau isi di `app/js/config-cloud.js`.

## 🌐 SUDAH LIVE

| | |
|---|---|
| **Situs produk (live)** | **https://flavor-overhead-taste-theme.trycloudflare.com** |
| **Aplikasi (live)** | **https://flavor-overhead-taste-theme.trycloudflare.com/app/index.html** |
| Kebijakan privasi (live) | https://flavor-overhead-taste-theme.trycloudflare.com/privacy.html |
| Syarat penggunaan (live) | https://flavor-overhead-taste-theme.trycloudflare.com/terms.html |

> URL di atas adalah **tunnel sementara** (aktif selama proses di sandbox berjalan). Untuk alamat
> permanen di domain sendiri, ikuti **`deploy/PANDUAN-DEPLOY.md`** — cukup unggah isi folder
> `deploy/` ke Netlify Drop / Cloudflare Pages / hosting sekolah (5 menit).
> Paket siap unggah: **`hitung-ceria-deploy.zip`** (1,1 MB).

| | |
|---|---|
| 🎮 **Coba lokal** | `npm run serve` lalu buka `http://localhost:8080` |
| 📱 **Android** | proyek Capacitor asli di `android/` → lihat `android/README-ANDROID.md` |
| 📄 **Dokumen produk & bisnis** | `docs/RENCANA-PRODUK.md` |
| 🖨 **Penawaran ke sekolah (A4, siap cetak)** | `docs/PENAWARAN-SEKOLAH.html` |
| 👩‍🏫 **Panduan guru** | `docs/PANDUAN-GURU.md` |
| 🔒 **Kebijakan privasi** | `docs/PRIVACY-POLICY.md` (versi web: `deploy/privacy.html`) |
| 🏪 **Materi Play Store** | `docs/PLAY-STORE-LISTING.md` (deskripsi, Data Safety, rating konten) |
| 🚀 **Panduan go-live** | `deploy/PANDUAN-DEPLOY.md` |
| 🗄️ **Skema & kebijakan Supabase** | `supabase/schema.sql` (tabel, RLS, RPC, view) |
| 🔧 **Setup GitHub + Supabase** | `docs/SETUP-GITHUB-SUPABASE.md` |

---

## Apa isinya

- **8 pulau × 6 level = 48 level** berjenjang: berhitung, membandingkan, penjumlahan, pengurangan, pola, bentuk geometri, huruf & menyusun kata, soal cerita.
- **Peraga 3D prosedural** (tanpa file model/tekstur — total aset web ± 1 MB): apel, bola, bintang, wortel, kue, balon, bebek, 7 bentuk geometri, balok angka, kartu huruf.
- **Maskot kelinci Kabi** yang bernapas, berkedip, dan melompat saat anak benar.
- **Narasi suara otomatis** (TTS) + **fitur rekam suara guru** (perekaman disimpan di perangkat).
- **Dasbor guru** offline: penguasaan 8 keterampilan, riwayat aktivitas, rekomendasi, ekspor CSV, **rapor cetak**, **lembar kerja cetak**.
- **Ramah anak**: tombol besar, tanpa hukuman (salah pertama = "coba lagi"), gerbang matematika untuk area dewasa, opsi kurangi gerakan.
- **Dwi bahasa** Indonesia/English (siap ditambah bahasa daerah lewat rekaman guru).
- **PWA offline** (service worker) + **Android** (izin hanya mikrofon opsional, `allowBackup=false`).
- **Analitik anonim** opsional (bisa dimatikan sekolah) + panel statistik pemilik untuk funnel uji coba→berbayar.
- **Sinkronisasi Supabase (edisi sekolah)**: kode kelas 6 huruf di tablet, hasil belajar masuk ke dasbor guru, antrean offline otomatis, RLS per sekolah.
- **Dasbor guru web** (`app/dashboard.html`): login guru, ringkasan kelas, matriks penguasaan 8 keterampilan, ekspor CSV, rapor cetak, pembuatan kelas + kode.
- **Situs produk siap jual**: landing page, harga paket sekolah, FAQ, kebijakan privasi, syarat penggunaan.

## Menjalankan

```bash
cd hitung-ceria
npm install
npm run build:web     # app/ -> www/
npm run serve         # http://localhost:8080

# Android (butuh Android Studio + SDK 35)
npx cap sync android
npx cap open android
# APK uji:     cd android && ./gradlew assembleDebug
# AAB rilis:   cd android && ./gradlew bundleRelease
```

## Struktur

```
hitung-ceria/
├─ app/                 # sumber aplikasi web (yang dibuka di browser)
│  ├─ index.html
│  ├─ css/app.css
│  ├─ js/three.min.js   # Three.js r158 (dibundel lokal, offline)
│  ├─ js/i18n.js        # kamus 2 bahasa
│  ├─ js/store.js       # penyimpanan lokal + VoiceBank (rekaman guru)
│  ├─ js/audio.js       # TTS + efek suara + musik generatif
│  ├─ js/world.js       # mesin 3D: peraga, maskot, kamera, ketukan
│  ├─ js/curriculum.js  # 8 pulau × 6 level, generator soal
│  ├─ js/game.js        # alur layar, umpan balik, dasbor guru, cetak
│  ├─ sw.js             # service worker (offline)
│  └─ icons/            # ikon PWA & Android
├─ www/                 # hasil build (dipakai Capacitor)
├─ android/             # proyek Android (Capacitor) — siap build
├─ scripts/build-web.js
├─ test/                # uji otomatis (kurikulum + render browser)
└─ docs/                # produk, bisnis, panduan guru, privasi
```

## Uji

```bash
npm i -D playwright            # hanya untuk uji otomatis (tidak dipakai aplikasi)
node test/curriculum-test.js   # 45.000+ pemeriksaan generator soal
node test/shots.js             # screenshot 14 adegan di HP & tablet (butuh server jalan)
```

## Kredit & lisensi
- Three.js — MIT License (© Three.js Authors).
- Semua peraga, maskot, ikon, dan suara dibuat secara prosedural di dalam proyek ini — **tidak ada aset pihak ketiga** yang perlu lisensi tambahan.
- Nama & maskot (**Hitung Ceria / Kabi**) adalah usulan; ganti sebelum pendaftaran merek.

---

## Menjalankan aplikasi di komputer sendiri
```bash
# 1) tarik folder aplikasi dari release
curl -L -o app.zip https://github.com/Yudi8377/HITUNG-CERIA/releases/download/app-latest/app.zip
unzip -o app.zip -d app

# 2) jalankan server lokal
cd app && python -m http.server 8080
# buka http://localhost:8080   (aplikasi anak)
# buka http://localhost:8080/dashboard.html  (dasbor guru)
```
