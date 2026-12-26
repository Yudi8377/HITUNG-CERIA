/* ============================================================
   audio.js — narasi suara (TTS) + efek suara + musik latar
   Indonesia: rekaman guru → rekaman eksplisit/kurasi → TTS Indonesia.
   Bahasa lain: rekaman eksplisit/kurasi → audio utuh → TTS dengan locale cocok.
   Tidak semua narasi lama telah diganti; lihat manifest paket narasi.
   ============================================================ */
const Audio3 = (function(){
  let ctx = null, musicGain = null, sfxGain = null, musicTimer = null, musicStep = 0;
  let voices = [];
  let ttsOk = ("speechSynthesis" in window);

  // Owners release on completion, failure and cancellation; no delayed restore timer.
  // Variable story problems may use quieter device voices. Remove backing
  // tracks while reading them rather than boosting speech into clipping.
  const narrationOwners = new Set(), focusOwners = new Set();
  function narrationMusicLevel(){return focusOwners.size ? 0 : narrationOwners.size ? 0.008 : 0.075;}
  function applyNarrationMix(){
    if(musicGain && ctx)musicGain.gain.setTargetAtTime(Store.settings().music && musicTimer ? narrationMusicLevel() : 0,ctx.currentTime,focusOwners.size?0.01:0.04);
    if(sfxGain && ctx)sfxGain.gain.setTargetAtTime(focusOwners.size?0:narrationOwners.size?0.08:0.32,ctx.currentTime,focusOwners.size?0.01:0.025);
  }
  function setNarrationActive(owner, active, focus=false){
    if(active)narrationOwners.add(owner);else narrationOwners.delete(owner);
    if(active && focus)focusOwners.add(owner);else focusOwners.delete(owner);
    applyNarrationMix();
  }
  function init(){
    if (ctx) return;
    try{
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      sfxGain = ctx.createGain(); sfxGain.gain.value = 0.32; sfxGain.connect(ctx.destination);
      musicGain = ctx.createGain(); musicGain.gain.value = 0.0; musicGain.connect(ctx.destination);
      applyNarrationMix();
    }catch(e){ console.warn("WebAudio tidak tersedia", e); }
    if (ttsOk){
      const loadV = () => { voices = window.speechSynthesis.getVoices() || []; };
      loadV();
      if (window.speechSynthesis.addEventListener) window.speechSynthesis.addEventListener("voiceschanged", loadV);
      else window.speechSynthesis.onvoiceschanged = loadV;
    }
  }
  function resume(){ if (ctx && ctx.state === "suspended") ctx.resume(); }

  /* ---------------- TTS ---------------- */
  const locales = {id:"id-ID",en:"en-US",ar:"ar-SA",zh:"zh-CN",hi:"hi-IN",es:"es-ES",fr:"fr-FR",ja:"ja-JP",ko:"ko-KR",pt:"pt-BR",ru:"ru-RU"};
  function pickVoice(language,voiceURI){
    // Refresh after a user gesture: mobile engines often load voices late.
    try { voices = window.speechSynthesis.getVoices() || []; } catch(e){}
    const locale = (locales[language] || "").toLowerCase();
    if (!locale) return null;
    const base = locale.split("-")[0];
    const matching = voices.filter(v=>String(v.lang||"").replace(/_/g,"-").toLowerCase().split("-")[0]===base);
    if(voiceURI)return matching.find(v=>v.voiceURI===voiceURI)||null;
    const exact = matching.filter(v=>String(v.lang).replace(/_/g,"-").toLowerCase()===locale);
    const pool = exact.length ? exact : matching;
    return pool.find(v=>/natural|neural|online|google/i.test(v.name||"")) || pool[0] || null;
  }
  let voiceWaitCleanup=null,playbackTimer=null;
  const exhaustedVoiceWaits=new Set();
  function waitForVoice(language,voiceURI,active){
    const immediate=pickVoice(language,voiceURI);
    if(immediate || !ttsOk || exhaustedVoiceWaits.has(language))return Promise.resolve(immediate);
    return new Promise(resolve=>{
      let timer=null,closed=false;
      const cleanup=value=>{if(closed)return;closed=true;clearTimeout(timer);window.speechSynthesis.removeEventListener?.("voiceschanged",changed);voiceWaitCleanup=null;resolve(value);};
      const changed=()=>{if(!active()){cleanup(null);return;}const voice=pickVoice(language,voiceURI);if(voice)cleanup(voice);};
      voiceWaitCleanup=()=>cleanup(null);
      window.speechSynthesis.addEventListener?.("voiceschanged",changed);
      timer=setTimeout(()=>{exhaustedVoiceWaits.add(language);cleanup(null);},1200);
      changed();
    });
  }
  let diagnostic=null;
  let curAudio = null, objectURL = null, speechEpoch = 0, sequenceEpoch = 0, currentFinish = null;
  function stopCurrent(){
    if(voiceWaitCleanup)voiceWaitCleanup();
    clearTimeout(playbackTimer);playbackTimer=null;
    setNarrationActive("world",false);
    if(diagnostic && ["pending","playing"].includes(diagnostic.status))diagnostic.status="cancelled";
    speechEpoch++;
    const done=currentFinish; currentFinish=null; if(done) done(false);
    if(window.HCOfflineSpeech)window.HCOfflineSpeech.stop();
    if(curAudio){curAudio.onended=null;curAudio.onerror=null;try{curAudio.pause();}catch(e){}curAudio=null;}
    if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null;}
    if(ttsOk)try{window.speechSynthesis.cancel();}catch(e){}
  }
  function stopSpeak(){sequenceEpoch++;stopCurrent();}
  function unavailable(){
    console.warn("Narasi tidak dapat diputar. Ketuk ulang tombol suara.");
    if(window.dispatchEvent && typeof CustomEvent!=="undefined")window.dispatchEvent(new CustomEvent("hc-narration-unavailable"));
  }
  async function speak(text,opts){
    window.HCLearningSpeech?.stop();
    opts=opts||{};
    if(opts.sequenceTicket!==sequenceEpoch)sequenceEpoch++;
    stopCurrent();
    const ticket=speechEpoch,st=Store.settings();
    if(!st.voice||!text)return false;
    setNarrationActive("world",true,opts.focus===true);
    diagnostic={text:String(text),language:opts.language || (locales[st.lang]?st.lang:"id"),source:"pending",status:"pending"};
    const active=()=>ticket===speechEpoch;
    const finish=success=>{
      if(!active())return;
      clearTimeout(playbackTimer);playbackTimer=null;
      setNarrationActive("world",false);
      diagnostic.status=success?"completed":"unavailable";
      const done=currentFinish;currentFinish=null;
      if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null;}
      curAudio=null;
      if(done)done(success);
    };
    playbackTimer=setTimeout(()=>{if(!active())return;stopCurrent();diagnostic.status="unavailable";unavailable();},Math.min(180000,Math.max(30000,String(text).length*120+10000)));
    function playFile(src,ownedURL,source="explicit"){
      if(!active())return Promise.resolve(false);
      diagnostic.source=source;diagnostic.status="playing";
      if(!ownedURL)diagnostic.file=src;
      if(ownedURL)objectURL=src;
      let audio;
      try{audio=curAudio=new Audio(src);audio.preload="auto";audio.volume=1;}catch(e){unavailable();finish(false);return Promise.resolve(false);}
      return new Promise(resolve=>{
        currentFinish=resolve;
        const fail=()=>{if(!active()||curAudio!==audio)return;unavailable();finish(false);};
        audio.onended=()=>{if(active()&&curAudio===audio)finish(true);};audio.onerror=fail;
        try{const started=audio.play();if(started&&started.catch)started.catch(fail);}catch(e){fail();}
      });
    }
    const language=opts.language || (locales[st.lang]?st.lang:"id");
    // The legacy teacher recorder stores Indonesian phrases without locale metadata.
    // Do not play these untagged clips for numbers shared with another language.
    // Keep intentionally recorded teacher overrides. A late IndexedDB lookup must
    // never resurrect an obsolete question after another prompt or navigation.
    try{
      if(!opts.deviceOnly && !opts.skipTeacher && language==="id" && typeof VoiceBank!=="undefined"){
        const blob=await VoiceBank.get(VoiceBank.hash(String(text)));
        if(!active())return false;
        if(blob)return playFile(URL.createObjectURL(blob),true,"teacher");
      }
    }catch(e){if(!active())return false;}
    if(!opts.deviceOnly && typeof opts.file==="string" && /^audio\/(?!.*\.\.)(?!.*[?#\\])[^\s]+$/.test(opts.file))return playFile(opts.file,false);
    const selectedIndonesian=window.HCIndonesianQuestionAudio?.source(language,text);
    if(selectedIndonesian && !opts.deviceOnly){diagnostic.spokenText=window.HCIndonesianQuestionAudio.transcript?.(language,text)||String(text);return playFile(selectedIndonesian,false,"selected-indonesian");}
    const natural=window.HCNaturalNarration && window.HCNaturalNarration.source(language,text);
    if(natural && !opts.deviceOnly)return playFile(natural,false,"curated"); // Never concatenate a replacement sentence.
    const exactQuestion=window.HCExactQuestionAudio?.source(language,text);
    if(exactQuestion && !opts.deviceOnly){diagnostic.spokenText=String(text);return playFile(exactQuestion,false,"exact-question");}
    const packaged=window.HCSpeechText?.recording(language,text);
    if(packaged && !opts.deviceOnly)return playFile(packaged,false,"packaged-number");
    // The pinned v102 Indonesian/Arabic overlay contains unreviewed eSpeak utterances.
    // A complete file is not evidence of clear Indonesian pronunciation. Keep
    // teacher/curated clips above, but never silently substitute that old voice.
    if(!opts.deviceOnly && (window.HCSpeechText?.allowLegacy(language) ?? !["id","ar"].includes(language)) && window.HCOfflineSpeech){
      diagnostic.source="offline-whole";diagnostic.status="playing";
      const result=new Promise(resolve=>{currentFinish=resolve;});
      if(window.HCOfflineSpeech.play(language,text,()=>{if(active()){unavailable();finish(false);}},active,()=>finish(true),{wholeOnly:true}))return result;
      currentFinish=null;
    }
    const recordedGuidance=()=>{
      const g=opts.guidance;
      // Only caller-selected, packaged guidance in the same language; never play
      // another language or pretend this reads the changing question verbatim.
      if(!opts.deviceOnly && g && g.language===language && window.HCRecordedGuidance?.files.some(f=>f.file===g.file&&f.text===g.text)){
        diagnostic.spokenText=g.text;
        if(window.dispatchEvent && typeof CustomEvent!=="undefined")window.dispatchEvent(new CustomEvent("hc-recorded-guidance",{detail:{language,text:g.text}}));
        return playFile(g.file,false,"recorded-guidance");
      }
      finish(false);diagnostic.source="unavailable";unavailable();return Promise.resolve(false);
    };
    if(!ttsOk)return recordedGuidance();
    const voice=pickVoice(language,opts.voiceURI) || (exhaustedVoiceWaits.has(language)?null:await waitForVoice(language,opts.voiceURI,active));
    if(!active())return false;
    if(!voice)return recordedGuidance(); // Never switch to a wrong-language default.
    const spokenText=window.HCSpeechText?.prepare(language,text)||String(text);
    diagnostic.spokenText=spokenText;
    diagnostic.source="device-tts";diagnostic.status="playing";diagnostic.voice={name:voice.name,lang:voice.lang,voiceURI:voice.voiceURI||""};
    return new Promise(resolve=>{
      currentFinish=resolve;
      let ttsFailed=false;
      const useGuidance=()=>{if(ttsFailed||!active()||!currentFinish)return;ttsFailed=true;const done=currentFinish;currentFinish=null;recordedGuidance().then(done);};
      try{
        const u=new SpeechSynthesisUtterance(spokenText);u.lang=locales[language];u.voice=voice;
        const rate=Number(opts.rate ?? st.voiceRate ?? 0.95);
        u.rate=Number.isFinite(rate)?Math.min(1.2,Math.max(0.75,rate)):0.95;
        u.pitch=1;u.volume=1; // Old game calls requested 1.25–1.3, distorting some voices.
        u.onend=()=>{if(!ttsFailed)finish(true);};u.onerror=useGuidance;
        window.speechSynthesis.speak(u);
      }catch(e){useGuidance();}
    });
  }
  async function speakSequence(texts,opts){
    opts=opts||{};const ticket=++sequenceEpoch;
    for(let i=0;i<texts.length;i++){
      if(ticket!==sequenceEpoch)return false;
      if(typeof opts.beforeEach==="function")opts.beforeEach(i);
      if(!await speak(texts[i],{...opts,guidance:i===0?opts.guidance:null,sequenceTicket:ticket}))return false;
    }
    return ticket===sequenceEpoch;
  }
  if(window.addEventListener)window.addEventListener("pagehide",stopSpeak);

  /* ---------------- Efek suara ---------------- */
  function beep(freq, dur, type, startAt, vol, target){
    if (!ctx) return;
    const t0 = ctx.currentTime + (startAt||0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol==null?0.5:vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + (dur||0.16));
    o.connect(g); g.connect(target || sfxGain);
    o.start(t0); o.stop(t0 + (dur||0.16) + 0.02);
  }
  function glide(f1, f2, dur, type, startAt, vol){
    if (!ctx) return;
    const t0 = ctx.currentTime + (startAt||0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(f1, t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(40,f2), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol==null?0.45:vol, t0+0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0+dur);
    o.connect(g); g.connect(sfxGain);
    o.start(t0); o.stop(t0+dur+0.03);
  }

  const SFX = {
    tap(){ if(!sfx()) return; beep(760, 0.07, "triangle", 0, 0.22); },
    pop(){ if(!sfx()) return; glide(420, 900, 0.12, "sine", 0, 0.3); },
    count(){ if(!sfx()) return; beep(560 + Math.random()*80, 0.09, "sine", 0, 0.28); },
    correct(){
      if(!sfx()) return;
      [523.25, 659.25, 783.99, 1046.5].forEach((f,i)=> beep(f, 0.22, "triangle", i*0.075, 0.3));
    },
    wrong(){
      if(!sfx()) return;
      beep(300, 0.16, "sine", 0, 0.26); beep(240, 0.22, "sine", 0.13, 0.24);
    },
    star(){ if(!sfx()) return; [1200,1500,1800].forEach((f,i)=>beep(f,0.1,"sine",i*0.05,0.18)); },
    win(){
      if(!sfx()) return;
      const m = [523.25,587.33,659.25,783.99,880,1046.5];
      m.forEach((f,i)=>{ beep(f,0.28,"triangle",i*0.11,0.28); });
      beep(1318.5,0.5,"sine",0.66,0.22);
    },
    whoosh(){ if(!sfx()) return; glide(900, 260, 0.25, "sine", 0, 0.18); }
  };
  function sfx(){ return Store.settings().sfx; }

  /* ---------------- Musik latar (generatif, lembut) ---------------- */
  const PENTA = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33];
  function startMusic(){
    if (!ctx || musicTimer) return;
    musicGain.gain.setTargetAtTime(narrationMusicLevel(), ctx.currentTime, focusOwners.size?0.01:0.04);
    const pattern = [0,2,4,5,4,2,3,1, 0,2,4,6,5,3,2,0];
    musicStep = 0;
    musicTimer = setInterval(()=>{
      if (!Store.settings().music || !ctx) return;
      const n = pattern[musicStep % pattern.length];
      const f = PENTA[n];
      beep(f, 0.5, "sine", 0, 0.12, musicGain);
      if (musicStep % 4 === 0) beep(f/2, 0.9, "sine", 0, 0.09, musicGain);
      musicStep++;
    }, 520);
  }
  function stopMusic(){
    if (musicGain) musicGain.gain.setTargetAtTime(0.0, ctx.currentTime, 0.5);
    if (musicTimer){ clearInterval(musicTimer); musicTimer = null; }
  }
  function applyMusicSetting(){ if (Store.settings().music) startMusic(); else stopMusic(); }

  return { inspect:()=>diagnostic?JSON.parse(JSON.stringify(diagnostic)):null, init, resume, setNarrationActive, speak, speakSequence, stopSpeak, sfx: SFX, startMusic, stopMusic, applyMusicSetting, hasTTS: ()=>ttsOk };
})();

// Public owner used by Kabi/learning speech to stop world playback, not just TTS.
if(typeof window!=="undefined")window.Audio3=Audio3;
