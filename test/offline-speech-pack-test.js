'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict'),crypto=require('node:crypto'),{verify}=require('../scripts/verify-offline-speech-pack');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'hc-speech-test-')),pack=path.join(root,'pack'),app=path.join(root,'app'),corpus=path.join(root,'corpus.json'),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const rows=[{key:'ja\0こんにちは',language:'ja',text:'こんにちは',file:'audio/new.mp3',generate:true},{key:'id\0satu',language:'id',text:'Satu',file:'audio/existing.mp3',generate:false}];
let audit={entries:2,languages:['id','ja'],files:rows.map(r=>({file:r.file,language:r.language,generated:r.generate,textSha256:sha(r.text),sha256:sha(Buffer.alloc(300,1))}))};
const writeAudit=()=>fs.writeFileSync(path.join(pack,'AUDIT.json'),JSON.stringify(audit));
try{
  for(const dir of [path.join(pack,'audio'),path.join(pack,'js'),path.join(app,'audio')])fs.mkdirSync(dir,{recursive:true});
  for(const row of rows)fs.writeFileSync(path.join(row.generate?pack:app,row.file),Buffer.alloc(300,1));
  fs.writeFileSync(corpus,JSON.stringify(rows));writeAudit();
  const manifest=Object.fromEntries(rows.map(r=>[r.key,r.file]));
  const writeManifest=()=>fs.writeFileSync(path.join(pack,'js/offline-audio-manifest.js'),'window.HCOfflineAudioManifest='+JSON.stringify(manifest)+';\n');
  writeManifest();assert.equal(verify(pack,app,corpus).entries,2);
  audit.files[0].textSha256=sha('different');writeAudit();assert.throws(()=>verify(pack,app,corpus),/Stale/);audit.files[0].textSha256=sha(rows[0].text);writeAudit();
  fs.writeFileSync(path.join(app,rows[1].file),Buffer.alloc(300,2));assert.throws(()=>verify(pack,app,corpus),/modified/);fs.writeFileSync(path.join(app,rows[1].file),Buffer.alloc(300,1));
  delete manifest[rows[0].key];writeManifest();assert.throws(()=>verify(pack,app,corpus),/Incomplete/);manifest[rows[0].key]=rows[0].file;writeManifest();
  rows[0].file='audio/../../outside.mp3';manifest[rows[0].key]=rows[0].file;audit.files[0].file=rows[0].file;fs.writeFileSync(corpus,JSON.stringify(rows));writeManifest();writeAudit();assert.throws(()=>verify(pack,app,corpus),/Unsafe/);
  console.log('offline-speech-pack-test: full corpus match, manifest coverage, exact-text hashes, generated/reused asset integrity and path traversal rejection pass. Fixtures are not playable-audio certification.');
}finally{fs.rmSync(root,{recursive:true,force:true});}
