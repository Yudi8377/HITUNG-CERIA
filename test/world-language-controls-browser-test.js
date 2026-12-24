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
await page.locator('[data-lp-lang="ar"]').click();
assert.deepEqual(await page.evaluate(()=>({store:Store.settings().lang,ui:Lang.cur,document:document.documentElement.lang})),{store:'ar',ui:'ar',document:'ar'});
await page.locator('[data-guide-languages]').click();await page.locator('[data-lp-lang="id"]').click();
assert.deepEqual(await page.evaluate(()=>({store:Store.settings().lang,ui:Lang.cur,document:document.documentElement.lang})),{store:'id',ui:'id',document:'id'});
await page.evaluate(()=>{Store.addPlayer('World check','duck');Store.setSetting('reduceMotion',true);App.openMap();});
assert.equal(await page.locator('#world-language option').count(),11);
console.log('world control width',width);
for(const language of ['id','en','ar','zh','hi','es','fr','ja','ko','pt','ru']){
await page.selectOption('#world-language',language);
const count=await page.evaluate(async language=>{
const localized=!['id','en'].includes(language);let checked=0;
for(const island of Curriculum.islands){
if(localized&&(!island.title[language]||!island.sub[language]))throw Error('Missing island '+language+'/'+island.id);
for(let level=0;level<1;level++){
if(!island.levels[level].title[language])throw Error('Missing level label');
HC_GAME.startLevel(island.id,level);HC_GAME.state.busy=true;
if(document.querySelector('#world-language').getBoundingClientRect().width<=0)throw Error('Hidden language control');
const q=HC_GAME.currentQ();
if(document.querySelector('#task-instruction').textContent!==q.instruction[language])throw Error('Wrong instruction');
if(!await Audio3.speak(q.speak[language]))throw Error('Missing narration route');checked++;
}
}
return checked;
},language);
assert.equal(count,8);
}
// Mid-question language changes must preserve the question and accumulated state.
const preserved=await page.evaluate(()=>{
HC_GAME.startLevel('count',3);HC_GAME.state.taps=2;HC_GAME.state.correct=3;
const q=HC_GAME.currentQ(),answer=q.answer,select=document.querySelector('#world-language');
select.value='ja';select.dispatchEvent(new Event('change',{bubbles:true}));
return q===HC_GAME.currentQ()&&q.answer===answer&&HC_GAME.state.taps===2&&HC_GAME.state.correct===3&&q.instruction.ja===document.querySelector('#task-instruction').textContent;
});assert.equal(preserved,true);
// Returning home must use the most recent world language, not the old home closure.
await page.evaluate(()=>App.openProfiles());
assert.equal(await page.locator('#kabi-guide').getAttribute('lang'),'ja');
await page.evaluate(()=>{App.openMap();const select=document.querySelector('#world-language');select.value='id';select.dispatchEvent(new Event('change',{bubbles:true}));App.openProfiles();});
assert.equal(await page.locator('#kabi-guide').getAttribute('lang'),'id');
if(width===375){
const repeats=await page.evaluate(async()=>{
App.openMap();const original=Audio3.speak;let pending,request;
Audio3.speak=(text,options)=>{request={text,options};return pending=original(text,options);};
let checked=0;
try{for(const island of Curriculum.islands)for(let level=0;level<6;level++){
HC_GAME.startLevel(island.id,level);HC_GAME.state.interacted=true;
const q=HC_GAME.currentQ();document.querySelector('#btn-repeat').click();await pending;
if(request.options?.language!=='id'||request.text!==q.speak.id)throw Error('Indonesian visible question/repeat language mismatch');
if(document.querySelector('#task-instruction').textContent!==q.instruction.id)throw Error('Indonesian display mismatch');
checked++;
}return checked;}finally{Audio3.speak=original;}
});assert.equal(repeats,48);
}
if(width===375){
const actualTouch=await page.evaluate(async()=>{
HC_GAME.startLevel('count',3);HC_GAME.state.interacted=true;
const original=Audio3.speak,requests=[];let pending;
Audio3.speak=(text,options)=>{requests.push(String(text));return pending=original(text,options);};
try{const prop=World.allProps().find(p=>p.userData.pickPayload?.type==='prop');if(!prop)throw Error('No actual count prop');__testWorldPick(prop.userData.pickPayload,prop);await pending;return requests;}finally{Audio3.speak=original;App.openMap();}
});assert.deepEqual(actualTouch,['1'],'actual rendered count interaction must not also start a noun utterance');
}
await page.evaluate(()=>App.openMap());
const preferences=await page.evaluate(()=>JSON.stringify(Store.settings()));
await page.locator('#btn-settings').click();
await page.locator('#btn-voice-diagnostics').click();
assert.equal(await page.locator('#voice-diagnostics').count(),1);
await page.getByRole('button',{name:'1. Rekaman bawaan Indonesia',exact:true}).click();
await page.waitForFunction(()=>JSON.parse(document.querySelector('#voice-diagnostic-report').value).tests.length===1);
await page.getByRole('button',{name:'2. Suara perangkat Indonesia',exact:true}).click();
await page.waitForFunction(()=>JSON.parse(document.querySelector('#voice-diagnostic-report').value).tests.length===2);
const evidence=JSON.parse(await page.locator('#voice-diagnostic-report').inputValue());
assert.equal(evidence.tests[0].playback.source,'explicit');
assert.equal(evidence.tests[1].playback.source,'device-tts');
assert.equal(evidence.tests[1].playback.voice.lang,'id');
assert.ok(!JSON.stringify(evidence).includes('World check'),'report must not include player profile');
await page.locator('#voice-diagnostics').getByRole('button',{name:'Tutup',exact:true}).click();
assert.equal(await page.locator('#voice-diagnostics').count(),0);
assert.equal(await page.evaluate(()=>JSON.stringify(Store.settings())),preferences,'diagnostics cannot change preferences');
assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
assert.deepEqual(errors,[]);await page.close();
}
console.log('world-language-controls-browser-test: visible 11-language selector, 8 islands in 11 languages at 3 widths, localized labels/instructions, narration routing and preserved active question, latest home language and 48 actual Indonesian repeat-button routes, local recording/device comparison and unchanged preferences PASS. Mock speech, not human listening or installed packs.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
