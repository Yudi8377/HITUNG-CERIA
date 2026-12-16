'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--no-sandbox']});
try{const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());const base=process.env.PLATFORM_URL||'http://127.0.0.1:4190';
await page.goto(base+'/?role=school');await page.evaluate(()=>localStorage.clear());await page.reload();
await page.locator('[name=module][value=flash]').uncheck();await page.locator('[name=module][value=cerita]').check();await page.locator('#seats').fill('70');await page.locator('#seats').dispatchEvent('change');await page.locator('#note').fill('<img src=x onerror=alert(1)> uji');
await page.getByRole('button',{name:/Ajukan konfigurasi/}).click();await page.getByText('Menunggu penawaran',{exact:true}).waitFor();
await page.goto(base+'/?role=developer');await page.locator('[data-adjust]').fill('-100000');await page.locator('[data-reason]').fill('Diskon pilot');await page.getByRole('button',{name:'Kirim penawaran',exact:true}).click();await page.getByText('Menunggu sekolah',{exact:true}).waitFor();
await page.goto(base+'/?role=school');await page.getByRole('button',{name:'Setujui penawaran',exact:true}).click();await page.getByText('Siap diaktifkan',{exact:true}).waitFor();
await page.goto(base+'/?role=developer');await page.getByRole('button',{name:'Aktifkan paket demo',exact:true}).click();await page.locator('.badge.active').waitFor();
const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('hc-platform-demo-v1')));assert.deepEqual(state.schools[0].active,['pusat','warna','cerita']);assert.equal(state.schools[0].seats,70);assert.deepEqual(state.schools[1].active,['pusat','menulis']);assert.equal(state.requests[0].quote.adjustment,-100000);assert.equal(await page.locator('#main img').count(),0,'school notes must be escaped');
await page.locator('#filter').selectOption('pending');assert.equal(await page.locator('#request-list .request').count(),0);await page.locator('#filter').selectOption('all');assert.equal(await page.locator('#request-list .request').count(),1);
fs.mkdirSync('.cache/platform',{recursive:true});await page.screenshot({path:'.cache/platform/developer.png',fullPage:true});
await page.goto(base+'/?role=school');await page.locator('#school-select').selectOption('demo-tunas');assert.equal(await page.locator('.request').count(),0);await page.screenshot({path:'.cache/platform/school.png',fullPage:true});
for(const width of [1366,1024,390]){await page.setViewportSize({width,height:900});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,`no page overflow at ${width}`);}
const response=await page.request.get(base+'/../../package.json');assert.equal(response.status(),404,'demo server cannot expose repository');assert.deepEqual(errors,[]);console.log('platform-browser-test: school → quote → consent → activation, tenant demo isolation, escaping, filters, persisted state, 3 viewport widths and restricted static root pass');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
