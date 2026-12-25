'use strict';
// Deterministic inventory of the ACTUAL runtime policy, not legacy-token coverage.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let seed=21947;const math=Object.create(Math);math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
const c=vm.createContext({window:{},Math:math,Intl});
for(const name of ['learning-language','world-narration','curriculum','indonesian-question-audio','natural-narration','exact-question-audio','speech-text','recorded-guidance'])vm.runInContext(fs.readFileSync('app/js/'+name+'.js','utf8'),c);
const w=c.window,rows=[];
for(const language of w.HCLearningLanguage.LANGUAGES.map(l=>l.code))for(const island of w.Curriculum.islands){
 const counts={selected:0,curated:0,exact:0,packaged:0,deviceOrGuidance:0},pending=new Set();let samples=0;
 for(let level=0;level<island.levels.length;level++)for(let n=0;n<100;n++){
  const q=w.Curriculum.makeQuestion(island.id,level,language),text=q.speak?.[language]||q.instruction?.[language];
  assert.ok(text,language+'/'+island.id+'/'+level+': missing same-language question');samples++;
  const candidates=[['selected',w.HCIndonesianQuestionAudio.source(language,text)],['curated',w.HCNaturalNarration.source(language,text)],['exact',w.HCExactQuestionAudio.source(language,text)],['packaged',w.HCSpeechText.recording(language,text)]];
  const found=candidates.find(([,src])=>src);
  if(found){counts[found[0]]++;assert.ok(fs.existsSync('app/'+found[1]),'missing audio '+found[1]);}
  else{counts.deviceOrGuidance++;pending.add(text);}
 }
 rows.push({language,island:island.id,samples,...counts,pendingUnique:pending.size,pendingExamples:[...pending].slice(0,2)});
}
const report={scope:'Deterministic sample of all 11 languages x 8 world islands x 6 levels x 100 questions. Classifies exact additive packs before device/optional guidance. For languages other than id/ar the existing generated offline-whole overlay may also serve pending rows; not counted here. No legacy token concatenation is counted as selected-voice coverage. Not an exhaustive proof or listening acceptance.',rows};
fs.mkdirSync('.cache',{recursive:true});fs.writeFileSync('.cache/world-narration-audit.json',JSON.stringify(report,null,2)+'\n');
console.log(report.scope);console.table(rows.filter(r=>r.language==='id'));console.log('Sampled '+rows.reduce((n,r)=>n+r.samples,0)+' same-language questions across '+rows.length+' language/island combinations. Full inventory: .cache/world-narration-audit.json');
