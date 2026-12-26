'use strict';
// Exercise the actual reader, not only Audio3 or a mock file-source resolver.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
const root=path.resolve(process.env.STORY_APP_DIR||'www');
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+new URL(req.url,'http://local').pathname);if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return res.writeHead(404).end();res.setHeader('Content-Type',({'.js':'application/javascript','.html':'text/html','.css':'text/css','.mp3':'audio/mpeg','.woff2':'font/woff2'})[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>{Math.random=()=>0.2;localStorage.setItem('hc-learning-language-v1','id');localStorage.setItem('hc-narasi-auto','1');localStorage.setItem('voice-revision-progress','KEEP');window.__clips=[];window.__tts=0;const Native=window.Audio;window.Audio=function(src){const a=new Native(src);window.__clips.push(a);return a;};Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{cancel(){},getVoices(){return[];},speak(){window.__tts++;},addEventListener(){}}});});
await page.goto('http://127.0.0.1:'+server.address().port+'/story.html');
await page.locator('.kartu').first().click();
async function playing(file){await page.waitForFunction(file=>window.__clips.some(a=>a.src.endsWith('/'+file)&&!a.paused&&a.currentTime>0&&a.readyState>=2),file,{timeout:15000});}
await playing('audio/questions-id-v2/toba-00.mp3');assert.equal(await page.evaluate(()=>__hcCerita.halaman()),0);
await page.waitForTimeout(750);await page.locator('#btnNext').click();await playing('audio/questions-id-v2/toba-01.mp3');
await page.waitForTimeout(750);await page.locator('#btnNext').click();await playing('audio/cerita/toba-02.mp3');
await page.locator('#reader-language').selectOption('ar');await playing('audio/cerita/ar-neural-v1/toba-02.mp3');
await page.locator('#keRak').click();await page.locator('#story-language').selectOption('id');await page.locator('.kartu').first().click();await playing('audio/questions-id-v2/toba-00.mp3');
await page.locator('#keRak').click();assert.equal(await page.evaluate(()=>window.__clips.filter(a=>!a.paused).length),0,'navigation stops both new and old clips');assert.equal(await page.evaluate(()=>window.__tts),0);assert.equal(await page.evaluate(()=>localStorage.getItem('voice-revision-progress')),'KEEP');assert.deepEqual(errors,[]);
await page.goto('http://127.0.0.1:'+server.address().port+'/matematika.html?lesson=kurang');
await playing('audio/questions-id-v2/sub-3-1.mp3');
assert.equal(await page.locator('.math-equation').textContent(),'3 − 1 = ?');
await page.locator('#math-answers button:not([data-answer="2"])').first().click();await playing('audio/questions-id-v2/math-retry.mp3');
await page.locator('#math-answers button[data-answer="2"]').click();await playing('audio/questions-id-v2/math-correct.mp3');
assert.equal(await page.evaluate(()=>window.__tts),0,'actual math question and both feedback branches use whole recordings, not OS speech');
assert.deepEqual(errors,[]);
console.log('indonesian-voice-browser-test: actual math 3-minus-1/retry/correct and reader use new Indonesian voice for Danau Toba cover/page1, preserves uncovered page2 and accepted Arabic, supports switching/reopening, stops on exit, no device TTS and progress retained PASS. Not pronunciation certification.');
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(error=>{console.error(error);process.exitCode=1;});
