/* ============================================================
   audio.js — narasi suara (TTS) + efek suara + musik latar
   Tidak memakai file audio eksternal: semua suara dibuat di
   perangkat (Web Audio) sehingga aplikasi tetap ringan & offline.
   ============================================================ */
const Audio3 = (function(){
  let ctx = null, musicGain = null, sfxGain = null, musicTimer = null, musicStep = 0;
  let voices = [];
  let ttsOk = ("speechSynthesis" in window);

  function init(){
    if (ctx) return;
    try{
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      sfxGain = ctx.createGain(); sfxGain.gain.value = 0.32; sfxGain.connect(ctx.destination);
      musicGain = ctx.createGain(); musicGain.gain.value = 0.0; musicGain.connect(ctx.destination);
    }catch(e){ console.warn("WebAudio tidak tersedia", e); }
    if (ttsOk){
      const loadV = () => { voices = window.speechSynthesis.getVoices() || []; };
      loadV();
      window.speechSynthesis.onvoiceschanged = loadV;
    }
  }
  function resume(){ if (ctx && ctx.state === "suspended") ctx.resume(); }

  /* ---------------- TTS ---------------- */
  function pickVoice(lang){
    const l = (lang||"id").toLowerCase();
    const want = l === "en" ? ["en-us","en-gb","en"] : ["id-id","id"];
    for (const w of want){
      const v = voices.find(v=>v.lang && v.lang.toLowerCase().replace("_","-").startsWith(w));
      if (v) return v;
    }
    return null;
  }

  let curAudio = null;
  async function speak(text, opts){
    opts = opts || {};
    const st = Store.settings();
    if (!st.voice || !text) return;
    // 1) bila guru sudah merekam kalimat ini -> putar rekaman guru
    try{
      const key = VoiceBank.hash(String(text));
      const blob = await VoiceBank.get(key);
      if (blob){
        stopSpeak();
        const url = URL.createObjectURL(blob);
        curAudio = new Audio(url);
        curAudio.onended = ()=> { URL.revokeObjectURL(url); curAudio = null; };
        curAudio.play().catch(()=>{});
        return;
      }
    }catch(e){ /* lanjut ke TTS */ }
    stopSpeak();
    const spokenLanguage=opts.language || (st.lang==='en'?'en':'id');
    if(window.HCOfflineSpeech&&window.HCOfflineSpeech.play(spokenLanguage,text,()=>{console.warn('Narasi tidak dapat diputar. Ketuk ulang tombol suara.');}))return;
    if (!ttsOk) return;
    try{
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text));
      u.lang = st.lang === "en" ? "en-US" : "id-ID";
      const v = pickVoice(st.lang);
      if (v) u.voice = v;
      u.rate = opts.rate || st.voiceRate || 0.92;
      u.pitch = opts.pitch || 1.15;
      u.volume = 1;
      window.speechSynthesis.speak(u);
    }catch(e){ /* diabaikan */ }
  }
  function stopSpeak(){
    if(window.HCOfflineSpeech)window.HCOfflineSpeech.stop();
    if (curAudio){ try{ curAudio.pause(); }catch(e){} curAudio = null; }
    if (ttsOk) try{ window.speechSynthesis.cancel(); }catch(e){}
  }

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
    musicGain.gain.setTargetAtTime(0.075, ctx.currentTime, 0.8);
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

  return { init, resume, speak, stopSpeak, sfx: SFX, startMusic, stopMusic, applyMusicSetting, hasTTS: ()=>ttsOk };
})();
