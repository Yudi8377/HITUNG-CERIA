/* ============================================================
   admin-sync.js — Enkripsi PIN + sinkronisasi Supabase (opsional)
   Dashboard TETAP berjalan penuh tanpa internet.
   Keamanan:
     - PIN disimpan sebagai hash SHA-256 (tidak pernah teks asli).
     - Sinkronisasi memakai Supabase Auth (email + sandi admin), bukan
       anon key telanjang, sehingga RLS bisa membatasi ke role authenticated.
     - Tidak ada data pribadi anak di modul ini (hanya data sekolah).
   ============================================================ */
(function(){
  const KUNCI_AUTH = "hc-admin-auth-v1";
  const KUNCI_CLOUD = "hc-admin-cloud-v1";
  const PIN_AWAL = "2468";      // PIN pabrik, wajib diganti admin

  /* ---------------- hash ---------------- */
  async function sha256(teks){
    // Jalur utama: WebCrypto (hanya tersedia di https / localhost)
    try{
      if (window.crypto && crypto.subtle && crypto.subtle.digest){
        const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(teks));
        return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,"0")).join("");
      }
    }catch(e){}
    // Cadangan: SHA-256 murni JavaScript.
    // PENTING: dulu cadangannya algoritma lain (bukan SHA-256), sehingga PIN yang
    // disimpan saat aplikasi dibuka lewat http:// TIDAK cocok saat dibuka lewat
    // https:// (dan sebaliknya) → muncul "PIN salah" walau PIN-nya benar.
    // Sekarang hash-nya sama di semua kondisi.
    return sha256Js(teks);
  }

  /* --- SHA-256 implementasi murni JS (sama hasilnya dengan WebCrypto) --- */
  function sha256Js(teks){
    const K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
      0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
      0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
      0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
      0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
      0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
      0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
      0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    let H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    const bytes = new TextEncoder().encode(teks);
    const l = bytes.length;
    const withPad = new Uint8Array(((l + 9 + 63) >> 6) << 6);
    withPad.set(bytes);
    withPad[l] = 0x80;
    const bitLen = l * 8;
    withPad[withPad.length - 1] = bitLen & 0xff;
    withPad[withPad.length - 2] = (bitLen >>> 8) & 0xff;
    withPad[withPad.length - 3] = (bitLen >>> 16) & 0xff;
    withPad[withPad.length - 4] = (bitLen >>> 24) & 0xff;
    const w = new Array(64);
    for (let off = 0; off < withPad.length; off += 64){
      for (let i = 0; i < 16; i++){
        w[i] = (withPad[off+i*4] << 24) | (withPad[off+i*4+1] << 16) |
               (withPad[off+i*4+2] << 8) | withPad[off+i*4+3];
      }
      for (let i = 16; i < 64; i++){
        const s0 = (rotr(w[i-15],7) ^ rotr(w[i-15],18) ^ (w[i-15] >>> 3));
        const s1 = (rotr(w[i-2],17) ^ rotr(w[i-2],19) ^ (w[i-2] >>> 10));
        w[i] = (w[i-16] + s0 + w[i-7] + s1) | 0;
      }
      let [a,b,c,d,e,f,g,h] = H;
      for (let i = 0; i < 64; i++){
        const S1 = rotr(e,6) ^ rotr(e,11) ^ rotr(e,25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K[i] + w[i]) | 0;
        const S0 = rotr(a,2) ^ rotr(a,13) ^ rotr(a,22);
        const mj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + mj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0;
        d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H = [(H[0]+a)|0,(H[1]+b)|0,(H[2]+c)|0,(H[3]+d)|0,
           (H[4]+e)|0,(H[5]+f)|0,(H[6]+g)|0,(H[7]+h)|0];
    }
    return H.map(x => (x >>> 0).toString(16).padStart(8,"0")).join("");
    function rotr(x,n){ return (x >>> n) | (x << (32 - n)); }
  }

  /* ---------------- PIN ---------------- */
  function auth(){
    try{ return JSON.parse(localStorage.getItem(KUNCI_AUTH) || "null") || { pinHash:null, sesi:0 }; }
    catch(e){ return { pinHash:null, sesi:0 }; }
  }
  function simpanAuth(a){ try{ localStorage.setItem(KUNCI_AUTH, JSON.stringify(a)); }catch(e){} }

  async function sudahDiatur(){
    const a = auth();
    /* PIN lama yang tersimpan dengan algoritma cadangan versi lama tidak akan
       pernah cocok lagi. Bila hash-nya bukan SHA-256 (64 heksadesimal), setel
       ulang ke PIN pabrik agar admin tidak terkunci di luar. */
    if (a.pinHash && !/^[0-9a-f]{64}$/.test(a.pinHash)){
      const h = await sha256(PIN_AWAL);
      simpanAuth({ pinHash:h, sesi:0, bawaan:true });
      return false;
    }
    if (a.pinHash) return true;
    const h = await sha256(PIN_AWAL);
    /* kunjungan pertama: PIN pabrik dipasang, tetapi sesi TIDAK dibuka
       (admin tetap harus mengetik PIN) */
    simpanAuth({ pinHash:h, sesi:0, bawaan:true });
    return false;                       // false = masih PIN pabrik
  }
  async function cekPin(pin){
    const a = auth();
    if (!a.pinHash){ await sudahDiatur(); return cekPin(pin); }
    if (await sha256(String(pin)) === a.pinHash){
      a.sesi = Date.now(); a.gagal = 0; simpanAuth(a); return true;
    }
    a.gagal = (a.gagal||0)+1; a.blokir = a.gagal >= 5 ? Date.now()+60000 : (a.blokir||0);
    simpanAuth(a);
    return false;
  }
  async function gantiPin(lama, baru){
    if (!await cekPin(lama)) return { ok:false, pesan:"PIN lama salah" };
    if (!/^\d{4,8}$/.test(String(baru))) return { ok:false, pesan:"PIN harus 4–8 angka" };
    const a = auth();
    a.pinHash = await sha256(String(baru)); delete a.bawaan; a.sesi = Date.now(); simpanAuth(a);
    return { ok:true, pesan:"PIN diganti" };
  }
  function blokirSisa(){
    const a = auth();
    return a.blokir && a.blokir > Date.now() ? Math.ceil((a.blokir-Date.now())/1000) : 0;
  }
  function sesiAktif(menit){
    const a = auth();
    const batas = (menit || 30) * 60 * 1000;
    return a.sesi && (Date.now() - a.sesi) < batas;
  }
  function kunci(){ const a = auth(); a.sesi = 0; simpanAuth(a); }
  function masihBawaan(){ return !!auth().bawaan; }

  /* ---------------- Supabase ---------------- */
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
  function cloud(){
    let c;
    try{ c = JSON.parse(localStorage.getItem(KUNCI_CLOUD) || "null"); }catch(e){}
    if (!c || typeof c !== "object" || Array.isArray(c)) c = { url:"", key:"", email:"", token:null, kedaluwarsa:0 };
    let changed = false;
    // Refresh token versi lama tidak dipakai; hapus dari localStorage.
    if (Object.prototype.hasOwnProperty.call(c, "refresh")){ delete c.refresh; changed = true; }
    if (c.token && (!Number.isFinite(Number(c.kedaluwarsa)) || Number(c.kedaluwarsa) <= Date.now())){
      c.token = null; c.kedaluwarsa = 0; changed = true;
    }
    const url = normalizeUrl(c.url);
    const key = String(c.key || "").trim();
    if ((c.url || c.key) && (!url || !key || isSecretKey(key))){
      c.url = ""; c.key = ""; c.token = null; c.kedaluwarsa = 0;
      changed = true;
    } else if (url && key){
      if (c.url !== url || c.key !== key) changed = true;
      c.url = url; c.key = key;
    }
    if (changed) simpanCloud(c);
    return c;
  }
  function simpanCloud(c){ try{ localStorage.setItem(KUNCI_CLOUD, JSON.stringify(c)); }catch(e){} }
  function atur(url, key, email){
    const normalizedUrl = normalizeUrl(url);
    const publicKey = String(key || "").trim();
    if (!normalizedUrl || !publicKey || isSecretKey(publicKey)) return false;
    const c = cloud();
    if (c.url !== normalizedUrl || c.key !== publicKey){
      c.token = null; c.refresh = null; c.kedaluwarsa = 0;
    }
    c.url = normalizedUrl;
    c.key = publicKey;
    c.email = String(email||"").trim();
    simpanCloud(c);
    return true;
  }
  function terkonfigurasi(){ const c = cloud(); return !!(c.url && c.key); }
  function masuk(){ const c = cloud(); return !!(c.token && c.kedaluwarsa > Date.now()+5000); }

  async function minta(url, opsi){
    const c = cloud();
    const opt = opsi || {};
    const h = Object.assign({
      apikey: c.key,
      "Content-Type": "application/json"
    }, opt.headers || {});
    if (c.token) h.Authorization = "Bearer " + c.token;
    else h.Authorization = "Bearer " + c.key;
    const res = await fetch(c.url + url, Object.assign({}, opt, { headers:h }));
    const teks = await res.text();
    let data = null; try{ data = teks ? JSON.parse(teks) : null; }catch(e){ data = teks; }
    if (!res.ok){
      const pesan = (data && (data.message || data.error_description || data.hint)) || ("HTTP " + res.status);
      const err = new Error(pesan); err.status = res.status; err.data = data; throw err;
    }
    return data;
  }

  async function login(email, sandi){
    const c = cloud();
    if (!c.url || !c.key) throw new Error("URL & anon key Supabase belum diisi");
    const res = await fetch(c.url + "/auth/v1/token?grant_type=password", {
      method:"POST", headers:{ apikey:c.key, "Content-Type":"application/json" },
      body: JSON.stringify({ email: email || c.email, password: sandi })
    });
    const d = await res.json().catch(()=>({}));
    if (!res.ok) throw new Error(d.error_description || d.msg || "Email/sandi ditolak");
    c.email = email || c.email;
    c.token = d.access_token;
    c.kedaluwarsa = Date.now() + ((d.expires_in || 3600) * 1000);
    simpanCloud(c);
    return true;
  }
  function keluarCloud(){ const c = cloud(); c.token = null; c.refresh = null; c.kedaluwarsa = 0; simpanCloud(c); }

  async function uji(){
    if (!terkonfigurasi()) return { ok:false, pesan:"Isi Project URL dan anon key Supabase dulu (menu Pengaturan)." };
    try{
      const d = await minta("/rest/v1/admin_sekolah?select=id&limit=1");
      return { ok:true, pesan:"Terhubung. Tabel admin terbaca (" + (d?d.length:0) + " baris uji)." };
    }catch(e){
      if (e.status === 404) return { ok:false, pesan:"Tabel belum ada — jalankan supabase/admin-sync.sql dulu." };
      if (e.status === 401 || e.status === 403) return { ok:false, pesan:"Kunci ditolak / belum masuk: " + e.message };
      return { ok:false, pesan:e.message };
    }
  }

  const TABEL = ["sekolah","paket","langganan","tiket","pengumuman","audit"];

  async function dorong(){
    if (!masuk()) throw new Error("Masuk sebagai admin cloud dulu");
    const D = window.AdminData; const db = D.muat();
    const waktu = new Date().toISOString();
    const hasil = {};
    const kirim = async (tabel, baris) => {
      if (!baris.length){ hasil[tabel] = 0; return; }
      await minta("/rest/v1/" + tabel, {
        method:"POST",
        headers:{ Prefer:"resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify(baris)
      });
      hasil[tabel] = baris.length;
    };
    await kirim("admin_sekolah", db.sekolah.map(s=>({
      id:s.id, nama:s.nama, kota:s.kota, kontak:s.kontak, tahap:s.tahap,
      paket:s.paket, siswa:s.siswa, catatan:s.catatan||null, updated_at:waktu })));
    await kirim("admin_paket", db.paket.map(p=>({
      id:p.id, nama:p.nama, harga:p.harga, fitur:p.fitur||[], updated_at:waktu })));
    await kirim("admin_langganan", db.langganan.map(l=>({
      id:l.id, sekolah_id:l.sekolahId, paket:l.paket, mulai:l.mulai,
      berakhir:l.berakhir, status:l.status, nilai:l.nilai||0, updated_at:waktu })));
    await kirim("admin_tiket", db.tiket.map(t=>({
      id:t.id, sekolah_id:t.sekolahId, judul:t.judul, isi:t.isi, prioritas:t.prioritas,
      status:t.status, dibuat:t.dibuat, balasan:t.balasan||[], updated_at:waktu })));
    await kirim("admin_pengumuman", (db.cms.pengumuman||[]).map(p=>({
      id:p.id, teks:p.teks, aktif:!!p.aktif, mulai:p.mulai||null, akhir:p.akhir||null, updated_at:waktu })));
    await kirim("admin_audit", (db.audit||[]).slice(0,200).map((a,i)=>({
      id:"AU" + (a.waktu||"").replace(/\D/g,"") + "-" + i,
      waktu:a.waktu, aktor:a.aktor, aksi:a.aksi, detail:a.detail, updated_at:waktu })));
    return hasil;
  }

  async function tarik(){
    if (!masuk()) throw new Error("Masuk sebagai admin cloud dulu");
    const D = window.AdminData; const db = D.muat();
    const ambil = (t) => minta("/rest/v1/" + t + "?select=*&order=updated_at.desc&limit=500").catch(()=>[]);
    const [sek, pak, lan, tik, pgu] = await Promise.all([
      ambil("admin_sekolah"), ambil("admin_paket"), ambil("admin_langganan"),
      ambil("admin_tiket"), ambil("admin_pengumuman")
    ]);
    if (sek.length) db.sekolah = sek.map(s=>({
      id:s.id, nama:s.nama, kota:s.kota, kontak:s.kontak, tahap:s.tahap,
      paket:s.paket, siswa:s.siswa||0, catatan:s.catatan||"" }));
    if (pak.length) db.paket = pak.map(p=>({ id:p.id, nama:p.nama, harga:p.harga, fitur:p.fitur||[] }));
    if (lan.length) db.langganan = lan.map(l=>({
      id:l.id, sekolahId:l.sekolah_id, paket:l.paket, mulai:l.mulai,
      berakhir:l.berakhir, status:l.status, nilai:l.nilai||0 }));
    if (tik.length) db.tiket = tik.map(t=>({
      id:t.id, sekolahId:t.sekolah_id, judul:t.judul, isi:t.isi, prioritas:t.prioritas,
      status:t.status, dibuat:t.dibuat, balasan:t.balasan||[] }));
    if (pgu.length) db.cms.pengumuman = pgu.map(p=>({
      id:p.id, teks:p.teks, aktif:!!p.aktif, mulai:p.mulai, akhir:p.akhir }));
    D.simpan();
    return { sekolah:sek.length, paket:pak.length, langganan:lan.length, tiket:tik.length, pengumuman:pgu.length };
  }

  /* ---------------- ekspor CSV untuk laporan bulanan ---------------- */
  function csvLaporan(lap){
    const b = lap || (window.AdminData ? window.AdminData.laporanBulan() : {});
    const baris = [
      ["Bagian","Nilai"],
      ["Bulan", b.bulan],
      ["Sekolah terdaftar", b.sekolah.total],
      ["Sekolah aktif", b.sekolah.aktif],
      ["Siswa", b.siswa],
      ["Nilai langganan (Rp)", b.nilaiLangganan],
      ["Tiket masuk", b.tiket.total],
      ["Tiket dijawab AI", b.tiket.dijawabAi],
      ["Tiket selesai", b.tiket.selesai],
      ["Tiket perlu petugas", b.tiket.perluPetugas],
      ["Kesehatan aplikasi (%)", b.kesehatan],
      ["Mutu produk (%)", b.mutu]
    ];
    Object.keys(b.sekolah.tahap || {}).forEach(k => baris.push(["Tahap " + k, b.sekolah.tahap[k]]));
    return baris.map(r => r.join(",")).join("\n");
  }

  window.AdminSync = {
    sudahDiatur, cekPin, gantiPin, sesiAktif, kunci, blokirSisa, masihBawaan,
    atur, terkonfigurasi, masuk, keluarCloud, login, uji, dorong, tarik, minta,
    csvLaporan, cloud, sha256
  };
})();
