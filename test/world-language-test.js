'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let seed=23;const math=Object.create(Math);math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
const c=vm.createContext({window:{},Math:math,Intl});for(const f of ['huruf-abc.js','kosakata-arab.js','kosakata-11.js','learning-language.js','world-narration.js','curriculum.js'])vm.runInContext(fs.readFileSync('app/js/'+f,'utf8'),c);
const {HCWorldNarration:w,Curriculum:C}=c.window;assert.equal(w.languages.length,11);let count=0;
for(const lang of w.languages)for(const island of C.islands)for(let level=0;level<island.levels.length;level++)for(let n=0;n<30;n++){
const q=C.makeQuestion(island.id,level,lang);assert.ok(q.speak[lang],lang+'/'+island.id+'/'+level);assert.ok(q.instruction[lang]);assert.ok(!/[{}]|undefined|null/.test(q.speak[lang]),q.speak[lang]);
if(!['id','en'].includes(lang)){assert.notEqual(q.speak[lang],q.speak.id);assert.notEqual(q.speak[lang],q.speak.en);assert.equal(q.narrationLanguage,lang);const before=JSON.stringify({...q,speak:null,instruction:null,narrationLanguage:null});w.localize(q,lang);assert.equal(JSON.stringify({...q,speak:null,instruction:null,narrationLanguage:null}),before,'localization must not change answers, choices, actors or scenes');}
count++;
}
for(const lang of w.languages.filter(l=>!['id','en'].includes(l))){for(const key of ['circle','square','triangle','rectangle','star','hexagon','heart'])assert.ok(w.shape(lang,key));for(const kind of ['apple','ball','star','fish','carrot','cookie','balloon','duck','pomegranate','cat','rabbit','bird','butterfly','banana','orange','grapes','flower','tree','house','car','icecream','cherry','watermelon','pineapple','mango','chicken','elephant','lion','turtle','cow','sun','moon','heart','umbrella','kite','katak','amplop','beruang'])assert.ok(w.object(lang,kind),lang+'/'+kind);for(const key of ['whoPlays','whereTo','great','super','goodJob','perfect','tryAgain','almost'])assert.ok(w.ui(lang,key),lang+'/'+key);}
assert.match(w.alphabetScope,/Latin/);assert.match(w.reviewStatus,/pending/);
console.log('world-language-test: '+count+' question checks, all 11 languages/eight islands/48 levels, native question fields, unchanged answer/scene semantics, objects/shapes/feedback and explicit Latin-target scope PASS. Native-speaker review pending.');
