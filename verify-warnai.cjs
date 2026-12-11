const { chromium } = require('/home/user/hitung-ceria/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'] });
  const ctx = await b.newContext({ viewport:{width:420,height:860}, hasTouch:true });
  const p = await ctx.newPage();
  const bad=[], errs=[];
  p.on('requestfailed', r=>bad.push(r.url().split('/').pop()));
  p.on('pageerror', e=>errs.push(e.message));
  await p.goto('http://127.0.0.1:8096/app/mewarnai.html', {waitUntil:'load', timeout:60000});
  await p.waitForTimeout(2500);

  const awal = await p.evaluate(()=>({
    judul: document.getElementById('judul').textContent,
    jumlahThumb: document.querySelectorAll('.th').length,
    jumlahWarna: document.querySelectorAll('.sw').length,
    kanvas: (()=>{const c=document.getElementById('cv'); return c.width+'x'+c.height;})()
  }));
  console.log('awal:', JSON.stringify(awal));

  // gambar garis memakai pointer
  const box = await p.locator('#cv').boundingBox();
  await p.mouse.move(box.x+box.width*0.35, box.y+box.height*0.4);
  await p.mouse.down();
  for (let i=0;i<24;i++) await p.mouse.move(box.x+box.width*(0.35+i*0.012), box.y+box.height*(0.4+Math.sin(i/3)*0.05));
  await p.mouse.up();
  await p.waitForTimeout(300);

  // isi warna (flood fill) di tengah
  await p.click('#modeFill');
  await p.mouse.click(box.x+box.width*0.5, box.y+box.height*0.55);
  await p.waitForTimeout(900);

  // apakah ada piksel berwarna?
  const cek = await p.evaluate(()=>{
    const c=document.getElementById('cv'), x=c.getContext('2d');
    const d=x.getImageData(0,0,c.width,c.height).data;
    let berwarna=0, gelap=0;
    for(let i=0;i<d.length;i+=4){
      if(d[i+3]<10) continue;
      if(Math.abs(d[i]-d[i+1])>25 || Math.abs(d[i+1]-d[i+2])>25) berwarna++;
      if(d[i]<90 && d[i+1]<90 && d[i+2]<90) gelap++;
    }
    return { berwarna, gelap, total: c.width*c.height };
  });
  console.log('kanvas:', JSON.stringify(cek));

  // ganti gambar berikutnya
  await p.click('#next');
  await p.waitForTimeout(1200);
  const setelah = await p.evaluate(()=>document.getElementById('judul').textContent);
  console.log('setelah Lanjut:', setelah);

  // ganti warna + sikat
  await p.click('#modeBrush');
  await p.locator('.sw').nth(5).click();
  const warnaAktif = await p.evaluate(()=>document.querySelector('.sw.sel').style.background);
  console.log('warna aktif:', warnaAktif);

  await p.screenshot({ path:'/home/user/hitung-ceria/shots/web/mewarnai.png', timeout:45000, animations:'disabled' }).catch(()=>{});
  console.log('gagal dimuat:', bad.length? [...new Set(bad)] : 'tidak ada');
  console.log('errors:', errs.length? errs.slice(0,3) : 'tidak ada');
  await b.close();
})();
