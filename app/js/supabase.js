/* ============================================================
   supabase.js — sinkronisasi opsional ke Supabase (edisi sekolah)
   Aplikasi TETAP berjalan offline penuh bila cloud tidak diatur.
   Hanya data yang sudah diisi guru yang dikirim:
     - kode kelas (6 huruf), nama panggilan anak, avatar
     - hasil level (pulau, level, bintang, benar/salah, durasi)
   Tidak ada email/nomor telepon/lokasi anak.
   ============================================================ */
const Cloud = (function(){
  const QUEUE_KEY = "hc_queue_v1";
  const CFG_KEY = "hc_cloud_cfg";
  let cfg = { url: "", key: "" };
  let online = false;
  let syncing = false;

  /* ---------------- konfigurasi ---------------- */
  function loadCfg(){
    // 1) dari file config-cloud.js (diisi pemilik aplikasi sebelum deploy)
    if (window.HC_CLOUD_CONFIG && window.HC_CLOUD_CONFIG.url && window.HC_CLOUD_CONFIG.key){
      cfg = {
        url: String(window.HC_CLOUD_CONFIG.url).replace(/\/+$/, ""),
        key: window.HC_CLOUD_CONFIG.key,
        anonTelemetry: window.HC_CLOUD_CONFIG.anonTelemetry !== false
      };
      return true;
    }
    // 2) dari pengaturan di perangkat (guru memasukkan sendiri)
    try{
      const saved = JSON.parse(localStorage.getItem(CFG_KEY) || "null");
      if (saved && saved.url && saved.key){
        cfg = { url: saved.url.replace(/\/+$/, ""), key: saved.key, anonTelemetry: saved.anonTelemetry !== false };
        return true;
      }
    }catch(e){}
    return false;
  }
  function saveCfg(url, key){
    cfg = { url: String(url || "").replace(/\/+$/, ""), key: String(key || ""), anonTelemetry: true };
    try{ localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); }catch(e){}
    online = !!cfg.url && !!cfg.key;
    return online;
  }
  function clearCfg(){
    cfg = { url:"", key:"" };
    try{ localStorage.removeItem(CFG_KEY); }catch(e){}
    online = false;
  }
  function isOn(){ return !!(cfg.url && cfg.key); }

  /* ---------------- konteks sekolah di perangkat ini ---------------- */
  function classCtx(){
    try{ return JSON.parse(localStorage.getItem("hc_class") || "null"); }catch(e){ return null; }
  }
  function setClassCtx(ctx){
    try{
      if (ctx) localStorage.setItem("hc_class", JSON.stringify(ctx));
      else localStorage.removeItem("hc_class");
    }catch(e){}
  }

  /* ---------------- helper request ---------------- */
  async function rpc(fn, args, opts){
    if (!isOn()) throw new Error("cloud belum diatur");
    const res = await fetch(cfg.url + "/rest/v1/rpc/" + fn, {
      method: "POST",
      headers: {
        "apikey": cfg.key,
        "Authorization": "Bearer " + ((opts && opts.token) || cfg.key),
        "Content-Type": "application/json"
      },
      body: JSON.stringify(args || {})
    });
    const text = await res.text();
    let data = null;
    try{ data = text ? JSON.parse(text) : null; }catch(e){ data = text; }
    if (!res.ok) throw new Error("Supabase " + res.status + ": " + (typeof data === "string" ? data : JSON.stringify(data)));
    return data;
  }
  async function query(path, opts){
    if (!isOn()) throw new Error("cloud belum diatur");
    const res = await fetch(cfg.url + "/rest/v1/" + path, {
      headers: {
        "apikey": cfg.key,
        "Authorization": "Bearer " + ((opts && opts.token) || cfg.key),
        "Accept": "application/json"
      }
    });
    const text = await res.text();
    let data = null;
    try{ data = text ? JSON.parse(text) : null; }catch(e){ data = text; }
    if (!res.ok) throw new Error("Supabase " + res.status + ": " + (typeof data === "string" ? data : JSON.stringify(data)));
    return data;
  }

  /* ---------------- uji koneksi & kode kelas ---------------- */
  async function testConnection(){
    if (!isOn()) return { ok:false, error:"URL/anon key belum diisi" };
    try{
      const ping = await fetch(cfg.url + "/rest/v1/", { headers: { apikey: cfg.key } });
      if (!ping.ok) return { ok:false, error:"HTTP " + ping.status + " (periksa anon key)" };
      return { ok:true };
    }catch(e){ return { ok:false, error:e.message }; }
  }
  async function checkClass(code){
    try{
      const rows = await rpc("class_info", { p_code: String(code || "").trim().toUpperCase() });
      if (Array.isArray(rows) && rows.length) return { ok:true, info:rows[0] };
      return { ok:false, error:"Kode kelas tidak ditemukan" };
    }catch(e){ return { ok:false, error:e.message }; }
  }

  /* ---------------- antrean offline ---------------- */
  function queue(){
    try{ return JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]"); }catch(e){ return []; }
  }
  function saveQueue(q){
    try{ localStorage.setItem(QUEUE_KEY, JSON.stringify(q.slice(-300))); }catch(e){}
  }
  function enqueue(item){ const q = queue(); q.push(item); saveQueue(q); }

  function pendingCount(){ return queue().length; }

  /**
   * Kirim hasil level. Bila offline / gagal -> masuk antrean dan dicoba lagi nanti.
   */
  async function sendResult(payload){
    const ctx = classCtx();
    if (!ctx || !ctx.code) return { ok:false, error:"kelas belum diatur" };
    const body = {
      p_code: ctx.code,
      p_nickname: payload.nickname || "Anak",
      p_avatar: payload.avatar || "🐰",
      p_device: payload.device || deviceId(),
      p_island: payload.island,
      p_level: payload.level,
      p_stars: payload.stars,
      p_correct: payload.correct,
      p_wrong: payload.wrong,
      p_seconds: payload.seconds,
      p_lang: payload.lang || "id",
      p_skills: payload.skills || []
    };
    if (!isOn() || !navigator.onLine){
      enqueue({ kind:"result", at:Date.now(), body });
      return { ok:false, queued:true };
    }
    try{
      const r = await rpc("submit_progress", body);
      if (r && r.ok === false){
        // kesalahan permanen (mis. lisensi habis) -> jangan diantre
        return { ok:false, error:r.error };
      }
      return { ok:true };
    }catch(e){
      enqueue({ kind:"result", at:Date.now(), body });
      return { ok:false, queued:true, error:e.message };
    }
  }

  /**
   * Kirim telemetri anonim (bila diaktifkan pemilik aplikasi).
   */
  async function sendEvent(event, island, payload){
    const st = (typeof Store !== 'undefined') ? Store.settings() : {};
    if (st.analytics === false) return;
    if (!isOn()) return;
    if (cfg.anonTelemetry === false) return;
    if (!navigator.onLine) return;
    try{
      await rpc("track_event", { p_anon: deviceId(), p_event: event, p_island: island || null, p_payload: payload || null });
    }catch(e){ /* diamkan */ }
  }

  /* ---------------- proses antrean ---------------- */
  async function flush(){
    if (syncing || !isOn() || !navigator.onLine) return { sent:0, left:pendingCount() };
    syncing = true;
    const q = queue();
    const rest = [];
    let sent = 0;
    for (const item of q){
      try{
        if (item.kind === "result"){
          const r = await rpc("submit_progress", item.body);
          if (r && r.ok === false && r.error === "KODE_KELAS_TIDAK_DITEMUKAN"){ sent++; continue; }
          if (r && r.ok === false){ rest.push(item); continue; }
        }
        sent++;
      }catch(e){ rest.push(item); }
    }
    saveQueue(rest);
    syncing = false;
    return { sent, left: rest.length };
  }

  function deviceId(){
    try{
      let id = localStorage.getItem("hc_device");
      if (!id){
        id = "dev" + Date.now().toString(36) + Math.random().toString(36).slice(2,7);
        localStorage.setItem("hc_device", id);
      }
      return id;
    }catch(e){ return "dev"; }
  }

  /* ---------------- dasbor guru (login) ---------------- */
  async function signIn(email, password){
    if (!isOn()) throw new Error("cloud belum diatur");
    const res = await fetch(cfg.url + "/auth/v1/token?grant_type=password", {
      method: "POST",
      headers: { "apikey": cfg.key, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error_description || data.msg || "Email atau kata sandi salah");
    try{ localStorage.setItem("hc_session", JSON.stringify(data)); }catch(e){}
    return data;
  }
  function session(){
    try{ return JSON.parse(localStorage.getItem("hc_session") || "null"); }catch(e){ return null; }
  }
  function signOut(){
    try{ localStorage.removeItem("hc_session"); }catch(e){}
  }
  function token(){ const s = session(); return s && s.access_token ? s.access_token : null; }

  async function teacherData(){
    const t = token();
    if (!t) throw new Error("belum masuk");
    const opts = { token: t };
    const classes = await query("v_class_overview?select=*&order=class_name.asc", opts);
    const students = await query("v_student_progress?select=*&order=stars.desc", opts);
    const skills = await query("v_skill_mastery?select=*", opts);
    const results = await query("level_results?select=*,students(nickname)&order=played_at.desc&limit=60", opts);
    return { classes, students, skills, results };
  }

  async function createClass(name, academicYear){
    const t = token();
    if (!t) throw new Error("belum masuk");
    const ses = session();
    const me = await query("teachers?select=school_id&id=eq." + ses.user.id, { token: t });
    const schoolId = me && me[0] ? me[0].school_id : null;
    if (!schoolId) throw new Error("Akun guru belum terhubung ke sekolah");
    const code = randomCode();
    const res = await fetch(cfg.url + "/rest/v1/classes", {
      method: "POST",
      headers: {
        apikey: cfg.key,
        Authorization: "Bearer " + t,
        "Content-Type": "application/json",
        Prefer: "return=representation"
      },
      body: JSON.stringify({ school_id: schoolId, teacher_id: ses.user.id, name, academic_year: academicYear || "2026/2027", join_code: code })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Gagal membuat kelas");
    return data[0];
  }
  function randomCode(){
    const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let s = "";
    for (let i=0;i<6;i++) s += A[Math.floor(Math.random()*A.length)];
    return s;
  }

  /* ---------------- inisialisasi ---------------- */
  function init(){
    loadCfg();
    online = isOn();
    window.addEventListener("online", ()=> flush());
    if (online) setTimeout(()=> flush(), 2500);
  }

  return {
    init, isOn, loadCfg, saveCfg, clearCfg, testConnection,
    classCtx, setClassCtx, checkClass,
    sendResult, sendEvent, flush, pendingCount, queue,
    signIn, signOut, session, token, teacherData, createClass, deviceId,
    get url(){ return cfg.url; }
  };
})();
