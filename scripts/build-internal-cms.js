#!/usr/bin/env node
"use strict";

/* Build only the authenticated CMS panel. This output is never copied by the
 * public GitHub Pages workflow; host it on a separate internal origin. */
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const SOURCE = path.join(ROOT, "internal", "cms");
const DEFAULT_OUTPUT = path.join(ROOT, "internal-cms-dist");

function isServiceRoleKey(value){
  const key = String(value || "").trim();
  if (/^sb_secret_/i.test(key)) return true;
  const parts = key.split(".");
  if (parts.length !== 3) return false;
  try{
    const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(Buffer.from(payload, "base64").toString("utf8")).role === "service_role";
  }catch(_error){ return false; }
}

function readConfig(env){
  const source = env || process.env;
  const rawUrl = String(source.CMS_SUPABASE_URL || "").trim();
  const anonKey = String(source.CMS_SUPABASE_ANON_KEY || "").trim();
  let parsed;
  try{ parsed = new URL(rawUrl); }
  catch(_error){ throw new Error("CMS_SUPABASE_URL wajib berupa URL HTTPS yang valid."); }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.search || parsed.hash)
    throw new Error("CMS_SUPABASE_URL harus HTTPS tanpa kredensial, query, atau fragment.");
  if (!parsed.hostname.toLowerCase().endsWith(".supabase.co"))
    throw new Error("CMS_SUPABASE_URL harus menggunakan domain project Supabase (*.supabase.co).");
  if (!anonKey || /[\r\n]/.test(anonKey)) throw new Error("CMS_SUPABASE_ANON_KEY wajib diisi tanpa baris baru.");
  if (isServiceRoleKey(anonKey)) throw new Error("Key service_role/sb_secret ditolak; gunakan anon/publishable key.");
  return { url:parsed.href.replace(/\/+$/, ""), anonKey };
}

function isWithin(parent, candidate){
  const relative = path.relative(parent, candidate);
  return relative === "" || (!relative.startsWith(".." + path.sep) && relative !== ".." && !path.isAbsolute(relative));
}

function copyTree(from, to){
  fs.mkdirSync(to, { recursive:true });
  for (const entry of fs.readdirSync(from, { withFileTypes:true })){
    if (entry.name === "README.md") continue;
    const sourcePath = path.join(from, entry.name);
    const outputPath = path.join(to, entry.name);
    if (entry.isDirectory()) copyTree(sourcePath, outputPath);
    else if (entry.isFile()) fs.copyFileSync(sourcePath, outputPath);
  }
}

function buildInternalCms(options){
  const args = options || {};
  const config = readConfig(args.env || process.env);
  const output = path.resolve(args.outputDir || (args.env || process.env).CMS_OUTPUT_DIR || DEFAULT_OUTPUT);

  // Prevent an accidental CMS_OUTPUT_DIR from copying/generated files over
  // source files, the public site, or the repository root.
  if (isWithin(ROOT, output) && output !== DEFAULT_OUTPUT)
    throw new Error("CMS_OUTPUT_DIR di dalam repo hanya boleh internal-cms-dist; gunakan folder di luar repo untuk host lain.");
  if (output !== ROOT && isWithin(output, ROOT))
    throw new Error("CMS_OUTPUT_DIR tidak boleh menjadi direktori induk repository.");
  if (isWithin(SOURCE, output) || isWithin(output, SOURCE))
    throw new Error("CMS_OUTPUT_DIR tidak boleh menimpa sumber internal/cms.");

  fs.mkdirSync(output, { recursive:true });
  copyTree(SOURCE, output);
  fs.copyFileSync(path.join(ROOT, "public-site", "content.json"), path.join(output, "starter-content.json"));
  fs.writeFileSync(
    path.join(output, "config.js"),
    `window.HC_CMS_CONFIG = ${JSON.stringify(config)};\n`,
    { encoding:"utf8", mode:0o644 }
  );
  return output;
}

if (require.main === module){
  try{
    const output = buildInternalCms();
    console.log(`CMS internal siap: ${path.relative(ROOT, output) || output}`);
    console.log("Jangan deploy ke origin situs publik. Tidak ada service_role key pada output.");
  }catch(error){
    console.error(`Build CMS internal gagal: ${error.message}`);
    process.exitCode = 1;
  }
}

module.exports = { buildInternalCms, isServiceRoleKey, readConfig };
