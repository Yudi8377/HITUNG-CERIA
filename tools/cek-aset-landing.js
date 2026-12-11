/* Cek semua gambar yang dipakai landing.html benar-benar ada di disk.
   Pakai: node tools/cek-aset-landing.js   (keluar dengan kode 1 kalau ada yang hilang) */
const fs = require("fs");
const path = require("path");
const akar = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(akar, "landing.html"), "utf8");
const src = [...html.matchAll(/<img[^>]+src="([^"]+)"/g)].map(m => m[1]);
const hilang = [];
src.forEach(s => {
  if (/^(https?:|data:)/.test(s)) return;
  const f = path.join(akar, s);
  const kb = fs.existsSync(f) ? Math.round(fs.statSync(f).size / 1024) : 0;
  if (!kb) hilang.push(s); else console.log(`ok   ${s.padEnd(24)} ${kb} KB`);
});
console.log(`\nGambar di landing.html: ${src.length} · hilang: ${hilang.length}`);
if (hilang.length) { hilang.forEach(h => console.log("  HILANG: " + h)); process.exit(1); }
