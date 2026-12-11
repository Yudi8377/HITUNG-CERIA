# Ilustrasi Cerita Rakyat — 17/17 Cerita Lengkap

**Hitung Ceria v17 · 11 Desember 2026**

---

## Ringkasan

| | Jumlah |
|---|---|
| Cerita dengan ilustrasi per halaman | **17 / 17 (100%)** |
| Halaman bergambar | **205** |
| Ukuran total | **29 MB** (rata-rata ±140 KB per halaman) |
| Resolusi | 1000 × 562 px (16:9), JPEG mutu 84 |
| Permintaan gagal (404) di konsol | **0** |
| Galat JavaScript | **0** |

---

## Daftar cerita

| # | Cerita | Asal | Halaman | Gambar |
|---|---|---|---|---|
| 1 | Danau Toba | Sumatera Utara | 12 | ✅ 12/12 |
| 2 | Malin Kundang | Sumatera Barat | 12 | ✅ 12/12 |
| 3 | Timun Mas | Jawa Tengah | 12 | ✅ 12/12 |
| 4 | Keong Mas | Jawa Timur | 12 | ✅ 12/12 |
| 5 | Bawang Merah & Bawang Putih | Jawa Tengah | 12 | ✅ 12/12 |
| 6 | Sangkuriang | Jawa Barat | 12 | ✅ 12/12 |
| 7 | Lutung Kasarung | Jawa Barat | 12 | ✅ 12/12 |
| 8 | Jaka Tarub | Jawa Tengah | **13** | ✅ 13/13 |
| 9 | Ande-Ande Lumut | Jawa Timur | 12 | ✅ 12/12 |
| 10 | Cindelaras | Jawa Timur | 12 | ✅ 12/12 |
| 11 | Sura & Baya | Jawa Timur | 12 | ✅ 12/12 |
| 12 | Banyuwangi | Jawa Timur | 12 | ✅ 12/12 |
| 13 | Kancil & Buaya | Jawa | 12 | ✅ 12/12 |
| 14 | Kancil & Harimau | Jawa | 12 | ✅ 12/12 |
| 15 | Batu Menangis | Kalimantan Barat | 12 | ✅ 12/12 |
| 16 | Putri Hijau | Aceh | 12 | ✅ 12/12 |
| 17 | Gunung Bromo | Jawa Timur | 12 | ✅ 12/12 |

---

## Cara kerja teknis

### 1. Gaya gambar yang konsisten
Semua ilustrasi memakai **satu gambar acuan** (`cerita/halaman/toba-01.jpg`) sebagai referensi gaya: cat air lembut, garis tipis ramah anak, palet pastel hangat, tanpa teks di dalam gambar. Setiap gambar dibuat per halaman sesuai narasi halaman itu — bukan satu gambar dipakai berulang.

### 2. Manifest halaman (kunci "nol galat")
`cerita/halaman/manifest.js` mencatat halaman mana yang sudah punya gambar:

```js
window.HC_HALAMAN = {"toba":[1,2,...,12],"malin":[1,...,12], ...};
```

`story.html` hanya memuat berkas yang terdaftar. Cadangan bertingkat:
**gambar per halaman → gambar per cerita → gradasi warna.** Hasilnya layar tidak pernah kosong dan konsol tidak pernah 404 — penting ketika nanti ada cerita baru yang gambarnya belum lengkap.

### 3. Alat bantu

```bash
python3 tools/daftar-gambar.py            # cek kemajuan semua cerita
python3 tools/siapkan-gambar.py           # potong 16:9 + perkecil + JPEG q84
python3 tools/gen-manifest-cerita.py      # tulis ulang manifest.js
```

Alur menambah cerita baru:
1. Buat gambar ke `app/cerita/raw/<id>-NN.jpg`
2. `python3 tools/siapkan-gambar.py`
3. `python3 tools/gen-manifest-cerita.py`
4. Naikkan `VERSI` di `app/sw.js`

---

## Hasil pengujian akhir

```
17/17 cerita bergambar penuh · 205 halaman dimuat · HTTP gagal: 0 · GALAT: 0
```

| Uji | Hasil |
|---|---|
| Uji cerita menyeluruh (`uji-cerita-final.cjs`) | **17/17 lulus**, 205 halaman, 0 galat |
| Regresi 9 halaman aplikasi | **0 bermasalah** |
| `test/curriculum-test.js` | **45.242 cek, 0 gagal** |
| `test/agents-test.js` | **23 cek, 0 gagal** |

---

## Kualitas konten
- Setiap gambar mengikuti narasi halaman itu (tokoh, latar, suasana).
- Adegan berat (Batu Menangis, Malin Kundang, Banyuwangi, Gunung Bromo) digambarkan **stilised dan tidak grafis** — sesuai untuk usia 2–10 tahun.
- Tidak ada gambar menakutkan, darah, atau adegan kekerasan.
- Tokoh berpakaian Nusantara yang wajar, latar sesuai daerah asal cerita.

---

## Status paket
- Commit terakhir: `eeef24a` → dilanjutkan commit final v17 cerita lengkap
- Service worker: **v33** (naik setiap penambahan gambar agar cache lama dibuang)
- `hitung-ceria-github-v17.zip` diperbarui
