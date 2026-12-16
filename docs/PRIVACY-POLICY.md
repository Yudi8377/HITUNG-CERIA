# Kebijakan Privasi — Hitung Ceria

**Berlaku sejak:** 14 Desember 2026 · **Versi:** 1.2

Hitung Ceria dirancang untuk belajar anak usia TK/PAUD. Aplikasi dapat berjalan offline; sinkronisasi sekolah dan telemetri merupakan fitur opsional yang memerlukan konfigurasi.

## Ringkasan

- Tidak ada akun/email anak dan tidak ada iklan.
- Tanpa sinkronisasi cloud, kemajuan belajar disimpan pada perangkat dan aplikasi dapat dipakai offline.
- Sinkronisasi kelas memerlukan konfigurasi URL/key publik Supabase dan pemasukan kode kelas. Nama panggilan, avatar, ID perangkat acak, dan hasil belajar dapat dikirim ke project sekolah. Hasil mencakup pulau, level, bintang, jumlah benar/salah, durasi, bahasa, dan delta penguasaan keterampilan.
- Hasil yang menunggu sinkronisasi disimpan di antrean lokal dan dapat dikirim saat perangkat kembali online selama cloud kelas aktif; antrean dapat dibuang melalui Pengaturan Cloud → Hapus antrean.
- Telemetri penggunaan non-esensial **mati secara default**. Setelah diaktifkan pada pengaturan, aplikasi dapat menyimpan/mengirim event penggunaan dan ID acak; event tidak menyertakan nama profil anak. Endpoint tambahan hanya dipakai bila dikonfigurasi.
- Fitur rekam suara guru bersifat opsional dan rekamannya disimpan lokal di IndexedDB.

## Data yang diproses

| Data | Tujuan | Lokasi/pengiriman |
|---|---|---|
| Nama panggilan dan avatar anak | Profil lokal dan identifikasi di kelas | Lokal; dikirim ke Supabase bila sinkronisasi kelas aktif. Nama panggilan dapat mengidentifikasi anak jika sekolah memilih nama yang mudah dikenali. |
| Hasil belajar: pulau, level, bintang, benar/salah, durasi, bahasa, delta keterampilan | Rapor dan dasbor guru | Lokal; dikirim ke project Supabase sekolah saat online, atau disimpan sementara di antrean lokal. |
| ID perangkat acak | Menghubungkan hasil dan event tanpa akun anak | Lokal dan, bila layanan terkait diaktifkan, dikirim bersama hasil/telemetri. |
| Email guru/admin dan access token sesi | Login ke Supabase Auth | Email dikirim ke project Supabase yang dikonfigurasi; access token disimpan di `localStorage` sampai logout, data lokal dibersihkan, atau kedaluwarsa terdeteksi. Aplikasi tidak menyimpan refresh token maupun kata sandi. |
| Event penggunaan opsional | Statistik penggunaan | Lokal; dapat dikirim ke Supabase atau endpoint yang disetel hanya saat pengaturan telemetri diaktifkan. |
| Rekaman suara guru | Narasi instruksi | Lokal di IndexedDB. |
| Pengaturan aplikasi | Kenyamanan penggunaan | Lokal pada perangkat. |

## Koneksi, izin, dan penyedia

- Mode offline tidak mengirim data. Mode cloud membuat permintaan HTTPS ke project Supabase yang dikonfigurasi pengelola.
- Android meminta izin `INTERNET` untuk cloud/layanan daring dan `RECORD_AUDIO` hanya untuk fitur rekam guru. Aplikasi tidak menggunakan lokasi, kamera, kontak, atau SMS.
- Website disajikan melalui penyedia hosting; penyedia hosting dapat memproses log teknis permintaan. Data cloud diproses oleh project Supabase sekolah. Telemetri tambahan dapat dikirim ke endpoint yang dimasukkan pengelola.
- Aplikasi tidak menyertakan SDK iklan dan tidak menjual data.

## Anak dan sekolah

Nama panggilan tetap dapat menjadi data yang mengidentifikasi anak. Sebelum memakai sinkronisasi cloud atau menyalakan telemetri, sekolah/orang tua perlu menentukan dasar dan persetujuan yang sesuai. Gerbang matematika serta PIN dashboard lokal hanya mencegah akses kasual pada perangkat—bukan enkripsi atau autentikasi server.

## Penyimpanan, penghapusan, dan keamanan

- Profil anak dapat dihapus satu per satu dari layar profil. Tombol Reset data di dasbor guru hanya menghapus kemajuan belajar lokal, bukan profil, pengaturan, antrean cloud, rekaman suara, atau sesi dashboard.
- Menghapus profil tidak menarik kembali hasil yang sudah tersinkron dan tidak menghapus hasil antrean. Gunakan Pengaturan Cloud → Hapus antrean untuk membuang hasil yang masih menunggu; bila pengiriman sudah berjalan, sebagian hasil mungkin sudah diterima server. Menghapus antrean lokal tidak menghapus data yang sudah ada di server.
- Data lokal lain tetap ada sampai data aplikasi/browser dibersihkan. Menghapus aplikasi atau data situs biasanya menghapus salinan lokal, tetapi tidak menghapus data yang telah terkirim ke server.
- Untuk data cloud, hubungi administrator sekolah/project Supabase untuk permintaan akses atau penghapusan. Retensi mengikuti pengaturan project dan perjanjian sekolah; dokumen ini tidak menjanjikan penghapusan otomatis dalam jangka waktu tertentu.
- Penyimpanan browser tidak dienkripsi oleh aplikasi. Jangan gunakan PIN lokal sebagai kontrol akses untuk data rahasia.
- Hak akses cloud bergantung pada RLS dan hak akses view yang benar-benar diterapkan pada project Supabase. Administrator harus menerapkan dan memverifikasi kebijakan terbaru sebelum memakai sinkronisasi dengan data siswa. Jangan pernah memasukkan `service_role` atau secret key ke aplikasi.
- Android disetel dengan `allowBackup="false"` untuk menonaktifkan pencadangan otomatis data aplikasi.

## Kontak

Pertanyaan privasi: **dwahyudi8377@gmail.com** · [WhatsApp 0851-3652-2392](https://wa.me/6285136522392)

Versi ini menjelaskan perilaku aplikasi saat ini dan bukan pengganti tinjauan hukum untuk penggunaan komersial atau institusional.
