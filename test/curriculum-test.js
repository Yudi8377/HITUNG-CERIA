/* uji generator soal & logika kurikulum tanpa browser */
const fs = require('fs');
const vm = require('vm');
const code = fs.readFileSync(__dirname + '/../app/js/curriculum.js', 'utf8');
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(code, ctx);
vm.runInContext('globalThis.Curriculum = Curriculum; globalThis.Items = Items;', ctx);
const { Curriculum, Items } = ctx;

let fails = [], checks = 0;
const eq = (cond, msg) => { checks++; if (!cond) fails.push(msg); };

for (const isl of Curriculum.islands) {
  eq(isl.levels.length === 6, `${isl.id}: harus 6 level`);
  isl.levels.forEach((lv, li) => {
    for (let k = 0; k < 120; k++) {
      const lang = k % 2 ? 'en' : 'id';
      const q = Curriculum.makeQuestion(isl.id, li, lang);
      eq(!!q, `${isl.id}-${li}: soal null`);
      if (!q) continue;
      eq(!!q.scene, `${isl.id}-${li}: scene kosong`);
      eq(!!q.instruction && !!q.instruction.id && !!q.instruction.en, `${isl.id}-${li}: instruksi tidak dwibahasa`);
      eq(typeof q.skill === 'string' && q.skill.length > 0, `${isl.id}-${li}: skill kosong`);

      const s = q.scene;
      const n = s.n || (s.groups && s.groups.reduce((a, b) => a + b, 0)) || 0;
      eq(n <= 20, `${isl.id}-${li}: terlalu banyak benda (${n})`);

      if (q.mode === 'choice') {
        if (s.t === 'numbers' || s.t === 'shapes') {
          eq(s.values !== undefined || s.kinds !== undefined, `${isl.id}-${li}: scene pilihan kosong`);
          if (s.values) eq(s.values.includes(q.answer), `${isl.id}-${li}: jawaban ${q.answer} tidak ada di pilihan ${s.values}`);
          if (s.kinds) eq(s.kinds.includes(q.answer), `${isl.id}-${li}: bentuk ${q.answer} tidak ada di ${s.kinds}`);
        } else if (s.t === 'compareGroups') {
          eq(q.answer === 0 || q.answer === 1, `${isl.id}-${li}: indeks kelompok salah`);
          eq(s.groups[q.answer] > s.groups[1 - q.answer], `${isl.id}-${li}: kelompok jawaban bukan yang terbanyak`);
        } else if (s.t === 'pattern') {
          eq(!!q.answer, `${isl.id}-${li}: jawaban pola kosong`);
          const key = o => o.shape ? 's:' + o.shape : 'p:' + o.prop;
          eq(q.options.some(o => key(o) === key(q.answer)), `${isl.id}-${li}: jawaban pola tidak ada di opsi`);
        } else if (s.t === 'wordPicture') {
          eq(s.word[0] === q.answer, `${isl.id}-${li}: huruf awal salah`);
          eq(q.choices.includes(q.answer), `${isl.id}-${li}: pilihan huruf tidak memuat jawaban`);
        } else if (s.t === 'letters') {
          eq(s.chars.includes(q.answer), `${isl.id}-${li}: huruf kecil tidak ada di kartu`);
        } else {
          eq(q.answer !== undefined && q.answer !== null, `${isl.id}-${li}: jawaban kosong`);
          if (q.choices) {
            eq(q.choices.includes(q.answer), `${isl.id}-${li}: jawaban ${q.answer} tidak ada di pilihan ${q.choices}`);
            eq(new Set(q.choices).size === q.choices.length, `${isl.id}-${li}: pilihan duplikat`);
          }
          if (s.t === 'add') eq(q.answer === s.a + s.b, `${isl.id}-${li}: penjumlahan salah`);
          if (s.t === 'sub') { eq(q.answer === s.a - s.b, `${isl.id}-${li}: pengurangan salah`); eq(q.answer >= 0, `${isl.id}-${li}: hasil negatif`); }
          if (s.t === 'dice') eq(q.answer === s.a + s.b, `${isl.id}-${li}: dadu salah`);
        }
      }
      if (q.mode === 'order') {
        eq(s.groups.length === 3, `${isl.id}-${li}: kelompok urut harus 3`);
        eq(new Set(s.groups).size === 3, `${isl.id}-${li}: kelompok urut duplikat`);
      }
      if (q.mode === 'build') {
        /* kartu huruf boleh memuat huruf pengecoh (supaya anak berpikir),
           jadi yang diperiksa: jawaban memakai huruf yang tersedia di kartu
           dan jumlah hurufnya cukup. */
        const hitung = {};
        q.letters.forEach(c => { hitung[c] = (hitung[c] || 0) + 1; });
        const cukup = q.answer.split('').every(c => {
          if (!hitung[c]) return false;
          hitung[c]--; return true;
        });
        eq(cukup, `${isl.id}-${li}: huruf susun tidak dapat disusun (${q.answer} dari ${q.letters.join('')})`);
        eq(q.letters.length >= q.answer.length, `${isl.id}-${li}: kartu huruf kurang`);
      }
      if (q.mode === 'tapAll') eq(q.answer >= 2 && q.answer <= 6, `${isl.id}-${li}: tapAll di luar rentang`);
    }
  });
}

console.log(`checks: ${checks}, fails: ${fails.length}`);
[...new Set(fails)].slice(0, 20).forEach(f => console.log(' ✗', f));
process.exit(fails.length ? 1 : 0);
