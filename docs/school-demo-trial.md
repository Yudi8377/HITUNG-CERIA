# Demo penawaran dan trial sekolah

## Tahap implementasi ini

- Pintu masuk publik `/akses/demo-sekolah.html`, ditautkan dari akses sekolah. Pengalaman anak membuka `/app/index.html` atau inti ringan tanpa mengubah tautan/paket lama.
- Contoh guru/sekolah dan kontrol pengembang **hanya simulasi dalam memori**; tidak ada data murid, Auth, submit jaringan, persistensi formulir, tarif atau aktivasi nyata.
- Usulan 14 hari sejak aktivasi operator, pilihan 7/30/khusus 1–90 hari; keputusan komersial tetap ditetapkan operator, bukan tombol demo.
- `supabase/school-trials.sql` merupakan fondasi tambahan **belum diterapkan live**. Memerlukan tabel schools/auth.users, menambah tabel trial terpisah, tanpa seed akun/operator. Uji PostgreSQL terisolasi membuktikan akses per sekolah/peran, expiry waktu server, audit, revisi optimistis, penolakan akses anonim dan self-promotion.

## Belum boleh diklaim aktif

SQL ini tidak membatasi endpoint dashboard guru lama, tabel murid lama, file publik, maupun APK offline. Fungsi `hc_trial_require` wajib dipanggil oleh setiap RPC/policy trial yang dilindungi. Trial `converted` tidak memberi entitlement berbayar; perlu aktivasi layanan terpisah. Batas guru/kelas/perangkat masih metadata, belum kuota yang ditegakkan. `hc_trial_status` melabeli hal tersebut secara eksplisit.

Status scheduled dihitung saat akses; tidak memerlukan cron untuk kedaluwarsa. Stop/konversi tercatat, perpanjangan melalui configure beralasan + revision saat ini. Trial converted tidak dapat diubah lagi. Tabel audit tidak dapat ditulis/dibaca langsung oleh browser. Operator dapat mengonfigurasi trial, bukan otomatis membaca data murid.

## Gerbang sebelum produksi

1. Tentukan akun pengembang berwenang dan sekolah uji dengan persetujuan eksplisit; tidak memberi role otomatis dari alamat email/domain atau browser. Provisioning hanya trusted operator.
2. Review migrasi terhadap schema live dan cadangkan database; uji staging terpisah. Pembacaan metadata live pada sesi ini menemukan fondasi trial/membership platform belum ada; **tidak ada write Supabase**.
3. Hubungkan RPC/policy kelas, guru, observasi dan dashboard sekolah dengan keanggotaan dan status trial; audit endpoint lama untuk mencegah bypass. Uji akun antar sekolah/expired dengan REST nyata, bukan hanya UI.
4. Terapkan kuota secara atomik saat undangan kelas/guru/perangkat dibuat. Jangan sekadar memeriksa angka di JavaScript. Device limit memerlukan rancangan identitas perangkat yang menjaga privasi.
5. Bangun dashboard pengembang terautentikasi pada host internal terpisah, dashboard sekolah operasional dan integrasi guru; gunakan public/publishable key saja, tanpa service role di frontend.
6. Tetapkan retensi, akses read-only/ekspor setelah expiry, serta consent sebelum data anak nyata. Jangan hapus progres saat trial berakhir. Konten publik/offline tetap tersedia; jangan menjanjikan revokasi paket offline.
7. Setelah semua gate lulus baru aktifkan trial nyata. Jangan mengubah seluruh sekolah existing menjadi trial tanpa persetujuan.
