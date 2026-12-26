/* ============================================================
   world.js — mesin panggung 3D (Three.js)
   Semua "bentuk peraga" dibuat prosedural: apel, bola, bintang,
   balok angka, bentuk geometri, kartu huruf, maskot kelinci, dst.
   Tidak butuh file model/tekstur eksternal => ringan & offline.
   ============================================================ */
const World = (function(){

  let renderer, scene, camera, clock, raycaster;
  let ground, decoRoot, propRoot, uiRoot, mascotRoot, fxRoot;
  let pickables = [];
  let tickers = [];
  let pickCb = null;
  let mascot = null, mascotTarget = { x: 3.2, z: 2.4 };
  let pointerDown = null, orbit = { down:false, x:0, y:0, camX:0, camY:0 };
  let reduced = false;
  const matCache = new Map();
  let gradientMap = null;

  const PALETTES = {
    sunny:  { ground:0x9be08a, ground2:0x7fd274, sky:0xbfeaff, accent:0xffd166, hill:0x8ad07b, awan:0xffffff, air:0x7fd4ef },
    beach:  { ground:0xffe9a8, ground2:0xf7d97a, sky:0xd6f0ff, accent:0x54c8e8, hill:0xf2de9a, awan:0xffffff, air:0x8fd9f2 },
    forest: { ground:0x9edc8b, ground2:0x79c97a, sky:0xc9eeda, accent:0x5ad1a5, hill:0x74bc74, awan:0xf2fff8, air:0x6fc7a8 },
    sunset: { ground:0xffc7a8, ground2:0xf6b291, sky:0xffe3c9, accent:0xff7b6b, hill:0xf3ae90, awan:0xffe9d8, air:0xffb48a },
    night:  { ground:0x8b9bd6, ground2:0x7686c4, sky:0xd3d9f7, accent:0x9b7bff, hill:0x8090cc, awan:0xdfe4ff, air:0x8f9ee0 },
    /* --- tambahan: dunia baru supaya setiap pulau terasa berbeda --- */
    cave:   { ground:0xb59a86, ground2:0x9c8270, sky:0x2b2438, accent:0xffb066, hill:0x6b5a4e, awan:0x4a3f52, air:0x4fb3c9 },
    river:  { ground:0xa8e0c8, ground2:0x86cfb4, sky:0xcdf0ff, accent:0x2f9fd6, hill:0x76c3a8, awan:0xffffff, air:0x54b8e8 },
    snow:   { ground:0xeaf4ff, ground2:0xd6e8fb, sky:0xdff0ff, accent:0x8fd3f4, hill:0xc9e2f7, awan:0xffffff, air:0xbfe2f5 }
  };

  /* variasi scene tiap level: mengubah langit, kabut, dan kekuatan cahaya
     sehingga 6 level dalam satu pulau TIDAK terlihat sama. */
  const VARIASI = [
    { nama:"pagi",   langit:0.55, kabut:[16,44], cahaya:1.05, matahari:0xfff2cc, tinggi:1.0 },
    { nama:"siang",  langit:0.00, kabut:[26,62], cahaya:1.22, matahari:0xffffff, tinggi:1.0 },
    { nama:"sore",   langit:0.30, kabut:[22,54], cahaya:0.92, matahari:0xffd08a, tinggi:0.72 },
    { nama:"senja",  langit:0.55, kabut:[20,50], cahaya:0.78, matahari:0xff9b6b, tinggi:0.45 },
    { nama:"malam",  langit:0.80, kabut:[14,40], cahaya:0.52, matahari:0xbfd0ff, tinggi:0.30 },
    { nama:"fajar",  langit:0.42, kabut:[24,58], cahaya:1.00, matahari:0xffe0f0, tinggi:0.60 }
  ];


  /* ---------------- util material ---------------- */
  function bandMap(steps){
    steps = steps || 4;
    if (gradientMap && gradientMap.userData.steps === steps) return gradientMap;
    const base = steps <= 3 ? [105, 175, 255] : steps >= 5 ? [110, 150, 190, 220, 255] : [120, 170, 220, 255];
    const data = new Uint8Array(base);
    gradientMap = new THREE.DataTexture(data, base.length, 1, THREE.RedFormat);
    gradientMap.userData = { steps: steps };
    gradientMap.minFilter = THREE.NearestFilter;
    gradientMap.magFilter = THREE.NearestFilter;
    gradientMap.needsUpdate = true;
    return gradientMap;
  }
  function mat(color, opts){
    opts = opts || {};
    const key = color + "|" + JSON.stringify(opts);
    if (matCache.has(key)) return matCache.get(key);
    const m = new THREE.MeshToonMaterial({
      color: color,
      gradientMap: bandMap(opts.bands || 4),
      emissive: new THREE.Color(opts.emissive || 0x000000),
      emissiveIntensity: opts.emissiveIntensity == null ? 1 : opts.emissiveIntensity,
      transparent: !!opts.transparent,
      opacity: opts.opacity == null ? 1 : opts.opacity,
      emissive: opts.emissive || 0x000000,
      emissiveIntensity: opts.emissiveIntensity || 1
    });
    matCache.set(key, m);
    return m;
  }

  function box(w,h,d,color,opts){ return new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat(color,opts)); }

  function roundedTile(w,h,d,r,color,opts){
    const s = new THREE.Shape();
    const x=-w/2, y=-h/2;
    s.moveTo(x+r,y);
    s.lineTo(x+w-r,y); s.quadraticCurveTo(x+w,y,x+w,y+r);
    s.lineTo(x+w,y+h-r); s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    s.lineTo(x+r,y+h); s.quadraticCurveTo(x,y+h,x,y+h-r);
    s.lineTo(x,y+r); s.quadraticCurveTo(x,y,x+r,y);
    const g = new THREE.ExtrudeGeometry(s, {depth:d, bevelEnabled:true, bevelSize:0.03, bevelThickness:0.03, bevelSegments:2, curveSegments:8});
    g.center();
    return new THREE.Mesh(g, mat(color, opts));
  }

  /* ---------------- label huruf/angka sebagai tekstur ---------------- */
  function textTexture(text, opts){
    opts = opts || {};
    const size = 256;
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const x = c.getContext("2d");
    x.clearRect(0,0,size,size);
    x.fillStyle = opts.color || "#ffffff";
    x.textAlign = "center";
    x.textBaseline = "middle";
    let fs = opts.fontSize || (String(text).length > 1 ? 110 : 185);
    x.font = `900 ${fs}px "Baloo 2", Nunito, "Segoe UI", system-ui, sans-serif`;
    // auto-shrink bila teks panjang
    while (x.measureText(String(text)).width > size*0.86 && fs > 40){
      fs -= 8;
      x.font = `900 ${fs}px "Baloo 2", Nunito, "Segoe UI", system-ui, sans-serif`;
    }
    x.lineWidth = 10;
    x.strokeStyle = opts.stroke || "rgba(0,0,0,.22)";
    if (opts.stroke !== false) x.strokeText(String(text), size/2, size/2 + fs*0.04);
    x.fillText(String(text), size/2, size/2 + fs*0.04);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  function textPlane(text, w, h, opts){
    const t = textTexture(text, opts);
    const m = new THREE.MeshBasicMaterial({map:t, transparent:true, depthWrite:false});
    return new THREE.Mesh(new THREE.PlaneGeometry(w,h), m);
  }

  /* ============================================================
     INISIALISASI
     ============================================================ */
  function init(canvas){
    clock = new THREE.Clock();
    raycaster = new THREE.Raycaster();
    renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true, powerPreference:"high-performance"});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    // --- rasa "film animasi": tone mapping ACES + eksposur lembut ---
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;

    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xd8f1ff, 26, 62);

    camera = new THREE.PerspectiveCamera(46, 1, 0.1, 200);
    camera.position.set(0, 5.3, 10.8);
    camera.lookAt(0, 1.35, 0);

    /* --- cahaya --- */
    const hemi = new THREE.HemisphereLight(0xffffff, 0xb5d99a, 1.05);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xfff3d6, 1.45);
    sun.position.set(7, 14, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -14; sun.shadow.camera.right = 14;
    sun.shadow.camera.top = 14; sun.shadow.camera.bottom = -14;
    sun.shadow.bias = -0.0012;
    scene.add(sun); matahari = sun;
    const fill = new THREE.DirectionalLight(0xbfe6ff, 0.45);
    fill.position.set(-8, 6, -6);
    scene.add(fill);

    /* --- rim light hangat + bounce hijau: ciri render film animasi --- */
    const rim = new THREE.DirectionalLight(0xffd9a8, 0.85);
    rim.position.set(-6, 4, -9);
    scene.add(rim);
    const bounce = new THREE.HemisphereLight(0xfff0d0, 0x9be08a, 0.35);
    scene.add(bounce);

    /* --- lantai / pulau --- */
    ground = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(15, 14.2, 1.1, 64), mat(0x9be08a));
    base.position.y = -0.56; base.receiveShadow = true;
    ground.add(base);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(15.05, 15.05, 0.16, 64), mat(0x7fd274));
    ring.position.y = 0.02; ring.receiveShadow = true;
    ground.add(ring);
    scene.add(ground);

    decoRoot = new THREE.Group(); scene.add(decoRoot);
    propRoot = new THREE.Group(); scene.add(propRoot);
    uiRoot = new THREE.Group(); scene.add(uiRoot);
    mascotRoot = new THREE.Group(); scene.add(mascotRoot);
    fxRoot = new THREE.Group(); scene.add(fxRoot);

    preloadTextures();
    mascot = buildMascot();
    mascotRoot.add(mascot);
    placeMascot(3.6, 2.6);

    buildDecor("sunny");
    resize();
    window.addEventListener("resize", resize);
    attachPointer(canvas);
    animate();
    return { scene, camera, renderer };
  }

  function resize(){
    if (!renderer) return;
    const w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w/h;
    // sesuaikan FOV agar objek tetap terlihat di layar potret
    camera.fov = w/h < 0.85 ? 60 : (w/h < 1.3 ? 52 : 46);
    camera.updateProjectionMatrix();
    layoutMascot();
  }

  /* ============================================================
     DEKORASI LINGKUNGAN (pohon, bukit, awan, bunga)
     ============================================================ */
  /* Dekorasi khas tiap dunia — inilah yang membuat "Pulau Angka" berbeda
     dari "Bukit Banding", "Gua Tambah", dan seterusnya. */
  function buildDecor(mood){
    tickers = tickers.filter(t=>!t.decor);
    while (decoRoot.children.length) decoRoot.remove(decoRoot.children[0]);
    const p = PALETTES[mood] || PALETTES.sunny;

    // --- bukit / latar belakang ---
    if (mood === "cave"){
      // dinding gua: lengkung batu, bukan bukit
      for (let i=0;i<7;i++){
        const s2 = 6 + Math.random()*3.5;
        const rock = new THREE.Mesh(new THREE.SphereGeometry(s2, 14, 10), mat(p.hill));
        const a = -1.1 + i*0.36;
        rock.position.set(Math.sin(a)*20, 2 + Math.random()*3, -Math.cos(a)*21 - 2);
        rock.scale.set(1, 1.5, 1);
        decoRoot.add(rock);
      }
      // stalaktit dari atas
      for (let i=0;i<10;i++){
        const h = 1.6 + Math.random()*2.2;
        const st = new THREE.Mesh(new THREE.ConeGeometry(0.35, h, 7), mat(0x8a7462));
        st.position.set(-12 + i*2.6 + Math.random(), 7.5 - h/2, -6 - Math.random()*5);
        st.rotation.x = Math.PI;
        decoRoot.add(st);
      }
      // kristal bercahaya
      for (let i=0;i<12;i++){
        const h = 0.6 + Math.random()*1.1;
        const cr = new THREE.Mesh(new THREE.ConeGeometry(0.22, h, 5), mat(0x7fe3ff, {emissive:0x2e8fbf, emissiveIntensity:0.55}));
        const a = Math.random()*Math.PI*2, r = 7.5 + Math.random()*4;
        cr.position.set(Math.cos(a)*r, h/2, Math.sin(a)*r);
        decoRoot.add(cr);
      }
    } else if (mood === "snow"){
      for (let i=0;i<5;i++){
        const s2 = 5 + Math.random()*4;
        const hill = new THREE.Mesh(new THREE.SphereGeometry(s2, 24, 16), mat(p.hill));
        const a = -0.9 + i*0.46;
        hill.position.set(Math.sin(a)*19, -s2*0.62, -Math.cos(a)*20 - 2);
        decoRoot.add(hill);
      }
      // pohon pinus bersalju
      for (let i=0;i<9;i++){
        const g = new THREE.Group();
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.2,0.28,1.1,7), mat(0x8a6a4a));
        tr.position.y = 0.55; g.add(tr);
        for (let k=0;k<3;k++){
          const cone = new THREE.Mesh(new THREE.ConeGeometry(1.35-k*0.32, 1.15, 8), mat(0x3f7f6a));
          cone.position.y = 1.3 + k*0.72; cone.castShadow = true; g.add(cone);
          const top = new THREE.Mesh(new THREE.ConeGeometry(0.5-k*0.12, 0.35, 8), mat(0xffffff));
          top.position.y = 1.95 + k*0.72; g.add(top);
        }
        const a = Math.random()*Math.PI*2, r = 8.6 + Math.random()*4;
        g.position.set(Math.cos(a)*r, 0, Math.sin(a)*r);
        g.rotation.y = Math.random()*Math.PI;
        decoRoot.add(g);
      }
      // bukit salju kecil (bola salju)
      for (let i=0;i<10;i++){
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.3+Math.random()*0.25, 12, 10), mat(0xffffff));
        const a = Math.random()*Math.PI*2, r = 7 + Math.random()*5;
        b.position.set(Math.cos(a)*r, 0.18, Math.sin(a)*r);
        b.scale.y = 0.7; decoRoot.add(b);
      }
    } else if (mood === "river" || mood === "beach"){
      for (let i=0;i<5;i++){
        const s2 = 5 + Math.random()*4;
        const hill = new THREE.Mesh(new THREE.SphereGeometry(s2, 24, 16), mat(p.hill));
        const a = -0.9 + i*0.46;
        hill.position.set(Math.sin(a)*19, -s2*0.62, -Math.cos(a)*20 - 2);
        decoRoot.add(hill);
      }
      // air: bidang bergelombang
      const air = new THREE.Mesh(new THREE.PlaneGeometry(34, 16, 1, 1), mat(p.air, {transparent:true, opacity:0.72}));
      air.rotation.x = -Math.PI/2; air.position.set(0, 0.06, 11.5);
      decoRoot.add(air);
      tickers.push({decor:true, t:(dt)=>{ air.position.y = 0.06 + Math.sin(Date.now()/900)*0.03; }});
      // batu & alang-alang
      for (let i=0;i<14;i++){
        const a = Math.random()*Math.PI*2, r = 8.2 + Math.random()*4.4;
        if (i % 3 === 0){
          const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4+Math.random()*0.3), mat(0x9aa7b2));
          rock.position.set(Math.cos(a)*r, 0.22, Math.sin(a)*r);
          rock.rotation.set(Math.random(), Math.random(), Math.random());
          rock.castShadow = true; decoRoot.add(rock);
        } else {
          const g = new THREE.Group();
          for (let k=0;k<3;k++){
            const bl = new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,0.8,5), mat(0x5fae7f));
            bl.position.set((k-1)*0.12, 0.4, 0); bl.rotation.z = (k-1)*0.18; g.add(bl);
          }
          g.position.set(Math.cos(a)*r, 0, Math.sin(a)*r);
          decoRoot.add(g);
        }
      }
    } else {
      // dunia biasa (sunny / forest / sunset / night)
      for (let i=0;i<5;i++){
        const s2 = 5 + Math.random()*4;
        const hill = new THREE.Mesh(new THREE.SphereGeometry(s2, 24, 16), mat(p.hill));
        const a = -0.9 + i*0.46;
        hill.position.set(Math.sin(a)*19, -s2*0.62, -Math.cos(a)*20 - 2);
        hill.castShadow = false; hill.receiveShadow = false;
        decoRoot.add(hill);
      }
      const treeSpots = [[-11.5,-3.2],[-9,-8.6],[10.8,-3.6],[9.4,-9.4],[-3.2,-12],[3.6,-12.4],[13.2,1.6],[-12.6,1.2]];
      treeSpots.forEach(([x,z],i)=>{
        const t = buildTree(i%2 ? 0x5fc86a : 0x4fbb60);
        t.position.set(x, 0, z);
        t.rotation.y = Math.random()*Math.PI;
        const s2 = 0.85 + Math.random()*0.4;
        t.scale.setScalar(s2);
        decoRoot.add(t);
      });
      for (let i=0;i<14;i++){
        const a = Math.random()*Math.PI*2, r = 8.4 + Math.random()*4.4;
        const isFlower = Math.random() > 0.55;
        if (isFlower){
          const f = new THREE.Group();
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045,0.045,0.5,6), mat(0x4fbb60));
          stem.position.y = 0.25; f.add(stem);
          const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), mat([0xff7b6b,0xffd166,0x9b7bff,0x4cc3f0][i%4]));
          head.position.y = 0.55; head.scale.y = 0.72; f.add(head);
          f.position.set(Math.cos(a)*r, 0, Math.sin(a)*r);
          decoRoot.add(f);
        } else {
          const b = new THREE.Mesh(new THREE.SphereGeometry(0.35 + Math.random()*0.2, 12, 10), mat(0x63c76f));
          b.position.set(Math.cos(a)*r, 0.16, Math.sin(a)*r);
          b.scale.y = 0.72; b.castShadow = true;
          decoRoot.add(b);
        }
      }
    }

    // --- awan (atau bintang bila malam) ---
    if (mood === "night"){
      for (let i=0;i<40;i++){
        const st = new THREE.Mesh(new THREE.SphereGeometry(0.06 + Math.random()*0.05, 6, 6), mat(0xffffff, {emissive:0xffffff, emissiveIntensity:0.9}));
        st.position.set(-20 + Math.random()*40, 6 + Math.random()*10, -22 - Math.random()*10);
        decoRoot.add(st);
      }
    } else {
      for (let i=0;i<6;i++){
        const c = new THREE.Group();
        for (let j=0;j<4;j++){
          const s2 = 0.9 + Math.random()*0.9;
          const puff = new THREE.Mesh(new THREE.SphereGeometry(s2, 14, 12), mat(p.awan || 0xffffff, {transparent:true, opacity:0.92}));
          puff.position.set(j*1.05 - 1.5, Math.random()*0.35, Math.random()*0.4);
          c.add(puff);
        }
        c.position.set(-16 + i*6.2, 7.5 + Math.random()*2.6, -14 - Math.random()*8);
        decoRoot.add(c);
        const speed = 0.12 + Math.random()*0.1;
        tickers.push({decor:true, t:(dt)=>{ c.position.x += speed*dt; if (c.position.x > 20) c.position.x = -20; }});
      }
    }
  }

  function buildTree(leafColor){
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24,0.34,1.7,8), mat(0xa9743f));
    trunk.position.y = 0.85; trunk.castShadow = true; g.add(trunk);
    const c1 = new THREE.Mesh(new THREE.SphereGeometry(1.25, 18, 14), mat(leafColor));
    c1.position.y = 2.3; c1.castShadow = true; g.add(c1);
    const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.95, 16, 12), mat(leafColor));
    c2.position.set(0.7, 1.95, 0.35); c2.castShadow = true; g.add(c2);
    const c3 = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 12), mat(leafColor));
    c3.position.set(-0.62, 2.05, -0.3); c3.castShadow = true; g.add(c3);
    return g;
  }

  /* ============================================================
     MASKOT: KELINCI "KABI"
     ============================================================ */
  /* ============================================================
     MASKOT KABI — versi 3D Pixar (4 pose), selalu menghadap kamera
     ============================================================ */
  const KABI_POSES = {
    idle:   "kabi-idle-rgba.png",
    cheer:  "kabi-cheer-rgba.png",
    listen: "kabi-listen-rgba.png",
    oops:   "kabi-oops-rgba.png"
  };
  const kabiTex = {};
  let kabiSprite = null, kabiCurrent = "idle";

  function kabiTexture(pose){
    const file = KABI_POSES[pose] || KABI_POSES.idle;
    if (kabiTex[file]) return kabiTex[file];
    if (!texLoader) texLoader = new THREE.TextureLoader();
    const t = texLoader.load(TEX_BASE + file);
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.anisotropy = 4;
    kabiTex[file] = t;
    return t;
  }

  /** Set pose maskot: "idle" | "cheer" | "listen" | "oops" */
  function mascotPose(pose){
    if (!kabiSprite) return;
    const t = kabiTexture(pose);
    if (kabiSprite.material.map !== t){
      kabiSprite.material.map = t;
      kabiSprite.material.needsUpdate = true;
    }
    kabiCurrent = pose;
    // efek kecil supaya terasa hidup
    if (pose === "cheer") mascot.userData.jumpT = 0.6;
    else if (pose === "oops") mascot.userData.shakeT = 0.45;
  }

  function buildMascot(){
    const g = new THREE.Group();
    const H = 2.9;                        // tinggi maskot di dunia 3D
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: kabiTexture("idle"), transparent: true, alphaTest: 0.04,
      depthWrite: false, toneMapped: false
    }));
    const aspect = 0.78;                  // rasio gambar kabi
    sprite.scale.set(H * aspect, H, 1);
    sprite.position.y = H * 0.5;
    g.add(sprite);
    kabiSprite = sprite;

    // bayangan lembut
    const sh = new THREE.Mesh(
      new THREE.CircleGeometry(0.75, 24),
      new THREE.MeshBasicMaterial({ color: 0x2b5a2b, transparent: true, opacity: 0.16, depthWrite: false })
    );
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; sh.scale.set(1, 0.5, 1);
    g.add(sh);

    g.userData.isKabi = true;
    g.userData.baseY = 0;
    return g;
  }

  function placeMascot(x, z){
    if (!mascot) return;
    mascotTarget = {x, z};
    mascot.position.set(x, 0, z);
    mascot.userData.baseY = 0;
    // hadapkan ke kamera
    mascot.rotation.y = Math.atan2(camera.position.x - x, camera.position.z - z) * 0.55;
  }
  function layoutMascot(){
    if (!mascot) return;
    const aspect = window.innerWidth / window.innerHeight;
    const x = aspect < 0.9 ? 2.5 : 3.7;
    const z = aspect < 0.9 ? 3.0 : 2.4;
    mascot.position.x += (x - mascot.position.x) * 0.5;
    mascot.position.z += (z - mascot.position.z) * 0.5;
    mascot.scale.setScalar(aspect < 0.9 ? 0.82 : 1);
  }
  function mascotMood(kind){
    if (!mascot) return;
    if (kind === "cheer"){ mascotPose("cheer"); setTimeout(()=>mascotPose("idle"), 1600); }
    else if (kind === "nod"){ mascotPose("listen"); setTimeout(()=>mascotPose("idle"), 1400); }
    else if (kind === "oops"){ mascotPose("oops"); setTimeout(()=>mascotPose("idle"), 1500); }
    else mascotPose("idle");
  }

  /* ============================================================
     PERAGA (props)
     ============================================================ */
  const PROP_KINDS = ["apple","ball","star","fish","carrot","cookie","balloon","duck"];

  const PROP_COLORS = {
    apple: 0xff5d5d, ball: 0x4cc3f0, star: 0xffd166, fish: 0x9b7bff,
    carrot: 0xff9f43, cookie: 0xd9a066, balloon: 0xff7b6b, duck: 0xffd93d
  };

  function buildProp(kind, colorOverride){
    const g = new THREE.Group();
    const col = colorOverride || PROP_COLORS[kind] || 0xff7b6b;

    if (kind === "apple"){
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 16), mat(col));
      b.scale.set(1, 0.94, 1); b.castShadow = true; g.add(b);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.045,0.22,6), mat(0x8a5a2b));
      stem.position.y = 0.36; g.add(stem);
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), mat(0x63c76f));
      leaf.position.set(0.14,0.4,0); leaf.scale.set(1.4,0.35,0.9); leaf.rotation.z = -0.4; g.add(leaf);
    }
    else if (kind === "ball"){
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.36, 22, 18), mat(col));
      b.castShadow = true; g.add(b);
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.055, 8, 26), mat(0xffffff));
      stripe.rotation.x = Math.PI/2; g.add(stripe);
      const stripe2 = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.04, 8, 26), mat(0xffffff));
      stripe2.rotation.z = Math.PI/2; stripe2.scale.set(1,1,1); g.add(stripe2);
    }
    else if (kind === "star"){
      const shape = new THREE.Shape();
      const spikes = 5, outer = 0.42, inner = 0.19;
      for (let i=0;i<spikes*2;i++){
        const r = i%2 ? inner : outer;
        const a = (i/(spikes*2))*Math.PI*2 - Math.PI/2;
        i ? shape.lineTo(Math.cos(a)*r, Math.sin(a)*r) : shape.moveTo(Math.cos(a)*r, Math.sin(a)*r);
      }
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, {depth:0.16, bevelEnabled:true, bevelSize:0.03, bevelThickness:0.03, bevelSegments:2});
      geo.center();
      const m = new THREE.Mesh(geo, mat(col, {emissive:0x553300, emissiveIntensity:0.25}));
      m.castShadow = true; g.add(m);
    }
    else if (kind === "fish"){
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 16), mat(col));
      body.scale.set(1.35, 0.85, 0.85); body.rotation.y = Math.PI/2; body.castShadow = true; g.add(body);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.34, 4), mat(col));
      tail.rotation.z = -Math.PI/2; tail.position.x = -0.52; g.add(tail);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mat(0x2b2b3a));
      eye.position.set(0.42, 0.11, 0.13); g.add(eye);
    }
    else if (kind === "carrot"){
      const b = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 14), mat(col));
      b.position.y = 0.02; b.rotation.x = Math.PI; b.castShadow = true; g.add(b);
      for (let i=0;i<3;i++){
        const lf = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.34, 6), mat(0x5fc86a));
        lf.position.set((i-1)*0.1, 0.44, 0); lf.rotation.z = (i-1)*0.35; g.add(lf);
      }
    }
    else if (kind === "cookie"){
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.16, 24), mat(col));
      b.rotation.x = Math.PI/2; b.castShadow = true; g.add(b);
      for (let i=0;i<5;i++){
        const chip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), mat(0x5a3a22));
        const a = i/5*Math.PI*2;
        chip.position.set(Math.cos(a)*0.18, Math.sin(a)*0.18, 0.085);
        g.add(chip);
      }
    }
    else if (kind === "balloon"){
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 16), mat(col));
      b.scale.set(1,1.2,1); b.position.y = 0.42; b.castShadow = true; g.add(b);
      const knot = new THREE.Mesh(new THREE.ConeGeometry(0.06,0.1,8), mat(col));
      knot.position.y = 0.06; knot.rotation.x = Math.PI; g.add(knot);
      const str = new THREE.Mesh(new THREE.CylinderGeometry(0.01,0.01,0.5,4), mat(0xffffff));
      str.position.y = -0.2; g.add(str);
    }
    else { // duck
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 16), mat(col));
      b.scale.set(1.1,0.9,1); b.castShadow = true; g.add(b);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14), mat(col));
      head.position.set(0.24, 0.28, 0); g.add(head);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 8), mat(0xff9f43));
      beak.position.set(0.44, 0.26, 0); beak.rotation.z = -Math.PI/2; g.add(beak);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), mat(0x2b2b3a));
      eye.position.set(0.33, 0.35, 0.14); g.add(eye);
    }
    g.userData.kind = kind;
    return g;
  }

  /* ============================================================
     PERAGA REALISTIS (gaya 3D Pixar) — gambar PNG transparan
     Selalu menghadap kamera (billboard) supaya tetap terbaca dari
     sudut mana pun, dan tetap bisa diketuk (raycast).
     ============================================================ */
  // ukuran tampil per jenis (ikan & burung dibuat lebih besar agar terbaca)
  const SPRITE_SIZE = {
    apple:1.15, ball:1.15, star:1.15, fish:1.55, carrot:1.30, cookie:1.10,
    balloon:1.45, duck:1.30, cat:1.20, rabbit:1.20, bird:1.35, butterfly:1.30,
    banana:1.30, orange:1.15, grapes:1.30, flower:1.30, tree:1.45,
    house:1.45, car:1.40, icecream:1.35,
    cherry:1.15, watermelon:1.35, pineapple:1.40, mango:1.15,
    chicken:1.30, elephant:1.45, lion:1.40, turtle:1.35, cow:1.40, sun:1.30,
    moon:1.25, heart:1.10, umbrella:1.35, kite:1.35, shapes:1.25
  };

  const TEX = {};                       // cache tekstur
  const TEX_BASE = "assets3d/";
  const TEX_FILES = {
    apple:"apple-rgba.png", ball:"ball-rgba.png", star:"star-rgba.png", fish:"fish-rgba.png",
    carrot:"carrot-rgba.png", cookie:"cookie-rgba.png", balloon:"balloon-rgba.png",
    duck:"duck-rgba.png", cat:"cat-rgba.png", rabbit:"rabbit-rgba.png",
    /* sapi, kuda, buku, susu dsb. memakai gambar yang sudah ada supaya
       tidak pernah jatuh ke bentuk bola polos */
    cow2:"cow-rgba.png", sapi:"cow-rgba.png", horse:"rabbit-rgba.png",
    kuda:"rabbit-rgba.png", book:"house-rgba.png", buku:"house-rgba.png",
    milk:"cookie-rgba.png", susu:"cookie-rgba.png",
    bird:"bird-rgba.png", butterfly:"butterfly-rgba.png",
    banana:"banana-rgba.png", orange:"orange-rgba.png", grapes:"grapes-rgba.png",
    flower:"flower-rgba.png", tree:"tree-rgba.png", house:"house-rgba.png",
    car:"car-rgba.png", icecream:"icecream-rgba.png",
    cherry:"cherry-rgba.png", watermelon:"watermelon-rgba.png",
    pineapple:"pineapple-rgba.png", mango:"mango-rgba.png",
    chicken:"chicken-rgba.png", elephant:"elephant-rgba.png",
    lion:"lion-rgba.png", turtle:"turtle-rgba.png", cow:"cow-rgba.png",
    sun:"sun-rgba.png", moon:"moon-rgba.png", heart:"heart-rgba.png",
    umbrella:"umbrella-rgba.png", kite:"kite-rgba.png", shapes:"shapes-rgba.png"
  };
  let texLoader = null;

  /** Pramuat semua tekstur peraga agar langsung tampil saat soal muncul */
  function preloadTextures(){
    Object.keys(TEX_FILES).forEach(k => texFor(k));
    Object.keys(KABI_POSES).forEach(p => kabiTexture(p));
  }

  const TEX_GAGAL = {};                 // tekstur yang sempat gagal dimuat
  let preloadUlang = 0;

  function texFor(kind){
    const file = TEX_FILES[kind];
    if (!file) return null;
    if (TEX[kind]) return TEX[kind];
    if (!texLoader) texLoader = new THREE.TextureLoader();
    const t = texLoader.load(TEX_BASE + file, undefined, undefined, () => {
      /* gagal sekali (mis. jaringan putus) -> buang dari cache lalu coba lagi
         maksimal 3 kali; dulu di sini peraga jatuh ke bentuk bola polos selamanya */
      TEX_GAGAL[kind] = (TEX_GAGAL[kind] || 0) + 1;
      delete TEX[kind];
      if (TEX_GAGAL[kind] <= 3 && preloadUlang < 40){
        preloadUlang++;
        setTimeout(() => texFor(kind), 600 * TEX_GAGAL[kind]);
      }
    });
    t.colorSpace = THREE.SRGBColorSpace;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = 4;
    TEX[kind] = t;
    return t;
  }

  /** Bangun peraga realistis: sprite selalu menghadap kamera + bayangan lembut */
  function buildSpriteProp(kind, opts){
    opts = opts || {};
    const g = new THREE.Group();
    const tex = texFor(kind);
    if (!tex){
      // fallback: geometri lama bila aset belum tersedia
      return buildProp(kind, opts.color);
    }
    const base = opts.size || 1;
    const h = base * (SPRITE_SIZE[kind] || 1.15) * 0.92;   // tinggi tampil
    const aspect = (tex.image && tex.image.width) ? (tex.image.width / tex.image.height) : 1;
    const w = h * aspect;

    const material = new THREE.SpriteMaterial({
      map: tex, transparent: true, alphaTest: 0.04, depthWrite: false,
      toneMapped: false                       // warna tetap cerah seperti aslinya
    });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(w, h, 1);
    sprite.position.y = h * 0.5;
    sprite.userData.isSpriteProp = true;
    g.add(sprite);

    // alas bayangan lembut (elips) agar tidak "melayang"
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(w * 0.42, 20),
      new THREE.MeshBasicMaterial({ color: 0x2b5a2b, transparent: true, opacity: 0.16, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.012;
    shadow.scale.set(1, 0.55, 1);
    g.add(shadow);

    // kotak ketuk (tak terlihat) agar raycast tetap kena
    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.92, h * 0.92, 0.25),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.y = h * 0.5;
    g.add(hit);

    g.userData.kind = kind;
    g.userData.sprite = sprite;
    g.userData.baseScale = 1;
    return g;
  }

  function registerPick(obj, payload){
    obj.traverse(o=>{ o.userData.pickPayload = payload; });
    obj.userData.pickPayload = payload;
    pickables.push(obj);
  }
  function clearPicks(){ pickables = []; }

  function clearProps(){
    while (propRoot.children.length){
      const c = propRoot.children[0];
      propRoot.remove(c);
      disposeTree(c);
    }
    clearPicks();
    tickers = tickers.filter(t=>!t.temp);
  }
  function disposeTree(o){
    o.traverse(n=>{
      if (n.geometry) n.geometry.dispose();
      // material di-cache bersama, jangan dibuang
      if (n.material && n.material.map && n.material.__ownTexture) n.material.map.dispose();
    });
  }

  /* tata letak baris objek */
  /* lebar pandang (satuan dunia) pada tinggi/kedalaman tertentu */
  function viewHalfWidth(y, z){
    const dist = camera.position.distanceTo(new THREE.Vector3(0, y == null ? 1 : y, z == null ? 0 : z));
    const hH = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * dist;
    return hH * camera.aspect;
  }

  /* tata letak otomatis: pastikan semua peraga masuk layar (termasuk di HP) */
  function autoFit(items, opts){
    opts = opts || {};
    const y = opts.y == null ? 0.62 : opts.y;
    const z = opts.z == null ? 0 : opts.z;
    const perRow = Math.min(opts.maxPerRow || 5, items.length) || 1;
    const halfW = viewHalfWidth(y, z) * 0.93;
    const itemW = opts.itemW || 1.2;
    let spacing = opts.spacing || 1.15;
    let scaleMul = 1;
    if (perRow > 1){
      const maxSpan = Math.max(0.4, 2*halfW - itemW*0.9);
      if (spacing * (perRow - 1) > maxSpan){
        spacing = maxSpan / (perRow - 1);
        if (spacing < itemW * 0.8) scaleMul = Math.max(0.5, spacing / (itemW * 0.8));
      }
    } else if (itemW > 2*halfW){
      scaleMul = Math.max(0.45, (2*halfW) / itemW);
    }
    items.forEach(it=>{
      if (scaleMul < 1) it.scale.multiplyScalar(scaleMul);
      it.userData.baseScale = it.scale.x;
    });
    layoutRow(items, Object.assign({}, opts, {spacing, y, z}));
    return { spacing, scaleMul };
  }

  function layoutRow(items, opts){
    opts = opts || {};
    // lebar pandang kamera (unit dunia) -> agar peraga tidak terpotong di layar HP
    const aspect = window.innerWidth / window.innerHeight;
    const fitW = (aspect < 0.85 ? 5.4 : aspect < 1.3 ? 7.6 : 9.6) * (opts.fitScale || 1);
    const perRow = Math.min(opts.maxPerRow || 5, items.length);
    let spacing = opts.spacing || 1.15;
    if (perRow > 1 && spacing * (perRow - 1) > fitW * 0.92) spacing = fitW * 0.92 / (perRow - 1);
    const maxPerRow = opts.maxPerRow || 5;
    const y = opts.y == null ? 0.62 : opts.y;
    const z0 = opts.z == null ? 0 : opts.z;
    const rowGap = opts.rowGap || 1.35;
    const n = items.length;
    const rows = Math.ceil(n / maxPerRow);
    items.forEach((it, i)=>{
      const row = Math.floor(i / maxPerRow);
      const inRow = Math.min(maxPerRow, n - row*maxPerRow);
      const col = i % maxPerRow;
      const x = (col - (inRow-1)/2) * spacing;
      it.position.set(x, y, z0 + (rows>1 ? (row - (rows-1)/2) * rowGap : 0));
      it.userData.home = it.position.clone();
    });
  }

  /* ---------------- membuat soal hitung ---------------- */
  function showCounters(kind, n, opts){
    opts = opts || {};
    const items = [];
    for (let i=0;i<n;i++){
      const p = buildSpriteProp(kind, {size: 1.05, color: opts.colors ? opts.colors[i % opts.colors.length] : null});
      p.scale.setScalar(opts.scale || 1.15);
      propRoot.add(p);
      items.push(p);
    }
    autoFit(items, {maxPerRow: opts.maxPerRow || (n > 6 ? 5 : n), spacing: opts.spacing || 1.32, z: opts.z, y: opts.y, itemW: 0.95 * (opts.scale||1.15)});
    items.forEach((p,i)=>{
      p.rotation.y = (Math.random()-0.5)*0.5;
      registerPick(p, {type:"prop", kind, index:i});
      // muncul perlahan
      const baseScale = p.userData.baseScale || opts.scale || 1.15;
      p.userData.t0 = clock.getElapsedTime() + i*0.05;
      p.scale.setScalar(0.001);
      tickers.push({temp:true, t:(dt,t)=>{
        if (t < p.userData.t0) return true;
        const k = Math.min(1, (t - p.userData.t0)/0.3);
        p.scale.setScalar((p.userData.baseScale || baseScale) * (1 - Math.pow(1-k, 3)));
        return k < 1;
      }});
    });
    return items;
  }

  // Comparison objects occupy one camera-facing counting plane. Ground-depth
  // rows hide the rear ducks behind the front ducks in a low camera view.
  function showCompareGroups(kind,groups){
    const cols=2,aspect=window.innerWidth/window.innerHeight;
    const sets=groups.map(count=>showCounters(kind,count,{scale:1,maxPerRow:cols}));
    let width=1,height=1;
    sets.flat().forEach(p=>{
      const sprite=p.userData.sprite,base=p.userData.baseScale||1;
      if(sprite){width=Math.max(width,sprite.scale.x*base);height=Math.max(height,sprite.scale.y*base);}
    });
    const rows=Math.max(...groups.map(n=>Math.ceil(n/cols)));
    const dx=width+0.22,dy=height*1.16+0.22,gap=0.65;
    const groupWidth=width+(cols-1)*dx;
    const availableWidth=aspect<0.9?4.5:6.6;
    const factor=Math.min(1,availableWidth/(groups.length*groupWidth+(groups.length-1)*gap),2.9/(height+(rows-1)*dy));
    sets.forEach((items,gi)=>{
      const cx=(gi-(groups.length-1)/2)*(groupWidth+gap)*factor;
      items.forEach((p,i)=>{
        const row=Math.floor(i/cols),inRow=Math.min(cols,items.length-row*cols);
        p.userData.baseScale*=factor;
        p.position.set(cx+((i%cols)-(inRow-1)/2)*dx*factor,0.48+(rows-1-row)*dy*factor,0);
        p.userData.home.copy(p.position);
        setPick(p,{type:'prop',kind,index:i,groupIndex:gi});
      });
      showBadge(String(gi+1),cx,0.48+(rows-1)*dy*factor+height*factor+0.38,0.12,'#173b54');
    });
    return sets;
  }

  /* ============================================================
     GAMBAR SOAL (dipakai pulau huruf)
     Bila aset 3D tersedia -> pakai sprite realistis.
     Bila tidak -> emoji digambar di kanvas (tetap tajam & bisa diketuk).
     ============================================================ */
  function emojiTexture(emoji, px){
    const size = px || 256;
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const x = c.getContext("2d");
    x.clearRect(0, 0, size, size);
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.font = Math.round(size * 0.74) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    x.fillText(emoji, size / 2, size / 2 + size * 0.03);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  function showPicture(aset, emoji, opts){
    opts = opts || {};
    const g = new THREE.Group();
    const tinggi = opts.size || 1.9;
    let sprite = null;
    const tex = aset ? texFor(aset) : null;
    if (aset && tex){
      const mat = new THREE.SpriteMaterial({map: tex, transparent: true, alphaTest: 0.04, depthWrite: false, toneMapped: false});
      sprite = new THREE.Sprite(mat);
      const aspect = (tex.image && tex.image.width) ? (tex.image.width / tex.image.height) : 1;
      sprite.scale.set(tinggi * aspect, tinggi, 1);
    } else {
      sprite = new THREE.Sprite(new THREE.SpriteMaterial({map: emojiTexture(emoji || "❓"),
        transparent: true, alphaTest: 0.04, depthWrite: false, toneMapped: false}));
      sprite.scale.set(tinggi, tinggi, 1);
    }
    sprite.position.y = tinggi * 0.55;
    g.add(sprite);

    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(tinggi * 0.34, 22),
      new THREE.MeshBasicMaterial({color: 0x2b5a2b, transparent: true, opacity: 0.14, depthWrite: false})
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.012;
    shadow.scale.set(1, 0.55, 1);
    g.add(shadow);

    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(tinggi * 0.9, tinggi * 0.9, 0.25),
      new THREE.MeshBasicMaterial({visible: false})
    );
    hit.position.y = tinggi * 0.55;
    g.add(hit);

    propRoot.add(g);
    g.position.set(opts.x || 0, 0, opts.z == null ? 0.6 : opts.z);
    g.userData.home = g.position.clone();
    g.userData.baseScale = 1;
    registerPick(g, {type: "picture"});
    return g;
  }

  /* ============================================================
     ANIMASI SENTUH (dipakai semua modul)
     hopProp  : peraga melompat ke atas lalu turun = "aku dihitung!"
     pressTile: balok angka/huruf/bentuk tertekan sebentar
     putarProp: peraga berputar setengah lingkaran (umpan balik ringan)
     ============================================================ */
  function dasarRotasi(p){
    if (p.userData.rotAwal == null) p.userData.rotAwal = p.rotation.y;
    return p.userData.rotAwal;
  }
  function hopProp(p, tinggi, ms){
    if (!p) return;
    if (p.userData.sedangHop) return;            // jangan tumpuk animasi
    const home = p.userData.home ? p.userData.home.clone() : p.position.clone();
    const rot0 = dasarRotasi(p);
    const dur = ms || 620;
    const tinggiHop = tinggi == null ? 0.45 : tinggi;
    p.userData.sedangHop = true;
    let acc = 0;
    tickers.push({temp:true, t:(dt, t)=>{
      acc += Math.min(0.05, dt);
      const k = Math.min(1, acc / (dur/1000));
      const loncat = Math.sin(k * Math.PI);
      p.position.y = home.y + loncat * tinggiHop;
      p.rotation.y = rot0 + loncat * 0.7;
      if (k >= 1){
        p.position.y = home.y;
        p.rotation.y = rot0;
        p.userData.sedangHop = false;
        return false;
      }
      return true;
    }});
  }
  function pressTile(obj, ms){
    if (!obj) return;
    const dasar = obj.userData.baseScale || obj.scale.x || 1;
    const dur = (ms || 260) / 1000;
    obj.userData.sedangTekan = true;
    let acc = 0;
    tickers.push({temp:true, t:(dt, t)=>{
      acc += Math.min(0.05, dt);
      const k = Math.min(1, acc / dur);
      const tekan = Math.cos(k * Math.PI);       // 1 -> -1
      obj.scale.setScalar(dasar * (1 - 0.12 * (1 - Math.abs(tekan))));
      if (k >= 1){
        obj.scale.setScalar(dasar);
        obj.userData.sedangTekan = false;
        return false;
      }
      return true;
    }});
  }
  /* getaran kecil pada seluruh peraga (mis. saat kelompok dipilih) */
  function goyang(obj, kuat){
    if (!obj) return;
    const home = obj.userData.home ? obj.userData.home.clone() : obj.position.clone();
    const amp = kuat || 0.16;
    let acc = 0;
    tickers.push({temp:true, t:(dt, t)=>{
      acc += Math.min(0.05, dt);
      const k = Math.min(1, acc / 0.5);
      obj.position.x = home.x + Math.sin(k * Math.PI * 6) * amp * (1 - k);
      if (k >= 1){ obj.position.x = home.x; return false; }
      return true;
    }});
  }

  /* penanda hitung: centang + label angka */
  function markProp(obj, order){
    if (!obj) return;
    obj.userData.marked = true;
    const home = obj.userData.home || obj.position.clone();
    obj.position.y = home.y + 0.16;
    hopProp(obj, 0.38, 560);                     /* benda terlihat melompat saat dihitung */
    obj.userData.label && obj.remove(obj.userData.label);
    if (order){
      const lbl = textPlane(String(order), 0.55, 0.55, {color:"#1d3557", fontSize:170, stroke:"rgba(255,255,255,.9)"});
      lbl.position.set(0, 0.92, 0.2);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({map: lbl.material.map, transparent:true, depthTest:false}));
      s.scale.set(0.62,0.62,1);
      s.position.set(0, 0.98, 0);
      lbl.material.dispose();
      obj.add(s);
      obj.userData.label = s;
    }
  }
  function unmarkProp(obj){
    if (!obj) return;
    obj.userData.marked = false;
    if (obj.userData.home) obj.position.y = obj.userData.home.y;
    if (obj.userData.label){ obj.remove(obj.userData.label); obj.userData.label = null; }
  }

  /* ---------------- balok angka ---------------- */
  function numberTile(n, opts){
    opts = opts || {};
    const g = new THREE.Group();
    const color = opts.color || 0x4cc3f0;
    const tile = roundedTile(1.16, 1.16, 0.28, 0.2, color);
    tile.castShadow = true; g.add(tile);
    const label = textPlane(String(n), 0.92, 0.92, {color:"#ffffff", fontSize:190, stroke:"rgba(0,0,0,.18)"});
    label.position.z = 0.2; g.add(label);
    const back = textPlane(String(n), 0.92, 0.92, {color:"#ffffff", fontSize:190, stroke:"rgba(0,0,0,.18)"});
    back.position.z = -0.2; back.rotation.y = Math.PI; g.add(back);
    g.userData.value = n;
    return g;
  }

  function showNumberChoices(values, opts){
    opts = opts || {};
    const palette = [0x4cc3f0, 0xff7b6b, 0x9b7bff, 0x5ad1a5, 0xffa94d];
    const items = values.map((v,i)=>{
      const t = numberTile(v, {color: opts.single ? 0x4cc3f0 : palette[i%palette.length]});
      t.scale.setScalar(opts.scale || 1.45);
      propRoot.add(t);
      return t;
    });
    autoFit(items, {maxPerRow: opts.maxPerRow || 3, spacing: opts.spacing || (window.innerWidth < window.innerHeight ? 1.75 : 2.1), y: opts.y == null ? 1.35 : opts.y, z: opts.z == null ? 0.6 : opts.z, rowGap: 1.85, itemW: 1.35 * (opts.scale||1)});
    items.forEach((t,i)=>{
      t.userData.t0 = clock.getElapsedTime() + i*0.07;
      t.scale.setScalar(0.001);
      t.rotation.set(-0.12, 0, 0);
      tickers.push({temp:true, t:(dt,tm)=>{
        if (tm < t.userData.t0) return;
        const s = Math.min(1, (tm - t.userData.t0)/0.3);
        const base = (opts.scale || 1.45);
        t.scale.setScalar((t.userData.baseScale||base) * (1 - Math.pow(1-s, 3)));
      }});
      registerPick(t, {type:"number", value: values[i], index:i});
    });
    return items;
  }

  function showNumberLine(values, opts){
    opts = opts || {};
    const items = values.map(v=>{
      const t = numberTile(v, {color:0xffd166});
      t.scale.setScalar(1.05);
      propRoot.add(t);
      return t;
    });
    autoFit(items, {maxPerRow: opts.maxPerRow || 6, spacing: 1.32, y: 1.6, z: 0.6, itemW: 1.2});
    items.forEach((t,i)=> registerPick(t, {type:"number", value: values[i], index:i}));
    return items;
  }

  /* ---------------- bentuk geometri ---------------- */
  const SHAPE_COLORS = { circle:0x4cc3f0, square:0xff7b6b, triangle:0x5ad1a5, rectangle:0x9b7bff, star:0xffd166, heart:0xff8fa3, hexagon:0xffa94d };

  function buildShape(kind, size){
    const s = size || 0.55;
    const col = SHAPE_COLORS[kind] || 0x4cc3f0;
    let m;
    if (kind === "circle"){
      const geo = new THREE.CylinderGeometry(s, s, 0.24, 40);
      geo.rotateX(Math.PI/2);
      m = new THREE.Mesh(geo, mat(col));
    } else if (kind === "square"){
      m = new THREE.Mesh(new THREE.BoxGeometry(s*2, s*2, 0.24), mat(col));
    } else if (kind === "rectangle"){
      m = new THREE.Mesh(new THREE.BoxGeometry(s*2.6, s*1.5, 0.24), mat(col));
    } else if (kind === "triangle" || kind === "hexagon"){
      const sides = kind === "triangle" ? 3 : 6;
      const geo = new THREE.CylinderGeometry(s*1.25, s*1.25, 0.24, sides);
      geo.rotateX(-Math.PI/2); // triangle apex up, consistent with its answer icon
      m = new THREE.Mesh(geo, mat(col));
    } else if (kind === "star"){
      const shape = new THREE.Shape();
      const sp = 5, outer = s*1.3, inner = s*0.58;
      for (let i=0;i<sp*2;i++){
        const r = i%2 ? inner : outer;
        const a = (i/(sp*2))*Math.PI*2 - Math.PI/2;
        i ? shape.lineTo(Math.cos(a)*r, Math.sin(a)*r) : shape.moveTo(Math.cos(a)*r, Math.sin(a)*r);
      }
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, {depth:0.2, bevelEnabled:true, bevelSize:0.02, bevelThickness:0.02, bevelSegments:1});
      geo.center();
      m = new THREE.Mesh(geo, mat(col));
    } else { // heart
      const shape = new THREE.Shape();
      shape.moveTo(0, -0.5);
      shape.bezierCurveTo(0.6, 0.1, 0.35, 0.72, 0, 0.42);
      shape.bezierCurveTo(-0.35, 0.72, -0.6, 0.1, 0, -0.5);
      const geo = new THREE.ExtrudeGeometry(shape, {depth:0.2, bevelEnabled:true, bevelSize:0.02, bevelThickness:0.02, bevelSegments:1});
      geo.center(); geo.scale(s*1.8, s*1.8, 1);
      m = new THREE.Mesh(geo, mat(col));
    }
    m.castShadow = true;
    const g = new THREE.Group(); g.add(m);
    g.userData.shape = kind;
    return g;
  }

  function showShapes(kinds, opts){
    opts = opts || {};
    const items = kinds.map(k=>{
      const g = buildShape(k, opts.size || 0.62);
      propRoot.add(g);
      return g;
    });
    autoFit(items, {maxPerRow: opts.maxPerRow || 4, spacing: opts.spacing || 2.0, y: opts.y == null ? 1.4 : opts.y, z: opts.z == null ? 0.5 : opts.z, rowGap: 1.8, itemW: 1.5 * (opts.size || 0.62) / 0.62});
    items.forEach((g,i)=>{
      const k = kinds[i];
      g.userData.t0 = clock.getElapsedTime() + i*0.06;
      g.rotation.y = -0.25;
      g.scale.setScalar(0.001);
      tickers.push({temp:true, t:(dt,t)=>{
        if (t < g.userData.t0) return;
        const s = Math.min(1,(t-g.userData.t0)/0.3);
        g.scale.setScalar((g.userData.baseScale||1) * (1-Math.pow(1-s,3)));
        g.rotation.y = -0.25 + Math.sin(t*0.9 + i)*0.12;
      }});
      registerPick(g, {type:"shape", shape:k, index:i});
    });
    return items;
  }

  /* ---------------- kartu huruf / kata ---------------- */
  function letterTile(ch, opts){
    opts = opts || {};
    const g = new THREE.Group();
    const tile = roundedTile(1.05, 1.05, 0.24, 0.18, opts.color || 0xffd166);
    tile.castShadow = true; g.add(tile);
    const t1 = textPlane(ch, 0.86, 0.86, {color: opts.textColor || "#1d3557", fontSize:190, stroke:"rgba(255,255,255,.5)"});
    t1.position.z = 0.19; g.add(t1);
    const t2 = textPlane(ch, 0.86, 0.86, {color: opts.textColor || "#1d3557", fontSize:190, stroke:"rgba(255,255,255,.5)"});
    t2.position.z = -0.19; t2.rotation.y = Math.PI; g.add(t2);
    g.userData.char = ch;
    return g;
  }

  function showLetters(letters, opts){
    opts = opts || {};
    const items = letters.map((ch,i)=>{
      const t = letterTile(ch, {color: opts.single ? 0xffd166 : [0xffd166,0x4cc3f0,0xff8fa3,0x5ad1a5,0x9b7bff][i%5]});
      t.scale.setScalar(opts.scale || 1.3);
      propRoot.add(t);
      return t;
    });
    autoFit(items, {maxPerRow: opts.maxPerRow || 4, spacing: opts.spacing || 1.7, y: opts.y == null ? 1.45 : opts.y, z: opts.z == null ? 0.5 : opts.z, rowGap: 1.7, itemW: 1.25 * (opts.scale || 1.3)});
    items.forEach((t,i)=>{
      registerPick(t, {type:"letter", value: letters[i], index:i});
      t.userData.t0 = clock.getElapsedTime() + i*0.06;
      t.scale.setScalar(0.001);
      tickers.push({temp:true, t:(dt,tm)=>{
        if (tm < t.userData.t0) return;
        const s = Math.min(1,(tm-t.userData.t0)/0.3);
        t.scale.setScalar((t.userData.baseScale||opts.scale||1.3)*(1-Math.pow(1-s,3)));
      }});
    });
    return items;
  }

  /* slot kosong untuk menyusun kata */
  function showWordSlots(n, filled){
    const items = [];
    for (let i=0;i<n;i++){
      const g = new THREE.Group();
      const t = roundedTile(0.9, 0.9, 0.12, 0.14, 0xdceaf7);
      g.add(t);
      const q = textPlane("_", 0.6, 0.6, {color:"#a7bcd1", fontSize:190, stroke:false});
      q.position.z = 0.1; q.position.y = -0.16; g.add(q);
      if (filled && filled[i]){
        const p = textPlane(filled[i], 0.7, 0.7, {color:"#1d3557", fontSize:190, stroke:"rgba(255,255,255,.6)"});
        p.position.z = 0.1; g.add(p);
      }
      propRoot.add(g);
      items.push(g);
    }
    autoFit(items, {maxPerRow: n, spacing: 1.05, y: 2.5, z: 0.4, itemW: 1.0});
    return items;
  }

  /* ---------------- visual pola ---------------- */
  function showPatternRow(seq, opts){
    opts = opts || {};
    const items = [];
    seq.forEach((item, i)=>{
      let obj;
      if (!item || item === "?"){
        const g = new THREE.Group();
        const t = roundedTile(0.95, 0.95, 0.1, 0.14, 0xe6eef7, {transparent:true, opacity:0.85});
        g.add(t);
        const q = textPlane("?", 0.72, 0.72, {color:"#173b54", fontSize:190, stroke:false});
        // Tile front includes its bevel (0.05 + 0.03), so 0.07 hid the glyph.
        q.position.z = 0.12;q.material.toneMapped=false;
        q.userData.isPatternQuestionMark=true; g.add(q);
        obj = g;
        obj.userData.isSlot = true;
      } else if (item.shape){
        obj = buildShape(item.shape, 0.34);
      } else {
        obj = buildSpriteProp(item.prop || "ball", {size: 1.15, color: item.color});
        obj.scale.setScalar(0.8);
      }
      propRoot.add(obj);
      items.push(obj);
    });
    /* setiap gambar pola bisa disentuh: bergetar + namanya disebut */
    items.forEach((obj, i2)=>{
      if (obj.userData.isSlot) return;
      const isi = seq[i2];
      registerPick(obj, {type: "pola", shape: isi && isi.shape ? isi.shape : null,
                         kind: isi && isi.prop ? isi.prop : null, index: i2});
    });
    const aspect = window.innerWidth / window.innerHeight;
    // Preserve all six positions on one row, with a gap based on actual
    // geometry/sprite width (fish are deliberately wider than other props).
    const widths=items.map(obj=>new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3()).x);
    const width=Math.max(1,...widths),gap=0.28,spacing=width+gap;
    const available=(aspect<0.85?5.4:aspect<1.3?7.6:9.6)*0.88;
    const scale=Math.min(1,available/(width+Math.max(0,seq.length-1)*spacing));
    items.forEach(obj=>obj.scale.multiplyScalar(scale));
    autoFit(items, {maxPerRow: seq.length, spacing: spacing*scale, y: 1.45, z: 0.5, itemW: width*scale});
    return items;
  }

  /* ---------------- angka pada kubus (dice) ---------------- */
  function showDicePair(a, b){
    const g = new THREE.Group();
    const d1 = die(a); d1.position.x = -0.85; g.add(d1);
    const d2 = die(b); d2.position.x = 0.85; g.add(d2);
    propRoot.add(g);
    g.position.set(0, 2.55, 0.5);
    registerPick(g, {type:"dice"});
    return g;
  }
  function die(n){
    const g = new THREE.Group();
    const cube = roundedTile(1.15, 1.15, 1.15, 0.16, 0xfff6ec);
    cube.rotation.set(0.12, 0.2, 0);
    cube.castShadow = true;
    g.add(cube);
    const p = textPlane(String(n), 0.72, 0.72, {color:"#ff7b6b", fontSize:190, stroke:false});
    p.position.set(0, 0, 0.62); p.rotation.x = 0.0;
    g.add(p);
    return g;
  }

  /* ============================================================
     EFEK
     ============================================================ */
  function sparkleBurst(pos, count){
    count = count || 14;
    const colors = [0xffd166, 0xff7b6b, 0x5ad1a5, 0x4cc3f0, 0x9b7bff];
    for (let i=0;i<count;i++){
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), mat(colors[i%colors.length], {emissive:colors[i%colors.length], emissiveIntensity:0.4}));
      s.position.copy(pos);
      const v = new THREE.Vector3((Math.random()-0.5)*4.5, 2 + Math.random()*3.4, (Math.random()-0.5)*4.5);
      fxRoot.add(s);
      let life = 1.1;
      tickers.push({temp:true, t:(dt)=>{
        life -= dt;
        s.position.addScaledVector(v, dt);
        v.y -= 7*dt;
        s.scale.setScalar(Math.max(0.001, life));
        if (life <= 0){ fxRoot.remove(s); s.geometry.dispose(); }
      }});
    }
  }

  function floatText(text, pos, colorCss){
    const t = textTexture(text, {color: colorCss || "#2ec27e", fontSize:190, stroke:"rgba(255,255,255,.95)"});
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({map:t, transparent:true, depthTest:false}));
    sp.position.copy(pos);
    sp.scale.set(1.6,1.6,1);
    fxRoot.add(sp);
    let life = 1.25;
    tickers.push({temp:true, t:(dt)=>{
      life -= dt;
      sp.position.y += dt*1.3;
      sp.material.opacity = Math.max(0, life);
      if (life <= 0){ fxRoot.remove(sp); t.dispose(); sp.material.dispose(); }
    }});
    return sp;
  }

  /* ============================================================
     INPUT: ketuk objek 3D
     ============================================================ */
  function attachPointer(canvas){
    const ndc = new THREE.Vector2();
    function toNdc(ev){
      const r = canvas.getBoundingClientRect();
      ndc.x = ((ev.clientX - r.left) / r.width) * 2 - 1;
      ndc.y = -((ev.clientY - r.top) / r.height) * 2 + 1;
      return ndc;
    }
    let downAt = 0, moved = 0, startX = 0, startY = 0;

    canvas.addEventListener("pointerdown", (ev)=>{
      pointerDown = ev;
      downAt = performance.now(); moved = 0;
      startX = ev.clientX; startY = ev.clientY;
      orbit.down = true;
      Audio3.resume();
    });
    canvas.addEventListener("pointermove", (ev)=>{
      if (!orbit.down) return;
      const dx = ev.clientX - startX, dy = ev.clientY - startY;
      moved = Math.max(moved, Math.abs(dx) + Math.abs(dy));
      if (moved > 14 && !reduced){
        // geser kamera sedikit (efek 3D)
        orbit.camX = Math.max(-1.6, Math.min(1.6, dx * 0.004));
        orbit.camY = Math.max(-0.8, Math.min(0.8, -dy * 0.003));
      }
    });
    canvas.addEventListener("pointerup", (ev)=>{
      orbit.down = false;
      const dt = performance.now() - downAt;
      if (moved > 18) { return; }              // ini geseran, bukan ketukan
      const hit = pickAt(toNdc(ev));
      if (hit){
        Audio3.sfx.tap();
        const target = hit.object.userData.pickRoot || hit.object;
        sparkleBurst(hit.point, 5);
        if (pickCb) pickCb(target.userData.pickPayload || hit.object.userData.pickPayload, target, hit.point);
      }
    });
    canvas.addEventListener("pointercancel", ()=>{ orbit.down = false; });
  }

  function pickAt(ndc){
    raycaster.setFromCamera(ndc, camera);
    // raycast hanya ke anak-anak propRoot & mascotRoot (lebih murah)
    const targets = [];
    propRoot.traverse(o=>{ if (o.isMesh) targets.push(o); });
    const hits = raycaster.intersectObjects(targets, false);
    if (!hits.length) return null;
    const hit = hits[0];
    // cari grup peraga terluar (bukan mesh anak) agar penanda & animasi konsisten
    let node = hit.object, root = null;
    while (node && node !== scene){
      if (node.userData && node.userData.pickPayload) root = node;
      node = node.parent;
    }
    if (!root) return null;
    hit.object.userData.pickRoot = root;
    return hit;
  }

  /* label melayang (dipakai untuk nomor kelompok) — ikut terhapus saat clearProps */
  function showBadge(text, x, y, z, color){
    const g = new THREE.Group();
    const p = textPlane(text, 0.8, 0.8, {color: color || "#ffffff", fontSize:190, stroke:"rgba(0,0,0,.22)"});
    g.add(p);
    g.position.set(x, y, z);
    propRoot.add(g);
    return g;
  }

  /* semua peraga aktif (untuk fitur bantuan "hitung satu per satu") */
  function allProps(){ return propRoot.children.slice(); }

  /* ubah payload ketukan (mis. menandai kelompok pada soal mengurutkan) */
  function setPick(obj, payload){
    obj.userData.pickPayload = payload;
    obj.traverse(o=>{ o.userData.pickPayload = payload; });
  }

  function onPick(cb){ pickCb = cb; }

  /* ticker tambahan dari game.js (animasi khusus) */
  function addTicker(fn){ tickers.push({temp:true, t:fn}); }

  /* ============================================================
     LOOP
     ============================================================ */
  function animate(){
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.getElapsedTime();

    tickers = tickers.filter(tk=>{
      try{ return tk.t(dt, t) !== false; }catch(e){ return false; }
    });

    // kamera: parallax halus + responsif
    const camTX = orbit.camX * (reduced ? 0 : 1);
    const camTY = 5.3 + orbit.camY * (reduced ? 0 : 1);
    camera.position.x += (camTX - camera.position.x) * 0.06;
    camera.position.y += (camTY - camera.position.y) * 0.06;
    camera.lookAt(0, 1.35, 0);

    renderer.render(scene, camera);
  }

  let moodKini = "sunny", levelKini = 0, matahari = null;

  /** setMood(dunia, level) — level 0..5 memberi variasi langit & cahaya,
      sehingga tiap level dalam satu pulau punya suasana berbeda. */
  function setMood(mood, level){
    const p = PALETTES[mood] || PALETTES.sunny;
    moodKini = mood; levelKini = (typeof level === "number" ? level : 0);
    const v = VARIASI[levelKini % VARIASI.length];
    ground.children.forEach((m,i)=>{
      if (m.isMesh){
        m.material = mat(i === 0 ? p.ground : p.ground2);
      }
    });
    buildDecor(mood);
    // langit & kabut mengikuti dunia + variasi level
    const langit = new THREE.Color(p.sky).lerp(new THREE.Color(0x1b2440), v.langit);
    scene.background = langit;
    if (scene.fog){
      scene.fog.color.copy(langit);
      scene.fog.near = v.kabut[0];
      scene.fog.far = v.kabut[1];
    }
    // kekuatan & warna cahaya utama (pagi → siang → sore → malam)
    if (matahari){
      matahari.intensity = (matahari.userData.dasar || 1.6) * v.cahaya;
      if (matahari.color) matahari.color.setHex(v.matahari);
      const tinggi = (matahari.userData.tinggiDasar || 18) * v.tinggi + 4;
      matahari.position.set(9, tinggi, 11);
    }
    setLangit(v);
  }

  /* hiasan langit khas level: matahari / bulan / bintang jatuh */
  function buatIsiLangit(v){
    const grup = new THREE.Group();
    if (v.nama === "malam"){
      const bulan = new THREE.Mesh(new THREE.SphereGeometry(1.5, 18, 14), mat(0xfdf6d8, {emissive:0xfff3c0, emissiveIntensity:0.35}));
      bulan.position.set(-10, 12, -20); grup.add(bulan);
    } else if (v.nama === "senja" || v.nama === "fajar"){
      const cakra = new THREE.Mesh(new THREE.SphereGeometry(2.1, 20, 16), mat(v.matahari, {emissive:v.matahari, emissiveIntensity:0.5}));
      cakra.position.set(6, 4.2, -21); grup.add(cakra);
    } else {
      const cakra = new THREE.Mesh(new THREE.SphereGeometry(1.6, 18, 14), mat(0xfff3c9, {emissive:0xfff0b8, emissiveIntensity:0.55}));
      cakra.position.set(9, 13, -20); grup.add(cakra);
    }
    return grup;
  }
  let langitGrup = null;
  function setLangit(v){
    if (langitGrup){ scene.remove(langitGrup); langitGrup = null; }
    langitGrup = buatIsiLangit(v);
    scene.add(langitGrup);
  }

  function setReducedMotion(v){
    reduced = !!v;
    if (reduced){ camera.position.x = 0; camera.position.y = 5.3; }
  }

  function resetCamera(){
    orbit.camX = 0; orbit.camY = 0;
  }

  return {
    init, resize, setMood, setReducedMotion,
    clearProps, showCounters, showCompareGroups, markProp, unmarkProp, numberTile, showNumberChoices,
    showNumberLine, showShapes, showLetters, showWordSlots, showPatternRow, showDicePair,
    buildProp, buildShape, letterTile, textPlane,
    sparkleBurst, floatText, onPick, mascotMood, mascotPose, placeMascot, resetCamera,
    showBadge, allProps, setPick, pickables:()=>pickables, addTicker, pickAt, raycaster, propRoot:()=>propRoot,
    hopProp, pressTile, goyang, showPicture, emojiTexture,
    get scene(){ return scene; },
    get camera(){ return camera; },
    propImage:kind=>TEX_FILES[kind]?TEX_BASE+TEX_FILES[kind]:null,
    PROP_KINDS, SHAPE_COLORS, buildSpriteProp, texFor, preloadTextures
  };
})();

/* diekspos agar bisa dipakai dashboard guru & pengujian otomatis */
if (typeof window !== "undefined") window.World = World;
