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
// Fresh home selections must synchronize the real world store before entry.
await page.evaluate(()=>{Store.addPlayer('Layout check','duck');Store.setSetting('reduceMotion',true);App.openMap();});
for(const island of ['compare','pattern','shape']){
 await page.evaluate(id=>HC_GAME.startLevel(id,0),island);
 await page.waitForTimeout(700);
 assert.equal(await page.evaluate(()=>document.documentElement.dataset.gameScreen),'scr-play');
 await page.evaluate(()=>{if(!document.getElementById('hc-announcement')){const el=document.createElement('div');el.id='hc-announcement';document.body.appendChild(el);}});
 assert.equal(await page.locator('#hc-announcement').isVisible(),false);
 assert.equal(await page.evaluate(()=>!!World.showCompareGroups),true);
 if(island==='pattern'){
   assert.equal(await page.locator('.pattern-choice-image').count()>0,true);
   assert.equal(await page.evaluate(()=>{let ok=false;World.propRoot().traverse(o=>{if(o.userData.isPatternQuestionMark)ok=o.position.z>0.08;});return ok;}),true);
 }
 if(island==='compare'){
  const groups=await page.evaluate(()=>World.allProps().filter(p=>p.userData.pickPayload?.type==='prop').map(p=>({g:p.userData.pickPayload.groupIndex,z:p.position.z,scale:p.userData.baseScale})));
  assert.ok(groups.length>=3);assert.ok(groups.every(p=>[0,1].includes(p.g)&&p.z===0&&p.scale>0));
 }
 if(island==='shape'){
  assert.equal(await page.evaluate(()=>{const g=World.buildShape('triangle',1),v=g.children[0].geometry.attributes.position;let top=-Infinity,bottom=Infinity;for(let i=0;i<v.count;i++){top=Math.max(top,v.getY(i));bottom=Math.min(bottom,v.getY(i));}return top>Math.abs(bottom);}),true);
 }
 assert.deepEqual(errors,[]);
}
await page.close();
}
console.log('Three-island responsive layout, deferred announcement, artwork and runtime checks PASS');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
