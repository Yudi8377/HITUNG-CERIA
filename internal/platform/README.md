# Dashboard platform — demonstrasi internal

Jalankan dari root: `python3 scripts/serve-platform-demo.py --port 4190`.

- Pengembang: `http://localhost:4190/?role=developer`
- Sekolah: `http://localhost:4190/?role=school`

Gunakan browser/origin yang sama. Ajukan modul sebagai sekolah, buka pengembang untuk penawaran, kembali sebagai sekolah untuk menyetujui, lalu aktifkan sebagai pengembang. Buka dua tab untuk mencoba sinkronisasi data contoh.

**Tidak ada login, API, pembayaran atau aktivasi aplikasi sebenarnya.** Tidak boleh dipakai untuk data pribadi, akun sekolah nyata atau keputusan keuangan. localStorage bukan otorisasi. CSP melarang seluruh koneksi jaringan. Preview hanya melayani folder demo, bukan repository. Jangan ikutkan folder internal ini dalam GitHub Pages/aplikasi anak; host dashboard produksi terpisah setelah Auth/RLS/API tersedia.

Konsep dan batas implementasi lengkap: `docs/KONSEP-PLATFORM-MODULAR.md`.

Tes: `node test/platform-domain-test.js` dan `PLATFORM_URL=http://127.0.0.1:4190 node test/platform-browser-test.js` (memerlukan Chromium Playwright atau CHROMIUM_EXECUTABLE).

## Area back office tambahan

Gunakan sidebar developer: ERP, CRM, Accounting, HRD & Payroll, Modul & Submodul, Sekolah, Sales. URL memakai `?role=developer&view=catalog` (atau `erp`, `crm`, `accounting`, `hr`, `schools`, `sales`). Semua ini hanya demo lokal, bukan aplikasi bisnis produksi.

Lab numerasi dan lembar bermain: `numerasi.html`. Semua sembilan tahap 10–100 dapat dicoba dan dicetak. Belum masuk aplikasi anak. Rancangan lain tetap ditandai belum siap rilis.

Rincian: `docs/ERP-DAN-BANK-MODUL.md`. Tes back office: `npm run test:backoffice` (server demo harus berjalan).

## Kelanjutan: tujuh eksplorasi dan portal Auth

- `explorers.html`: tujuh prototipe interaktif, dengan pilihan modul pada satu halaman. Terdapat pula tautan masing-masing dari katalog. Data hanya lokal, selain pilihan emosi yang tidak disimpan sama sekali.
- `connected.html`: portal Auth/RPC yang terpisah dari demo. Sumber sengaja terkunci tanpa `platform-config.js` yang valid. Build internal terpisah: `npm run build:platform` dengan environment yang dijelaskan pada dokumen kelanjutan.
- `supabase/modular-platform.sql`: migrasi belum diterapkan pada Supabase aktif; diuji dengan PostgreSQL terisolasi. Tidak membuat user/tarif/membership secara otomatis.

Lihat `docs/PLATFORM-DAN-TUJUH-EKSPLORASI.md` untuk status nyata, panduan keselamatan, batas produksi dan hasil tes.
