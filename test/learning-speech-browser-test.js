'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright'),{isRecordingForLanguage}=require('./helpers/recording-locale');
(async()=>{const root=path.resolve('www'),server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+new URL(req.url,'http://app').pathname);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();res.setHeader('Content-Type',({'.js':'application/javascript','.html':'text/html','.css':'text/css'})[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox']});const page=await browser.newPage(),errors=[];const curated=JSON.parse(fs.readFileSync(path.join(root,'audio/narration-id-v1/manifest.json'),'utf8')).files.concat(JSON.parse(fs.readFileSync(path.join(root,'audio/questions-ar-v1/manifest.json'),'utf8')).files,JSON.parse(fs.readFileSync(path.join(root,'audio/questions-id-v1/manifest.json'),'utf8')).files);await page.addInitScript({content:'window.__isRecordingForLanguage='+isRecordingForLanguage.toString()+';'});page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(()=>{
window.__spoken=[];window.__clips=[];window.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
const locales=['id-ID','en-US','ar-SA','zh-CN','hi-IN','es-ES','fr-FR','ja-JP','ko-KR','pt-BR','ru-RU'];
Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{cancel(){},getVoices:()=>locales.map(lang=>({lang,name:'Test '+lang})),speak(u){window.__spoken.push({text:u.text,lang:u.lang});queueMicrotask(()=>u.onend?.());},addEventListener(){},removeEventListener(){}}});
window.Audio=class{constructor(src){this.src=src;}play(){window.__clips.push(this.src);queueMicrotask(()=>this.onended?.());return Promise.resolve();}pause(){this.paused=true;}load(){}};
if('serviceWorker'in navigator)navigator.serviceWorker.register=()=>new Promise(()=>{});
});const base='http://127.0.0.1:'+server.address().port;
if(process.env.HC_TEST_OFFLINE_FIXTURE==='1')await page.route('**/js/offline-audio-manifest.js',route=>route.fulfill({contentType:'application/javascript',body:`window.HCOfflineAudioManifest=new Proxy({}, {get:(target,key)=>{const language=typeof key==='string'&&key.match(/^(id|en|ar|zh|hi|es|fr|ja|ko|pt|ru)/)?.[0];if(!language)return null;return target[key]||(target[key]='audio/offline-v102/routing-fixture-'+language+'.mp3');}});`}));
async function assertNarration(lang,context){const trace=await page.evaluate(({lang,curated})=>({spoken:window.__spoken,clips:window.__clips.map(src=>({src,valid:window.__isRecordingForLanguage(lang,src,window.HCOfflineAudioManifest,curated)}))}),{lang,curated});assert.ok(trace.spoken.length||trace.clips.length,'missing voice '+context);for(const u of trace.spoken){assert.equal(u.lang.split('-')[0],lang,context);assert.ok(u.text.trim());}for(const clip of trace.clips)assert.ok(clip.valid,context+': recording not declared for this language in manifest: '+clip.src);return trace;}

await page.goto(base+'/matematika.html?lesson=tambah');
for(const lang of ['id','en','ar','zh','hi','es','fr','ja','ko','pt','ru']){
await page.selectOption('#math-language',lang);
for(const lesson of ['tambah','kurang','banding']){await page.locator('[data-lesson="'+lesson+'"]').click();await page.evaluate(()=>{window.__spoken=[];window.__clips=[];});await page.locator('#math-listen').click();await assertNarration(lang,lang+'/'+lesson);}
}
await page.goto(base+'/belajar.html');for(const lang of ['id','en','ar','zh','hi','es','fr','ja','ko','pt','ru']){await page.locator('[data-b="'+lang+'"]').click();await page.locator('[data-k="hitung"]').click();await page.evaluate(()=>{window.__spoken=[];window.__clips=[];});await page.locator('#quiz-listen').click();await assertNarration(lang,'hub/'+lang);await page.locator('[data-k="huruf"]').click();assert.ok(await page.locator('.pilihan button').count()>0,'non-Latin initial-letter quiz '+lang);await page.locator('#tutupArena').click();}
// Exercise vocabulary fallback with the legacy overlay present, not merely media decoding.
for(const route of ['kosakata.html','literasi.html','huruf.html','story.html']){
await page.goto(base+'/'+route);
for(const lang of ['id','ar']){
const trace=await page.evaluate(lang=>{window.__spoken=[];window.__clips=[];let legacy=0;const old=window.HCOfflineSpeech;window.HCOfflineSpeech={play(){legacy++;return true;}};const ok=HCKosakataAudio.speak(lang,lang==='id'?'APEL':'تفاحة',window);window.HCOfflineSpeech=old;return {ok,legacy,spoken:window.__spoken};},lang);
assert.equal(trace.ok,true,route);assert.equal(trace.legacy,0,route+' must not select old '+lang+' synthesis');assert.equal(trace.spoken[0].lang.split('-')[0],lang);if(lang==='id')assert.equal(trace.spoken[0].text,'apel');
}}
await page.goto(base+'/flashcard.html');
for(const lang of ['id','ar']){
await page.locator('#langs button[lang="'+lang+'"]').click();
await page.evaluate(()=>{window.__spoken=[];window.__clips=[];window.__legacyCalls=0;window.HCOfflineSpeech.play=()=>{window.__legacyCalls++;return true;};});
await page.locator('#say').click();const trace=await page.evaluate(()=>({clips:window.__clips,legacy:window.__legacyCalls,spoken:window.__spoken}));
assert.equal(trace.legacy,0);assert.equal(trace.spoken.length,0);assert.equal(trace.clips.length,1);assert.ok(trace.clips[0].startsWith('audio/kamus/'+lang+'/'));
}
// A recording left playing must be stopped by card/language navigation.
await page.evaluate(()=>{window.__lastCard=null;const OldAudio=window.Audio;window.Audio=class extends OldAudio{play(){window.__lastCard=this;return super.play();}};});
await page.locator('#say').click();await page.locator('#next').click();assert.equal(await page.evaluate(()=>window.__lastCard.paused),true);
await page.goto(base+'/huruf.html');await page.locator('#pilihBhs button').nth(1).click();await page.evaluate(()=>{window.__spoken=[];window.__clips=[];});await page.locator('#btnKata').click();assert.equal((await page.evaluate(()=>window.__clips)).length,1);assert.equal((await page.evaluate(()=>window.__spoken)).length,0,'word must not append automatic translator');await page.evaluate(()=>{window.__spoken=[];window.__clips=[];});await page.locator('#btnArti').click();await assertNarration('id','explicit Indonesian meaning');await page.goto(base+'/index.html');await page.waitForFunction(()=>window.HC_GAME&&window.HCWorldNarration);const world=await page.evaluate(async()=>{
Store.addPlayer('Routing test','duck');let checked=0;
for(const lang of window.HCWorldNarration.languages){Store.setSetting('lang',lang);Lang.set(lang);for(const island of window.Curriculum.islands){window.HC_GAME.startLevel(island.id,0);window.HC_GAME.state.busy=true;const q=window.HC_GAME.currentQ();if(document.getElementById('task-instruction').textContent!==q.instruction[lang])throw Error('Wrong visible question '+lang+'/'+island.id);window.__spoken=[];window.__clips=[];if(!await Audio3.speak(q.speak[lang]))throw Error('Missing narration '+lang+'/'+island.id);if(window.__spoken.length&&window.__spoken[0].lang.split('-')[0]!==lang)throw Error('Wrong narration voice '+lang);checked++;}}return checked;
});assert.equal(world,88);await page.locator('#btn-settings').click();assert.equal(await page.locator('#sel-lang option').count(),11);await page.selectOption('#sel-lang','ja');assert.equal(await page.evaluate(()=>window.HC_GAME.currentQ().narrationLanguage),'ja');
// Acceptance regression: NO device voices. Exercise the actual Kabi/repeat controls.
await page.goto(base+'/index.html');await page.waitForFunction(()=>window.HC_GAME&&window.HCRecordedGuidance);
await page.evaluate(()=>{window.speechSynthesis.getVoices=()=>[];Store.setSetting('voice',true);localStorage.setItem('hc-pg-terlihat',JSON.stringify(window.AdminData?.pengumumanAktif?.().map(p=>p.id)||[]));document.querySelector('#hc-announcement button')?.click();});
for(const lang of ['id','ar']){
await page.evaluate(lang=>{window.HCKabiGuide.mount(lang,'learning-step');window.__spoken=[];window.__clips=[];},lang);
await page.locator('[data-guide-play]').dispatchEvent('click');await page.waitForFunction(()=>window.__clips.length>0);
let clips=await page.evaluate(()=>window.__clips);assert.equal(clips[0],lang==='id'?'audio/questions-id-v2/where-to.mp3':'audio/guidance-id-ar-v1/ar-welcome.mp3');
}
await page.evaluate(()=>{Store.addPlayer('No native voices','duck');});
if(await page.locator('#hc-announcement button').count())await page.locator('#hc-announcement button').click();
for(const lang of ['id','ar'])for(const island of ['count','compare','add','sub','pattern','shape','letters','story']){
await page.evaluate(({lang,island})=>{Store.setSetting('lang',lang);Lang.set(lang);window.HC_GAME.startLevel(island,0);window.HC_GAME.state.busy=false;window.__clips=[];window.__spoken=[];},{lang,island});
await page.locator('#btn-repeat').click();await page.waitForFunction(()=>window.__clips.length>0);
const trace=await page.evaluate(()=>({clips:window.__clips,spoken:window.__spoken,inspect:Audio3.inspect(),guidance:document.getElementById('recorded-guidance-status')?.textContent||''}));
assert.equal(trace.spoken.length,0,'must not need native voices '+lang+'/'+island);
assert.ok((lang==='ar'?(trace.clips[0].startsWith('audio/guidance-id-ar-v1/ar-')||trace.clips[0].startsWith('audio/questions-ar-v1/')):trace.clips[0].startsWith('audio/')),lang+'/'+island);
if(lang==='id'&&['count','add','sub'].includes(island)){assert.equal(trace.inspect.source,'selected-indonesian');assert.equal(trace.clips[0],await page.evaluate(text=>window.HCIndonesianQuestionAudio.source('id',text),trace.inspect.text),'repeat must use the exact active recording, including a newly selected v2 replacement');}
if(trace.inspect.source==='exact-question'){assert.equal(trace.inspect.spokenText,trace.inspect.text);assert.equal(await page.locator('#recorded-guidance-status:visible').count(),0);}
if(trace.inspect.source==='recorded-guidance')assert.ok(trace.guidance.includes(lang==='ar'?'إرشاد صوتي':'Panduan suara'));
}
assert.deepEqual(errors,[]);
console.log('learning-speech-browser-test: all 11 locales on addition/subtraction/comparison and hub, 88 world island/language combinations, 11 world settings, in-question language switch, repeat controls, non-Latin quizzes, vocabulary fallbacks on four pages, dedicated flashcard source/cancellation, actual id/ar Kabi and 16 world repeat controls WITHOUT device voices and no automatic duplicate meaning PASS. Mock audio/TTS routing (offline fixture: '+(process.env.HC_TEST_OFFLINE_FIXTURE==='1')+'), not auditory acceptance.');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}})().catch(e=>{console.error(e);process.exitCode=1;});
