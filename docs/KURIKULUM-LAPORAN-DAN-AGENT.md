# Fondasi kurikulum, laporan dan agent

## Tersedia untuk dicoba

`internal/platform/education.html`, ditautkan dari dashboard dan ruang eksplorasi. Hanya demo lokal terpisah dari aplikasi anak, dashboard guru aktif dan portal Supabase.

- Bank 13 modul: tujuh kegiatan prototipe yang sudah ada dan enam usulan berstatus belum tersedia. Tidak mengklaim 13 kegiatan interaktif selesai.
- Versi kurikulum: nama kerangka, versi, URL sumber HTTPS, tujuan, dan pemetaan modul. Sumber belum diverifikasi otomatis. Draf dibuat pengembang, ditelaah identitas penelaah berbeda, lalu diaktifkan pengembang. Tidak ada label kurikulum nasional/internasional yang ditanam sebagai telah disahkan.
- Observasi: kode anak fiktif, tanggal, konteks, bukti konkret, bantuan dan tindak lanjut. Modul perasaan tokoh fiksi tidak dapat dilaporkan. Hanya modul prototipe dengan pemetaan versi aktif yang diterima.
- Laporan: draf templat lokal, bukan generasi AI. Guru memeriksa dan dapat memperbaiki narasi, lalu menyetujui. Unduh TXT hanya setelah persetujuan. Snapshot versi kurikulum dan bukti sumber dipertahankan; perubahan acuan selanjutnya tidak menulis ulang laporan lama. Tidak ada pengiriman otomatis.
- Alur calon agent: enam tahap terurut dengan catatan telaah manusia. Semua berstatus lokal/manual, tanpa model atau jaringan. Usulan selesai tidak dapat menerbitkan kurikulum, mengubah bukti, atau menyetujui laporan.

## Cara mencoba

1. Buka Kurikulum & laporan kegiatan.
2. Pengembang: buat versi kurikulum demo dan pilih modul, misalnya Kebun.
3. Penelaah: konfirmasi telaah versi tersebut; pengembang: aktifkan.
4. Guru: isi pengamatan fiktif sesuai pemetaan modul, buat draf, koreksi dan setujui.
5. Unduh laporan. Versi acuan disertakan.
6. Pengembang dapat mendaftarkan usulan perubahan pada tab alur agent; penelaah mencatat bukti enam tahap secara berurutan. Ini tidak mengaktifkan AI.

## Batas keamanan dan produksi

Peran dan data dalam browser dapat dimanipulasi pemilik browser. Pemeriksaan domain adalah aturan demonstrasi, **bukan** otorisasi tenant. Jangan menyimpan data anak nyata pada demo. Belum ada backend laporan, keanggotaan orang tua, persetujuan/pengaturan retensi data, penghapusan server, enkripsi aplikasi, audit server, isolasi sekolah, atau pengiriman orang tua. Data lokal tidak otomatis dicadangkan; JSON cadangan tujuh eksplorasi tidak mencakup workspace pendidikan ini.

Penerapan produksi memerlukan skema/RLS dan RPC khusus, pemeriksaan guru-kelas-anak serta hubungan orang tua yang sah, pengujian lintas sekolah, kebijakan privasi/retensi dan review keamanan. Tidak ada migrasi produksi yang diterapkan pada tahap ini.

Aktivasi kurikulum produksi memerlukan sumber resmi yang diverifikasi, bukti review dan persetujuan berotorisasi. Pemetaan tidak sama dengan sertifikasi atau pengesahan. Setiap kerangka internasional ditentukan klien dan hak penggunaannya diperiksa. Mesin agent mendatang membutuhkan konektor sumber tepercaya, penyimpanan kutipan, model, kebijakan data, evaluasi, pembatasan biaya, dan antrean dengan persetujuan manusia. Dokumen dari luar adalah data tak tepercaya, bukan instruksi bagi agent.

Simulasi 3D dan konfigurasi scene per sekolah belum diimplementasikan di pekerjaan ini; fondasi kegiatan tetap prototipe teks/interaksi 2D.

## Pengujian

`node test/education-test.js` memeriksa versi, peran alur demo, reviewer independen, pembekuan acuan, persetujuan guru, pengecualian emosi dan tahap tanpa publikasi otomatis.

`node test/education-browser-test.js` (Chromium) menguji draf → telaah → aktivasi → bukti → draf laporan → persetujuan → unduhan nyata, persistensi, dan tiga lebar layar. Pengujian bukan validasi ahli atau E2E Supabase.
