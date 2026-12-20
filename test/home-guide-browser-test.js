/* Run against a built app: HC_TEST_URL defaults to the local preview. */
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||'/tmp/chromium',args:['--no-sandbox']});
 try{
 for(const width of [375,768,1440]){
 const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
 page.setDefaultTimeout(7000);
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{navigator.serviceWorker.register=()=>new Promise(()=>{});});
 await page.goto(process.env.HC_TEST_URL||'http://127.0.0.1:8080/index.html');
 assert.equal(await page.locator('.language-card:visible').count(),11);
 console.log('testing width',width);
 for(const language of ['id','en','ar','zh','hi','es','fr','ja','ko','pt','ru']){
 console.log('language',language);
 await page.locator(`[data-lp-lang="${language}"]`).click();
 assert.equal(await page.locator('#kabi-guide').getAttribute('lang'),language);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.locator('[data-guide-stop]').click();
 assert.equal(await page.evaluate(()=>HCKabiGuide.isSpeaking()),false);
 await page.locator('[data-guide-languages]').click();
 assert.equal(await page.locator('.language-card:visible').count(),11);
 }
 await page.locator('[data-lp-lang="ar"]').click();
 await page.reload();
 assert.equal(await page.locator('#kabi-guide').getAttribute('lang'),'ar');
 await page.locator('[data-guide-languages]').click();
 assert.equal(await page.locator('.language-card:visible').count(),11);
 const result=await page.evaluate(async()=>{
 let finish,reloads=0;HCLearningSpeech.stop=()=>{finish?.(false);finish=null;};
 HCLearningSpeech.speak=()=>new Promise(resolve=>{finish=resolve;});
 const playing=HCKabiGuide.play();
 const deferred=__hcDeferReload(()=>reloads++);
 HCKabiGuide.stop();await playing;
 const stopped=!HCKabiGuide.isSpeaking()&&reloads===1;
 HCLearningSpeech.speak=async(lang,text,options)=>{options.onUnavailable();return false;};
 await HCKabiGuide.play();
 return {deferred,stopped,state:document.querySelector('#kabi-guide').dataset.state,message:document.querySelector('[data-guide-status]').textContent};
 });
 assert.equal(result.deferred,true);assert.equal(result.stopped,true);assert.equal(result.state,'unavailable');assert.ok(result.message.length);
 assert.deepEqual(errors,[]);await page.close();
 }
 console.log('home-guide-browser-test: 11 language routes, saved choice, responsive controls, cancellation, unavailable feedback and deferred update pass at 3 widths. Mock routing, not listening acceptance.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
