'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
(async()=>{
const root=path.resolve('www'),server=http.createServer((req,res)=>{let f=path.resolve(root,'.'+new URL(req.url,'http://app').pathname);if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return res.writeHead(404).end();res.setHeader('Content-Type',({'.js':'application/javascript','.html':'text/html','.css':'text/css'})[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox']});
for(const width of [375,1440]){
const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
page.on('pageerror',e=>errors.push(e.message));
await page.addInitScript(()=>{
 window.__speech=[];window.__gains=[];
 const NativeContext=window.AudioContext;
 window.AudioContext=class extends NativeContext{createGain(){const g=super.createGain();window.__gains.push(g);return g;}};
 window.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
 Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
  getVoices:()=>[{lang:'id-ID',name:'Test Indonesia',voiceURI:'test-id'}],
  speak(u){window.__utterance=u;window.__speech.push({text:u.text,volume:u.volume});},cancel(){window.__utterance=null;},addEventListener(){},removeEventListener(){}
 }});
 navigator.serviceWorker.register=()=>new Promise(()=>{});
});
await page.goto('http://127.0.0.1:'+server.address().port+'/index.html');
await page.evaluate(()=>{Store.addPlayer('Story audio check','duck');Store.setSetting('music',true);Store.setSetting('sfx',true);Store.setSetting('voice',true);App.openMap();Audio3.init();Audio3.startMusic();Audio3.resume();});
// A user gesture unlocks/resumes the real WebAudio context.
await page.mouse.click(5,5);
await page.evaluate(()=>Audio3.resume());
const levels=()=>page.evaluate(()=>__gains.slice(0,2).map(g=>g.gain.value));
const focused=async()=>{await page.waitForTimeout(250);const [sfx,music]=await levels();assert.ok(sfx<0.00001,'effects must be silent under story');assert.ok(music<0.00001,'music must be silent under story');};
const restored=async()=>{await page.waitForTimeout(350);const [sfx,music]=await levels();assert.ok(Math.abs(sfx-.32)<.001);assert.ok(Math.abs(music-.075)<.001);};
for(const level of [0,1,4,5]){
 await page.evaluate(level=>HC_GAME.startLevel('story',level),level);
 await page.waitForFunction(()=>Audio3.inspect()?.source==='device-tts'&&Audio3.inspect()?.status==='playing');
 assert.equal(await page.evaluate(()=>Audio3.inspect().text===HC_GAME.currentQ().speak.id),true,'full current story, not a summary');
 assert.equal(await page.evaluate(()=>__utterance.volume),1);await focused();
 await page.locator('#btn-repeat').click();await page.waitForFunction(()=>!!window.__utterance);await focused();
 assert.equal(await page.evaluate(()=>__utterance.text===HCSpeechText.prepare("id",HC_GAME.currentQ().speak.id)),true);
 await page.evaluate(()=>__utterance.onend());await restored();
 await page.locator('#btn-hint').click();await page.waitForFunction(()=>!!window.__utterance);await focused();
 await page.evaluate(()=>Audio3.stopSpeak());await restored();
 // A disabled music preference must stay disabled after narration ends.
 await page.evaluate(()=>{Store.setSetting('music',false);Audio3.applyMusicSetting();});
 await page.locator('#btn-repeat').click();await page.waitForFunction(()=>!!window.__utterance);await focused();
 await page.evaluate(()=>__utterance.onend());await page.waitForTimeout(350);
 assert.ok((await levels())[1]<.00001);
 await page.evaluate(()=>{Store.setSetting('music',true);Audio3.applyMusicSetting();});await restored();
}
assert.deepEqual(errors,[]);await page.close();
}
console.log('story-audio-focus-browser-test: real WebAudio focus/restoration, full story TTS volume=1, automatic/repeat/hint, four levels, disabled music preserved, two widths PASS. Mock device speech, not acoustic acceptance.');
}finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
