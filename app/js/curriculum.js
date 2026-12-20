/* ============================================================
   curriculum.js — kurikulum berjenjang TK/PAUD
   8 pulau (strand) x 6 level, tiap level 5 soal.
   Setiap soal punya: mode, adegan 3D, instruksi 2 bahasa, jawaban.
   Menambah materi = tambah level generator di bawah.
   ============================================================ */

/* data A-Z (dibangkitkan) — dipakai pulau huruf */
const ABJAD = (typeof HC_ABJAD !== "undefined") ? HC_ABJAD
  : "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((c, i) => ({
      i, besar: c, kecil: c.toLowerCase(), nama: c.toLowerCase(),
      kata: c, arti: c, aset: "", emoji: "🔤"
    }));

const Items = [
  { kind:"apple",   id:"apel",   en:"apple",   pen:"apples",   emoji:"🍎" },
  { kind:"ball",    id:"bola",   en:"ball",    pen:"balls",    emoji:"⚽" },
  { kind:"star",    id:"bintang",en:"star",    pen:"stars",    emoji:"⭐" },
  { kind:"fish",    id:"ikan",   en:"fish",    pen:"fish",     emoji:"🐟" },
  { kind:"carrot",  id:"wortel", en:"carrot",  pen:"carrots",  emoji:"🥕" },
  { kind:"cookie",  id:"kue",    en:"cookie",  pen:"cookies",  emoji:"🍪" },
  { kind:"balloon", id:"balon",  en:"balloon", pen:"balloons", emoji:"🎈" },
  { kind:"duck",    id:"bebek",  en:"duck",    pen:"ducks",    emoji:"🦆" }
];
const itemByKind = k => Items.find(i => i.kind === k) || Items[0];

const R = (a,b) => a + Math.floor(Math.random()*(b-a+1));
const pick = arr => arr[Math.floor(Math.random()*arr.length)];
const shuffle = arr => {
  const a = arr.slice();
  for (let i=a.length-1;i>0;i--){ const j = Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }
  return a;
};
const bi = (id, en) => ({ id, en });

/* pilihan angka di sekitar jawaban, unik & masuk rentang */
function numberChoices(answer, count, min, max){
  count = count || 3;
  const set = new Set([answer]);
  let guard = 0;
  while (set.size < count && guard++ < 60){
    const delta = R(1, Math.max(2, Math.round(answer*0.6)));
    let v = answer + (Math.random() < 0.5 ? -delta : delta);
    if (v < (min==null?0:min)) v = answer + delta;
    if (v > (max==null?20:max)) v = answer - delta;
    if (v >= (min==null?0:min) && v <= (max==null?20:max) && v !== answer) set.add(v);
  }
  return shuffle([...set]);
}
function letterChoices(answer, count){
  const pool = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
  const set = new Set([answer]);
  while (set.size < count) set.add(pick(pool));
  return shuffle([...set]);
}

/* ---------------- daftar kata untuk literasi ---------------- */
const WORD_BANK = {
  id: [
    { word:"APEL",  kind:"apple",   letters:3 },
    { word:"BOLA",  kind:"ball",    letters:3 },
    { word:"IKAN",  kind:"fish",    letters:3 },
    { word:"KUE",   kind:"cookie",  letters:3 },
    { word:"BEBEK", kind:"duck",    letters:4 },
    { word:"BALON", kind:"balloon", letters:4 },
    { word:"WORTEL",kind:"carrot",  letters:4 },
    { word:"BINTANG",kind:"star",   letters:4 },
    { word:"SAPI",  kind:null,      letters:3 },
    { word:"KUDA",  kind:null,      letters:3 },
    { word:"BUKU",  kind:null,      letters:3 },
    { word:"SUSU",  kind:null,      letters:3 },
    { word:"MEJA",  kind:null,      letters:3 },
    { word:"ROTI",  kind:null,      letters:3 },
    { word:"KAMBING",kind:null,     letters:4 },
    { word:"SEPEDA",kind:null,      letters:4 }
  ],
  en: [
    { word:"CAT",  kind:null,      letters:3 },
    { word:"DOG",  kind:null,      letters:3 },
    { word:"SUN",  kind:null,      letters:3 },
    { word:"BUS",  kind:"ball",     letters:3 },
    { word:"HAT",  kind:null,      letters:3 },
    { word:"CUP",  kind:null,      letters:3 },
    { word:"FISH", kind:"fish",    letters:4 },
    { word:"STAR", kind:"star",    letters:4 },
    { word:"DUCK", kind:"duck",    letters:4 },
    { word:"BALL", kind:"ball",    letters:4 },
    { word:"CAKE", kind:"cookie",  letters:4 },
    { word:"APPLE",kind:"apple",   letters:4 }
  ]
};
function wordsFor(lang, maxLetters){
  const bank = WORD_BANK[lang === "en" ? "en" : "id"];
  return bank.filter(w => !maxLetters || w.word.length <= maxLetters);
}

/* kata berhuruf awal A-Z, lengkap dengan gambar (kosakata tambahan) */
function kataHurufBaru(lang, maxLetters){
  const cocok = KATA_HURUF.filter(k => !maxLetters || k[0].length === maxLetters);
  const dasar = cocok.length ? cocok : KATA_HURUF.filter(k => !maxLetters || k[0].length <= maxLetters);
  const k = pick(dasar.length ? dasar : KATA_HURUF);
  return { word:k[0], kind:k[1] || null, emoji:k[2], arti:k[3] };
}

/* ============================================================
   KOSAKATA TAMBAHAN (grafik huruf pada Pulau Huruf)
   Dipakai untuk level "huruf awal", "besar-kecil", dan "susun kata".
   Huruf yang dipakai tetap huruf yang sudah dipelajari (A-Z).
   ============================================================ */
const KATA_HURUF = [
  /* [kata, gambar 3d, emoji, arti] */
  ["APEL","apple","🍎","apel"], ["BOLA","ball","⚽","bola"], ["CERI","cherry","🍒","buah ceri"],
  ["DELIMA","pomegranate","🍑","buah delima"], ["GAJAH","elephant","🐘","gajah"], ["HATI","heart","❤️","hati"],
  ["IKAN","fish","🐟","ikan"], ["JERUK","orange","🍊","jeruk"], ["KUCING","cat","🐱","kucing"],
  ["MOBIL","car","🚗","mobil"], ["NANAS","pineapple","🍍","nanas"], ["PISANG","banana","🍌","pisang"],
  ["RUMAH","house","🏠","rumah"], ["SAPI","cow","🐄","sapi"], ["TANGAN","hand","✋","tangan"],
  ["WORTEL","carrot","🥕","wortel"], ["BALON","balloon","🎈","balon"], ["BURUNG","bird","🐦","burung"],
  ["BUNGA","flower","🌸","bunga"], ["AWAN","cloud","☁️","awan"], ["KUE","cookie","🍪","kue"],
  ["BEBEK","duck","🦆","bebek"], ["MANGGA","mango","🥭","mangga"], ["BULAN","moon","🌙","bulan"],
  ["KELINCI","rabbit","🐰","kelinci"], ["BINTANG","star","⭐","bintang"], ["POHON","tree","🌳","pohon"],
  ["KURA","turtle","🐢","kura-kura"], ["PAYUNG","umbrella","☂️","payung"], ["SEMANGKA","watermelon","🍉","semangka"],
  ["KATAK","katak","🐸","katak"], ["AMPLOP","amplop","✉️","amplop"], ["SINGA","lion","🦁","singa"],
  ["BERUANG","beruang","🐻","beruang"], ["MATAHARI","sun","☀️","matahari"], ["LAYANGAN","kite","🪁","layangan"],
  ["SUSU","","🥛","susu"], ["BUKU","","📚","buku"], ["ROTI","","🍞","roti"], ["SEPATU","","👟","sepatu"],
  ["TOPI","","🧢","topi"], ["GELAS","","🥤","gelas"], ["PENSIL","","✏️","pensil"], ["KAMBING","","🐐","kambing"],
  ["ULAR","","🐍","ular"], ["ZEBRA","","🦓","zebra"], ["OBOR","","🔥","obor"], ["LAMPU","","💡","lampu"]
];
const kataHurufByWord = w => KATA_HURUF.find(k => k[0] === w);

/* ============================================================
   GENERATOR SOAL PER JENIS
   ============================================================ */
const Q = {
  /* hitung banyak benda */
  count(max, kindsArr){
    const item = itemByKind(pick(kindsArr || Items.map(i=>i.kind)));
    const n = R(1, max);
    return {
      mode:"choice",
      scene:{ t:"counters", kind:item.kind, n },
      skill:"count",
      instruction: bi(`Ada berapa ${item.id}?`, `How many ${item.pen}?`),
      speak: bi(`Ada berapa ${item.id}?`, `How many ${item.pen}?`),
      answer:n,
      choices: numberChoices(n, 3, 1, Math.max(10, max))
    };
  },

  /* ketuk semua benda (menghitung sambil menyentuh) */
  tapAll(max){
    const item = itemByKind(pick(Items.map(i=>i.kind)));
    const n = R(2, max);
    return {
      mode:"tapAll",
      scene:{ t:"counters", kind:item.kind, n },
      skill:"count",
      instruction: bi(`Ketuk semua ${item.id}!`, `Tap all the ${item.pen}!`),
      speak: bi(`Ketuk semua ${item.id}. Satu, dua, tiga!`, `Tap all the ${item.pen}. One, two, three!`),
      answer:n,
      countAloud:true
    };
  },

  /* mengenali lambang bilangan */
  tapNumber(max){
    const n = R(1, max);
    return {
      mode:"choice",
      scene:{ t:"numbers", values: numberChoices(n, 3, 1, max) },
      skill:"count",
      instruction: bi(`Ketuk bilangan ${n}`, `Tap the number ${n}`),
      speak: bi(`Ketuk bilangan ${n}`, `Tap the number ${n}`),
      answer:n
    };
  },

  /* membandingkan dua kelompok benda */
  compareMore(max){
    const item = itemByKind(pick(Items.map(i=>i.kind)));
    let a = R(2, max), b = R(1, max);
    if (a === b) b = a > 1 ? a-1 : a+1;
    if (b > a) [a,b] = [b,a];
    const groups = shuffle([{n:a},{n:b}]);
    const answerIdx = groups.findIndex(g => g.n === a);
    return {
      mode:"choice",
      scene:{ t:"compareGroups", kind:item.kind, groups: groups.map(g=>g.n) },
      skill:"compare",
      instruction: bi(`Ketuk kelompok ${item.id} yang lebih banyak`, `Tap the group with more ${item.pen}`),
      speak: bi(`Mana yang lebih banyak?`, `Which group has more?`),
      answer:answerIdx,
      htmlChoices: true,
      choices: [0,1]
    };
  },

  /* membandingkan dua bilangan */
  compareNum(max){
    let a = R(1, max), b = R(1, max);
    if (a === b) b = a === max ? a-1 : a+1;
    return {
      mode:"choice",
      scene:{ t:"numbers", values: shuffle([a,b]) },
      skill:"compare",
      instruction: bi(`Ketuk bilangan yang lebih besar`, `Tap the bigger number`),
      speak: bi(`Mana bilangan yang lebih besar?`, `Which number is bigger?`),
      answer: Math.max(a,b)
    };
  },

  /* urutkan 3 kelompok dari sedikit ke banyak */
  order(max){
    const item = itemByKind(pick(Items.map(i=>i.kind)));
    const ns = shuffle([...new Set([R(1,max), R(2,max), R(3,max)])]).slice(0,3);
    while (new Set(ns).size < 3){ const v = R(1,max); if (!ns.includes(v)) ns.push(v); }
    const sorted = ns.slice().sort((x,y)=>x-y);
    return {
      mode:"order",
      scene:{ t:"orderGroups", kind:item.kind, groups: ns },
      skill:"compare",
      instruction: bi(`Ketuk dari yang paling sedikit ke paling banyak`, `Tap from fewest to most`),
      speak: bi(`Ketuk kelompok dari yang paling sedikit ke paling banyak`, `Tap from the smallest group to the biggest`),
      answer: sorted,
      groups: ns
    };
  },

  /* penjumlahan */
  add(maxSum, opts){
    opts = opts || {};
    const item = itemByKind(pick(Items.map(i=>i.kind)));
    const a = R(1, Math.max(1, maxSum-1));
    const b = R(1, Math.max(1, maxSum-a));
    const sum = a+b;
    return {
      mode:"choice",
      scene:{ t:"add", kind:item.kind, a, b },
      skill:"add",
      instruction: bi(`Berapa hasil ${a} + ${b}?`, `What is ${a} + ${b}?`),
      speak: bi(`${a} ditambah ${b} sama dengan berapa?`, `${a} plus ${b} equals what?`),
      equation:`${a} + ${b} = ?`,
      answer:sum,
      choices: numberChoices(sum, 3, 1, maxSum+3)
    };
  },

  /* pengurangan */
  sub(max){
    const item = itemByKind(pick(Items.map(i=>i.kind)));
    const a = R(2, max);
    const b = R(1, a-1);
    const rest = a-b;
    return {
      mode:"choice",
      scene:{ t:"sub", kind:item.kind, a, b },
      skill:"sub",
      instruction: bi(`Ada ${a} ${item.id}. ${b} diambil. Berapa sisanya?`,
                     `There are ${a} ${item.pen}. ${b} are taken. How many are left?`),
      speak: bi(`${a} dikurangi ${b} sama dengan berapa?`, `${a} minus ${b} equals what?`),
      equation:`${a} − ${b} = ?`,
      answer:rest,
      choices: numberChoices(rest, 3, 0, max+1)
    };
  },

  /* bilangan yang hilang */
  missingAddend(max){
    const sum = R(4, max);
    const a = R(1, sum-1);
    const b = sum - a;
    return {
      mode:"choice",
      scene:{ t:"counters", kind: itemByKind(pick(Items.map(i=>i.kind))).kind, n: sum },
      skill:"add",
      instruction: bi(`${a} + berapa = ${sum}?`, `${a} + what = ${sum}?`),
      speak: bi(`${a} ditambah berapa sama dengan ${sum}?`, `${a} plus what equals ${sum}?`),
      equation:`${a} + ? = ${sum}`,
      answer:b,
      choices: numberChoices(b, 3, 1, max)
    };
  },

  /* dadu */
  dice(){
    const a = R(1,6), b = R(1,6);
    return {
      mode:"choice",
      scene:{ t:"dice", a, b },
      skill:"add",
      instruction: bi(`Berapa jumlah titik dadunya?`, `How many dots in total?`),
      speak: bi(`Berapa jumlah titik pada kedua dadu?`, `How many dots altogether?`),
      equation:`${a} + ${b} = ?`,
      answer:a+b,
      choices: numberChoices(a+b, 3, 2, 12)
    };
  },

  /* pola */
  pattern(level){
    const shapes = ["circle","square","triangle","star"];
    const useShapes = level >= 1;
    const a = useShapes ? { shape: pick(shapes) } : { prop: pick(Items.map(i=>i.kind)) };
    let b = useShapes ? { shape: pick(shapes.filter(s=>s!==a.shape)) } : { prop: pick(Items.filter(i=>i.kind!==a.prop).map(i=>i.kind)) };
    let c = null;
    if (level >= 3) c = useShapes ? { shape: pick(shapes.filter(s=>s!==a.shape && s!==b.shape)) } : { prop: pick(Items.filter(i=>i.kind!==a.prop && i.kind!==b.prop).map(i=>i.kind)) };

    let unit;
    if (level >= 2 && c){ unit = [a,b,c]; }
    else if (level >= 2){ unit = [a,a,b]; }
    else { unit = [a,b]; }

    const seq = [];
    for (let i=0;i<5;i++) seq.push(unit[i % unit.length]);
    const shown = seq.slice(0,5);
    const answer = unit[shown.length % unit.length];   // elemen berikutnya
    const options = shuffle([answer, ...(useShapes
      ? shapes.filter(s=>!answer.shape || s!==answer.shape).slice(0,2).map(s=>({shape:s}))
      : Items.filter(i=>!answer.prop || i.kind!==answer.prop).slice(0,2).map(i=>({prop:i.kind})))]).slice(0,3);

    return {
      mode:"choice",
      scene:{ t:"pattern", seq: shown, slotAt: 5, options, unit },
      skill:"pattern",
      instruction: bi(`Lanjutkan polanya!`, `Continue the pattern!`),
      speak: bi(`Apa gambar berikutnya?`, `What comes next?`),
      answer,
      options,
      htmlChoices:true
    };
  },

  /* bentuk geometri */
  shape(level){
    const all = ["circle","square","triangle","rectangle","star","hexagon","heart"];
    const pool = level === 0 ? ["circle","square","triangle"]
              : level === 1 ? ["circle","square","triangle","rectangle"]
              : level === 2 ? ["circle","square","triangle","rectangle","star"]
              : all;
    const target = pick(pool);
    const others = shuffle(pool.filter(s=>s!==target)).slice(0, level >= 3 ? 3 : 2);
    const kinds = shuffle([target, ...others]);
    const names = {
      circle:bi("lingkaran","circle"), square:bi("persegi","square"),
      triangle:bi("segitiga","triangle"), rectangle:bi("persegi panjang","rectangle"),
      star:bi("bintang","star"), hexagon:bi("segi enam","hexagon"), heart:bi("hati","heart")
    };
    return {
      mode:"choice",
      scene:{ t:"shapes", kinds },
      skill:"shape",
      instruction: bi(`Ketuk bentuk ${names[target].id}`, `Tap the ${names[target].en}`),
      speak: bi(`Mana bentuk ${names[target].id}?`, `Which one is the ${names[target].en}?`),
      answer:target,
      answerType:"shape"
    };
  },

  /* huruf awal (memakai kosakata tambahan + gambar) */
  firstLetter(lang, maxLetters){
    const w = kataHurufBaru(lang, maxLetters);
    const first = w.word[0];
    return {
      mode:"choice",
      scene:{ t:"wordPicture", word:w.word, kind:w.kind, emoji:w.emoji, arti:w.arti },
      skill:"letter",
      instruction: bi(`Ketuk huruf awal dari kata "${w.word}"`, `Tap the first letter of "${w.word}"`),
      speak: bi(`${w.word}. Huruf apa di awal kata ${w.word}?`, `${w.word}. What is the first letter?`),
      word:w.word,
      answer:first,
      choices: letterChoices(first, 4)
    };
  },

  /* bangun kata */
  buildWord(lang, maxLetters){
    const w = kataHurufBaru(lang, maxLetters);
    const letters = w.word.split("");
    /* pengecoh 2 huruf supaya tidak terlalu mudah */
    const ekstra = shuffle("AEIOUKMNPRSTBGL".split("")).slice(0, 2);
    const shuffled = shuffle(letters.concat(ekstra));
    return {
      mode:"build",
      scene:{ t:"wordbuild", word:w.word, letters:shuffled, kind:w.kind, emoji:w.emoji, arti:w.arti },
      skill:"spelling",
      instruction: bi(`Susun kata "${w.word.toLowerCase()}"`, `Build the word "${w.word.toLowerCase()}"`),
      speak: bi(`${w.word}. Susun hurufnya menjadi ${w.word}.`, `${w.word}. Build the word ${w.word}.`),
      answer:w.word,
      letters:shuffled
    };
  },

  /* pasangan huruf besar <-> kecil (grafik kartu huruf 3D) */
  pairCase(){
    const h = ABJAD[Math.floor(Math.random() * ABJAD.length)];
    const tanyaBesar = Math.random() < 0.5;          // separuh soal minta huruf kecil
    const benar = tanyaBesar ? h.kecil : h.besar;
    const lain = shuffle(ABJAD.filter(x => x.besar !== h.besar)).slice(0, 3)
      .map(x => tanyaBesar ? x.kecil : x.besar);
    const pilihan = shuffle([benar].concat(lain));
    return {
      mode:"choice",
      scene:{ t:"letters", chars: pilihan, target: tanyaBesar ? h.besar : h.kecil,
              jenis: tanyaBesar ? "kecil" : "besar", huruf: h.besar, nama: h.nama },
      skill:"letter",
      instruction: tanyaBesar
        ? bi(`Mana huruf kecil dari "${h.besar}"?`, `Which lowercase letter matches "${h.besar}"?`)
        : bi(`Mana huruf besar dari "${h.kecil}"?`, `Which capital letter matches "${h.kecil}"?`),
      speak: tanyaBesar
        ? bi(`Mana huruf kecil dari huruf besar ${h.nama}?`, `Which lowercase ${h.nama}?`)
        : bi(`Mana huruf besar dari huruf kecil ${h.nama}?`, `Which capital ${h.nama}?`),
      answer: benar,
      answerType:"letter"
    };
  },

  /* huruf besar–kecil (bentuk lama, dipakai bila perlu) */
  upperLower(lang){
    const w = kataHurufBaru(lang, 3);
    const first = w.word[0];
    return {
      mode:"choice",
      scene:{ t:"letters", chars: shuffle([first.toLowerCase(), ...letterChoices(first,3).filter(c=>c!==first).map(c=>c.toLowerCase())]).slice(0,4) },
      skill:"letter",
      instruction: bi(`Ketuk huruf kecil yang sama dengan "${first}"`, `Tap the lowercase letter that matches "${first}"`),
      speak: bi(`Mana huruf kecil dari huruf besar ${first}?`, `Which lowercase letter matches ${first}?`),
      answer:first.toLowerCase(),
      answerType:"letter"
    };
  },

  /* cerita sederhana (soal cerita kontekstual) */
  story(max){
    const item = itemByKind(pick(Items.map(i=>i.kind)));
    const isAdd = Math.random() < 0.5;
    let a = R(2, max), b = R(1, Math.max(1,max-1));
    if (!isAdd && b >= a) b = Math.max(1, a-1);
    const ans = isAdd ? a+b : a-b;
    const name = pick(["Kabi","Nia","Budi","Sari","Dina"]);
    const inst = isAdd
      ? bi(`${name} punya ${a} ${item.id}. Ia diberi ${b} ${item.id} lagi oleh guru. Berapa ${item.id} ${name} sekarang?`,
           `${name} has ${a} ${item.pen}. The teacher gives ${b} more. How many ${item.pen} does ${name} have now?`)
      : bi(`${name} membawa ${a} ${item.id}. Ia membagikan ${b} ${item.id} kepada teman. Berapa sisanya?`,
           `${name} brings ${a} ${item.pen}. ${name} shares ${b}. How many are left?`);
    return {
      mode:"choice",
      scene:{ t: isAdd ? "add" : "sub", kind:item.kind, a, b },
      skill: isAdd ? "add" : "sub",
      story:true,
      instruction: inst,
      speak: inst,
      equation: isAdd ? `${a} + ${b} = ?` : `${a} − ${b} = ?`,
      answer: ans,
      choices: numberChoices(ans, 3, 0, max+4)
    };
  }
};

/* ============================================================
   STRUKTUR PULAU & LEVEL
   ============================================================ */
function lvl(titleId, titleEn, gen, opts){
  return Object.assign({ title:bi(titleId,titleEn), gen, questions:5 }, opts || {});
}

const ISLANDS = [
  {
    id:"count", icon:"🔢", art:"icon-angka",
    title: bi("Pulau Angka","Number Island"),
    sub: bi("Menghitung benda 1–10 & mengenal lambang bilangan","Counting 1–10 & recognizing numerals"),
    color:"linear-gradient(140deg,#5ec8f2,#2f9fd6)",
    mood:"sunny", skills:["count"],
    levels:[
      lvl("Hitung 1–5","Count 1–5", (L,lang)=> Q.count(5)),
      lvl("Hitung 1–9","Count 1–9", ()=> Q.count(9)),
      lvl("Hitung sampai 10","Count to 10", ()=> Q.count(10)),
      lvl("Ketuk semua!","Tap them all!", ()=> Q.tapAll(6)),
      lvl("Kenali bilangan","Recognize numbers", ()=> Q.tapNumber(10)),
      lvl("Hitung & kenali","Count & match", ()=> Math.random()<0.5 ? Q.count(10) : Q.tapNumber(10))
    ]
  },
  {
    id:"compare", icon:"⚖️", art:"icon-banding",
    title: bi("Bukit Banding","Compare Hill"),
    sub: bi("Lebih banyak, lebih sedikit, dan mengurutkan","More, fewer and ordering"),
    color:"linear-gradient(140deg,#8fd68a,#4fae62)",
    mood:"snow", skills:["compare"],
    levels:[
      lvl("Lebih banyak (1–5)","More (1–5)", ()=> Q.compareMore(5)),
      lvl("Bandingkan bilangan","Compare numbers", ()=> Q.compareNum(9)),
      lvl("Lebih banyak (1–9)","More (1–9)", ()=> Q.compareMore(9)),
      lvl("Bilangan 1–20","Numbers 1–20", ()=> Q.compareNum(20)),
      lvl("Urutkan kelompok","Order groups", ()=> Q.order(6)),
      lvl("Campuran","Mixed", ()=> Math.random()<0.5 ? Q.order(6) : Q.compareNum(20))
    ]
  },
  {
    id:"add", icon:"➕", art:"icon-tambah",
    title: bi("Gua Tambah","Addition Cave"),
    sub: bi("Penjumlahan dengan peragaan benda","Addition with concrete objects"),
    color:"linear-gradient(140deg,#ffd166,#eaa72b)",
    mood:"cave", skills:["add"],
    levels:[
      lvl("Tambah sampai 5","Add to 5", ()=> Q.add(5)),
      lvl("Tambah sampai 10","Add to 10", ()=> Q.add(10)),
      lvl("Tambah bilangan","Add numbers", ()=> Q.add(10)),
      lvl("Tambah dadu","Dice addition", ()=> Q.dice()),
      lvl("Tambah sampai 20","Add to 20", ()=> Q.add(20)),
      lvl("Bilangan hilang","Missing number", ()=> Q.missingAddend(10))
    ]
  },
  {
    id:"sub", icon:"➖", art:"icon-kurang",
    title: bi("Sungai Kurang","Subtraction River"),
    sub: bi("Pengurangan dengan benda yang diambil","Subtraction by taking away"),
    color:"linear-gradient(140deg,#7fb8ff,#4a7fe0)",
    mood:"river", skills:["sub"],
    levels:[
      lvl("Kurang sampai 5","Subtract to 5", ()=> Q.sub(5)),
      lvl("Kurang sampai 10","Subtract to 10", ()=> Q.sub(10)),
      lvl("Kurang bilangan","Subtract numbers", ()=> Q.sub(10)),
      lvl("Kurang sampai 20","Subtract to 20", ()=> Q.sub(20)),
      lvl("Campur tambah-kurang","Add & subtract", ()=> Math.random()<0.5 ? Q.add(10) : Q.sub(10)),
      lvl("Tantangan","Challenge", ()=> Math.random()<0.5 ? Q.sub(15) : Q.missingAddend(10))
    ]
  },
  {
    id:"pattern", icon:"🔁", art:"icon-pola",
    title: bi("Hutan Pola","Pattern Forest"),
    sub: bi("Pola berulang & berpikir logis","Repeating patterns & logic"),
    color:"linear-gradient(140deg,#b99bff,#7b5ce0)",
    mood:"forest", skills:["pattern"],
    levels:[
      lvl("Pola AB","Pattern AB", (L)=> Q.pattern(0)),
      lvl("Pola dengan bentuk","Shape patterns", (L)=> Q.pattern(1)),
      lvl("Pola AAB","Pattern AAB", (L)=> Q.pattern(2)),
      lvl("Pola ABC","Pattern ABC", (L)=> Q.pattern(3)),
      lvl("Pola campur","Mixed patterns", (L)=> Q.pattern(Math.random()<0.5?2:3)),
      lvl("Pola mahir","Pattern master", (L)=> Q.pattern(3))
    ]
  },
  {
    id:"shape", icon:"🔺", art:"icon-bentuk",
    title: bi("Kota Bentuk","Shape City"),
    sub: bi("Mengenal bentuk geometri 3D interaktif","Recognizing geometric shapes"),
    color:"linear-gradient(140deg,#ff9a8b,#e4645a)",
    mood:"sunset", skills:["shape"],
    levels:[
      lvl("3 bentuk dasar","3 basic shapes", (L)=> Q.shape(0)),
      lvl("Tambah persegi panjang","Add rectangle", (L)=> Q.shape(1)),
      lvl("Kenali bintang","Find the star", (L)=> Q.shape(2)),
      lvl("Banyak bentuk","Many shapes", (L)=> Q.shape(3)),
      lvl("Cari bentuknya","Find the shape", (L)=> Q.shape(3)),
      lvl("Tantangan bentuk","Shape challenge", (L)=> Q.shape(3))
    ]
  },
  {
    id:"letters", icon:"🔤", art:"icon-huruf",
    title: bi("Pulau Huruf","Letter Island"),
    sub: bi("Huruf awal, huruf besar-kecil, dan menyusun kata","First letters, upper/lower case, spelling"),
    color:"linear-gradient(140deg,#5ad1a5,#2f9c78)",
    mood:"beach", skills:["letter","spelling"],
    levels:[
      lvl("Huruf besar–kecil","Upper & lowercase", (L,lang)=> Q.pairCase()),
      lvl("Huruf awal kata","First letter", (L,lang)=> Q.firstLetter(lang,3)),
      lvl("Huruf awal 4–5 huruf","First letter (4–5)", (L,lang)=> Q.firstLetter(lang,4)),
      lvl("Susun 3–4 huruf","Build 3–4 letters", (L,lang)=> Q.buildWord(lang,4)),
      lvl("Susun 5 huruf","Build 5 letters", (L,lang)=> Q.buildWord(lang,5)),
      lvl("Campuran","Mixed", (L,lang)=> Math.random()<0.5 ? Q.pairCase() : Q.buildWord(lang,5))
    ]
  },
  {
    id:"story", icon:"📖", art:"icon-cerita",
    title: bi("Pasar Cerita","Story Market"),
    sub: bi("Soal cerita sehari-hari: tambah & kurang","Everyday story problems: add & subtract"),
    color:"linear-gradient(140deg,#ffb199,#ef7f6a)",
    mood:"night", skills:["add","sub"],
    levels:[
      lvl("Cerita tambah","Addition stories", ()=> Q.story(5)),
      lvl("Cerita kurang","Subtraction stories", ()=> Q.story(6)),
      lvl("Cerita 1–10","Stories to 10", ()=> Q.story(10)),
      lvl("Cerita 1–15","Stories to 15", ()=> Q.story(15)),
      lvl("Campuran cerita","Mixed stories", ()=> Q.story(12)),
      lvl("Tantangan cerita","Story challenge", ()=> Q.story(18))
    ]
  }
];

const Curriculum = {
  islands: ISLANDS,
  island(id){ return ISLANDS.find(i => i.id === id); },
  level(islandId, idx){
    const isl = this.island(islandId);
    return isl ? isl.levels[idx] : null;
  },
  levelId(islandId, idx){ return `${islandId}-${idx+1}`; },
  makeQuestion(islandId, idx, lang){
    const lv = this.level(islandId, idx);
    if (!lv) return null;
    const q = lv.gen(idx, lang || "id");
    q.islandId = islandId;
    q.levelIndex = idx;
    q.skill = q.skill || (this.island(islandId) || {skills:["count"]}).skills[0];
    if(typeof window!=="undefined" && window.HCWorldNarration)window.HCWorldNarration.localize(q,lang||"id");
    return q;
  },
  totalLevels(){ return ISLANDS.reduce((s,i)=>s+i.levels.length, 0); },
  itemByKind, bi, numberChoices
};

if (typeof window !== "undefined") { window.HCWorldLocales?.decorate(Curriculum); window.Curriculum = Curriculum; }
