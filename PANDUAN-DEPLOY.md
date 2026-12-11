# Panduan "Go Live" — dari preview ke produksi

Folder `deploy/` **sudah siap unggah**: berisi situs produk + aplikasi + halaman privasi.
Isi folder:

```
deploy/
├─ index.html          → landing page (penawaran, harga, FAQ)
├─ privacy.html        → kebijakan privasi (syarat Play Store)
├─ terms.html          → syarat penggunaan
├─ site.webmanifest    → agar situs bisa "dipasang" (PWA)
├─ assets/             → tangkapan layar (jpg, sudah dikompres)
└─ app/                → APLIKASI HITUNG CERIA (index.html, js/, css/, icons/, fonts/, sw.js)
```

> Semua path relatif → **bisa ditaruh di domain apa pun**, termasuk subfolder.

---

## A. Live dalam 5 menit (gratis, tanpa server sendiri)

### Opsi 1 — Netlify Drop (paling mudah, tanpa akun)
1. Buka <https://app.netlify.com/drop>
2. Seret folder **`deploy`** ke halaman itu.
3. Selesai — Anda mendapat URL seperti `https://hitung-ceria.netlify.app`.
4. Daftar akun gratis bila ingin URL-nya permanen & bisa mengganti nama.

### Opsi 2 — Cloudflare Pages (gratis, cepat di Indonesia)
1. Buka <https://dash.cloudflare.com> → **Workers & Pages** → **Create** → **Pages** → *Upload assets*.
2. Unggah isi folder `deploy`.
3. Dapat URL `https://hitung-ceria.pages.dev` (bisa dihubungkan ke domain sendiri).

### Opsi 3 — GitHub Pages
```bash
cd hitung-ceria
git init && git add . && git commit -m "Hitung Ceria v1.0"
git branch -M main
git remote add origin https://github.com/USERNAME/hitung-ceria.git
git push -u origin main
# lalu: Settings → Pages → Deploy from branch → main / root  (taruh folder deploy di root repo terpisah)
```
Atau buat repo yang isinya **isi folder `deploy` saja** (paling sederhana untuk Pages).

### Opsi 4 — Hosting sekolah (cPanel / VPS)
- Upload isi `deploy/` ke `public_html/` melalui File Manager atau FTP.
- Pastikan **HTTPS aktif** (Let's Encrypt gratis di cPanel) — wajib agar PWA, mikrofon (rekam suara guru), dan service worker berfungsi.

**Catatan teknis hosting:** aplikasi memakai `sw.js` (service worker). Aktifkan HTTPS; di `http://` biasa aplikasi tetap jalan, hanya fitur offline yang tidak aktif.

---

## B. Domain sendiri (untuk terlihat profesional ke sekolah)

1. Beli domain, mis. `hitungceria.id` (≈ Rp 150–250 rb/tahun) atau `hitungceria.sch.id`.
2. Di penyedia hosting/DNS, arahkan **A record** ke IP server, atau hubungkan domain ke Netlify/Cloudflare Pages (biasanya cukup ubah *nameserver*).
3. Aktifkan **HTTPS** (otomatis di Netlify/Cloudflare).
4. Perbarui alamat email di `index.html`, `privacy.html`, `terms.html` (ganti `halo@hitungceria.id` dengan email resmi Anda) dan nomor WhatsApp (`wa.me/6281234567890`).

---

## C. Cek sebelum diumumkan ke sekolah

| Item | Cara cek |
|---|---|
| Situs terbuka & gambar tampil | buka `/`, cek bagian "Tampilan" |
| Aplikasi jalan di HP | buka `/app/index.html` dari HP, coba 1 level |
| Suara narasi | tekan tombol 🔊, mainkan level — instruksi dibacakan |
| Mode offline | buka sekali, aktifkan mode pesawat, buka lagi → tetap jalan |
| Rekam suara guru | ⚙ → Rekam suara guru → 🎙 (di HTTPS/APK) |
| Rapor & lembar kerja | ⚙ → Lembar kerja / Area Guru → Rapor |
| Halaman privasi & syarat | `/privacy.html`, `/terms.html` (tautan wajib untuk Play Store) |
| Ukuran halaman | total ± 1,2 MB — cepat di jaringan sekolah |

---

## D. Publikasi ke Google Play Store

### 1. Siapkan akun & aset
| Kebutuhan | Detail |
|---|---|
| Akun Google Play Console | sekali bayar **US$25** |
| AAB | `cd android && ./gradlew bundleRelease` → `app-release.aab` |
| Ikon | sudah tersedia `android/app/src/main/res/mipmap-*` (dibuat dari ikon yang sama) |
| Feature graphic | 1024×500 px (buat dari `deploy/assets/map.jpg` + logo) |
| Screenshot | minimal 2, disarankan 6–8 (pakai `deploy/assets/*.jpg`) |
| Deskripsi singkat | "Belajar berhitung & membaca untuk TK/PAUD dengan benda 3D yang bisa disentuh." |
| Kebijakan privasi | URL publik `https://domain-anda/privacy.html` **(wajib)** |
| Formulir Data Safety | pilih: *tidak mengumpulkan data*; mikrofon = opsional, tidak dibagikan |
| Rating konten | Education; isi formulir → biasanya 3+ |
| Kategori & tag | Education · usia 3–6, "Designed for Families" |

### 2. Jalur publikasi yang disarankan
1. **Internal testing** (1–2 hari): undang 5 guru/relawan, uji di tablet asli.
2. **Closed testing** (2–4 minggu): 1 sekolah perintis (10–20 perangkat).
3. **Production**: rilis bertahap 20% → 50% → 100%.

### 3. Yang biasa membuat review tertunda
- Tidak ada halaman kebijakan privasi → **sudah disiapkan** (`privacy.html`).
- Izin berlebihan → proyek ini hanya `RECORD_AUDIO` (opsional).
- Klaim "bebas iklan" → benar, tidak ada SDK iklan.
- Label "Di bawah 13 tahun" → wajib isi bagian *Target audience* + *Families policy*.

---

## E. Menjual ke sekolah: paket pemasangan yang disarankan

**Paket "Siap Kelas" (Rp 1.500.000/tahun, ≤ 60 siswa):**
1. Pemasangan aplikasi di semua tablet sekolah (via APK/Play Store atau PWA "Tambahkan ke layar utama").
2. Pelatihan guru 45–60 menit (daring) + panduan cetak `docs/PANDUAN-GURU.md`.
3. Penawaran A4 siap cetak `docs/PENAWARAN-SEKOLAH.html` untuk kepala sekolah.
4. Pendampingan 2 minggu pertama (grup WhatsApp).
5. Rapor semester otomatis dari dasbor guru.

> Untuk sekolah negeri, aplikasi juga bisa dipasang **tanpa Play Store** menggunakan APK (aktifkan "Instal dari sumber tidak dikenal" oleh admin sekolah) atau dibuka sebagai PWA dari browser.
