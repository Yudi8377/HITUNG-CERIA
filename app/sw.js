/* Hitung Ceria — service worker
   Prinsip: inti aplikasi di-precache (kecil & cepat), aset besar (audio, PDF, gambar)
   disimpan saat dipakai sehingga pemasangan pertama tidak berat. */
const VERSI = "v130-story-narration-focus";
const CACHE_INTI = "hitung-ceria-inti-" + VERSI;
const CACHE_ASET = "hitung-ceria-aset-" + VERSI;

const INTI = [
  "./audio/questions-id-v2/compare-quantity.mp3",
  "./audio/questions-id-v2/compare-number.mp3",
  "./audio/questions-id-v2/pattern-next.mp3",
  "./audio/questions-id-v2/shape-circle.mp3",
  "./audio/questions-id-v2/shape-square.mp3",
  "./audio/questions-id-v2/shape-triangle.mp3",
  "./audio/questions-id-v2/shape-rectangle.mp3",
  "./audio/questions-id-v2/shape-star.mp3",
  "./audio/questions-id-v2/shape-hexagon.mp3",
  "./audio/questions-id-v2/shape-heart.mp3",

  "./audio/questions-id-v2/who-plays.mp3",
  "./audio/questions-id-v2/math-correct.mp3",
  "./audio/questions-id-v2/math-retry.mp3",
  "./audio/questions-id-v2/math-complete.mp3",
  "./audio/questions-id-v2/answer-0.mp3",
  "./audio/questions-id-v2/answer-1.mp3",
  "./audio/questions-id-v2/answer-2.mp3",
  "./audio/questions-id-v2/answer-3.mp3",
  "./audio/questions-id-v2/answer-4.mp3",
  "./audio/questions-id-v2/answer-5.mp3",

  "./audio/questions-id-v2/where-to.mp3",
  "./audio/questions-id-v2/sub-3-1.mp3",
  "./audio/questions-id-v2/praise-great.mp3",
  "./audio/questions-id-v2/praise-super.mp3",
  "./audio/questions-id-v2/praise-good.mp3",
  "./audio/questions-id-v2/praise-perfect.mp3",
  "./audio/questions-id-v2/try-again.mp3",
  "./audio/questions-id-v2/letters-apple-initial.mp3",
  "./audio/questions-id-v2/toba-00.mp3",
  "./audio/questions-id-v2/toba-01.mp3",

  "./audio/questions-id-v1/answer-0.mp3",
  "./audio/questions-id-v1/answer-1.mp3",
  "./audio/questions-id-v1/answer-2.mp3",
  "./audio/questions-id-v1/answer-3.mp3",
  "./audio/questions-id-v1/answer-4.mp3",
  "./audio/questions-id-v1/answer-5.mp3",
  "./audio/questions-id-v1/math-correct.mp3",
  "./audio/questions-id-v1/math-retry.mp3",
  "./audio/questions-id-v1/math-complete.mp3",
  "./audio/questions-id-v1/word-correct.mp3",

  "./audio/questions-id-v1/praise-great.mp3",
  "./audio/questions-id-v1/praise-super.mp3",
  "./audio/questions-id-v1/praise-good.mp3",
  "./audio/questions-id-v1/praise-perfect.mp3",
  "./audio/questions-id-v1/try-again.mp3",
  "./audio/questions-id-v1/result-perfect.mp3",
  "./audio/questions-id-v1/result-good.mp3",
  "./audio/questions-id-v1/result-retry.mp3",
  "./audio/questions-id-v1/hint-count.mp3",
  "./audio/questions-id-v1/voice-on.mp3",

  "./audio/questions-id-v1/sub-2-1.mp3",
  "./audio/questions-id-v1/sub-3-1.mp3",
  "./audio/questions-id-v1/sub-3-2.mp3",
  "./audio/questions-id-v1/sub-4-1.mp3",
  "./audio/questions-id-v1/sub-4-2.mp3",
  "./audio/questions-id-v1/sub-4-3.mp3",
  "./audio/questions-id-v1/sub-5-1.mp3",
  "./audio/questions-id-v1/sub-5-2.mp3",
  "./audio/questions-id-v1/sub-5-3.mp3",
  "./audio/questions-id-v1/sub-5-4.mp3",

  "./audio/questions-id-v1/add-1-1.mp3",
  "./audio/questions-id-v1/add-1-2.mp3",
  "./audio/questions-id-v1/add-1-3.mp3",
  "./audio/questions-id-v1/add-1-4.mp3",
  "./audio/questions-id-v1/add-2-1.mp3",
  "./audio/questions-id-v1/add-2-2.mp3",
  "./audio/questions-id-v1/add-2-3.mp3",
  "./audio/questions-id-v1/add-3-1.mp3",
  "./audio/questions-id-v1/add-3-2.mp3",
  "./audio/questions-id-v1/add-4-1.mp3",

  "./js/indonesian-question-audio.js",
  "./audio/questions-id-v1/where-to.mp3",
  "./audio/questions-id-v1/who-plays.mp3",
  "./audio/questions-id-v1/count-duck.mp3",
  "./audio/questions-id-v1/count-apple.mp3",
  "./audio/questions-id-v1/count-ball.mp3",
  "./audio/questions-id-v1/count-star.mp3",
  "./audio/questions-id-v1/count-fish.mp3",
  "./audio/questions-id-v1/count-carrot.mp3",
  "./audio/questions-id-v1/count-cookie.mp3",
  "./audio/questions-id-v1/count-balloon.mp3",

  "./js/exact-question-audio.js",
  "./audio/questions-ar-v1/count.mp3",
  "./audio/questions-ar-v1/tap-all.mp3",
  "./audio/questions-ar-v1/compare.mp3",
  "./audio/questions-ar-v1/bigger.mp3",
  "./audio/questions-ar-v1/order.mp3",
  "./audio/questions-ar-v1/pattern.mp3",
  "./audio/questions-ar-v1/first.mp3",
  "./audio/questions-ar-v1/build.mp3",
  "./audio/questions-ar-v1/lower.mp3",
  "./audio/questions-ar-v1/upper.mp3",

  "./js/recorded-guidance.js",
  "./audio/guidance-id-ar-v1/id-arithmetic.mp3",
  "./audio/guidance-id-ar-v1/id-letters.mp3",
  "./audio/guidance-id-ar-v1/id-story.mp3",
  "./audio/guidance-id-ar-v1/ar-welcome.mp3",
  "./audio/guidance-id-ar-v1/ar-count.mp3",
  "./audio/guidance-id-ar-v1/ar-compare.mp3",
  "./audio/guidance-id-ar-v1/ar-arithmetic.mp3",
  "./audio/guidance-id-ar-v1/ar-pattern.mp3",
  "./audio/guidance-id-ar-v1/ar-shape.mp3",
  "./audio/guidance-id-ar-v1/ar-letters.mp3",

  "./js/speech-text.js",
  "./js/voice-diagnostics.js",
  "./js/world-locales.js",
  "./js/home-guide.js",
  "./js/update-guard.js",
  "./js/world-narration.js",
  "./js/learning-speech.js",
  "./js/natural-narration.js",
  "./audio/narration-id-v1/where-to.mp3",
  "./audio/narration-id-v1/who-plays.mp3",
  "./audio/narration-id-v1/count-duck.mp3",
  "./audio/narration-id-v1/count-apple.mp3",
  "./audio/narration-id-v1/count-ball.mp3",
  "./audio/narration-id-v1/count-star.mp3",
  "./audio/narration-id-v1/count-fish.mp3",
  "./audio/narration-id-v1/count-carrot.mp3",
  "./audio/narration-id-v1/count-cookie.mp3",
  "./audio/narration-id-v1/count-balloon.mp3",
  "./audio/narration-id-v1/tap-all-duck.mp3",
  "./audio/narration-id-v1/tap-all-apple.mp3",
  "./audio/narration-id-v1/tap-all-ball.mp3",
  "./audio/narration-id-v1/tap-all-star.mp3",
  "./audio/narration-id-v1/tap-all-fish.mp3",
  "./audio/narration-id-v1/tap-all-carrot.mp3",
  "./audio/narration-id-v1/tap-all-cookie.mp3",
  "./audio/narration-id-v1/tap-all-balloon.mp3",
  "./audio/narration-id-v1/compare-number.mp3",
  "./audio/narration-id-v1/compare-quantity.mp3",
  "./audio/narration-id-v1/praise-great.mp3",
  "./audio/narration-id-v1/praise-super.mp3",
  "./audio/narration-id-v1/praise-good.mp3",
  "./audio/narration-id-v1/praise-perfect.mp3",
  "./audio/narration-id-v1/try-again.mp3",
  "./audio/narration-id-v1/result-perfect.mp3",
  "./audio/narration-id-v1/result-good.mp3",
  "./audio/narration-id-v1/result-retry.mp3",
  "./audio/narration-id-v1/hint-count.mp3",
  "./audio/narration-id-v1/compare-order.mp3",
  "./audio/narration-id-v1/pattern-next.mp3",
  "./audio/narration-id-v1/shape-star.mp3",
  "./audio/narration-id-v1/shape-heart.mp3",
  "./audio/narration-id-v1/shape-circle.mp3",
  "./audio/narration-id-v1/shape-rectangle.mp3",
  "./audio/narration-id-v1/shape-square.mp3",
  "./audio/narration-id-v1/shape-hexagon.mp3",
  "./audio/narration-id-v1/shape-triangle.mp3",
  "./audio/narration-id-v1/voice-on.mp3",
  "./audio/narration-id-v1/letters-apple-initial.mp3",
  "./audio/narration-id-v1/tap-number-1.mp3",
  "./audio/narration-id-v1/tap-number-2.mp3",
  "./audio/narration-id-v1/tap-number-3.mp3",
  "./audio/narration-id-v1/tap-number-4.mp3",
  "./audio/narration-id-v1/tap-number-5.mp3",
  "./audio/narration-id-v1/tap-number-6.mp3",
  "./audio/narration-id-v1/tap-number-7.mp3",
  "./audio/narration-id-v1/tap-number-8.mp3",
  "./audio/narration-id-v1/tap-number-9.mp3",
  "./audio/narration-id-v1/tap-number-10.mp3",
  "./audio/narration-id-v1/number-1.mp3",
  "./audio/narration-id-v1/number-2.mp3",
  "./audio/narration-id-v1/number-3.mp3",
  "./audio/narration-id-v1/number-4.mp3",
  "./audio/narration-id-v1/number-5.mp3",
  "./audio/narration-id-v1/number-6.mp3",
  "./audio/narration-id-v1/number-7.mp3",
  "./audio/narration-id-v1/number-8.mp3",
  "./audio/narration-id-v1/number-9.mp3",
  "./audio/narration-id-v1/number-10.mp3",


  "./js/footer-autohide.js",
  "./css/adaptive-layout.css",
  "./css/language-fonts.css",
  "./js/adaptive-layout.js",
  "./js/module-labels.js",
  "./guru/index.html",
  "./guru/manifest-guru.json",
  "./guru/js/guru-data.js",
  "./index.html",
  "./matematika.html",
  "./literasi.html",
  "./css/learning.css",
  "./js/learning-language.js",
  "./js/learning-path.js",
  "./js/matematika.js",
  "./js/literasi.js",
  "./mewarnai.html",
  "./hijaiyah.html",
  "./kosakata.html",
  "./huruf.html",
  "./situs.html",
  "./flashcard.html",
  "./tracing.html",
  "./story.html",
  "./print.html",
  "./report.html",
  "./dashboard.html",
  "./js/ai-agents.js",
  "./js/kamus11.js",
  "./css/app.css",
  "./fonts/baloo2-extrabold.woff2",
  "./fonts/baloo2-bold.woff2",
  "./js/three.min.js",
  "./js/i18n.js",
  "./js/audio.js",
  "./js/store.js",
  "./js/world.js",
  "./js/curriculum.js",
  "./js/game.js",
  "./js/supabase.js",
  "./js/config-cloud.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./js/cerita.js",
  "./js/cerita-language.js",
  "./js/cerita-terjemahan/sangkuriang.js",
  "./js/cerita-terjemahan/lutung.js",
  "./js/cerita-terjemahan/jaka.js",
  "./js/cerita-terjemahan/arab-remaining.js",
  "./audio/cerita/ar/manifest.js",
  "./js/cerita-player.js",
  "./js/cerita-terjemahan/toba.js",
  "./js/cerita-terjemahan/malin.js",
  "./js/cerita-terjemahan/timun.js",
  "./js/cerita-terjemahan/keong.js",
  "./js/cerita-terjemahan/kancil.js",
  "./js/cerita-terjemahan/kancil2.js",
  "./js/cerita-terjemahan/surabaya.js",
  "./js/cerita-terjemahan/batu.js",
  "./js/cerita-terjemahan/bromo.js",
  "./js/cerita-terjemahan/banyuwangi.js",
  "./js/cerita-terjemahan/cindelaras.js",
  "./js/cerita-terjemahan/putrihijau.js",
  "./js/cerita-terjemahan/bawang.js",
  "./js/cerita-terjemahan/ande.js",
  "./js/kosakata-arab.js",
  "./js/huruf-abc.js",
  "./js/huruf-bahasa.js",
  "./js/huruf-audio.js",
  "./js/perbarui.js",
  "./js/sekolah.js",
  "./js/kosakata-11.js",
  "./js/kosakata-kerja-11.js",
  "./js/kosakata-audio.js",
  "./kosakata.html",
  "./belajar.html",
  "./cerita/halaman/manifest.js",
  "./fonts/noto-naskh-arabic-400.woff2",
  "./fonts/amiri-700.woff2"
];

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE_INTI);
    // simpan satu per satu agar satu berkas gagal tidak membatalkan semuanya
    await Promise.all(INTI.map(u => c.add(new Request(u, {cache:"reload"})).catch(()=>{})));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE_INTI && k !== CACHE_ASET).map(k => caches.delete(k)));
    await self.clients.claim();
    /* beri tahu semua tab yang terbuka: versi cache sudah berganti,
       jadi halaman boleh memuat ulang sekali untuk memakai kode terbaru */
    const daftar = await self.clients.matchAll({type:"window", includeUncontrolled:true});
    daftar.forEach(c => c.postMessage({jenis:"hc-versi-baru", versi:VERSI}));
  })());
});

const POLA_ASET = /\/(assets3d|audio|cerita|coloring|hijaiyah|print|fonts|icons)\//;

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // navigasi: coba jaringan, jatuh ke cache (aplikasi tetap jalan offline)
  if (req.mode === "navigate") {
    e.respondWith((async () => {
      try {
        const r = await fetch(req);
        const c = await caches.open(CACHE_INTI); c.put(req, r.clone());
        return r;
      } catch (err) {
        return (await caches.match(req)) || (await caches.match("./index.html")) || Response.error();
      }
    })());
    return;
  }

  // aset besar: UTAMAKAN jaringan (supaya rekaman baru langsung terdengar),
  // cache hanya cadangan saat offline. Dulu cache diutamakan, akibatnya audio
  // versi lama terus diputar walau sudah diperbaiki.
  if (POLA_ASET.test(url.pathname)) {
    e.respondWith((async () => {
      const c = await caches.open(CACHE_ASET);
      try {
        const r = await fetch(req);
        // Cache only complete responses; Cache.put rejects partial (206) media.
        if (r && r.status === 200) await c.put(req, r.clone());
        return r;
      } catch (err) {
        // Curated narration is precached in CACHE_INTI, not CACHE_ASET.
        // Do not rely on the browser's HTTP media cache masking this lookup.
        const hit = (await c.match(req)) || (await caches.match(req));
        return hit || Response.error();
      }
    })());
    return;
  }

  /* berkas program (bukan aset): SELALU ambil dari jaringan supaya
     pembaruan langsung terpakai; cache hanya cadangan saat offline */
  if (/\.(?:js|css)$/.test(url.pathname) || /\.html$/.test(url.pathname)){
    e.respondWith((async () => {
      try{
        const r = await fetch(req);
        if (r && r.ok){
          const c = await caches.open(CACHE_INTI);
          c.put(req, r.clone());
        }
        return r;
      }catch(err){
        return (await caches.match(req)) || Response.error();
      }
    })());
    return;
  }

  // sisanya: cache dulu, lalu jaringan
  e.respondWith((async () => {
    const hit = await caches.match(req);
    if (hit) return hit;
    try {
      const r = await fetch(req);
      if (r && r.ok) { const c = await caches.open(CACHE_INTI); c.put(req, r.clone()); }
      return r;
    } catch (err) { return Response.error(); }
  })());
});

/* Perintah dari halaman (tombol "Perbarui sekarang"):
   - {jenis:"hc-muat-ulang-paksa"}  -> hapus semua cache, ambil semuanya dari jaringan
   - {jenis:"hc-versi"}             -> balas dengan versi cache yang aktif */
self.addEventListener("message", e => {
  const d = e.data || {};
  if (d.jenis === "hc-versi"){
    if (e.source && e.source.postMessage) e.source.postMessage({jenis:"hc-versi", versi:VERSI});
    return;
  }
  if (d.jenis === "hc-muat-ulang-paksa"){
    e.waitUntil((async () => {
      try{
        const keys = await caches.keys();
        await Promise.all(keys.map(k => caches.delete(k)));
      }catch(err){}
      await self.skipWaiting();
      const daftar = await self.clients.matchAll({type:"window", includeUncontrolled:true});
      daftar.forEach(c => c.postMessage({jenis:"hc-cache-bersih", versi:VERSI}));
    })());
  }
});
