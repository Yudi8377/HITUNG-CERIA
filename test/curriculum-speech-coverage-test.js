'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
execFileSync(process.execPath,['scripts/collect-offline-speech.js'],{stdio:'pipe'});
const rows=JSON.parse(fs.readFileSync('.cache/offline-speech/corpus.json','utf8'));
const manifest=Object.fromEntries(rows.map(r=>[r.key,r.file]));
let seed=987654321;const math=Object.create(Math);math.random=()=>((seed=(seed*16807)%2147483647)-1)/2147483646;
const context=vm.createContext({window:{HCOfflineAudioManifest:manifest},Math:math,Intl});
for(const file of ['huruf-abc.js','curriculum.js','offline-speech.js'])vm.runInContext(fs.readFileSync('app/js/'+file,'utf8'),context);
const {Curriculum,HCOfflineSpeech}=context.window;
let count=0;
for(const lang of ['id','en'])for(const island of Curriculum.islands)for(let level=0;level<island.levels.length;level++)for(let n=0;n<1000;n++){
 const q=Curriculum.makeQuestion(island.id,level,lang);
 for(const value of [q.speak,q.instruction]){
  const text=typeof value==='string'?value:value?.[lang];if(!text)continue;
  assert.ok(HCOfflineSpeech.sequenceSources(lang,text),lang+' '+island.id+' '+level+': '+text);count++;
 }
}
console.log('curriculum-speech-coverage-test: '+count+' independently seeded prompt checks resolve exact recordings or complete word/number sequences. Randomized regression, not a formal exhaustive proof or pronunciation review.');
