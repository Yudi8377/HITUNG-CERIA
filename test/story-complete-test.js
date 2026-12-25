'use strict';
/* Full reader DOM integration, not a browser layout or listening test. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {parseHTML}=require('linkedom');
const html=fs.readFileSync('app/story.html','utf8');
const languages=['id','en','ar','zh','hi','es','fr','ja','ko','pt','ru'];
let rendered=0,played=0;
function session(home){
 const {document}=parseHTML(html);
 // linkedom has a getter-only select.value; emulate the browser setter.
 for(const select of document.querySelectorAll('select'))Object.defineProperty(select,'value',{configurable:true,get(){return this.querySelector('option[selected]')?.value||this.querySelector('option')?.value||'';},set(value){for(const option of this.querySelectorAll('option')){if(option.value===value)option.setAttribute('selected','');else option.removeAttribute('selected');}}});
 const storage=new Map([['hc-learning-language-v1',home],['hc-narasi-auto','0']]);
 const events={},timers=new Map(),audio=[],spoken=[];let timerId=0;
 const localStorage={getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)};
 const schedule=callback=>{timers.set(++timerId,callback);return timerId;};
 const flush=()=>{const pending=[...timers.values()];timers.clear();for(const callback of pending)callback();};
 const window={document,localStorage,location:{pathname:'/app/story.html',search:'?lang=ru'},
  addEventListener:(name,callback)=>{events[name]=callback;},
  SpeechSynthesisUtterance:class {constructor(text){this.text=text;}},
  speechSynthesis:{speaking:false,cancel(){},getVoices(){return languages.map(lang=>({lang}));},speak(utterance){spoken.push(utterance);}}
 };
 const context=vm.createContext({window,document,location:window.location,localStorage,Intl,navigator:{},
  setTimeout:schedule,clearTimeout:id=>timers.delete(id),
  Audio:class{constructor(src){this.src=src;audio.push(this);}load(){}pause(){this.paused=true;}play(){this.played=true;return Promise.resolve();}}
 });
 // Parse the actual HTML script order, so missing imports and wrong DOM IDs fail.
 for(const script of document.querySelectorAll('script[src]')){
  const file='app/'+script.getAttribute('src');
  assert.ok(fs.existsSync(file),file+' exists');
  vm.runInContext(fs.readFileSync(file,'utf8'),context,{filename:file});
 }
 const $=id=>{const node=document.getElementById(id);assert.ok(node,id+' exists in real HTML');return node;};
 const click=id=>{assert.equal(typeof $(id).onclick,'function',id+' has click handler');$(id).onclick();flush();};
 return {window,document,storage,events,flush,audio,spoken,$,click};
}
// Opening the module must honour each home language, never the query string.
for(const lang of languages){
 const s=session(lang);
 assert.equal(s.window.__hcCerita.language(),lang);
 assert.equal(s.document.documentElement.lang,lang);
 assert.equal(s.$('grid').children.length,17);
 assert.equal(s.$('story-heading').textContent,'📖 '+s.window.HCStoryLanguage.text(lang,'heading'));
}
const s=session('id'),{window,document,$,click}=s;
const api=window.__hcCerita,SL=window.HCStoryLanguage;
for(const lang of languages){
 api.setLanguage(lang);s.flush();
 assert.equal($('grid').children.length,17);
 assert.equal(document.documentElement.dir,lang==='ar'?'rtl':'ltr');
 for(const [index,base] of window.HC_CERITA.entries()){
  const translated=SL.translation(base,lang);
  assert.ok(translated,base.id+'/'+lang+' complete');
  $('grid').children[index].onclick();s.flush();
  assert.equal(api.halaman(),0);
  assert.equal($('btnPrev').disabled,true);
  assert.equal($('translation-notice').hidden,true);
  assert.equal($('book').querySelectorAll('.lembar').length,1);
  assert.equal($('book').querySelector('h2').textContent,translated.judul);
  assert.ok($('book').querySelector('.moral').textContent.includes(translated.moral));
  for(let page=0;page<=base.halaman.length;page++){
   if(page)click('btnNext');
   assert.equal(api.halaman(),page);
   assert.equal($('book').querySelectorAll('.lembar').length,1,'completed animation leaves one page');
   const sheet=$('book').querySelector('.lembar');
   assert.equal(sheet.lang,lang);
   assert.equal(sheet.dir,lang==='ar'?'rtl':'ltr');
   if(page)assert.equal(sheet.querySelector('.teks').textContent,translated.halaman[page-1]);
   for(const match of sheet.innerHTML.matchAll(/url\('([^']+)'\)/g))assert.ok(fs.existsSync('app/'+match[1]),match[1]+' image exists');
   const beforeAudio=s.audio.length,beforeSpeech=s.spoken.length;
   click('btnDengar');
   if(lang==='id'||lang==='ar'){
    const exactText=page===0?translated.judul+'. '+translated.moral:translated.halaman[page-1];
    const expected=lang==='ar'?window.HCStoryAudio.ar[base.id][page].file:(window.HCIndonesianQuestionAudio.source(lang,exactText)||'audio/cerita/'+base.id+'-'+String(page).padStart(2,'0')+'.mp3');
    if(lang==='id'&&base.id==='toba'&&page<2)assert.equal(expected,'audio/questions-id-v2/toba-0'+page+'.mp3','new selected voice is used by actual reader');
    assert.equal(s.audio.at(-1).src,expected);
    assert.equal(s.audio.at(-1).played,true);
    assert.ok(fs.existsSync('app/'+expected));
    assert.equal(s.spoken.length,beforeSpeech);
   }else{
    assert.equal(s.audio.length,beforeAudio);
    assert.equal(s.spoken.length,beforeSpeech+1);
    assert.equal(s.spoken.at(-1).text,page?translated.halaman[page-1]:translated.judul+'. '+translated.moral);
    assert.equal(s.spoken.at(-1).lang,window.HCLearningLanguage.LANGUAGES.find(x=>x.code===lang).locale);
   }
   // Toggle off the active recording, permitting the next replay/navigation.
   if(lang==='id'||lang==='ar')click('btnDengar');
   rendered++;played++;
  }
  click('btnPrev');assert.equal(api.halaman(),base.halaman.length-1);
  click('btnNext');click('btnNext');
  assert.equal($('navSelesai').style.display,'flex');
  click('btnCeritaLagi');assert.equal(api.halaman(),0);
  assert.equal($('navBuku').style.display,'flex');
  // Exercise the complete-to-next-story route as well as repeat and shelf.
  for(let page=0;page<=base.halaman.length;page++)click('btnNext');
  click('btnCeritaLanjut');
  assert.equal(api.judul(),SL.translation(window.HC_CERITA[(index+1)%17],lang).judul);
  click('keRak');assert.equal($('rak').style.display,'block');
 }
}
assert.equal(rendered,2442,'17 covers + 205 pages in all 11 languages');
assert.equal(s.storage.get('hc-learning-language-v1'),'id');
// Rapid language changes during animations may not leave the reader locked.
api.setLanguage('ar');api.buka(0);$('btnNext').onclick();
api.setLanguage('en');s.flush();click('btnNext');assert.equal(api.halaman(),2);
api.buka(1);click('btnNext');assert.equal(api.halaman(),1);
// pagehide cancels active audio and prevents scheduled automatic narration.
api.setLanguage('ar');click('btnDengar');const last=s.audio.findLast(item=>item.played && !item.paused);
s.events.pagehide();assert.equal(last.paused,true);
console.log(`story-complete-test: ${rendered} real-DOM cover/page renders and ${played} narration routes; all 187 story/language combinations, previous/next/finish/repeat/next-story/shelf, 11 home defaults, assets, RTL and cancellation pass`);
