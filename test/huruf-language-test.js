const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const HCHurufAudio = require("../app/js/huruf-audio.js");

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
vm.runInContext(fs.readFileSync(path.join(appRoot, "js/huruf-bahasa.js"), "utf8"), dataContext);
const lettersByLanguage = vm.runInContext("HC_ABJAD_BHS", dataContext);
const languageList = vm.runInContext("HC_BHS", dataContext);
for (const language of expectedLanguages.filter(code => code !== "id")){
  assert.ok(languageList.some(item => item.k === language), `${language}: visible in selector`);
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
assert.match(indexPage, /<script src="js\/huruf-audio\.js"><\/script>/, "main game loads language-aware audio helper");
assert.match(game, /HCHurufAudio\.huruf\(lang, info\.i\)/, "main-game letter sound follows Indonesian/English interface language");
assert.match(page, /HCHurufAudio\.huruf\(bahasa \|\| bhs, i\)/, "letter playback follows selected language");
assert.match(page, /HCHurufAudio\.kata\(bahasa \|\| bhs, i\)/, "word playback follows selected language");
assert.match(page, /var eja = namaHurufAktif\(i\)/, "displayed letter name follows selected language");
assert.match(page, /putarUrut\(\[sumberHuruf\(idx\), sumberKata\(idx\)\]\)/, "Dengar button plays the selected letter then word in sequence");
assert.match(page, /function bacaSoal\(h, jenis\)\{\s*if \(h\) putarUrut\(\[sumberHuruf\(h\.i\)\]\);/, "letter quiz uses selected-language audio");
assert.match(page, /putar\(sumberHuruf\(h\.i\)\)/, "correct quiz answer uses selected-language audio");

console.log("huruf-language-test: all 11 language maps, 572 audio assets, UI labels, and playback paths pass");
