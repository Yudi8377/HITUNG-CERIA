# Hitung Ceria 3D — Rencana Produk & Strategi Komersial ke Sekolah

> Dokumen ini menjawab tiga hal: **(1) apa yang sudah jadi**, **(2) fitur apa yang perlu ditambahkan agar layak komersial**, dan **(3) bagaimana menjualnya ke sekolah TK/PAUD di Indonesia.**

Versi: 1.0 · Tanggal: Desember 2026 · Status: prototipe berjalan (web + Android WebView)

---

## 1. Ringkasan Produk

**Hitung Ceria** adalah simulasi **3D** belajar **berhitung dan membaca** untuk anak **TK/PAUD (3–6 tahun)**. Anak belajar dengan **benda peraga 3D yang bisa disentuh** (apel, bola, bintang, wortel, bentuk geometri, balok huruf), bukan lembar soal 2D.

| Aspek | Isi |
|---|---|
| Target utama | TK/PAUD swasta & negeri, KB (Kelompok Bermain), RA/TK Islam, playgroup, sekolah inklusi |
| Target kedua | Orang tua (langganan keluarga) |
| Platform | **Web** (Chromebook, laptop lab, browser tablet) dan **Android** (tablet & HP sekolah). iOS menyusul (kode sama, tinggal `npx cap add ios`) |
| Model bisnis | **Lisensi sekolah tahunan** per siswa + paket lab/tablet + jasa pelatihan guru |
| Pembeda utama | 3D interaktif + **rekam suara guru** + **lembar kerja & rapor cetak** + **100% offline tanpa iklan** |

---

## 2. Yang SUDAH jadi di prototipe ini

### 2.1 Mesin 3D (Three.js, tanpa aset eksternal — ringan & offline)
- Panggung 3D "pulau" dengan **5 suasana** berbeda (cerah, pantai, hutan, senja, malam) → anak merasa "bermain di dunia", bukan mengerjakan soal.
- **8 jenis peraga** dibuat prosedural: apel, bola, bintang, ikan, wortel, kue, balon, bebek.
- **7 bentuk geometri 3D**: lingkaran, persegi, segitiga, persegi panjang, bintang, segi enam, hati.
- **Kartu angka & kartu huruf** dengan tekstur teks (bisa menampilkan angka ≥ 10).
- **Maskot kelinci "Kabi"** yang bernapas, berkedip, melirik, dan melompat saat anak benar.
- Efek: percikan bintang saat benda diketuk, konfeti saat level selesai, teks melayang, animasi "benda diambil" untuk pengurangan.
- Kamera responsif (potret HP ↔ lanskap tablet) dan **auto-fit** agar semua peraga selalu masuk layar.
- Opsi **"Kurangi gerakan"** untuk anak yang mudah terdistraksi (juga mengurangi risiko motion sickness).

### 2.2 Kurikulum berjenjang
**8 pulau × 6 level = 48 level**, tiap level 5 soal, dengan tingkat kesulitan naik:

| Pulau | Keterampilan | Contoh isi |
|---|---|---|
| 🔢 Pulau Angka | Berhitung | hitung benda 1–5, 1–9, 1–10, ketuk semua benda, kenali lambang bilangan |
| ⚖️ Bukit Banding | Membandingkan | lebih banyak/sedikit, bandingkan bilangan 1–20, urutkan kelompok |
| ➕ Gua Tambah | Penjumlahan | tambah sampai 5/10/20, tambah dadu, bilangan hilang |
| ➖ Sungai Kurang | Pengurangan | kurang sampai 5/10/20, campur tambah–kurang |
| 🔁 Hutan Pola | Pola & logika | pola AB, AAB, ABC dengan bentuk dan benda |
| 🔺 Kota Bentuk | Geometri | mengenal 7 bentuk geometri |
| 🔤 Pulau Huruf | Literasi | huruf awal kata, huruf besar–kecil, menyusun kata (3–4 huruf) |
| 📖 Pasar Cerita | Soal cerita | cerita sehari-hari dengan nama anak Indonesia (Kabi, Nia, Budi…) |

### 2.3 Interaksi ramah anak (hasil desain untuk usia 3–6)
- **Tanpa teks wajib**: setiap instruksi **dibacakan** (TTS Bahasa Indonesia/Inggris).
- **Tombol besar** (min. 70–104 px), kontras tinggi, sudut membulat.
- **Tanpa hukuman**: salah pertama → "Coba lagi ya" (tidak dihitung salah di rapor); salah kedua → jawaban ditunjukkan dengan lembut.
- **Bantuan visual**: tombol 💡 menghitungkan benda satu per satu dengan angka melayang + suara.
- **Perhitungan sambil menyentuh** (mode "ketuk semua benda"): melatih konsep *one-to-one correspondence* — pondasi berhitung yang sering terlewat di aplikasi lain.
- Panel dewasa terpisah di balik **gerbang matematika** (mis. 7 + 4) agar anak tidak masuk ke pengaturan/dasbor.
- Pengaturan: narasi suara, efek suara, musik latar generatif, bahasa (ID/EN), batas waktu per soal (opsional), tombol ekstra besar.

### 2.4 Dasbor guru & orang tua (offline)
- Statistik per anak: bintang, sesi bermain, jawaban benar/salah, rata-rata akurasi, total menit.
- **Penguasaan 8 keterampilan** (berhitung, membandingkan, penjumlahan, pengurangan, pola, bentuk, huruf, menyusun kata) dengan bar progres.
- Riwayat 12 aktivitas terakhir (level, bintang, benar/salah, waktu).
- **Rekomendasi otomatis** untuk guru: "Perlu latihan lagi: Pengurangan" + saran durasi sesi 10–15 menit.
- **Banyak profil anak** dalam satu perangkat (satu tablet untuk beberapa anak / kelompok kecil).

### 2.5 Nilai tambah untuk sekolah (sudah ada di prototipe)
1. **🎙 Rekam suara guru** — guru merekam instruksi dengan suaranya sendiri; aplikasi otomatis memutar rekaman itu (menggantikan suara robot). Sangat disukai anak, dan **memungkinkan instruksi dalam bahasa daerah** (Jawa, Sunda, Madura, dst.) tanpa menambah file audio bawaan.
2. **🖨 Lembar kerja cetak** (15 soal + kunci jawaban) — dihasilkan dari aplikasi, siap difotokopi untuk kelas.
3. **🖨 Rapor kemajuan cetak** — tabel semua anak + kolom catatan guru, untuk rapat orang tua/wali.
4. **⬇ Ekspor CSV** — data per anak per level, bisa dibuka di Excel/Google Sheets.
5. **100% offline, tanpa iklan, tanpa akun anak** — mudah lolos kebijakan privasi sekolah & Play Families Policy.

### 2.6 Teknis
- Web: HTML/CSS/JS tanpa framework (mudah dirawat), Three.js **dibundel lokal**, PWA + service worker (**bisa dipasang di tablet & jalan tanpa internet**).
- Android: proyek **Capacitor** asli (`android/`) — siap dibuka di Android Studio, APK/AAB, ikon adaptif & splash screen sudah dibuat, hanya 1 izin (`RECORD_AUDIO`, opsional), `allowBackup=false`.
- Ukuran aset web ± **1 MB** (tidak ada video/audio besar) → instalasi cepat, cocok untuk tablet sekolah berspesifikasi rendah.
- Uji otomatis: 45.000+ pemeriksaan generator soal (nol error) + uji render 14 adegan di layar HP & tablet (nol error konsol).

---

## 3. Fitur yang WAJIB ditambahkan (prioritas komersial)

### P0 — harus ada sebelum menjual ke sekolah pertama
| # | Fitur | Kenapa penting | Estimasi |
|---|---|---|---|
| 1 | **Akun guru & sinkronisasi kelas** (server sekolah/cloud) | Sekolah butuh data terkumpul, bukan tersimpan di 1 tablet | 3–4 minggu |
| 2 | **Dasbor web guru** (login, daftar kelas, grafik perkembangan, filter per kelas) | Ini yang dibeli sekolah, bukan aplikasi anaknya | 3 minggu |
| 3 | **Manajemen kelas & siswa** (impor Excel, kode kelas, PIN guru) | Guru TK tidak mau input satu per satu | 1–2 minggu |
| 4 | **Laporan PDF per anak & per kelas** (otomatis, siap tanda tangan) | Dipakai saat pembagian rapor & akreditasi | 1–2 minggu |
| 5 | **Lisensi & aktivasi** (kode lisensi per sekolah, kontrol jumlah siswa, masa berlaku) | Tanpa ini tidak bisa menagih | 2–3 minggu |
| 6 | **Kebijakan privasi + Data Safety + COPPA/Play Families compliance** | Syarat mutlak Play Store & audit sekolah | 1 minggu |
| 7 | **Onboarding guru** (video 3 menit + panduan 1 halaman) | Menurunkan biaya pelatihan & churn | 1 minggu |
| 8 | **Mode kiosk / kunci aplikasi** (anak tidak bisa keluar ke aplikasi lain) | Tablet sekolah dipakai bergantian | 1 minggu |

### P1 — pembeda kuat (3–6 bulan pertama)
| # | Fitur | Nilai jual |
|---|---|---|
| 9 | **AI adaptif** (soal menyesuaikan: jika anak salah 2× di konsep yang sama, turunkan kesulitan & tambah peragaan) | Klaim "personalized learning" seperti SplashLearn/My Math Academy |
| 10 | **Peta belajar otomatis + "jalur 12 minggu"** sesuai kalender semester sekolah | Guru dapat rencana mengajar siap pakai |
| 11 | **Rekam & putar suara anak** (latihan menyebut angka/kata) + penilaian sederhana | Melatih bicara & kepercayaan diri |
| 12 | **Modul membaca bertahap** (fonik ID: ba-bi-bu, suku kata, kalimat pendek) | Memperluas pasar dari "berhitung" ke "calistung" |
| 13 | **Mode dua bahasa / bahasa daerah** (ID, EN, Jawa, Sunda, Madura) via rekaman guru + TTS | Keunggulan lokal yang tidak dimiliki pesaing global |
| 14 | **Laporan mingguan otomatis ke WhatsApp orang tua** (gambar ringkas) | Sekolah terlihat aktif ke orang tua → retensi lisensi |
| 15 | **Mode inklusi**: tombol besar, kontras tinggi, audio-only, isyarat visual untuk anak tunarungu/ADHD | Pasar sekolah inklusi & nilai akreditasi |
| 16 | **Konten STEAM ringan**: pola, ukuran, waktu, uang, pengurutan, logika | Menambah jam pemakaian per siswa |
| 17 | **Kontrol waktu layar** (WHO: maks 1 jam/hari untuk 2–5 tahun) + pengingat istirahat | Nilai jual ke orang tua & kepatuhan |
| 18 | **Personalisasi maskot** (nama anak dipanggil, pakaian/aksesori maskot) | Ikatan emosional anak |

### P2 — fitur yang **belum ada** di aplikasi serupa (peluang diferensiasi)
| # | Fitur | Catatan pasar |
|---|---|---|
| 19 | **Rekam suara guru** (sudah dibuat di prototipe) | Aplikasi sejenis umumnya memakai narasi rekaman studio yang sama untuk semua sekolah |
| 20 | **Lembar kerja & rapor cetak dari dalam aplikasi** (sudah ada) | Pesaing memisahkan produk digital dan worksheet (harus unduh terpisah) |
| 21 | **Papan kelas interaktif** (mode proyektor: satu layar besar, guru menunjuk, anak angkat tangan) | Belum ada di Marbel/SplashLearn versi Indonesia |
| 22 | **Kartu QR per anak** (anak memindai kartu untuk membuka profilnya) | Menggantikan login anak yang tidak praktis untuk usia 3–6 |
| 23 | **Papan pengumuman sekolah** di layar peta (mis. "Besok bawa bekal") | Menambah nilai bagi sekolah, mendorong pemakaian harian |
| 24 | **Analitik miskonsepsi** (bukan hanya benar/salah: "anak menghitung 2× pada benda yang sama", "tertukar 6 dan 9") | Jauh lebih berguna untuk guru daripada skor persen |
| 25 | **Mode luring total + sinkronisasi saat online** (sekolah dengan internet lemah) | Realitas banyak TK di daerah |
| 26 | **Konten kurikulum Merdeka PAUD** (capaian pembelajaran: nilai agama-moral, fisik-motorik, kognitif, bahasa, sosial-emosional, seni) dengan pemetaan per aktivitas | Sangat membantu akreditasi & adopsi dinas pendidikan |
| 27 | **"Kelas kolaboratif"**: 2–4 anak satu tablet, bergiliran (turn-taking) | Melatih sosial-emosional, cocok untuk sentra/kelompok |
| 28 | **Kustomisasi per sekolah**: logo sekolah di layar pembuka & rapor | Membuat produk terasa "milik sekolah" → harga lebih tinggi |
| 29 | **Penilaian otomatis capaian PAUD** (checklist tercetak, siap ditempel di rapor naratif) | Menghemat jam kerja guru per semester |
| 30 | **Perpustakaan cerita 3D pendek** (buku bergambar 3D dengan angka & kata) | Menambah waktu pemakaian & nilai jual ke orang tua |

---

## 4. Nama & Maskot (5 opsi)

| # | Nama | Maskot | Alasan | Domain (saran) |
|---|---|---|---|---|
| **1** ⭐ | **Hitung Ceria** | Kelinci **Kabi** (sudah dibuat di prototipe) | Mudah diucapkan anak & guru, positif, langsung menyatakan manfaat | hitungceria.id / hitungceria.app |
| 2 | **Petualangan Angka** | Beruang **Binu** | Terasa seperti petualangan (cocok dengan konsep pulau 3D) | petualanganangka.id |
| 3 | **Kabi 3D** | Kelinci **Kabi** sebagai bintang utama | Brand maskot lebih mudah viral & merchandising (boneka, stiker) | kabi3d.id |
| 4 | **Ayo Berhitung!** | Gajah **Gita** | Kalimat ajakan, ramah untuk poster & spanduk sekolah | ayoberhitung.id |
| 5 | **Ceria Belajar** | Kucing **Ciko** | Fleksibel bila nanti melebar ke membaca & sains | ceriabelajar.id |

> Rekomendasi: **Hitung Ceria + Kabi** untuk rilis pertama (sudah dipakai di prototipe), dengan **"Kabi 3D"** sebagai nama merek maskot di materi promosi.

---

## 5. Strategi Komersial ke Sekolah

### 5.1 Model harga (2027, acuan pasar Indonesia)

| Paket | Isi | Harga saran |
|---|---|---|
| **Gratis (Coba)** | 1 pulau (Pulau Angka), 1 profil, tanpa dasbor | Rp 0 — *lead magnet* |
| **Keluarga** | Semua pulau, 3 profil, dasbor orang tua, lembar kerja | **Rp 49.000/bulan** atau **Rp 349.000/tahun** |
| **Sekolah Kecil** (≤ 60 siswa) | Semua fitur + dasbor guru + 60 akun siswa + 1 pelatihan daring | **Rp 1.500.000/tahun** (≈ Rp 25.000/siswa) |
| **Sekolah Menengah** (61–150 siswa) | + 2 kelas paralel, rapor otomatis, prioritas dukungan | **Rp 3.000.000/tahun** |
| **Sekolah Besar** (151–400 siswa) | + dasbor kepala sekolah, laporan akreditasi, pelatihan tatap muka | **Rp 5.500.000/tahun** |
| **Kabupaten/Dinas** (paket gugus) | ≥ 10 sekolah, harga per siswa turun ± 40% | **Rp 15.000–18.000/siswa/tahun** |
| **Add-on** | Kustom logo sekolah, pelatihan tatap muka (2 jam), konten bahasa daerah | Rp 750.000–2.500.000 |

**Pendekatan yang disarankan:** mulai dengan **semester percobaan gratis 1–2 bulan** untuk 5 sekolah, kumpulkan data ("rata-rata 14 menit belajar/minggu, akurasi naik dari 58% ke 81%"), lalu jual dengan bukti tersebut.

### 5.2 Kanal penjualan
1. **Langsung ke TK/PAUD swasta** di klaster kota (Mojokerto, Surabaya, Sidoarjo, Malang) — kunjungan + demo 15 menit di tablet.
2. **KKG/IGTKI** (kelompok kerja guru TK) & asosiasi PAUD — sesi berbagi praktik baik.
3. **Dinas Pendidikan kabupaten/kota** — program digitalisasi PAUD, pengadaan e-katalog.
4. **Marketplace pengadaan sekolah** (mis. e-katalog LKPP, SIPLah) untuk sekolah negeri.
5. **Afiliasi guru** (komisi 20% untuk guru yang merekomendasikan ke sekolah lain).
6. **Reseller** distributor alat peraga edukatif (APE) — mereka sudah punya hubungan ke sekolah.

### 5.3 Argumen jual (bahasa guru & kepala sekolah)
- "Anak yang belum bisa membaca tetap bisa belajar, karena semua instruksi dibacakan."
- "Guru bisa merekam instruksinya sendiri dengan suara beliau — anak lebih nurut dan materi bisa pakai bahasa daerah."
- "Rapor dan lembar kerja langsung tercetak dari aplikasi, tidak perlu beli buku lagi."
- "Jalan tanpa internet, tidak ada iklan, tidak minta data anak. Aman untuk orang tua."
- "Bisa dipakai 1 tablet untuk 4 anak bergiliran (banyak profil)."

### 5.4 Pembuktian nilai (yang harus diukur saat uji coba)
- Kenaikan akurasi per keterampilan (pre/post 6 minggu).
- Rata-rata menit belajar per anak per minggu.
- Jumlah level tuntas per kelas.
- Kepuasan guru (survei 5 pertanyaan) & tingkat perpanjangan lisensi (target > 85%).

---

## 6. Peta Jalan Pengembangan

| Fase | Waktu | Fokus | Target |
|---|---|---|---|
| **Fase 0** (selesai) | — | Prototipe 3D + kurikulum + dasbor offline + Android + **situs produk live** + analitik anonim | Demo + situs yang bisa dipamerkan lewat URL |
| **Fase 1** | Bulan 1–2 | Server + akun guru + lisensi + laporan PDF + onboarding | Siap jual ke 5 sekolah perintis |
| **Fase 2** | Bulan 3–4 | AI adaptif, rapor otomatis, mode kiosk, QR kartu anak | Uji coba 20 sekolah |
| **Fase 3** | Bulan 5–6 | Modul membaca/fonik, bahasa daerah, papan kelas | 50 sekolah berbayar |
| **Fase 4** | Bulan 7–12 | iOS, konten STEAM, mitra dinas, e-katalog | 150+ sekolah / 1 kabupaten |

---

## 7. Risiko & cara menanganinya

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Tablet sekolah berspesifikasi rendah | 3D patah-patah | Sudah ada mode "Kurangi gerakan"; tambah opsi "kualitas rendah" (tanpa bayangan) & uji di RAM 2 GB |
| Pesaing gratis besar (Marbel, Khan Kids) | Sulit menjual ke orang tua | Fokus **B2B sekolah**: dasbor, lisensi, rapor, pelatihan — bukan sekadar kuis |
| Guru tidak sempat belajar aplikasi baru | Rendah pemakaian | Pelatihan 45 menit + panduan 1 halaman + dark pattern bebas |
| Kekhawatiran waktu layar | Penolakan orang tua | Fitur kontrol waktu + rekomendasi WHO + laporan "belajar 15 menit hari ini" |
| Regulasi data anak | Aplikasi ditolak toko/dinas | Tanpa akun anak, tanpa iklan, tanpa pelacakan; data di perangkat; kebijakan privasi jelas |
| Kualitas pedagogis dipertanyakan | Kredibilitas | Validasi oleh 2 dosen PAUD/praktisi TK + rujukan capaian pembelajaran Kurikulum Merdeka |

---

## 8. Anggaran kasar untuk 6 bulan pertama (opsional)

| Pos | Perkiraan |
|---|---|
| Pengembangan server & dasbor guru | Rp 45–70 juta |
| Desain konten & validasi pedagogis | Rp 15–25 juta |
| Suara profesional (studio) untuk narasi utama | Rp 8–12 juta |
| Hosting, domain, sertifikat, Play Store | Rp 3–5 juta/tahun |
| Pemasaran & kunjungan sekolah (20 sekolah) | Rp 15–20 juta |
| Hukum (perjanjian lisensi, privasi) | Rp 5–8 juta |

---

## 9. Langkah berikutnya (7 hari)

1. Uji prototipe ini di **1 kelas TK** (10 anak) — catat: apakah anak paham tanpa dibimbing? di mana mereka bingung?
2. Rekam suara 1 guru untuk 5 instruksi utama → lihat reaksi anak.
3. Cetak rapor & lembar kerja → tanya guru apakah formatnya berguna.
4. Tentukan nama final + beli domain.
5. Susun 1 halaman penawaran (PDF) untuk kepala sekolah.
