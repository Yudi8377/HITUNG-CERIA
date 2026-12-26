(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const LP = window.HCLearningLanguage;
  const SL = window.HCStoryLanguage;
  const baseStories = window.HC_CERITA || [];
  let lang = LP.current();
  let C = baseStories.map(story => SL.localize(story, lang));
  const t = key => SL.text(lang,key);
  const esc = SL.escape;
  let narrationEpoch = 0;
  let animationEpoch = 0;
  let pendingReload = null;
  window.__hcDeferReload = resume => {
    if(!cur)return false;
    pendingReload=resume;
    return true;
  };
  function setCopy(){
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = t("heading") + " — Hitung Ceria";
    $("story-heading").textContent = "📖 " + t("heading");
    $("keMenu").textContent = "‹ " + t("menu");
    $("keRak").textContent = "‹ " + t("shelf");
    $("btnPrev").textContent = "‹ " + t("previous");
    $("btnCeritaLagi").textContent = "↺ " + t("repeat");
    $("btnVideo").setAttribute("aria-label",t("video"));
    $("btnDengar").setAttribute("aria-label", LP.text(lang,"listen"));
    for(const id of ["story-language","reader-language"]){
      const select=$(id);
      select.innerHTML=LP.LANGUAGES.map(item=>`<option value="${item.code}">${item.flag} ${item.native}</option>`).join("");
      select.value=lang;
      select.setAttribute("aria-label",LP.text(lang,"choose"));
    }
    perbaruiTombolSuara();
  }
  function selectLanguage(code){
    if(!LP.valid(code)) return;
    hentikanSuara();
    animationEpoch++;
    lang=code;
    C=baseStories.map(story=>SL.localize(story,lang));
    if(cur) cur=C.find(story=>story.id===cur.id);
    setCopy();
    renderRak();
    if(cur){
      $("judulBuku").textContent=cur.judul + " · " + cur.asal;
      $("navSelesai").style.display="none";
      $("navBuku").style.display="flex";
      animasi=false;
      gambarHalaman(false);
    }
  }
  for(const id of ["story-language","reader-language"]) $(id).addEventListener("change",event=>selectLanguage(event.target.value));
  let cur = null, page = 0, animasi = false, audioEl = null;
  /* narasi otomatis: default AKTIF (anak tidak perlu menekan tombol speaker) */
  let autoBaca = localStorage.getItem("hc-narasi-auto") !== "0";

  /* ---------- rak ---------- */
  function renderRak(){
    $("jml").textContent = C.length + " " + t("stories");
    const g = $("grid"); g.innerHTML = "";
    C.forEach((c, i)=>{
      const b = document.createElement("button");
      b.className = "kartu";
      b.innerHTML = `<div class="foto" style="background-image:url('cerita/gambar/${c.img.replace('cerita-','')}.jpg'),linear-gradient(150deg,${c.warna},#123) ">
          <span>${c.asal}</span></div>
        <div class="isi"><b lang="${c.contentLanguage}" dir="${c.contentLanguage === 'ar' ? 'rtl' : 'auto'}">${esc(c.judul)}</b><small>${c.halaman.length} ${t("pages")} · ±${Math.max(3,Math.round(c.halaman.join(" ").split(/\s+/).length/95))} ${t("minutes")}</small>${c.translated ? '' : `<span class="translation-label">${esc(t("missing"))}</span>`}</div>`;
      b.onclick = ()=>buka(i);
      g.appendChild(b);
    });
  }

  /* ---------- pembaca ---------- */
  function buka(i){
    hentikanSuara();
    if(!C[i])return;
    animationEpoch++; animasi=false;
    cur = C[i]; page = 0;
    $("navSelesai").style.display = "none";
    $("navBuku").style.display = "flex";
    $("rak").style.display = "none";
    $("baca").classList.add("on");
    $("judulBuku").textContent = cur.judul + " · " + cur.asal;
    gambarHalaman(false);
    // Playback starts within the opening gesture (required by mobile browsers).
  }
  function keRak(){
    hentikanSuara();
    animationEpoch++; animasi=false;
    cur = null;
    $("baca").classList.remove("on");
    $("rak").style.display = "block";
    $("navSelesai").style.display = "none";
    $("navBuku").style.display = "flex";
    if(pendingReload){const reload=pendingReload;pendingReload=null;reload();}
  }

  /* gambar per halaman: cerita/halaman/<id>-NN.jpg — dibuat khusus mengikuti
     narasi halaman itu. Bila belum tersedia, kembali ke gambar utama cerita. */
  /* Halaman yang sudah bergambar didaftar di cerita/halaman/manifest.js
     (dibuat tools/gen-manifest-cerita.py). Halaman yang belum selesai
     memakai gambar cerita sebagai cadangan — tanpa permintaan 404. */
  function adaGambar(c, p){
    const daftar = (window.HC_HALAMAN && window.HC_HALAMAN[c.id]) || [];
    return p >= 1 && daftar.indexOf(p) !== -1;
  }
  function gambarUntuk(c, p){
    if (adaGambar(c, p)) return `cerita/halaman/${c.id}-${String(p).padStart(2,"0")}.jpg`;
    return `cerita/gambar/${c.img.replace("cerita-","")}.jpg`;
  }
  function latarGambar(c, p){
    const utama = `cerita/gambar/${c.img.replace("cerita-","")}.jpg`;
    const khusus = adaGambar(c, p) ? `cerita/halaman/${c.id}-${String(p).padStart(2,"0")}.jpg` : utama;
    return `url('${khusus}'), url('${utama}'), linear-gradient(150deg,${c.warna},#123)`;
  }

  function htmlHalaman(c, p){
    if (p === 0){
      return `<div class="lembar cover" lang="${c.contentLanguage}" dir="${c.contentLanguage === 'ar' ? 'rtl' : 'ltr'}">
        <div class="foto" style="background-image:${latarGambar(c,0)}"></div>
        <div class="moral">💡 <b>${esc(SL.text(c.contentLanguage,"moral"))}:</b> ${esc(c.moral)}</div>
        <div class="judul"><h2>${esc(c.judul)}</h2><p>${esc(c.asal)} · ${esc(t("next"))}</p></div>
      </div>`;
    }
    return `<div class="lembar" lang="${c.contentLanguage}" dir="${c.contentLanguage === 'ar' ? 'rtl' : 'ltr'}">
      <div class="foto" style="background-image:${latarGambar(c,p)}"></div>
      <div class="teks">${esc(c.halaman[p-1])}</div>
      <div class="kaki"><span>${esc(c.judul)}</span><span class="sp"></span>
        <span>${esc(t("pages"))} ${p} / ${c.halaman.length}</span></div>
    </div>`;
  }

  function gambarHalaman(anim, arah){
    $("translation-notice").hidden = cur.translated;
    $("translation-notice").textContent = cur.translated ? "" : t("missing");
    $("btnDengar").disabled = !cur.translated;
    const book = $("book");
    const lama = book.querySelector(".lembar");
    if (!anim || !lama){
      book.innerHTML = htmlHalaman(cur, page);
    } else {
      // lembar baru di bawah, lembar lama berputar
      const baru = document.createElement("div");
      baru.innerHTML = htmlHalaman(cur, page);
      const el = baru.firstElementChild;
      book.appendChild(el);
      lama.classList.add(arah === -1 ? "mundur" : "maju");
      animasi = true;
      const epoch=++animationEpoch;
      setTimeout(()=>{ lama.remove(); if(epoch===animationEpoch)animasi = false; }, 640);
    }
    renderTitik();
    perbaruiNav();
    // Do not delay play() until after the page-turn animation: iOS/WebView may
    // discard user activation across a timer and reject Arabic MP3 autoplay.
    if (autoBaca) dengar();
    setTimeout(pramuat, 700);
  }

  function renderTitik(){
    const t = $("titik"); t.innerHTML = "";
    for (let i = 0; i <= cur.halaman.length; i++){
      const d = document.createElement("i");
      if (i === page) d.className = "on";
      t.appendChild(d);
    }
  }
  /* tamat satu cerita: munculkan tombol "cerita berikutnya" (jalan lanjut selalu ada) */
  function selesaiCerita(){
    toast(t("finished") + " 📚");
    try{ if (window.Audio3 && Audio3.sfx && Audio3.sfx.win) Audio3.sfx.win(); }catch(e){}
    const pos = C.findIndex(c => c.id === cur.id);
    const lanjut = C[(pos + 1) % C.length];
    $("navBuku").style.display = "none";
    $("navSelesai").style.display = "flex";
    $("btnCeritaLanjut").textContent = "📖 " + (lanjut ? lanjut.judul : "Cerita lain") + " ›";
    $("btnCeritaLanjut").onclick = function(){
      $("navSelesai").style.display = "none";
      $("navBuku").style.display = "flex";
      const k = C.findIndex(c => c.id === lanjut.id);
      if (k >= 0) buka(k);
      else keRak();
    };
    $("btnCeritaLagi").onclick = function(){
      $("navSelesai").style.display = "none";
      $("navBuku").style.display = "flex";
      buka(pos);
    };
  }

  function perbaruiNav(){
    $("btnPrev").disabled = page === 0;
    $("btnNext").textContent = page === cur.halaman.length ? t("finish") + " ✓" : t("next") + " ›";
  }

  function ganti(arah){
    if (animasi) return;
    const max = cur.halaman.length;
    if (arah > 0 && page === max){
      selesaiCerita();
      return;
    }
    const next = page + arah;
    if (next < 0 || next > max) return;
    page = next;
    gambarHalaman(true, arah);
  }

  /* Prefer packaged narration, including Arabic without device voice packs.
     Languages without a recording use only a matching device voice. */
  function hentikanSuara(){
    narrationEpoch++;
    const status=$("audio-status");if(status)status.hidden=true;
    const panel=$("arabic-audio-panel");if(panel)panel.hidden=true;
    if(audioEl){audioEl.pause();audioEl.currentTime=0;audioEl=null;}
    HCKosakataAudio.stop?.(window); if(window.speechSynthesis) window.speechSynthesis.cancel(); if(window.HCOfflineSpeech)window.HCOfflineSpeech.stop();
  }
  function selectedIndonesianStorySource(story,at){
    if(lang!=="id" || !story)return null;
    const text=at===0?story.judul+". "+story.moral:story.halaman[at-1];
    return window.HCIndonesianQuestionAudio?.source("id",text)||null;
  }
  function dengar(){
    hentikanSuara();
    if(!cur || !cur.translated) return;
    const epoch=narrationEpoch, story=cur, at=page, selected=lang;
    const active=()=>cur===story && page===at && lang===selected && narrationEpoch===epoch;
    const unavailable=()=>{if(active()) toast(t("unavailable"));};
    const speakFallback=()=>{
      if(!active()) return;
      const text=at===0 ? story.judul + ". " + story.moral : story.halaman[at-1];
      const result=HCKosakataAudio.speak(selected,text,window,unavailable,active);
      if(result===false) unavailable();
    };
    const recorded=window.HCStoryAudio && window.HCStoryAudio[lang] && window.HCStoryAudio[lang][cur.id];
    const src=lang==="id" ? (selectedIndonesianStorySource(cur,page)||`audio/cerita/${cur.id}-${String(page).padStart(2,"0")}.mp3`)
      : lang==="ar" ? (recorded && recorded[page] && recorded[page].file || `audio/cerita/ar-neural-v1/${cur.id}-${String(page).padStart(2,"0")}.mp3`)
      : recorded && recorded[page] && recorded[page].file;
    if(!src){speakFallback();return;}
    const status=$("audio-status");
    status.hidden=true;
    const player=audioEl=new Audio(src);
    player.preload="auto";
    player.volume=1;
    player.muted=false;
    if(selected==="ar" && player.nodeType===1){
      // Native controls remain available inside sandbox iframes even when
      // automatic play is denied. The user can directly start the MP3.
      const panel=$("arabic-audio-panel"), controls=$("arabic-audio-controls");
      controls.innerHTML="";
      player.controls=true;
      player.setAttribute("aria-label","الاستماع إلى القصة باللغة العربية");
      controls.appendChild(player);
      panel.hidden=false;
    }
    let failed=false;
    const failure=error=>{
      if(failed || !active())return;
      failed=true;
      player.pause();
      if(audioEl===player)audioEl=null;
      const blocked=error && error.name==="NotAllowedError";
      status.hidden=false;
      status.textContent=selected==="ar"
        ? (blocked ? "اضغط زر الاستماع لتشغيل الصوت. المتصفح منع التشغيل التلقائي." : "تعذر تحميل الصوت. اضغط زر الاستماع للمحاولة مرة أخرى. تأكد من تحديث التطبيق واتصال الإنترنت عند أول تشغيل.")
        : (blocked ? "Tap the listen button to start audio. Automatic playback was blocked." : t("unavailable"));
      status.dataset.reason=blocked?"autoplay-blocked":"media-error";
      // An autoplay rejection is not a missing Arabic voice. Keep the replay
      // instruction visible and retry only on the next deliberate tap.
      if(!blocked && selected!=="id" && selected!=="ar")speakFallback();
    };
    player.onerror=failure;
    player.onplay=()=>{if(active())audioEl=player;else player.pause();};
    player.onplaying=()=>{if(active()){status.hidden=true;status.dataset.reason="playing";}};
    player.onended=()=>{if(audioEl===player)audioEl=null;};
    try{const attempt=player.play();if(attempt && attempt.catch)attempt.catch(failure);}catch(error){failure(error);}
  }
  function pramuat(){
    if(!cur || !cur.translated) return;
    const recorded=window.HCStoryAudio && window.HCStoryAudio[lang] && window.HCStoryAudio[lang][cur.id];
    [page+1,page+2].forEach(p=>{
      if(p>cur.halaman.length)return;
      const src=lang==="id" ? (selectedIndonesianStorySource(cur,p)||`audio/cerita/${cur.id}-${String(p).padStart(2,"0")}.mp3`) : recorded && recorded[p] && recorded[p].file;
      if(src){const audio=new Audio(src);audio.preload="auto";audio.load();}
    });
  }

  window.addEventListener("pagehide",hentikanSuara);

  /* ---------- video cerita (hanya lisensi terbuka) ---------- */
  const VIDEO = {
    timun: { judul:"Timun Mas — From Folklore to Future", sumber:"Wikimedia Commons",
      lisensi:"CC BY 4.0", url:"https://upload.wikimedia.org/wikipedia/commons/e/ed/From_Folklore_to_Future_Reviving_Timun_Mas_for_a_New_Generation_of_Readers_and_Dreamers_%282018%29_01.webm",
      halaman:"https://commons.wikimedia.org/wiki/File:From_Folklore_to_Future_Reviving_Timun_Mas_for_a_New_Generation_of_Readers_and_Dreamers_(2018)_01.webm" },
    toba: { judul:"Suasana Danau Toba (rekaman alam)", sumber:"Wikimedia Commons",
      lisensi:"CC BY 4.0", url:"https://upload.wikimedia.org/wikipedia/commons/f/f1/Sunset_in_Lake_Toba.webm",
      halaman:"https://commons.wikimedia.org/wiki/File:Sunset_in_Lake_Toba.webm" }
  };
  function bukaVideo(){
    const v = VIDEO[cur.id];
    if (!v){ toast(t("noVideo")); return; }
    hentikanSuara();
    const box = document.createElement("div");
    box.style.cssText = "position:fixed;inset:0;background:rgba(20,14,6,.9);z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:14px;gap:10px;font-family:system-ui,sans-serif";
    box.innerHTML = `<div style="width:min(96vw,760px);background:#000;border-radius:14px;overflow:hidden">
        <video src="${v.url}" controls playsinline style="width:100%;display:block;max-height:62vh;background:#000"></video>
      </div>
      <div style="color:#fff;font-size:12.5px;text-align:center;max-width:520px;line-height:1.5">
        <b>${esc(cur.id === "toba" ? t("natureVideo") : t("storyVideo") + ": " + cur.judul)}</b><br>${v.sumber} · ${esc(t("licence"))} ${v.lisensi}
        <a href="${v.halaman}" target="_blank" rel="noopener" style="color:#8fd3f4">${esc(t("source"))}</a>
      </div>
      <button style="border:0;border-radius:12px;padding:11px 22px;font-weight:900;font-size:14px;background:#fff;color:#16324f;cursor:pointer">${esc(t("close"))}</button>`;
    box.querySelector("button").onclick = ()=>{ box.querySelector("video").pause(); box.remove(); };
    document.body.appendChild(box);
  }

  function toast(msg){
    const t = $("toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toast._x); toast._x = setTimeout(()=>t.classList.remove("show"), 1700);
  }

  /* ---------- kendali ---------- */
  $("btnPrev").onclick = ()=>{ hentikanSuara(); ganti(-1); };
  $("btnNext").onclick = ()=>{ hentikanSuara(); ganti(1); };
  $("btnDengar").onclick = ()=>{ if (audioEl || (window.speechSynthesis && window.speechSynthesis.speaking)) { hentikanSuara(); toast(t("stopped")); } else dengar(); };
  function perbaruiTombolSuara(){
    const b = $("btnSuara");
    b.classList.toggle("on", autoBaca);
    b.textContent = autoBaca ? "🔊" : "🔇";
    b.setAttribute("aria-label", autoBaca ? t("autoOn") : t("autoOff"));
  }
  $("btnSuara").onclick = ()=>{
    autoBaca = !autoBaca;
    localStorage.setItem("hc-narasi-auto", autoBaca ? "1" : "0");
    perbaruiTombolSuara();
    toast(autoBaca ? t("autoOn") : t("autoOff"));
    if (autoBaca) dengar(); else hentikanSuara();
  };
  perbaruiTombolSuara();
  $("btnVideo").onclick = bukaVideo;
  $("keRak").onclick = keRak;
  $("keMenu").onclick = ()=>{ location.href = "index.html"; };

  // geser kiri/kanan di area buku
  let sx = null;
  $("book").addEventListener("pointerdown", e=>{ sx = e.clientX; });
  $("book").addEventListener("pointerup", e=>{
    if (sx === null) return;
    const d = e.clientX - sx; sx = null;
    if (Math.abs(d) > 55){ hentikanSuara(); ganti(d < 0 ? 1 : -1); }
  });
  // tutup dengan Escape
  document.addEventListener("keydown", e=>{
    if ($("baca").classList.contains("on")){
      if (e.key === "ArrowRight") { hentikanSuara(); ganti(1); }
      if (e.key === "ArrowLeft") { hentikanSuara(); ganti(-1); }
      if (e.key === "Escape") keRak();
    }
  });

  setCopy();
  renderRak();
  window.__hcCerita = { buka, jumlah: C.length, halaman: ()=>page, judul: ()=>cur && cur.judul, setLanguage:selectLanguage, language:()=>lang, contentLanguage:()=>cur && cur.contentLanguage };
})();
