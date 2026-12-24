'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
(async()=>{
const window={addEventListener(){}};let spoken=[],files=[],offline=[],automatic=true,voices=[{name:'ID basic',lang:'id-ID'},{name:'AR basic',lang:'ar-SA'},{name:'English',lang:'en-US'}];
const synth={getVoices:()=>voices,cancel(){},addEventListener(){},removeEventListener(){},speak(u){spoken.push(u);if(automatic)queueMicrotask(()=>u.onend?.());}};
class Utterance{constructor(text){this.text=text;}}
class Audio{constructor(file){files.push(file);}play(){queueMicrotask(()=>this.onended?.());return Promise.resolve();}pause(){}}
Object.assign(window,{speechSynthesis:synth,SpeechSynthesisUtterance:Utterance,Audio,HCOfflineSpeech:{stop(){},play(lang,text,fail,active,done){offline.push({lang,text});queueMicrotask(()=>{if(active())done();});return true;}}});
const c=vm.createContext({window,Math,Intl,Audio,SpeechSynthesisUtterance:Utterance,Store:{settings:()=>({voice:true,lang:'id'})},console,setTimeout,clearTimeout,setInterval,clearInterval});
for(const file of ['speech-text.js','learning-language.js','world-narration.js','curriculum.js','learning-speech.js','audio.js'])vm.runInContext(fs.readFileSync('app/js/'+file,'utf8'),c);
const prepare=window.HCSpeechText.prepare;
assert.equal(prepare('id','APEL. Ada 12 + 3 = 15.'),'apel. Ada dua belas ditambah tiga sama dengan lima belas.');
assert.equal(prepare('ar','٢١ + ٩ = ٣٠'),'واحد وعشرون زائد تسعة يساوي ثلاثون');
assert.equal(prepare('id','1.5 1,5 v1.2 02 A-Z'),'1.5 1,5 v1.2 02 A-Z');
assert.equal(prepare('en','APPLE 12 + 3'),'APPLE 12 + 3');
for(const lang of ['id','ar'])for(let n=0;n<=100;n++)assert.ok(!/[0-9]/.test(prepare(lang,String(n))));
let checked=0;
for(const lang of ['id','ar'])for(const island of window.Curriculum.islands)for(let level=0;level<6;level++)for(let i=0;i<50;i++){
const q=window.Curriculum.makeQuestion(island.id,level,lang);assert.ok(q.instruction[lang]);const actual=prepare(lang,q.speak[lang]);assert.ok(actual.trim());
if(lang==='ar')assert.ok(!/[A-Za-z]/.test(actual),'Latin leakage into Arabic speech: '+actual);
if(lang==='id')assert.ok(!/\b[A-Z]{2,}\b/.test(actual),'word sent as an acronym: '+actual);
checked++;
}
for(const lang of ['id','ar']){
assert.equal(await window.Audio3.speak('12',{language:lang}),true);assert.equal(spoken.at(-1).lang,lang==='id'?'id-ID':'ar-SA');
assert.equal(await window.HCLearningSpeech.speak(lang,'12'),true);assert.equal(spoken.at(-1).text,prepare(lang,'12'));
}
assert.equal(offline.length,0,'neither owner may use the old id/ar synthetic overlay');
window.HCNaturalNarration={source:(lang,text)=>lang==='id'&&text==='Ada berapa bebek?'?'audio/curated.mp3':null};
assert.equal(await window.Audio3.speak('Ada berapa bebek?',{language:'id'}),true);assert.equal(files.at(-1),'audio/curated.mp3');
assert.equal(await window.HCLearningSpeech.speak('ar','واحد',{file:'audio/kamus/ar/angka-n1.mp3'}),true);assert.equal(files.at(-1),'audio/kamus/ar/angka-n1.mp3','explicit existing recordings are retained');
assert.equal(await window.Audio3.speak('١',{language:'ar'}),true);assert.equal(files.at(-1),'audio/kamus/ar/angka-n1.mp3','existing Arabic number recording remains available');
automatic=false;let first=window.Audio3.speak('Suara dunia',{language:'id'});const second=window.HCLearningSpeech.speak('ar','صوت التعلم');assert.equal(await first,false,'learning narration must stop world playback');spoken.at(-1).onend();assert.equal(await second,true);
first=window.HCLearningSpeech.speak('id','Suara belajar');const third=window.Audio3.speak('صوت العالم',{language:'ar'});assert.equal(await first,false,'world narration must stop learning playback');spoken.at(-1).onend();assert.equal(await third,true);
voices=[{name:'English only',lang:'en-US'}];assert.equal(await window.Audio3.speak('صوت',{language:'ar'}),false);assert.equal(await window.HCLearningSpeech.speak('id','Suara'),false);assert.equal(offline.length,0,'missing native voices cannot re-enable the old overlay');
console.log('id-ar-speech-test: '+checked+' id/ar prompts, TTS number/word preparation, no Latin in Arabic guidance, both owners reject legacy synthesis, explicit/curated clips preserved, cross-owner cancellation and no wrong-language fallback PASS. Not human listening acceptance.');
})().catch(error=>{console.error(error);process.exitCode=1;});
