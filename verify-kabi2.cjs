const { chromium } = require('/home/user/hitung-ceria/node_modules/playwright');
(async () => {
  const b = await chromium.launch({
    args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage']
  });
  const p = await (await b.newContext({ viewport: { width: 1180, height: 860 } })).newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));

  await p.goto('http://127.0.0.1:8096/app/index.html', { waitUntil: 'load', timeout: 60000 });
  await p.waitForTimeout(4000);
  await p.evaluate(() => { Store.setCurrent(Store.players()[0].id); App.openMap(); });
  await p.waitForTimeout(1000);
  await p.evaluate(() => App.startLevel('count', 0));
  await p.waitForTimeout(2500);

  const kabi = await p.evaluate(() => {
    let found = null, n = 0;
    World.scene.traverse(o => { if (o.isSprite && o.parent && o.parent.userData.isKabi) { found = o; n++; } });
    return {
      jumlah: n,
      tekstur: found && found.material.map && found.material.map.image ? 'termuat' : 'kosong',
      ukuran: found ? `${found.material.map.image.width}x${found.material.map.image.height}` : null,
      fungsiPose: typeof World.mascotPose
    };
  });
  console.log('maskot Kabi:', JSON.stringify(kabi));

  // uji ganti pose
  const poses = {};
  for (const pose of ['cheer', 'listen', 'oops', 'idle']) {
    poses[pose] = await p.evaluate((ps) => {
      try {
        World.mascotPose(ps);
        let f = null;
        World.scene.traverse(o => { if (o.isSprite && o.parent && o.parent.userData.isKabi) f = o; });
        return f && f.material.map ? f.material.map.image.src.split('/').pop() : 'kosong';
      } catch (e) { return 'ERR ' + e.message; }
    }, pose);
    await p.waitForTimeout(400);
  }
  console.log('ganti pose:', JSON.stringify(poses));

  const icons = {};
  for (const src of ['icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png',
                     'icons/feature-graphic-1024x500.png', 'icons/playstore-512.png', 'icons/favicon-32.png']) {
    icons[src] = await p.evaluate((s) => new Promise(r => {
      const i = new Image();
      i.onload = () => r(i.naturalWidth + 'x' + i.naturalHeight);
      i.onerror = () => r('GAGAL');
      i.src = s;
      setTimeout(() => r('timeout'), 3000);
    }), src);
  }
  console.log('ikon:', JSON.stringify(icons, null, 0));
  console.log('errors:', errs.length ? errs.slice(0, 3) : 'tidak ada');
  await b.close();
})();
