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
    try{
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(teks));
      return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,"0")).join("");
    }catch(e){
      // fallback bila crypto.subtle tidak tersedia (http biasa)
      let h = 5381;
      for (let i=0;i<teks.length;i++) h = ((h<<5)+h+teks.charCodeAt(i))|0;
      return "fallback:" + (h>>>0).toString(16);
    }
  }

  /* ---------------- PIN ---------------- */
  function auth(){
    try{ return JSON.parse(localStorage.getItem(KUNCI_AUTH) || "null") || { pinHash:null, sesi:0 }; }
    catch(e){ return { pinHash:null, sesi:0 }; }
  }
  function simpanAuth(a){ try{ localStorage.setItem(KUNCI_AUTH, JSON.stringify(a)); }catch(e){} }

  async function sudahDiatur(){
    const a = auth();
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
  function cloud(){
    try{ return JSON.parse(localStorage.getItem(KUNCI_CLOUD) || "null") ||
      { url:"", key:"", email:"", token:null, kedaluwarsa:0 }; }
    catch(e){ return { url:"", key:"", email:"", token:null, kedaluwarsa:0 }; }
  }
  function simpanCloud(c){ try{ localStorage.setItem(KUNCI_CLOUD, JSON.stringify(c)); }catch(e){} }
  function atur(url, key, email){
    const c = cloud();
    c.url = String(url||"").trim().replace(/\/+$/,"");
    c.key = String(key||"").trim();
    c.email = String(email||"").trim();
    simpanCloud(c);
    return terkonfigurasi();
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
    c.refresh = d.refresh_token;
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
