# Hitung Ceria — susunan rilis terpadu

## Status yang sebenarnya

Bundle ini adalah **preview integrasi**, bukan rilis komersial. `READINESS.json` merupakan sumber status mesin, `commercialReady:false`; memindahkan semua berkas ke satu folder tidak menjadikan sistem aman/komersial. Jangan menjual sebagai layanan trial/entitlement menyeluruh sebelum gate di bawah lulus. Tidak ada penagihan otomatis dan tidak ada migrasi/QA perangkat yang diklaim selesai.

## Pemisahan pengguna

1. Pengembang: `/ruang/pengembang/`, login akun operator yang sudah ditetapkan di server. Melihat sekolah dan antrean pengajuan; memulai tinjauan, menolak atau menyetujui tahap persiapan. Bukan akses ke data murid.
2. Admin sekolah: `/ruang/sekolah/`, hanya akun dengan membership `school_admin` untuk sekolah terkait. Mengajukan materi, memantau status. Operator bukan otomatis admin sekolah dan tidak dapat mengajukan atas nama sekolah.
3. Guru: `/ruang/guru/` untuk status scope guru; dashboard guru lama `/guru/` tetap terpisah. Integrasi observasi/kuota/trial dan role lama belum disatukan; jangan menganggap dashboard lama telah dibatasi trial.
4. Orang tua: web/APK terpisah. Tanpa backend laporan serta relasi keluarga terverifikasi, tetap terkunci. Jangan pakai data contoh sebagai data anak nyata.
5. Anak: `/lite/` dan APK preview v105 **HC Anak Belajar** (`id.hitungceria.lite.child105`). Tidak memiliki tombol, tantangan pendamping, impor, hapus paket atau fungsi manager dalam JavaScript yang dikirim. Materi terpasang lama dan progres web dipertahankan, bukan dihapus. Build situs anak tidak lagi menyalin direktori `/lite/packs/`; artefak paket pada rilis historis/bundle masih publik dan bukan sistem DRM.

Ruang demo penawaran tetap data fiktif, bukan login/admin. Tidak ada toggle peran browser yang memberikan kewenangan. Tiga workspace memverifikasi peran melalui `hc_workspace_home`; server membatasi akses sekolah. Sesi berada dalam memori, berakhir ketika tab disembunyikan/ditutup atau maksimal 10 menit. Untuk produksi tempatkan panel pengembang pada origin internal terpisah; pemisahan path GitHub Pages **bukan isolasi origin**.

## Siklus paket

`submitted → reviewing → approved` atau `rejected`, dengan alasan dan revisi server. Status approved hanya persetujuan persiapan, BUKAN publikasi/instalasi/entitlement. Langkah published sengaja ditolak sampai ada rilis artefak teruji dan penautan perangkat sekolah. Paket baru tetap disiapkan, diuji dan dipublikasikan oleh pengembang. Konten historis yang sudah publik/terunduh tidak dapat ditarik otomatis.

Pengelola .hcpack lama hanya dipakai build pengujian teknis (`technicalManager:true` pada builder dari Node); tidak ada query parameter/localStorage untuk membukanya dalam aplikasi anak publik. Tidak menyalin alat uji itu ke bundle atau APK anak. `pack-store.js` masih dapat membaca data terpasang dan digunakan uji integritas; ini bukan perlindungan DRM atau bukti pembatasan download publik.

## Backend dan deployment

- `school-trials.sql`: fondasi sudah dipasang pada project aktif di tahap sebelumnya, akun operator ditetapkan dan sekolah uji dipersiapkan nonaktif; tidak mengulang seed di bundle.
- `workspace-requests.sql`: migrasi tambahan; tidak menyentuh tabel guru/siswa lama. Review dan terapkan satu kali hanya setelah fondasi tersedia. RLS tanpa direct grants; semua operasi melalui RPC yang memeriksa operator/membership. Uji SQL isolasi ada di `test/workspace-db-test.js`.
- `schema.sql` dan `family-reports.sql` disertakan sebagai referensi integrasi, bukan instruksi menjalankan semua SQL. Periksa inventory migrasi, backup, staging dan RLS lama sebelum perubahan produksi.
- Konfigurasi frontend hanya `SUPABASE_URL` dan anon/publishable key. Jangan taruh service role, private signing key, keystore, token sesi atau data murid di bundle/frontend/Git. Build tanpa konfigurasi terkunci.
- Build web dari repo: `npm ci`, `npm test`, `node scripts/build-audience-site.js`. Variabel konfigurasi publik dipakai saat build; kode tidak meminta password via chat. Origin Supabase dan HTTPS diperiksa.
- Build bundle sumber: `node scripts/build-release-bundle.js`. Build CI menambahkan tiga APK preview yang benar-benar diunduh dari rilis GitHub, lalu SHA-256 tiap berkas dan ZIP. File bundle berada di folder `.cache/HC-Terstruktur/` dengan ZIP sejajar; hasil besar tidak masuk Git.
- Verifikasi setelah ekstraksi: `sha256sum -c MANIFEST.sha256` dari folder utama. Jangan mengubah berkas sebelum pemeriksaan. `MANIFEST.json` menyimpan ukuran/hash; file manifest itu sendiri tidak masuk daftar yang dihitungnya.

## Gate komersial yang belum lulus

- Akun admin sekolah/guru nyata belum ditetapkan oleh pemilik sekolah; jangan otomatis memberikan hak dari nama sekolah atau email pengembang.
- Pemeriksaan trial/entitlement harus terpasang pada semua endpoint/RLS lama, bukan cuma halaman login. Tanggal server, kuota atomik, pencabutan akses dan kasus lintas sekolah harus diuji dengan akun nyata.
- Persetujuan → artefak teruji → aktivasi sekolah → sinkronisasi perangkat belum terhubung. Tidak ada instalasi paket dari aplikasi anak sekarang.
- Backend laporan keluarga/consent/relasi wali, ekspor, retensi dan revokasi perlu integrasi serta acceptance test. Jangan mengunggah data anak nyata sebelum itu.
- APK preview debug-signed terpisah. Penandatanganan produksi stabil, backup kunci di luar repo, distribusi/update/migrasi progres perlu disiapkan. Jangan uninstall versi lama; progres APK berbeda tidak berpindah otomatis.
- QA fisik J7 Pro/tablet/iOS, review pedagogis, asal/lisensi aset historis, kebijakan privasi, dukungan/pemulihan dan persetujuan kontrak belum lengkap.

Tidak ada pekerjaan yang berjalan diam-diam setelah percakapan berakhir. Laporan akhir harus menyebut hasil deploy, bundle, pengujian yang selesai dan gate yang masih terbuka.

## Hasil publikasi terukur

CI [50067767935](https://github.com/Yudi8377/HITUNG-CERIA/actions/runs/50067767935) lulus: npm/SQL/bundle, Chromium/WebKit fungsi dan ilustrasi, workspace browser, build APK, audit learner-only dan ZIP dengan ketiga APK.

- [Bundle satu folder](https://github.com/Yudi8377/HITUNG-CERIA/releases/download/child-core-50067767935/HC-Terstruktur-preview.zip): **67.324.906 byte**, SHA-256 `cf898f913df8e5d0503266156ce29df214b6593698bb312826d18e26a3935e7f`.
- [APK anak v105](https://github.com/Yudi8377/HITUNG-CERIA/releases/download/child-core-50067767935/HC-Anak-Inti-v105-preview.apk): **7.171.013 byte**, SHA-256 `17f97987205a74fdf1025f0634a19eb145d4a3e2f6ef41fe7ec8af0cc403b359`. Tidak ada manager pada HTML/JS APK terverifikasi.
- Migrasi workspace dipasang live tanpa seed akun/membership baru. Uji impersonasi role SQL read-only pada akun operator yang ditetapkan memverifikasi scope sekolah tersedia; RLS aktif, direct read/write serta RPC anonim ditolak menurut privilege database. Bukan pengujian password/login perangkat fisik.
- Trial belum dimulai, instalasi dan commercialReady tetap false. User harus menetapkan akun sekolah/guru nyata sebelum provisioning; tidak mengambil alih identitas tersebut dari operator.
