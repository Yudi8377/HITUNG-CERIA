# Setup GitHub + Supabase (15 menit, sekali saja)

Repo Anda: `https://github.com/Yudi8377/HITUNG-CERIA` (sudah ada, masih kosong)
Project Supabase: `https://supabase.com/dashboard/project/zwnmvxxeslgebocqkwwv`

Semua kode **sudah siap** di folder ini dan sudah di-commit ke Git lokal (branch `main`).
Tinggal 3 hal: **push**, **jalankan SQL**, lalu **aktifkan Pages**.

---

## LANGKAH 1 — Buat token GitHub & push kode

### 1a. Buat token (Personal Access Token)
1. Buka <https://github.com/settings/tokens> → **Tokens (classic)** → **Generate new token (classic)**.
2. Beri nama: `hitung-ceria-deploy`, masa berlaku: **7 days** (atau 30 hari).
3. Centang **scope**: `repo` (dan `workflow` bila muncul).
4. Klik **Generate token** → salin token (`ghp_...`) — hanya muncul sekali.

> Bila Anda memakai **fine-grained token**: Repository access → *Only select repositories* → `HITUNG-CERIA`;
> Permissions → **Contents: Read and write**, **Workflows: Read and write**, **Metadata: Read**.

### 1b. Push
Di folder proyek ini:

```bash
git remote set-url origin https://github.com/Yudi8377/HITUNG-CERIA.git
git branch -M main
git push -u origin main
# saat diminta:
#   Username: Yudi8377
#   Password: <tempel token ghp_... di sini>
```

Atau tanpa interaktif:
```bash
git push https://Yudi8377:<TOKEN>@github.com/Yudi8377/HITUNG-CERIA.git main
```

> **Setelah push berhasil, hapus/revoke token** di halaman Settings → Tokens (atau biarkan kadaluarsa sendiri).

---

## LANGKAH 2 — Supabase: buat tabel

1. Buka **SQL Editor** project Anda → **New query**.
2. Buka file **`supabase/schema.sql`** dari folder ini, **salin seluruh isinya**, tempel, lalu **Run**.
3. Hasil yang diharapkan: *Success. No rows returned*.
4. Cek di **Table Editor**: muncul tabel `schools`, `classes`, `students`, `level_results`, `skill_mastery`, dll.
   Sudah ada data contoh: sekolah **TK Contoh Ceria**, kelas **TK A - Mawar**, kode kelas **`CERIA1`**, 3 siswa.

### 2a. Ambil anon key
**Project Settings → API** → salin:
- **Project URL**: `https://zwnmvxxeslgebocqkwwv.supabase.co`
- **anon public** key (`eyJhbGciOi...`)

### 2b. Buat akun guru
1. **Authentication → Users → Add user** → isi email + password guru (mis. `guru@tkcontoh.sch.id`).
   Centang *Auto Confirm User* agar bisa langsung masuk.
2. Salin **User UID** guru tersebut, lalu jalankan di SQL Editor:

```sql
insert into public.teachers (id, school_id, full_name, role)
select 'TEMPEL-USER-UID-GURU', id, 'Bu Rina', 'teacher'
from public.schools limit 1;
```

3. (Opsional) Jadikan kepala sekolah agar bisa membuat kelas & melihat lisensi:
```sql
update public.teachers set role = 'head' where id = 'TEMPEL-USER-UID-GURU';
```

---

## LANGKAH 3 — Aktifkan GitHub Pages (situs & aplikasi live)

1. Repo → **Settings → Pages** → *Build and deployment* → **Source: GitHub Actions**.
2. Repo → **Settings → Secrets and variables → Actions** → **New repository secret**, buat 2:
   | Nama | Nilai |
   |---|---|
   | `SUPABASE_URL` | `https://zwnmvxxeslgebocqkwwv.supabase.co` |
   | `SUPABASE_ANON_KEY` | anon public key dari langkah 2a |
3. Repo → tab **Actions** → pilih *Deploy ke GitHub Pages* → **Run workflow** (atau push commit baru).
4. Tunggu ±1 menit. URL aplikasi Anda:

| Halaman | URL |
|---|---|
| Situs produk | `https://yudi8377.github.io/HITUNG-CERIA/` |
| Aplikasi anak | `https://yudi8377.github.io/HITUNG-CERIA/app/index.html` |
| **Dasbor guru** | `https://yudi8377.github.io/HITUNG-CERIA/app/dashboard.html` |

---

## LANGKAH 4 — Menghubungkan tablet ke kelas

1. Buka aplikasi di tablet → **⚙ Pengaturan → Kode kelas → Atur**.
2. Masukkan kode **`CERIA1`** → **Simpan**. Muncul "✓ Terhubung: TK A - Mawar".
3. Mainkan 1 level. Setelah selesai, hasil otomatis terkirim (ikon ☁️ di HUD menunjukkan jumlah antrean bila offline).
4. Buka **dasbor guru** → masuk dengan akun guru → data anak langsung terlihat:
   bintang, sesi, akurasi, penguasaan 8 keterampilan, aktivitas terakhir, ekspor CSV, dan **rapor cetak**.

---

## Kalau ada masalah

| Gejala | Penyebab & solusi |
|---|---|
| "Kode kelas tidak ditemukan" | SQL belum dijalankan, atau kode salah. Cek `select * from classes;` |
| "KODE_KELAS / LISENSI_TIDAK_AKTIF" | `schools.is_active = false` atau `license_until` sudah lewat → perbarui |
| "KUOTA_SISWA_PENUH" | Jumlah siswa ≥ `schools.max_students` → naikkan di tabel `schools` |
| Dasbor guru kosong | Akun guru belum terhubung ke `teachers`, atau kelas belum punya hasil |
| Dasbor guru error 401 | Anon key salah, atau user belum dibuat di Authentication |
| Data tidak masuk dari tablet | Tablet offline → antrean otomatis dikirim saat online; atau kode kelas belum diatur |
| Ingin tanpa server sama sekali | Biarkan `config-cloud.js` kosong → aplikasi tetap jalan 100% offline |

---

## Keamanan (penting)

- **Anon key** memang dirancang untuk dipublikasikan di aplikasi client (dilindungi Row Level Security). **Jangan** pernah memakai **service_role key** di aplikasi web/APK.
- **Jangan commit**: token GitHub, `service_role` key, keystore Android (sudah masuk `.gitignore`).
- Data anak: hanya **nama panggilan**, avatar, dan hasil belajar. Tidak ada email/telepon/lokasi.
- Guru hanya dapat melihat data **sekolahnya sendiri** (policy RLS `my_school_id()`).
- Untuk menghapus data: `delete from students where id = '...'` (cascade ke hasil) atau hapus kelas.
