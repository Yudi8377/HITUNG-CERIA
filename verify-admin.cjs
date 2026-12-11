const { chromium } = require('/home/user/hitung-ceria/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'] });
  const ctx = await b.newContext({viewport:{width:1360,height:900}});
  const p = await ctx.newPage();
  const errs=[]; p.on('pageerror', e=>errs.push(e.message.slice(0,90)));
  await p.goto('http://127.0.0.1:8096/app/admin-dashboard.html', {waitUntil:'domcontentloaded', timeout:90000});
  await p.waitForTimeout(2500);

  const awal = await p.evaluate(()=>({
    judul: document.getElementById('judul').textContent,
    menu: [...document.querySelectorAll('.nav a')].map(a=>a.textContent.trim()),
    kpi: [...document.querySelectorAll('#kpiBox .k b')].map(b=>b.textContent),
    agen: document.querySelectorAll('.ag').length
  }));
  console.log('awal:', JSON.stringify(awal));

  // jalankan semua agen
  await p.click('#btnJalankan');
  await p.waitForTimeout(2500);
  const ai = await p.evaluate(()=>{
    const db = JSON.parse(localStorage.getItem('hc-admin-v1'));
    return { diagnosa: db.ai.diagnosa.skor, mutu: db.ai.kualitas.skor,
             tiketDijawab: db.tiket.filter(t=>t.status==='terjawab-ai').length,
             laporan: db.ai.laporan.ringkas.slice(0,80),
             penjualan: db.ai.penjualan.jumlah, log: (document.getElementById('logBox').textContent||'').split('\n').slice(0,2) };
  });
  console.log('setelah agen:', JSON.stringify(ai));

  // CRM: tambah sekolah
  await p.click('[data-p="crm"]'); await p.waitForTimeout(500);
  await p.fill('#fNama','TK Uji Coba'); await p.fill('#fKota','Mojokerto');
  await p.fill('#fKontak','Bu Test'); await p.selectOption('#fTahap','aktif');
  await p.click('#fSimpan'); await p.waitForTimeout(700);
  const crm = await p.evaluate(()=>{
    const db=JSON.parse(localStorage.getItem('hc-admin-v1'));
    return { jumlah: db.sekolah.length, baru: db.sekolah.some(s=>s.nama==='TK Uji Coba'), auditBaru: db.audit[0].detail };
  });
  console.log('CRM tambah:', JSON.stringify(crm));

  // CMS: pengumuman
  await p.click('[data-p="cms"]'); await p.waitForTimeout(400);
  await p.fill('#pgTeks','Modul baru: 17 cerita rakyat');
  await p.click('#pgSimpan'); await p.waitForTimeout(600);
  const cms = await p.evaluate(()=>{
    const db=JSON.parse(localStorage.getItem('hc-admin-v1'));
    return { pengumuman: db.cms.pengumuman.length, teks: db.cms.pengumuman[0].teks };
  });
  console.log('CMS:', JSON.stringify(cms));

  // paket: ubah harga
  await p.click('[data-p="paket"]'); await p.waitForTimeout(500);
  await p.fill('[data-harga="pro"]','5000000'); await p.dispatchEvent('[data-harga="pro"]','change');
  await p.waitForTimeout(500);
  const paket = await p.evaluate(()=>JSON.parse(localStorage.getItem('hc-admin-v1')).paket.find(p=>p.id==='pro').harga);
  console.log('harga Pro baru:', paket);

  // chat 24/7
  await p.click('[data-p="chat"]'); await p.waitForTimeout(400);
  await p.fill('#chatIn','Suara hijaiyah tidak keluar di tablet'); await p.click('#chatKirim');
  await p.waitForTimeout(700);
  const chat = await p.evaluate(()=>({ pesan: document.querySelectorAll('.msg').length,
    jawaban: (document.querySelectorAll('.msg.ai')[document.querySelectorAll('.msg.ai').length-1]||{}).textContent?.slice(0,80) }));
  console.log('chat:', JSON.stringify(chat));

  // tambalan
  await p.click('[data-p="tambalan"]'); await p.waitForTimeout(400);
  await p.click('#btnGalatContoh'); await p.waitForTimeout(300);
  await p.click('#btnAnalisa'); await p.waitForTimeout(600);
  const tambalan = await p.evaluate(()=>document.getElementById('tambalanBox').textContent.slice(0,110));
  console.log('tambalan:', tambalan.replace(/\n/g,' | '));

  // semua panel bisa dibuka
  const panels={};
  for (const id of ['ringkas','cms','crm','paket','tiket','ai','tambalan','chat','audit','setelan']) {
    await p.click(`[data-p="${id}"]`); await p.waitForTimeout(220);
    panels[id] = await p.evaluate((i)=>document.getElementById('p-'+i).classList.contains('on'), id);
  }
  console.log('panel terbuka:', JSON.stringify(panels));
  await p.click('[data-p="ringkas"]'); await p.waitForTimeout(600);
  await p.screenshot({path:'/home/user/hitung-ceria/shots/web/admin-ringkas.png', fullPage:false, timeout:60000, animations:'disabled'}).catch(()=>{});
  await p.click('[data-p="ai"]'); await p.waitForTimeout(500);
  await p.screenshot({path:'/home/user/hitung-ceria/shots/web/admin-ai.png', timeout:60000, animations:'disabled'}).catch(()=>{});
  console.log('errors:', errs.length? errs.slice(0,4):'tidak ada');
  await b.close();
})();
