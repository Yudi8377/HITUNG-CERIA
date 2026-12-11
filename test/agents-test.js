/** Uji Mesin Multi-Agen AI — skenario anak 4 tahun */
const A = require("../app/js/ai-agents.js");
let fails = 0, checks = 0;
function ok(cond, msg){ checks++; if(!cond){ fails++; console.log("  ✗ " + msg); } }

// --- data uji: 3 anak dengan profil berbeda ---
const now = Date.now();
function makeAttempts(profile){
  const out = [];
  let t = now - 3600e3;
  for (const [skill, correct, wrong, sec] of profile) {
    for (let i=0;i<correct;i++) out.push({skill, correct:true, seconds:sec, ts:t+=9000});
    for (let i=0;i<wrong;i++)   out.push({skill, correct:false, seconds:sec, ts:t+=9000});
  }
  return out;
}
const RAJIN  = makeAttempts([["count",9,1,6],["compare",7,3,7],["add",5,5,11],["letter",8,2,5]]);
const KESULITAN = makeAttempts([["count",4,6,14],["add",2,8,15],["sub",2,8,16]]);
const CEPAT  = makeAttempts([["count",6,4,1.5],["shape",6,4,1.4],["pattern",5,5,1.6]]);
// tambah confusion 6vs9 pada anak kesulitan
KESULITAN.push(...Array.from({length:4},(_,i)=>({skill:"count",correct:false,seconds:12,ts:now-1000*i,confusion:"6 vs 9"})));

// ---- 1. asesor ----
const r = A.run(RAJIN, {nickname:"Aisyah", ageYears:4, audience:"orangtua"});
ok(r.asesor.skills.length===4, "asesor mendeteksi 4 keterampilan");
ok(r.asesor.overall>0.5 && r.asesor.overall<1, "overall wajar: "+r.asesor.overall);
ok(r.asesor.strongest && r.asesor.weakest, "ada strongest & weakest");
ok(r.asesor.skills[0].score <= r.asesor.skills[3].score, "urut dari terlemah");
ok(r.asesor.skills.every(s=>s.mastery>0 && s.mastery<1), "mastery di antara 0..1");

// ---- 2. diagnostik ----
const dk = A.Diagnostik(KESULITAN, A.Asesor(KESULITAN));
ok(dk.findings.some(f=>f.type==="pola_keliru"), "mendeteksi pola keliru 6 vs 9");
const dc = A.Diagnostik(CEPAT, A.Asesor(CEPAT));
ok(dc.findings.some(f=>f.type==="menebak"), "mendeteksi kebiasaan menebak");
ok(dk.findings.some(f=>f.type==="belum_dicoba"), "mendeteksi keterampilan belum dicoba");

// ---- 3. perencana ----
ok(r.perencana.plan.length>=2, "rencana minimal 2 langkah");
ok(r.perencana.totalMinutes>0, "total menit dihitung");

// ---- 4. pelapor ----
ok(/Aisyah/.test(r.pelapor.narasi), "narasi menyebut nama panggilan");
ok(!/null|undefined|NaN/.test(r.pelapor.narasi), "narasi bersih dari null/NaN");
ok(r.pelapor.saran.length>=1, "ada saran konkret");
const rp = A.run(RAJIN, {nickname:"Aisyah", audience:"orangtua"});
ok(rp.pelapor.catatan.includes("bermain"), "catatan versi orang tua berbeda");

// ---- 5. kurikulum ----
const rk = A.run([...Array.from({length:12},()=>({skill:"shape",correct:true,seconds:5,ts:now}))]);
ok(rk.kurikulum.gaps.some(g=>g.kind==="naik_level"), "mengusulkan naik level saat sudah 90%+");

// ---- 6. ketahanan data kosong / aneh ----
const r0 = A.run([]);
ok(r0.asesor.overall===0, "data kosong tidak error");
ok(r0.pelapor.narasi.length>10, "narasi tetap terbentuk");
ok(!/NaN/.test(JSON.stringify(r0)), "tidak ada NaN pada data kosong");
const weird = A.run([{skill:"?",correct:true,seconds:0,ts:0},{skill:"count",correct:false}]);
ok(!/NaN/.test(JSON.stringify(weird)), "data aneh tidak menghasilkan NaN");

// ---- 7. privasi: keluaran tidak memuat nama asli/email ----
const str = JSON.stringify(A.run(RAJIN,{nickname:"Anak-01"}));
ok(!/@|gmail|0812|phone/i.test(str), "tidak ada email/telepon di keluaran");

// ---- 8. LLM opsional gagal -> jatuh ke template ----
(async ()=>{
  const fake = async ()=>{ throw new Error("offline"); };
  const rl = await A.runWithLLM(RAJIN, {nickname:"A", llmEndpoint:"https://x/y"}, fake);
  ok(rl.pelapor.enhancedBy==="template", "gagal LLM -> kembali ke template");
  ok(/A/.test(rl.pelapor.narasi), "narasi template tetap ada");
  ok(A.run(CEPAT).summary.nextSteps.length>0, "summary.nextSteps terisi");

  // cetak contoh laporan nyata
  console.log("\n=== CONTOH LAPORAN (guru) ===");
  console.log(r.pelapor.title);
  console.log(r.pelapor.narasi);
  console.log("Saran:", r.pelapor.saran.join(" | "));
  console.log("Rencana:", r.perencana.plan.map(p=>`${p.step}. ${p.action} (${p.duration})`).join("  "));
  console.log("\n=== TEMUAN DIAGNOSTIK (anak kesulitan) ===");
  dk.findings.forEach(f=>console.log(` [${f.severity}] ${f.title} — ${f.suggest}`));
  console.log(`\nchecks: ${checks}, fails: ${fails}`);
  process.exit(fails?1:0);
})();
