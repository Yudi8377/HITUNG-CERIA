"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const storage = new Map();
const fakeWindow = {
  localStorage: {
    getItem: key => storage.has(key) ? storage.get(key) : null,
    setItem: (key, value) => storage.set(key, String(value))
  },
  location: { pathname: "/huruf.html", search: "?lang=ru" },
  document: null
};
const context = vm.createContext({ window: fakeWindow, URLSearchParams, Intl });
vm.runInContext(fs.readFileSync("app/js/learning-language.js", "utf8"), context, { filename: "learning-language.js" });
const LP = fakeWindow.HCLearningLanguage;

assert.deepEqual(Array.from(LP.LANGUAGES, item => item.code), ["id", "en", "ar", "zh", "hi", "es", "fr", "ja", "ko", "pt", "ru"]);
assert.equal(LP.current(), "id", "an activity URL cannot choose the global language");
assert.equal(LP.text("ja", "stageAdd"), "たし算");
assert.equal(LP.STEPS.ar.math.length, 4);
assert.equal(LP.STEPS.hi.words.length, 6);
assert.equal(LP.valid("xx"), null);
for (const { code } of LP.LANGUAGES){
  for (const key of ["modeLearn", "modeQuiz", "upperLetter", "lowerLetter", "letterSound", "wordSound", "pronunciation"]){
    assert.ok(LP.COPY[code][key], `${code}: letter-learning control copy includes ${key}`);
  }
}
assert.equal(LP.set("ja"), false, "activity pages cannot write the global language");
assert.equal(storage.size, 0, "a blocked activity-page write leaves all preferences untouched");
assert.equal(LP.number(5, "ar"), "٥");
assert.deepEqual(Array.from(LP.graphemes("猫が", "ja")), ["猫", "が"]);
assert.deepEqual(Array.from(LP.graphemes("शब्द", "hi")), ["श", "ब्द"]);

fakeWindow.location.pathname = "/app/";
fakeWindow.document = {
  documentElement: {},
  getElementById: id => id === "scr-profiles" ? {} : null
};
assert.equal(LP.set("ja"), true, "the actual home page can save the selected language even when served from a directory URL");
assert.equal(storage.get(LP.KEYS.selected), "ja");
assert.equal(storage.has("hc-kosakata-bhs-v1"), false, "module-specific legacy preferences are no longer synchronized");
assert.equal(storage.has("hc-huruf-bahasa-v1"), false, "module-specific legacy preferences are no longer synchronized");
fakeWindow.location.pathname = "/flashcard.html";
fakeWindow.location.search = "?lang=ar";
storage.set("hc-kosakata-bhs-v1", "ar");
storage.set("hc-huruf-bahasa-v1", "zh");
assert.equal(LP.current(), "ja", "the homepage preference wins over query strings and stale module preferences");
assert.equal(LP.set("en"), false, "opening another activity cannot overwrite the homepage preference");
assert.equal(LP.current(), "ja");
fakeWindow.location.search = "?lang=ru";
assert.equal(LP.current(), "ja", "switching activity URLs never changes the chosen language");

storage.delete(LP.KEYS.selected);
assert.equal(LP.current(), "id", "stale module history cannot choose a language when the home preference is absent");

console.log("OK learning-language: 11 languages, homepage-only preference, ignored activity URLs and stale module preferences, localized copy and grapheme splitting");
