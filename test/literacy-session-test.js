"use strict";
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = file => fs.readFileSync('app/' + file, 'utf8');
const storage = new Map([['hc-learning-language-v1', 'id']]);
function openModule(homeLanguage) {
  storage.set('hc-learning-language-v1', homeLanguage);
  const elements = new Map(), events = {}, spoken = [], audio = [];
  function element() {
    return { textContent:'', innerHTML:'', value:'', dataset:{}, style:{}, children:[],
      classList:{toggle(){},add(){},remove(){}}, setAttribute(){},
      appendChild(child){this.children.push(child);}, addEventListener(type, fn){this[type] = fn;},
      parentElement:{classList:{toggle(){}}} };
  }
  const document = {documentElement:{},body:{},querySelectorAll:()=>[],
    getElementById(id){if (!elements.has(id)) elements.set(id,element());return elements.get(id);},
    createElement:element};
  const location = {href:'https://example.test/app/literasi.html?activity=objects&lang=ru',pathname:'/app/literasi.html',search:'?activity=objects&lang=ru',reload(){location.reloaded=true;}};
  const window = { document, location,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
    history:{replaceState(){}},addEventListener:(type,fn)=>(events[type] ||= []).push(fn),
    speechSynthesis:{cancel(){}},
  };
  const context = vm.createContext({window,document,URL,URLSearchParams,Intl,
    Audio: function(src){ this.src=src;this.pause=()=>{this.paused=true;};this.play=()=>null;audio.push(this); },
    HCKosakataAudio:{source:()=>null,speak:(language,word,platform,unavailable,isCurrent)=>spoken.push({language,word,isCurrent})}});
  for (const file of ['js/learning-language.js','js/kosakata-arab.js','js/kosakata-11.js','js/literasi.js']) vm.runInContext(read(file),context,{filename:file});
  return {window,elements,spoken,audio,events,context};
}
for (const globalLanguage of ['id','en','zh','ar','hi','es','fr','ja','ko','pt','ru']) {
  const env = openModule(globalLanguage);
  const picker = env.elements.get('literacy-language');
  assert.equal(picker.value,globalLanguage);
  for (const localLanguage of ['en','zh','ar','id']) {
    picker.change({target:{value:localLanguage}});
    assert.equal(env.elements.get('object-word').lang,localLanguage);
    env.elements.get('object-listen').click();
    const speech = env.spoken.at(-1);
    assert.equal(speech.language,localLanguage);
    assert.equal(speech.isCurrent(),true,'local audio must not depend on home language');
    assert.equal(storage.get('hc-learning-language-v1'),globalLanguage,'practice cannot mutate home preference');
    picker.change({target:{value:localLanguage==='id'?'zh':'id'}});
    assert.equal(speech.isCurrent(),false,'stale async audio is cancelled');
  }
  env.events.pageshow.forEach(fn=>fn({persisted:true}));
  assert.equal(env.window.location.reloaded,true,'history restore resets local practice language');
  const reopened = openModule(globalLanguage);
  assert.equal(reopened.elements.get('literacy-language').value,globalLanguage);
}
console.log('literacy-session-test: 11 home languages, local choices, fallback audio, cancellation, back cache and reopening pass');

// Exercise the actual discovery sequence, not only the image mapping.
const discovery = openModule('id');
let hospitalSeen = false;
for (let index = 0; index < 115; index++) {
  if (discovery.elements.get('object-word').textContent.toLowerCase() === 'rumah sakit') {
    hospitalSeen = true;
    assert.equal(discovery.elements.get('object-emoji').children.at(-1).src, 'assets3d/learn-hospital.png');
    assert.equal(discovery.elements.get('object-emoji').textContent, '');
  }
  discovery.elements.get('object-next').click();
}
assert.ok(hospitalSeen, 'hospital is present in the full object-discovery cycle');

const illustrated = openModule('id');
const expected = vm.runInContext(`Object.entries(window.HCLearningLanguage.ARTWORK.benda).map(([key,file]) => {
  const entry = HC_KOSAKATA_11.find(item => item.k === key);
  return [entry.kata.id[0], 'assets3d/' + file];
})`, illustrated.context);
const seenArtwork = new Set();
for (let index = 0; index < 115; index++) {
  const word = illustrated.elements.get('object-word').textContent;
  const match = expected.find(([label]) => label === word);
  if (match) {
    assert.equal(illustrated.elements.get('object-emoji').children.at(-1).src, match[1], `${word}: real activity displays its mapped artwork`);
    seenArtwork.add(word);
  }
  illustrated.elements.get('object-next').click();
}
assert.equal(seenArtwork.size, expected.length, 'all newly illustrated nouns are reached in the discovery sequence');
