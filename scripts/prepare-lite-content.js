'use strict';
// Developer-only signing. Private key stays outside Git; CI only assembles
// previously signed definitions and verifies exact source hashes.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),keyDir=path.join(root,'.signing'),privatePath=path.join(keyDir,'content-publisher.pem'),trustPath=path.join(root,'lite-app/trust.json');
fs.mkdirSync(keyDir,{recursive:true,mode:0o700});
if(!fs.existsSync(privatePath)){
 if(fs.existsSync(trustPath))throw Error('Publisher private key unavailable; refusing to replace existing trust root.');
 const keys=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'});fs.writeFileSync(privatePath,keys.privateKey.export({format:'pem',type:'pkcs8'}),{mode:0o600});
 fs.writeFileSync(trustPath,JSON.stringify({keyId:'hc-content-2026-01',publicKey:keys.publicKey.export({format:'jwk'})},null,2)+'\n');
}
const key=crypto.createPrivateKey(fs.readFileSync(privatePath)),trust=JSON.parse(fs.readFileSync(trustPath));
if(['x','y'].some(k=>crypto.createPublicKey(key).export({format:'jwk'})[k]!==trust.publicKey[k]))throw Error('Publisher key does not match pinned trust root');
const sign=signed=>({signed,signature:crypto.sign('sha256',Buffer.from(JSON.stringify(signed)),{key,dsaEncoding:'ieee-p1363'}).toString('base64')});
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const c=vm.createContext({window:{}});for(const name of ['kosakata-arab.js','kosakata-11.js','huruf-abc.js','cerita.js'])vm.runInContext(fs.readFileSync(path.join(root,'app/js',name),'utf8'),c);
const data=vm.runInContext('({words:HC_KOSAKATA_11,base:HC_KOSAKATA,letters:HC_ABJAD,stories:HC_CERITA})',c);
const languages=['id','en','ar','zh','hi','es','fr','ja','ko','pt','ru'];const packs=[];
const definitionsPath=path.join(root,'content-packs/definitions.json'),catalogPath=path.join(root,'lite-app/catalog.json');
const previous=fs.existsSync(definitionsPath)?JSON.parse(fs.readFileSync(definitionsPath)).packages:[];
const previousCatalog=fs.existsSync(catalogPath)?JSON.parse(fs.readFileSync(catalogPath)):null;
const versionsPath=path.join(root,'content-packs/versions.json'),versions=fs.existsSync(versionsPath)?JSON.parse(fs.readFileSync(versionsPath)):{};
function make(id,title,language,content,sources){
 const files=sources.map(({source,path:target,...extra})=>{const bytes=fs.readFileSync(path.join(root,source));return {path:target,source,bytes:bytes.length,sha256:sha(bytes),...extra};});
 const old=previous.find(e=>e.signed.manifest.id===id),version=versions[id]||old?.signed.manifest.version||1;
 const manifest={formatVersion:1,id,version,minimumAppVersion:103,languages:[language],totalBytes:files.reduce((n,f)=>n+f.bytes,0),files};
 require('./content-pack-policy').validate(manifest);
 const signed={keyId:trust.keyId,manifest,content};
 const same=old&&JSON.stringify(old.signed)===JSON.stringify(signed);
 if(old&&!same&&version<=old.signed.manifest.version)throw Error('Bump content-packs/versions.json for changed pack: '+id);
 const envelope=same?old:sign(signed);
 const payload={...envelope,files:files.map(f=>({path:f.path,data:fs.readFileSync(path.join(root,f.source)).toString('base64')}))};
 const encoded=Buffer.from(JSON.stringify(payload));if(encoded.length>20*1024*1024)throw Error('Package transfer too large: '+id);
 packs.push(envelope);return {id,title,language,type:content.type,version,totalBytes:manifest.totalBytes,transferBytes:encoded.length,sha256:sha(encoded),file:id+'.hcpack'};
}
function fonts(language,text){
 const css=fs.readFileSync(path.join(root,'app/css/language-fonts.css'),'utf8');const match={ar:'Noto Naskh Arabic',hi:'Noto Sans Devanagari',zh:'Noto Sans SC',ja:'Noto Sans JP',ko:'Noto Sans KR'}[language];if(!match)return [];
 const chars=[...new Set(Array.from(text).map(x=>x.codePointAt(0)))],list=[];
 for(const block of css.matchAll(/@font-face\s*\{([^}]+)\}/g)){
 const family=block[1].match(/font-family:\s*'([^']+)'/)?.[1],url=block[1].match(/url\(\.\.\/([^)]*)\)/)?.[1],range=block[1].match(/unicode-range:\s*([^;]+);/)?.[1];
 if(family!==match||!url||!range)continue;
 const contains=range.split(',').some(r=>{const [a,b]=r.trim().slice(2).split('-').map(x=>parseInt(x,16));return chars.some(ch=>ch>=a&&ch<=(b??a));});
 if(contains)list.push({source:'app/'+url,path:'fonts/'+path.basename(url),unicodeRange:range});
 }
 if(language==='ar'&&!list.length)list.push({source:'app/fonts/noto-naskh-arabic-400.woff2',path:'fonts/noto-naskh-arabic-400.woff2'});
 return list;
}
const catalog=[];
for(const lang of languages){
 const sources=[],items=data.words.map(row=>{const stem=row.k.replace(/\s+/g,'-'),base=data.base.find(x=>x[0]===row.k);const file=`audio/${stem}.mp3`;sources.push({source:`app/audio/kosakata11/${lang==='id'?'':lang+'/'}${stem}.mp3`,path:file});return {word:row.kata[lang][0],meaning:row.kata.id[0],emoji:base?.[4]||'📚',audio:file};});
 const fontSources=fonts(lang,items.map(x=>x.word).join(''));sources.push(...fontSources);
 catalog.push(make('kosakata-'+lang,'Kosakata · '+lang.toUpperCase(),lang,{type:'vocabulary',title:'Kosakata · '+lang.toUpperCase(),language:lang,items,fonts:fontSources.map(f=>({path:f.path,unicodeRange:f.unicodeRange||''}))},sources));
}
for(const story of data.stories){const pages=[{text:story.judul+'. '+story.moral},...story.halaman.map(text=>({text}))];const sources=pages.map((page,i)=>{page.audio=`audio/page-${i}.mp3`;return {source:`app/audio/cerita/${story.id}-${String(i).padStart(2,'0')}.mp3`,path:page.audio};});catalog.push(make('cerita-'+story.id,story.judul,'id',{type:'story',title:story.judul,language:'id',pages},sources));}
fs.writeFileSync(path.join(root,'content-packs/definitions.json'),JSON.stringify({formatVersion:1,packages:packs},null,2)+'\n');
fs.writeFileSync(path.join(root,'lite-app/catalog.json'),JSON.stringify(previousCatalog&&JSON.stringify(previousCatalog.signed.entries)===JSON.stringify(catalog)?previousCatalog:sign({keyId:trust.keyId,formatVersion:1,revision:(previousCatalog?.signed.revision||0)+1,entries:catalog}),null,2)+'\n');
console.log('Signed public pack definitions:',packs.length,'; private publisher key remains in ignored .signing/, never uploaded.');
