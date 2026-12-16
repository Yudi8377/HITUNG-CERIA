'use strict';
/* Real Chromium media regression. Run with:
   CHROMIUM_EXECUTABLE=/path/to/chromium node test/story-browser-audio-test.js
   Optional STORY_APP_DIR selects www, deploy/app or Android copied assets.
   Requires browser system libraries. This proves playback progress/decoded PCM,
   not the sound level or Arabic pronunciation on a user's physical speaker. */
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(process.env.STORY_APP_DIR||'app');
const server=http.createServer((req,res)=>{
 const pathname=decodeURIComponent(req.url.split('?')[0]);
 if(pathname==='/__sandbox_test'){
  res.setHeader('Content-Type','text/html');
  res.end('<!doctype html><iframe title="Sandbox app" sandbox="allow-scripts allow-same-origin" src="/story.html" style="width:960px;height:540px"></iframe>');return;
 }
 const file=path.resolve(root,'.'+pathname);
 if(!file.startsWith(root+path.sep)){res.writeHead(403);res.end();return;}
 try{
  const body=fs.readFileSync(file);
  const types={'.js':'text/javascript','.html':'text/html','.mp3':'audio/mpeg','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2'};
  res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
  res.end(body);
 }catch{res.writeHead(404);res.end();}
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'0.0.0.0',resolve));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--no-sandbox','--autoplay-policy=user-gesture-required']});
 try{
  const page=await browser.newPage({viewport:{width:960,height:540}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   localStorage.setItem('hc-learning-language-v1','ar');localStorage.setItem('hc-narasi-auto','1');
   window.__media=[];const NativeAudio=window.Audio;
   window.Audio=function(src){const audio=new NativeAudio(src);window.__media.push(audio);return audio;};
  });
  await page.goto(`http://127.0.0.1:${server.address().port}/story.html`);
  // Click immediately: first service-worker activation must not reload the book.
  await page.locator('.kartu').first().click();
  await page.waitForTimeout(1800);
  assert.equal(await page.evaluate(()=>__hcCerita.judul()),'بحيرة توبا');
  assert.equal(await page.locator('#baca').getAttribute('class'),'baca on');
  const stories=await page.evaluate(()=>HC_CERITA.map(s=>({id:s.id,pages:s.halaman.length})));
  let count=0;
  for(const [index,story] of stories.entries()){
   if(index){await page.locator('#keRak').click();await page.locator('.kartu').nth(index).click();}
   for(let at=0;at<=story.pages;at++){
    if(at){await page.locator('#btnNext').click();}
    const suffix=`/audio/cerita/ar/${story.id}-${String(at).padStart(2,'0')}.mp3`;
    await page.waitForFunction(suffix=>window.__media.some(a=>a.src.endsWith(suffix)&&!a.paused&&a.currentTime>0&&a.readyState>=2),suffix,{timeout:12000});
    const state=await page.evaluate(suffix=>{
     const a=window.__media.findLast(a=>a.src.endsWith(suffix)&&!a.paused);
     return {error:a.error?.code||null,muted:a.muted,volume:a.volume,time:a.currentTime};
    },suffix);
    assert.equal(state.error,null);assert.equal(state.muted,false);assert.ok(state.volume>0);
    // Decode actual bytes with Chromium's decoder and check non-silent PCM.
    const pcm=await page.evaluate(async suffix=>{
     const context=new OfflineAudioContext(1,1,22050);
     const response=await fetch(suffix);if(!response.ok)throw Error('HTTP '+response.status);
     const buffer=await context.decodeAudioData(await response.arrayBuffer());
     const samples=buffer.getChannelData(0);let power=0;
     for(let i=0;i<samples.length;i++)power+=samples[i]*samples[i];
     return {duration:buffer.duration,rms:Math.sqrt(power/samples.length)};
    },suffix);
    assert.ok(pcm.duration>1,suffix+' duration');assert.ok(pcm.rms>0.001,suffix+' non-silent PCM');
    count++;
    if(at<story.pages)await page.waitForTimeout(660); // actual page-turn lock
   }
  }
  assert.equal(count,222);
  // User-triggered replay also succeeds when auto narration is disabled.
  await page.locator('#btnSuara').click();
  await page.locator('#btnDengar').click();
  await page.waitForFunction(()=>window.__media.some(a=>!a.paused&&a.currentTime>0));
  await page.locator('#keRak').click();
  assert.equal(await page.evaluate(()=>window.__media.filter(a=>!a.paused).length),0);
  // Explicit autoplay rejection must show a persistent replay instruction,
  // not claim a missing device voice. A fresh user tap must recover playback.
  await page.evaluate(()=>{
   window.__originalPlay=HTMLMediaElement.prototype.play;
   HTMLMediaElement.prototype.play=function(){return Promise.reject(new DOMException('Blocked for test','NotAllowedError'));};
  });
  await page.locator('.kartu').first().click();
  await page.locator('#btnDengar').click();
  await page.waitForFunction(()=>document.getElementById('audio-status').dataset.reason==='autoplay-blocked');
  assert.equal(await page.locator('#audio-status').isVisible(),true);
  await page.evaluate(()=>{HTMLMediaElement.prototype.play=window.__originalPlay;});
  await page.locator('#btnDengar').click();
  await page.waitForFunction(()=>window.__media.some(a=>!a.paused&&a.currentTime>0));
  assert.equal(await page.locator('#audio-status').isVisible(),false);
  await page.locator('#keRak').click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('hc-learning-language-v1')),'ar');
  // Sandbox-style iframe, without an autoplay allow attribute. A real user
  // click must still start the packaged media; native controls stay available.
  await page.goto(`http://127.0.0.1:${server.address().port}/__sandbox_test`);
  const frame=page.frameLocator('iframe');
  await frame.locator('.kartu').first().click();
  await frame.locator('#arabic-audio-panel audio').waitFor({state:'visible'});
  const embedded=page.frames().find(f=>f.url().endsWith('/story.html'));
  await embedded.waitForFunction(()=>Array.from(document.querySelectorAll('audio')).some(a=>!a.paused&&a.currentTime>0));
  assert.deepEqual(errors,[]);
  console.log(`PASS Chromium ${browser.version()}: ${count}/222 Arabic clips start and advance; all decode to non-silent PCM, 17 stories, immediate first-install opening survives SW activation, explicit replay and shelf cancellation pass. Root: ${root}`);
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>server.close());
