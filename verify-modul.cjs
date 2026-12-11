const { chromium } = require('/home/user/hitung-ceria/node_modules/playwright');
const URL = 'http://127.0.0.1:8096/app/';
(async () => {
  const b = await chromium.launch({ args:['--autoplay-policy=no-user-gesture-required','--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'] });
  const hasil = {}; const errs = []; const bad = [];
  async function buka(path) {
    const p = await (await b.newContext({viewport:{width:430,height:920}})).newPage();
    p.on('pageerror', e=>errs.push(path+': '+e.message.slice(0,80)));
    p.on('requestfailed', r=>{ const u=r.url(); if(!u.endsWith('.pdf')) bad.push(u.split('/').pop()); });
    await p.goto(URL+path, {waitUntil:'domcontentloaded', timeout:90000});
    await p.waitForTimeout(2200);
    return p;
  }
  // 1) cetak: semua PDF
  let p = await buka('print.html');
  hasil.pdf = await p.evaluate(async ()=>{
    const ls=[...document.querySelectorAll('a')].map(a=>a.getAttribute('href')).filter(h=>h&&h.includes('.pdf'));
    const out=[]; for(const h of ls){ const r=await fetch(h).catch(()=>null);
      out.push(h.split('/').pop()+': '+(r&&r.ok?((await r.arrayBuffer()).byteLength/1024|0)+'KB':'GAGAL')); }
    return out; });
  await p.close();

  // 2) hijaiyah audio
  p = await buka('hijaiyah.html');
  await p.click('body'); await p.waitForTimeout(300);
  await p.click('#btnDengar'); await p.waitForTimeout(1200);
  hasil.hijaiyah = await p.evaluate(async ()=>{
    const r=await fetch('audio/hijaiyah/huruf-01.mp3'), r2=await fetch('audio/hijaiyah/kata-28.mp3');
    return { huruf:(r.ok?((await r.arrayBuffer()).byteLength/1024).toFixed(1)+'KB':'GAGAL'),
             kata:(r2.ok?((await r2.arrayBuffer()).byteLength/1024).toFixed(1)+'KB':'GAGAL'),
             jumlahHuruf: document.querySelectorAll('.ch').length }; });
  await p.close();

  // 3) mewarnai alat
  p = await buka('mewarnai.html');
  await p.locator('.sz').nth(3).click(); await p.waitForTimeout(200);
  const besar = await p.evaluate(()=>window.__hcMewarnai.brush());
  await p.locator('.sz').nth(0).click(); await p.waitForTimeout(200);
  const kecil = await p.evaluate(()=>window.__hcMewarnai.brush());
  hasil.mewarnai = await p.evaluate(()=>({ warna:document.querySelectorAll('.sw').length,
    ukuran:document.querySelectorAll('.sz').length, bebas:!!document.getElementById('warnaBebas') }));
  hasil.mewarnai.kuasBesar=besar; hasil.mewarnai.kuasKecil=kecil;
  await p.close();

  // 4) flashcard
  p = await buka('flashcard.html');
  hasil.flashcard = await p.evaluate(()=>({ bahasa:document.querySelectorAll('#langs button').length,
    papan:document.querySelectorAll('#deck button').length,
    kataAwal:document.querySelector('#front .kata').textContent }));
  await p.close();

  // 5) cerita + video
  p = await buka('story.html');
  hasil.cerita = await p.evaluate(async ()=>{ const r=await fetch('audio/cerita/toba-01.mp3');
    return { jumlah:document.querySelectorAll('.kartu').length,
             audio:(r.ok?((await r.arrayBuffer()).byteLength/1024).toFixed(0)+'KB':'GAGAL') }; });
  await p.locator('.kartu').nth(2).click(); await p.waitForTimeout(600);
  await p.click('#btnNext'); await p.waitForTimeout(750);
  await p.click('#btnNext'); await p.waitForTimeout(750);
  hasil.cerita.setelahDuaHalaman = await p.evaluate(()=>document.querySelector('.kaki')?document.querySelector('.kaki').textContent.replace(/\s+/g,' ').trim():'-');
  await p.click('#btnVideo'); await p.waitForTimeout(700);
  hasil.cerita.video = await p.evaluate(()=>{ const v=document.querySelector('video'); return v? v.src.split('/').pop().slice(0,42):'tidak terbuka'; });
  await p.close();

  console.log(JSON.stringify(hasil,null,1));
  console.log('gagal:', bad.length? [...new Set(bad)].slice(0,5):'tidak ada');
  console.log('errors:', errs.length? errs.slice(0,4):'tidak ada');
  await b.close();
})();
