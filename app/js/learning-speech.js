/* Single-owner narration for the 11-language learning pages. No cross-language fallback. */
(function(root){'use strict';
let epoch=0,audio=null,finish=null,voiceTimer=null,voiceListener=null,playbackTimer=null;
function stop(){root.Audio3?.setNarrationActive?.("learning",false);epoch++;if(playbackTimer)clearTimeout(playbackTimer);playbackTimer=null;const done=finish;finish=null;if(done)done(false);if(audio){audio.onended=audio.onerror=null;audio.pause();audio=null;}if(root.HCOfflineSpeech)root.HCOfflineSpeech.stop();if(root.speechSynthesis){try{root.speechSynthesis.cancel();}catch(e){}if(voiceListener)root.speechSynthesis.removeEventListener?.('voiceschanged',voiceListener);}voiceListener=null;if(voiceTimer)clearTimeout(voiceTimer);voiceTimer=null;}
function speak(language,text,options){
 root.Audio3?.stopSpeak();
 options=options||{};stop();const ticket=epoch,locale=root.HCLearningLanguage?.language(language)?.locale;
 if(!locale||!root.HCLearningLanguage.valid(language)||!String(text||'').trim())return Promise.resolve(false);
 root.Audio3?.setNarrationActive?.("learning",true);
 let settled=false;
 const active=()=>ticket===epoch&&!settled;
 return new Promise(resolve=>{finish=resolve;
 const done=ok=>{if(!active())return;settled=true;root.Audio3?.setNarrationActive?.("learning",false);if(!ok){root.HCOfflineSpeech?.stop();try{root.speechSynthesis?.cancel();}catch(e){}}const f=finish;finish=null;if(playbackTimer)clearTimeout(playbackTimer);playbackTimer=null;if(audio){audio.onended=audio.onerror=null;audio.pause();audio=null;}if(voiceTimer)clearTimeout(voiceTimer);voiceTimer=null;if(voiceListener)root.speechSynthesis?.removeEventListener?.('voiceschanged',voiceListener);voiceListener=null;if(f)f(ok);};
 const unavailable=()=>{if(!active())return;try{options.onUnavailable?.();}finally{done(false);}};
 playbackTimer=setTimeout(unavailable,Math.min(180000,Math.max(30000,String(text).length*120+10000)));
 const tts=()=>{if(!active())return;const synth=root.speechSynthesis;if(!synth||!root.SpeechSynthesisUtterance){unavailable();return;}
 const pick=()=>{let available=[];try{available=synth.getVoices()||[];}catch(e){}const voices=available.filter(v=>String(v.lang).replace(/_/g,'-').toLowerCase().split('-')[0]===language);return voices.find(v=>/natural|neural|google/i.test(v.name))||voices[0];};
 const say=v=>{if(!active())return;try{const u=new root.SpeechSynthesisUtterance(root.HCSpeechText?.prepare(language,text)||String(text));u.lang=locale;u.voice=v;u.pitch=1;u.rate=.95;u.onend=()=>done(true);u.onerror=unavailable;synth.speak(u);}catch(e){unavailable();}};
 const v=pick();if(v){say(v);return;}
 voiceListener=()=>{if(!active())return;const v=pick();if(!v)return;synth.removeEventListener?.('voiceschanged',voiceListener);voiceListener=null;if(voiceTimer)clearTimeout(voiceTimer);voiceTimer=null;say(v);};synth.addEventListener?.('voiceschanged',voiceListener);voiceTimer=setTimeout(unavailable,1200);
 };
 const fallback=()=>{if(!active())return;if((root.HCSpeechText?.allowLegacy(language) ?? !["id","ar"].includes(language))&&root.HCOfflineSpeech?.play(language,String(text),unavailable,active,()=>done(true)))return;tts();};
 const file=options.file||root.HCIndonesianQuestionAudio?.source(language,text)||root.HCRecordedGuidance?.exact(language,text)||root.HCNaturalNarration?.source(language,text)||root.HCExactQuestionAudio?.source(language,text)||root.HCSpeechText?.recording(language,text);
 if(file&&/^audio\/(?!.*\.\.)(?!.*[?#\\])[^\s]+$/.test(file)){
 let failed=false;const fail=()=>{if(!active()||failed)return;failed=true;if(audio){audio.onended=audio.onerror=null;audio.pause();audio=null;}fallback();};
 try{audio=new root.Audio(file);audio.onended=()=>done(true);audio.onerror=fail;const p=audio.play();if(p?.catch)p.catch(fail);}catch(e){fail();}
 }else fallback();
 });
}
root.HCLearningSpeech={speak,stop,unavailableText:language=>root.HCLearningLanguage.unavailableText?.(language)||"Audio unavailable."};root.addEventListener?.('pagehide',stop);
})(window);
