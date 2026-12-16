"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const pathSource = read("app/js/learning-path.js");
const languageSource = read("app/js/learning-language.js");
assert.match(pathSource, /saved = LP\.valid\(root\.localStorage\.getItem\(LP\.KEYS\.selected\)\)/,
  "the home page restores only its canonical language choice");
assert.doesNotMatch(pathSource, /URLSearchParams\([^)]*search[^)]*\).*lang|KEYS\.(?:vocabulary|letters)/s,
  "activity URLs and old module-specific preferences do not choose the home language");
assert.match(pathSource, /url\.searchParams\.delete\("lang"\)/,
  "the home page does not pass a competing language choice to activities");
assert.match(languageSource, /function current\(\) \{\s*return valid\(read\(KEYS\.selected\)\) \|\| "id";/,
  "all modules read the same canonical preference, independent of their URL");
assert.match(languageSource, /function isHomePage\(\)[\s\S]*?function set\(code\)[\s\S]*?if \(!lang \|\| !isHomePage\(\)\) return false;/,
  "the shared setter refuses language changes from activity pages");

const modules = [
  ["math", "app/js/matematika.js", "app/matematika.html", /let lang = LP\.current\(\)/,
    /id="math-language"/, /function selectLanguage\(code\)[\s\S]*?lang = code;/],
  ["literacy", "app/js/literasi.js", "app/literasi.html", /let lang = LP\.current\(\)/,
    /id="literacy-language"/, /function selectLanguage\(code\)[\s\S]*?lang = code;/],
  ["letters and sounds", "app/huruf.html", "app/huruf.html", /var bhs = LP \? LP\.current\(\) : "id"/,
    /id="pilihBhs"/, /function gantiBhs\(k\)[\s\S]*?bhs = k;/],
  ["learning center", "app/belajar.html", "app/belajar.html", /var bhs = LP \? LP\.current\(\) : "id"/,
    /id="bhs"/, /bhs = b\.dataset\.b;/],
  ["flashcards", "app/flashcard.html", "app/flashcard.html", /lang = LP \? LP\.current\(\) : "id"/,
    /id="langs"/, /function pilihBahasa\(code\)[\s\S]*?lang = code;/],
  ["vocabulary", "app/kosakata.html", "app/kosakata.html", /let bhs = LP \? LP\.current\(\) : "id"/,
    /id="bhs"/, /bhs = b\.dataset\.b;/]
];
for (const [name, scriptFile, htmlFile, readsGlobal, localPicker, localChange] of modules){
  const source = scriptFile === htmlFile ? read(scriptFile) : read(scriptFile) + "\n" + read(htmlFile);
  assert.match(source, readsGlobal, `${name} initializes from the homepage language`);
  assert.match(source, localPicker, `${name} retains its in-module language control`);
  assert.match(source, localChange, `${name} changes its own display language locally`);
  assert.doesNotMatch(source, /LP\.set\s*\(/, `${name} cannot save language preference from inside the activity`);
  assert.doesNotMatch(source, /localStorage\.setItem\([^)]*(?:hc-learning-language-v1|KEYS\.selected)/,
    `${name} cannot write the homepage language key directly`);
  assert.doesNotMatch(source, /(?:hc-kosakata-bhs-v1|hc-huruf-bahasa-v1)/,
    `${name} does not use stale module-specific language history`);
  assert.doesNotMatch(source, /searchParams\.get\(["']lang["']\)|new URLSearchParams\([^)]*\)\.get\(["']lang["']\)/,
    `${name} ignores activity URL language overrides`);
}

console.log("module-language-sync-test: module selectors remain local; only the home page changes the saved global language");
