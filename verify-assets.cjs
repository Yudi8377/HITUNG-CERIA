const { chromium } = require('/home/user/hitung-ceria/node_modules/playwright');
(async () => {
  const b = await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
  const p = await (await b.newContext({viewport:{width:1180,height:860}})).newPage();
  const bad=[]; p.on('requestfailed', r=>bad.push(r.url().split('/').pop()));
  const errs=[]; p.on('pageerror', e=>errs.push(e.message));
  await p.goto('http://127.0.0.1:8093/app/index.html',{waitUntil:'load'});
  await p.waitForTimeout(2600);
  await p.evaluate(()=>{ Store.setCurrent(Store.players()[0].id); App.openMap(); });
  await p.waitForTimeout(900);
  await p.evaluate(()=>App.startLevel('count',0));
  await p.waitForTimeout(1200);
  // uji semua jenis peraga sekaligus
  const kinds = ['apple','ball','star','fish','carrot','cookie','balloon','duck','cat','rabbit','bird','butterfly','banana','orange','grapes','flower','tree','house','car','icecream'];
  const res = await p.evaluate(async (ks)=>{
    const out = {};
    for (const k of ks){
      World.clearProps();
      World.showCounters(k, 2, {});
      await new Promise(r=>setTimeout(r,420));
      let ok=0, total=0;
      World.propRoot().traverse(o=>{ if(o.isSprite){ total++; const m=o.material.map; if(m && m.image) ok++; }});
      out[k] = `${ok}/${total}`;
    }
    return out;
  }, kinds);
  const badOnes = Object.entries(res).filter(([k,v])=>!v.startsWith(v.split('/')[1]+'/') || v.split('/')[0]!==v.split('/')[1]);
  console.log('peraga 3D (tekstur termuat/total):');
  Object.entries(res).forEach(([k,v])=>console.log(`   ${k.padEnd(12)} ${v}`));
  await p.evaluate(()=>{ World.clearProps(); World.showCounters("butterfly",3,{}); });
  await p.waitForTimeout(1200);
  await p.screenshot({path:'/home/user/hitung-ceria/shots/web/peraga-baru.png'});
  await p.evaluate(()=>{ World.clearProps(); World.showCounters("fish",4,{}); });
  await p.waitForTimeout(1000);
  await p.screenshot({path:'/home/user/hitung-ceria/shots/web/pulau-angka-ikan.png'});
  // flashcard semua dek
  await p.goto('http://127.0.0.1:8093/app/flashcard.html',{waitUntil:'load'});
  await p.waitForTimeout(700);
  const fc = await p.evaluate(async ()=>{
    const res=[];
    const names=[...document.querySelectorAll('#deck button')].map(b=>b.textContent.trim());
    for (let d=0; d<names.length; d++){
      document.querySelectorAll('#deck button')[d].click();
      await new Promise(r=>setTimeout(r,200));
      let withImg=0, total=0, natural=[];
      for (let i=0;i<14;i++){
        total++;
        const im = document.querySelector('#front img');
        if (im){ withImg++; if (im.naturalWidth) natural.push(im.getAttribute('src')); }
        document.getElementById('next').click();
        await new Promise(r=>setTimeout(r,60));
      }
      res.push({dek:names[d], total, denganGambar:withImg, contoh:[...new Set(natural)].slice(0,2)});
    }
    return res;
  });
  console.log('flashcard per dek:', JSON.stringify(fc));
  console.log('gambar gagal:', bad.length ? [...new Set(bad)] : 'tidak ada');
  console.log('errors:', errs.length ? errs.slice(0,3) : 'tidak ada');
  await b.close();
})();
