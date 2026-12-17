'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium,webkit}=require('playwright');
(async()=>{
const root=path.resolve(process.env.STORY_APP_DIR||'www');
const audit=JSON.parse(fs.readFileSync(path.join(root,'audio/OFFLINE-AUDIT.json'),'utf8'));
const server=http.createServer((req,res)=>{
 const relative=new URL(req.url,'http://app').pathname;
 if(relative==='/__audio_test.html'){res.setHeader('Content-Type','text/html');res.end('<button id="play">Play</button><script src="js/offline-audio-manifest.js"></script><script src="js/offline-speech.js"></script>');return;}
 const file=path.resolve(root,'.'+decodeURIComponent(relative));if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404).end();return;}
 res.setHeader('Content-Type',({'.js':'application/javascript','.mp3':'audio/mpeg','.wav':'audio/wav'})[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const isWebkit=process.env.HC_AUDIO_BROWSER==='webkit';
const browser=await (isWebkit?webkit:chromium).launch(isWebkit?{headless:true}:{executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox']});
try{
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{Object.defineProperty(window,'speechSynthesis',{value:undefined,configurable:true});const NativeAudio=window.Audio;window.Audio=function(src){const a=new NativeAudio(src);(window.__created||(window.__created=[])).push(a);window.__played=a;a.addEventListener('ended',()=>window.__ended=true);a.addEventListener('play',()=>{(window.__playedSources||(window.__playedSources=[])).push(a.getAttribute('src'));});return a;};});
 await page.goto('http://127.0.0.1:'+server.address().port+'/__audio_test.html');
 for(const lang of audit.languages){
  const cases=[true,false].map(generated=>audit.files.find(r=>r.language===lang&&r.generated===generated)).filter(Boolean);
  assert.ok(cases.length,lang);
  for(const item of cases){
   const result=await page.evaluate(async({lang,file})=>{
    const entry=Object.entries(window.HCOfflineAudioManifest).find(([key,value])=>key.startsWith(lang+'\0')&&value===file);if(!entry)throw Error('Manifest source missing');
    const data=await (await fetch(file)).arrayBuffer();const ctx=new AudioContext();const pcm=await ctx.decodeAudioData(data);let energy=0;for(const v of pcm.getChannelData(0))energy+=v*v;await ctx.close();
    window.__ended=false;window.__failed=false;
    document.querySelector('#play').onclick=()=>{window.__accepted=HCOfflineSpeech.play(lang,entry[0].slice(lang.length+1),()=>window.__failed=true);};
    return {duration:pcm.duration,rms:Math.sqrt(energy/pcm.length)};
   },{lang,file:item.file});
   assert.ok(result.duration>0.04&&result.rms>0.0001,lang+' decoded PCM');
   await page.locator('#play').click();await page.waitForFunction(()=>window.__failed||window.__ended||window.__played?.currentTime>0.03);
   assert.equal(await page.evaluate(()=>window.__accepted&&!window.__failed),true,lang+' playback without device TTS');
   await page.evaluate(()=>HCOfflineSpeech.stop());
  }
 }
 await page.evaluate(()=>{window.__created=[];window.__playedSources=[];window.__failed=false;document.querySelector('#play').onclick=()=>{window.__accepted=HCOfflineSpeech.play('en','12 + 12',()=>window.__failed=true);};});
 await page.locator('#play').click();await page.waitForFunction(()=>window.__failed||(window.__playedSources.length===3&&window.__played.currentTime>0.03));
 assert.equal(await page.evaluate(()=>window.__accepted&&!window.__failed&&window.__playedSources.length===3&&window.__created.length===1),true,'dynamic operator/number sequence without device TTS');
 await page.evaluate(()=>HCOfflineSpeech.stop());
 assert.deepEqual(errors,[]);console.log((isWebkit?'WebKit: ':'Chromium: ')+'local-pack-browser-test: all 11 locales decode non-silent bundled PCM and play on user tap without speechSynthesis. No human pronunciation, physical-device or iOS certification.');
}finally{await browser.close();await new Promise(ok=>server.close(ok));}
})().catch(e=>{console.error(e);process.exitCode=1;});
