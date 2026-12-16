"use strict";

const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { renderPublicSite } = require("../scripts/build-public-site");

const content = JSON.parse(fs.readFileSync(path.join(__dirname, "../public-site/content.json"), "utf8"));
const html = renderPublicSite(content);

assert.match(html, /Content-Security-Policy/);
assert.match(html, /connect-src 'none'/, "public site must not open connections to the EMS");
assert.match(html, /script-src 'none'/, "public site must not execute admin or analytics scripts");
assert.match(html, /href="app\/index\.html"/, "public site links to the app without sharing an API session");
assert.doesNotMatch(html, /<script\b/i, "public site has no runtime scripts");
assert.doesNotMatch(html, /supabase|HC_CLOUD_CONFIG|SUPABASE_|\/rest\/v1|\/auth\/v1/i,
  "public site must not contain backend config, API routes, or Supabase references");

const escaped = renderPublicSite({ ...content, headline:"<img src=x onerror=alert(1)>" });
assert.match(escaped, /&lt;img src=x onerror=alert\(1\)&gt;/, "CMS text is escaped instead of interpreted as HTML");
assert.doesNotMatch(escaped, /<img\b/i, "CMS cannot inject executable markup into the public site");
assert.throws(() => renderPublicSite({
  ...content,
  primaryAction:{ ...content.primaryAction, href:"javascript:alert(1)" }
}), /tautan relatif aman atau URL HTTPS/, "CMS cannot publish javascript: URLs");
assert.throws(() => renderPublicSite({ ...content, serviceRoleKey:"never-allowed" }), /Field konten publik tidak diizinkan/,
  "internal/system fields are not accepted by the public export contract");

console.log("public-site-isolation-test: static-only output, no EMS/API access, safe CMS escaping and URL allowlist pass");
