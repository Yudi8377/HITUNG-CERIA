const { chromium } = require('/home/user/hitung-ceria/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'] });
  const p = await (await b.newContext({ viewport:{width:420,height:900}, hasTouch:true })).newPage();
  const bad=[], errs=[];
  p.on('requestfailed', r=>bad.push(r.url().split('/').pop()));
  p.on('pageerror', e=>errs.push(e.message));
  await p.goto('http://127.0.0.1:8096/app/hijaiyah.html', {waitUntil:'load', timeout:60000});
  await p.waitForTimeout(2200);

  const awal = await p.evaluate(()=>{
    const f = getComputedStyle(document.getElementById('hurufBesar')).fontFamily;
    return { judul: document.title, jumlahHuruf: document.querySelectorAll('.ch').length,
      huruf: document.getElementById('hurufBesar').textContent,
      nama: document.getElementById('namaLatin').textContent,
      arti: document.getElementById('artiKata').textContent,
      fontTerpakai: f,
      lebarHuruf: document.getElementById('hurufBesar').getBoundingClientRect().width };
  });
  console.log('awal:', JSON.stringify(awal));

  // pastikan font Arab benar-benar termuat (bukan fallback)
  const fontOk = await p.evaluate(async ()=>{
    await document.fonts.ready;
    return { naskh: document.fonts.check('700 60px NaskhBundel'), jumlahFont: document.fonts.size };
  });
  console.log('font:', JSON.stringify(fontOk));

  // cek beberapa huruf & badge kata termuat
  const cek = [];
  for (const i of [1, 4, 20, 27]) {
    await p.locator('.ch').nth(i).click();
    await p.waitForTimeout(450);
    cek.push(await p.evaluate(()=>{
      const img=document.getElementById('badgeKata'), g=document.getElementById('gambarObjek');
      return { huruf: document.getElementById('hurufBesar').textContent,
               nama: document.getElementById('namaLatin').textContent,
               badge: img.src.split('/').pop() + ':' + (img.naturalWidth||'GAGAL'),
               gambar: g.src.split('/').pop() + ':' + (g.naturalWidth||'GAGAL') };
    }));
  }
  console.log('contoh huruf:', JSON.stringify(cek, null, 0));

  // uji kuis: klik jawaban benar pada soal pertama
  await p.click('#btnKuis');
  await p.waitForTimeout(800);
  const kuis = await p.evaluate(()=>({
    tampil: document.getElementById('kuisTutup').classList.contains('on'),
    jumlahPilihan: document.querySelectorAll('#pilihHuruf button').length,
    info: document.getElementById('kuisInfo').textContent }));
  console.log('kuis:', JSON.stringify(kuis));

  // jawab semua 5 soal (pilih tombol pertama yang bukan salah)
  let benar = 0;
  for (let s = 0; s < 5; s++) {
    const ada = await p.evaluate(()=>document.querySelectorAll('#pilihHuruf button').length);
    if (!ada) break;
    // ambil jawaban benar: tombol yang hurufnya sama dengan kata arab soal? kita cek lewat huruf besar
    const res = await p.evaluate(async ()=>{
      const soalIndex = [...document.querySelectorAll('.ch')].findIndex(c=>c.classList.contains('now'));
      const btns = [...document.querySelectorAll('#pilihHuruf button')];
      // klik tombol pertama yang belum ditandai; uji logika benar lewat kelas setelah klik
      btns[0].click();
      await new Promise(r=>setTimeout(r,1100));
      return { benar: btns.some(b=>b.classList.contains('benar')),
               lanjut: document.getElementById('kuisInfo').textContent };
    });
    if (res.benar) benar++;
    await p.waitForTimeout(200);
  }
  console.log('kuis dijawab, tombol benar terdeteksi:', benar);

  await p.click('#tabBelajar');
  await p.waitForTimeout(400);
  const akhir = await p.evaluate(()=>({ kuisTertutup: !document.getElementById('kuisTutup').classList.contains('on'),
                                        progresTersimpan: !!localStorage.getItem('hc-hijaiyah-v1') }));
  console.log('akhir:', JSON.stringify(akhir));
  await p.screenshot({ path:'/home/user/hitung-ceria/shots/web/hijaiyah.png', timeout:45000, animations:'disabled' }).catch(()=>console.log('(screenshot lambat)'));
  console.log('gagal dimuat:', bad.length? [...new Set(bad)] : 'tidak ada');
  console.log('errors:', errs.length? errs.slice(0,3) : 'tidak ada');
  await b.close();
})();
