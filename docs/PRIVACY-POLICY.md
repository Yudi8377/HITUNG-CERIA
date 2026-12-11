# Kebijakan Privasi — Hitung Ceria

**Berlaku sejak:** 9 Desember 2026 · **Versi:** 1.0

Hitung Ceria adalah aplikasi belajar untuk anak usia TK/PAUD yang digunakan di sekolah dan rumah. Kami merancang aplikasi ini dengan prinsip **privasi anak terlebih dahulu**.

## 1. Ringkasan singkat
- Kami **tidak membuat akun anak**, **tidak meminta email/nomor telepon anak**, dan **tidak menampilkan iklan**.
- Kami **tidak mengumpulkan** lokasi, kontak, foto, atau data biometrik.
- Semua data kemajuan belajar **tersimpan di perangkat** (penyimpanan lokal aplikasi).
- Aplikasi **dapat digunakan sepenuhnya tanpa internet**.
- Mikrofon hanya dipakai bila guru/orang tua menekan tombol **Rekam suara guru**, dan rekaman disimpan **di perangkat saja**.

## 2. Data yang disimpan di perangkat
| Data | Tujuan | Lokasi |
|---|---|---|
| Nama panggilan anak (diisi guru/orang tua) | Membedakan profil dalam satu perangkat | Perangkat |
| Avatar pilihan | Personalisasi | Perangkat |
| Kemajuan belajar (level, bintang, benar/salah, durasi) | Dasbor guru & rapor | Perangkat |
| Rekaman suara guru (opsional) | Narasi instruksi | Perangkat (IndexedDB) |
| Pengaturan (bahasa, suara, gerakan) | Kenyamanan pemakaian | Perangkat |

Data tersebut **tidak dikirim ke server kami** pada versi ini.

## 3. Izin aplikasi
| Izin | Kapan diminta | Alasan |
|---|---|---|
| Mikrofon (`RECORD_AUDIO`) | Hanya saat tombol rekam ditekan | Fitur opsional merekam suara guru |

Aplikasi **tidak meminta** izin internet, lokasi, kamera, kontak, SMS, atau penyimpanan eksternal.

## 4. Anak-anak (COPPA / Play Families / UU PDP)
- Tidak ada iklan, tidak ada pelacakan perilaku, tidak ada pembuatan profil iklan.
- Tidak ada pengumpulan data pribadi anak yang dapat diidentifikasi secara online.
- Panel pengaturan & data dilindungi **gerbang matematika** agar anak tidak dapat mengubah data.
- Versi sekolah yang akan datang dapat mengirim data kemajuan ke server sekolah **hanya dengan persetujuan sekolah** dan tanpa identitas pribadi anak (cukup kode/nama panggilan kelas).

## 5. Berbagi data dengan pihak ketiga
Kami **tidak menjual** dan **tidak membagikan** data ke pihak ketiga. Aplikasi tidak memuat SDK iklan atau analitik pihak ketiga.

## 6. Penyimpanan & penghapusan
- Data tetap ada selama aplikasi terpasang.
- Guru/orang tua dapat menghapus seluruh data melalui **Pengaturan → Area Guru → Reset data**, atau dengan menghapus aplikasi.
- Pada edisi sekolah, data di server sekolah dihapus paling lambat 30 hari setelah lisensi berakhir, atas permintaan sekolah.

## 7. Keamanan
- Tidak ada transmisi data pada versi offline.
- `android:allowBackup="false"` sehingga data anak tidak ikut pencadangan cloud otomatis.
- Pada edisi server: enkripsi TLS 1.2+, kata sandi guru disimpan sebagai hash (bcrypt), akses dibatasi per sekolah.

## 8. Perubahan kebijakan
Perubahan akan diumumkan di halaman ini beserta tanggal berlaku baru. Perubahan yang memengaruhi data anak akan meminta persetujuan ulang sekolah.

## 9. Kontak
Pertanyaan privasi: **privasi@hitungceria.id** (ganti dengan email resmi Anda sebelum publikasi).
