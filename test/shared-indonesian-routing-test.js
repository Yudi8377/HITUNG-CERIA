'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),acorn=require('acorn');
(async()=>{
let files=[],spoken=[];
const window={HCLearningLanguage:{valid:l=>l==='id',language:()=>({locale:'id-ID'})},speechSynthesis:{getVoices:()=>[{lang:'id-ID',name:'Indonesia'}],cancel(){},speak:u=>{spoken.push(u);queueMicrotask(()=>u.onend());}},SpeechSynthesisUtterance:class{constructor(text){this.text=text;}},Audio:class{constructor(src){files.push(src);}play(){queueMicrotask(()=>this.onended());return Promise.resolve();}pause(){}}};
const c=vm.createContext({window,setTimeout,clearTimeout,console,lang:'id',lesson:'kurang',question:null,label:k=>k,numberWord:n=>String(n)});
for(const name of ['speech-text','indonesian-question-audio','natural-narration','learning-speech'])vm.runInContext(fs.readFileSync('app/js/'+name+'.js','utf8'),c);
c.Speech=window.HCLearningSpeech;
const source=fs.readFileSync('app/js/matematika.js','utf8');let fn;
function walk(node){if(!node||typeof node!=='object')return;if(node.type==='FunctionDeclaration'&&node.id?.name==='speakQuestion')fn=source.slice(node.start,node.end);for(const [key,value]of Object.entries(node))if(!['start','end'].includes(key)){if(Array.isArray(value))value.forEach(walk);else if(value&&typeof value==='object')walk(value);}}
walk(acorn.parse(source,{ecmaVersion:'latest'}));assert.ok(fn);
vm.runInContext(source.match(/  const operators=.*;/)[0]+'\n'+fn,c);
let count=0;
for(const lesson of ['tambah','kurang'])for(let a=1;a<=5;a++)for(let b=1;b<=5;b++){
 if(lesson==='tambah'?a+b>5:b>=a)continue;
 c.lesson=lesson;c.question={kind:'operation',a,b,answer:lesson==='tambah'?a+b:a-b};
 assert.equal(await c.speakQuestion(),true);
 const key=`${a} ${lesson==='tambah'?'ditambah':'dikurangi'} ${b} sama dengan berapa?`;
 assert.equal(files.at(-1),window.HCIndonesianQuestionAudio.source('id',key),'real math speech function must share world exact key');count++;
}
assert.equal(count,20);assert.equal(spoken.length,0,'twenty covered math questions cannot bypass recordings for device TTS');
c.lesson='tambah';c.question={kind:'operation',a:4,b:2,answer:6};assert.equal(await c.speakQuestion(),true);assert.equal(spoken.at(-1).lang,'id-ID');assert.equal(spoken.at(-1).text,'empat ditambah dua sama dengan berapa?','uncovered equation remains exact, never aliases a smaller question');
assert.equal(window.HCSpeechText.prepare('id','3 - 1 = 2'),'tiga dikurangi satu sama dengan dua');assert.equal(window.HCSpeechText.prepare('id','kata-kata A-B'),'kata-kata A-B','word hyphens are not minus signs');
assert.ok(!window.HCSpeechText.prepare('id','A12-34').includes('dikurangi'),'embedded code must not become a subtraction');
const vocabulary=require('../app/js/kosakata-audio');let voices=[{lang:'en-US'}],listeners=new Set(),callbacks=[],said=[],errors=0;
const host={SpeechSynthesisUtterance:class{constructor(text){this.text=text;}},setTimeout:()=>1,clearTimeout(){},speechSynthesis:{cancel(){},getVoices:()=>voices,speak:u=>said.push(u),addEventListener:(e,f)=>{listeners.add(f);callbacks.push(f);},removeEventListener:(e,f)=>listeners.delete(f)}};
assert.equal(vocabulary.speak('id','apel',host,()=>errors++),'pending','partial English list must wait for Indonesian');voices.push({lang:'id-ID'});callbacks.at(-1)();assert.equal(said.length,1);assert.equal(said[0].voice.lang,'id-ID');assert.equal(listeners.size,0);said[0].onend();
voices=[{lang:'en-US'}];assert.equal(vocabulary.speak('id','lama',host),'pending');const late=callbacks.at(-1);vocabulary.stop(host);assert.equal(listeners.size,0);voices.push({lang:'id-ID'});late();assert.equal(said.length,1);
assert.equal(vocabulary.speak('id','gagal',host,()=>errors++),true);const failure=said.at(-1).onerror;failure({error:'network'});failure({error:'network'});assert.equal(errors,1,'one unavailable signal per failed session');
console.log('shared-indonesian-routing-test: actual math speakQuestion shares all twenty covered add/sub keys with world recordings; uncovered equation uses matching id locale; ASCII numeric minus normalized without rewriting word hyphens; shared legacy fallback waits for late locale, cancels listeners and ignores stale/duplicate callbacks PASS.');
})().catch(e=>{console.error(e);process.exitCode=1;});
