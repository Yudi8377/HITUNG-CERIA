> **Catatan 14 Desember 2026:** dokumen di bawah adalah audit historis 9 Desember, bukan status produksi terkini atau izin menjalankan ulang migrasi. Temuan database/versi dapat kedaluwarsa. Jangan menerapkan ulang SQL berdasarkan dokumen ini. Lihat `release-readiness.md` dan jalankan `npm run audit:release` untuk penghambat rilis saat ini. Kesiapan komersial belum disetujui.

# Kesanggupan Komersial — Hitung Ceria

Dokumen ini menjawab satu pertanyaan: **apa yang masih kurang sebelum aplikasi ini bisa
dijual, dan siapa yang harus melakukan apa.** Dibuat dari audit langsung ke repo, situs
live, dan project Supabase pada 9 Desember 2026 (v17.7).

---

## 1. Hasil audit (yang sudah benar)

| Bagian | Kondisi | Bukti |
|---|---|---|
| Situs live | jalan | `/`, `/landing.html`, `/app/index.html`, `/app/story.html` → HTTP 200 |
| Repo | bersih | 1.602 berkas; `res/res` & `android/.../assets/public` sudah hilang |
| Isi kurikulum | lengkap | narasi 222 · ilustrasi 205 · cetak 147 · hijaiyah 56 · kamus Arab 53 · galeri 10 |
| Suara Arab | akurat | klip nama Arab + Indonesia (`أَلِف … Alif`, `أَسَد … singa`), 0 speechSynthesis |
| Kamus Arab | dua bahasa | `تُفَّاحَة … apel` (53 klip) |
| Gambar objek | cocok dengan kata | beruang/katak/amplop/awan/tangan/delima, tidak ada 404 |
| Service worker | sehat | `v40`, 40 berkas inti ter-cache, 0 galat saat uji |
| Landing | tanpa tautan mati | `periksa-siap-jual.py` → **SIAP** |
| Kunci Supabase | terpasang | situs live memuat URL + publishable key (dari GitHub Secrets) |
| Privasi | siap | `privacy.html`, `terms.html`, tanpa iklan/pelacak pihak ketiga |

Alat pemeriksaan ulang: `python3 tools/periksa-siap-jual.py` (keluar 0 = siap).

---

## 2. Yang MASIH kurang, urut prioritas

### A. Database Supabase belum dipasang — **fitur sekolah belum hidup**

Keadaan sekarang (diuji langsung ke `zwnmvxxeslgebocqkwwv.supabase.co`):

```
POST /rest/v1/rpc/class_info      → 404 PGRST202  (fungsi belum ada)
POST /rest/v1/rpc/submit_progress → 404 PGRST202  (fungsi belum ada)
```

Artinya: aplikasi anak tetap jalan penuh offline, tetapi **kode kelas, dasbor guru, dan
sinkronisasi nilai belum bisa dipakai**. Ini pekerjaan 2 menit dan **hanya bisa dilakukan
pemilik akun**:

1. Buka Supabase → project `zwnmvxxeslgebocqkwwv` → **SQL Editor** → *New query*
2. Tempel **seluruh** isi `supabase/PASANG-SUPABASE.sql` → **Run**
3. Jalankan pengecekan di bagian akhir berkas itu; harus muncul 5 fungsi:
   `class_info`, `submit_progress`, `track_event`, `is_admin`, `my_school_id`

Setelah itu, uji dari menu guru: masukkan kode kelas contoh → harus muncul nama kelas.

### A2. Soal kunci Supabase (sudah beres, hanya catatan)

`config-cloud.js` **di repo sengaja kosong**, dan baru diisi otomatis oleh
`.github/workflows/deploy-pages.yml` saat deploy memakai *GitHub Secrets*
(`SUPABASE_URL`, `SUPABASE_ANON_KEY`). Situs live sudah memuat keduanya dengan benar.
Jadi **jangan** menyalin nilai dari situs ke dalam repo — biarkan mekanisme Secrets bekerja.

### B. Kontak jualan masih contoh — **hanya pemilik yang tahu**

Di `landing.html` sengaja saya beri penanda jelas (bukan nomor palsu yang terlihat asli):

| Tempat | Sekarang | Diganti dengan |
|---|---|---|
| Tombol WhatsApp (2 tempat) | `62XXXXXXXXXX` | nomor WhatsApp bisnis, format `62…` tanpa `+` |
| Baris email | `email-anda@gmail.com` | email resmi |

Cari dua teks itu di `landing.html`, ganti, simpan. Alat `periksa-siap-jual.py` akan
berhenti mengingatkan setelah diganti.

### C. Izin halaman GitHub — **cek sekali**

Repo → *Settings* → *Actions* → *General* → *Workflow permissions*: pastikan
**Read and write**. Tanpa ini deploy bisa gagal walau push berhasil.

### D. Yang belum ada dan perlu keputusan bisnis (bukan bug)

| Hal | Status | Catatan |
|---|---|---|
| Pembayaran online | belum ada | sekarang alur manual: transfer → pemilik membuat kode lisensi di Dashboard Admin |
| Aplikasi Android (Play Store) | folder `android/` siap, belum dibangun | perlu keystore + akun Play Console (biaya sekali US$25) |
| Domain sendiri | memakai `yudi8377.github.io` | domain `.id` membuat kesan lebih resmi |
| Harga | sudah tertera di landing (Rp 349rb–5,5jt) | sesuaikan bila perlu |

---

## 3. Batas yang tidak bisa saya lakukan dari sini

Saya tidak punya akses login ke akun Supabase, GitHub, maupun email/WhatsApp pemilik.
Karena itu dua hal di atas (A dan B) tetap harus dijalankan pemilik. Semua sisanya —
kode, isi, audio, gambar, susunan repo, pemeriksaan otomatis — sudah saya kerjakan dan
uji, dan hasilnya bisa diperiksa ulang dengan `tools/periksa-siap-jual.py`.
