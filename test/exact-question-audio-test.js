'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
(async()=>{
 let files=[],tts=0;class Audio{constructor(src){this.src=src;files.push(src);}play(){queueMicrotask(()=>this.onended?.());return Promise.resolve();}pause(){}}
 const window={Audio,addEventListener(){},speechSynthesis:{getVoices:()=>[],cancel(){},speak(){tts++;},addEventListener(){},removeEventListener(){}},SpeechSynthesisUtterance:class{}};
 const c=vm.createContext({window,Audio,Intl,console,setTimeout,clearTimeout,setInterval,clearInterval,Store:{settings:()=>({voice:true,lang:'ar'})}});
 for(const f of ['exact-question-audio','speech-text','learning-language','world-narration','curriculum','learning-speech','audio'])vm.runInContext(fs.readFileSync('app/js/'+f+'.js','utf8'),c);
 const manifest=require('../app/audio/questions-ar-v1/manifest.json');assert.equal(manifest.files.length,10);
 for(const row of manifest.files){
  const raw=fs.readFileSync('app/'+row.file);assert.equal(raw.length,row.bytes);assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),row.sha256);assert.ok(fs.readFileSync('app/sw.js','utf8').includes('"./'+row.file+'"'));
  assert.equal(window.HCExactQuestionAudio.source('ar',row.text),row.file);assert.equal(window.HCExactQuestionAudio.source('id',row.text),null);
  assert.equal(window.HCExactQuestionAudio.source('ar',row.text+' إضافي'),null,'no partial-text aliases');
  assert.equal(await window.Audio3.speak(row.text,{language:'ar'}),true);assert.equal(files.at(-1),row.file);assert.equal(window.Audio3.inspect().source,'exact-question');assert.equal(window.Audio3.inspect().spokenText,row.text);
  assert.equal(await window.HCLearningSpeech.speak('ar',row.text),true);assert.equal(files.at(-1),row.file);
 }
 for(const text of ['4 زائد 1. ما المجموع؟','أين شكل دائرة؟','المس العدد 7.'])assert.equal(window.HCExactQuestionAudio.source('ar',text),null,'dynamic questions are not silently replaced by generic prompts');
 let sampled=0;for(const island of ['compare','pattern','letters'])for(let level=0;level<6;level++)for(let i=0;i<40;i++){const q=window.Curriculum.makeQuestion(island,level,'ar');assert.ok(window.HCExactQuestionAudio.source('ar',q.speak.ar),island+'/'+level);sampled++;}
 assert.equal(tts,0);
 const {audit}=require('../scripts/audit-curriculum-narration'),coverage=audit(40);for(const island of ['compare','pattern','letters'])assert.equal(coverage.rows.find(r=>r.language==='ar'&&r.island===island).pendingWholeSentence.length,0);
 for(const island of ['add','sub','shape','story'])assert.ok(coverage.rows.find(r=>r.language==='ar'&&r.island===island).pendingWholeSentence.length>0,'uncompleted scope must remain visible');
 console.log('exact-question-audio-test: ten hashed/precache exact ar transcripts, both speech owners without OS voices, same-language/full-key isolation, '+sampled+' sampled comparison/pattern/letter questions, explicit dynamic gaps, zero TTS PASS. Not native pronunciation acceptance.');
})().catch(e=>{console.error(e);process.exitCode=1;});
