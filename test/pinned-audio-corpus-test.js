'use strict';
/* The v102 overlay is immutable. UI-only additions must not silently alter its
   collector input or ordering. A future audio release needs an explicit new baseline. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const pin=JSON.parse(fs.readFileSync('audio-release.json','utf8'));
assert.equal(pin.release,'child-local-audio-49973584175');
assert.equal(pin.sha256,'e1e7da1984fc6a17cf1184abe94438585161f8dedaf7140aab35bbf036aa5e30');
const code=fs.readFileSync('scripts/collect-offline-speech.js','utf8');let corpus;
const virtualFS=Object.create(fs);
virtualFS.mkdirSync=()=>{};
virtualFS.writeFileSync=(file,data)=>{assert.equal(String(file),path.resolve('.cache/offline-speech/corpus.json'));corpus=data;};
vm.runInNewContext(code,{require:name=>name==='node:fs'?virtualFS:require(name),__dirname:path.resolve('scripts'),console:{log(){}}});
assert.equal(JSON.parse(corpus).length,6427,'UI copy must not add entries to the pinned audio corpus');
assert.equal(crypto.createHash('sha256').update(corpus).digest('hex'),'91acb2ed8e107e36d52ba875301672f2fca716491c05dce66b35cec4fa80a44d','Pinned audio corpus text, order or asset mapping changed');
const c=vm.createContext({window:{}});
for(const file of ['learning-language.js','world-locales.js','i18n.js'])vm.runInContext(fs.readFileSync('app/js/'+file,'utf8'),c);
for(const lang of ['id','en']){
vm.runInContext(`Lang.init('${lang}')`,c);
assert.ok(vm.runInContext("Lang.t('time')",c));
assert.ok(vm.runInContext("Lang.t('timeUp')",c));
assert.ok(vm.runInContext("Lang.t('levelFirst',{n:3})",c).includes('3'));
}
console.log('pinned-audio-corpus-test: immutable 6427-entry audio corpus digest unchanged; new world UI labels and interpolation retained.');
