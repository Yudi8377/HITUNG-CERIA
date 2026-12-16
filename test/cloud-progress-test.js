"use strict";

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const assert = require("node:assert/strict");

const values = new Map();
const sandbox = {
  console,
  localStorage: {
    getItem(key){ return values.has(key) ? values.get(key) : null; },
    setItem(key, value){ values.set(key, String(value)); },
    removeItem(key){ values.delete(key); }
  },
  window: {}
};
const storeSource = fs.readFileSync(path.join(__dirname, "../app/js/store.js"), "utf8");
vm.runInNewContext(`${storeSource}\nglobalThis.__testStore = Store;`, sandbox, { filename:"app/js/store.js" });
const Store = sandbox.__testStore;
const plain = value => JSON.parse(JSON.stringify(value));
let checks = 0;
function check(name, actual, expected){
  assert.deepEqual(plain(actual), expected, name);
  checks++;
}

Store.load();
check("telemetri non-esensial nonaktif secara default", Store.settings().analytics, false);
const player = Store.addPlayer("Anak", "🐰");
const beforeFirstLevel = Store.snapshotSkills(player.id);
check("profil baru tidak punya delta", Store.skillDeltasSince(beforeFirstLevel, player.id), []);

Store.recordAnswer("count", false);
Store.recordAnswer("count", true);
Store.recordTap("shape");
check("delta sesi pertama hanya berisi jawaban sesi ini", Store.skillDeltasSince(beforeFirstLevel, player.id), [
  { skill:"count", attempts:2, correct:1 },
  { skill:"shape", attempts:1, correct:1 }
]);

const beforeSecondLevel = Store.snapshotSkills(player.id);
Store.recordAnswer("count", false);
Store.recordAnswer("pattern", true);
check("level berikutnya tidak mengirim ulang hitungan kumulatif", Store.skillDeltasSince(beforeSecondLevel, player.id), [
  { skill:"count", attempts:1, correct:0 },
  { skill:"pattern", attempts:1, correct:1 }
]);
check("snapshot lama tetap berupa salinan", beforeSecondLevel, {
  count:{ attempts:2, correct:1 },
  shape:{ attempts:1, correct:1 }
});

const player2 = Store.addPlayer("Pemain 2", "🐱");
check("delta terisolasi per profil", Store.skillDeltasSince({}, player2.id), []);

// Data lokal lama/rusak tidak boleh menghasilkan delta negatif atau correct > attempts.
const progress = Store.progress(player2.id);
progress.skills.custom = { att:-5, corr:12 };
check("counter rusak dibatasi aman", Store.skillDeltasSince({ custom:{ attempts:-20, correct:-3 } }, player2.id), []);

// Nilai analytics=true yang tersimpan dari versi lama adalah default lama,
// bukan persetujuan eksplisit; setelah pengguna memilih ON, pilihan bertahan.
values.set("hitung_ceria_v1", JSON.stringify({ v:1, settings:{analytics:true}, currentId:null, players:[], progress:{} }));
Store.load();
check("default analytics lama dimigrasikan ke OFF", Store.settings().analytics, false);
Store.setSetting("analytics", true);
Store.load();
check("opt-in eksplisit tetap aktif setelah reload", Store.settings().analytics, true);
check("opt-in mencatat waktu persetujuan", Store.settings().analyticsConsentAt > 0, true);

console.log(`cloud-progress-test: ${checks} pemeriksaan lulus`);
