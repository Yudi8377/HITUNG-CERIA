'use strict';
/* Data-only package boundary. Downloading/signature verification/activation are
 * intentionally NOT implemented by this validator. Never execute pack code. */
const MAX_BYTES=50*1024*1024;
function validate(manifest){
 const fail=message=>{throw Error('Invalid content pack: '+message);};
 if(!manifest||manifest.formatVersion!==1)fail('format version');
 if(!/^[a-z][a-z0-9-]{2,63}$/.test(manifest.id||''))fail('id');
 if(!Number.isSafeInteger(manifest.version)||manifest.version<1)fail('version');
 if(!Number.isSafeInteger(manifest.minimumAppVersion)||manifest.minimumAppVersion<1)fail('minimum app version');
 if(!Array.isArray(manifest.languages)||!manifest.languages.length||manifest.languages.some(x=>!['id','en','ar','zh','hi','es','fr','ja','ko','pt','ru'].includes(x)))fail('languages');
 if(!Array.isArray(manifest.files)||!manifest.files.length||manifest.files.length>5000)fail('file count');
 const paths=new Set();let total=0;
 for(const item of manifest.files){
  if(typeof item.path!=='string'||!/^(?:audio|images|fonts|models|data|print)\/[A-Za-z0-9_./-]+$/.test(item.path)||item.path.split('/').some(x=>!x||x==='.'||x==='..'))fail('path');
  if(!/\.(?:mp3|wav|png|jpg|jpeg|webp|woff2|glb|json|pdf)$/.test(item.path))fail('executable or unsupported file');
  if(paths.has(item.path))fail('duplicate path');paths.add(item.path);
  if(!Number.isSafeInteger(item.bytes)||item.bytes<1)fail('file size');total+=item.bytes;
  if(!/^[a-f0-9]{64}$/.test(item.sha256||''))fail('file hash');
 }
 if(total>MAX_BYTES||manifest.totalBytes!==total)fail('total size');
 return {id:manifest.id,version:manifest.version,totalBytes:total};
}
if(typeof module!=='undefined'&&module.exports)module.exports={validate,MAX_BYTES};else window.HCPackPolicy={validate,MAX_BYTES};
