'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
(async()=>{
let voices=[],utterances=[],timers=[],listeners=new Set(),instances=[],settings={voice:true,lang:'id',music:true};
const synth={getVoices:()=>voices,cancel(){},speak:u=>utterances.push(u),addEventListener:(name,f)=>listeners.add(f),removeEventListener:(name,f)=>listeners.delete(f)};
class Audio{constructor(src){this.src=src;instances.push(this);}play(){return Promise.resolve();}pause(){this.paused=true;}}
const w={speechSynthesis:synth};const c=vm.createContext({window:w,Audio,SpeechSynthesisUtterance:class{constructor(text){this.text=text;}},Store:{settings:()=>settings},console,setTimeout:(fn,delay)=>{const t={fn,delay};timers.push(t);return t;},clearTimeout:t=>{if(t)t.cancelled=true;}});
vm.runInContext(fs.readFileSync('app/js/audio.js','utf8'),c);const a=w.Audio3,flush=()=>new Promise(r=>setImmediate(r));
let p=a.speak('Pertanyaan dinamis',{language:'id'});await flush();assert.equal(listeners.size,1);voices=[{lang:'en-US',name:'English'}];for(const f of [...listeners])f();await flush();assert.equal(utterances.length,0,'never use wrong-language default');voices.push({lang:'id-ID',name:'Indonesia'});for(const f of [...listeners])f();await flush();assert.equal(utterances.length,1);assert.equal(utterances[0].voice.lang,'id-ID');assert.equal(listeners.size,0);utterances[0].onend();assert.equal(await p,true);
voices=[];p=a.speak('Menunggu',{language:'ar'});await flush();const late=[...listeners];a.stopSpeak();assert.equal(await p,false);assert.equal(listeners.size,0);voices=[{lang:'ar-SA',name:'Arabic'}];late.forEach(f=>f());await flush();assert.equal(utterances.length,1,'late OS voices cannot restart canceled narration');
p=a.speak('Macet',{file:'audio/questions-id-v1/praise-good.mp3'});const clip=instances.at(-1),oldEnd=clip.onended;timers.filter(t=>!t.cancelled&&t.delay===30000).at(-1).fn();assert.equal(await p,false);assert.equal(clip.paused,true);assert.equal(a.inspect().status,'unavailable');oldEnd();assert.equal(a.inspect().status,'unavailable');
voices=[{lang:'id-ID',name:'Indonesia'}];p=a.speak('Mesin macet');await flush();timers.filter(t=>!t.cancelled&&t.delay===30000).at(-1).fn();assert.equal(await p,false);assert.equal(a.inspect().status,'unavailable');
voices=[];p=a.speak('Tidak ada',{language:'ko'});await flush();timers.filter(t=>!t.cancelled&&t.delay===1200).at(-1).fn();assert.equal(await p,false);const n=timers.filter(t=>t.delay===1200).length;p=a.speak('Tidak ada lagi',{language:'ko'});assert.equal(await p,false);assert.equal(timers.filter(t=>t.delay===1200).length,n,'do not impose repeated OS voice waits after a known absence');
console.log('narration-lifecycle-test: delayed locale voices, no wrong-language fallback, cancellation/listener cleanup, late-event isolation, hung MP3/TTS timeout and bounded repeat waits PASS.');
})().catch(e=>{console.error(e);process.exitCode=1;});
