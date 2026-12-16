# Form detail back-office: delapan area

Semua halaman pengembang (Ringkasan, ERP, CRM, Accounting, HRD/Payroll, Modul/Submodul, Sekolah dan Sales) kini memiliki bagian form detail terstruktur di bawah tabel demo lama. Dapat juga dibuka terpisah melalui `enterprise-preview.html` atau berkas offline `Form-Enterprise.html`.

## Struktur

- Tab Identitas: kode dokumen, judul, entitas, PIC, departemen, tanggal, prioritas dan pusat biaya.
- Tab Rincian area: kolom khusus domain.
- Tab Keuangan & dokumen: mata uang IDR, nilai usulan, referensi sumber, alasan bisnis, risiko, URL HTTPS dan catatan verifikasi dokumen. Tidak mengunggah dokumen atau membuka URL secara otomatis.
- Daftar rekaman dapat dicari dan difilter status; dapat dipilih kembali dan diedit ketika masih draf/dikembalikan.
- Simpan draf belum lengkap; ajukan setelah validasi lengkap. Penelaah demo berbeda dapat menyetujui atau mengembalikan dengan catatan minimal 20 karakter. Rekaman disetujui terkunci dari pengeditan. Arsip mempertahankan riwayat.
- Ekspor detail JSON meliputi status, catatan telaah dan jejak perubahan lokal. Ekspor bukan dokumen resmi.

## Rincian khusus

| Area | Kolom khusus |
|---|---|
| Ringkasan | Periode, sasaran, indikator, baseline, target, realisasi, dependensi dan jadwal tinjauan |
| ERP | Jenis pekerjaan, sekolah/vendor, tanggal, kuantitas, satuan, hasil kerja, penerimaan dan SLA |
| CRM | Segmen, sumber, wilayah, jabatan kontak, tahap, probabilitas, kebutuhan dan tindak lanjut |
| Accounting | Jenis dokumen, pihak lawan, tanggal/jatuh tempo, akun debit/kredit, nilai seimbang, catatan pajak dan rekonsiliasi |
| HRD/Payroll | Kode pegawai fiktif, jabatan, hubungan kerja, kontrak, periode, komponen upah, hari kerja dan catatan manfaat |
| Modul/Submodul | ID/induk, semver, usia, kurikulum, tujuan, tema/scene, bahasa, dependensi, keselamatan, lisensi dan penerimaan |
| Sekolah | Identitas lembaga contoh, verifikasi, penyelenggara, wilayah, kapasitas, masa layanan, paket, kurikulum, penyesuaian dan privasi |
| Sales | Kode/tim, wilayah, manajer, masa berlaku, target, komisi, basis kas/pendapatan, pengecualian dan clawback |

## Validasi dan batas

Tanggal nyata dan rentang tanggal, angka terbatas, rupiah bulat, kode unik per area, versi semver, debit/kredit seimbang, akun berbeda, potongan tidak melebihi bruto. Revision check dan pendeteksian perubahan storage menghindari penyimpanan dari snapshot lama antartab. Riwayat lokal bukan audit append-only server.

Seluruh data masih lokal (`hc-enterprise-forms-demo-v1`). Peran simulasi bukan autentikasi. Gunakan data fiktif saja. Tidak ada keamanan tenant, RBAC server, attachment storage, backup server, invoice resmi, posting jurnal, pembayaran, kalkulasi pajak/BPJS/THR, provisioning tenant atau penerbitan modul dari form ini. Form ini memperluas detail dan alur demo, **bukan pernyataan ERP enterprise telah siap produksi**. Backend aman perlu diterapkan dan diuji sebelum data nyata digunakan.

Reset demo pengembang juga menghapus data form detail lokal. Ekspor JSON dapat dipakai sebagai salinan peninjauan, tetapi belum ada impor JSON form enterprise.

## Uji

`node test/enterprise-test.js` menguji delapan skema, draf/pengajuan/telaah/kembali/arsip, reviewer berbeda, revisi, kode unik, validasi domain dan penguncian persetujuan.

`node test/enterprise-browser-test.js` menguji delapan area × tiga tab, 24 tampilan responsif, simpan/buka ulang, error kolom, escaping, unduhan nyata dan tampilan penelaah. Tidak menyatakan pengujian otorisasi produksi.
