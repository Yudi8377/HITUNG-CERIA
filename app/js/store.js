/* ============================================================
   store.js — penyimpanan lokal (offline-first)
   Semua data kemajuan anak disimpan di localStorage perangkat.
   Untuk edisi sekolah, modul ini bisa ditukar dengan adapter
   API (fetch ke server sekolah) tanpa mengubah game logic.
   ============================================================ */
const Store = (function(){
  const KEY = "hitung_ceria_v1";
  const DEFAULT_SETTINGS = {
    lang: "id",
    voice: true,
    sfx: true,
    music: false,
    reduceMotion: false,
    bigButtons: false,
    analytics: false,     // telemetri non-esensial hanya setelah persetujuan eksplisit
    analyticsConsentAt: 0,
    telemetryUrl: "",     // opsional: endpoint statistik sendiri (lihat deploy/api)
    timeLimit: 0,        // 0 = tanpa batas (detik)
    voiceRate: 0.92
  };

  let data = null;

  function blank(){
    return { v:1, settings:{...DEFAULT_SETTINGS}, currentId:null, players:[], progress:{} };
  }

  function load(){
    try{
      const raw = localStorage.getItem(KEY);
      data = raw ? JSON.parse(raw) : blank();
      if (!data.v) data = blank();
      data.settings = Object.assign({}, DEFAULT_SETTINGS, data.settings || {});
      // Nilai true pada instalasi lama adalah default lama, bukan persetujuan
      // yang dapat dibuktikan. Minta opt-in ulang setelah pembaruan ini.
      if (!data.settings.analyticsConsentAt) data.settings.analytics = false;
      data.players = data.players || [];
      data.progress = data.progress || {};
    }catch(e){
      console.warn("Store: reset", e);
      data = blank();
    }
    return data;
  }
  function save(){
    try{ localStorage.setItem(KEY, JSON.stringify(data)); }
    catch(e){ console.warn("Store: cannot save", e); }
  }
  function get(){ return data || load(); }

  /* ---------- settings ---------- */
  function settings(){ return get().settings; }
  function setSetting(k, v){
    const current = get().settings;
    current[k] = v;
    if (k === "analytics") current.analyticsConsentAt = Date.now();
    save();
  }

  /* ---------- players ---------- */
  function players(){ return get().players; }
  function player(id){ return get().players.find(p=>p.id===id) || null; }
  function current(){ const g=get(); return player(g.currentId) || g.players[0] || null; }
  function setCurrent(id){ get().currentId = id; save(); }

  function addPlayer(name, avatar){
    const g = get();
    const p = {
      id: "p" + Date.now().toString(36) + Math.random().toString(36).slice(2,6),
      name: (name||"Anak").slice(0,14),
      avatar: avatar || "🐰",
      createdAt: Date.now()
    };
    g.players.push(p);
    g.progress[p.id] = newProgress();
    g.currentId = p.id;
    save();
    return p;
  }
  function removePlayer(id){
    const g = get();
    g.players = g.players.filter(p=>p.id!==id);
    delete g.progress[id];
    if (g.currentId === id) g.currentId = g.players[0] ? g.players[0].id : null;
    save();
  }

  function newProgress(){
    return { skills:{}, levels:{}, stars:0, seconds:0, sessions:0, correct:0, wrong:0, history:[] };
  }
  function progress(id){
    const g = get();
    if (!g.progress[id]) g.progress[id] = newProgress();
    const pr = g.progress[id];
    pr.history = pr.history || [];
    pr.skills = pr.skills || {};
    pr.levels = pr.levels || {};
    return pr;
  }

  /* ---------- pencatatan ---------- */
  // skill: "count", "compare", "add", "sub", "pattern", "shape", "letter", "spelling"
  function safeCounter(value){
    const n = Number(value);
    return Number.isSafeInteger(n) && n >= 0 ? n : 0;
  }
  function snapshotSkills(id){
    const skills = progress(id).skills;
    const snapshot = {};
    Object.keys(skills).forEach(skill=>{
      const value = skills[skill] || {};
      snapshot[skill] = { attempts:safeCounter(value.att), correct:safeCounter(value.corr) };
    });
    return snapshot;
  }
  function skillDeltasSince(snapshot, id){
    const before = snapshot && typeof snapshot === "object" ? snapshot : {};
    const skills = progress(id).skills;
    return Object.keys(skills).map(skill=>{
      const current = skills[skill] || {};
      const previous = before[skill] || {};
      const attempts = Math.max(0, safeCounter(current.att) - safeCounter(previous.attempts));
      const correct = Math.min(attempts, Math.max(0, safeCounter(current.corr) - safeCounter(previous.correct)));
      return { skill, attempts, correct };
    }).filter(item=>item.attempts > 0);
  }
  function recordAnswer(skill, correct){
    const p = current(); if (!p) return;
    const pr = progress(p.id);
    const s = pr.skills[skill] || (pr.skills[skill] = { att:0, corr:0 });
    s.att++; if (correct) { s.corr++; pr.correct++; } else { pr.wrong++; }
    save();
  }

  function recordTap(skill){ // percobaan tanpa benar/salah (mis. menghitung dengan mengetuk)
    const p = current(); if (!p) return;
    const pr = progress(p.id);
    const s = pr.skills[skill] || (pr.skills[skill] = { att:0, corr:0 });
    s.att++; s.corr++; pr.correct++;
    save();
  }

  function startSession(){
    const p = current(); if (!p) return;
    progress(p.id).sessions++;
    save();
  }

  function finishLevel(levelId, stars, correct, wrong, seconds, skill){
    const p = current(); if (!p) return null;
    const pr = progress(p.id);
    const prev = pr.levels[levelId] || { stars:0, best:0, plays:0 };
    const gained = Math.max(0, stars - (prev.stars||0));
    pr.levels[levelId] = {
      stars: Math.max(prev.stars||0, stars),
      correct: Math.max(prev.correct||0, correct),
      wrong: wrong,
      plays: (prev.plays||0) + 1,
      last: Date.now()
    };
    pr.stars += gained;
    pr.seconds += seconds;
    pr.history.unshift({ ts: Date.now(), levelId, stars, correct, wrong, seconds, skill });
    pr.history = pr.history.slice(0, 80);
    save();
    return { gained, total: pr.stars };
  }

  function starsFor(levelId){
    const p = current(); if (!p) return 0;
    return (progress(p.id).levels[levelId] || {}).stars || 0;
  }

  function accuracy(id){
    const pr = progress(id || (current()||{}).id);
    const t = pr.correct + pr.wrong;
    return t ? Math.round(100 * pr.correct / t) : null;
  }

  function skillAccuracy(skill){
    const p = current(); if (!p) return null;
    const s = progress(p.id).skills[skill];
    if (!s || !s.att) return null;
    return Math.round(100 * s.corr / s.att);
  }

  /* ---------- ekspor CSV untuk guru (nilai jual ke sekolah) ---------- */
  function exportCsv(){
    const g = get();
    const rows = [["pemain","level","skill","benar","salah","bintang","detik","tanggal"]];
    g.players.forEach(p=>{
      const pr = progress(p.id);
      pr.history.forEach(h=>{
        rows.push([p.name, h.levelId, h.skill||"", h.correct, h.wrong, h.stars, h.seconds, new Date(h.ts).toLocaleString()]);
      });
    });
    return rows.map(r=>r.map(v=>{
      const s = String(v==null?"":v);
      return /[",\n;]/.test(s) ? '"'+s.replace(/"/g,'""')+'"' : s;
    }).join(",")).join("\n");
  }

  function resetAll(){
    const g = get();
    g.progress = {};
    g.players.forEach(p=>{ g.progress[p.id] = newProgress(); });
    save();
  }

  return {
    load, save, get, settings, setSetting,
    players, player, current, setCurrent, addPlayer, removePlayer,
    progress, snapshotSkills, skillDeltasSince, recordAnswer, recordTap, startSession, finishLevel,
    starsFor, accuracy, skillAccuracy, exportCsv, resetAll,
    DEFAULT_SETTINGS
  };
})();

/* ============================================================
   VoiceBank — rekaman suara guru (disimpan di IndexedDB)
   Fitur pembeda: guru dapat merekam instruksi dengan suaranya
   sendiri; aplikasi memutarnya menggantikan narasi TTS.
   ============================================================ */
const VoiceBank = (function(){
  const DB = "hitung_ceria_voice", STORE = "clips";
  let dbp = null, memFallback = new Map();

  function open(){
    if (dbp) return dbp;
    dbp = new Promise((res)=>{
      if (!("indexedDB" in window)) return res(null);
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = ()=> {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
      };
      req.onsuccess = ()=> res(req.result);
      req.onerror = ()=> res(null);
    });
    return dbp;
  }
  async function put(key, blob){
    const db = await open();
    if (!db){ memFallback.set(key, blob); return true; }
    return new Promise((res)=>{
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(blob, key);
      tx.oncomplete = ()=> res(true);
      tx.onerror = ()=> { memFallback.set(key, blob); res(false); };
    });
  }
  async function get(key){
    if (memFallback.has(key)) return memFallback.get(key);
    const db = await open();
    if (!db) return null;
    return new Promise((res)=>{
      const tx = db.transaction(STORE, "readonly");
      const r = tx.objectStore(STORE).get(key);
      r.onsuccess = ()=> res(r.result || null);
      r.onerror = ()=> res(null);
    });
  }
  async function del(key){
    memFallback.delete(key);
    const db = await open();
    if (!db) return;
    return new Promise((res)=>{
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).delete(key);
      tx.oncomplete = ()=> res(true);
      tx.onerror = ()=> res(false);
    });
  }
  async function keys(){
    const db = await open();
    if (!db) return [...memFallback.keys()];
    return new Promise((res)=>{
      const tx = db.transaction(STORE, "readonly");
      const r = tx.objectStore(STORE).getAllKeys();
      r.onsuccess = ()=> res(r.result || []);
      r.onerror = ()=> res([]);
    });
  }
  function hash(str){
    let h = 5381;
    for (let i=0;i<str.length;i++) h = ((h<<5) + h + str.charCodeAt(i)) | 0;
    return "v" + (h >>> 0).toString(36);
  }
  return { put, get, del, keys, hash };
})();
