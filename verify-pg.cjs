const { chromium } = require('/home/user/hitung-ceria/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'] });
  const ctx = await b.newContext({viewport:{width:430,height:920}});
  const p = await ctx.newPage();
  const errs=[]; p.on('pageerror', e=>errs.push(e.message.slice(0,70)));
  // siapkan pengumuman via localStorage
  await p.goto('http://127.0.0.1:8096/app/index.html',{waitUntil:'domcontentloaded',timeout:90000});
  await p.evaluate(()=>{
    const d = JSON.parse(localStorage.getItem('hc-admin-v1') || 'null');
    const base = d || { meta:{versi:1,dibuat:new Date().toISOString(),sumber:'uji'}, kpi:{}, sekolah:[], paket:[], langganan:[], tiket:[],
      cms:{pengumuman:[], cerita:[], flashcard:{}, mewarnai:{}, print:{}}, audit:[], ai:{temuan:[]}, error:[] };
    base.cms = base.cms || {}; base.cms.pengumuman = [{id:'pg-uji', teks:'Uji pengumuman dari dashboard admin', aktif:true, mulai:null, akhir:null}];
    localStorage.setItem('hc-admin-v1', JSON.stringify(base));
  });
  await p.reload({waitUntil:'domcontentloaded', timeout:90000});
  await p.waitForTimeout(6000);
  const ada = await p.evaluate(()=>{
    const el=[...document.querySelectorAll('div')].find(d=>d.textContent.includes('Uji pengumuman dari dashboard admin') && d.style.position==='fixed');
    return el ? el.textContent.slice(0,60) : 'tidak tampil';
  });
  console.log('pengumuman di aplikasi anak:', ada);
  console.log('errors:', errs.length? errs.slice(0,2):'tidak ada');
  await b.close();
})();
