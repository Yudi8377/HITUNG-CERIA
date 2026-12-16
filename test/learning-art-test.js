const assert = require('node:assert/strict');
const fs = require('node:fs');
const math = fs.readFileSync('app/js/matematika.js','utf8');
assert.doesNotMatch(math,/countEmoji|emoji\.repeat/);
for (const image of ['apple','duck']) assert.ok(fs.existsSync(`app/assets3d/${image}-rgba.png`));
assert.match(math,/length:n/,'one counter image per object');
assert.match(math,/countArtwork\(question.a, "apple"\)/);
assert.match(math,/countArtwork\(question.b, "apple"\)/);
assert.match(math,/countArtwork\(group.value, "duck"\)/);
const literacy = fs.readFileSync('app/js/literasi.js','utf8');
assert.match(literacy,/renderArtwork\("object-emoji", entry\)/);
assert.match(literacy,/renderArtwork\("word-emoji", wordEntry\)/);
for (const name of ['apel','ikan','kucing','kelinci','bebek','kupu','gajah','singa','mobil','rumah','bunga','payung']) {
 const file=fs.readFileSync(`app/coloring/sketsa-${name}.png`);
 assert.equal(file.subarray(1,4).toString(),'PNG');
 assert.ok(file.length>500);
}


const vm = require('node:vm');
const context = vm.createContext({});
vm.runInContext(fs.readFileSync('app/js/learning-language.js', 'utf8'), context);
const art = context.HCLearningLanguage;
for (const [mode, group] of Object.entries(art.ARTWORK)) for (const [key, file] of Object.entries(group)) {
 assert.equal(art.artwork(key, mode), 'assets3d/' + file);
 assert.ok(fs.existsSync('app/assets3d/' + file), `${key}: mapped artwork exists`);
}
assert.equal(art.artwork('rumah sakit','benda'), 'assets3d/learn-hospital.png');
const css = fs.readFileSync('app/css/learning.css','utf8');
assert.match(css,/\.home-panel \.lm-card\{box-sizing:border-box;overflow:hidden\}/);
assert.match(css,/\.lm-ico>img\{[^}]*display:block[^}]*max-width:100%[^}]*object-fit:contain/s);

// Verb artwork is complete: future edits must not silently reintroduce emoji cards.
vm.runInContext(fs.readFileSync('app/js/kosakata-kerja-11.js','utf8'), context);
const verbs = vm.runInContext('HC_KERJA_11', context);
assert.equal(verbs.length, 47);
for (const entry of verbs) {
  const source = art.artwork(entry.k, 'kerja');
  assert.ok(source, `${entry.k}: every verb has dedicated 3D artwork`);
  assert.ok(fs.existsSync('app/' + source), `${entry.k}: verb illustration is bundled`);
}

// No vocabulary noun may silently fall back to a platform emoji again.
vm.runInContext(fs.readFileSync('app/js/kosakata-arab.js','utf8'), context);
for (const row of vm.runInContext('HC_KOSAKATA', context)) {
  assert.ok(Object.prototype.hasOwnProperty.call(art.ARTWORK.benda, row[0]), `${row[0]}: dedicated new illustration, no legacy fallback`);
  const source = art.artwork(row[0], 'benda', row[5]);
  assert.ok(source, `${row[0]}: noun has actual artwork`);
  assert.ok(fs.existsSync('app/' + source), `${row[0]}: noun artwork is bundled`);
}

assert.equal(Object.keys(art.ARTWORK.benda).length, 115);
assert.equal(Object.keys(art.ARTWORK.kerja).length, 47);
for (const group of Object.values(art.ARTWORK)) for (const file of Object.values(group)) {
 const bytes = fs.readFileSync('app/assets3d/' + file);
 assert.equal(bytes.subarray(1,4).toString(), 'PNG');
 assert.ok(bytes.readUInt32BE(16) <= 360 && bytes.readUInt32BE(20) <= 360, `${file}: bounded source dimensions`);
}
const trail = fs.readFileSync('app/js/learning-path.js','utf8');
assert.doesNotMatch(trail, /assets3d\/icon-(?:angka|tambah|kurang|banding|huruf)-rgba/);
console.log('learning-art-test: 115 newly illustrated nouns, 47 verbs, 12 coloring PNGs, bounded source sizes and updated trail icons pass');
