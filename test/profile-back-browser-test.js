'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
(async()=>{
const root=path.resolve('www'),server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+new URL(req.url,'http://app').pathname);if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();res.setHeader('Content-Type',({'.js':'application/javascript','.html':'text/html','.css':'text/css'})[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox']});
for(const width of [375,768,1440]){
const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
// Test-only access to the production pick callback; no debug hook is shipped.
const gameSource=fs.readFileSync(path.join(root,'js/game.js'),'utf8');
assert.ok(gameSource.includes('World.onPick(onPropPick);'));
await page.route('**/js/game.js',route=>route.fulfill({contentType:'application/javascript',body:gameSource.replace('World.onPick(onPropPick);','World.onPick(onPropPick); window.__testWorldPick=onPropPick;')}));page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>{window.__speech=[];window.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>['id','en','ar','zh','hi','es','fr','ja','ko','pt','ru'].map(lang=>({lang,name:'Test '+lang,voiceURI:'test-'+lang})),speak(u){__speech.push({text:u.text,lang:u.lang});queueMicrotask(()=>u.onend?.());},cancel(){},addEventListener(){},removeEventListener(){}}});window.Audio=class{play(){queueMicrotask(()=>this.onended?.());return Promise.resolve();}pause(){}};navigator.serviceWorker.register=()=>new Promise(()=>{});});
await page.goto('http://127.0.0.1:'+server.address().port+'/index.html');
await page.evaluate(()=>{Store.addPlayer('Navigation check','duck');});
for(const lang of ['id','en','ar','zh','hi','es','fr','ja','ko','pt','ru']){
 await page.evaluate(lang=>HCLearningPath.showTrail(lang,true),lang);
 const before=await page.evaluate(()=>JSON.stringify(Store.players()));
 await page.locator('#lp-open-profile').click();
 await page.locator('#lp-profile-back').waitFor({state:'visible'});
 const button=page.locator('#lp-profile-back');
 assert.ok(await button.innerText());
 if(lang==='id')assert.match(await button.innerText(),/Kembali ke Jalur Belajar/);
 const rect=await button.boundingBox();assert.ok(rect.height>=44&&rect.x>=0&&rect.x+rect.width<=width);
 await button.click();
 assert.equal(await page.locator('#learning-step').isVisible(),true);
 assert.equal(await page.locator('#profile-step').isVisible(),false);
 assert.equal(await page.evaluate(()=>document.activeElement.id),'lp-trail-title');
 assert.equal(await page.evaluate(()=>HCLearningLanguage.current()),lang);
 assert.equal(await page.evaluate(()=>JSON.stringify(Store.players())),before);
 // Same destination without a pointer, including a second round trip.
 await page.locator('#lp-open-profile').click();await button.focus();await page.keyboard.press('Enter');
 assert.equal(await page.locator('#learning-step').isVisible(),true);
}
assert.deepEqual(errors,[]);await page.close();
}
console.log('profile-back-browser-test: visible explicit back button, 44px target, 11 languages x 3 widths, pointer/keyboard round trips, heading focus and unchanged player data PASS.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
