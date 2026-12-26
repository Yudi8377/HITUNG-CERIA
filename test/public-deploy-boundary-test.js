"use strict";

const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");

for (const file of ["scripts/deploy.js", "scripts/build-web.js"]){
  const source = read(file);
  assert.match(source, /!relative\s*&&\s*\(entry\.name === "admin"\s*\|\|\s*entry\.name === "admin-dashboard\.html"\)/,
    `${file} must omit the localStorage-only enterprise admin from public/app builds`);
}

const worker = read("app/sw.js");
assert.match(worker, /const VERSI = "v130-story-narration-focus"/, "service worker cache version is bumped for local-only activity language choices");
assert.match(read("app/js/perbarui.js"), /VERSI_APLIKASI = "v130-story-narration-focus"/, "in-app version label matches the service worker");
assert.doesNotMatch(worker, /"\.\/admin\//, "service worker no longer pre-caches internal admin code");
const teacherPortal = read("app/guru/index.html");
assert.doesNotMatch(teacherPortal, /href="\.\.\/admin\//, "school portal does not link to the old admin prototype");

const publicWorkflow = read(".github/workflows/deploy-pages.yml");
assert.match(publicWorkflow, /PUBLIC_SITE_OUTPUT=_site\/index\.html npm run build:public/, "Pages uses the static CMS-content renderer");
assert.doesNotMatch(publicWorkflow, /cp README-PAGES\.html _site\/index\.html/, "Pages no longer publishes the legacy manual landing source");
assert.doesNotMatch(publicWorkflow, /(?:cp|copy)[^\n]*(?:internal-cms-dist|internal\/cms)/i, "public Pages workflow never packages the internal CMS panel");
console.log("public-deploy-boundary-test: localStorage admin excluded from public/Android builds; CMS remains a separate output");
