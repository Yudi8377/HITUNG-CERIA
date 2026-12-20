'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const c=vm.createContext({window:{},Math,Intl});
for(const file of ['learning-language.js','world-narration.js','world-locales.js','curriculum.js'])vm.runInContext(fs.readFileSync('app/js/'+file,'utf8'),c);
const {Curriculum:C,HCWorldLocales:W,HCWorldNarration:N}=c.window;
for(const row of Object.values(W.rows))assert.equal(row.length,43);
for(const lang of N.languages){
 for(const island of C.islands){
 assert.ok(island.title[lang]);assert.ok(island.sub[lang]);
 for(let i=0;i<island.levels.length;i++){
 assert.ok(island.levels[i].title[lang],lang+'/'+island.id+'/'+i);
 if(!['id','en'].includes(lang))assert.notEqual(island.levels[i].title[lang],island.levels[i].title.id);
 for(let n=0;n<3;n++){const q=C.makeQuestion(island.id,i,lang);assert.ok(q.instruction[lang]);assert.ok(q.speak[lang]);assert.ok(!/undefined|\{\w+\}/.test(q.speak[lang]));}
 }
 }
 if(!['id','en'].includes(lang))for(const key of ['lvl','backToMap','repeat','settings','tapOnScreen','dragHint','tapGroups','tapLetters','checkAnswer','reset'])assert.ok(W.ui(lang,key),lang+'/'+key);
}
// Whole-utterance mode must not stitch separate word recordings together.
const w={HCOfflineAudioManifest:{'id\u0000ada':'audio/ada.mp3','id\u0000bebek':'audio/bebek.mp3'},addEventListener(){}};
vm.runInNewContext(fs.readFileSync('app/js/offline-speech.js','utf8'),{window:w});
assert.equal(w.HCOfflineSpeech.sequenceSources('id','ada bebek').length,2);
assert.equal(w.HCOfflineSpeech.play('id','ada bebek',null,null,null,{wholeOnly:true}),false);
console.log('world-locales-test: 11 languages x 48 level labels, 1584 sampled guidance prompts, localized play controls, no whole-only word stitching PASS. Native review still required.');
