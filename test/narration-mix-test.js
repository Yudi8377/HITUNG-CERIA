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
const focused=()=>{assert.equal(gains[1].value,0,'story narration silences music');assert.equal(gains[0].value,0,'story narration silences effects');};
p=a.speak('Soal cerita',{focus:true});focused();assert.equal(audios.at(-1).volume,1);audios.at(-1).onended();assert.equal(await p,true);check(false);
p=a.speak('Soal cerita',{focus:true});focused();audios.at(-1).onerror();assert.equal(await p,false);check(false);
p=a.speak('Soal cerita',{focus:true});const staleStoryEnd=audios.at(-1).onended;a.stopSpeak();assert.equal(await p,false);check(false);
p=a.speak('Soal cerita',{focus:true});let replacement=a.speak('Bagus!');assert.equal(await p,false);staleStoryEnd();check(true);audios.at(-1).onended();await replacement;check(false);
p=a.speak('Soal cerita',{focus:true});replacement=w.HCLearningSpeech.speak('id','Bagus!');assert.equal(await p,false);check(true);audios.at(-1).onended();await replacement;check(false);
a.stopMusic();p=a.speak('Soal cerita',{focus:true});a.startMusic();focused();audios.at(-1).onended();await p;check(false);
p=a.speak('Soal cerita',{focus:true});settings.music=false;a.stopMusic();audios.at(-1).onended();await p;assert.equal(gains[1].value,0);assert.equal(gains[0].value,.32);settings.music=true;a.startMusic();
// A second owner cannot restore backing tracks underneath a focused story.
p=a.speak('Soal cerita',{focus:true});a.setNarrationActive('other',true);focused();a.setNarrationActive('other',false);focused();a.stopSpeak();await p;check(false);
// Init may happen after narration begins (mobile first gesture).
const lateGains=gains.length,lateWindow={AudioContext:Context};
const late=vm.createContext({window:lateWindow,Store:{settings:()=>settings},Audio,console,setTimeout,clearTimeout,setInterval:()=>1,clearInterval(){}});
vm.runInContext(fs.readFileSync('app/js/audio.js','utf8'),late);lateWindow.Audio3.setNarrationActive('world',true,true);lateWindow.Audio3.init();lateWindow.Audio3.startMusic();assert.equal(gains[lateGains].value,0);assert.equal(gains[lateGains+1].value,0);lateWindow.Audio3.setNarrationActive('world',false);assert.equal(gains[lateGains].value,.32);assert.equal(gains[lateGains+1].value,.075);
console.log('narration-mix-test: both owners duck music/SFX; restore on end/error/cancel, handoff/stale callback safe, disabled music remains off, music started mid-speech remains ducked; story focus silences both backing buses, full recorded volume, end/error/cancel/handoff/late-init restoration PASS.');
})().catch(e=>{console.error(e);process.exitCode=1;});
