const { chromium } = require('/home/user/hitung-ceria/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'] });
  const ctx = await b.newContext({viewport:{width:1360,height:900}});
  const p = await ctx.newPage();
  const errs=[]; p.on('pageerror', e=>errs.push(e.message.slice(0,80)));
  await p.goto('http://127.0.0.1:8096/app/admin-dashboard.html',{waitUntil:'domcontentloaded',timeout:90000});
  await p.waitForTimeout(2200);

  // 1) gembok aktif
  console.log('gembok terlihat:', await p.evaluate(()=>!document.getElementById('gembok').classList.contains('off')));
  // 2) PIN salah
  await p.fill('#pinIn','1111'); await p.click('#formPin button'); await p.waitForTimeout(500);
  console.log('PIN salah ->', await p.textContent('#pinSalah'));
  console.log('masih terkunci:', await p.evaluate(()=>!document.getElementById('gembok').classList.contains('off')));
  // 3) PIN benar
  await p.fill('#pinIn','2468'); await p.click('#formPin button'); await p.waitForTimeout(1200);
  console.log('PIN benar -> terbuka:', await p.evaluate(()=>document.getElementById('gembok').classList.contains('off')));
  console.log('hash tersimpan (bukan teks asli):', await p.evaluate(()=>{
    const a=JSON.parse(localStorage.getItem('hc-admin-auth-v1')); return a.pinHash.slice(0,16)+'… len='+a.pinHash.length; }));

  // 4) salah satu panel baru: laporan
  await p.click('[data-p="laporan"]'); await p.waitForTimeout(700);
  const lap = await p.evaluate(()=>{
    const t=document.getElementById('lapBox').innerText;
    return { ada:t.includes('Laporan Bulanan'), sekolah:(t.match(/Sekolah terdaftar\s+(\d+)/)||[])[1], baris:t.split('\n').length };
  });
  console.log('laporan:', JSON.stringify(lap));
  // CSV
  const csv = await p.evaluate(()=>window.__hcAdmin.S.csvLaporan(window.AdminData.laporanBulan()));
  console.log('csv baris:', csv.split('\n').length, '| contoh:', csv.split('\n')[1]);

  // 5) ganti PIN
  await p.click('[data-p="setelan"]'); await p.waitForTimeout(500);
  await p.fill('#pinLama','2468'); await p.fill('#pinBaru','8642'); await p.click('#btnGantiPin'); await p.waitForTimeout(800);
  console.log('ganti PIN:', await p.textContent('#pinStatus'), '| toast:', await p.textContent('#toast'));
  console.log('PIN baru berlaku:', await p.evaluate(async ()=> window.AdminSync.cekPin('8642')));

  // 6) kunci lalu buka dengan PIN lama (harus gagal)
  await p.click('#btnKunci'); await p.waitForTimeout(400);
  await p.fill('#pinIn','2468'); await p.click('#formPin button'); await p.waitForTimeout(500);
  console.log('PIN lama setelah ganti:', await p.textContent('#pinSalah'));
  await p.fill('#pinIn','8642'); await p.click('#formPin button'); await p.waitForTimeout(900);
  console.log('buka dengan PIN baru:', await p.evaluate(()=>document.getElementById('gembok').classList.contains('off')));

  // 7) Supabase: tanpa kredensial harus gagal dengan pesan jelas
  await p.click('[data-p="setelan"]'); await p.waitForTimeout(400);
  await p.click('#btnSbUji'); await p.waitForTimeout(900);
  console.log('uji tanpa kredensial:', (await p.textContent('#sbStatus')).slice(0,90));
  await p.fill('#sbUrl','https://zwnmvxxeslgebocqkwwv.supabase.co');
  await p.fill('#sbKey','kunci-palsu-uji'); await p.click('#btnSbUji'); await p.waitForTimeout(2500);
  console.log('uji kunci palsu:', (await p.textContent('#sbStatus')).slice(0,110));

  await p.click('[data-p="laporan"]'); await p.waitForTimeout(600);
  await p.screenshot({path:'/home/user/hitung-ceria/shots/web/admin-laporan.png', timeout:60000, animations:'disabled'}).catch(()=>{});
  await p.click('#btnKunci').catch(()=>{});
  await p.waitForTimeout(400);
  await p.screenshot({path:'/home/user/hitung-ceria/shots/web/admin-gembok.png', timeout:60000, animations:'disabled'}).catch(()=>{});
  console.log('errors:', errs.length? errs.slice(0,3):'tidak ada');
  await b.close();
})();
