"use strict";

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const values = new Map();
const sandbox = {
  console,
  URL,
  atob: value => Buffer.from(value, "base64").toString("binary"),
  TextEncoder,
  Uint8Array,
  localStorage: {
    getItem(key){ return values.has(key) ? values.get(key) : null; },
    setItem(key, value){ values.set(key, String(value)); },
    removeItem(key){ values.delete(key); }
  },
  window: {}
};
const source = fs.readFileSync(path.join(__dirname, "../app/admin/js/admin-sync.js"), "utf8");
vm.runInNewContext(source, sandbox, { filename:"app/admin/js/admin-sync.js" });
const AdminSync = sandbox.window.AdminSync;
const stored = () => JSON.parse(values.get("hc-admin-cloud-v1") || "null");
let checks = 0;
function check(name, actual, expected){
  assert.equal(actual, expected, name);
  checks++;
}

check("HTTPS Supabase URL and public key accepted", AdminSync.atur("https://admin.supabase.co/", "anon-public-key", "admin@example.test"), true);
check("project URL normalized", stored().url, "https://admin.supabase.co");
check("URL with credentials rejected", AdminSync.atur("https://user:pass@admin.supabase.co", "anon-public-key", "admin@example.test"), false);
check("remote HTTP URL rejected", AdminSync.atur("http://admin.example.test", "anon-public-key", "admin@example.test"), false);
check("Supabase secret key rejected", AdminSync.atur("https://admin.supabase.co", "sb_secret_do_not_store", "admin@example.test"), false);

const jwt = `${Buffer.from("{}").toString("base64url")}.${Buffer.from(JSON.stringify({ role:"service_role" })).toString("base64url")}.signature`;
check("legacy service_role JWT rejected", AdminSync.atur("https://admin.supabase.co", jwt, "admin@example.test"), false);
check("invalid replacement leaves safe config intact", stored().key, "anon-public-key");

const config = stored();
config.token = "old-user-session";
config.refresh = "old-refresh-token";
config.kedaluwarsa = Date.now() + 60_000;
values.set("hc-admin-cloud-v1", JSON.stringify(config));
check("changing project accepted", AdminSync.atur("https://other.supabase.co", "other-public-key", "admin@example.test"), true);
check("changing project clears old access token", stored().token, null);
check("changing project clears old refresh token", stored().refresh, null);
check("changing project clears old token expiry", stored().kedaluwarsa, 0);

const same = stored();
same.token = "current-session";
same.refresh = "current-refresh";
same.kedaluwarsa = Date.now() + 60_000;
values.set("hc-admin-cloud-v1", JSON.stringify(same));
check("same project config retained", AdminSync.atur("https://other.supabase.co", "other-public-key", "admin@example.test"), true);
check("same project keeps current session", stored().token, "current-session");
check("unused refresh token is not persisted", Object.hasOwn(stored(), "refresh"), false);

values.set("hc-admin-cloud-v1", JSON.stringify({ url:"https://other.supabase.co", key:"other-public-key", token:"expired", refresh:"unused-refresh", kedaluwarsa:Date.now()-1 }));
AdminSync.cloud();
check("expired access token is removed", stored().token, null);
check("expired token expiry is cleared", stored().kedaluwarsa, 0);
check("legacy refresh token is removed", Object.hasOwn(stored(), "refresh"), false);

values.set("hc-admin-cloud-v1", JSON.stringify({ url:"https://admin.supabase.co", key:"sb_secret_stored_from_old_build", token:"old", refresh:"old", kedaluwarsa:999 }));
check("legacy secret config is disabled when loaded", AdminSync.terkonfigurasi(), false);
check("legacy secret and session are removed", stored().key, "");
check("legacy secret session is removed", stored().token, null);

for (const htmlPath of ["../app/admin/index.html", "../app/admin-dashboard.html"]){
  const html = fs.readFileSync(path.join(__dirname, htmlPath), "utf8");
  assert.match(html, /id="sbKey"[^>]*type="password"|type="password"[^>]*id="sbKey"/, `${htmlPath} must mask the key field`);
  assert.match(html, /service_role key ditolak/i, `${htmlPath} must warn against secret keys`);
  assert.match(html, /type="password" id="sbSandi"/, `${htmlPath} must mask admin password`);
  assert.match(html, /\$\("sbSandi"\)\.value=""/, `${htmlPath} must clear password field after login`);
  checks += 4;
}

console.log(`admin-config-test: ${checks} pemeriksaan lulus`);
