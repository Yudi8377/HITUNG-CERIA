'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
(async()=>{
 let played=[],tts=0,teacher=false,randomQueue=[],seed=37;const math=Object.create(Math);math.random=()=>randomQueue.length?randomQueue.shift():((seed=seed*16807%2147483647)-1)/2147483646;
 class Audio{constructor(src){this.src=src;played.push(src);}play(){queueMicrotask(()=>this.onended?.());return Promise.resolve();}pause(){}}
 const window={Audio,addEventListener(){},speechSynthesis:{getVoices:()=>[],cancel(){},speak(){tts++;},addEventListener(){},removeEventListener(){}},SpeechSynthesisUtterance:class{}};
 const c=vm.createContext({window,Audio,Math:math,Intl,console,setTimeout,clearTimeout,setInterval,clearInterval,Store:{settings:()=>({voice:true,lang:'id'})},VoiceBank:{hash:t=>t,get:async()=>teacher?{}:null},URL:{createObjectURL:()=> 'blob:teacher',revokeObjectURL(){}}});
 for(const f of ['indonesian-question-audio','exact-question-audio','natural-narration','speech-text','learning-language','curriculum','learning-speech','audio'])vm.runInContext(fs.readFileSync('app/js/'+f+'.js','utf8'),c);
 const manifest=require('../app/audio/questions-id-v1/manifest.json');assert.equal(manifest.files.length,53);
 assert.equal(manifest.files.filter(row=>row.voice==='voice-05').length,20,'all twenty newly auditioned clips integrated, not a global relabel of old recordings');
 const stories=vm.createContext({window:{}});vm.runInContext(fs.readFileSync('app/js/cerita.js','utf8'),stories);const toba=stories.window.HC_CERITA.find(s=>s.id==='toba');
 assert.equal(window.HCIndonesianQuestionAudio.source('id',toba.judul+'. '+toba.moral),'audio/questions-id-v2/toba-00.mp3');
 assert.equal(window.HCIndonesianQuestionAudio.source('id',toba.halaman[0]),'audio/questions-id-v2/toba-01.mp3');
 assert.equal(window.HCIndonesianQuestionAudio.source('id',toba.halaman[1]),null,'unrecorded story page must not reuse another page');
 for(const row of manifest.files){
  const raw=fs.readFileSync('app/'+row.file);assert.equal(raw.length,row.bytes);assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),row.sha256);assert.ok(fs.readFileSync('app/sw.js','utf8').includes('"./'+row.file+'"'));
  assert.equal(window.HCIndonesianQuestionAudio.source('id',row.text),row.file);
  assert.equal(window.HCIndonesianQuestionAudio.source('ar',row.text),null);
  assert.equal(window.HCIndonesianQuestionAudio.source('id',row.text+' tambahan'),null,'no partial/generic aliases');
  assert.equal(await window.Audio3.speak(row.text,{language:'id'}),true);assert.equal(played.at(-1),row.file,'old curated file must not shadow replacement');assert.equal(window.Audio3.inspect().source,'selected-indonesian');assert.equal(window.Audio3.inspect().spokenText,row.spokenText||row.text);
  assert.equal(await window.HCLearningSpeech.speak('id',row.text),true);assert.equal(played.at(-1),row.file,'Kabi/learning owner uses selected Indonesian recording too');
 }
 let exhaustive=0;const observed=new Set();
 for(let a=1;a<=4;a++)for(let b=1;b<=5-a;b++){
  randomQueue=[0,(a-.5)/4,(b-.5)/(5-a)];
  const q=window.Curriculum.makeQuestion('add',0,'id');
  assert.equal(q.scene.a,a);assert.equal(q.scene.b,b);assert.equal(q.answer,a+b);assert.equal(q.equation,`${a} + ${b} = ?`);
  const file=window.HCIndonesianQuestionAudio.source('id',q.speak.id);assert.equal(file,`audio/questions-id-v1/add-${a}-${b}.mp3`);observed.add(file);
  assert.equal(await window.Audio3.speak(q.speak.id,{language:'id'}),true);assert.equal(played.at(-1),file);assert.equal(window.Audio3.inspect().source,'selected-indonesian');exhaustive++;
 }
 assert.equal(exhaustive,10);assert.equal(observed.size,10,'both operand orders have their own exact utterance');
 let subtractionPairs=0;const subtractionFiles=new Set();
 for(let a=2;a<=5;a++)for(let b=1;b<a;b++){
  randomQueue=[0,(a-1.5)/4,(b-.5)/(a-1)];
  const q=window.Curriculum.makeQuestion('sub',0,'id');
  assert.equal(q.scene.a,a);assert.equal(q.scene.b,b);assert.equal(q.answer,a-b);assert.equal(q.equation,`${a} − ${b} = ?`);
  const file=window.HCIndonesianQuestionAudio.source('id',q.speak.id);assert.equal(file,`audio/questions-id-${a===3&&b===1?"v2":"v1"}/sub-${a}-${b}.mp3`);subtractionFiles.add(file);
  assert.equal(await window.Audio3.speak(q.speak.id,{language:'id'}),true);assert.equal(played.at(-1),file);assert.equal(window.Audio3.inspect().source,'selected-indonesian');subtractionPairs++;
 }
 assert.equal(subtractionPairs,10);assert.equal(subtractionFiles.size,10,'same result must not alias different operand questions');
 for(const text of ['4 ditambah 2 sama dengan berapa?','6 dikurangi 2 sama dengan berapa?','5 dikurangi 5 sama dengan berapa?','1 ditambah berapa sama dengan 5?'])assert.equal(window.HCIndonesianQuestionAudio.source('id',text),null,'uncovered question cannot alias a covered addition');
 assert.equal(await window.Audio3.speak('Ada berapa apel?',{language:'id',deviceOnly:true}),false,'device-only diagnostics do not play replacement');
 assert.equal(await window.Audio3.speak('Ada berapa apel?',{language:'id',file:'audio/abc/kata-00.mp3'}),true);assert.equal(played.at(-1),'audio/abc/kata-00.mp3','explicit recordings retained');
 teacher=true;assert.equal(await window.Audio3.speak('Ada berapa apel?',{language:'id'}),true);assert.equal(played.at(-1),'blob:teacher','teacher recording retains priority');teacher=false;
 assert.equal(await window.Audio3.speak('Coba lagi ya',{language:'id'}),true);assert.equal(played.at(-1),'audio/questions-id-v2/try-again.mp3','retry uses same selected Indonesian voice');
 const ar=require('../app/audio/questions-ar-v1/manifest.json');for(const row of ar.files){assert.equal(window.HCIndonesianQuestionAudio.source('ar',row.text),null);assert.equal(await window.Audio3.speak(row.text,{language:'ar'}),true);assert.equal(played.at(-1),row.file,'accepted Arabic recordings unchanged');}
 assert.equal(tts,0);
 console.log('indonesian-selected-voice-test: fifty-three exact Indonesian recordings (including exhaustive ten additions and ten subtractions to five) route to selected files in BOTH owners without device TTS; hashes/precache, exact keys, teacher/explicit priority, other Indonesian clips, device-only isolation and ten unchanged Arabic routes PASS. Not physical-device pronunciation acceptance.');
})().catch(e=>{console.error(e);process.exitCode=1;});
