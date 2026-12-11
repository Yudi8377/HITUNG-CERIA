#!/usr/bin/env node
/* ============================================================
   deploy.js — menyiapkan folder "deploy" siap unggah
   Mengisi js/config-cloud.js dari variabel lingkungan:
     SUPABASE_URL, SUPABASE_ANON_KEY
   (aman: anon key memang dipublikasikan di aplikasi client)
   ============================================================ */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const appDir = path.join(root, "app");
const outDir = path.join(root, "deploy");

const url = (process.env.SUPABASE_URL || "").trim();
const key = (process.env.SUPABASE_ANON_KEY || "").trim();

function copyDir(from, to){
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })){
    if (e.name === "node_modules" || e.name === ".git") continue;
    const s = path.join(from, e.name), d = path.join(to, e.name);
    if (e.isDirectory()) copyDir(s, d); else fs.copyFileSync(s, d);
  }
}

// 1) isi config cloud
const cfgPath = path.join(appDir, "js", "config-cloud.js");
if (fs.existsSync(cfgPath)){
  const src = fs.readFileSync(cfgPath, "utf8");
  const replaced = src
    .replace(/url:\s*"[^"]*"/, `url: "${url}"`)
    .replace(/key:\s*"[^"]*"/, `key: "${key}"`);
  fs.writeFileSync(cfgPath, replaced);
  console.log(url && key
    ? `config-cloud.js -> Supabase terpasang (${url})`
    : "config-cloud.js -> kosong (mode offline)");
}

// 2) salin app -> www (untuk Capacitor) dan deploy/app (untuk web)
for (const target of [path.join(root, "www"), path.join(outDir, "app")]){
  fs.rmSync(target, { recursive: true, force: true });
  copyDir(appDir, target);
}

// 3) pastikan file situs ikut (index.html, privacy, terms, assets, manifest)
const need = ["index.html", "privacy.html", "terms.html", "site.webmanifest", "assets", "PANDUAN-DEPLOY.md"];
const missing = need.filter(n => !fs.existsSync(path.join(outDir, n)));
console.log("deploy/ siap" + (missing.length ? " (catatan: belum ada " + missing.join(", ") + ")" : ""));

// 4) laporan ukuran
let bytes = 0, files = 0;
(function walk(d){
  for (const e of fs.readdirSync(d, { withFileTypes: true })){
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p); else { bytes += fs.statSync(p).size; files++; }
  }
})(outDir);
console.log(`${files} file, ${(bytes/1024).toFixed(0)} KB`);
