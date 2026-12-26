/* Hitung Ceria — pembaruan otomatis + tombol "Perbarui sekarang"
   Dipasang di semua halaman. Fungsinya:
     1. memeriksa versi baru setiap halaman dibuka / tab kembali aktif
     2. bila service worker punya versi baru, halaman memuat ulang SEKALI sendiri
     3. menyediakan tombol mengambang "Perbarui sekarang" yang membersihkan
        simpanan lama (cache) lalu memuat ulang — untuk mengatasi tampilan basi.
   Tidak perlu Ctrl+Shift+R lagi. */
(function(){
  /* versi kode yang sedang dipasang (dipakai sebagai label bila sw belum menjawab) */
  var VERSI_APLIKASI = "v130-story-narration-focus";
  var nativeApp = window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform();
  if (nativeApp) {
    if ("serviceWorker" in navigator) navigator.serviceWorker.getRegistrations().then(function(list){ list.forEach(function(reg){ reg.unregister(); }); }).catch(function(){});
    if (window.caches) caches.keys().then(function(keys){ return Promise.all(keys.filter(function(key){return key.indexOf("hitung-ceria-")===0;}).map(function(key){return caches.delete(key);})); }).catch(function(){});
    return;
  }
  if (!("serviceWorker" in navigator) || !location.protocol.startsWith("http")) return;

  var kunci = "hc-muat-ulang-otomatis";

  function muatUlangSekali(){
    // Do not destroy an active story/audio gesture when the service worker
    // finishes installing. The reader resumes the update upon returning home.
    if(typeof window.__hcDeferReload === "function" && window.__hcDeferReload(muatUlangSekali)) return;
    try{
      if (sessionStorage.getItem(kunci) === "1") return;
      sessionStorage.setItem(kunci, "1");
    }catch(e){}
    /* sertakan penanda waktu supaya browser benar-benar mengambil berkas baru
       (tidak memakai salinan HTTP-cache) */
    location.replace(location.pathname + "?v=" + Date.now());
  }
  /* setelah halaman baru benar-benar tampil, izinkan muat-ulang otomatis lagi */
  window.addEventListener("pageshow", function(){
    setTimeout(function(){ try{ sessionStorage.removeItem(kunci); }catch(e){} }, 3000);
  });

  navigator.serviceWorker.addEventListener("message", function(ev){
    var d = ev.data || {};
    if (d.jenis === "hc-versi-baru" || d.jenis === "hc-cache-bersih"){
      try{ sessionStorage.removeItem(kunci); }catch(e){}
      muatUlangSekali();
    }
    if (d.jenis === "hc-versi"){
      window.__hcVersiAktif = d.versi;
      var el = document.getElementById("hcVersi");
      if (el) el.textContent = "versi aplikasi: " + d.versi;
    }
  });

  window.addEventListener("load", function(){
    navigator.serviceWorker.register("sw.js", {updateViaCache:"none"}).then(function(reg){
      function periksa(){ reg.update().catch(function(){}); }
      periksa();
      document.addEventListener("visibilitychange", function(){
        if (document.visibilityState === "visible") periksa();
      });
      setInterval(periksa, 20 * 60 * 1000);
      window.__hcPeriksaVersi = periksa;
      if (reg.waiting) muatUlangSekali();
      reg.addEventListener("updatefound", function(){
        var baru = reg.installing;
        if (!baru) return;
        baru.addEventListener("statechange", function(){
          if (baru.state === "installed" && navigator.serviceWorker.controller) muatUlangSekali();
        });
      });
    }).catch(function(){});
    if (navigator.serviceWorker.controller){
      navigator.serviceWorker.controller.postMessage({jenis:"hc-versi"});
    }
  });

  /* ---------- tombol mengambang ----------
     Hanya muncul di layar lebar (komputer/laptop). Di HP tombol ini tidak
     ditampilkan karena menutupi permainan; pembaruan di HP tetap otomatis. */
  function layarLebar(){ return window.innerWidth >= 480; }   /* tetap tampil di HP, ukuran kecil */

  function pasangTombol(){
    if (!layarLebar()) return;
    if (document.getElementById("hcPerbarui")) return;      /* halaman sudah punya sendiri */
    var kotak = document.createElement("div");
    kotak.setAttribute("data-hc-auto-footer", "");
    kotak.style.cssText = "position:fixed;right:12px;bottom:12px;z-index:9999;text-align:right;" +
      "font-family:system-ui,-apple-system,'Segoe UI',sans-serif";
    var b = document.createElement("button");
    b.id = "hcPerbarui";
    b.type = "button";
    b.title = "Bersihkan simpanan lama lalu muat versi terbaru";
    b.style.cssText = "padding:9px 15px;border:0;border-radius:999px;background:rgba(47,159,214,.94);" +
      "color:#fff;font-size:12.5px;font-weight:800;box-shadow:0 5px 14px rgba(20,60,90,.28);cursor:pointer";
    b.textContent = "⟳ Perbarui";
    b.addEventListener("click", function(){
      b.disabled = true;
      b.textContent = "Memperbarui…";
      var selesai = false;
      function ulang(){
        if (selesai) return;
        selesai = true;
        try{ sessionStorage.removeItem(kunci); }catch(e){}
        location.replace(location.pathname + "?v=" + Date.now());
      }
      setTimeout(ulang, 4000);
      try{
        Promise.resolve(caches.keys().then(function(ks){
          return Promise.all(ks.map(function(k){ return caches.delete(k); }));
        })).catch(function(){}).then(function(){
          if (navigator.serviceWorker.controller){
            navigator.serviceWorker.controller.postMessage({jenis:"hc-muat-ulang-paksa"});
          }
          return navigator.serviceWorker.getRegistration();
        }).then(function(r){ return r && r.update && r.update(); })
          .catch(function(){}).then(function(){ setTimeout(ulang, 600); });
      }catch(e){ ulang(); }
    });
    var ket = document.createElement("div");
    ket.id = "hcVersi";
    ket.style.cssText = "margin-top:3px;font-size:9.5px;font-weight:700;color:rgba(22,50,79,.5)";
    ket.textContent = "versi aplikasi: " + (window.__hcVersiAktif || VERSI_APLIKASI);
    kotak.appendChild(b);
    kotak.appendChild(ket);
    document.body.appendChild(kotak);
  }
  if (document.readyState === "complete" || document.readyState === "interactive"){
    setTimeout(pasangTombol, 800);
  } else {
    window.addEventListener("load", function(){ setTimeout(pasangTombol, 800); });
  }
})();
