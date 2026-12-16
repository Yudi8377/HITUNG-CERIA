"use strict";

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const values = new Map();
const sandbox = {
  console,
  URL,
  Uint8Array,
  atob: value => Buffer.from(value, "base64").toString("binary"),
  localStorage: {
    getItem(key){ return values.has(key) ? values.get(key) : null; },
    setItem(key, value){ values.set(key, String(value)); },
    removeItem(key){ values.delete(key); }
  },
  window: { addEventListener(){} },
  navigator: { onLine:true },
  setTimeout(){ return 0; },
  fetch(){ throw new Error("network should not be used by config tests"); }
};
const source = fs.readFileSync(path.join(__dirname, "../app/js/supabase.js"), "utf8");
vm.runInNewContext(`${source}\nglobalThis.__testCloud = Cloud;`, sandbox, { filename:"app/js/supabase.js" });
const Cloud = sandbox.__testCloud;
let checks = 0;
function check(name, actual, expected){
  assert.equal(actual, expected, name);
  checks++;
}

(async()=>{
check("HTTPS project URL accepted", Cloud.saveCfg("https://school.supabase.co/", "anon-public-key"), true);
check("trailing slash removed", Cloud.url, "https://school.supabase.co");
check("HTTP non-local project URL rejected", Cloud.saveCfg("http://example.com", "anon-public-key"), false);
check("localhost HTTP allowed only for local development", Cloud.saveCfg("http://localhost:54321/", "anon-public-key"), true);
check("local URL normalized", Cloud.url, "http://localhost:54321");
check("credentials in project URL rejected", Cloud.saveCfg("https://user:pass@school.supabase.co", "anon-public-key"), false);
check("query string in project URL rejected", Cloud.saveCfg("https://school.supabase.co?x=1", "anon-public-key"), false);
check("Supabase secret key prefix rejected", Cloud.saveCfg("https://school.supabase.co", "sb_secret_do_not_use"), false);

const jwt = `${Buffer.from("{}").toString("base64url")}.${Buffer.from(JSON.stringify({ role:"service_role" })).toString("base64url")}.signature`;
check("service_role JWT rejected", Cloud.saveCfg("https://school.supabase.co", jwt), false);

Cloud.clearCfg();
values.delete("hc_cloud_disabled");
sandbox.window.HC_CLOUD_CONFIG = { url:"http://example.com", key:"anon-public-key" };
check("unsafe build config not loaded", Cloud.loadCfg(), false);
check("unsafe build config leaves cloud off", Cloud.isOn(), false);
sandbox.window.HC_CLOUD_CONFIG = { url:"https://school.supabase.co", key:"anon-public-key" };
check("safe build config loaded", Cloud.loadCfg(), true);
check("clear config disables cloud", (Cloud.clearCfg(), Cloud.isOn()), false);
check("local opt-out is stored", values.get("hc_cloud_disabled"), "1");
check("local opt-out suppresses embedded build config", Cloud.loadCfg(), false);
check("local opt-out survives reload", Cloud.isOn(), false);
check("valid manual config opts back in", Cloud.saveCfg("https://school.supabase.co", "anon-public-key"), true);
check("manual opt-in removes local opt-out", values.has("hc_cloud_disabled"), false);
check("manual opt-in survives reload", Cloud.loadCfg(), true);
values.set("hc_queue_v1", JSON.stringify([{ kind:"result" }, { kind:"result" }]));
check("queued result count is visible", Cloud.pendingCount(), 2);
check("clearQueue returns removed item count", Cloud.clearQueue(), 2);
check("cleared queue is empty", Cloud.pendingCount(), 0);
check("cleared queue is removed from local storage", values.has("hc_queue_v1"), false);

values.set("hc_queue_v1", JSON.stringify([{ kind:"result", body:{} }]));
let releaseFetch;
sandbox.fetch = () => new Promise(resolve=>{ releaseFetch = resolve; });
const flushing = Cloud.flush();
check("queue cannot be cleared during an active sync", Cloud.clearQueue(), null);
check("active sync keeps queue intact", Cloud.pendingCount(), 1);
releaseFetch({ ok:true, text:async()=>JSON.stringify({ ok:true }) });
const result = await flushing;
check("active sync completes", result.sent, 1);
check("successful sync empties the queue", Cloud.pendingCount(), 0);

sandbox.fetch = async()=>({
  ok:true,
  json:async()=>({ access_token:"access-test", refresh_token:"refresh-test", expires_in:60, expires_at:Math.floor(Date.now()/1000)+60, user:{ id:"teacher-test" } })
});
await Cloud.signIn("teacher@example.test", "test-password");
const session = JSON.parse(values.get("hc_session"));
check("teacher access session is stored", session.access_token, "access-test");
check("unused refresh token is not stored", Object.hasOwn(session, "refresh_token"), false);
check("non-expired session is available", Cloud.session().access_token, "access-test");
values.set("hc_session", JSON.stringify({ access_token:"legacy-access", refresh_token:"legacy-refresh", expires_at:Math.floor(Date.now()/1000)+60 }));
check("legacy session remains valid", Cloud.session().access_token, "legacy-access");
check("legacy refresh token is removed", Object.hasOwn(JSON.parse(values.get("hc_session")), "refresh_token"), false);
Cloud.signOut();
check("logout removes stored session", values.has("hc_session"), false);
values.set("hc_session", JSON.stringify({ access_token:"expired-test", expires_at:1 }));
check("expired access session is ignored", Cloud.session(), null);
check("expired access session is removed", values.has("hc_session"), false);

values.set("hc_session", JSON.stringify({ access_token:"teacher-token", expires_at:Math.floor(Date.now()/1000)+60, user:{ id:"teacher-test" } }));
sandbox.window.crypto = { getRandomValues(bytes){ bytes.set([0,1,2,3,4,31]); return bytes; } };
let postedBody = null, classPosts = 0;
sandbox.fetch = async(url, options={})=>{
  if (String(url).includes("/rest/v1/teachers?"))
    return { ok:true, text:async()=>JSON.stringify([{ school_id:"school-test" }]) };
  if (String(url).endsWith("/rest/v1/classes") && options.method === "POST"){
    classPosts++;
    postedBody = JSON.parse(options.body);
    return { ok:true, json:async()=>[postedBody] };
  }
  throw new Error("unexpected request in class-code test");
};
const created = await Cloud.createClass("Kelas Uji", "2026/2027");
check("class code is generated from secure random bytes", created.join_code, "ABCDE9");
check("class code uses six permitted characters", /^[A-HJ-NP-Z2-9]{6}$/.test(created.join_code), true);
check("class creation sends the generated code", postedBody.join_code, created.join_code);
sandbox.window.crypto = null;
let insecureRandomRejected = false;
try{ await Cloud.createClass("Kelas Uji 2", "2026/2027"); }
catch(error){ insecureRandomRejected = /acak yang aman/.test(error.message); }
check("class creation fails closed without Web Crypto", insecureRandomRejected, true);
check("no class request is sent without secure randomness", classPosts, 1);

console.log(`cloud-config-test: ${checks} pemeriksaan lulus`);
})().catch(error=>{
  console.error(error);
  process.exitCode = 1;
});
