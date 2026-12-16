"use strict";
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const read=file=>fs.readFileSync('app/'+file,'utf8');
const elements=new Map(), players=[], utterances=[], writes=[];
const storage=new Map([['hc-learning-language-v1','id'],['hc-narasi-auto','0']]);
function element(){
  const classes=new Set();
  return {innerHTML:'',textContent:'',children:[],value:'',hidden:false,disabled:false,attributes:{},style:{},dataset:{},
    classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k),toggle(k,on){if(on)classes.add(k);else classes.delete(k);}},
    appendChild(child){this.children.push(child);},addEventListener(type,callback){this[type]=callback;},
    setAttribute(key,value){this.attributes[key]=value;},querySelector(){return null;}};
}
const document={documentElement:{},getElementById(id){if(!elements.has(id))elements.set(id,element());return elements.get(id);},addEventListener(){},createElement:element};
const window={document,location:{pathname:'/app/story.html',search:'?lang=ru'},addEventListener(){},
 localStorage:{getItem:k=>storage.get(k)||null,setItem(k,v){writes.push(k);storage.set(k,v);}},
 SpeechSynthesisUtterance:class {constructor(text){this.text=text;}},
 speechSynthesis:{speaking:false,cancel(){},getVoices(){return ['id','en','ar','zh','hi','es','fr','ja','ko','pt','ru'].map(lang=>({lang}));},speak(value){utterances.push(value);}}
};
const context=vm.createContext({window,document,localStorage:window.localStorage,location:window.location,Intl,
 setTimeout(){return 1;},clearTimeout(){},
 Audio:class {constructor(src){this.src=src;players.push(this);}pause(){this.paused=true;}play(){return Promise.resolve();}load(){}}
});
for(const file of ['js/learning-language.js','js/kosakata-audio.js','js/cerita.js','js/cerita-terjemahan/toba.js','js/cerita-terjemahan/malin.js','js/cerita-terjemahan/timun.js','js/cerita-terjemahan/keong.js','js/cerita-terjemahan/kancil.js','js/cerita-terjemahan/kancil2.js','js/cerita-terjemahan/surabaya.js','js/cerita-terjemahan/batu.js','js/cerita-terjemahan/bromo.js','js/cerita-terjemahan/banyuwangi.js','js/cerita-terjemahan/cindelaras.js','js/cerita-terjemahan/putrihijau.js','js/cerita-terjemahan/bawang.js','js/cerita-terjemahan/ande.js','js/cerita-terjemahan/sangkuriang.js','js/cerita-terjemahan/lutung.js','js/cerita-terjemahan/jaka.js','js/cerita-terjemahan/arab-remaining.js','audio/cerita/ar/manifest.js','js/cerita-language.js'])vm.runInContext(read(file),context,{filename:file});
const originals=JSON.stringify(window.HC_CERITA);
vm.runInContext(read('js/cerita-player.js'),context,{filename:'cerita-player.js'});
const api=window.__hcCerita,SL=window.HCStoryLanguage,LP=window.HCLearningLanguage;
assert.equal(api.jumlah,17,'all existing stories remain available');
const toba=window.HC_CERITA[0];
for(const {code,locale} of LP.LANGUAGES){
 const translated=SL.translation(toba,code);
 assert.ok(translated,`${code}: full Toba translation exists`);
 assert.equal(translated.halaman.length,toba.halaman.length);
 if(code!=='id') for(let p=0;p<toba.halaman.length;p++)assert.notEqual(translated.halaman[p],toba.halaman[p],`${code}/${p}: actual translated paragraph`);
 api.setLanguage(code);
 assert.equal(api.language(),code);
 assert.equal(elements.get('story-language').value,code);
 assert.equal(document.documentElement.dir,code==='ar'?'rtl':'ltr');
 api.buka(0);
 assert.equal(api.contentLanguage(),code);
 assert.equal(elements.get('translation-notice').hidden,true);
 assert.ok(elements.get('book').innerHTML.includes(SL.escape(translated.moral)));
 for(let p=1;p<=toba.halaman.length;p++){
   elements.get('btnNext').onclick();
   assert.equal(api.halaman(),p);
   assert.ok(elements.get('book').innerHTML.includes(SL.escape(translated.halaman[p-1])),`${code}/${p}: real reader renders the matching paragraph`);
 }
 const beforePlayers=players.length;
 const beforeSpeech=utterances.length;
 elements.get('btnDengar').onclick();
 if(code==='id' || code==='ar'){
   assert.equal(players.at(-1).src,code==='ar'?'audio/cerita/ar-neural-v1/toba-12.mp3':'audio/cerita/toba-12.mp3');
 }else{
   assert.equal(players.length,beforePlayers,'translated stories never play Indonesian MP3s');
   assert.equal(utterances.length,beforeSpeech+1);
   assert.equal(utterances.at(-1).lang,locale);
   assert.equal(utterances.at(-1).text,translated.halaman[11]);
 }
 elements.get('keRak').onclick();
}
assert.equal(JSON.stringify(window.HC_CERITA),originals,'Indonesian story source is not mutated');
assert.equal(storage.get('hc-learning-language-v1'),'id','local story choices never change the home language');
assert.equal(writes.includes('hc-learning-language-v1'),false);
// Validate the missing-data guard using a synthetic entry, not a real story.
assert.equal(SL.translation({id:'missing-test',halaman:['test']},'en'),null);
const beforeSpeech=utterances.length;
// No available voice means no default-language substitution.
api.buka(0);api.setLanguage('zh');
window.speechSynthesis.getVoices=()=>[{lang:'en-US'}];
elements.get('btnDengar').onclick();
assert.equal(utterances.length,beforeSpeech);
assert.equal(elements.get('toast').textContent,SL.text('zh','unavailable'));
assert.equal(SL.escape('<script>'), '&lt;script&gt;');


const completed=['toba','malin','timun','keong','kancil','kancil2','surabaya','batu','bromo','banyuwangi','cindelaras','putrihijau','bawang','ande','sangkuriang','lutung','jaka'];
for(const id of completed){
  const base=window.HC_CERITA.find(story=>story.id===id);
  assert.ok(base,`${id}: source exists`);
  for(const {code} of LP.LANGUAGES)assert.ok(SL.translation(base,code),`${id}/${code}: complete translation required`);
  assert.ok(read('story.html').includes(`js/cerita-terjemahan/${id}.js`),`${id}: loaded by reader`);
  assert.ok(read('sw.js').includes(`./js/cerita-terjemahan/${id}.js`),`${id}: cached for offline use`);
}
for(const base of window.HC_CERITA){
  for(const {code} of LP.LANGUAGES){
    const translated=SL.translation(base,code);
    assert.ok(translated,`${base.id}/${code}: no missing translations permitted`);
    assert.equal(translated.halaman.length,base.halaman.length,`${base.id}/${code}: page alignment`);
    api.setLanguage(code);
    api.buka(window.HC_CERITA.findIndex(story=>story.id===base.id));
    for(let index=0;index<base.halaman.length;index++){
      elements.get('btnNext').onclick();
      assert.ok(elements.get('book').innerHTML.includes(SL.escape(translated.halaman[index])), `${base.id}/${code}/${index}: actual reader paragraph`);
      if(code!=='id')assert.notEqual(translated.halaman[index],base.halaman[index]);
    }
    elements.get('keRak').onclick();
  }
}
assert.equal(JSON.stringify(window.HC_CERITA),originals);
console.log(`story-language-test: 17 originals preserved; ${completed.length} stories in 11 languages; page alignment, reader rendering, local picker, RTL, matching audio and explicit missing translation states pass (${17-completed.length} stories still untranslated)`);

// All 17 Arabic editions have a packaged cover and every page, without relying
// on device voices; hashes detect stale narration after a translation edit.
const crypto=require('node:crypto');
window.speechSynthesis.getVoices=()=>[];
let arabicClips=0;
for(const [index,base] of window.HC_CERITA.entries()){
 const translated=SL.translation(base,'ar');
 assert.ok(translated,base.id+': complete Arabic required');
 const texts=[translated.judul+'. '+translated.moral,...translated.halaman];
 const clips=window.HCStoryAudio.ar[base.id];
 assert.equal(clips.length,texts.length);
 api.setLanguage('ar');api.buka(index);
 for(let p=0;p<texts.length;p++){
   if(p)elements.get('btnNext').onclick();
   assert.equal(clips[p].sha256,crypto.createHash('sha256').update(texts[p]).digest('hex'),base.id+'/'+p+': audio matches text');
   const buffer=fs.readFileSync('app/'+clips[p].file);
   assert.ok(buffer.length>1000,'MP3 exists and is not empty');
   assert.ok(buffer.subarray(0,3).toString()==='ID3' || buffer[0]===255,'MP3 header');
   elements.get('btnDengar').onclick();
   assert.equal(players.at(-1).src,clips[p].file,'Arabic uses the correct packaged page without device voice');
   arabicClips++;
 }
 elements.get('keRak').onclick();
}
assert.equal(arabicClips,222);
console.log('story-language-test: all 17 Arabic stories play 222 text-matched packaged clips, including covers, with no Arabic device voice installed');
api.setLanguage('ar');api.buka(0);elements.get('btnDengar').onclick();
const broken=players.at(-1), spokenBefore=utterances.length;
broken.onerror();
assert.equal(broken.paused,true);
assert.equal(elements.get('audio-status').dataset.reason,'media-error');
assert.equal(elements.get('audio-status').hidden,false);
assert.equal(utterances.length,spokenBefore,'failed Arabic audio never falls back to another language');
elements.get('btnDengar').onclick();
const cancelled=players.at(-1);
api.setLanguage('id');
assert.equal(cancelled.paused,true,'changing language stops Arabic recording');

// A device can list a voice but fail when synthesizing. Surface that failure,
// while ignoring normal cancellation from navigation.
window.speechSynthesis.getVoices=()=>[{lang:'en-US'}];
api.setLanguage('en');api.buka(0);elements.get('btnDengar').onclick();
const utterance=utterances.at(-1);
utterance.onerror({error:'synthesis-failed'});
assert.equal(elements.get('toast').textContent,SL.text('en','unavailable'));
api.setLanguage('ar');elements.get('toast').textContent='unchanged';
utterance.onerror({error:'synthesis-failed'});
assert.equal(elements.get('toast').textContent,'unchanged','stale synthesis error is ignored after language change');

assert.equal(window.HCStoryAudio.provenance.kind,'neural','Arabic must use a neural acoustic model');
assert.equal(window.HCStoryAudio.provenance.voice,'ar_JO-kareem-medium');
for(const clips of Object.values(window.HCStoryAudio.ar)){
 for(const clip of clips)assert.ok(clip.file.startsWith('audio/cerita/ar-neural-v1/'),'no legacy robotic audio path allowed');
}
