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

  function hasRecording(language, mode, key) {
    if (!LOCALE[language]) return false;
    if (mode === "benda") return true;
    return mode === "kerja" && language === "id" && ID_VERB_RECORDINGS.has(key);
  }

  function source(language, key) {
    if (!LOCALE[language] || typeof key !== "string") return null;
    const stem = key.trim().replace(/\s+/g, "-");
    if (!/^[a-z0-9-]+$/i.test(stem)) return null;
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
  function speak(language, text, platform, onUnavailable) {
    const locale = LOCALE[language];
    const host = platform || (typeof window !== "undefined" ? window : null);
    const synth = host && host.speechSynthesis;
    const Utterance = host && host.SpeechSynthesisUtterance;
    if (!locale || !String(text || "").trim() || !synth || typeof Utterance !== "function") return false;

    const voicesNow = () => {
      try { return typeof synth.getVoices === "function" ? synth.getVoices() : []; }
      catch (error) { return []; }
    };
    const say = voice => {
      try {
        const utterance = new Utterance(text);
        utterance.lang = locale;
        utterance.voice = voice;
        utterance.rate = 0.84;
        synth.cancel();
        synth.speak(utterance);
        return true;
      } catch (error) {
        return false;
      }
    };

    const voices = voicesNow();
    const voice = matchingVoice(voices, locale);
    if (voice) return say(voice);
    if (voices.length || typeof synth.addEventListener !== "function") return false;

    /* Sebagian browser baru mengisi daftar voice setelah voiceschanged. Tunggu
       sebentar, lalu gagal secara eksplisit daripada memilih voice default. */
    let selesai = false;
    let timer = null;
    const hapusListener = () => {
      if (typeof synth.removeEventListener === "function")
        synth.removeEventListener("voiceschanged", cobaLagi);
      if (timer !== null) {
        const clear = host && typeof host.clearTimeout === "function" ? host.clearTimeout.bind(host) : clearTimeout;
        clear(timer);
      }
    };
    const gagal = () => {
      if (selesai) return;
      selesai = true;
      hapusListener();
      if (typeof onUnavailable === "function") onUnavailable();
    };
    const cobaLagi = () => {
      if (selesai) return;
      const tersedia = matchingVoice(voicesNow(), locale);
      if (!tersedia) return;
      selesai = true;
      hapusListener();
      say(tersedia);
    };
    synth.addEventListener("voiceschanged", cobaLagi);
    const schedule = host && typeof host.setTimeout === "function" ? host.setTimeout.bind(host) : setTimeout;
    timer = schedule(gagal, 1200);
    return "pending";
  }

  return Object.freeze({
    languages: Object.freeze(Object.keys(LOCALE)),
    locale: language => LOCALE[language] || null,
    hasRecording,
    source,
    speak
  });
})();

if (typeof module !== "undefined" && module.exports) module.exports = HCKosakataAudio;
