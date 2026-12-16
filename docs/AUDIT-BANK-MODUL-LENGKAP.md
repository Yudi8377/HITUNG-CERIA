# Audit dan penyelesaian fungsi bank modul

## Hasil inventaris

Sebelumnya ada dua daftar yang tidak selaras: bank pendidikan berisi 13 kegiatan, enam di antaranya masih rencana; katalog pengembang berisi 30 entri, lima masih rencana. Setelah implementasi, katalog gabungan berisi **35 entri**:

- 7 entri aplikasi lama, termasuk koleksi 17 cerita sebagai subentri, tidak dihitung sebagai produk baru.
- 7 eksplorasi awal dengan fungsi dan panduan yang dipertahankan.
- 10 entri numerasi: induk Tangga Angka dan sembilan rentang 10–20 sampai 90–100. Ini paket/submodul, bukan sepuluh mesin kegiatan terpisah.
- 11 kegiatan tambahan baru di `enrichment.html`.

Tidak ada lagi entri katalog tanpa tujuan tautan atau berstatus daftar ide `planned`. Perubahan menjadi `prototype` didukung implementasi dan pengujian, **bukan** pengesahan siap jual. Tidak mengubah status katalog di Supabase atau aplikasi anak.

## Sebelas kegiatan baru

| Kegiatan | Fungsi yang dapat dijalankan |
|---|---|
| Bengkel Ukur Sekitar | Input dua panjang 1–30, satuan sama, visual kelompok, perbandingan dan simpan |
| Detektif Pola & Langkah | Aturan AB/AAB/ABC, umpan balik lanjutan, pola buatan maksimal 12 kartu |
| Bengkel Jembatan Mainan | Pasang/lepas lima bagian, uji celah/sambungan dan rancang ulang; bukan simulasi fisika/daya dukung |
| Jalur Gerak Aman | Pilih maksimal delapan kartu, hapus, panduan langkah, lewati dan berhenti tanpa timer/skor |
| Urutan Kebiasaan Bersih | Pindahkan lima kartu dengan naik/turun, bandingkan urutan contoh; bukan panduan medis lengkap |
| Cerita Lingkungan Kita | Tokoh/tempat/kebiasaan rekaan, awal/tengah/akhir, simpan dan cetak |
| Petualangan Pilihan Baik | Dua jalur percakapan dan tiga akhir, mencoba ulang, riwayat pilihan tokoh fiksi |
| Cerita dari Kampungku | Editor cerita rekaan yang dikurasi pendamping; bukan koleksi budaya terverifikasi |
| Kartu Misi Rumah–Sekolah | Tiga kartu konkret, pilih kartu untuk cetak, pilihan opsional tanpa bukti pribadi |
| Panggung Cerita Kertas | Editor tiga adegan, kartu tokoh dan latar cetak, boleh tanpa gunting |
| Lembar Bermain | Jalur tetangga sampai tujuan, cocokkan tiga bentuk, pola untuk dilengkapi di kertas |

Setiap kegiatan memiliki tujuan, persiapan, keselamatan, langkah pendamping, pertanyaan refleksi, pilihan adaptasi dan cetak. Penyimpanan terpisah `hc-enrichment-demo-1` divalidasi/batasi saat dibaca. Ekspor JSON tersedia; belum ada impor hasil kegiatan tambahan. Tidak ada jaringan, kamera, mikrofon atau identitas anak. Cerita fiksi tetap perlu diperiksa pendamping sebelum dibagikan.

Bank pendidikan 13 kegiatan sekarang menautkan enam kegiatan baru ke halaman yang tepat, bukan ke halaman tujuh eksplorasi yang tidak mengenali ID-nya. Enam modul tersebut dapat dipetakan ke versi kurikulum demo dan dicatat bukti observasinya oleh guru. Bukti tetap harus pengamatan nyata, bukan hasil model. Pilihan emosi tetap dikecualikan dari laporan.

## Jalur akses

- Sumber: `bank.html` untuk seluruh 35 entri, `enrichment.html` untuk sebelas tambahan.
- Publik hasil build: `/eksplorasi/bank.html`, `/eksplorasi/kegiatan.html`, `/eksplorasi/numerasi.html`.
- Offline: `Bank-Lengkap.html`, `Kegiatan-Tambahan.html`, `Tangga-Angka.html`, atau ekstrak ZIP dan buka `bank.html`. Tujuh entri aplikasi lama menautkan aplikasi web yang sudah ada sehingga tetap membutuhkan internet; paket tidak menggandakan aset besar aplikasi anak.

## Pengujian aktual

- `npm test`: seluruh suite termasuk aturan kegiatan, 35 tujuan tautan dan isolasi build.
- Browser sebelas kegiatan: semua alur, simpan/buka ulang, cerita bercabang, cetak kartu terpilih, escaping cerita, jalur/pasangan, ekspor JSON, 33 ukuran/modul, cetak dan tanpa permintaan keluar.
- Browser build publik: semua 28 tujuan prototipe dimuat, tujuh tujuan aplikasi lama diperiksa berkas sumbernya, sembilan parameter rentang angka serta enam tautan baru di bank pendidikan benar.
- Regresi browser: tujuh eksplorasi, kurikulum/laporan dan back-office termasuk sembilan rentang numerasi lulus.

## Yang belum boleh disebut selesai produksi

Penyelesaian ini adalah **kelengkapan fungsi prototipe bank yang terinventarisasi**. Belum ada simulasi 3D penuh, review ahli/pilot, penyesuaian scene per tenant, 11 bahasa untuk materi baru, verifikasi pemetaan kurikulum resmi, penerbitan paket klien berotorisasi, penyimpanan/sinkronisasi server, pelaporan orang tua produksi atau AI aktif. Jangan menyatakan bank telah tersertifikasi atau siap layanan sekolah hanya karena semua tautan telah memiliki kegiatan.
