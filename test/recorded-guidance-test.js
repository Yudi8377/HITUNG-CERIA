'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
(async()=>{
let made=[],spoken=[],voices=[],held=false,failTTS=false;class Audio{constructor(src){this.src=src;made.push(this);}play(){if(!held)queueMicrotask(()=>this.onended?.());return Promise.resolve();}pause(){this.paused=true;}}
const window={Audio,addEventListener(){},speechSynthesis:{getVoices:()=>voices,cancel(){},addEventListener(){},removeEventListener(){},speak(u){spoken.push(u);queueMicrotask(()=>failTTS?u.onerror?.():u.onend?.());}},SpeechSynthesisUtterance:class{constructor(text){this.text=text;}}};
const c=vm.createContext({window,Audio,SpeechSynthesisUtterance:window.SpeechSynthesisUtterance,Intl,console,setTimeout,clearTimeout,setInterval,clearInterval,Store:{settings:()=>({voice:true,lang:'id'})}});
for(const f of ['speech-text','recorded-guidance','learning-language','world-narration','curriculum','natural-narration','learning-speech','audio'])vm.runInContext(fs.readFileSync('app/js/'+f+'.js','utf8'),c);
const manifest=require('../app/audio/guidance-id-ar-v1/manifest.json');
for(const row of manifest.files){const raw=fs.readFileSync('app/'+row.file);assert.equal(raw.length,row.bytes);assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),row.sha256);assert.ok(fs.readFileSync('app/sw.js','utf8').includes('"./'+row.file+'"'));assert.equal(window.HCRecordedGuidance.files.find(f=>f.file===row.file).text,row.text);assert.equal(window.HCRecordedGuidance.files.find(f=>f.file===row.file).sha256,row.sha256);}
assert.equal(await window.HCLearningSpeech.speak('ar',window.HCRecordedGuidance.welcome.text),true);assert.equal(made.at(-1).src,'audio/guidance-id-ar-v1/ar-welcome.mp3');
assert.equal(await window.HCLearningSpeech.speak('id','Mau belajar apa hari ini?'),true);assert.equal(made.at(-1).src,'audio/narration-id-v1/where-to.mp3','preserve existing Indonesian greeting');
let checked=0;
for(const lang of ['id','ar'])for(const island of window.Curriculum.islands)for(let level=0;level<6;level++)for(let i=0;i<12;i++){
 const q=window.Curriculum.makeQuestion(island.id,level,lang),g=window.HCRecordedGuidance.pick(q,lang);
 assert.equal(await window.Audio3.speak(q.speak[lang],{language:lang,guidance:g}),true,lang+'/'+island.id+'/'+level);assert.equal(spoken.length,0,'no installed voice must be needed');checked++;
}
const q=window.Curriculum.makeQuestion('add',0,'ar'),g=window.HCRecordedGuidance.pick(q,'ar');
voices=[{name:'Arabic',lang:'ar-SA'}];let before=made.length;assert.equal(await window.Audio3.speak(q.speak.ar,{language:'ar',guidance:g}),true);assert.equal(made.length,before,'working native TTS keeps exact full question');
failTTS=true;assert.equal(await window.Audio3.speak(q.speak.ar,{language:'ar',guidance:g}),true);assert.equal(made.at(-1).src,g.file,'failed OS voice uses recorded guidance');
voices=[];held=true;const first=window.Audio3.speak(q.speak.ar,{language:'ar',guidance:g});const audio=made.at(-1);window.Audio3.stopSpeak();assert.equal(await first,false);assert.equal(audio.paused,true);
assert.equal(await window.Audio3.speak(q.speak.ar,{language:'ar',deviceOnly:true,guidance:g}),false,'device comparison cannot silently play recording');
console.log('recorded-guidance-test: '+checked+' id/ar world prompts work without installed voices using existing exact clips or explicitly scoped guidance; Arabic home, asset hashes/precache, working TTS priority, OS errors, cancellation and device-only isolation PASS. Not full-question or pronunciation acceptance.');
})().catch(e=>{console.error(e);process.exitCode=1;});
