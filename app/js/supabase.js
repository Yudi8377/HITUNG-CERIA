/* ============================================================
   supabase.js — sinkronisasi opsional ke Supabase (edisi sekolah)
   Aplikasi TETAP berjalan offline penuh bila cloud tidak diatur.
   Saat cloud kelas aktif, data yang dikirim:
     - kode kelas, nama panggilan, avatar, ID perangkat acak
     - hasil level, durasi, bahasa, dan delta keterampilan
   Tidak ada akun/email/nomor telepon/lokasi anak.
   ============================================================ */
const Cloud = (function(){
  const QUEUE_KEY = "hc_queue_v1";
  const CFG_KEY = "hc_cloud_cfg";
  const CFG_DISABLED_KEY = "hc_cloud_disabled";
  let cfg = { url: "", key: "" };
  let online = false;
  let syncing = false;

  /* ---------------- konfigurasi ---------------- */
  function normalizeUrl(value){
    try{
      const parsed = new URL(String(value || "").trim());
      const localHost = ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname.toLowerCase());
      if ((parsed.protocol !== "https:" && !(parsed.protocol === "http:" && localHost))
          || parsed.username || parsed.password || parsed.search || parsed.hash) return "";
      return parsed.href.replace(/\/+$/, "");
    }catch(e){ return ""; }
  }
  function isSecretKey(value){
    const key = String(value || "").trim();
    if (/^sb_secret_/i.test(key)) return true;
    const parts = key.split(".");
    if (parts.length !== 3) return false;
    try{
      const payload = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      return JSON.parse(atob(payload)).role === "service_role";
    }catch(e){ return false; }
  }
  function loadCfg(){
    // Pengguna dapat mematikan konfigurasi yang tertanam di build pada perangkat ini.
    try{
      if (localStorage.getItem(CFG_DISABLED_KEY) === "1"){
        cfg = { url:"", key:"" };
        return false;
      }
    }catch(e){}
    // 1) dari file config-cloud.js yang disuntikkan ke output deploy
    const source = window.HC_CLOUD_CONFIG;
    if (source && source.url && source.key){
      const url = normalizeUrl(source.url);
      const key = String(source.key).trim();
      if (url && key && !isSecretKey(key)){
        cfg = { url, key, anonTelemetry: source.anonTelemetry !== false };
        return true;
      }
    }
    // 2) dari pengaturan di perangkat (guru memasukkan sendiri)
    try{
      const saved = JSON.parse(localStorage.getItem(CFG_KEY) || "null");
      if (saved && saved.url && saved.key){
        const url = normalizeUrl(saved.url);
        const key = String(saved.key).trim();
        if (url && key && !isSecretKey(key)){
          cfg = { url, key, anonTelemetry: saved.anonTelemetry !== false };
          return true;
        }
      }
    }catch(e){}
    cfg = { url:"", key:"" };
    return false;
  }
  function saveCfg(url, key){
    const normalizedUrl = normalizeUrl(url);
    const publicKey = String(key || "").trim();
    if (!normalizedUrl || !publicKey || isSecretKey(publicKey)) return false;
    cfg = { url:normalizedUrl, key:publicKey, anonTelemetry:true };
    try{
      localStorage.removeItem(CFG_DISABLED_KEY);
      localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
    }catch(e){}
    online = true;
    return true;
  }
  function clearCfg(){
    cfg = { url:"", key:"" };
    try{
      localStorage.removeItem(CFG_KEY);
      localStorage.setItem(CFG_DISABLED_KEY, "1");
      localStorage.removeItem("hc_session");
    }catch(e){}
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
  function clearQueue(){
    // Jangan menyatakan antrean terhapus bila flush sedang mengirim salinan lokal.
    if (syncing) return null;
    const removed = pendingCount();
    try{ localStorage.removeItem(QUEUE_KEY); }
    catch(e){ saveQueue([]); }
    return removed;
  }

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
    const stored = Object.assign({}, data);
    delete stored.refresh_token; // aplikasi tidak melakukan refresh token; jangan simpan rahasia yang tidak dipakai
    if (!stored.expires_at && Number.isFinite(Number(stored.expires_in)))
      stored.expires_at = Math.floor(Date.now() / 1000) + Number(stored.expires_in);
    try{ localStorage.setItem("hc_session", JSON.stringify(stored)); }catch(e){}
    return data;
  }
  function session(){
    try{
      const stored = JSON.parse(localStorage.getItem("hc_session") || "null");
      if (!stored || typeof stored !== "object" || Array.isArray(stored)) return null;
      let changed = false;
      if (Object.prototype.hasOwnProperty.call(stored, "refresh_token")){
        delete stored.refresh_token;
        changed = true;
      }
      const expiresAt = Number(stored.expires_at);
      if (stored.access_token && (!Number.isFinite(expiresAt) || expiresAt * 1000 <= Date.now())){
        signOut();
        return null;
      }
      if (changed) localStorage.setItem("hc_session", JSON.stringify(stored));
      return stored;
    }catch(e){ return null; }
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
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // 32 simbol; enam karakter = 30 bit
    const secureCrypto = window.crypto;
    if (!secureCrypto || typeof secureCrypto.getRandomValues !== "function")
      throw new Error("Browser ini tidak mendukung pembuatan kode kelas acak yang aman.");
    const bytes = secureCrypto.getRandomValues(new Uint8Array(6));
    return Array.from(bytes, value => alphabet[value & 31]).join("");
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
    sendResult, sendEvent, flush, pendingCount, clearQueue, queue,
    signIn, signOut, session, token, teacherData, createClass, deviceId,
    get url(){ return cfg.url; }
  };
})();
