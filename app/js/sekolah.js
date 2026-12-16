/* Hitung Ceria — PENGATURAN SEKOLAH
   Dipakai 3 pihak:
     1. Sekolah (lewat Dashboard Admin → "Sesuaikan Menu") : menyusun menu mana
        yang tampil, urutannya, dan menandai menu baru; lalu menekan
        "Buat kode pengaturan" → dapat teks singkat untuk dibagikan.
     2. Guru/orang tua di perangkat lain : menempelkan kode itu di menu
        "Sesuaikan Menu", atau cukup membuka tautan ?sekolah=<kode>.
     3. Aplikasi : menyembunyikan menu yang dimatikan, mengurutkan ulang menu,
        dan menampilkan lencana "BARU" pada menu yang ditandai.

   Contoh kode pengaturan:
     HCS1-<isi>   isi = base64(JSON) yang sudah di-encode aman untuk URL
   Isi JSON: {"n":"SD Tunas Ceria","m":["huruf","kosakata","hijaiyah"],
              "b":["huruf"],"w":"#2f9fd6"}
*/
(function(){
  "use strict";

  /* daftar menu yang boleh diatur (kunci = nama berkas html tanpa .html) */
  var MENU = [
    {k:"belajar",  nama:"Pusat Belajar",      ikon:"🎯"},
    {k:"flashcard",nama:"Flash Card",         ikon:"🃏"},
    {k:"mewarnai", nama:"Mewarnai",           ikon:"🎨"},
    {k:"story",    nama:"Cerita Rakyat",      ikon:"📖"},
    {k:"tracing",  nama:"Latihan Menulis",    ikon:"✍️"},
    {k:"print",    nama:"Cetak",              ikon:"🖨️"},
    {k:"huruf",    nama:"Belajar Huruf A–Z",  ikon:"🔤"},
    {k:"kosakata", nama:"Kosakata 11 Bahasa", ikon:"🍎"},
    {k:"hijaiyah", nama:"Hijaiyah",           ikon:"🕌"},
    {k:"situs",    nama:"Tentang Sekolah",    ikon:"🏫"}
  ];
  var SEMUA = MENU.map(function(m){ return m.k; });
  var KUNCI = "hc-sekolah-v1";

  function bawaan(){
    return {n:"", m:SEMUA.slice(), b:[], w:"#2f9fd6"};
  }

  function baca(){
    var d = bawaan();
    try{
      var mentah = localStorage.getItem(KUNCI);
      if (mentah){
        var x = JSON.parse(mentah);
        if (x && typeof x === "object"){
          if (typeof x.n === "string") d.n = x.n;
          if (Array.isArray(x.m)) d.m = x.m.filter(function(k){ return SEMUA.indexOf(k) >= 0; });
          if (Array.isArray(x.b)) d.b = x.b.filter(function(k){ return SEMUA.indexOf(k) >= 0; });
          if (typeof x.w === "string" && /^#[0-9a-f]{6}$/i.test(x.w)) d.w = x.w;
        }
      }
    }catch(e){}
    if (!d.m.length) d.m = SEMUA.slice();          /* jangan sampai semua menu hilang */
    return d;
  }

  function simpan(d){
    try{ localStorage.setItem(KUNCI, JSON.stringify(d)); }catch(e){}
    terapkan();
    document.dispatchEvent(new CustomEvent("hc-sekolah-berubah", {detail:d}));
  }

  function reset(){
    try{ localStorage.removeItem(KUNCI); }catch(e){}
    terapkan();
    document.dispatchEvent(new CustomEvent("hc-sekolah-berubah", {detail:bawaan()}));
  }

  /* ---- kode pengaturan (bisa dibagikan / ditempel) ---- */
  function keKode(d){
    var isi = {
      n: d.n, m: d.m, b: d.b, w: d.w
    };
    var json = JSON.stringify(isi);
    var b64 = btoa(unescape(encodeURIComponent(json)))
      .replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
    return "HCS1-" + b64;
  }

  function dariKode(kode){
    if (!kode) return null;
    kode = String(kode).trim();
    var i = kode.indexOf("HCS1-");
    if (i !== 0) return null;
    var b64 = kode.slice(5).replace(/-/g,"+").replace(/_/g,"/");
    while (b64.length % 4) b64 += "=";
    try{
      var json = decodeURIComponent(escape(atob(b64)));
      var x = JSON.parse(json);
      var d = bawaan();
      if (typeof x.n === "string") d.n = x.n;
      if (Array.isArray(x.m)) d.m = x.m.filter(function(k){ return SEMUA.indexOf(k) >= 0; });
      if (Array.isArray(x.b)) d.b = x.b.filter(function(k){ return SEMUA.indexOf(k) >= 0; });
      if (typeof x.w === "string" && /^#[0-9a-f]{6}$/i.test(x.w)) d.w = x.w;
      if (!d.m.length) d.m = SEMUA.slice();
      return d;
    }catch(e){ return null; }
  }

  /* ---- terapkan ke halaman ---- */
  function terapkan(){
    var d = baca();
    /* 1. sembunyikan / urutkan kartu menu */
    var wadah = document.getElementById("learn-menu");
    if (wadah){
      var kartu = {};
      Array.prototype.forEach.call(wadah.querySelectorAll("a.lm-card"), function(a){
        var k = (a.getAttribute("href") || "").replace(".html","");
        kartu[k] = a;
      });
      Object.keys(kartu).forEach(function(k){
        kartu[k].style.display = (d.m.indexOf(k) >= 0) ? "" : "none";
        /* lencana BARU */
        var ada = kartu[k].querySelector(".lm-baru");
        if (d.b.indexOf(k) >= 0){
          if (!ada){
            var s = document.createElement("span");
            s.className = "lm-baru";
            s.textContent = "BARU";
            s.style.cssText = "position:absolute;top:-7px;right:-6px;background:#ff6b6b;color:#fff;" +
              "font-size:9.5px;font-weight:900;letter-spacing:.4px;padding:2px 6px;border-radius:9px;" +
              "box-shadow:0 3px 8px rgba(255,107,107,.45)";
            kartu[k].style.position = "relative";
            kartu[k].appendChild(s);
          }
        } else if (ada){ ada.remove(); }
      });
      /* urutkan: menu yang dipilih lebih dulu, sesuai urutan pilihan sekolah */
      d.m.forEach(function(k){
        if (kartu[k]) wadah.appendChild(kartu[k]);
      });
      Object.keys(kartu).forEach(function(k){
        if (d.m.indexOf(k) < 0) wadah.appendChild(kartu[k]);
      });
    }
    /* 2. nama sekolah */
    if (d.n){
      var judul = document.getElementById("sch-name");
      if (judul){ judul.textContent = d.n; judul.style.display = ""; }
      document.title = d.n + " — Hitung Ceria";
    } else {
      var j2 = document.getElementById("sch-name");
      if (j2) j2.style.display = "none";
    }
    /* 3. warna tema sekolah (hanya aksen tombol, tidak merusak tampilan) */
    if (d.w && d.w.toLowerCase() !== "#2f9fd6"){
      document.documentElement.style.setProperty("--hc-aksen", d.w);
    }
    return d;
  }

  /* ---- tautan ?sekolah=<kode> : simpan lalu bersihkan alamat ---- */
  (function(){
    try{
      var p = new URLSearchParams(location.search);
      var kode = p.get("sekolah") || p.get("s");
      if (kode){
        var d = dariKode(kode);
        if (d){
          localStorage.setItem(KUNCI, JSON.stringify(d));
          p.delete("sekolah"); p.delete("s");
          var sisa = p.toString();
          history.replaceState(null, "", location.pathname + (sisa ? "?" + sisa : ""));
        }
      }
    }catch(e){}
  })();

  window.HCSekolah = {
    MENU: MENU, SEMUA: SEMUA,
    baca: baca, simpan: simpan, reset: reset,
    keKode: keKode, dariKode: dariKode, terapkan: terapkan
  };

  if (document.readyState === "loading"){
    document.addEventListener("DOMContentLoaded", terapkan);
  } else {
    terapkan();
  }
})();
