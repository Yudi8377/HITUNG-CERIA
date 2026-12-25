'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
(async()=>{
const gains=[],audios=[],settings={lang:'id',voice:true,music:true,sfx:true};
class Context{constructor(){this.currentTime=0;this.destination={};}createGain(){const gain={value:0,setTargetAtTime(v){this.value=v;}};gains.push(gain);return {gain,connect(){}};}}
class Audio{constructor(src){this.src=src;audios.push(this);}play(){return Promise.resolve();}pause(){}}
const w={AudioContext:Context,HCLearningLanguage:{language:()=>({locale:'id-ID'}),valid:()=>true},HCIndonesianQuestionAudio:{source:()=> 'audio/questions-id-v1/praise-good.mp3'}};
const sandbox=vm.createContext({window:w,Store:{settings:()=>settings},Audio,console,setTimeout,clearTimeout,setInterval:()=>1,clearInterval(){}});
vm.runInContext(fs.readFileSync('app/js/audio.js','utf8'),sandbox);
w.Audio=Audio;w.setTimeout=setTimeout;w.clearTimeout=clearTimeout;
vm.runInContext(fs.readFileSync('app/js/learning-speech.js','utf8'),sandbox);
const a=w.Audio3; a.init();a.startMusic();assert.equal(gains[1].value,.075);
const check=active=>{assert.equal(gains[1].value,active?.008:.075);assert.equal(gains[0].value,active?.08:.32);};
let p=a.speak('Bagus!');check(true);audios.at(-1).onended();assert.equal(await p,true);check(false);
p=a.speak('Bagus!');audios.at(-1).onerror();assert.equal(await p,false);check(false);
p=a.speak('Bagus!');a.stopSpeak();assert.equal(await p,false);check(false);
p=w.HCLearningSpeech.speak('id','Bagus!');check(true);audios.at(-1).onended();assert.equal(await p,true);check(false);
p=w.HCLearningSpeech.speak('id','Bagus!');w.HCLearningSpeech.stop();assert.equal(await p,false);check(false);
p=a.speak('Bagus!');const old=audios.at(-1).onended;let newer=w.HCLearningSpeech.speak('id','Bagus!');assert.equal(await p,false);old();check(true);audios.at(-1).onended();assert.equal(await newer,true);check(false);
p=a.speak('Bagus!');settings.music=false;a.stopMusic();audios.at(-1).onended();await p;assert.equal(gains[1].value,0,'completion cannot reenable disabled music');
settings.music=true;p=a.speak('Bagus!');a.startMusic();check(true);a.stopSpeak();await p;check(false);
console.log('narration-mix-test: both owners duck music/SFX; restore on end/error/cancel, handoff/stale callback safe, disabled music remains off, music started mid-speech remains ducked PASS.');
})().catch(e=>{console.error(e);process.exitCode=1;});
