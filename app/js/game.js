/* ============================================================
   game.js — logika permainan: alur layar, soal, umpan balik,
   penyimpanan kemajuan, dan dasbor guru.
   ============================================================ */
const App = (function(){

  const $ = id => document.getElementById(id);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  const state = {
    screen:"profiles",
    questionEpoch:0,
    islandId:null,
    levelIndex:0,
    questions:[],
    qIndex:0,
    correct:0,
    wrong:0,
    skillSnapshot:{},
    triesThisQ:0,
    startedAt:0,
    markers:[],
    taps:0,
    order:[],
    built:[],
    slots:[],
    busy:false,
    interacted:false,
    avatars:["🐰","🐱","🦊","🐼","🐯","🐨","🦁","🐸","🐧","🐢","🦄","🐝"]
  };

  /* ============================================================
     UTIL
     ============================================================ */
  function show(id){
    state.questionEpoch++;
    Audio3.stopSpeak();
    document.querySelectorAll(".screen").forEach(s=>s.classList.add("hidden"));
    const s = $(id); if (s) s.classList.remove("hidden");
    state.screen = id;
    document.documentElement.dataset.gameScreen=id;
    if(id!=="scr-profiles")window.HCKabiGuide?.stop(false);
    window.HCUpdateGuard?.flush();
    $("hud").classList.toggle("hidden", id === "scr-profiles");
  }
  function toast(msg, ms){
    const t = $("toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    clearTimeout(t._tm);
    t._tm = setTimeout(()=> t.classList.add("hidden"), ms || 1800);
  }
  function sparklesAt(clientX, clientY){
    const fx = $("fx");
    for (let i=0;i<7;i++){
      const s = el("span","spark", ["✨","⭐","🌟","💫"][i%4]);
      s.style.left = (clientX + (Math.random()-0.5)*70) + "px";
      s.style.top = (clientY + (Math.random()-0.5)*50) + "px";
      s.style.animationDelay = (i*0.04) + "s";
      fx.appendChild(s);
      setTimeout(()=> s.remove(), 1000);
    }
  }
  function confetti(){
    const fx = $("fx");
    const colors = ["#ff7b6b","#ffd166","#5ad1a5","#4cc3f0","#9b7bff","#ff8fa3"];
    for (let i=0;i<40;i++){
      const c = el("i","confetti");
      c.style.left = (Math.random()*100) + "%";
      c.style.top = (-10 - Math.random()*20) + "%";
      c.style.background = colors[i % colors.length];
      c.style.animationDuration = (1.6 + Math.random()*1.4) + "s";
      c.style.animationDelay = (Math.random()*0.5) + "s";
      fx.appendChild(c);
      setTimeout(()=> c.remove(), 3400);
    }
  }
  function fmtSec(s){ return s < 60 ? s + "s" : Math.floor(s/60) + "m " + (s%60) + "s"; }

  /* nama benda untuk diucapkan saat anak menyentuh peraga */
  const NAMA_BENDA = {
    apple:bi2("apel","apple"), ball:bi2("bola","ball"), star:bi2("bintang","star"),
    fish:bi2("ikan","fish"), carrot:bi2("wortel","carrot"), cookie:bi2("kue","cookie"),
    balloon:bi2("balon","balloon"), duck:bi2("bebek","duck"), cat:bi2("kucing","cat"),
    rabbit:bi2("kelinci","rabbit"), bird:bi2("burung","bird"), butterfly:bi2("kupu-kupu","butterfly"),
    banana:bi2("pisang","banana"), orange:bi2("jeruk","orange"), grapes:bi2("anggur","grapes"),
    flower:bi2("bunga","flower"), tree:bi2("pohon","tree"), house:bi2("rumah","house"),
    car:bi2("mobil","car"), icecream:bi2("es krim","ice cream"), cherry:bi2("ceri","cherry"),
    watermelon:bi2("semangka","watermelon"), pineapple:bi2("nanas","pineapple"), mango:bi2("mangga","mango"),
    chicken:bi2("ayam","chicken"), elephant:bi2("gajah","elephant"), lion:bi2("singa","lion"),
    turtle:bi2("kura-kura","turtle"), cow:bi2("sapi","cow"), sun:bi2("matahari","sun"),
    moon:bi2("bulan","moon"), heart:bi2("hati","heart"), umbrella:bi2("payung","umbrella"),
    kite:bi2("layangan","kite")
  };
  function bi2(id, en){ return {id:id, en:en}; }
  function namaBentuk(s){
    const n = {circle:bi2("lingkaran","circle"), square:bi2("persegi","square"),
      triangle:bi2("segitiga","triangle"), rectangle:bi2("persegi panjang","rectangle"),
      star:bi2("bintang","star"), hexagon:bi2("segi enam","hexagon"), heart:bi2("hati","heart")}[s];
    const localized=window.HCWorldNarration?.shape(Store.settings().lang,s);
    if(localized)return localized;
    if (!n) return String(s);
    return Store.settings().lang === "en" ? n.en : n.id;
  }
  function namaBenda(kind){
    const translated=window.HCWorldNarration?.object(Store.settings().lang,kind);
    if(!["id","en"].includes(Store.settings().lang))return translated||"";
    const n = NAMA_BENDA[kind];
    if (!n) return String(kind || "benda");
    return Store.settings().lang === "en" ? n.en : n.id;
  }

  /* teks dua bahasa */
  function TX(v){
    if (v == null) return "";
    if (typeof v === "string") return v;
    return v[Store.settings().lang] || v.id || "";
  }

  /* ============================================================
     TELEMETRI ANONIM (untuk funnel uji coba -> berbayar)
     Tidak ada data pribadi anak. Hanya: jenis event, nama pulau,
     level, bintang, bahasa. Bisa dimatikan (Pengaturan -> Privasi).
     ============================================================ */
  function uuid(){
    try{
      let id = localStorage.getItem("hc_anon");
      if (!id){
        id = "a" + Date.now().toString(36) + Math.random().toString(36).slice(2,8);
        localStorage.setItem("hc_anon", id);
      }
      return id;
    }catch(e){ return "anon"; }
  }
  function track(event, data){
    const st = Store.settings();
    if (!st.analytics) return;
    const payload = Object.assign({
      e: event,
      anon: uuid(),
      lang: st.lang,
      v: "1.0.0",
      t: Date.now()
    }, data || {});
    // 1) statistik lokal pemilik aplikasi (Pengaturan -> Statistik)
    try{
      const key = "hc_stats_v1";
      const db = JSON.parse(localStorage.getItem(key) || "{}");
      db[event] = (db[event] || 0) + 1;
      if (data && data.island) db["island_" + data.island] = (db["island_" + data.island] || 0) + 1;
      db._last = Date.now();
      localStorage.setItem(key, JSON.stringify(db));
    }catch(e){}
    // 2) kirim ke Supabase (anonim) bila dikonfigurasi
    try{ if (Cloud.isOn()) Cloud.sendEvent(event, (data && data.island) || null, data || null); }catch(e){}

    // 3) kirim ke endpoint lain bila diisi (tanpa data pribadi)
    if (st.telemetryUrl){
      try{
        fetch(st.telemetryUrl, {
          method: "POST",
          headers: {"Content-Type": "application/json"},
          body: JSON.stringify(payload),
          keepalive: true
        }).catch(()=>{});
      }catch(e){}
    }
  }
  function islandLabel(id){
    try{
      const isl = Curriculum.island(id);
      return isl ? isl.icon + " " + TX(isl.title) : "Pulau " + id;
    }catch(e){ return "Pulau " + id; }
  }
  function localStats(){
    try{ return JSON.parse(localStorage.getItem("hc_stats_v1") || "{}"); }catch(e){ return {}; }
  }

  /* ============================================================
     BOOT
     ============================================================ */
  function boot(){
    Store.load();
    try{ Cloud.init(); }catch(e){ console.warn("cloud init", e); }
    Lang.init(Store.settings().lang);
    Lang.set(Store.settings().lang);

    World.init($("stage"));
    World.setReducedMotion(Store.settings().reduceMotion);
    applyBigButtons(Store.settings().bigButtons);

    const worldLanguage=$("world-language");
    worldLanguage.innerHTML=window.HCLearningLanguage.LANGUAGES.map(l=>`<option value="${l.code}">${l.native}</option>`).join("");
    worldLanguage.value=Store.settings().lang;
    worldLanguage.addEventListener("change",()=>changeWorldLanguage(worldLanguage.value));
    /* tombol HUD */
    $("btn-back").addEventListener("click", onBack);
    $("btn-settings").addEventListener("click", openSettings);
    $("btn-voice").addEventListener("click", ()=>{
      const on = !Store.settings().voice;
      Store.setSetting("voice", on);
      $("btn-voice").textContent = on ? "🔊" : "🔇";
      Audio3.stopSpeak();
      toast(on ? Lang.t("soundOn") : Lang.t("soundOff"), 1200);
    });
    $("btn-voice").textContent = Store.settings().voice ? "🔊" : "🔇";

    /* profil */
    $("btn-new-profile").addEventListener("click", askNewProfile);
    $("btn-teacher-gate").addEventListener("click", openTeacherGate);
    $("btn-lang").addEventListener("click", toggleLang);

    /* peta & level */
    $("btn-map-back").addEventListener("click", ()=> openMap());
    $("btn-result-again").addEventListener("click", ()=> startLevel(state.islandId, state.levelIndex));
    $("btn-result-map").addEventListener("click", ()=> openMap());
    $("btn-result-next").addEventListener("click", ()=> nextLevel());

    /* saat bermain */
    $("btn-hint").addEventListener("click", giveHint);
    $("btn-repeat").addEventListener("click", ()=>{if(!state.busy)speakCurrent();});
    $("btn-teacher-close").addEventListener("click", ()=> openMap());
    $("btn-export").addEventListener("click", exportCsv);
    $("btn-print-report").addEventListener("click", printReport);
    $("btn-reset").addEventListener("click", confirmReset);

    /* modal */
    $("modal-veil").addEventListener("click", (e)=>{ if (e.target === $("modal-veil")) closeModal(); });

    /* input 3D */
    World.onPick(onPropPick);

    /* suara butuh interaksi pengguna */
    const unlock = ()=>{ Audio3.init(); Audio3.resume(); Audio3.applyMusicSetting(); window.removeEventListener("pointerdown", unlock); document.removeEventListener("keydown", unlock); };
    window.addEventListener("pointerdown", unlock, {once:true});
    document.addEventListener("keydown", unlock, {once:true});

    if (window.HCLearningPath && typeof window.HCLearningPath.start === "function"){
      window.HCLearningPath.start();
    } else {
      renderProfiles();
      openProfiles();
    }
    track("app_open");

    /* indikator sinkronisasi */
    try{
      setInterval(()=>{
        if (!Cloud.isOn()) return;
        const n = Cloud.pendingCount();
        const pill = $("pill-sync");
        if (n > 0){
          if (!pill){
            const el2 = el("div","pill","☁️ " + n);
            el2.id = "pill-sync";
            el2.title = "Menunggu sinkronisasi";
            document.querySelector(".hud-right").prepend(el2);
          } else pill.textContent = "☁️ " + n;
        } else if (pill) pill.remove();
      }, 4000);
    }catch(e){}
  }

  function applyBigButtons(on){
    document.body.style.setProperty("--btn-scale", on ? "1.15" : "1");
    document.body.classList.toggle("big-buttons", !!on);
    let st = document.getElementById("big-btn-style");
    if (!st){
      st = document.createElement("style");
      st.id = "big-btn-style";
      document.head.appendChild(st);
    }
    st.textContent = on
      ? ".ans-btn{transform:scale(1.12)} .btn{padding:18px 26px;font-size:19px} .hud-btn{transform:scale(1.1)}"
      : "";
  }

  /* ============================================================
     PROFIL
     ============================================================ */
  function renderProfiles(){
    const grid = $("profile-grid");
    grid.innerHTML = "";
    const ps = Store.players();
    if (!ps.length){
      // pemain default agar anak bisa langsung main
      Store.addPlayer("Ananda", "🐰");
    }
    Store.players().forEach(p=>{
      const pr = Store.progress(p.id);
      const card = el("div","profile-card");
      card.innerHTML = `
        <div class="profile-avatar">${p.avatar}</div>
        <div class="profile-name">${escapeHtml(p.name)}</div>
        <div class="profile-meta">★ ${pr.stars} · ${pr.sessions} sesi</div>`;
      const del = el("button","profile-del","✕");
      del.title = "hapus";
      del.addEventListener("click", (e)=>{
        e.stopPropagation();
        confirm_(Lang.t("deletePlayer"), ()=>{
          Store.removePlayer(p.id);
          renderProfiles();
          closeModal();
        });
      });
      card.appendChild(del);
      card.addEventListener("click", ()=>{
        Store.setCurrent(p.id);
        Audio3.init(); Audio3.resume();
        Audio3.applyMusicSetting();
        openMap();
      });
      grid.appendChild(card);
    });
  }
  function escapeHtml(s){ return String(s).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

  function askNewProfile(){
    let avatar = pick2(state.avatars);
    openModal(Lang.t("newPlayerTitle"), `
      <input type="text" id="inp-name" placeholder="${Lang.t("namePlaceholder")}" maxlength="14" />
      <p style="font-size:13px;color:#3d5a80;margin:14px 0 4px">${Lang.t("pickAvatar")}</p>
      <div class="avatar-picker" id="av-pick">
        ${state.avatars.map(a=>`<button data-a="${a}" class="${a===avatar?"on":""}">${a}</button>`).join("")}
      </div>`, [
      { label:Lang.t("cancel"), cls:"btn-ghost", fn: closeModal },
      { label:Lang.t("create"), cls:"btn-primary", fn: ()=>{
          const name = ($("inp-name").value || "").trim() || "Anak";
          const p = Store.addPlayer(name, avatar);
          closeModal(); renderProfiles(); openMap();
        }}
    ]);
    const ap = $("av-pick");
    ap.addEventListener("click", (e)=>{
      const b = e.target.closest("button"); if (!b) return;
      avatar = b.dataset.a;
      ap.querySelectorAll("button").forEach(x=>x.classList.toggle("on", x===b));
      Audio3.sfx.tap();
    });
    setTimeout(()=> $("inp-name").focus(), 120);
  }
  function pick2(arr){ return arr[Math.floor(Math.random()*arr.length)]; }

  function openProfiles(){
    show("scr-profiles");
    $("hud").classList.add("hidden");
    renderProfiles();
    if (window.HCLearningPath && typeof window.HCLearningPath.showProfiles === "function")
      window.HCLearningPath.showProfiles();
    const p = Store.current();
    Audio3.speak(Lang.t("whoPlays"));
  }

  /* ============================================================
     PETA PETUALANGAN
     ============================================================ */
  function openMap(){
    const p = Store.current();
    if (!p) return openProfiles();
    show("scr-map");
    $("hud").classList.remove("hidden");
    $("hud-title").textContent = "Hitung Ceria";
    $("hud-sub").textContent = `${p.avatar} ${p.name}`;
    $("star-count").textContent = Store.progress(p.id).stars;

    const pr = Store.progress(p.id);
    $("map-stars").textContent = pr.stars;
    const acc = Store.accuracy(p.id);
    $("map-accuracy").textContent = acc == null ? "–" : acc + "%";
    $("map-minutes").textContent = Math.round(pr.seconds/60);

    const grid = $("island-grid");
    grid.innerHTML = "";
    Curriculum.islands.forEach(isl=>{
      const done = isl.levels.filter((_,i)=> Store.starsFor(Curriculum.levelId(isl.id,i)) > 0).length;
      const pct = Math.round(100*done/isl.levels.length);
      const b = el("button","island-card");
      b.style.background = isl.color;
      const icHTML = isl.art
        ? `<span class="ic ic-img"><img src="assets3d/${isl.art}-rgba.png" alt="" loading="eager"></span>`
        : `<span class="ic">${isl.icon}</span>`;
      b.innerHTML = `${icHTML}
        <h3>${TX(isl.title)}</h3>
        <p>${TX(isl.sub)}</p>
        <div class="bar"><i style="width:${pct}%"></i></div>
        <p style="margin-top:6px">${done}/${isl.levels.length} ${Lang.t("lvl")}</p>`;
      b.addEventListener("click", ()=>{ Audio3.sfx.whoosh(); openLevels(isl.id); });
      grid.appendChild(b);
    });
    World.clearProps();
    if (p) World.placeMascot(3.6, 2.6);
    World.mascotMood("nod");
    Audio3.speak(Lang.t("whereTo"));
  }

  function openLevels(islandId){
    state.islandId = islandId;
    const isl = Curriculum.island(islandId);
    show("scr-levels");
    $("hud-title").textContent = TX(isl.title);
    $("hud-sub").textContent = TX(isl.sub);
    if (isl.art){
      $("levels-title").innerHTML = `<span class="isl-ic-img"><img src="assets3d/${isl.art}-rgba.png" alt=""></span>` + TX(isl.title);
    } else {
      $("levels-title").textContent = isl.icon + " " + TX(isl.title);
    }
    const path = $("level-path");
    path.innerHTML = "";
    isl.levels.forEach((lv, i)=>{
      const stars = Store.starsFor(Curriculum.levelId(islandId, i));
      // level terbuka bila level sebelumnya sudah dimainkan
      const prevDone = i === 0 || Store.starsFor(Curriculum.levelId(islandId, i-1)) > 0;
      const b = el("button","level-node" + (prevDone ? "" : " locked") + (stars ? " done" : ""));
      b.innerHTML = `<span class="num">${i+1}</span>
        <span style="font-size:10px;line-height:1.1;font-weight:700;padding:0 4px">${TX(lv.title)}</span>
        <span class="stars">${"★".repeat(stars)}${"☆".repeat(3-stars)}</span>`;
      if (prevDone){
        b.addEventListener("click", ()=>{ Audio3.sfx.whoosh(); startLevel(islandId, i); });
      } else {
        b.addEventListener("click", ()=>{ toast(Lang.t("levelFirst",{n:i})+" 🙂"); Audio3.sfx.wrong(); });
      }
      path.appendChild(b);
    });
    World.clearProps();
    const lvTerakhir = Math.max(0, Math.min(5, Store.progress(islandId).done ? Store.progress(islandId).done.length - 1 : 0));
    World.setMood(isl.mood, lvTerakhir);
  }

  /* ============================================================
     MULAI LEVEL
     ============================================================ */
  function startLevel(islandId, levelIndex){
    const isl = Curriculum.island(islandId);
    const lv = isl.levels[levelIndex];
    const lang = Store.settings().lang;
    state.islandId = islandId;
    state.levelIndex = levelIndex;
    state.questions = [];
    for (let i=0;i<lv.questions;i++) state.questions.push(Curriculum.makeQuestion(islandId, levelIndex, lang));
    state.qIndex = 0;
    state.correct = 0; state.wrong = 0;
    const player = Store.current();
    state.skillSnapshot = player ? Store.snapshotSkills(player.id) : {};
    state.startedAt = Date.now();
    Store.startSession();
    track("level_start", {island: islandId, level: levelIndex + 1});
    show("scr-play");
    $("hud-title").textContent = TX(isl.title);
    $("hud-sub").textContent = Lang.t("lvl") + " " + (levelIndex+1) + " · " + TX(lv.title);
    World.setMood(isl.mood, levelIndex);
    renderProgressDots();
    nextQuestion();
  }

  function renderProgressDots(){
    const wrap = $("progress-dots");
    wrap.innerHTML = "";
    const total = state.questions.length || 5;
    for (let i=0;i<total;i++){
      const d = el("i");
      if (i < state.qIndex) d.classList.add("on");
      if (i === state.qIndex) d.classList.add("now");
      wrap.appendChild(d);
    }
  }

  /* ============================================================
     SOAL
     ============================================================ */
  function currentQ(){ return state.questions[state.qIndex]; }

  function nextQuestion(){
    const epoch=++state.questionEpoch;
    Audio3.stopSpeak();
    if (state.qIndex >= state.questions.length) return finishLevel();
    state.busy = false;
    state.interacted = false;
    state.triesThisQ = 0;
    state.markers = [];
    state.taps = 0;
    state.order = [];
    state.built = [];
    state.groupTaps = {};
    World.clearProps();
    World.resetCamera();

    const q = currentQ();
    renderProgressDots();

    /* teks instruksi */
    $("task-instruction").textContent = TX(q.instruction);
    $("task-instruction").lang=Store.settings().lang;
    $("task-instruction").dir=Store.settings().lang==="ar"?"rtl":"auto";
    $("task-equation").textContent = q.story ? "" : (q.equation || "");
    $("task-equation").style.display = q.equation ? "" : "none";

    /* adegan 3D */
    buildScene(q);

    /* tombol jawaban */
    renderAnswers(q);

    /* Do not let the delayed welcome interrupt a child's first touch or hint. */
    setTimeout(()=>{
      if(epoch!==state.questionEpoch || state.screen!=="scr-play" || state.busy || state.interacted)return;
      speakCurrent();
    }, 260);
    startTimer(q);
  }

  function clearTimer(){
    if (state.timerId){ clearInterval(state.timerId); state.timerId = null; }
    const b = $("timer-badge"); if (b) b.remove();
  }
  function startTimer(q){
    clearTimer();
    const limit = Number(Store.settings().timeLimit) || 0;
    if (!limit) return;
    let left = limit;
    const badge = el("div","pill","⏱ " + left);
    badge.id = "timer-badge";
    badge.style.cssText = "position:absolute;left:50%;transform:translateX(-50%);bottom:200px;z-index:18";
    $("scr-play").appendChild(badge);
    state.timerId = setInterval(()=>{
      left--;
      if (badge) badge.textContent = "⏱ " + Math.max(0,left);
      if (left <= 0){
        clearTimer();
        if (!state.busy){
          state.wrong++;
          Store.recordAnswer(q.skill || "count", false);
          toast("⏱ "+Lang.t("timeUp"));
          state.qIndex++; nextQuestion();
        }
      }
    }, 1000);
  }

  function speakCurrent(){
    const q = currentQ();
    if (!q) return;
    state.interacted=true;
    const language=Store.settings().lang;
    const text=q.speak?.[language] || q.instruction?.[language];
    // Never silently fall back to Indonesian text with a different speech locale.
    if(!text)return Promise.resolve(false);
    const status=$("recorded-guidance-status");if(status)status.classList.add("hidden");
    return Audio3.speak(text,{language,focus:q.story===true,guidance:window.HCRecordedGuidance?.pick(q,language)});
  }

  function buildScene(q){
    $("recorded-guidance-status")?.classList.add("hidden");
    const s = q.scene;
    if (!s) return;

    if (s.t === "counters"){
      const big = s.n <= 5 ? 1.5 : s.n <= 8 ? 1.3 : 1.15;
      World.showCounters(s.kind, s.n, {spacing: s.n > 5 ? 1.28 : 1.62, maxPerRow: s.n > 5 ? 5 : s.n, scale: big});
    }
    else if (s.t === "numbers"){
      World.showNumberChoices(s.values, {scale: window.innerWidth < window.innerHeight ? 1.15 : 1.45});
    }
    else if (s.t === "compareGroups"){
      World.showCompareGroups(s.kind,s.groups);
    }
    else if (s.t === "orderGroups"){
      buildTwoGroups(s.kind, s.groups, {spacing: 0.8, cols: 3, groupGap: 3.2, scale: 0.86, badgeY: 2.5, order:true});
    }
    else if (s.t === "add"){
      buildTwoGroups(s.kind, [s.a, s.b], {spacing: 1.05, cols: 2, groupGap: 2.4, scale: 1.0});
      World.showBadge("+", 0, 1.05, 0, "#3d5a80");
    }
    else if (s.t === "sub"){
      const keep = s.a - s.b;
      const items = World.showCounters(s.kind, s.a, {spacing: 1.18, maxPerRow: 5, scale: s.a <= 5 ? 1.35 : 1.15});
      items.forEach((p, i)=>{
        if (i >= keep){
          // benda yang diambil: pudar lalu terbang & hilang (peragaan "dikurangi")
          p.traverse(o=>{
            if (o.isMesh && o.material){
              o.material = o.material.clone();
              o.material.transparent = true;
              o.material.opacity = 0.5;
            }
          });
          setTimeout(()=>{
            p.userData.taken = true;
            const startY = p.position.y;
            let life = 0.9;
            World.addTicker((dt)=>{
              life -= dt;
              p.position.y = startY + (0.9 - life) * 1.5;
              p.rotation.z += dt * 2.5;
              p.traverse(o=>{ if (o.isMesh && o.material && o.material.transparent) o.material.opacity = Math.max(0, life) * 0.6; });
              if (life <= 0){ p.visible = false; return false; }
            });
          }, 900 + i * 120);
        }
      });
    }
    else if (s.t === "pattern"){
      World.showPatternRow([...s.seq.slice(0,5), "?"]);
    }
    else if (s.t === "shapes"){
      World.showShapes(s.kinds);
    }
    else if (s.t === "letters"){
      World.showLetters(s.chars, {scale: window.innerWidth < window.innerHeight ? 1.1 : 1.3,
        spacing: window.innerWidth < window.innerHeight ? 1.45 : 1.7});
      /* soal huruf besar<->kecil: tampilkan huruf yang ditanya di atas */
      if (s.target){
        const badge = World.showBadge(s.target, 0, 3.35, 0.2,
          s.jenis === "kecil" ? "#2f9fd6" : "#ff7b6b");
        badge.scale.setScalar(2.1);
      }
    }
    else if (s.t === "wordPicture"){
      /* gambar kata: pakai aset 3D, kalau tidak ada pakai emoji besar */
      World.showPicture(s.kind, s.emoji, {size: 2.2, z: 0.4});
    }
    else if (s.t === "wordbuild"){
      World.showPicture(s.kind, s.emoji, {size: 1.5, z: -0.6});
      state.slots = World.showWordSlots(s.word.length, new Array(s.word.length).fill(null));
      World.showLetters(s.letters, {y: 1.35, z: 1.0});
    }
    else if (s.t === "dice"){
      World.showDicePair(s.a, s.b);
    }
  }

  /* dua/tiga kelompok peraga berdampingan (untuk membandingkan, menjumlah, mengurutkan) */
  function buildTwoGroups(kind, groups, opts){
    opts = opts || {};
    const cols = opts.cols || 2;
    const spacing = opts.spacing || 0.95;
    const groupGap = opts.groupGap || 2.5;
    const scale = opts.scale || 1;
    const n = groups.length;
    groups.forEach((count, gi)=>{
      const cx = (gi - (n-1)/2) * groupGap;
      const items = World.showCounters(kind, count, {spacing, maxPerRow: cols, scale: scale * 1.15});
      const rows = Math.ceil(count / cols);
      items.forEach((p, i)=>{
        const col = i % cols;
        const row = Math.floor(i / cols);
        const inRow = Math.min(cols, count - row*cols);
        const x = cx + (col - (inRow-1)/2) * spacing;
        const z = (row - (rows-1)/2) * spacing;
        p.position.set(x, 0.62, z);
        p.userData.home.copy(p.position);
        World.setPick(p, {type:"prop", kind, index:i, groupIndex:gi});
      });
      World.showBadge(String(gi+1), cx, opts.badgeY || 2.8, 0.2, "#ffffff");
    });
  }

  /* ============================================================
     TOMBOL JAWABAN
     ============================================================ */
  function renderAnswers(q){
    const bar = $("answer-bar");
    bar.innerHTML = "";
    const tools = $("play-tools");
    tools.innerHTML = "";
    $("btn-hint").style.display = "inline-flex";

    if (q.mode === "choice"){
      if (q.scene && (q.scene.t === "numbers" || q.scene.t === "shapes")){
        // jawaban dengan mengetuk objek 3D
        addToolChip("👆 " + Lang.t("tapOnScreen"));
        return;
      }
      if (q.scene && q.scene.t === "pattern"){
        // pilihan pola berupa tombol HTML dengan emoji
        q.options.forEach((opt, i)=>{
          const b = el("button","ans-btn word-btn");
          b.style.background = "#4cc3f0";
          const label=opt.shape?namaBentuk(opt.shape):namaBenda(opt.prop);
          b.setAttribute("aria-label",label);b.dataset.optionIndex=String(i);
          const image=opt.prop&&World.propImage(opt.prop);
          if(image){
            const img=document.createElement("img");img.src=image;img.alt="";img.className="pattern-choice-image";
            img.onerror=()=>{b.textContent=itemByKind(opt.prop).emoji;};b.appendChild(img);
          }else b.textContent=opt.shape?shapeEmoji(opt.shape):itemByKind(opt.prop).emoji;
          b.addEventListener("click", ()=> answerChoice(opt));
          bar.appendChild(b);
        });
        return;
      }
      if (q.scene && q.scene.t === "compareGroups"){
        [0,1].forEach(i=>{
          const b = el("button","ans-btn word-btn");
          b.style.background = i === 0 ? "#4cc3f0" : "#ff7b6b";
          b.textContent = i === 0 ? "⬅️ 1" : "2 ➡️";
          b.addEventListener("click", ()=> answerChoice(i));
          bar.appendChild(b);
        });
        return;
      }
      if (q.scene && q.scene.t === "wordPicture" && q.choices && typeof q.choices[0] === "string"){
        q.choices.forEach(c=>{
          const b = el("button","ans-btn word-btn");
          b.style.background = "#ffd166"; b.style.color = "#1d3557";
          b.textContent = c;
          b.addEventListener("click", ()=> answerChoice(c));
          bar.appendChild(b);
        });
        return;
      }
      (q.choices || []).forEach((c, i)=>{
        const b = el("button","ans-btn");
        b.style.background = ["#4cc3f0","#ff7b6b","#9b7bff","#5ad1a5","#ffa94d"][i % 5];
        b.textContent = c;
        b.addEventListener("click", ()=> answerChoice(c));
        bar.appendChild(b);
      });
    }
    else if (q.mode === "tapAll"){
      addToolChip("👆 " + Lang.t("dragHint"));
    }
    else if (q.mode === "order"){
      addToolChip("👆 " + Lang.t("tapGroups"));
      const chk = el("button","btn btn-primary btn-sm","✓ " + Lang.t("checkAnswer"));
      chk.id = "btn-check-order";
      chk.addEventListener("click", checkOrder);
      bar.appendChild(chk);
      const rst = el("button","btn btn-ghost btn-sm","↺ " + Lang.t("reset"));
      rst.addEventListener("click", ()=>{
        if(state.busy)return;
        state.order = [];
        World.clearProps();
        buildScene(currentQ());
        audioTap();
      });
      bar.appendChild(rst);
    }
    else if (q.mode === "build"){
      addToolChip("👆 " + Lang.t("tapLetters"));
      const chk = el("button","btn btn-primary btn-sm","✓ " + Lang.t("checkAnswer"));
      chk.addEventListener("click", checkBuild);
      bar.appendChild(chk);
      const rst = el("button","btn btn-ghost btn-sm","↺ " + Lang.t("reset"));
      rst.addEventListener("click", ()=>{
        if(state.busy)return;
        state.built = [];
        World.clearProps();
        buildScene(currentQ());
        audioTap();
      });
      bar.appendChild(rst);
    }
  }

  function addToolChip(text){
    const c = el("div","tool-chip", text);
    $("play-tools").appendChild(c);
  }
  function shapeEmoji(s){
    return {circle:"⭕", square:"🟥", triangle:"🔺", rectangle:"▬", star:"⭐", hexagon:"⬡", heart:"❤️"}[s] || "⭕";
  }
  function audioTap(){ Audio3.sfx.tap(); }

  /* ============================================================
     JAWABAN
     ============================================================ */
  function isCorrect(q, answer){
    if (q.mode === "order"){
      const given = state.order.map(k => k);
      return JSON.stringify(given) === JSON.stringify(q.answer);
    }
    if (q.scene && q.scene.t === "compareGroups") return answer === q.answer;
    if (q.scene && q.scene.t === "pattern"){
      const a = q.answer, b = answer;
      if (a && a.shape && b && b.shape) return a.shape === b.shape;
      if (a && a.prop && b && b.prop) return a.prop === b.prop;
      return false;
    }
    return answer === q.answer;
  }

  function answerChoice(value){
    if (state.busy) return;
    const q = currentQ();
    if (!q) return;                     /* ketukan sisa dari soal sebelumnya: abaikan */
    state.interacted=true;
    const correct = isCorrect(q, value);
    resolve(correct, value);
  }

  /* umpan balik sentuh yang konsisten untuk SEMUA modul */
  function animasiSentuh(payload, target){
    if (!target) return;
    try{
      if (payload.type === "prop" || payload.type === "dice") World.hopProp(target, 0.5, 640);
      else World.pressTile(target, 250);
      if (payload.groupIndex != null) World.goyang(target, 0.06);
    }catch(e){}
    // Visual animation only. The interaction handler owns the single utterance.
  }

  /* jawaban lewat objek 3D */
  function onPropPick(payload, target, point){
    if (!payload) return;
    const q = currentQ();
    if (!q || state.busy) return;
    state.interacted=true;

    /* ---- animate the touch; each accepted interaction owns its narration ---- */
    if (payload.type === "prop" || payload.type === "shape" || payload.type === "letter" ||
        payload.type === "number" || payload.type === "dice"){
      animasiSentuh(payload, target);
    }

    if (payload.type === "prop"){
      if (payload.groupIndex != null && q.mode === "choice" && q.scene && q.scene.t === "compareGroups"){
        state.groupTaps = state.groupTaps || {};
        state.groupTaps[payload.groupIndex] = true;
        Audio3.sfx.count();
        World.sparkleBurst(new THREE.Vector3(target.position.x, target.position.y + 0.6, target.position.z), 8);
        answerChoice(payload.groupIndex);
        return;
      }
      if (q.mode === "order" && payload.groupIndex != null){
        handleOrderTap(payload, target);
        return;
      }
      if (q.mode === "tapAll"){
        const p = target;
        if (p.userData.marked) return;
        state.taps++;
        state.markers.push(p);
        World.markProp(p, state.taps);
        Audio3.sfx.count();
        const narration=Audio3.speak(String(state.taps), {rate:0.95,language:Store.settings().lang});
        World.floatText(state.taps, new THREE.Vector3(p.position.x, p.position.y + 1.3, p.position.z), "#1d3557");
        if (state.taps >= q.answer){
          afterInteractionSpeech(narration,()=>resolve(true,state.taps));
        }
        return;
      }
      // mode hitung bebas -> bantu anak menghitung (bukan jawaban)
      if (!target.userData.marked){
        const idx = state.markers.length + 1;
        state.markers.push(target);
        World.markProp(target, idx);
        Audio3.sfx.count();
        Audio3.speak(String(idx), {rate:0.95});
      } else {
        const pos = state.markers.indexOf(target);
        if (pos >= 0){
          state.markers.splice(pos,1);
          World.unmarkProp(target);
          // renumber
          state.markers.forEach((m,i)=> World.markProp(m, i+1));
        }
      }
      return;
    }

    if (payload.type === "number"){
      if (q.mode === "order"){
        handleOrderTap(payload, target);
        return;
      }
      answerChoice(payload.value);
      return;
    }
    if (payload.type === "shape"){
      answerChoice(payload.shape);
      const geoG = target;
      World.floatText(namaBentuk(payload.shape), new THREE.Vector3(geoG.position.x, geoG.position.y + 1.0, geoG.position.z), "#1d3557");
      return;
    }
    if (payload.type === "letter"){
      if (q.mode === "build"){ handleBuildTap(payload, target); return; }
      // Choice feedback owns playback; do not start and instantly cut a letter clip.
      answerChoice(payload.value);
      return;
    }
    if (payload.type === "pola"){
      /* gambar pola bukan jawaban (jawaban lewat tombol) - cukup animasi + nama */
      World.hopProp(target, 0.45, 560);
      if (payload.shape) Audio3.speak(namaBentuk(payload.shape));
      else if (payload.kind) Audio3.speak(namaBenda(payload.kind));
      return;
    }
    if (payload.type === "dice"){
      return;
    }
  }

  /* urutkan kelompok */
  function handleOrderTap(payload, target){
    const gi = target.userData.pickPayload.groupIndex;
    if (gi == null) return;
    if (state.order.includes(gi)) return;
    state.order.push(gi);
    const n = state.order.length;
    World.floatText(String(n), new THREE.Vector3(target.position.x, target.position.y + 2.6, target.position.z), "#ff7b6b");
    Audio3.sfx.count();
    const narration=Audio3.speak(String(currentQ().groups[gi]),{language:Store.settings().lang});
    if (state.order.length === currentQ().groups.length){
      afterInteractionSpeech(narration,checkOrder);
    }
  }
  function checkOrder(){
    if(state.busy)return;
    const q = currentQ();
    if (state.order.length !== q.groups.length){
      toast("Ketuk semua kelompok dulu ya 🙂");
      return;
    }
    const sortedIdx = q.groups.map((n,i)=>({n,i})).sort((a,b)=>a.n-b.n).map(o=>o.i);
    const correct = JSON.stringify(state.order) === JSON.stringify(sortedIdx);
    resolve(correct, state.order);
  }

  /* bunyikan nama huruf (mp3) bila hurufnya ada di data A-Z */
  function bunyiHuruf(ch){
    const info = (typeof HC_ABJAD_PETA !== "undefined") ? HC_ABJAD_PETA[String(ch).toUpperCase()] : null;
    if(!info)return;
    const lang=Store.settings().lang;
    const file=(typeof HCHurufAudio!=="undefined" && HCHurufAudio.huruf(lang, info.i))
      || (lang==="id"?"audio/abc/huruf-"+("0"+info.i).slice(-2)+".mp3":null);
    const foreign=typeof HC_ABJAD_BHS!=="undefined"?HC_ABJAD_BHS[info.i]?.huruf?.[lang]:null;
    return Audio3.speak(lang==="id"?info.nama:(foreign||String(ch)),{...(file?{file}:{}),language:lang});
  }

  /* Original word recordings are retained; one audio owner prevents overlap. */
  function bunyiKataSusun(q){
    const language=Store.settings().lang;
    // Current Latin word targets are Indonesian. Never append an unexpected
    // Indonesian word clip to guidance in another language.
    if(language!=="id")return Promise.resolve(false);
    const kunci=String(q.answer||"").toLowerCase();
    const info=(typeof HC_KATA_PETA!=="undefined")?HC_KATA_PETA[kunci]:null;
    return Audio3.speak(kunci,{...(info?{file:"audio/kata/"+kunci+".mp3"}:{}),language});
  }

  /* susun kata */
  function handleBuildTap(payload, target){
    const q = currentQ();
    if (state.built.length >= q.answer.length) return;
    if (target.userData.used) return;
    target.userData.used = true;
    state.built.push({ ch: payload.value, obj: target });
    target.visible = false;
    // tampilkan di slot
    const slot = state.slots[state.built.length-1];
    if (slot){
      const p = World.textPlane(payload.value, 0.7, 0.7, {color:"#1d3557", fontSize:190, stroke:"rgba(255,255,255,.6)"});
      p.position.z = 0.09;
      slot.add(p);
    }
    Audio3.sfx.pop();
    const narration=bunyiHuruf(payload.value);
    if (state.built.length === q.answer.length){
      afterInteractionSpeech(narration,checkBuild);
    }
  }
  function checkBuild(){
    if(state.busy)return;
    const q = currentQ();
    const word = state.built.map(b=>b.ch).join("");
    if(word===q.answer)afterInteractionSpeech(bunyiKataSusun(q),()=>resolve(true,word));
    else resolve(false,word); // Do not pronounce the target as if a wrong build were correct.
  }

  function afterInteractionSpeech(narration,action){
    const epoch=state.questionEpoch;
    state.busy=true;
    let timeout;
    Promise.race([Promise.resolve(narration).catch(()=>false),new Promise(resolve=>{timeout=setTimeout(resolve,8000);})]).then(()=>{
      clearTimeout(timeout);
      if(epoch!==state.questionEpoch || state.screen!=="scr-play")return;
      state.busy=false;action();
    });
  }

  /* ============================================================
     RESOLUSI JAWABAN
     ============================================================ */
  function advanceAfterFeedback(narration,minimum){
    const epoch=state.questionEpoch;
    let timeout;
    const spoken=Promise.race([Promise.resolve(narration).catch(()=>false),new Promise(resolve=>{timeout=setTimeout(resolve,8000);})]);
    Promise.all([spoken,new Promise(resolve=>setTimeout(resolve,minimum))]).then(()=>{
      clearTimeout(timeout);
      if(epoch!==state.questionEpoch || state.screen!=="scr-play")return;
      state.qIndex++;nextQuestion();
    });
  }

  function resolve(correct, value){
    const q = currentQ();
    const skill = q.skill || "count";
    state.busy = true;

    if (correct){
      state.correct++;
      Store.recordAnswer(skill, true);
      track("answer_correct", {island: q.islandId, skill});
      Audio3.sfx.correct();
      World.mascotMood("cheer");
      const praise = [Lang.t("great"), Lang.t("super"), Lang.t("goodJob"), Lang.t("perfect")];
      const msg = praise[Math.floor(Math.random()*praise.length)];
      toast("✅ " + msg, 1200);
      const narration=Store.settings().voice?Audio3.speak(msg):Promise.resolve(false);
      confettiLite();
      // lanjut
      clearTimer();
      advanceAfterFeedback(narration,1150);
    } else {
      state.triesThisQ++;
      if (state.triesThisQ >= 2){
        // beri kesempatan kedua; setelah 2x salah tampilkan jawaban lalu lanjut
        state.wrong++;
        Store.recordAnswer(skill, false);
        track("answer_wrong", {island: q.islandId, skill});
        Audio3.sfx.wrong();
        if (World.mascotPose) World.mascotPose("oops");
        toast("💡 " + Lang.t("almost") + " — " + displayAnswer(q), 2200);
        const narration=Store.settings().voice?Audio3.speak(Lang.t("almost") + " " + spokenAnswer(q)):Promise.resolve(false);
        state.busy = true;
        clearTimer();
        advanceAfterFeedback(narration,2400);
      } else {
        // salah pertama: bukan dihitung salah, beri kesempatan lagi (ramah anak)
        Audio3.sfx.wrong();
        if (World.mascotPose) World.mascotPose("oops");
        toast("🤔 " + Lang.t("tryAgain"), 1400);
        if (Store.settings().voice) Audio3.speak(Lang.t("tryAgain"));
        state.busy = false;
        // kembalikan tampilan agar bisa coba lagi
        if (q.mode === "build" || q.mode === "order"){
          state.order = []; state.built = [];
          World.clearProps(); buildScene(q); renderAnswers(q);
        }
      }
    }
  }
  function spokenAnswer(q){
    if(Store.settings().lang==="ar" && /^[A-Za-z]$/.test(String(q.answer))){
      const names=['إيه','بي','سي','دي','إي','إف','جي','إتش','آي','جيه','كيه','إل','إم','إن','أو','پي','كيو','آر','إس','تي','يو','ڤي','دبليو','إكس','واي','زد'];
      return names[String(q.answer).toUpperCase().charCodeAt(0)-65];
    }
    if(Store.settings().lang==="ar" && q.mode==="build")return 'الكلمة المعروضة';
    if(q.answerType==="shape")return namaBentuk(q.answer);
    if(q.answer?.shape)return namaBentuk(q.answer.shape);
    if(q.answer?.prop)return namaBenda(q.answer.prop);
    if(q.scene?.t==="compareGroups")return String(q.scene.groups[q.answer]);
    return Array.isArray(q.answer)?q.answer.join(", "):String(q.answer);
  }
  function displayAnswer(q){
    if(q.answerType==="shape")return namaBentuk(q.answer);
    if (q.answer && q.answer.shape) return shapeEmoji(q.answer.shape);
    if (q.answer && q.answer.prop) return itemByKind(q.answer.prop).emoji;
    return String(q.answer);
  }
  function confettiLite(){
    const fx = $("fx");
    for (let i=0;i<12;i++){
      const c = el("i","confetti");
      c.style.left = (30 + Math.random()*40) + "%";
      c.style.top = (30 + Math.random()*20) + "%";
      c.style.background = ["#ffd166","#5ad1a5","#4cc3f0","#ff7b6b"][i%4];
      c.style.animationDuration = (1.1 + Math.random()) + "s";
      fx.appendChild(c);
      setTimeout(()=> c.remove(), 2200);
    }
  }

  /* ============================================================
     BANTUAN
     ============================================================ */
  function giveHint(){
    const q = currentQ();
    if (!q) return;
    if(state.busy)return;
    state.interacted=true;
    state.triesThisQ = Math.max(0, state.triesThisQ); // hint tidak dihitung salah
    let hint = "";
    if (q.scene && q.scene.t === "counters"){
      // sorot satu per satu
      hint = Lang.t("iCountAll");
      const props = World.allProps().filter(o=>o.userData.pickPayload && o.userData.pickPayload.type === "prop");
      props.sort((a,b)=> a.position.x - b.position.x);
      Audio3.speakSequence([TX(q.speak || q.instruction), ...props.map((p,i)=>String(i+1))], {
        focus:q.story===true,guidance:window.HCRecordedGuidance?.pick(q,Store.settings().lang),
        beforeEach(index){
          if(index===0)return;
          World.markProp(props[index-1],index);Audio3.sfx.count();
        }
      });
      return;
    }
    if (q.equation){
      // tampilkan jumlah dengan jari/angka
      Audio3.speakSequence([TX(q.speak || q.instruction), ...(Store.settings().lang === "id" ? ["Coba hitung benda satu per satu"] : [])], {rate:0.95,focus:q.story===true,guidance:window.HCRecordedGuidance?.pick(q,Store.settings().lang)});
      return;
    }
    Audio3.speak(TX(q.speak || q.instruction),{focus:q.story===true,guidance:window.HCRecordedGuidance?.pick(q,Store.settings().lang)});
    toast("💡 " + Lang.t("hint"), 1200);
  }

  /* ============================================================
     SELESAI LEVEL
     ============================================================ */
  function finishLevel(){
    clearTimer();
    const total = state.questions.length;
    const seconds = Math.round((Date.now() - state.startedAt)/1000);
    const acc = total ? state.correct / total : 0;
    const stars = acc >= 0.999 ? 3 : acc >= 0.8 ? 2 : acc >= 0.5 ? 1 : 0;
    const skill = (Curriculum.island(state.islandId) || {skills:["count"]}).skills[0];
    Store.finishLevel(Curriculum.levelId(state.islandId, state.levelIndex), stars, state.correct, state.wrong, seconds, skill);

    show("scr-result");
    $("result-stars").innerHTML = "★".repeat(stars).split("").map(s=>`<span>${s}</span>`).join("") +
      "<span class='off'>" + "★".repeat(3-stars) + "</span>";
    $("result-title").textContent = stars === 3 ? Lang.t("perfect") : stars === 2 ? Lang.t("super") : Lang.t("levelDone");
    $("result-line").textContent =
      stars === 3 ? Lang.t("resultPerfect") :
      stars >= 1 ? Lang.t("resultOk") : Lang.t("resultLow");
    $("result-breakdown").innerHTML = `
      <div class="rb"><span>${Lang.t("resultCorrect")}</span><b class="ok">${state.correct}/${total}</b></div>
      <div class="rb"><span>${Lang.t("resultWrong")}</span><b class="no">${state.wrong}</b></div>
      <div class="rb"><span>⏱ ${Lang.t("time")}</span><b>${fmtSec(seconds)}</b></div>
      <div class="rb"><span>★ ${Lang.t("starsEarned")}</span><b>+${stars}</b></div>`;

    track("level_complete", {island: state.islandId, level: state.levelIndex+1, stars, acc: Math.round(acc*100)});

    /* sinkronisasi ke sekolah (bila guru sudah mengatur kode kelas) */
    try{
      const pl = Store.current();
      const skillNow = pl ? Store.skillDeltasSince(state.skillSnapshot, pl.id) : [];
      if (Cloud.isOn() && Cloud.classCtx()){
        Cloud.sendResult({
          nickname: pl ? pl.name : "Anak",
          avatar: pl ? pl.avatar : "🐰",
          island: state.islandId,
          level: state.levelIndex + 1,
          stars, correct: state.correct, wrong: state.wrong, seconds,
          lang: Store.settings().lang,
          skills: skillNow
        }).then(r=>{
          if (r && r.ok) toast("☁️ Tersinkron ke kelas", 1200);
        });
      }
    }catch(e){ console.warn("sync", e); }

    if (stars >= 1){ Audio3.sfx.win(); confetti(); World.mascotMood("cheer"); }
    else { Audio3.sfx.star(); }
    if (Store.settings().voice){
      Audio3.speak(Store.settings().lang === "id" ? (stars === 3 ? "Sempurna! Kamu hebat!" : stars >= 1 ? "Bagus! Ayo main lagi." : "Tidak apa-apa, ayo coba lagi.") : window.HCLearningLanguage.text(Store.settings().lang,stars>=1?"complete":"retry"));
    }
    $("star-count").textContent = Store.progress(Store.current().id).stars;

    /* tombol "level berikutnya" selalu ada di semua modul */
    const btnNext = $("btn-result-next");
    if (btnNext){
      const isl = Curriculum.island(state.islandId);
      const ada = adaLevelBerikut();
      btnNext.style.display = "";
      btnNext.innerHTML = ada
        ? '⏭ <span>' + Lang.t("nextLevel") + ' ' + (state.levelIndex + 2) + '</span>'
        : '🏝 <span>' + Lang.t("nextIsland") + '</span>';
      btnNext.dataset.target = ada ? "level" : "island";
      if (isl) btnNext.setAttribute("aria-label", TX(isl.title));
    }
    state.busy = false;
  }

  /* ============================================================
     LEVEL BERIKUTNYA (satu tombol, semua modul)
     ============================================================ */
  function adaLevelBerikut(){
    const isl = Curriculum.island(state.islandId);
    return !!(isl && state.levelIndex + 1 < isl.levels.length);
  }
  function nextLevel(){
    const isl = Curriculum.island(state.islandId);
    if (!isl) return;
    if (adaLevelBerikut()){
      Audio3.sfx.whoosh();
      startLevel(state.islandId, state.levelIndex + 1);
      toast("▶ " + Lang.t("lvl") + " " + (state.levelIndex + 1) + " · " + TX(isl.levels[state.levelIndex].title), 1600);
    } else {
      /* level terakhir pulau ini: tawarkan pulau berikutnya */
      const daftar = Curriculum.islands;
      const pos = daftar.findIndex(i => i.id === state.islandId);
      const lanjut = daftar[(pos + 1) % daftar.length];
      Audio3.sfx.win();
      toast("🎉 Semua level " + TX(isl.title) + " selesai! Lanjut ke " + TX(lanjut.title), 2400);
      setTimeout(()=> openLevels(lanjut.id), 900);
    }
  }

  /* ============================================================
     NAVIGASI
     ============================================================ */
  function onBack(){
    if (state.screen === "scr-play"){
      confirm_("Keluar dari level ini?", ()=>{ closeModal(); openLevels(state.islandId); });
    } else if (state.screen === "scr-levels"){
      openMap();
    } else if (state.screen === "scr-map"){
      openProfiles();
    } else if (state.screen === "scr-teacher"){
      openMap();
    } else {
      openProfiles();
    }
  }

  /* pengumuman dari Dashboard Admin (CMS) — tampil sekali saat aplikasi dibuka */
  window.HC_tampilPengumuman = function(){ tampilPengumumanAdmin(); };
  function tampilPengumumanAdmin(){
    try{
      if(document.getElementById("hc-announcement"))return;
      const D = window.AdminData;
      if (!D || !D.pengumumanAktif) return;
      const list = D.pengumumanAktif();
      if (!list.length) return;
      const kunci = "hc-pg-terlihat";
      const sudah = JSON.parse(localStorage.getItem(kunci) || "[]");
      const baru = list.filter(p => !sudah.includes(p.id));
      if (!baru.length) return;
      const el = document.createElement("div");
      el.id = "hc-announcement";
      el.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;z-index:70;background:#fff;border-radius:16px;"+
        "box-shadow:0 14px 40px rgba(20,60,90,.22);padding:13px 15px;display:flex;gap:11px;align-items:flex-start;"+
        "font-family:system-ui,sans-serif;border-left:5px solid #8b6cf0";
      el.innerHTML = '<div style="font-size:19px">📣</div><div style="flex:1;font-size:13.5px;line-height:1.5;color:#16324f">'+
        baru.map(p=>p.teks.replace(/[<>&]/g,"")).join("<br>")+
        '</div><button style="border:0;background:#eef4f9;border-radius:10px;padding:7px 11px;font-weight:800;cursor:pointer;color:#16324f">OK</button>';
      el.querySelector("button").onclick = () => {
        localStorage.setItem(kunci, JSON.stringify(sudah.concat(baru.map(p=>p.id))));
        el.remove();
      };
      document.body.appendChild(el);
    }catch(e){}
  }

  function setNarrationLanguage(code){
    if(!window.HCLearningLanguage?.valid(code))return;
    Audio3.stopSpeak();Store.setSetting("lang",code);Lang.set(code);
  }
  function changeWorldLanguage(code){
    setNarrationLanguage(code);
    window.HCLearningLanguage.set(code);
    if(state.screen==="scr-play"){
      // Re-localize the existing question; do not reset answers, objects or progress.
      state.questions.forEach(q=>window.HCWorldNarration.localize(q,code));
      const q=currentQ();
      $("task-instruction").textContent=TX(q.instruction);
      $("task-instruction").lang=code;$("task-instruction").dir=code==="ar"?"rtl":"auto";
      renderAnswers(q);
      $("hud-title").textContent=TX(Curriculum.island(state.islandId).title);
      $("hud-sub").textContent=Lang.t("lvl")+" "+(state.levelIndex+1)+" · "+TX(Curriculum.level(state.islandId,state.levelIndex).title);
      if(!state.busy)speakCurrent();
    }else if(state.screen==="scr-map")openMap();
    else if(state.screen==="scr-levels")openLevels(state.islandId);

  }
  function toggleLang(){
    if(state.screen==="scr-profiles" && window.HCLearningPath){window.HCLearningPath.showLanguage();return;}
    $("world-language")?.focus();
  }

  /* ============================================================
     MODAL & PENGATURAN
     ============================================================ */
  function openModal(title, bodyHtml, actions){
    $("modal-title").textContent = title;
    $("modal-body").innerHTML = bodyHtml || "";
    const acts = $("modal-actions");
    acts.innerHTML = "";
    (actions || [{label:Lang.t("close"), cls:"btn-primary", fn: closeModal}]).forEach(a=>{
      const b = el("button","btn " + (a.cls || "btn-ghost"), a.label);
      b.addEventListener("click", a.fn);
      acts.appendChild(b);
    });
    $("modal-veil").classList.remove("hidden");
  }
  function closeModal(){ $("modal-veil").classList.add("hidden"); }
  function confirm_(title, onYes){
    openModal(title, "", [
      { label:Lang.t("cancel"), cls:"btn-ghost", fn: closeModal },
      { label:Lang.t("yes"), cls:"btn-primary", fn: ()=>{ closeModal(); onYes(); } }
    ]);
  }

  function openSettings(){
    const st = Store.settings();
    const body = `
      <div class="switch-row"><span>🔎 Periksa sumber suara<small>Bandingkan rekaman bawaan dan suara perangkat; laporan lokal tanpa menghapus data.</small></span><button class="btn btn-ghost btn-sm" id="btn-voice-diagnostics">Periksa</button></div>
      <div class="switch-row"><span>🗣 ${Lang.t("voice")}<small>${Lang.t("voiceSub")}</small></span>
        <button class="tog ${st.voice?"on":""}" data-k="voice"></button></div>
      <div class="switch-row"><span>🔔 ${Lang.t("sfx")}</span>
        <button class="tog ${st.sfx?"on":""}" data-k="sfx"></button></div>
      <div class="switch-row"><span>🎵 ${Lang.t("music")}</span>
        <button class="tog ${st.music?"on":""}" data-k="music"></button></div>
      <div class="switch-row"><span>🖐 ${Lang.t("reduceMotion")}<small>${Lang.t("reduceMotionSub")}</small></span>
        <button class="tog ${st.reduceMotion?"on":""}" data-k="reduceMotion"></button></div>
      <div class="switch-row"><span>🔎 ${Lang.t("bigButtons")}</span>
        <button class="tog ${st.bigButtons?"on":""}" data-k="bigButtons"></button></div>
      <div class="switch-row"><span>🔒 ${Lang.t("teacherArea")}<small>${Lang.t("gateHint")}</small></span>
        <button class="btn btn-ghost btn-sm" id="btn-settings-teacher">${Lang.t("open")}</button></div>
      <div class="switch-row"><span>🏫 ${Lang.t("classCode")}<small>${Lang.t("classCodeSub")}</small></span>
        <button class="btn btn-ghost btn-sm" id="btn-class-setup">${(typeof Cloud !== "undefined" && Cloud.classCtx()) ? "✓ " + escapeHtml(Cloud.classCtx().name || Cloud.classCtx().code) : Lang.t("setup")}</button></div>
      <div class="switch-row"><span>👩‍🏫 ${Lang.t("teacherLogin")}<small>${Lang.t("teacherLoginSub")}</small></span>
        <button class="btn btn-ghost btn-sm" id="btn-teacher-cloud">${(typeof Cloud !== "undefined" && Cloud.session()) ? "✓ " + escapeHtml((Cloud.session().user||{}).email || "Masuk") : Lang.t("login")}</button></div>
      <div class="switch-row"><span>📊 ${Lang.t("analytics")}<small>${Lang.t("analyticsSub")}</small></span>
        <button class="tog ${st.analytics?"on":""}" data-k="analytics"></button></div>
      <div class="switch-row"><span>🌐 ${Lang.t("language")}</span>
        <select class="select" id="sel-lang">
          ${window.HCLearningLanguage.LANGUAGES.map(l=>`<option value="${l.code}" ${st.lang===l.code?"selected":""}>${l.native}</option>`).join("")}
        </select></div>
      <div class="switch-row"><span>🎙 ${Lang.t("recordVoice")}<small>${Lang.t("recordVoiceSub")}</small></span>
        <button class="btn btn-ghost btn-sm" id="btn-record-voice">${Lang.t("recordVoiceBtn")}</button></div>
      <div class="switch-row"><span>🖨 ${Lang.t("printMaterial")}<small>${Lang.t("printMaterialSub")}</small></span>
        <button class="btn btn-ghost btn-sm" id="btn-worksheet">${Lang.t("printWorksheet")}</button></div>
      <div class="switch-row"><span>⏱ ${Lang.t("timeLimit")}</span>
        <select class="select" id="sel-time">
          <option value="0" ${st.timeLimit===0?"selected":""}>${Lang.t("unlimited")}</option>
          <option value="30" ${st.timeLimit===30?"selected":""}>30s</option>
          <option value="15" ${st.timeLimit===15?"selected":""}>15s</option>
          <option value="8" ${st.timeLimit===8?"selected":""}>8s</option>
        </select></div>`;
    const bodyAll = body + `<div class="switch-row"><span>📈 Statistik penggunaan<small>Hanya untuk pemilik aplikasi</small></span>
        <button class="btn btn-ghost btn-sm" id="btn-stats-owner">Lihat</button></div>`;
    openModal(Lang.t("settings"), bodyAll, [{ label:Lang.t("close"), cls:"btn-primary", fn: ()=>{ closeModal(); if (state.screen === "scr-map") openMap(); } }]);

    $("modal-body").addEventListener("click", (e)=>{
      const b = e.target.closest(".tog"); if (!b) return;
      const k = b.dataset.k;
      const v = !Store.settings()[k];
      Store.setSetting(k, v);
      b.classList.toggle("on", v);
      if (k === "reduceMotion") World.setReducedMotion(v);
      if (k === "bigButtons") applyBigButtons(v);
      if (k === "music") Audio3.applyMusicSetting();
      if (k === "voice"){
        $("btn-voice").textContent = v ? "🔊" : "🔇";
        if (v) Audio3.speak(Store.settings().lang==="id"?"Suara aktif":Lang.t("soundOn"));
        else Audio3.stopSpeak();
      }
      Audio3.sfx.tap();
    });
    const classBtn2 = $("btn-class-setup");
    if (classBtn2) classBtn2.addEventListener("click", openClassSetup);
    const cloudBtn2 = $("btn-teacher-cloud");
    if (cloudBtn2) cloudBtn2.addEventListener("click", ()=>{ closeModal(); openTeacherCloud(); });

    $("btn-voice-diagnostics")?.addEventListener("click",()=>{
      const q=state.screen==="scr-play"?currentQ():null,language=Store.settings().lang;
      window.HCVoiceDiagnostics?.open({audio:Audio3,enabled:Store.settings().voice,language,instruction:q?.instruction?.[language]||"",text:q?.speak?.[language]||"",returnFocus:$("btn-voice-diagnostics")});
    });
    const rv = $("btn-record-voice");
    if (rv) rv.addEventListener("click", ()=>{ Audio3.stopSpeak(); openVoiceRecorder(); });
    const st2 = $("btn-settings-teacher");
    if (st2) st2.addEventListener("click", ()=>{ closeModal(); openTeacherGate(); });
    const ws = $("btn-worksheet");
    if (ws) ws.addEventListener("click", ()=> printWorksheet());

    const classBtn = $("btn-class-setup");
    if (classBtn) classBtn.addEventListener("click", openClassSetup);
    const cloudBtn = $("btn-teacher-cloud");
    if (cloudBtn) cloudBtn.addEventListener("click", ()=>{ closeModal(); openTeacherCloud(); });

    const statBtn = $("btn-stats-owner");
    if (statBtn) statBtn.addEventListener("click", openStats);

    $("modal-body").addEventListener("change", (e)=>{
      if (e.target.id === "sel-lang"){
        changeWorldLanguage(e.target.value);
      }
      if (e.target.id === "sel-time") Store.setSetting("timeLimit", Number(e.target.value));
    });
  }

  /* ---------------- statistik pemilik (lokal) ---------------- */
  function openStats(){
    const db = localStats();
    const keys = Object.keys(db).filter(k=>k!=="_last").sort((a,b)=> db[b]-db[a]);
    const label = {
      app_open:"Aplikasi dibuka", level_start:"Level dimulai", level_complete:"Level selesai",
      answer_correct:"Jawaban benar", answer_wrong:"Jawaban salah",
      teacher_dashboard_open:"Dasbor guru dibuka", worksheet_print:"Lembar kerja dicetak",
      report_print:"Rapor dicetak", teacher_voice_record:"Rekaman suara guru"
    };
    const rows = keys.length
      ? keys.map(k=>`<div class="rb" style="display:flex;justify-content:space-between;background:#f2f8fd;border-radius:12px;padding:8px 12px;margin-bottom:5px;font-size:13px">
          <span>${label[k] || (k.startsWith("island_") ? islandLabel(k.replace("island_","")) : k)}</span><b>${db[k]}</b></div>`).join("")
      : `<p style="font-size:13px;color:#93a8bd">Belum ada data. Mainkan beberapa level dulu.</p>`;
    openModal("Statistik penggunaan (perangkat ini)", `
      <p style="font-size:12px;color:#5a7590;margin:0 0 12px">Statistik anonim, disimpan hanya di perangkat ini. Tidak ada nama anak yang dicatat.</p>
      <div style="text-align:left;max-height:46vh;overflow:auto">${rows}</div>
      <p style="font-size:11.5px;color:#93a8bd;margin-top:12px">Untuk data dari banyak sekolah, siapkan endpoint php/Node di <code>deploy/api</code> lalu isi "telemetryUrl" di penyimpanan (lihat PANDUAN-DEPLOY.md).</p>`,
      [{label:Lang.t("close"), cls:"btn-primary", fn:closeModal}]);
  }

  /* ============================================================
     KELAS & CLOUD (Supabase) — untuk edisi sekolah
     ============================================================ */
  function openClassSetup(){
    const ctx = Cloud.classCtx();
    const cfgOn = Cloud.isOn();
    openModal(Lang.t("classCode"), `
      <p style="font-size:12.5px;color:#3d5a80;margin:0 0 12px;text-align:left">
        ${Lang.t("classCodeInfo")}
      </p>
      ${ctx ? `<div style="background:#e8f8f0;border-radius:12px;padding:10px 12px;font-size:13px;margin-bottom:12px;text-align:left">
        ✅ Terhubung: <b>${escapeHtml(ctx.name || ctx.code)}</b>${ctx.school ? " · " + escapeHtml(ctx.school) : ""}<br>
        <small style="color:#3d5a80">Kode: <b>${escapeHtml(ctx.code)}</b></small>
      </div>` : ""}
      ${cfgOn ? "" : `<div style="background:#fff8e5;border-radius:12px;padding:10px 12px;font-size:12px;color:#7a5a10;margin-bottom:12px;text-align:left">
        Cloud belum diatur. Isi URL project &amp; anon key Supabase pada file <code>js/config-cloud.js</code> (atau tombol pengaturan cloud di bawah).</div>`}
      <input type="text" id="inp-code" placeholder="KODE KELAS (6 huruf)" maxlength="8"
        value="${ctx ? escapeHtml(ctx.code) : ""}"
        style="text-transform:uppercase;letter-spacing:3px;font-size:22px;font-weight:800" />
      <div id="code-status" style="font-size:12.5px;min-height:20px;margin-top:8px;color:#3d5a80"></div>`,
      [
        { label: Lang.t("cancel"), cls:"btn-ghost", fn: closeModal },
        { label: Lang.t("cloudSettings"), cls:"btn-ghost", fn: ()=>{ closeModal(); openCloudSettings(); } },
        { label: Lang.t("save"), cls:"btn-primary", fn: async ()=>{
            const code = ($("inp-code").value || "").trim().toUpperCase();
            if (!code) return;
            if (!Cloud.isOn()){
              toast("Atur URL & anon key Supabase dulu");
              return openCloudSettings();
            }
            $("code-status").textContent = "Memeriksa…";
            const r = await Cloud.checkClass(code);
            if (!r.ok){
              $("code-status").innerHTML = `<span style="color:#e4573d">✕ ${escapeHtml(r.error)}</span>`;
              return;
            }
            Cloud.setClassCtx({ code, name: r.info.class_name, school: r.info.school_name, students: r.info.students });
            toast("Terhubung: " + r.info.class_name);
            closeModal();
            Cloud.flush();
          }}
      ]);
  }

  function openCloudSettings(){
    const cfgOn = Cloud.isOn();
    openModal("Pengaturan Cloud (Supabase)", `
      <p style="font-size:12.5px;color:#3d5a80;text-align:left;margin:0 0 10px">
        Tempel <b>Project URL</b> dan <b>anon public key</b> dari Supabase → Settings → API.
        Anon key aman dipakai di aplikasi (bukan service_role). Bila dikosongkan, aplikasi tetap berjalan offline.
      </p>
      <input type="url" id="inp-sb-url" autocomplete="url" placeholder="https://xxxxx.supabase.co" value="${cfgOn ? escapeHtml(Cloud.url) : ""}" style="font-size:14px" />
      <input type="password" id="inp-sb-key" autocomplete="off" spellcheck="false" placeholder="anon public key" value="" style="font-size:12px;margin-top:8px" />
      <div id="sb-status" style="font-size:12.5px;min-height:20px;margin-top:8px;color:#3d5a80"></div>`,
      [
        { label: Lang.t("cancel"), cls:"btn-ghost", fn: closeModal },
        { label: `Hapus antrean (${Cloud.pendingCount()})`, cls:"btn-ghost", fn: ()=>{
            const queued = Cloud.pendingCount();
            if (!queued){ toast("Tidak ada hasil yang menunggu"); return; }
            if (!confirm(`Hapus ${queued} hasil belajar yang menunggu dari perangkat ini? Hasil tersebut tidak akan dikirim ke cloud.`)) return;
            const removed = Cloud.clearQueue();
            if (removed === null){ toast("Sinkronisasi sedang berjalan. Matikan cloud, tunggu selesai, lalu coba lagi."); return; }
            closeModal();
            toast(`${removed} hasil antrean dihapus dari perangkat`);
          } },
        { label: "Matikan cloud", cls:"btn-ghost", fn: ()=>{
            const queued = Cloud.pendingCount();
            const message = queued
              ? `Matikan cloud di perangkat ini? Permintaan yang sedang berlangsung mungkin sudah diterima. ${queued} hasil yang menunggu tetap tersimpan lokal dan dapat dikirim bila cloud diatur lagi.`
              : "Matikan cloud di perangkat ini? Permintaan yang sedang berlangsung mungkin sudah diterima. Data lokal tidak dihapus.";
            if (!confirm(message)) return;
            Cloud.clearCfg(); closeModal(); toast("Cloud dimatikan di perangkat ini");
          } },
        { label: "Uji & Simpan", cls:"btn-primary", fn: async ()=>{
            const url = ($("inp-sb-url").value || "").trim();
            let key = ($("inp-sb-key").value || "").trim();
            if (!url){ $("sb-status").innerHTML = '<span style="color:#e4573d">URL kosong</span>'; return; }
            if (!key && cfgOn){
              // pakai key yang sudah tersimpan
              const saved = JSON.parse(localStorage.getItem("hc_cloud_cfg") || "{}");
              key = saved.key || "";
            }
            if (!Cloud.saveCfg(url, key)){
              $("sb-status").textContent = "URL harus HTTPS (localhost untuk uji lokal) dan gunakan anon/public key—jangan service_role/secret key.";
              return;
            }
            $("sb-status").textContent = "Menguji koneksi…";
            const t = await Cloud.testConnection();
            $("sb-status").innerHTML = t.ok
              ? '<span style="color:#1f8763">✓ Terhubung ke Supabase</span>'
              : `<span style="color:#e4573d">✕ ${escapeHtml(t.error)}</span>`;
          }}
      ]);
  }

  /* ---------------- dasbor guru (login) ---------------- */
  function openTeacherCloud(){
    const ses = Cloud.session();
    if (ses && ses.user){
      openModal("Dasbor Kelas (Cloud)", `
        <p style="font-size:13px;color:#3d5a80">Masuk sebagai <b>${escapeHtml(ses.user.email || "")}</b><br>
        ${Cloud.classCtx() ? "Kode kelas di perangkat ini: <b>" + escapeHtml(Cloud.classCtx().code) + "</b>" : "Perangkat ini belum diatur ke kelas."}</p>
        <div id="cloud-dash" style="text-align:left;max-height:40vh;overflow:auto;font-size:13px">Memuat…</div>`,
        [
          { label: Lang.t("close"), cls:"btn-ghost", fn: closeModal },
          { label: "Keluar", cls:"btn-ghost", fn: ()=>{ Cloud.signOut(); closeModal(); toast("Keluar"); } },
          { label: "Buka Dasbor Web", cls:"btn-primary", fn: ()=>{ closeModal(); window.open("dashboard.html", "_blank"); } }
        ]);
      loadCloudDash();
      return;
    }
    openModal("Masuk Guru (Cloud)", `
      <p style="font-size:12.5px;color:#3d5a80;text-align:left;margin:0 0 10px">
        Gunakan akun guru yang dibuat di Supabase → Authentication → Users.
      </p>
      <input type="email" id="inp-email" autocomplete="username" autocapitalize="none" placeholder="email guru" style="font-size:15px" />
      <input type="password" id="inp-pass" autocomplete="current-password" placeholder="kata sandi" style="font-size:15px;margin-top:8px" />
      <div id="login-status" style="font-size:12.5px;min-height:20px;margin-top:8px;color:#3d5a80"></div>`,
      [
        { label: Lang.t("cancel"), cls:"btn-ghost", fn: closeModal },
        { label: Lang.t("login"), cls:"btn-primary", fn: async ()=>{
            const email = ($("inp-email").value || "").trim();
            const pass = String($("inp-pass").value || "");
            if (!email || !pass) return;
            $("login-status").textContent = "Masuk…";
            try{
              await Cloud.signIn(email, pass);
              closeModal();
              toast("Berhasil masuk");
              openTeacherCloud();
            }catch(e){
              $("login-status").innerHTML = `<span style="color:#e4573d">✕ ${escapeHtml(e.message)}</span>`;
            }
          }}
      ]);
  }

  async function loadCloudDash(){
    const box = $("cloud-dash");
    if (!box) return;
    try{
      const d = await Cloud.teacherData();
      const cls = (d.classes || []);
      const sts = (d.students || []);
      box.innerHTML = `
        <h3 style="font-size:14px;margin:4px 0 6px">Kelas</h3>
        ${cls.length ? cls.map(c=>`<div class="rb" style="display:flex;justify-content:space-between;background:#f2f8fd;border-radius:10px;padding:7px 10px;margin-bottom:4px">
          <span>${escapeHtml(c.class_name)} · <b>${escapeHtml(c.join_code)}</b></span>
          <span>${c.students} siswa · ★${c.total_stars} · ${c.accuracy}%</span></div>`).join("")
          : "<p style='color:#93a8bd'>Belum ada kelas.</p>"}
        <h3 style="font-size:14px;margin:12px 0 6px">Siswa</h3>
        ${sts.length ? sts.slice(0,15).map(x=>`<div class="rb" style="display:flex;justify-content:space-between;background:#f7fbfe;border-radius:10px;padding:7px 10px;margin-bottom:4px">
          <span>${x.avatar} ${escapeHtml(x.nickname)}</span>
          <span>★${x.stars} · ${x.accuracy}% · ${Math.round(x.seconds/60)}m</span></div>`).join("")
          : "<p style='color:#93a8bd'>Belum ada data siswa.</p>"}`;
    }catch(e){
      box.innerHTML = `<span style="color:#e4573d">Gagal memuat: ${escapeHtml(e.message)}</span>`;
    }
  }

  /* ============================================================
     REKAM SUARA GURU (fitur pembeda)
     ============================================================ */
  const VOICE_KEYS = [
    { k:"hero-count", id:"Ada berapa apel?", label:"Hitung benda" },
    { k:"hero-tapall", id:"Ketuk semua bola!", label:"Ketuk semua" },
    { k:"hero-num", id:"Ketuk bilangan tiga", label:"Kenali bilangan" },
    { k:"hero-cmp", id:"Mana yang lebih banyak?", label:"Bandingkan" },
    { k:"hero-add", id:"Tiga ditambah dua sama dengan berapa?", label:"Penjumlahan" },
    { k:"hero-sub", id:"Lima dikurangi dua sama dengan berapa?", label:"Pengurangan" },
    { k:"hero-pattern", id:"Apa gambar berikutnya?", label:"Pola" },
    { k:"hero-shape", id:"Mana bentuk segitiga?", label:"Bentuk" },
    { k:"hero-letter", id:"Huruf apa di awal kata bola?", label:"Huruf awal" },
    { k:"hero-word", id:"Susun hurufnya menjadi bola", label:"Susun kata" },
    { k:"praise1", id:"Hebat!", label:"Pujian 1" },
    { k:"praise2", id:"Keren sekali!", label:"Pujian 2" },
    { k:"praise3", id:"Bagus!", label:"Pujian 3" }
  ];

  async function openVoiceRecorder(){
    if (!navigator.mediaDevices || !window.MediaRecorder){
      return openModal(Lang.t("recordVoice"), `<p style="font-size:13px;color:#e4573d">${Lang.t("recNotSupported")}</p>`,
        [{label:Lang.t("close"), cls:"btn-primary", fn:closeModal}]);
    }
    const saved = await VoiceBank.keys();
    const rows = VOICE_KEYS.map(v=>{
      const key = VoiceBank.hash(v.id);
      const has = saved.includes(key);
      return `<div class="switch-row" style="padding:9px 4px">
        <span style="font-size:13px">${v.label}<small>"${v.id}"</small></span>
        <span style="display:flex;gap:6px;flex:none">
          <button class="btn btn-ghost btn-sm" data-rec="${v.k}" data-text="${encodeURIComponent(v.id)}">🎙</button>
          <button class="btn btn-ghost btn-sm" data-play="${v.k}" data-text="${encodeURIComponent(v.id)}" ${has?"":"disabled style=opacity:.4"}>▶</button>
          <button class="btn btn-ghost btn-sm" data-del="${v.k}" data-text="${encodeURIComponent(v.id)}" ${has?"":"disabled style=opacity:.4"}>🗑</button>
        </span></div>`;
    }).join("");
    openModal(Lang.t("recordVoice"), `
      <p style="font-size:12px;color:#3d5a80;margin:0 0 10px">${Lang.t("recordVoiceInfo")}</p>
      <div style="text-align:left;max-height:48vh;overflow:auto">${rows}</div>`,
      [{label:Lang.t("close"), cls:"btn-primary", fn:closeModal}]);

    let rec = null, chunks = [], recordingBtn = null;
    const body = $("modal-body");
    body.addEventListener("click", async (e)=>{
      const recBtn = e.target.closest("[data-rec]");
      const playBtn = e.target.closest("[data-play]");
      const delBtn = e.target.closest("[data-del]");

      if (recBtn){
        const text = decodeURIComponent(recBtn.dataset.text);
        if (rec){
          rec.stop(); rec = null;
          if (recordingBtn) recordingBtn.textContent = "🎙";
          recordingBtn = null;
          return;
        }
        try{
          const stream = await navigator.mediaDevices.getUserMedia({audio:true});
          chunks = [];
          rec = new MediaRecorder(stream);
          rec.ondataavailable = ev => { if (ev.data.size) chunks.push(ev.data); };
          rec.onstop = async ()=>{
            stream.getTracks().forEach(t=>t.stop());
            const blob = new Blob(chunks, {type: chunks[0] ? chunks[0].type : "audio/webm"});
            await VoiceBank.put(VoiceBank.hash(text), blob);
            track("teacher_voice_record");
            recBtn.textContent = "🎙";
            toast(Lang.t("voiceSaved"));
            const play = body.querySelector(`[data-play][data-text="${encodeURIComponent(text)}"]`);
            const del = body.querySelector(`[data-del][data-text="${encodeURIComponent(text)}"]`);
            [play, del].forEach(b=>{ if (b){ b.disabled = false; b.style.opacity = 1; } });
          };
          rec.start();
          recBtn.textContent = "⏹";
          recordingBtn = recBtn;
          Audio3.sfx.pop();
        }catch(err){
          toast(Lang.t("micDenied"));
        }
        return;
      }
      if (playBtn){
        const text = decodeURIComponent(playBtn.dataset.text);
        const blob = await VoiceBank.get(VoiceBank.hash(text));
        if (blob){
          const url = URL.createObjectURL(blob);
          const a = new Audio(url);
          a.onended = ()=> URL.revokeObjectURL(url);
          a.play().catch(()=>{});
        }
        return;
      }
      if (delBtn){
        const text = decodeURIComponent(delBtn.dataset.text);
        await VoiceBank.del(VoiceBank.hash(text));
        delBtn.disabled = true; delBtn.style.opacity = .4;
        const play = body.querySelector(`[data-play][data-text="${encodeURIComponent(text)}"]`);
        if (play){ play.disabled = true; play.style.opacity = .4; }
        toast("Dihapus");
        return;
      }
    });
  }

  /* ============================================================
     LEMBAR KERJA & RAPOR CETAK (nilai jual ke sekolah)
     ============================================================ */
  function printWorksheet(){
    track("worksheet_print");
    const p = Store.current();
    const items = Items.map(i=>i.emoji);
    const rnd = (a,b)=> a + Math.floor(Math.random()*(b-a+1));
    const rows = [];
    let no = 1;
    for (let i=0;i<6;i++){
      const n = rnd(2,8);
      rows.push({ type:"count", no:no++, text:`Ada berapa benda?  ${items[i%items.length].repeat(n)}   ➜  ______`, ans:n });
    }
    for (let i=0;i<5;i++){
      const a = rnd(1,8), b = rnd(1, 9-a);
      rows.push({ type:"add", no:no++, text:`${a} + ${b} = ______`, ans:a+b });
    }
    for (let i=0;i<4;i++){
      const a = rnd(3,10), b = rnd(1,a-1);
      rows.push({ type:"sub", no:no++, text:`${a} − ${b} = ______`, ans:a-b });
    }
    const shapes = ["⭕ lingkaran","🟥 persegi","🔺 segitiga","⭐ bintang"];
    rows.push({ type:"shape", no:no++, text:`Tarik garis dari bentuk ke namanya:  ${shapes.join("   ")}`, ans:"" });

    const html = `<!doctype html><html lang="id"><head><meta charset="utf-8">
      <title>Lembar Kerja — Hitung Ceria</title>
      <style>
        body{font-family:"Segoe UI",Arial,sans-serif;margin:28px;color:#1d3557}
        h1{font-size:20px;margin:0 0 2px} .sub{font-size:12px;color:#5a7590;margin-bottom:14px}
        .head{display:flex;justify-content:space-between;font-size:12px;border-bottom:2px solid #1d3557;padding-bottom:8px;margin-bottom:16px}
        .item{font-size:15px;padding:10px 0;border-bottom:1px dashed #cfdcea;line-height:1.7}
        .key{margin-top:22px;font-size:11.5px;color:#5a7590;background:#f2f8fd;padding:12px;border-radius:8px}
        .foot{margin-top:18px;font-size:10.5px;color:#8aa2b8}
        @media print{ .noprint{display:none} }
      </style></head><body>
      <div class="head"><span><b>Nama:</b> ______________________</span><span><b>Tanggal:</b> __________</span><span><b>Kelas:</b> ______</span></div>
      <h1>Lembar Kerja Berhitung (TK/PAUD)</h1>
      <div class="sub">Hitung Ceria 3D · ${p ? "Pemain: " + escapeHtml(p.name) : ""} · Level pemula</div>
      ${rows.map(r=>`<div class="item">${r.no}. ${r.text}</div>`).join("")}
      <div class="key"><b>Kunci jawaban guru:</b> ${rows.filter(r=>r.ans!=="").map(r=>`${r.no}) ${r.ans}`).join("  ")}</div>
      <div class="foot">© Hitung Ceria — boleh diperbanyak untuk keperluan kelas yang memiliki lisensi.</div>
      <p class="noprint"><button onclick="window.print()">🖨 Cetak</button></p>
      </body></html>`;
    const w = window.open("", "_blank");
    if (w){ w.document.write(html); w.document.close(); }
    else toast("Izinkan pop-up untuk mencetak");
  }

  function printReport(){
    track("report_print");
    const g = Store.get();
    const names = {
      count:"Berhitung", compare:"Membandingkan", add:"Penjumlahan", sub:"Pengurangan",
      pattern:"Pola", shape:"Bentuk geometri", letter:"Huruf", spelling:"Menyusun kata"
    };
    const rows = g.players.map(p=>{
      const pr = Store.progress(p.id);
      const acc = Store.accuracy(p.id);
      const skills = Object.keys(names).map(k=>{
        const sk = pr.skills[k];
        const a = sk && sk.att ? Math.round(100*sk.corr/sk.att) : null;
        return `<td>${a == null ? "–" : a+"%"}</td>`;
      }).join("");
      return `<tr><td>${p.avatar} ${escapeHtml(p.name)}</td><td>★${pr.stars}</td><td>${pr.sessions}</td>
        <td>${pr.correct}</td><td>${pr.wrong}</td><td>${acc == null ? "–" : acc+"%"}</td>${skills}</tr>`;
    }).join("");
    const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Rapor Kemajuan — Hitung Ceria</title>
      <style>
        body{font-family:"Segoe UI",Arial,sans-serif;margin:26px;color:#1d3557;font-size:12px}
        h1{font-size:19px;margin:0 0 4px} .sub{color:#5a7590;margin-bottom:16px}
        table{width:100%;border-collapse:collapse;margin-bottom:18px}
        th,td{border:1px solid #cfdcea;padding:7px 6px;text-align:center}
        th{background:#eef5fc;font-size:11px}
        td:first-child,th:first-child{text-align:left}
        .reco{background:#fff8e5;border:1px dashed #f4cf78;padding:12px;border-radius:8px;font-size:11.5px;line-height:1.6}
        .foot{margin-top:16px;font-size:10px;color:#8aa2b8}
        @media print{.noprint{display:none}}
      </style></head><body>
      <h1>Rapor Kemajuan Belajar — Hitung Ceria</h1>
      <div class="sub">Sekolah: ____________________ · Kelas: __________ · Tanggal: ${new Date().toLocaleDateString("id-ID")}</div>
      <table><thead><tr><th>Pemain</th><th>Bintang</th><th>Sesi</th><th>Benar</th><th>Salah</th><th>Akurasi</th>
      ${Object.values(names).map(n=>`<th>${n}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table>
      <div class="reco"><b>Catatan guru:</b><br><br><br></div>
      <div class="foot">Data diambil dari perangkat ini (offline). Edisi sekolah dapat menarik data ke dasbor server sekolah.</div>
      <p class="noprint"><button onclick="window.print()">🖨 Cetak rapor</button></p>
      </body></html>`;
    const w = window.open("", "_blank");
    if (w){ w.document.write(html); w.document.close(); }
    else toast("Izinkan pop-up untuk mencetak");
  }

  /* ============================================================
     DASBOR GURU
     ============================================================ */
  function openTeacherGate(){
    const a = Math.floor(Math.random()*8)+3, b = Math.floor(Math.random()*8)+2;
    openModal(Lang.t("gateTitle"), `
      <p class="gate-q">${Lang.t("gateQuestion",{a,b})}</p>
      <p style="font-size:12px;color:#93a8bd">${Lang.t("gateHint")}</p>
      <input type="text" id="gate-ans" inputmode="numeric" placeholder="?" style="max-width:140px;margin:8px auto;display:block" />`,
      [
        { label:Lang.t("cancel"), cls:"btn-ghost", fn: closeModal },
        { label:"➜", cls:"btn-primary", fn: ()=>{
            const v = Number(($("gate-ans").value || "").trim());
            if (v === a+b){ closeModal(); openTeacher(); }
            else { toast("Coba lagi ya"); $("gate-ans").value = ""; }
          }}
      ]);
  }

  function openTeacher(){
    track("teacher_dashboard_open");
    show("scr-teacher");
    const p = Store.current();
    const pr = Store.progress(p.id);
    $("hud-title").textContent = Lang.t("teacherDash");
    $("hud-sub").textContent = p.name;

    const acc = Store.accuracy(p.id);
    $("dash-stats").innerHTML = `
      <div class="stat-box"><b>${p.avatar}</b><span>${escapeHtml(p.name)}</span></div>
      <div class="stat-box"><b>${pr.stars}</b><span>${Lang.t("totalStars")}</span></div>
      <div class="stat-box"><b>${pr.sessions}</b><span>${Lang.t("sessions")}</span></div>
      <div class="stat-box"><b>${pr.correct}</b><span>${Lang.t("totalCorrect")}</span></div>
      <div class="stat-box"><b>${pr.wrong}</b><span>${Lang.t("totalWrong")}</span></div>
      <div class="stat-box"><b>${acc == null ? "–" : acc+"%"}</b><span>${Lang.t("avgAccuracy")}</span></div>
      <div class="stat-box"><b>${Math.round(pr.seconds/60)}</b><span>${Lang.t("minutes")}</span></div>`;

    const skillNames = {
      count:bi("Berhitung","Counting"), compare:bi("Membandingkan","Comparing"),
      add:bi("Penjumlahan","Addition"), sub:bi("Pengurangan","Subtraction"),
      pattern:bi("Pola","Patterns"), shape:bi("Bentuk geometri","Shapes"),
      letter:bi("Huruf","Letters"), spelling:bi("Menyusun kata","Spelling")
    };
    const tbl = $("skill-table");
    tbl.innerHTML = "";
    const weak = [], strong = [];
    Object.keys(skillNames).forEach(k=>{
      const s = pr.skills[k];
      const a = s && s.att ? Math.round(100*s.corr/s.att) : null;
      const row = el("div","skill-row");
      row.innerHTML = `<span>${TX(skillNames[k])}</span>
        <div class="track"><i style="width:${a == null ? 0 : a}%"></i></div>
        <b style="text-align:right">${a == null ? "–" : a+"%"}</b>`;
      tbl.appendChild(row);
      if (a != null){
        if (a >= 80) strong.push(TX(skillNames[k]));
        else if (a < 60) weak.push(TX(skillNames[k]));
      }
    });

    const acts = $("activity-list");
    acts.innerHTML = "";
    if (!pr.history.length) acts.innerHTML = `<p style="font-size:12px;color:#93a8bd">${Lang.t("noData")}</p>`;
    pr.history.slice(0,12).forEach(h=>{
      const isl = Curriculum.island(h.levelId.split("-")[0]);
      const row = el("div","act-row");
      row.innerHTML = `<span>${isl ? isl.icon+" "+TX(isl.title) : h.levelId} · Lv ${h.levelId.split("-")[1]}</span>
        <span>★${h.stars} · ${h.correct}✓ ${h.wrong}✗ · ${new Date(h.ts).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</span>`;
      acts.appendChild(row);
    });

    let reco = "";
    if (!strong.length && !weak.length) reco = Lang.t("noData");
    else {
      if (weak.length) reco += `⚠️ <b>${Lang.t("recoWeak")}:</b> ${weak.join(", ")}.<br>`;
      if (strong.length) reco += `✅ <b>${Lang.t("recoStrong")}:</b> ${strong.join(", ")}.`;
      reco += `<br><br>💡 Sarankan anak memainkan pulau <b>${weak.length ? weak[0] : (strong[0]||"")}</b> selama 10–15 menit, lalu ulangi level dengan bintang 1–2.`;
    }
    $("dash-reco").innerHTML = reco;

    const playersTbl = $("dash-players");
    playersTbl.innerHTML = "";
    Store.players().forEach(pl=>{
      const ppr = Store.progress(pl.id);
      const a = Store.accuracy(pl.id);
      const row = el("div","skill-row");
      row.innerHTML = `<span>${pl.avatar} ${escapeHtml(pl.name)}</span>
        <div class="track"><i style="width:${a == null ? 0 : a}%"></i></div>
        <b style="text-align:right">★${ppr.stars}</b>`;
      playersTbl.appendChild(row);
    });
  }

  function exportCsv(){
    const csv = Store.exportCsv();
    const blob = new Blob(["\ufeff" + csv], {type:"text/csv;charset=utf-8"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hitung-ceria-kemajuan-" + new Date().toISOString().slice(0,10) + ".csv";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=> URL.revokeObjectURL(url), 3000);
    toast("CSV diunduh");
  }
  function confirmReset(){
    confirm_(Lang.t("resetConfirm"), ()=>{ Store.resetAll(); openTeacher(); });
  }

  window.addEventListener("hc-recorded-guidance",event=>{
    let status=$("recorded-guidance-status");
    if(!status){status=document.createElement("p");status.id="recorded-guidance-status";status.setAttribute("role","status");$("task-instruction").after(status);}
    const {language,text}=event.detail;status.lang=language;status.dir=language==="ar"?"rtl":"ltr";
    status.textContent=(language==="ar"?"إرشاد صوتي، وليس قراءة كاملة للسؤال: ":"Panduan suara, bukan pembacaan soal lengkap: ")+text;status.classList.remove("hidden");
  });
  window.addEventListener("hc-narration-unavailable", ()=>toast(window.HCLearningLanguage.unavailableText(Store.settings().lang), 5000));

  /* pegangan untuk pengujian otomatis & dasbor guru (tidak dipakai gameplay) */
  if (typeof window !== "undefined"){
    window.HC_GAME = { state, currentQ, answerChoice, startLevel, nextLevel };
  }

  return { boot, openMap, openProfiles, openLevels, startLevel, setNarrationLanguage };
})();

document.addEventListener("DOMContentLoaded", ()=>{
  App.boot();
  setTimeout(()=>{ try{ window.HC_tampilPengumuman && window.HC_tampilPengumuman(); }catch(e){} }, 1400);
});

/* dukungan untuk skrip uji otomatis (tanpa DOM penuh) */
if (typeof window !== "undefined") { window.__App = App; window.App = App; }
