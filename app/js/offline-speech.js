/* Packaged narration; dynamic id/en prompts use exact word/number clips.
   Sequential words are deliberately less fluid than a whole-sentence recording. */
(function(root){
'use strict';
let current=null,epoch=0,timer=null;
function key(lang,text){return lang+'\u0000'+String(text||'').normalize('NFC').trim().replace(/\s+/g,' ').toLowerCase();}
function stop(){
 epoch++;if(timer!==null&&typeof clearInterval==='function')clearInterval(timer);timer=null;
 if(current){current.pause();if(current.removeAttribute)current.removeAttribute('src');current=null;}
}
function source(lang,text){return (root.HCOfflineAudioManifest||{})[key(lang,text)]||null;}
function sequenceSources(lang,text){
 const exact=source(lang,text);if(exact)return [exact];
 if(lang!=='id'&&lang!=='en')return null;
 let spoken=String(text||'').normalize('NFC');
 if(/[0-9][.,][0-9]/.test(spoken))return null;
 const operators=lang==='id'?{'+':'ditambah','-':'dikurangi','×':'dikali','÷':'dibagi','=':'sama dengan','<':'lebih kecil dari','>':'lebih besar dari'}:{'+':'plus','-':'minus','×':'times','÷':'divided by','=':'equals','<':'less than','>':'greater than'};
 // A lexical hyphen (kupu-kupu / one-to-one) is not subtraction.
 spoken=spoken.replace(/([\p{L}\p{M}])-(?=[\p{L}\p{M}])/gu,'$1 ');
 spoken=spoken.replace(/[+\-×÷=<>]/g,sign=>' '+operators[sign]+' ');
 const tokens=spoken.match(/[\p{L}\p{M}]+(?:['’][\p{L}\p{M}]+)*|[0-9]+/gu)||[];
 if(!tokens.length)return null;
 const sources=tokens.map(token=>source(lang,token));
 return sources.every(Boolean)?sources:null;
}
function play(lang,text,onUnavailable,isCurrent,onComplete,options){
 const exact=source(lang,text);
 const sources=options?.wholeOnly?(exact?[exact]:null):sequenceSources(lang,text);if(!sources)return false;
 stop();const id=epoch;let index=0,failed=false;
 // Reuse the user-activated element for Safari/iOS sequence continuation.
 const audio=current=new root.Audio();audio.preload='auto';
 const active=()=>{try{return id===epoch&&(!isCurrent||isCurrent()!==false);}catch(_){return false;}};
 const fail=error=>{if(!active()||failed)return;failed=true;stop();if(typeof onUnavailable==='function')onUnavailable(error);};
 function next(){
  if(!active()){if(id===epoch)stop();return;}
  if(index>=sources.length){stop();if(typeof onComplete==='function')onComplete();return;}
  const ticket=++index;audio.src=sources[ticket-1];
  const thisFailure=error=>{if(current===audio&&index===ticket)fail(error);};
  audio.onerror=thisFailure;
  audio.onended=()=>{if(id===epoch&&current===audio&&index===ticket)next();};
  try{const promise=audio.play();if(promise&&promise.catch)promise.catch(thisFailure);}catch(error){thisFailure(error);}
 }
 if(isCurrent)timer=setInterval(()=>{if(id===epoch&&!active())stop();},100);
 next();return true;
}
root.HCOfflineSpeech={source,sequenceSources,play,stop};
if(root.addEventListener)root.addEventListener('pagehide',stop);
})(typeof window!=='undefined'?window:globalThis);
