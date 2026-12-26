/* Pemilihan rekaman dan fallback suara untuk halaman Kosakata. */
const HCKosakataAudio = (() => {
  const LOCALE = Object.freeze({
    id: "id-ID", en: "en-US", ar: "ar-SA", zh: "zh-CN", hi: "hi-IN",
    es: "es-ES", fr: "fr-FR", ja: "ja-JP", ko: "ko-KR", pt: "pt-BR", ru: "ru-RU"
  });
  const ID_VERB_RECORDINGS = new Set([
    "makan", "minum", "tidur", "duduk", "berdiri", "berjalan", "berlari",
    "membaca", "menulis", "bermain", "mendengar", "melihat"
  ]);
  const AR_VERB_RECORDINGS = new Set([
    "makan", "minum", "tidur", "duduk", "berdiri", "berjalan", "berlari",
    "membaca", "menulis", "bermain", "mendengar", "melihat", "bangun", "mandi",
    "mencuci", "menyikat gigi", "berpakaian", "membuka", "menutup", "mengambil",
    "memberi", "membawa", "melempar", "menangkap", "menendang", "melompat", "menari",
    "bernyanyi", "berbicara", "tersenyum", "tertawa", "menangis", "menggambar",
    "mewarnai", "menghitung", "belajar", "mengajar", "membantu", "memasak", "menyapu",
    "menyiram", "mendorong", "menarik", "berenang", "memanjat", "terbang", "bersepeda"
  ]);

  function hasRecording(language, mode, key) {
    if (!LOCALE[language]) return false;
    if (mode === "benda") return true;
    if (mode !== "kerja") return false;
    if (language === "id") return ID_VERB_RECORDINGS.has(key);
    return language === "ar" && AR_VERB_RECORDINGS.has(key);
  }

  function source(language, key, mode) {
    if (!LOCALE[language] || typeof key !== "string") return null;
    const normalizedKey = key.trim();
    const stem = normalizedKey.replace(/\s+/g, "-");
    if (!/^[a-z0-9-]+$/i.test(stem)) return null;
    if (language === "ar" && mode === "kerja" && AR_VERB_RECORDINGS.has(normalizedKey))
      return `audio/kosakata11/ar/kerja/${stem}.wav`;
    return language === "id"
      ? `audio/kosakata11/${stem}.mp3`
      : `audio/kosakata11/${language}/${stem}.mp3`;
  }

  function matchingVoice(voices, locale) {
    const normalizedLocale = locale.toLowerCase();
    const base = normalizedLocale.split("-")[0];
    const normalized = voices.map(voice => ({
      voice,
      lang: String(voice.lang || "").replace(/_/g, "-").toLowerCase()
    }));
    return normalized.find(item => item.lang === normalizedLocale)?.voice
      || normalized.find(item => item.lang.split("-")[0] === base)?.voice
      || null;
  }

  /* Jangan menyerahkan bahasa yang tidak tersedia ke suara default perangkat:
     jika tak ada suara dengan locale yang sesuai, laporkan gagal agar UI tidak
     tanpa sengaja melafalkan kata dengan bahasa lain. */
  // Every fallback request owns a session. Native cancel() alone does not
  // remove a pending voiceschanged listener, which can otherwise speak later.
  const sessions=new WeakMap();
  function stop(platform){
    const host=platform||(typeof window!=="undefined"?window:null);
    const current=host&&sessions.get(host);
    if(!current)return;
    current.cancel();sessions.delete(host);
    try{host.HCOfflineSpeech?.stop();}catch(e){}
    try{host.speechSynthesis?.cancel();}catch(e){}
  }
  function speak(language, text, platform, onUnavailable, isCurrent) {
    const host=platform||(typeof window!=="undefined"?window:null),locale=LOCALE[language];
    if(!host||!locale||!String(text||"").trim())return false;
    stop(host);
    let closed=false,timer=null,listener=null;
    const synth=host.speechSynthesis,Utterance=host.SpeechSynthesisUtterance;
    const cleanup=()=>{
      if(listener)synth?.removeEventListener?.("voiceschanged",listener);
      listener=null;
      if(timer!==null)(host.clearTimeout?.bind(host)||clearTimeout)(timer);
      timer=null;
    };
    const session={cancel(){closed=true;cleanup();}};
    sessions.set(host,session);
    const active=()=>{if(closed)return false;try{return typeof isCurrent!=="function"||isCurrent()!==false;}catch(e){return false;}};
    const complete=()=>{closed=true;cleanup();if(sessions.get(host)===session)sessions.delete(host);};
    const unavailable=()=>{const notify=active();complete();if(notify&&typeof onUnavailable==="function")onUnavailable();};
    if(!active()){complete();return false;}
    if(!["id","ar"].includes(language)&&host.HCOfflineSpeech?.play(language,text,unavailable,active,complete))return true;
    if(!synth||typeof Utterance!=="function"){complete();return false;}
    const voicesNow=()=>{try{return synth.getVoices?.()||[];}catch(e){return[];}};
    const say=voice=>{
      if(!active()){complete();return false;}
      cleanup();
      try{
        const u=new Utterance(host.HCSpeechText?.prepare(language,text)||text);
        u.lang=locale;u.voice=voice;u.rate=.84;
        u.onend=complete;
        u.onerror=event=>{if(event&&["canceled","interrupted"].includes(event.error)){complete();return;}unavailable();};
        synth.cancel();synth.speak(u);return true;
      }catch(e){complete();return false;}
    };
    const voice=matchingVoice(voicesNow(),locale);
    if(voice)return say(voice);
    // A partial list (e.g. only English) is not proof that Indonesian will
    // never arrive. Wait for the requested locale, never speak the default.
    if(typeof synth.addEventListener!=="function"){complete();return false;}
    listener=()=>{
      if(!active()){complete();return;}
      const voice=matchingVoice(voicesNow(),locale);
      if(voice&&!say(voice)&&typeof onUnavailable==="function")onUnavailable();
    };
    synth.addEventListener("voiceschanged",listener);
    timer=(host.setTimeout?.bind(host)||setTimeout)(unavailable,1200);
    return "pending";
  }

  return Object.freeze({
    languages: Object.freeze(Object.keys(LOCALE)),
    locale: language => LOCALE[language] || null,
    hasRecording,
    source,
    speak,
    stop
  });
})();

if (typeof module !== "undefined" && module.exports) module.exports = HCKosakataAudio;
