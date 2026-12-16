"use strict";

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");

const root = path.join(__dirname, "..");
const canonical = fs.readFileSync(path.join(root, "app/js/admin-sync.js"), "utf8");
const nested = fs.readFileSync(path.join(root, "app/admin/js/admin-sync.js"), "utf8");
assert.equal(nested, canonical, "dua salinan admin-sync harus sama");

const values = new Map();
const sandbox = {
  console,
  TextEncoder,
  Uint8Array,
  localStorage: {
    getItem(key){ return values.has(key) ? values.get(key) : null; },
    setItem(key, value){ values.set(key, String(value)); },
    removeItem(key){ values.delete(key); }
  },
  window: {}
};
vm.runInNewContext(canonical, sandbox, { filename:"app/js/admin-sync.js" });
const AdminSync = sandbox.window.AdminSync;
const storedAuth = () => JSON.parse(values.get("hc-admin-auth-v1") || "null");
let checks = 0;
async function check(name, fn){ await fn(); checks++; }

(async()=>{
  const firstRun = await AdminSync.sudahDiatur();
  await check("pemasangan PIN pertama menutup dashboard", ()=>assert.equal(firstRun, false));
  await check("PIN pabrik disimpan sebagai SHA-256", ()=>{
    assert.equal(storedAuth().pinHash, crypto.createHash("sha256").update("2468").digest("hex"));
  });
  await check("PIN pabrik ditandai belum diganti", ()=>assert.equal(AdminSync.masihBawaan(), true));
  await check("PIN yang benar membuka sesi", async()=>assert.equal(await AdminSync.cekPin("2468"), true));
  await check("sesi aktif dikenali", ()=>assert.equal(AdminSync.sesiAktif(30), true));
  await check("ganti PIN perlu PIN lama", async()=>assert.equal((await AdminSync.gantiPin("0000", "97531")).ok, false));
  await check("ganti PIN hanya menerima 4-8 digit", async()=>assert.equal((await AdminSync.gantiPin("2468", "abc")).ok, false));
  await check("PIN baru tersimpan dan meniadakan tanda bawaan", async()=>{
    const result = await AdminSync.gantiPin("2468", "97531");
    assert.equal(result.ok, true);
    assert.equal(AdminSync.masihBawaan(), false);
    assert.equal(storedAuth().pinHash, crypto.createHash("sha256").update("97531").digest("hex"));
  });
  await check("PIN baru berlaku", async()=>assert.equal(await AdminSync.cekPin("97531"), true));

  values.set("hc-admin-auth-v1", JSON.stringify({ pinHash:"fallback:deadbeef", sesi:123 }));
  const migrated = await AdminSync.sudahDiatur();
  await check("hash lama yang lemah direset tanpa membuka sesi", ()=>assert.equal(migrated, false));
  await check("migrasi kembali ke hash SHA-256 bawaan", ()=>{
    assert.equal(storedAuth().pinHash, crypto.createHash("sha256").update("2468").digest("hex"));
  });
  await check("migrasi hash lama membuka hanya dengan PIN bawaan", async()=>assert.equal(await AdminSync.cekPin("2468"), true));

  console.log(`admin-auth-test: ${checks} pemeriksaan lulus`);
})().catch(error=>{
  console.error(error);
  process.exitCode = 1;
});
