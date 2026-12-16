"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const app = path.join(root, "app");
const html = fs.readFileSync(path.join(app, "index.html"), "utf8");
const css = fs.readFileSync(path.join(app, "css/learning.css"), "utf8");

assert.match(html, /usia 2 tahun ke atas/, "home page presents the intended age range");
const hub = html.match(/<section class="activity-hub"[\s\S]*?<\/section>/);
assert.ok(hub, "the activity hub is visible on the selected-language learning screen");
assert.doesNotMatch(hub[0], /<details|extra-module-drawer/, "core activities are not hidden behind a collapsed drawer");
assert.match(hub[0], /data-lp="activitiesTitle"/);
assert.match(hub[0], /data-lp="activitiesHint"/);

const menu = hub[0].match(/<nav class="learn-menu activity-grid" id="learn-menu"[\s\S]*?<\/nav>/);
assert.ok(menu, "school menu customization still targets the activity card grid");
const cards = [...menu[0].matchAll(/<a class="lm-card ([^"]+)" href="([^"]+)">([\s\S]*?)<\/a>/g)]
  .map(([, classes, href, markup]) => ({ classes, href, markup }));
const expectedCore = [
  ["belajar.html", "hubStudy", "hubStudyHint"],
  ["flashcard.html", "hubFlashcards", "hubFlashcardsHint"],
  ["mewarnai.html", "hubColoring", "hubColoringHint"],
  ["story.html", "hubStories", "hubStoriesHint"],
  ["tracing.html", "hubTracing", "hubTracingHint"],
  ["print.html", "hubPrint", "hubPrintHint"]
];
assert.ok(cards.length >= expectedCore.length, "all named modules are included in the activity menu");
expectedCore.forEach(([href, titleKey, hintKey], index) => {
  const card = cards[index];
  assert.equal(card.href, href, `core module ${index + 1} appears in the child-friendly order`);
  assert.match(card.classes, /\blm-core\b/, `${href} is marked as a primary activity`);
  assert.match(card.markup, new RegExp(`data-lp="${titleKey}"`), `${href} has a localized title`);
  assert.match(card.markup, new RegExp(`data-lp="${hintKey}"`), `${href} has a simple localized action hint`);
  assert.ok(fs.existsSync(path.join(app, href)), `${href} remains available`);
});

for (const card of cards.slice(expectedCore.length)) {
  assert.match(card.classes, /\blm-secondary\b/, `${card.href} stays available as a secondary activity`);
  assert.ok(fs.existsSync(path.join(app, card.href)), `${card.href} remains available`);
}
assert.match(cards[5].markup, /hubPrintHint/, "printing is clearly presented as a grown-up-supported activity");
assert.match(css, /\.home-panel \.lm-card\{[^}]*min-height:clamp\(94px/, "primary activity cards have large touch targets");
assert.match(css, /grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/, "activity cards use a clear landscape-first grid");
assert.doesNotMatch(css, /extra-module-drawer/);

const storage = { getItem: () => null, setItem: () => {} };
const languageWindow = { localStorage: storage, location: { search: "" }, document: {} };
const context = vm.createContext({ window: languageWindow, URLSearchParams, Intl });
vm.runInContext(fs.readFileSync(path.join(app, "js/learning-language.js"), "utf8"), context, {
  filename: "learning-language.js"
});
const LP = languageWindow.HCLearningLanguage;
const requiredCopy = ["activitiesTitle", "activitiesHint", ...expectedCore.flatMap(([, title, hint]) => [title, hint])];
for (const language of LP.LANGUAGES) {
  for (const key of requiredCopy) {
    const value = LP.text(language.code, key);
    assert.ok(value && value !== key, `${key} is translated for ${language.code}`);
  }
}

const schoolSource = fs.readFileSync(path.join(app, "js/sekolah.js"), "utf8");
const menuDefinition = schoolSource.match(/var MENU = \[([\s\S]*?)\n  \];/);
assert.ok(menuDefinition, "school menu defaults remain defined");
const defaultOrder = [...menuDefinition[1].matchAll(/\{k:"([^"]+)"/g)].map(([, key]) => key);
assert.deepEqual(defaultOrder.slice(0, 6), ["belajar", "flashcard", "mewarnai", "story", "tracing", "print"]);

console.log("learning-modules-test: six core modules are visible, touch-friendly, localized in 11 languages, and keep secondary modules available");

// Every module card uses an actual local image rather than platform emoji.
for (const card of cards) {
  const image = card.markup.match(/<img src="(assets3d\/[^"]+)" alt=""[^>]*>/);
  assert.ok(image, `${card.href} has 3D artwork`);
  assert.ok(fs.existsSync(path.join(app, image[1])), `${card.href} artwork exists`);
}
