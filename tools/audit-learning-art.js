/* Reproducible coverage inventory: distinguish new illustrations from legacy assets. */
const fs = require('node:fs');
const vm = require('node:vm');
const context = vm.createContext({});
for (const file of ['learning-language.js','kosakata-arab.js','kosakata-kerja-11.js'])
  vm.runInContext(fs.readFileSync('app/js/'+file,'utf8'),context);
const nouns = vm.runInContext('HC_KOSAKATA',context);
const verbs = vm.runInContext('HC_KERJA_11',context);
const art = context.HCLearningLanguage;
const exists = source => source && fs.existsSync('app/'+source);
const newNouns = nouns.filter(row => Object.hasOwn(art.ARTWORK.benda,row[0]) && exists(art.artwork(row[0],'benda')));
const legacy = nouns.filter(row => !Object.hasOwn(art.ARTWORK.benda,row[0]) && exists(art.artwork(row[0],'benda',row[5])));
const pending = nouns.filter(row => !exists(art.artwork(row[0],'benda',row[5])));
const pendingVerbs = verbs.filter(row => !exists(art.artwork(row.k,'kerja')));
const coloring = ['apel','ikan','kucing','kelinci','bebek','kupu','gajah','singa','mobil','rumah','bunga','payung'];
const validColoring = coloring.filter(name => fs.existsSync(`app/coloring/sketsa-${name}.png`));
const complete = newNouns.length === 115 && !pendingVerbs.length && validColoring.length === 12;
const report = `# Audit gambar aktivitas

Status cakupan aset yang diminta: ${complete ? 'LENGKAP pada sumber dan build lokal' : 'BELUM LENGKAP'}.
Bukan bukti deployment situs live/APK atau pemeriksaan visual browser.

## Cakupan terpasang
- Kenal Benda, Kosakata dan Susun Kata: ${newNouns.length}/115 ilustrasi benda baru, bukan fallback aset lama.
- Kata Kerja: ${verbs.length-pendingVerbs.length}/47 ilustrasi aksi baru.
- Flash Card: seluruh gambar benda memakai pemetaan bersama, termasuk alias kupu, kurakura, hati dan layangan; kelima ikon kategori memakai gambar dengan ukuran terbatas.
- Penjumlahan/pengurangan dan perbandingan: gambar apel/bebek dari pemetaan baru; satu gambar untuk setiap benda yang dihitung.
- Mewarnai: ${validColoring.length}/12 sketsa kartun baru, tetap hitam-putih agar fungsi mewarnai dipertahankan.
- Ikon beranda, sepuluh ikon jalur belajar dan sembilan ikon menu internal Pusat Belajar memakai gambar baru. Ukuran slot ikon dibatasi.
- Tebak Gambar dan Angka & Jumlah di Pusat Belajar memakai gambar dari pemetaan bersama.

## Benda tanpa gambar (${pending.length})
${pending.map(row=>'- '+row[0]).join('\n') || 'Tidak ada.'}

## Benda yang masih memakai aset lama (${legacy.length})
${legacy.map(row=>'- '+row[0]).join('\n') || 'Tidak ada.'}

## Kata kerja tanpa ilustrasi (${pendingVerbs.length})
${pendingVerbs.map(row=>'- '+row.k).join('\n') || 'Tidak ada.'}

## Manifest ilustrasi baru
${Object.entries(art.ARTWORK).map(([mode,group])=>'### '+mode+'\n'+Object.entries(group).map(([key,file])=>'- '+key+': assets3d/'+file).join('\n')).join('\n\n')}

## Batas verifikasi
Tes mengeksekusi render kartu Kosakata dalam 11 bahasa, seluruh siklus Kenal Benda dan Flash Card, memeriksa berkas aset serta dimensi PNG. Tidak menggantikan audit visual manual di perangkat anak.
Isi cerita, data pelajaran, audio, dan fungsi modul lain tidak dirombak. Ini bukan penggantian seluruh ilustrasi halaman cerita atau seluruh contoh kata di modul Huruf.
`;
fs.writeFileSync('docs/AUDIT-GAMBAR-MODUL.md',report);
console.log(`Artwork inventory: ${newNouns.length}/115 new noun illustrations, ${legacy.length} legacy, ${pendingVerbs.length} verbs pending, ${validColoring.length}/12 coloring sheets.`);
