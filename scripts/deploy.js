#!/usr/bin/env node
/* ============================================================
   deploy.js — siapkan salinan web siap unggah dan webDir Capacitor.
   SUPABASE_URL dan SUPABASE_ANON_KEY disuntikkan HANYA ke salinan output;
   berkas sumber app/js/config-cloud.js tidak pernah diubah.
   ============================================================ */
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
require("./build-natural-narration").build(root);
require("./build-recorded-guidance").build(root);
require("./build-exact-question-audio").build(root);
require("./build-indonesian-question-audio").build(root);
const appDir = path.join(root, "app");
const outputs = [
  path.join(root, "www"),
  path.join(root, "deploy", "app")
];

const url = (process.env.SUPABASE_URL || "").trim();
const key = (process.env.SUPABASE_ANON_KEY || "").trim();

function cloudConfig(){
  if (!url && !key) return { url:"", key:"" };
  if (!url || !key){
    console.warn("Peringatan: SUPABASE_URL dan SUPABASE_ANON_KEY harus diisi bersama; output dibuat offline.");
    return { url:"", key:"" };
  }

  let parsed;
  try{ parsed = new URL(url); }
  catch{ throw new Error("SUPABASE_URL bukan URL yang valid."); }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.search || parsed.hash){
    throw new Error("SUPABASE_URL harus URL HTTPS tanpa kredensial, query, atau fragment.");
  }
  if (/^sb_secret_/i.test(key) || jwtRole(key) === "service_role"){
    throw new Error("SUPABASE_ANON_KEY tampak seperti secret/service_role key; build dihentikan agar rahasia tidak masuk ke aplikasi.");
  }
  if (/[\r\n]/.test(key)) throw new Error("SUPABASE_ANON_KEY mengandung baris baru yang tidak valid.");
  return { url:parsed.toString().replace(/\/$/, ""), key };
}

function jwtRole(value){
  const parts = value.split(".");
  if (parts.length !== 3) return "";
  try{
    const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(Buffer.from(payload, "base64").toString("utf8")).role || "";
  }catch{ return ""; }
}

function copyDir(from, to, relative = ""){
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })){
    if (entry.name === "node_modules" || entry.name === ".git") continue;
    // Prototipe superadmin berbasis localStorage bukan layanan internal aman.
    // Jangan menyertakan panel itu dalam bundle publik/Android.
    if (!relative && (entry.name === "admin" || entry.name === "admin-dashboard.html")) continue;
    const src = path.join(from, entry.name);
    const dest = path.join(to, entry.name);
    const child = relative ? path.join(relative, entry.name) : entry.name;
    if (entry.isDirectory()) copyDir(src, dest, child);
    else if (entry.isFile()) fs.copyFileSync(src, dest);
  }
}

function injectConfig(outAppDir, config){
  const configPath = path.join(outAppDir, "js", "config-cloud.js");
  let source = fs.readFileSync(configPath, "utf8");
  const replacements = [
    [/^(\s*url:\s*)"(?:[^"\\]|\\.)*"/m, config.url],
    [/^(\s*key:\s*)"(?:[^"\\]|\\.)*"/m, config.key]
  ];
  for (const [pattern, value] of replacements){
    let count = 0;
    source = source.replace(pattern, (_match, prefix)=>{
      count++;
      return prefix + JSON.stringify(value);
    });
    if (count !== 1) throw new Error(`Tidak dapat menyuntik konfigurasi pada ${path.relative(root, configPath)}.`);
  }
  fs.writeFileSync(configPath, source);
}

function buildApp(target, config){
  fs.rmSync(target, { recursive:true, force:true });
  copyDir(appDir, target);
  injectConfig(target, config);
  require("./child-surface").apply(target);
  const speechPack=path.join(root,".cache/offline-speech/pack");
  if(fs.existsSync(path.join(speechPack,"AUDIT.json"))){require("./verify-offline-speech-pack").verify(speechPack,appDir,path.join(root,".cache/offline-speech/corpus.json"));fs.cpSync(path.join(speechPack,"audio"),path.join(target,"audio"),{recursive:true});fs.copyFileSync(path.join(speechPack,"js/offline-audio-manifest.js"),path.join(target,"js/offline-audio-manifest.js"));fs.copyFileSync(path.join(speechPack,"AUDIT.json"),path.join(target,"audio/OFFLINE-AUDIT.json"));}
  else if(process.env.HC_REQUIRE_OFFLINE_AUDIO==="1")throw Error("Audited offline speech pack is required for this release.");
  if (!fs.existsSync(path.join(target, "index.html"))) throw new Error(`index.html tidak ditemukan pada ${path.relative(root, target)}.`);
}

function summarize(dir){
  let bytes = 0, files = 0;
  (function walk(current){
    for (const entry of fs.readdirSync(current, { withFileTypes:true })){
      const file = path.join(current, entry.name);
      if (entry.isDirectory()) walk(file);
      else if (entry.isFile()){ bytes += fs.statSync(file).size; files++; }
    }
  })(dir);
  return `${files} file, ${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

try{
  const config = cloudConfig();
  for (const output of outputs){
    buildApp(output, config);
    console.log(`${path.relative(root, output)} siap: ${summarize(output)}`);
  }
  console.log(config.url ? `Cloud Supabase disuntik ke output (${config.url}).` : "Output berjalan dalam mode offline.");
}catch(error){
  console.error(`Build deploy gagal: ${error.message}`);
  process.exitCode = 1;
}
