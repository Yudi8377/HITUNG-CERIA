#!/usr/bin/env node
"use strict";

/*
 * Render konten publik menjadi HTML statis.
 * Tidak mengakses jaringan/Supabase dan tidak menyisipkan kredensial.
 * File JSON merupakan kontrak ekspor yang kelak diterbitkan oleh CMS internal.
 */
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const CONTENT_PATH = path.join(ROOT, "public-site", "content.json");
const DEFAULT_OUTPUT = path.join(ROOT, "public-site", "dist", "index.html");

function text(value, label, max = 500){
  if (typeof value !== "string" || !value.trim() || value.length > max)
    throw new Error(`${label} harus berupa teks 1–${max} karakter.`);
  return value.trim();
}

function escapeHtml(value){
  return String(value).replace(/[&<>"']/g, character => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  })[character]);
}

function safeHref(value, label){
  const href = text(value, label, 500);
  if (/^https:\/\/[a-z0-9.-]+(?::\d+)?(?:[/?#][^\s]*)?$/i.test(href)) return href;
  if (/^(?!\/)(?!.*(?:^|\/)\.\.(?:\/|$))[a-z0-9._/?#=&%-]+$/i.test(href)) return href;
  throw new Error(`${label} harus tautan relatif aman atau URL HTTPS.`);
}

function validate(content){
  const allowedKeys = new Set(["schemaVersion", "brand", "headline", "intro", "primaryAction", "features", "footerLinks"]);
  for (const key of Object.keys(content || {})){
    if (!allowedKeys.has(key)) throw new Error(`Field konten publik tidak diizinkan: ${key}`);
  }
  if (!content || content.schemaVersion !== 1) throw new Error("schemaVersion konten publik harus 1.");
  text(content.brand, "brand", 80);
  text(content.headline, "headline", 140);
  text(content.intro, "intro", 500);
  if (!content.primaryAction || typeof content.primaryAction !== "object") throw new Error("primaryAction wajib diisi.");
  text(content.primaryAction.label, "primaryAction.label", 80);
  safeHref(content.primaryAction.href, "primaryAction.href");
  if (!Array.isArray(content.features) || content.features.length < 1 || content.features.length > 8)
    throw new Error("features harus berisi 1–8 item.");
  for (const [index, feature] of content.features.entries()){
    text(feature && feature.title, `features[${index}].title`, 100);
    text(feature && feature.description, `features[${index}].description`, 320);
  }
  if (!Array.isArray(content.footerLinks) || content.footerLinks.length > 8)
    throw new Error("footerLinks harus berupa array maksimal 8 item.");
  for (const [index, link] of content.footerLinks.entries()){
    text(link && link.label, `footerLinks[${index}].label`, 60);
    safeHref(link && link.href, `footerLinks[${index}].href`);
  }
  return content;
}

function renderPublicSite(content){
  validate(content);
  const features = content.features.map(feature => `
        <article class="feature">
          <h2>${escapeHtml(feature.title)}</h2>
          <p>${escapeHtml(feature.description)}</p>
        </article>`).join("");
  const links = content.footerLinks.map(link =>
    `<a href="${escapeHtml(safeHref(link.href, "footer link"))}">${escapeHtml(link.label)}</a>`
  ).join("<span aria-hidden=\"true\">·</span>");
  const cta = safeHref(content.primaryAction.href, "primaryAction.href");

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; connect-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; object-src 'none'; frame-src 'none'">
  <meta name="description" content="${escapeHtml(content.intro)}">
  <title>${escapeHtml(content.brand)} — ${escapeHtml(content.headline)}</title>
  <style>
    :root{color-scheme:light;--ink:#16324f;--muted:#55748c;--blue:#258ec4;--mint:#3ab889;--paper:#f4fbff}
    *{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;color:var(--ink);background:linear-gradient(155deg,#e2f4ff,var(--paper) 58%,#effbf2);min-height:100vh}
    header,main,footer{width:min(100% - 32px,1000px);margin:auto}header{padding:22px 0;display:flex;justify-content:space-between;align-items:center;gap:16px}
    .brand{font-weight:900;font-size:20px}.brand span{color:#ed755c}.hero{padding:64px 0 44px;text-align:center}.hero h1{font-size:clamp(34px,7vw,62px);line-height:1.04;margin:0 auto 16px;max-width:760px;letter-spacing:-.035em}
    .hero>p{font-size:clamp(16px,2.5vw,20px);line-height:1.65;color:var(--muted);max-width:700px;margin:0 auto 28px}.button{display:inline-flex;padding:14px 24px;border-radius:999px;background:var(--blue);color:white;text-decoration:none;font-weight:850;box-shadow:0 9px 24px #258ec433}
    .features{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;padding:20px 0 66px}.feature{background:#fff;border:1px solid #dcecf4;border-radius:18px;padding:22px;box-shadow:0 12px 32px #16324f0a}.feature h2{font-size:18px;margin:0 0 8px}.feature p{color:var(--muted);line-height:1.6;margin:0}
    footer{border-top:1px solid #d7e7ef;padding:20px 0 28px;display:flex;justify-content:center;gap:12px;flex-wrap:wrap;color:var(--muted);font-size:14px}footer a{color:inherit}
  </style>
</head>
<body>
  <header><div class="brand">${escapeHtml(content.brand)}</div></header>
  <main>
    <section class="hero" aria-labelledby="headline">
      <h1 id="headline">${escapeHtml(content.headline)}</h1>
      <p>${escapeHtml(content.intro)}</p>
      <a class="button" href="${escapeHtml(cta)}">${escapeHtml(content.primaryAction.label)}</a>
    </section>
    <section class="features" aria-label="Tentang aplikasi">${features}
    </section>
  </main>
  <footer>${links}</footer>
</body>
</html>
`;
}

function main(){
  const content = validate(JSON.parse(fs.readFileSync(CONTENT_PATH, "utf8")));
  const output = path.resolve(process.env.PUBLIC_SITE_OUTPUT || DEFAULT_OUTPUT);
  fs.mkdirSync(path.dirname(output), { recursive:true });
  fs.writeFileSync(output, renderPublicSite(content), "utf8");
  console.log(`Situs publik statis dibuat: ${path.relative(ROOT, output)} (tanpa runtime API)`);
}

if (require.main === module){
  try{ main(); }
  catch(error){
    console.error(`Build situs publik gagal: ${error.message}`);
    process.exitCode = 1;
  }
}

module.exports = { escapeHtml, renderPublicSite, safeHref, validate };
