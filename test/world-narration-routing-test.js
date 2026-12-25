'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
(async()=>{
  let seed=9;const math=Object.create(Math);math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  let offline=0,spoken=[],files=[],naturalAvailable=true,failTTS=false,noVoices=false;
  const settings={voice:true,lang:'id'};
  const window={addEventListener(){},speechSynthesis:{getVoices:()=>noVoices?[]:naturalAvailable?[{name:'Google Bahasa Indonesia',lang:'id-ID'}]:[{name:'Basic',lang:'id-ID'}],cancel(){},speak(u){spoken.push(u);queueMicrotask(()=>failTTS?u.onerror():u.onend());}},HCOfflineSpeech:{stop(){},play(lang,text,fail,active,done,options){assert.equal(options.wholeOnly,true);offline++;queueMicrotask(()=>{if(active())done();});return true;}}};
  class Audio{constructor(src){this.src=src;files.push(src);}play(){queueMicrotask(()=>this.onended?.());return Promise.resolve();}pause(){}}
  const c=vm.createContext({window,Math:math,Intl,Audio,SpeechSynthesisUtterance:class{constructor(t){this.text=t;}},Store:{settings:()=>settings},console,setTimeout,clearTimeout,setInterval,clearInterval});
  for(const f of ['huruf-abc.js','i18n.js','curriculum.js','natural-narration.js','audio.js'])vm.runInContext(fs.readFileSync('app/js/'+f,'utf8'),c);
  const api=vm.runInContext('Audio3',c),curriculum=window.Curriculum;
  let questions=0;
  for(const island of curriculum.islands)for(let level=0;level<island.levels.length;level++)for(let n=0;n<10;n++){
    const q=curriculum.makeQuestion(island.id,level,'id'),text=typeof q.speak==='string'?q.speak:q.speak.id;
    assert.equal(await api.speak(text),true,island.id+' level '+level);questions++;
  }
  for(const text of ['Hampir benar! 12','12','bebek','lingkaran'])assert.equal(await api.speak(text),true);
  assert.equal(offline,0,'all eight islands use whole curated clips or entire Indonesian natural-device utterances, never old composition when natural device voice is available');
  assert.ok(spoken.length>0);assert.ok(files.length>0);
  for(const u of spoken){assert.equal(u.lang,'id-ID');assert.equal(u.pitch,1);assert.equal(u.voice.name,'Google Bahasa Indonesia');}
  const count=offline;await api.speak('Which group is bigger?',{language:'en'});assert.equal(offline,count+1,'English remains offline-first');
  naturalAvailable=false;await api.speak('Belum ada rekaman kalimat ini');assert.equal(offline,count+1,'Indonesian must not use legacy synthetic clips even without a natural-labelled device voice');assert.equal(spoken.at(-1).voice.name,'Basic');assert.equal(spoken.at(-1).lang,'id-ID');
  naturalAvailable=true;failTTS=true;assert.equal(await api.speak('Kalimat untuk uji kegagalan suara natural'),false);assert.equal(offline,count+1,'failed natural utterance does not suddenly switch to old robotic composition');
  noVoices=true;const speechBefore=spoken.length,offlineBefore=offline;
  assert.equal(await api.speak('Panduan bahasa Indonesia tanpa suara terpasang'),false);
  assert.equal(spoken.length,speechBefore);assert.equal(offline,offlineBefore,'missing id voice must not resurrect the unreviewed overlay');
  console.log('world-narration-routing-test: '+questions+' sampled questions across all eight islands/48 levels, object names, counts, dynamic feedback, normal pitch, unchanged English, no legacy Indonesian synthesis, missing-voice and device-failure routing PASS. Voice labels/routing do not prove human-perceived quality.');
})().catch(e=>{console.error(e);process.exitCode=1;});
