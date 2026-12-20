/* Menyalin aplikasi web ke folder www (dipakai Capacitor untuk Android) */
const fs = require("fs");
const path = require("path");

require("./build-natural-narration").build(path.resolve(__dirname, ".."));
const src = path.join(__dirname, "..", "app");
const out = path.join(__dirname, "..", "www");
const SKIP = new Set(["node_modules", ".git"]);

function copyDir(from, to, relative = "") {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    // Prototipe superadmin localStorage tidak boleh ikut dalam app publik/Android.
    if (!relative && (entry.name === "admin" || entry.name === "admin-dashboard.html")) continue;
    const s = path.join(from, entry.name);
    const d = path.join(to, entry.name);
    const child = relative ? path.join(relative, entry.name) : entry.name;
    if (entry.isDirectory()) copyDir(s, d, child);
    else fs.copyFileSync(s, d);
  }
}

fs.rmSync(out, { recursive: true, force: true });
copyDir(src, out);
let bytes = 0, files = 0;
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else { bytes += fs.statSync(p).size; files++; }
  }
})(out);
console.log(`www siap: ${files} file, ${(bytes / 1024).toFixed(0)} KB (tanpa aset video/audio eksternal)`);
