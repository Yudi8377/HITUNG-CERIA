/* Local-only playback evidence. Never uploads a report or modifies recordings/settings. */
(function(root){'use strict';let panel=null,dispose=null;
function open(context){
 if(dispose)dispose();
 const audio=context.audio,original=audio.inspect(),deviceVoices=()=>{try{return (root.speechSynthesis?.getVoices()||[]).filter(v=>String(v.lang).replace(/_/g,'-').split('-')[0].toLowerCase()==='id');}catch(e){return [];}};
 panel=document.createElement('section');const own=panel;
 own.id='voice-diagnostics';own.setAttribute('role','dialog');own.setAttribute('aria-modal','true');own.setAttribute('aria-labelledby','voice-diagnostics-title');
 own.style.cssText='position:fixed;inset:10px;z-index:10020;background:#fff;color:#173b54;border:3px solid #3589af;border-radius:18px;padding:18px;overflow:auto;font:16px/1.5 system-ui;direction:ltr;user-select:text';
 const title=document.createElement('h2');title.id='voice-diagnostics-title';title.textContent='Periksa sumber suara Dunia 3D';own.append(title);
 const note=document.createElement('p');note.textContent='Pemeriksaan lokal, bukan sertifikat suara benar. Tidak menghapus rekaman atau progres dan tidak mengirim data. Bandingkan rekaman bawaan dengan suara perangkat. Setelah itu salin laporan dan jelaskan bagian yang terdengar salah.';own.append(note);
 const status=document.createElement('p');status.setAttribute('role','status');status.textContent=context.enabled?'Narasi aktif.':'Narasi dimatikan. Aktifkan suara di pengaturan sebelum menguji.';own.append(status);
 const voiceLabel=document.createElement('label');voiceLabel.textContent='Suara perangkat berbahasa Indonesia: ';
 const select=document.createElement('select');select.id='diagnostic-id-voice';select.style.cssText='max-width:100%;min-height:44px';voiceLabel.append(select);own.append(voiceLabel);
 function populate(){const previous=select.value;select.replaceChildren();const option=document.createElement('option');option.value='';option.textContent='Otomatis · hanya locale Indonesia';select.append(option);for(const v of deviceVoices()){const o=document.createElement('option');o.value=v.voiceURI;o.textContent=v.name+' · '+v.lang;select.append(o);}select.value=previous;}
 populate();root.speechSynthesis?.addEventListener?.('voiceschanged',populate);
 const report=document.createElement('textarea');report.id='voice-diagnostic-report';report.readOnly=true;report.setAttribute('aria-label','Laporan pemeriksaan suara');report.style.cssText='display:block;width:100%;height:220px;margin-top:14px;font:13px monospace;user-select:text';
 const tests=[];
 function refresh(){report.value=JSON.stringify({version:'v130-story-narration-focus',settingLanguage:context.language,documentLanguage:document.documentElement.lang,instruction:context.instruction,originalPlayback:original,currentPlayback:audio.inspect(),tests,indonesianDeviceVoices:deviceVoices().map(v=>({name:v.name,lang:v.lang,voiceURI:v.voiceURI||''}))},null,2);}
 function button(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='min-height:44px;margin:8px 8px 0 0;padding:8px;border:1px solid #94bccc;border-radius:9px;background:#eef8ff;color:#173b54;font:inherit';b.addEventListener('click',fn);own.append(b);return b;}
 let epoch=0;
 async function test(label,text,options){const ticket=++epoch;status.textContent='Memutar: '+label;const pending=audio.speak(text,options);refresh();const ok=await pending;if(ticket!==epoch||panel!==own)return;tests.push({test:label,ok,playback:audio.inspect()});status.textContent=ok?'Pemutaran selesai. Apakah bahasa yang terdengar sesuai?':'Tidak berhasil diputar; periksa informasi sumber di laporan.';refresh();}
 button('1. Rekaman bawaan Indonesia',()=>test('rekaman bawaan','Mau belajar apa hari ini?',{language:'id',skipTeacher:true,file:'audio/questions-id-v1/where-to.mp3'}));
 button('2. Suara perangkat Indonesia',()=>test('suara perangkat','Ini suara bahasa Indonesia. Satu, dua, tiga.',{language:'id',deviceOnly:true,voiceURI:select.value||undefined}));
 button('3. Ulangi instruksi biasa',()=>test('jalur biasa',context.text||'Mau belajar apa hari ini?',{language:context.language}));
 button('Berhenti',()=>{epoch++;audio.stopSpeak();status.textContent='Pemutaran dihentikan.';refresh();});
 button('Salin laporan',async()=>{refresh();try{await navigator.clipboard.writeText(report.value);status.textContent='Laporan disalin. Bagikan hanya jika Anda setuju dengan isinya.';}catch(e){report.focus();report.select();status.textContent='Silakan salin teks laporan yang dipilih.';}});
 const close=button('Tutup',()=>{epoch++;audio.stopSpeak();root.speechSynthesis?.removeEventListener?.('voiceschanged',populate);own.remove();if(panel===own){panel=null;dispose=null;}context.returnFocus?.focus();});
 dispose=()=>close.click();
 own.append(report);refresh();document.body.append(own);close.focus();
 own.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();close.click();}if(event.key==='Tab'){const focusable=[...own.querySelectorAll('button,select,textarea')];const first=focusable[0],last=focusable.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}});
}
root.HCVoiceDiagnostics={open};
})(window);
