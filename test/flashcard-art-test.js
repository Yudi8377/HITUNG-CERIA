'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = file => fs.readFileSync('app/' + file, 'utf8');
const elements = new Map();
function element() {
  let html = '';
  const node = {children:[],attributes:{},textContent:'',dataset:{},classList:{add(){},remove(){},toggle(){}},
    setAttribute(key,value){this.attributes[key]=value;},
    appendChild(child){this.children.push(child);},addEventListener(){}};
  Object.defineProperty(node,'innerHTML',{get(){return html;},set(value){html=value;this.children=[];}});
  return node;
}
const document = {documentElement:{},createElement:element,
  getElementById(id){if(!elements.has(id))elements.set(id,element());return elements.get(id);}};
const window = {addEventListener(){},document,localStorage:{getItem:()=> 'id'},location:{pathname:'/flashcard.html'}};
const context = vm.createContext({window,document,setTimeout(){},Intl});
for (const file of ['js/learning-language.js','js/kamus11.js']) vm.runInContext(read(file),context);
vm.runInContext(read('flashcard.html').match(/<script>\s*([\s\S]*?)<\/script>/)[1],context);
assert.equal(window.FLASHCARD_READY,true);
const expectedIcons = ['module-flashcards.png','learn-dog.png','learn-apple.png','module-study.png','module-coloring.png'];
for(let index=0;index<5;index++) {
  const buttons=elements.get('deck').children;
  assert.equal(buttons.length,5);
  const icon=buttons[index].children[0];
  assert.equal(icon.src,'assets3d/'+expectedIcons[index]);
  assert.equal(icon.width,28);
  assert.equal(icon.height,28);
  assert.ok(fs.existsSync('app/'+icon.src));
  buttons[index].onclick();
  if(index===3) elements.get('next').onclick(); // Zero correctly contains no objects.
  const front=elements.get('front').innerHTML;
  if(index<4)assert.match(front,/<img/,'objects and number decks use actual images');
  if(index===3)assert.doesNotMatch(front,/●/,'number counters no longer use flat dots');
}
for(const code of ['id','en','ar','zh','hi','es','fr','ja','ko','pt','ru']) {
  window.__hcFlash.setLang(code);
  assert.equal(window.__hcFlash.lang(),code);
}
console.log('flashcard-art-test: all five internal category icons, bounded image sizes, numeric 3D counters and 11 languages pass');

// Cycle the actual object deck, including legacy key aliases.
elements.get('deck').children[0].onclick();
const objectArtwork = vm.runInContext(`Object.entries(HC_BENDA).map(([key,item]) => window.HCLearningLanguage.artwork(key, 'benda', item.img))`, context);
for (const source of objectArtwork) {
  assert.match(source, /^assets3d\/learn-/, 'no legacy artwork remains in the object deck');
  assert.ok(elements.get('front').innerHTML.includes(`src="${source}"`), 'each Flash Card uses shared semantic artwork');
  elements.get('next').onclick();
}
assert.equal(window.HCLearningLanguage.artwork('kupu','benda','butterfly'), 'assets3d/learn-butterfly.png');
assert.equal(window.HCLearningLanguage.artwork('kurakura','benda','turtle'), 'assets3d/learn-turtle.png');
// Check every dedicated id/ar card recording, not just the first visible card.
let media=0;
for(const language of ['id','ar'])for(const [group,keys] of vm.runInContext(`[['benda',Object.keys(HC_BENDA)],['warna',Object.keys(HC_WARNA)],['angka',HC_ANGKA.map(a=>'n'+a.n)]]`,context))for(const key of keys){
 const file=`app/audio/kamus/${language}/${group}-${key}.mp3`;
 assert.ok(fs.existsSync(file),file);assert.ok(fs.statSync(file).size>380,file);media++;
}
console.log('flashcard-art-test: '+media+' dedicated id/ar card recording paths present; existence is not pronunciation certification.');
