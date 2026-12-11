const { chromium } = require('/home/user/hitung-ceria/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ args:['--autoplay-policy=no-user-gesture-required','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'] });
  const p = await (await b.newContext({viewport:{width:420,height:900}, hasTouch:true})).newPage();
  const errs=[], bad=[];
  p.on('pageerror', e=>errs.push(e.message));
  p.on('requestfailed', r=>bad.push(r.url().split('/').pop()));
  // rekam pemutaran audio
  await p.addInitScript(()=>{
    window.__log=[];
    const orig = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function(){ window.__log.push(this.src.split('/').pop()); return orig.apply(this, arguments); };
  });
  await p.goto('http://127.0.0.1:8096/app/hijaiyah.html', {waitUntil:'load', timeout:60000});
  await p.waitForTimeout(1500);
  await p.click('body');                    // interaksi pertama
  await p.waitForTimeout(400);
  await p.click('#btnDengar');
  await p.waitForTimeout(1600);
  await p.locator('.ch').nth(9).click();    // huruf ke-10 (Ra)
  await p.waitForTimeout(1200);
  await p.locator('.ch').nth(27).click();   // huruf ke-28 (Ya)
  await p.waitForTimeout(1200);
  const log = await p.evaluate(()=>window.__log);
  const cek = await p.evaluate(async ()=>{
    const out={};
    for (const f of ['audio/hijaiyah/huruf-01.mp3','audio/hijaiyah/kata-28.mp3']){
      const r = await fetch(f); const buf = await r.arrayBuffer();
      out[f] = r.status+' '+(buf.byteLength/1024).toFixed(1)+'KB';
    }
    return out;
  });
  console.log('audio diputar:', JSON.stringify(log));
  console.log('berkas:', JSON.stringify(cek));
  console.log('gagal:', bad.length? [...new Set(bad)] : 'tidak ada');
  console.log('errors:', errs.length? errs.slice(0,3) : 'tidak ada');
  await b.close();
})();
