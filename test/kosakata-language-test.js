const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const HCKosakataAudio = require("../app/js/kosakata-audio.js");

const root = path.resolve(__dirname, "..");
const appRoot = path.join(root, "app");
const languages = ["id", "en", "ar", "zh", "hi", "es", "fr", "ja", "ko", "pt", "ru"];
const originalVerbs = [
  "makan", "minum", "tidur", "duduk", "berdiri", "berjalan", "berlari",
  "membaca", "menulis", "bermain", "mendengar", "melihat"
];
const hasArabic = /[\u0600-\u06ff]/u;

async function main() {
execFileSync("python3", [path.join(root, "tools/kosakata-kerja-11.py"), "--check"], { stdio: "pipe" });

function loadData(context) {
  for (const file of [
    "js/kosakata-arab.js",
    "js/kosakata-11.js",
    "js/kosakata-kerja-11.js"
  ]) {
    vm.runInContext(fs.readFileSync(path.join(appRoot, file), "utf8"), context, { filename: file });
  }
  return {
    nouns: vm.runInContext("HC_KOSAKATA_11", context),
    nounRows: vm.runInContext("HC_KOSAKATA", context),
    verbs: vm.runInContext("HC_KERJA_11", context),
    verbRows: vm.runInContext("HC_KERJA", context),
    availableLanguages: Array.from(vm.runInContext("HC_KOSAKATA_BHS.map(x => x.k)", context))
  };
}

const dataContext = vm.createContext({});
const data = loadData(dataContext);
assert.deepEqual(data.availableLanguages, languages, "the vocabulary module retains data for all 11 homepage language choices");
assert.equal(data.nouns.length, 115, "all existing noun entries remain present");
assert.equal(data.verbs.length, 47, "the verb set reaches the minimum 47 entries");
assert.equal(new Set(data.verbs.map(item => item.k)).size, data.verbs.length, "verb keys are unique");
assert.deepEqual(Array.from(data.verbs).slice(0, 12).map(item => item.k), originalVerbs, "the original 12 verbs and their order are preserved");
assert.deepEqual(Array.from(data.verbRows, row => row[0]), Array.from(data.verbs, item => item.k), "legacy display rows cover every localized verb");

for (const item of data.verbs) {
  assert.equal(item.kata.id[0], item.k, `${item.k}: Indonesian label matches its key`);
  assert.deepEqual(Object.keys(item.kata).sort(), [...languages].sort(), `${item.k}: all 11 language fields exist`);
  for (const language of languages) {
    const [word, transliteration] = item.kata[language];
    assert.ok(word && word.trim(), `${item.k}/${language}: localized verb is not empty`);
    if (language !== "ar") assert.ok(!hasArabic.test(word), `${item.k}/${language}: Arabic text leaked into another language`);
    if (["ar", "zh", "hi", "ja", "ko", "ru"].includes(language)) {
      assert.ok(transliteration && transliteration.trim(), `${item.k}/${language}: pronunciation guide is missing`);
    }
  }
}

for (const key of originalVerbs) {
  const recording = path.join(appRoot, HCKosakataAudio.source("id", key));
  assert.ok(fs.existsSync(recording), `${key}: original Indonesian verb recording path exists`);
  assert.ok(fs.statSync(recording).size > 380, `${key}: original Indonesian verb recording is not empty`);
}

assert.equal(HCKosakataAudio.source("ar", "menyikat gigi", "kerja"), "audio/kosakata11/ar/kerja/menyikat-gigi.wav", "Arabic verb path normalizes multiword keys to bundled WAV");
for (const item of data.verbs) {
  const relative = HCKosakataAudio.source("ar", item.k, "kerja");
  const recording = path.join(appRoot, relative);
  assert.ok(HCKosakataAudio.hasRecording("ar", "kerja", item.k), `${item.k}: Arabic verb is marked as bundled audio`);
  assert.ok(fs.existsSync(recording), `${item.k}: Arabic verb recording exists`);
  assert.ok(fs.statSync(recording).size > 1000, `${item.k}: Arabic verb WAV is not empty`);
  const header = fs.readFileSync(recording);
  assert.equal(header.toString("ascii", 0, 4), "RIFF", `${item.k}: Arabic verb has RIFF header`);
  assert.equal(header.toString("ascii", 8, 12), "WAVE", `${item.k}: Arabic verb has WAV container header`);
}

for (const item of data.nouns) {
  assert.deepEqual(Object.keys(item.kata).sort(), [...languages].sort(), `${item.k}: all noun language fields exist`);
  for (const language of languages) {
    assert.ok(item.kata[language][0] && item.kata[language][0].trim(), `${item.k}/${language}: noun translation is not empty`);
  }
  const idAudio = path.join(appRoot, HCKosakataAudio.source("id", item.k));
  assert.ok(fs.existsSync(idAudio), `${item.k}: Indonesian recording path exists`);
  assert.ok(fs.statSync(idAudio).size > 380, `${item.k}: Indonesian recording is not empty`);
  for (const language of languages.filter(code => code !== "id")) {
    const localizedAudio = path.join(appRoot, HCKosakataAudio.source(language, item.k));
    assert.ok(fs.existsSync(localizedAudio), `${item.k}/${language}: language-specific recording path exists`);
    assert.ok(fs.statSync(localizedAudio).size > 380, `${item.k}/${language}: recording is not empty`);
  }
}

assert.deepEqual(HCKosakataAudio.languages, languages, "audio helper exposes the same 11 languages");
for (const language of languages) {
  const expectedPath = language === "id"
    ? "audio/kosakata11/menyikat-gigi.mp3"
    : `audio/kosakata11/${language}/menyikat-gigi.mp3`;
  assert.equal(HCKosakataAudio.source(language, "menyikat gigi"), expectedPath, `${language}: audio key is localized safely`);
  assert.equal(HCKosakataAudio.locale(language), {
    id: "id-ID", en: "en-US", ar: "ar-SA", zh: "zh-CN", hi: "hi-IN",
    es: "es-ES", fr: "fr-FR", ja: "ja-JP", ko: "ko-KR", pt: "pt-BR", ru: "ru-RU"
  }[language], `${language}: speech locale is explicit`);
  assert.equal(HCKosakataAudio.hasRecording(language, "benda", "apel"), true, `${language}: noun has a bundled recording`);
  assert.equal(HCKosakataAudio.hasRecording(language, "kerja", "makan"), language === "id" || language === "ar", `${language}: only actual bundled verb recordings are marked`);
  assert.equal(HCKosakataAudio.hasRecording(language, "kerja", "bangun"), language === "ar", `${language}: Arabic verbs use bundled clips while other new verbs use matched TTS`);

  const selectedVoice = { name: `voice-${language}`, lang: HCKosakataAudio.locale(language) };
  const spoken = [];
  const utterances = [];
  class MockUtterance {
    constructor(text) { this.text = text; this.lang = ""; this.voice = null; this.rate = 1; }
  }
  const platform = {
    SpeechSynthesisUtterance: MockUtterance,
    speechSynthesis: {
      getVoices: () => [{ name: "wrong-Arabic-voice", lang: "ar-EG" }, selectedVoice],
      cancel() {},
      speak(utterance) { spoken.push(utterance.text); utterances.push(utterance); }
    }
  };
  const selectedWord = data.verbs[0].kata[language][0];
  assert.equal(HCKosakataAudio.speak(language, selectedWord, platform), true, `${language}: matching voice can speak`);
  assert.equal(utterances[0].text, selectedWord, `${language}: fallback speaks the selected translation`);
  assert.equal(utterances[0].lang, HCKosakataAudio.locale(language), `${language}: fallback requests the right locale`);
  assert.equal(utterances[0].voice, selectedVoice, `${language}: fallback does not pick an Arabic/default voice`);
  assert.equal(spoken.length, 1);
}

const wrongLanguageOnly = {
  SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
  speechSynthesis: { getVoices: () => [{ lang: "ar-SA" }], cancel() {}, speak() { assert.fail("must not speak using a mismatched voice"); } }
};
assert.equal(HCKosakataAudio.speak("en", "eat", wrongLanguageOnly), false, "no matching voice means no mismatched pronunciation");
let voiceChanged;
let timeoutCallback;
let unavailableCount = 0;
const delayedSpeech = {
  SpeechSynthesisUtterance: class { constructor(text) { this.text = text; this.lang = ""; this.voice = null; } },
  setTimeout(callback) { timeoutCallback = callback; return 1; },
  clearTimeout() {},
  speechSynthesis: {
    voices: [],
    getVoices() { return this.voices; },
    addEventListener(_event, callback) { voiceChanged = callback; },
    removeEventListener() {},
    cancel() {},
    spoken: [],
    speak(utterance) { this.spoken.push(utterance); }
  }
};
assert.equal(HCKosakataAudio.speak("hi", "खाना", delayedSpeech, () => unavailableCount++), "pending", "empty voice lists get a short voiceschanged retry");
delayedSpeech.speechSynthesis.voices = [{ lang: "hi-IN" }];
voiceChanged();
assert.equal(delayedSpeech.speechSynthesis.spoken[0].lang, "hi-IN", "late Hindi voice is selected after voiceschanged");
assert.equal(unavailableCount, 0, "a late matching voice does not show an unavailable warning");
const unavailableSpeech = {
  ...delayedSpeech,
  speechSynthesis: {
    voices: [], getVoices() { return this.voices; }, addEventListener() {}, removeEventListener() {}, cancel() {}, speak() {}
  }
};
assert.equal(HCKosakataAudio.speak("ja", "食べる", unavailableSpeech, () => unavailableCount++), "pending");
timeoutCallback();
assert.equal(unavailableCount, 1, "voice loading timeout reports the unavailable language instead of speaking with a default voice");
assert.equal(HCKosakataAudio.source("xx", "makan"), null, "unknown language cannot construct an audio path");
assert.equal(HCKosakataAudio.source("id", "../makan"), null, "audio keys cannot escape the vocabulary directory");

function parseMainLabels(html) {
  return [...html.matchAll(/<div class="ar"[^>]*>(.*?)<\/div>/gs)].map(match => match[1]);
}

function makePage(language = "id", failAudio = true) {
  const elements = new Map();
  const players = [];
  const spoken = [];
  const voices = languages.map(code => ({ name: `device-${code}`, lang: HCKosakataAudio.locale(code) }));
  const platform = {
    SpeechSynthesisUtterance: class {
      constructor(text) { this.text = text; this.lang = ""; this.voice = null; this.rate = 1; }
    },
    speechSynthesis: {
      getVoices: () => voices,
      cancel() {},
      speak(utterance) { spoken.push(utterance); }
    }
  };
  function element(id) {
    if (!elements.has(id)) {
      const handlers = new Map();
      elements.set(id, {
        id,
        innerHTML: "",
        textContent: "",
        style: {},
        children: [],
        handlers,
        attributes: {},
        classList: { add() {}, remove() {}, toggle() {} },
        addEventListener(type, listener) { handlers.set(type, listener); },
        setAttribute(name, value) { this.attributes[name] = value; },
        onclick: null
      });
    }
    return elements.get(id);
  }
  class MissingOrFailedAudio {
    constructor(src) { this.src = src; this.currentTime = 0; this.played = false; players.push(this); }
    pause() {this.paused=true;}
    play() {
      this.played = true;
      return failAudio ? Promise.reject(new Error("simulate missing localized recording")) : Promise.resolve();
    }
  }
  const preferenceStorage = new Map([["hc-learning-language-v1", language]]);
  const localStorage = {
    getItem: key => preferenceStorage.has(key) ? preferenceStorage.get(key) : null,
    setItem: (key, value) => preferenceStorage.set(key, String(value))
  };
  const document = {
    getElementById: element,
    querySelectorAll: () => [],
    querySelector: () => null,
    documentElement: element("html"),
    body: element("body")
  };
  const location = { href: "https://example.test/kosakata.html?lang=ru", pathname: "/kosakata.html", search: "?lang=ru", hash: "", protocol: "https:" };
  platform.localStorage = localStorage;
  platform.location = location;
  platform.document = document;
  const context = vm.createContext({
    console,
    document,
    localStorage,
    location,
    navigator: {},
    setTimeout: () => 1,
    clearTimeout() {},
    Audio: MissingOrFailedAudio,
    window: platform
  });
  loadData(context);
  vm.runInContext(fs.readFileSync(path.join(appRoot, "js/learning-language.js"), "utf8"), context, { filename: "js/learning-language.js" });
  vm.runInContext(fs.readFileSync(path.join(appRoot, "js/kosakata-audio.js"), "utf8"), context, { filename: "js/kosakata-audio.js" });
  const page = fs.readFileSync(path.join(appRoot, "kosakata.html"), "utf8");
  const inlineScript = page.match(/<script>\s*([\s\S]*?)<\/script>/);
  assert.ok(inlineScript, "vocabulary page has an inline controller to exercise");
  vm.runInContext(inlineScript[1], context, { filename: "kosakata.html:inline" });
  return { context, elements, players, spoken };
}

for (const language of languages) {
  const page = makePage(language);
  const { context, elements } = page;
  const preloads = page.players.filter(player => player.preload === "auto");
  assert.equal(preloads.length, 6, `${language}: six initial clips are preloaded`);
  assert.deepEqual(preloads.map(player => player.src), Array.from(data.nounRows).slice(0, 6).map(row => HCKosakataAudio.source(language, row[0])), `${language}: preloads follow the selected language`);
  vm.runInContext(`bhs = ${JSON.stringify(language)}; mode = "benda"; gambar();`, context);
  assert.equal((elements.get("grid").innerHTML.match(/<img class="ikon"/g) || []).length, 115, `${language}: all nouns render images, not emoji`);
  const nounLabels = parseMainLabels(elements.get("grid").innerHTML);
  const nounsByKey = new Map(Array.from(data.nouns, item => [item.k, item]));
  assert.deepEqual(nounLabels, Array.from(data.nounRows, row => nounsByKey.get(row[0]).kata[language][0]), `${language}: every noun renders in the selected language`);
  assert.match(elements.get("grid").innerHTML, /data-kunci="rumah sakit"[\s\S]*?src="assets3d\/learn-hospital.png"/, `${language}: hospital uses the dedicated 3D illustration`);
  const artworkOverrides = vm.runInContext("window.HCLearningLanguage.ARTWORK.benda", context);
  for (const [key, file] of Object.entries(artworkOverrides)) {
    const cards = [...elements.get("grid").innerHTML.matchAll(/<div class="kartu" data-kunci="([^"]+)"[\s\S]*?<div class="ar"/g)];
    const card = cards.find(match => match[1] === key);
    assert.ok(card, `${language}: ${key} card is present`);
    assert.ok(card[0].includes(`src="assets3d/${file}"`), `${language}: ${key} uses its own 3D artwork`);
  }
  assert.equal(nounLabels.length, 115, `${language}: no noun card was dropped`);

  vm.runInContext(`mode = "kerja"; gambar();`, context);
  for (const file of Object.values(vm.runInContext("window.HCLearningLanguage.ARTWORK.kerja", context)))
    assert.ok(elements.get("grid").innerHTML.includes(`src="assets3d/${file}"`), `${language}: action artwork ${file} is displayed`);
  assert.equal((elements.get("grid").innerHTML.match(/<img class="ikon"/g) || []).length, 47, `${language}: all verbs render images, not emoji`);
  const verbLabels = parseMainLabels(elements.get("grid").innerHTML);
  assert.deepEqual(verbLabels, Array.from(data.verbs, item => item.kata[language][0]), `${language}: every verb renders in the selected language`);
  assert.equal(verbLabels.length, 47, `${language}: all 47 verb cards render`);
  assert.match(elements.get("info").textContent, /47 kata kerja/, `${language}: displayed verb count is accurate`);

  const card = { dataset: { kunci: "makan" }, classList: { add() {} } };
  elements.get("grid").handlers.get("click")({ target: { closest: () => card } });
  await new Promise(resolve => setImmediate(resolve));
  const played = page.players.filter(player => player.played);
  const hasBundledVerb = HCKosakataAudio.hasRecording(language, "kerja", "makan");
  assert.equal(played.length, hasBundledVerb ? 1 : 0, `${language}: playback uses only recordings known to exist`);
  if (hasBundledVerb) assert.equal(played[0].src, HCKosakataAudio.source(language, "makan", "kerja"), `${language}: bundled verb uses its language-specific recording`);
  assert.equal(page.spoken.length, 1, `${language}: missing recording falls back to device speech`);
  assert.equal(page.spoken[0].text, data.verbs[0].kata[language][0], `${language}: fallback speaks the localized verb, not Arabic for every choice`);
  assert.equal(page.spoken[0].lang, HCKosakataAudio.locale(language), `${language}: fallback pronunciation locale follows the selector`);
  if (language !== "ar") assert.ok(!hasArabic.test(page.spoken[0].text), `${language}: Arabic did not leak into fallback speech`);
}

// A media failure or late OS voice must never read an old card in a new locale.
const stalePage=makePage("id",false);
vm.runInContext('putar("apel","apel","apel")',stalePage.context);
const stalePlayer=stalePage.players.find(p=>p.played),staleError=stalePlayer.onerror;
vm.runInContext('bhs="en"; gambar();',stalePage.context);
assert.equal(stalePlayer.paused,true,'language/render change stops the previous recording');
assert.equal(stalePlayer.onerror,null);staleError();
assert.equal(stalePage.spoken.length,0,'late old-card error cannot speak Indonesian text with new English locale');
const pendingPage=makePage("id",false);
vm.runInContext('window.__late=[]; window.speechSynthesis.getVoices=()=>[{lang:"en-US"}]; window.speechSynthesis.addEventListener=(e,f)=>window.__late.push(f); window.speechSynthesis.removeEventListener=()=>{}; bhs="id";mode="kerja"; putar("bangun","bangun","bangun");',pendingPage.context);
assert.equal(vm.runInContext('window.__late.length',pendingPage.context),1,'partial English voice list must wait for Indonesian');
vm.runInContext('bhs="en";gambar();window.speechSynthesis.getVoices=()=>[{lang:"id-ID"}];window.__late[0]();',pendingPage.context);
assert.equal(pendingPage.spoken.length,0,'late Indonesian voice cannot resurrect canceled card');

const arVerbPage = makePage("ar", false);
vm.runInContext('bhs = "ar"; mode = "kerja"; gambar();', arVerbPage.context);
const arMakanCard = { dataset: { kunci: "makan" }, classList: { add() {} } };
arVerbPage.elements.get("grid").handlers.get("click")({ target: { closest: () => arMakanCard } });
await new Promise(resolve => setImmediate(resolve));
assert.equal(arVerbPage.players.find(player => player.played).src, "audio/kosakata11/ar/kerja/makan.wav", "Arabic verb playback uses its packaged WAV, not device-dependent TTS");
assert.equal(arVerbPage.spoken.length, 0, "successful Arabic verb recording does not also trigger TTS");
const arMultiwordCard = { dataset: { kunci: "menyikat gigi" }, classList: { add() {} } };
arVerbPage.elements.get("grid").handlers.get("click")({ target: { closest: () => arMultiwordCard } });
await new Promise(resolve => setImmediate(resolve));
assert.equal(arVerbPage.players.filter(player => player.played).at(-1).src, "audio/kosakata11/ar/kerja/menyikat-gigi.wav", "Arabic multiword verb resolves to its normalized WAV path");

const idPage = makePage("id");
vm.runInContext('bhs = "id"; mode = "benda"; gambar();', idPage.context);
const idGrid = idPage.elements.get("grid").innerHTML;
assert.equal(parseMainLabels(idGrid)[0], data.nouns[0].kata.id[0], "Indonesian noun card shows the Indonesian label");
assert.ok(!hasArabic.test(idGrid), "Indonesian Benda cards contain no Arabic script");
assert.ok(!/بيت/.test(fs.readFileSync(path.join(appRoot, "kosakata.html"), "utf8")), "Indonesian search hint contains no Arabic word");
const apelCard = { dataset: { kunci: "apel" }, classList: { add() {} } };
idPage.elements.get("grid").handlers.get("click")({ target: { closest: () => apelCard } });
await new Promise(resolve => setImmediate(resolve));
assert.equal(idPage.players.find(player => player.played).src, "audio/kosakata11/apel.mp3", "Indonesian noun uses its Indonesian-only recording path, never the legacy Arabic recording");
assert.equal(idPage.spoken[0].text, "apel", "the legacy-file error fallback also speaks Indonesian only");
assert.equal(idPage.spoken[0].lang, "id-ID");

const idNewVerbPage = makePage("id");
vm.runInContext('bhs = "id"; mode = "kerja"; gambar();', idNewVerbPage.context);
const bangunCard = { dataset: { kunci: "bangun" }, classList: { add() {} } };
idNewVerbPage.elements.get("grid").handlers.get("click")({ target: { closest: () => bangunCard } });
assert.equal(idNewVerbPage.players.some(player => player.played), false, "new Indonesian verbs do not request a nonexistent MP3");
assert.equal(idNewVerbPage.spoken[0].text, "bangun", "new Indonesian verbs use the Indonesian word for TTS");
assert.equal(idNewVerbPage.spoken[0].lang, "id-ID");

const pageSource = fs.readFileSync(path.join(appRoot, "kosakata.html"), "utf8");
assert.match(pageSource, /js\/kosakata-kerja-11\.js/, "page loads the generated multilingual verb table");
assert.match(pageSource, /js\/kosakata-audio\.js/, "page loads language-aware audio handling");
assert.doesNotMatch(pageSource, /audio\/kosakata\/\$\{kunci\}/, "the old Arabic audio is not used as a fallback");
const worker = fs.readFileSync(path.join(appRoot, "sw.js"), "utf8");
assert.match(worker, /const VERSI = "v130-story-narration-focus"/, "service worker cache is invalidated for local-only activity language choices");
assert.match(worker, /\.\/js\/kosakata-kerja-11\.js/);
assert.match(worker, /\.\/js\/kosakata-audio\.js/);

console.log("kosakata-language-test: 115 nouns and 47 verbs render in all 11 languages; Arabic verb WAV routing and locale-matched fallback pass");
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
