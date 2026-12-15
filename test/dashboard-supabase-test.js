"use strict";

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const values = new Map();
const requests = [];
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
  fetch: async url => {
    requests.push(String(url));
    return { ok:true, text:async()=>"[]" };
  }
};
const source = fs.readFileSync(path.join(__dirname, "../app/js/supabase.js"), "utf8");
vm.runInNewContext(`${source}\nglobalThis.__testCloud = Cloud;`, sandbox, { filename:"app/js/supabase.js" });
const Cloud = sandbox.__testCloud;

(async()=>{
  assert.equal(Cloud.saveCfg("https://school.supabase.co", "anon-test-key"), true);
  values.set("hc_session", JSON.stringify({
    access_token:"teacher-test-token",
    expires_at:Math.floor(Date.now() / 1000) + 600,
    user:{ id:"teacher-test" }
  }));

  const data = await Cloud.teacherData();
  assert.deepEqual(JSON.parse(JSON.stringify(data)), {
    classes:[], students:[], skills:[], results:[]
  });
  assert.equal(requests[0], "https://school.supabase.co/rest/v1/v_class_overview?select=*&order=class_name.asc",
    "class overview ordering must use the view's class_name alias, not a nonexistent name column");
  assert.equal(requests.length, 4, "dashboard loads all four data sources");

  console.log("dashboard-supabase-test: class overview orders by the existing class_name column");
})().catch(error=>{
  console.error(error);
  process.exitCode = 1;
});
