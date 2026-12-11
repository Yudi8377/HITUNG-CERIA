const { chromium } = require('/home/user/hitung-ceria/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'] });
  const errs=[], bad=[];
  const hasil = [];
  for (const [nama, w, h] of [['desktop',1280,900],['tablet',834,1000],['hp',420,900]]) {
    const p = await (await b.newContext({viewport:{width:w,height:h}, deviceScaleFactor:1})).newPage();
    p.on('pageerror', e=>errs.push(nama+': '+e.message));
    p.on('requestfailed', r=>{ const u=r.url(); if(!u.endsWith('.pdf')) bad.push(u.split('/').pop()+' '+(r.failure()&&r.failure().errorText)); });
    await p.goto('http://127.0.0.1:8096/app/situs.html', {waitUntil:'load', timeout:60000});
    await p.waitForTimeout(1500);
    const info = await p.evaluate(()=>({
      judul: document.title.slice(0,40),
      hero: document.querySelector('.title').textContent.replace(/\s+/g,' ').trim(),
      gambar: [...document.images].map(i=>i.naturalWidth>0?1:0).reduce((a,b)=>a+b,0) + '/' + document.images.length,
      overflowX: document.documentElement.scrollWidth > window.innerWidth + 2,
      tinggi: document.body.scrollHeight,
      cta: document.querySelectorAll('a.cta').length,
      modul: document.querySelectorAll('.mod').length,
      fakta: document.querySelectorAll('.fact').length
    }));
    hasil.push({nama, ...info});
    await p.screenshot({ path:`/home/user/hitung-ceria/shots/web/situs-${nama}.png`, fullPage: nama!=='desktop', timeout:60000 })
      .catch(()=>console.log('  (screenshot '+nama+' lambat)'));
    await p.close();
  }
  console.log(JSON.stringify(hasil, null, 1));
  console.log('gagal:', bad.length? [...new Set(bad)] : 'tidak ada');
  console.log('errors:', errs.length? errs.slice(0,4) : 'tidak ada');
  await b.close();
})();
