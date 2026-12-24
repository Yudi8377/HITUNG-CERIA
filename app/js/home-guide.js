/* Kabi is a local lesson narrator, not a conversational AI or microphone service. */
(function(root){'use strict';
const LP=root.HCLearningLanguage,Speech=root.HCLearningSpeech;
if(!LP||!Speech)return;
const stopLabels={id:'Berhenti',en:'Stop',ar:'إيقاف',zh:'停止',hi:'रोकें',es:'Detener',fr:'Arrêter',ja:'とめる',ko:'멈추기',pt:'Parar',ru:'Стоп'};
let language='id',ticket=0,speaking=false,box=null;
function text(){if(language==='ar'&&root.HCRecordedGuidance)return root.HCRecordedGuidance.welcome.text;if(language==='id')return 'Mau belajar apa hari ini?';return LP.text(language,'welcomeTitle')+' '+LP.text(language,'trailText');}
function state(value,message){if(!box)return;box.dataset.state=value;box.setAttribute('aria-busy',String(value==='speaking'));box.querySelector('[data-guide-status]').textContent=message;}
function stop(flush=true){ticket++;speaking=false;Speech.stop();state('ready',text());if(flush)root.HCUpdateGuard?.flush();}
function create(){if(box)return;box=root.document.createElement('aside');box.id='kabi-guide';box.className='kabi-guide';box.innerHTML='<strong>🐰 Kabi</strong><div class="kabi-guide-actions"><button type="button" data-guide-play></button><button type="button" data-guide-stop></button><button type="button" data-guide-languages></button></div><p data-guide-status role="status" aria-live="polite"></p>';
box.querySelector('[data-guide-play]').addEventListener('click',play);box.querySelector('[data-guide-stop]').addEventListener('click',()=>stop());box.querySelector('[data-guide-languages]').addEventListener('click',()=>root.HCLearningPath?.showLanguage());}
function mount(code,view){stop(false);language=LP.valid(code)||'id';create();box.lang=language;box.dir=language==='ar'?'rtl':'auto';const meta=LP.language(language);
box.querySelector('[data-guide-play]').textContent='🔊 '+LP.text(language,'listen')+' · '+meta.native;
box.querySelector('[data-guide-stop]').textContent='⏹ '+stopLabels[language];
box.querySelector('[data-guide-languages]').textContent='🌐 11';box.querySelector('[data-guide-languages]').setAttribute('aria-label',LP.text(language,'choose')+' (11)');
const target=view==='language-step'?root.document.querySelector('#language-step .language-side'):root.document.getElementById(view);
if(target)target.prepend(box);state('ready',text());}
async function play(){if(!box)return;stop(false);root.Audio3?.stopSpeak();const current=++ticket;speaking=true;state('speaking',text());
const ok=await Speech.speak(language,text(),{onUnavailable:()=>{if(current===ticket)state('unavailable',LP.unavailableText(language));}});
if(current!==ticket)return;speaking=false;state(ok?'ready':'unavailable',ok?text():LP.unavailableText(language));root.HCUpdateGuard?.flush();}
root.HCKabiGuide={mount,play,stop,isSpeaking:()=>speaking};root.addEventListener('pagehide',()=>stop(false));
})(window);
