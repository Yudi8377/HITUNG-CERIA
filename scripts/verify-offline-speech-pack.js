'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
function inside(root,relative){
  if(typeof relative!=='string'||!relative.startsWith('audio/')||relative.includes('\\')||relative.split('/').includes('..'))throw Error('Unsafe speech asset path');
  const file=path.resolve(root,relative);
  if(!file.startsWith(path.resolve(root)+path.sep))throw Error('Speech asset escapes root');
  return file;
}
function verify(pack,app,corpus){
  const rows=JSON.parse(fs.readFileSync(corpus,'utf8'));
  const audit=JSON.parse(fs.readFileSync(path.join(pack,'AUDIT.json'),'utf8'));
  if(audit.entries!==rows.length||!Array.isArray(audit.files)||audit.files.length!==rows.length)throw Error('Incomplete speech audit');
  const source=fs.readFileSync(path.join(pack,'js/offline-audio-manifest.js'),'utf8').trim();
  const prefix='window.HCOfflineAudioManifest=';
  if(!source.startsWith(prefix)||!source.endsWith(';'))throw Error('Invalid manifest format');
  const manifest=JSON.parse(source.slice(prefix.length,-1));
  if(!manifest||Object.keys(manifest).length!==rows.length)throw Error('Incomplete speech manifest');
  const actualLanguages=[...new Set(rows.map(r=>r.language))].sort();
  if(JSON.stringify(audit.languages)!==JSON.stringify(actualLanguages))throw Error('Speech languages differ from corpus');
  const seen=new Set();
  for(let i=0;i<rows.length;i++){
    const row=rows[i],item=audit.files[i];
    if(seen.has(row.key))throw Error('Duplicate corpus key');seen.add(row.key);
    if(row.key!==row.language+'\0'+row.text.normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase())throw Error('Invalid corpus lookup key');
    if(manifest[row.key]!==row.file||item.file!==row.file||item.language!==row.language||item.generated!==row.generate||item.textSha256!==sha(row.text))throw Error('Stale speech text/manifest audit: '+row.file);
    const file=inside(row.generate?pack:app,row.file),bytes=fs.readFileSync(file);
    if(bytes.length<=200||item.sha256!==sha(bytes))throw Error('Missing, truncated or modified speech asset: '+row.file);
  }
  return {entries:rows.length,languages:actualLanguages};
}
if(require.main===module){const root=path.resolve(__dirname,'..');console.log('Verified speech pack:',verify(process.argv[2]||path.join(root,'.cache/offline-speech/pack'),path.join(root,'app'),path.join(root,'.cache/offline-speech/corpus.json')));}
module.exports={verify};
