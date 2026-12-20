const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const HCHurufAudio = require("../app/js/huruf-audio.js");
const HCKosakataAudio = require("../app/js/kosakata-audio.js");

const appRoot = path.resolve(__dirname, "../app");
const expectedLanguages = ["id","en","ar","zh","hi","es","fr","ja","ko","pt","ru"];
assert.deepEqual(HCHurufAudio.languages, expectedLanguages, "audio helper supports the 11 UI languages");
assert.equal(HCHurufAudio.huruf("id", 0), "audio/abc/huruf-00.mp3");
assert.equal(HCHurufAudio.huruf("en", 0), "audio/abc/en/huruf-00.mp3");
assert.equal(HCHurufAudio.huruf("ar", 25), "audio/abc/ar/huruf-25.mp3");
assert.equal(HCHurufAudio.kata("zh", 3), "audio/abc/zh/kata-03.mp3");
assert.equal(HCHurufAudio.huruf("xx", 0), null, "unknown language is rejected");
assert.equal(HCHurufAudio.huruf("en", 26), null, "letter index outside A-Z is rejected");
assert.equal(HCHurufAudio.kata("en", -1), null, "negative index is rejected");

for (const language of expectedLanguages){
  for (let i = 0; i < 26; i++){
    const letterAudio = HCHurufAudio.huruf(language, i);
    const wordAudio = HCHurufAudio.kata(language, i);
    assert.ok(letterAudio, `${language}: letter ${i} maps to an audio path`);
    assert.ok(wordAudio, `${language}: word ${i} maps to an audio path`);
    assert.ok(fs.existsSync(path.join(appRoot, letterAudio)), `${language}: missing ${letterAudio}`);
    assert.ok(fs.existsSync(path.join(appRoot, wordAudio)), `${language}: missing ${wordAudio}`);
  }
}

const dataContext = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(appRoot, "js/huruf-abc.js"), "utf8"), dataContext);
vm.runInContext(fs.readFileSync(path.join(appRoot, "js/huruf-bahasa.js"), "utf8"), dataContext);
const indonesianLetters = vm.runInContext("HC_ABJAD", dataContext);
const lettersByLanguage = vm.runInContext("HC_ABJAD_BHS", dataContext);

// Exact Indonesian one-token prompts used for the five replacement recordings.
const correctedIndonesianPronunciations = [
  { index:0, letter:"A", name:"a", spelling:"A", spoken:"A" },
  { index:7, letter:"H", name:"ha", spelling:"HA", spoken:"Ha" },
  { index:14, letter:"O", name:"o", spelling:"O", spoken:"O" },
  { index:10, letter:"K", name:"ka", spelling:"KA", spoken:"Ka" },
  { index:25, letter:"Z", name:"zet", spelling:"ZET", spoken:"Zet" }
];
for (const expected of correctedIndonesianPronunciations){
  const data = indonesianLetters[expected.index];
  assert.equal(data.besar, expected.letter, `Indonesian ${expected.letter}: correct letter index`);
  assert.equal(data.nama, expected.name, `Indonesian ${expected.letter}: correct spoken name`);
  assert.equal(data.eja, expected.spelling, `Indonesian ${expected.letter}: correct spelling label`);
  assert.equal(expected.spoken.toLowerCase(), expected.name, `Indonesian ${expected.letter}: synthesis prompt matches the alphabet name`);
  const clip = fs.readFileSync(path.join(appRoot, HCHurufAudio.huruf("id", expected.index)));
  assert.ok(clip.length > 1000, `Indonesian ${expected.letter}: replacement audio is not empty`);
  assert.equal(clip.subarray(0, 3).toString("ascii"), "ID3", `Indonesian ${expected.letter}: replacement has an MP3 ID3 header`);
  const id3Size = ((clip[6] & 0x7f) << 21) | ((clip[7] & 0x7f) << 14) |
    ((clip[8] & 0x7f) << 7) | (clip[9] & 0x7f);
  const firstFrame = 10 + id3Size;
  assert.ok(firstFrame + 1 < clip.length, `Indonesian ${expected.letter}: audio frame follows its ID3 tag`);
  assert.equal(clip[firstFrame], 0xff, `Indonesian ${expected.letter}: MP3 frame sync byte is valid`);
  assert.equal(clip[firstFrame + 1] & 0xe0, 0xe0, `Indonesian ${expected.letter}: MP3 frame sync bits are valid`);
}
const languageList = vm.runInContext("HC_BHS", dataContext);
const foreignScript = /[\u0600-\u06ff\u0900-\u097f\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/u;
const artiVoice = { name:"Indonesian voice", lang:"id-ID" };
const englishVoice = { name:"English voice", lang:"en-US" };
const meaningUtterances = [];
const meaningPlatform = {
  SpeechSynthesisUtterance: class {
    constructor(text) { this.text = text; this.lang = ""; this.voice = null; this.rate = 1; }
  },
  speechSynthesis: {
    getVoices: () => [englishVoice, artiVoice],
    cancel() {},
    speak(utterance) { meaningUtterances.push(utterance); }
  }
};
assert.equal(lettersByLanguage[2].kata.en, "cat", "English C example remains cat");
assert.equal(lettersByLanguage[2].arti.en, "kucing", "English C meaning is Indonesian kucing");
assert.equal(HCHurufAudio.kata("en", 2), "audio/abc/en/kata-02.mp3", "English cat keeps its English recording");
let artiChecked = 0;
for (const letter of lettersByLanguage){
  for (const language of expectedLanguages.filter(code => code !== "id")){
    const arti = letter.arti[language];
    assert.equal(typeof arti, "string", `${letter.besar}/${language}: Indonesian meaning exists`);
    assert.ok(arti.trim(), `${letter.besar}/${language}: Indonesian meaning is not empty`);
    assert.ok(!foreignScript.test(arti), `${letter.besar}/${language}: meaning is not accidentally stored in a foreign script`);
    assert.equal(HCKosakataAudio.speak("id", arti, meaningPlatform), true, `${letter.besar}/${language}: meaning can use Indonesian voice`);
    const spoken = meaningUtterances[meaningUtterances.length - 1];
    assert.equal(spoken.text, arti, `${letter.besar}/${language}: meaning text is spoken unchanged`);
    assert.equal(spoken.lang, "id-ID", `${letter.besar}/${language}: meaning is never sent to the selected foreign voice`);
    assert.equal(spoken.voice, artiVoice, `${letter.besar}/${language}: an Indonesian voice is explicitly selected`);
    artiChecked++;
  }
}
assert.equal(artiChecked, 260, "all 26 Indonesian meanings across 10 foreign-language views are checked");
const noIndonesianVoice = {
  SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
  speechSynthesis: { getVoices: () => [englishVoice], cancel() {}, speak() { assert.fail("must not pronounce Indonesian meaning with English voice"); } }
};
assert.equal(HCKosakataAudio.speak("id", "kucing", noIndonesianVoice), false, "missing id-ID voice never falls back to English for Indonesian meaning");
let speechIsCurrent = true;
let delayedVoicesChanged;
let pendingSpeechCount = 0;
const delayedVoicePlatform = {
  SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
  setTimeout(callback) { return 1; },
  clearTimeout() {},
  speechSynthesis: {
    getVoices: () => [],
    addEventListener(event, listener) { delayedVoicesChanged = listener; },
    removeEventListener() {},
    cancel() {},
    speak() { pendingSpeechCount++; }
  }
};
assert.equal(HCKosakataAudio.speak("id", "kucing", delayedVoicePlatform, null, () => speechIsCurrent), "pending", "voice-list loading can wait for the Indonesian voice");
speechIsCurrent = false;
delayedVoicesChanged();
assert.equal(pendingSpeechCount, 0, "a delayed Indonesian meaning is cancelled when the user changes playback");

for (const language of expectedLanguages.filter(code => code !== "id")){
  assert.ok(languageList.some(item => item.k === language), `${language}: available for homepage-selected lesson rendering`);
  assert.equal(lettersByLanguage.length, 26, `${language}: 26 letter pronunciations available`);
  for (const letter of lettersByLanguage){
    assert.equal(typeof letter.huruf[language], "string", `${language} ${letter.besar}: pronunciation exists`);
    assert.ok(letter.huruf[language].trim(), `${language} ${letter.besar}: pronunciation is non-empty`);
  }
}

const page = fs.readFileSync(path.join(appRoot, "huruf.html"), "utf8");
const game = fs.readFileSync(path.join(appRoot, "js/game.js"), "utf8");
const indexPage = fs.readFileSync(path.join(appRoot, "index.html"), "utf8");
assert.match(page, /<script src="js\/huruf-audio\.js"><\/script>/, "lesson loads language-aware audio helper");
assert.match(page, /<script src="js\/kosakata-audio\.js"><\/script>/, "lesson loads the explicit-locale speech helper");
assert.match(indexPage, /<script src="js\/huruf-audio\.js"><\/script>/, "main game loads language-aware audio helper");
assert.match(game, /HCHurufAudio\.huruf\(lang, info\.i\)/, "main-game letter sound follows Indonesian/English interface language");
assert.match(page, /HCHurufAudio\.huruf\(bahasa \|\| bhs, i\)/, "letter playback follows selected language");
assert.match(page, /HCHurufAudio\.kata\(bahasa \|\| bhs, i\)/, "word playback follows selected language");
assert.match(page, /var eja = namaHurufAktif\(i\)/, "displayed letter name follows selected language");
assert.match(page, /tulis\.setAttribute\("lang", bhs\)/, "example word declares its real language for assistive speech");
assert.match(page, /arti\.setAttribute\("lang", "id"\)/, "all meaning text declares Indonesian for assistive speech");
assert.match(page, /HCKosakataAudio\.speak\("id", arti, window, suaraTidakAda, masihAktif\)/, "meaning is spoken only with an Indonesian-locale voice and current playback token");
assert.match(page, /putarUrut\(\[sumberKata\(i, bahasa\)\]\);/, "word playback does not append an automatic second-language translator");
assert.match(page, /putarUrut\(\[sumberHuruf\(i, bahasa\), sumberKata\(i, bahasa\)\]\);/, "Dengar sequence speaks letter and selected-language word only");
assert.doesNotMatch(page, /audio\/abc\/(?:[a-z]{2}\/)?arti-/, "meaning never uses recordings stored under a foreign-language voice folder");
assert.match(page, /function bacaSoal\(h, jenis\)\{\s*if \(h\) putarUrut\(\[sumberHuruf\(h\.i\)\]\);/, "letter quiz uses selected-language audio");
assert.match(page, /putar\(sumberHuruf\(h\.i\)\)/, "correct quiz answer uses selected-language audio");

console.log("huruf-language-test: all 11 language maps, 572 example/letter audio assets, 260 Indonesian meanings, UI locale tags, and playback paths pass");
assert.match(page, /getElementById\("btnArti"\)\.addEventListener/, "Indonesian meaning is an explicit separate action");
