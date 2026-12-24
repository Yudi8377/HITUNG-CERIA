'use strict';
// This report is a release hold, not a substitute for human acceptance or legal review.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {audit}=require('./audit-curriculum-narration');
function report(){
  const manifest=JSON.parse(fs.readFileSync('app/audio/narration-id-v1/manifest.json','utf8'));
  const sw=fs.readFileSync('app/sw.js','utf8'),assetErrors=[];
  for(const f of manifest.files){
    const file=path.resolve('app',f.file);
    if(!file.startsWith(path.resolve('app/audio/narration-id-v1')+path.sep)){assetErrors.push('Unsafe asset path: '+f.file);continue;}
    if(!fs.existsSync(file)){assetErrors.push('Missing asset: '+f.file);continue;}
    const raw=fs.readFileSync(file);
    if(raw.length!==f.bytes||crypto.createHash('sha256').update(raw).digest('hex')!==f.sha256)assetErrors.push('Hash/size mismatch: '+f.file);
    if(!sw.includes('"./'+f.file+'"'))assetErrors.push('Not precached: '+f.file);
  }
  const inventory=audit();
  const pending=inventory.rows.filter(r=>r.language==='id').map(r=>({island:r.island,sampledQuestions:r.sampledQuestions,curatedQuestions:r.curatedWholeSentenceQuestions,pendingUnique:r.pendingWholeSentence.length}));
  const blockers=[];
  if(assetErrors.length)blockers.push({id:'asset-integrity',owner:'engineering',detail:assetErrors.join('; ')});
  if(pending.some(r=>r.pendingUnique))blockers.push({id:'narration-coverage',owner:'audio/content',detail:'Recorded Indonesian whole-question coverage is incomplete. A matching device voice can read uncovered questions; labelled generic guidance is not a complete reading. The old generated id/ar overlay remains disabled.'});
  if(inventory.rows.some(r=>r.language==='ar'&&r.pendingWholeSentence.length))blockers.push({id:'arabic-narration-coverage',owner:'audio/content',detail:'Exact Arabic recorded instructions are incomplete. Changing numbers, shape targets, arithmetic and stories are not covered by generic guidance.'});
  if(!inventory.dynamicFeedback.curated)blockers.push({id:'dynamic-feedback',owner:'audio/engineering',detail:inventory.dynamicFeedback.expression+' has no curated complete recording; a matching device voice is required when no explicit recording exists; otherwise speech is unavailable.'});
  blockers.push(
    {id:'human-listening',owner:'content reviewer',detail:'No recorded acceptance of pronunciation, intonation and consistent voice across all islands.'},
    {id:'android-acceptance',owner:'device tester',detail:'Real Android online/offline, upgrade and existing learner-progress preservation acceptance is not recorded.'},
    {id:'commercial-rights',owner:'product owner/legal',detail:'Confirm commercial distribution rights for every audio/image/font/content source. Voice selection is not a license attestation.'},
    {id:'school-pilot',owner:'school/product owner',detail:'Document pilot acceptance, agreement, support, pricing and privacy/guardian procedures before commercial claims.'},
    {id:'production-verification',owner:'release operator',detail:'Fresh CI checks, production configuration and post-deploy smoke test required. This report does not test live Supabase or publish Pages.'}
  );
  return {schemaVersion:1,commercialReady:false,readyForRequestedFullRelease:false,curatedClipCount:manifest.files.length,assetIntegrity:assetErrors.length===0,pendingIndonesia:pending,pendingArabic:inventory.rows.filter(r=>r.language==='ar').map(r=>({island:r.island,sampledQuestions:r.sampledQuestions,curatedQuestions:r.curatedWholeSentenceQuestions,pendingUnique:r.pendingWholeSentence.length})),blockers,limitations:'Fixed-seed sampling is not exhaustive. Test results and licenses are not inferred from files merely existing. Existing multilingual corpus is preserved.'};
}
if(require.main===module){const result=report(),out=path.resolve('.cache/release-readiness.json');fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');console.log('Readiness report: '+out);console.log('Curated clips: '+result.curatedClipCount+'; asset integrity: '+result.assetIntegrity);console.log('Full release: HOLD; commercialReady: false');for(const b of result.blockers)console.log('- '+b.id+': '+b.detail);if(process.argv.includes('--check'))process.exitCode=1;}
module.exports={report};
