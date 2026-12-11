/**
 * Hitung Ceria — Mesin Multi-Agen AI (v1)
 * ---------------------------------------------------------------
 * 5 agen berjalan DI SERVER / LOKAL, bukan di HP anak:
 *   1. Asesor      : mengukur penguasaan per keterampilan
 *   2. Diagnostik  : mencari pola kesalahan & kelelahan belajar
 *   3. Perencana   : menyusun rencana belajar 3 langkah berikutnya
 *   4. Pelapor     : menulis narasi rapor untuk guru & orang tua
 *   5. Kurikulum   : menemukan celah konten yang perlu ditambah
 *
 * Prinsip:
 *   - Hanya menerima ANGKA (skor, waktu, jenis kesalahan) — tanpa nama asli anak.
 *   - Tidak pernah bicara langsung ke anak; keluaran untuk GURU/ORANG TUA.
 *   - Selalu jalan tanpa internet & tanpa LLM (rule-based). LLM hanya penyempurna.
 *
 * Dipakai di Node (test) maupun browser: window.HitungAgents / module.exports
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.HitungAgents = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const SKILL_LABEL = {
    count:   { id: "Berhitung",        en: "Counting" },
    compare: { id: "Membandingkan",    en: "Comparing" },
    add:     { id: "Penjumlahan",      en: "Addition" },
    sub:     { id: "Pengurangan",      en: "Subtraction" },
    pattern: { id: "Pola",             en: "Patterns" },
    shape:   { id: "Bentuk",           en: "Shapes" },
    letter:  { id: "Mengenal Huruf",   en: "Letter recognition" },
    spelling:{ id: "Menyusun Kata",    en: "Spelling" }
  };

  const MASTERY_BANDS = [
    { min: 0.85, key: "mahir",      id: "Mahir",       en: "Mastered",   emoji: "🌟" },
    { min: 0.65, key: "berkembang", id: "Berkembang",  en: "Developing", emoji: "🌿" },
    { min: 0.45, key: "mulai",      id: "Mulai tumbuh",en: "Emerging",   emoji: "🌱" },
    { min: 0.00, key: "perlu",      id: "Perlu bantuan",en:"Needs support",emoji: "🫱" }
  ];

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const band = m => MASTERY_BANDS.find(b => m >= b.min) || MASTERY_BANDS[MASTERY_BANDS.length - 1];

  /** Penguasaan terhalus (smoothed): (benar + 2) / (total + 4)
   *  Mencegah "1 soal benar = 100%" pada data sedikit. */
  function smoothed(correct, total) {
    if (!total) return 0;
    return (correct + 2) / (total + 4);
  }

  // ---------------------------------------------------------------- 1. ASESOR
  function Asesor(attempts) {
    const bySkill = {};
    attempts.forEach(a => {
      const s = a.skill || "count";
      const t = bySkill[s] || (bySkill[s] = { skill: s, correct: 0, wrong: 0, seconds: 0, n: 0, last: 0 });
      t.correct += a.correct ? 1 : 0;
      t.wrong   += a.correct ? 0 : 1;
      t.seconds += a.seconds || 0;
      t.n       += 1;
      t.last = Math.max(t.last, a.ts || 0);
    });
    const skills = Object.values(bySkill).map(t => {
      const total = t.correct + t.wrong;
      const acc   = total ? t.correct / total : 0;
      const mastery = smoothed(t.correct, total);
      const avgSec  = t.n ? t.seconds / t.n : 0;
      // kecepatan: dianggap wajar 3-12 detik per soal anak TK
      const speed = avgSec === 0 ? 1 : clamp(12 / Math.max(avgSec, 1), 0.7, 1.15);
      const score = clamp(mastery * speed, 0, 1);
      return {
        skill: t.skill,
        label: (SKILL_LABEL[t.skill] || { id: t.skill, en: t.skill }).id,
        attempts: total, correct: t.correct, wrong: t.wrong,
        accuracy: +acc.toFixed(3),
        mastery: +mastery.toFixed(3),
        score: +score.toFixed(3),
        avgSeconds: +avgSec.toFixed(1),
        band: band(score).key,
        bandLabel: band(score).id,
        emoji: band(score).emoji
      };
    }).sort((a, b) => a.score - b.score);

    const overall = skills.length
      ? skills.reduce((s, k) => s + k.score, 0) / skills.length
      : 0;

    return {
      agent: "asesor",
      skills,
      overall: +overall.toFixed(3),
      overallBand: band(overall).key,
      strongest: skills.length ? skills[skills.length - 1] : null,
      weakest: skills.length ? skills[0] : null,
      totalAttempts: attempts.length
    };
  }

  // ------------------------------------------------------------ 2. DIAGNOSTIK
  function Diagnostik(attempts, asesorOut) {
    const findings = [];

    // a) kelelahan: akurasi paruh kedua sesi turun > 20 poin
    const sorted = attempts.slice().sort((a, b) => (a.ts || 0) - (b.ts || 0));
    if (sorted.length >= 10) {
      const half = Math.floor(sorted.length / 2);
      const accOf = arr => arr.length ? arr.filter(x => x.correct).length / arr.length : 0;
      const first = accOf(sorted.slice(0, half));
      const second = accOf(sorted.slice(half));
      if (first - second > 0.2) {
        findings.push({
          type: "kelelahan", severity: "sedang",
          title: "Konsentrasi menurun di akhir sesi",
          detail: `Akurasi turun dari ${Math.round(first * 100)}% menjadi ${Math.round(second * 100)}%.`,
          suggest: "Batasi sesi 10–12 menit, beri jeda bergerak."
        });
      }
    }

    // b) pola keliru yang berulang (confusion pairs)
    const pairs = {};
    attempts.forEach(a => {
      if (a.confusion) pairs[a.confusion] = (pairs[a.confusion] || 0) + 1;
    });
    Object.entries(pairs)
      .filter(([, n]) => n >= 3)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .forEach(([pair, n]) => {
        findings.push({
          type: "pola_keliru", severity: "sedang",
          title: `Sering tertukar: ${pair}`,
          detail: `Terjadi ${n} kali.`,
          suggest: "Latih berpasangan dengan kartu kontras (contoh 6 vs 9, b vs d)."
        });
      });

    // c) cepat tapi salah
    const fastWrong = attempts.filter(a => !a.correct && (a.seconds || 99) < 2).length;
    if (fastWrong >= 3) {
      findings.push({
        type: "menebak", severity: "rendah",
        title: "Cenderung menjawab cepat tanpa mengamati",
        detail: `${fastWrong} jawaban salah dalam waktu < 2 detik.`,
        suggest: "Ajak menghitung bersama dengan jari, beri waktu tunggu 3 detik."
      });
    }

    // d) lambat tapi benar (butuh kepercayaan diri, bukan remedial)
    const slowRight = attempts.filter(a => a.correct && (a.seconds || 0) > 18).length;
    if (slowRight >= 3) {
      findings.push({
        type: "lambat_benar", severity: "rendah",
        title: "Benar tetapi butuh waktu lama",
        detail: `${slowRight} jawaban benar > 18 detik.`,
        suggest: "Berlatih ulang dengan benda nyata agar lebih lancar."
      });
    }

    // e) celah keterampilan yang belum pernah disentuh
    const touched = new Set(asesorOut.skills.map(s => s.skill));
    Object.keys(SKILL_LABEL).forEach(k => {
      if (!touched.has(k)) {
        findings.push({
          type: "belum_dicoba", severity: "info",
          title: `Belum pernah mencoba: ${SKILL_LABEL[k].id}`,
          detail: "Belum ada data untuk keterampilan ini.",
          suggest: `Ajukan 1 level ${SKILL_LABEL[k].id} untuk memetakan kemampuan awal.`
        });
      }
    });

    return {
      agent: "diagnostik",
      findings,
      count: findings.length,
      urgent: findings.filter(f => f.severity === "tinggi").length
    };
  }

  // -------------------------------------------------------------- 3. PERENCANA
  function Perencana(asesorOut, diagOut) {
    const plan = [];
    const skills = asesorOut.skills.slice();

    // langkah 1: keterampilan terlemah yang sudah pernah dicoba
    const tried = skills.filter(s => s.attempts > 0);
    if (tried.length) {
      const w = tried[0];
      plan.push({
        step: 1, skill: w.skill, label: w.label,
        action: `Latihan terarah ${w.label}`,
        detail: `Penguasaan ${Math.round(w.score * 100)}%. Kerjakan 2 level ${w.label} dengan pendampingan.`,
        duration: "8 menit"
      });
    }
    // langkah 2: keterampilan kuat untuk menjaga rasa percaya diri
    if (skills.length > 1) {
      const s2 = skills[skills.length - 1];
      plan.push({
        step: 2, skill: s2.skill, label: s2.label,
        action: `Ulangi ${s2.label} (jaga percaya diri)`,
        detail: `Sudah ${Math.round(s2.score * 100)}%. Satu level singkat sebagai pemanasan.`,
        duration: "4 menit"
      });
    }
    // langkah 3: keterampilan belum pernah dicoba / berikutnya
    const untouched = diagOut.findings.find(f => f.type === "belum_dicoba");
    if (untouched) {
      plan.push({
        step: 3, action: "Perkenalkan keterampilan baru",
        detail: untouched.suggest, duration: "5 menit", label: "Baru"
      });
    } else if (tried.length > 1) {
      const w2 = tried[1];
      plan.push({
        step: 3, skill: w2.skill, label: w2.label,
        action: `Perkuat ${w2.label}`,
        detail: `Penguasaan ${Math.round(w2.score * 100)}%. Naikkan ke level berikutnya.`,
        duration: "6 menit"
      });
    }
    return { agent: "perencana", plan, totalMinutes: plan.reduce((s, p) => s + parseInt(p.duration, 10), 0) };
  }

  // ---------------------------------------------------------------- 4. PELAPOR
  function Pelapor(asesorOut, diagOut, perencanaOut, opts) {
    opts = opts || {};
    const name = opts.nickname || "Ananda";
    const period = opts.period || "minggu ini";
    const aud = opts.audience || "guru";     // "guru" | "orangtua"

    const s = asesorOut;
    const top = s.strongest, weak = s.weakest;
    const pct = v => Math.round(v * 100) + "%";

    const narasi = [];
    narasi.push(
      `Selama ${period}, ${name} menyelesaikan ${s.totalAttempts} soal dengan penguasaan keseluruhan ${pct(s.overall)} (${band(s.overall).id}).`
    );
    if (top) {
      narasi.push(
        `Kemampuan paling menonjol ada pada ${top.label} dengan penguasaan ${pct(top.score)} — ${top.correct} benar dari ${top.attempts} percobaan.`
      );
    }
    if (weak && (!top || weak.skill !== top.skill)) {
      narasi.push(
        `Yang masih perlu didampingi adalah ${weak.label} (${pct(weak.score)}). Ini wajar untuk usia ini dan bisa ditingkatkan dengan latihan singkat yang rutin.`
      );
    }

    // saran konkret untuk orang tua / guru
    const saran = [];
    if (weak) saran.push(`Dampingi 10 menit untuk ${weak.label}, 3 kali seminggu.`);
    diagOut.findings
      .filter(f => ["kelelahan", "pola_keliru", "menebak"].includes(f.type))
      .slice(0, 2)
      .forEach(f => saran.push(f.suggest));
    if (!saran.length) saran.push("Pertahankan ritme belajar yang menyenangkan dan beri pujian atas usaha, bukan hanya hasil.");

    // catatan tenor untuk audiens
    const catatan = aud === "orangtua"
      ? "Ananda belajar paling baik lewat bermain. Cukup 10–15 menit per sesi, tanpa perlu memaksa."
      : "Gunakan rencana 3 langkah di bawah pada sesi berikutnya; ulangi asesmen setelah 5 sesi.";

    return {
      agent: "pelapor",
      audience: aud,
      title: `Laporan Perkembangan — ${name}`,
      period,
      narasi: narasi.join(" "),
      highlights: s.skills.slice(-2).reverse().map(k => `${k.emoji} ${k.label}: ${pct(k.score)}`),
      concerns: s.skills.slice(0, 2).map(k => `${k.emoji} ${k.label}: ${pct(k.score)}`),
      saran,
      catatan,
      nextPlan: perencanaOut.plan,
      generatedAt: new Date().toISOString()
    };
  }

  // -------------------------------------------------------------- 5. KURIKULUM
  function Kurikulum(attempts, asesorOut) {
    const gaps = [];
    asesorOut.skills.forEach(s => {
      if (s.attempts >= 8 && s.score >= 0.9) {
        gaps.push({
          kind: "naik_level", skill: s.skill, label: s.label,
          detail: `${s.label} sudah ${Math.round(s.score * 100)}% — siap level lebih tinggi.`,
          proposal: `Siapkan 5 soal ${s.label} tingkat lanjut (angka lebih besar / pilihan lebih banyak).`
        });
      }
      if (s.attempts >= 8 && s.score < 0.35) {
        gaps.push({
          kind: "remedial", skill: s.skill, label: s.label,
          detail: `${s.label} baru ${Math.round(s.score * 100)}% — perlu soal bertingkat lebih halus.`,
          proposal: `Pecah ${s.label} menjadi langkah lebih kecil (mis. 1–3 dulu, baru 4–6).`
        });
      }
    });
    return { agent: "kurikulum", gaps, count: gaps.length };
  }

  // ------------------------------------------------------------------ ORKESTRA
  function run(attempts, opts) {
    opts = opts || {};
    const a = Asesor(attempts);
    const d = Diagnostik(attempts, a);
    const p = Perencana(a, d);
    const l = Pelapor(a, d, p, opts);
    const k = Kurikulum(attempts, a);
    return {
      version: "1.0.0",
      ranAt: new Date().toISOString(),
      student: { nickname: opts.nickname || "Ananda", ageYears: opts.ageYears || null },
      asesor: a, diagnostik: d, perencana: p, pelapor: l, kurikulum: k,
      // ringkasan satu layar untuk dasbor guru
      summary: {
        overall: a.overall,
        band: a.overallBand,
        weakest: a.weakest ? a.weakest.label : null,
        strongest: a.strongest ? a.strongest.label : null,
        alerts: d.findings.filter(f => f.severity !== "info").length,
        nextSteps: p.plan.map(x => x.action)
      }
    };
  }

  /** Penyempurna opsional: kirim RINGKASAN ANGKA ke LLM (tanpa identitas anak).
   *  Jika tidak ada endpoint / gagal, kembalikan narasi template apa adanya. */
  async function runWithLLM(attempts, opts, fetchFn) {
    const base = run(attempts, opts);
    if (!fetchFn || !opts.llmEndpoint) return base;
    try {
      const payload = {
        summary: base.asesor.skills.map(s => ({ skill: s.skill, score: s.score, attempts: s.attempts })),
        findings: base.diagnostik.findings.map(f => f.type),
        audience: opts.audience || "guru",
        language: opts.language || "id"
      };
      const res = await fetchFn(opts.llmEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agent: "pelapor", input: payload })
      });
      const data = await res.json();
      if (data && data.narasi) {
        base.pelapor.narasi = data.narasi;
        base.pelapor.enhancedBy = "llm";
      }
    } catch (e) {
      base.pelapor.enhancedBy = "template";
      base.pelapor.llmError = String(e && e.message || e);
    }
    return base;
  }

  return { run, runWithLLM, Asesor, Diagnostik, Perencana, Pelapor, Kurikulum,
           SKILL_LABEL, MASTERY_BANDS, _smoothed: smoothed };
});
