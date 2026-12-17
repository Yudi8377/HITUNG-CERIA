/* Signed, data-only content. No eval, HTML injection or learner-state writes. */
(function(root){'use strict';
const LIMIT=20*1024*1024,RAW_LIMIT=12*1024*1024,STORE_LIMIT=100*1024*1024;
const encode=new TextEncoder(),hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const bytes=s=>{if(typeof s!=='string'||s.length>LIMIT*1.4||! /^[A-Za-z0-9+/]*={0,2}$/.test(s))throw Error('Encoding paket tidak valid.');return Uint8Array.from(atob(s),x=>x.charCodeAt(0));};
const hash=async data=>hex(await crypto.subtle.digest('SHA-256',data));
const text=(value,max)=>typeof value==='string'&&value.length>0&&value.length<=max;
function create(trust){
 let database,key;
 async function verifySignature(envelope){
  if(!envelope||!envelope.signed||envelope.signed.keyId!==trust.keyId||typeof envelope.signature!=='string')throw Error('Identitas penerbit paket tidak dikenal.');
  key=key||crypto.subtle.importKey('jwk',trust.publicKey,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
  if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},await key,bytes(envelope.signature),encode.encode(JSON.stringify(envelope.signed))))throw Error('Tanda tangan paket tidak sah.');
 }
 async function verifyCatalog(envelope){
  await verifySignature(envelope);const c=envelope.signed;
  if(c.formatVersion!==1||!Number.isSafeInteger(c.revision)||c.revision<1||!Array.isArray(c.entries)||c.entries.length>200)throw Error('Katalog tidak valid.');
  const ids=new Set();for(const e of c.entries){if(!/^[a-z][a-z0-9-]{2,63}$/.test(e.id)||ids.has(e.id)||e.file!==e.id+'.hcpack'||!text(e.title,120)||!['vocabulary','story'].includes(e.type)||!Number.isSafeInteger(e.version)||e.version<1||!Number.isSafeInteger(e.transferBytes)||e.transferBytes<1||e.transferBytes>LIMIT||!Number.isSafeInteger(e.totalBytes)||e.totalBytes<1||e.totalBytes>RAW_LIMIT||!/^[a-f0-9]{64}$/.test(e.sha256))throw Error('Entri katalog tidak valid.');ids.add(e.id);}
  return c;
 }
 async function verifyPack(envelope){
  await verifySignature(envelope);const {manifest:m,content:c}=envelope.signed;root.HCPackPolicy.validate(m);
  if(m.minimumAppVersion>103||m.totalBytes>RAW_LIMIT||!c||!text(c.title,120)||!m.languages.includes(c.language))throw Error('Paket tidak kompatibel dengan versi inti ini.');
  const refs=new Set(m.files.map(f=>f.path));const audio=p=>typeof p==='string'&&p.startsWith('audio/')&&/\.(mp3|wav)$/.test(p)&&refs.has(p);
  if(c.type==='vocabulary'){
   if(!Array.isArray(c.items)||!c.items.length||c.items.length>300||c.items.some(i=>!text(i.word,160)||!text(i.meaning,160)||!text(i.emoji,40)||!audio(i.audio)))throw Error('Isi kosakata tidak valid.');
  }else if(c.type==='story'){
   if(!Array.isArray(c.pages)||!c.pages.length||c.pages.length>100||c.pages.some(i=>!text(i.text,6000)||!audio(i.audio)))throw Error('Isi cerita tidak valid.');
  }else throw Error('Jenis materi belum didukung aplikasi inti.');
  if(c.fonts&&(!Array.isArray(c.fonts)||c.fonts.length>120||c.fonts.some(f=>!refs.has(f.path)||!f.path.startsWith('fonts/')||!f.path.endsWith('.woff2')||typeof f.unicodeRange!=='string'||!/^[Uu+0-9a-fA-F, -]*$/.test(f.unicodeRange))))throw Error('Font paket tidak valid.');
  if(!Array.isArray(envelope.files)||envelope.files.length!==m.files.length)throw Error('Berkas paket tidak lengkap.');
  const seen=new Set();for(const file of envelope.files){if(seen.has(file.path)||!refs.has(file.path))throw Error('Berkas tambahan/duplikat ditolak.');seen.add(file.path);const rule=m.files.find(f=>f.path===file.path),raw=bytes(file.data);if(raw.length!==rule.bytes||await hash(raw)!==rule.sha256)throw Error('Berkas rusak atau hash tidak cocok: '+file.path);}
  return envelope;
 }
 function db(){if(!database)database=new Promise((resolve,reject)=>{const r=indexedDB.open('hc-lite-content-v1',1);r.onupgradeneeded=()=>{r.result.createObjectStore('meta',{keyPath:'id'});r.result.createObjectStore('data',{keyPath:'id'});};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});return database;}
 async function list(){const d=await db();return new Promise((resolve,reject)=>{const r=d.transaction('meta').objectStore('meta').getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
 async function install(envelope){
  await verifyPack(envelope);const m=envelope.signed.manifest,c=envelope.signed.content,d=await db();
  await new Promise((resolve,reject)=>{const tx=d.transaction(['meta','data'],'readwrite');let reason;tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(reason||tx.error||Error('Penyimpanan gagal; paket lama dipertahankan.'));const store=tx.objectStore('meta'),r=store.getAll();r.onsuccess=()=>{const old=r.result.find(p=>p.id===m.id);if(old&&old.version>=m.version){reason=Error('Versi yang sama/lebih baru sudah terpasang.');tx.abort();return;}if(r.result.filter(p=>p.id!==m.id).reduce((n,p)=>n+p.totalBytes,0)+m.totalBytes>STORE_LIMIT){reason=Error('Batas paket 100 MiB tercapai. Hapus paket yang tidak digunakan.');tx.abort();return;}try{store.put({id:m.id,version:m.version,totalBytes:m.totalBytes,title:c.title,type:c.type,language:c.language});tx.objectStore('data').put({id:m.id,envelope});}catch(e){reason=e;tx.abort();}};});
  if(navigator.storage&&navigator.storage.persist)try{await navigator.storage.persist();}catch(_){}
  return m.id;
 }
 async function load(id){const d=await db(),record=await new Promise((resolve,reject)=>{const r=d.transaction('data').objectStore('data').get(id);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});if(!record)throw Error('Paket belum terpasang.');return verifyPack(record.envelope);}
 async function remove(id){const d=await db();await new Promise((resolve,reject)=>{const tx=d.transaction(['meta','data'],'readwrite');tx.objectStore('meta').delete(id);tx.objectStore('data').delete(id);tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(tx.error);});}
 async function readResponse(response,max=LIMIT){
  if(!response.ok)throw Error('Unduhan gagal ('+response.status+'). Paket lama tidak diubah.');
  const declared=Number(response.headers.get('content-length'));if(declared>max)throw Error('Ukuran unduhan melewati batas.');
  if(!response.body||!response.body.getReader)throw Error('Peramban belum mendukung unduhan terbatas; gunakan impor berkas.');
  const reader=response.body.getReader(),chunks=[];let total=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>max)throw Error('Ukuran aktual unduhan melewati batas.');chunks.push(value);}}catch(e){await reader.cancel().catch(()=>{});throw e;}
  const all=new Uint8Array(total);let offset=0;for(const part of chunks){all.set(part,offset);offset+=part.length;}return all;
 }
 async function download(entry,base,signal){const url=new URL('packs/'+entry.file,base);if(url.protocol!=='https:'&&url.hostname!=='127.0.0.1'&&url.hostname!=='localhost')throw Error('Sumber paket harus HTTPS.');const raw=await readResponse(await fetch(url,{signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'}),Math.min(LIMIT,entry.transferBytes));if(raw.length!==entry.transferBytes||await hash(raw)!==entry.sha256)throw Error('Unduhan tidak cocok dengan katalog bertanda tangan.');return install(JSON.parse(new TextDecoder().decode(raw)));}
 async function importFile(file){if(!file||file.size>LIMIT)throw Error('Berkas terlalu besar (maksimum 20 MiB).');return install(JSON.parse(await file.text()));}
 return {verifySignature,verifyCatalog,verifyPack,list,install,load,remove,download,importFile,readResponse};
}
root.HCLitePacks={create,bytes,hash,LIMIT};
})(typeof window!=='undefined'?window:globalThis);
