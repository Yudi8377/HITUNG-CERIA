/* Text sent to device TTS only. Recording lookup keys and visible curriculum stay unchanged. */
(function(root){'use strict';
const id=['nol','satu','dua','tiga','empat','lima','enam','tujuh','delapan','sembilan','sepuluh','sebelas'];
const ar=['صفر','واحد','اثنان','ثلاثة','أربعة','خمسة','ستة','سبعة','ثمانية','تسعة','عشرة','أحد عشر','اثنا عشر','ثلاثة عشر','أربعة عشر','خمسة عشر','ستة عشر','سبعة عشر','ثمانية عشر','تسعة عشر'];
const tens=['','','عشرون','ثلاثون','أربعون','خمسون','ستون','سبعون','ثمانون','تسعون'];
function number(n,lang){if(!Number.isInteger(n)||n<0||n>100)return String(n);
 if(lang==='id'){if(n<12)return id[n];if(n<20)return id[n-10]+' belas';if(n===100)return 'seratus';return id[Math.floor(n/10)]+' puluh'+(n%10?' '+id[n%10]:'');}
 if(lang==='ar'){if(n<20)return ar[n];if(n===100)return 'مئة';return (n%10?ar[n%10]+' و':'')+tens[Math.floor(n/10)];}return String(n);}
function prepare(lang,value){let text=String(value);
 if(lang!=='id'&&lang!=='ar')return text;
 const operators=lang==='id'?{'+':'ditambah','−':'dikurangi','×':'dikali','÷':'dibagi','=':'sama dengan'}:{'+':'زائد','−':'ناقص','×':'ضرب','÷':'قسمة','=':'يساوي'};
 text=text.replace(/[+−×÷=]/g,token=>' '+operators[token]+' ').replace(/\s+/g,' ').trim();
 if(lang==='id')text=text.replace(/(?<![\p{L}\p{N}])([0-9]+)\s*-\s*([0-9]+)(?![\p{L}\p{N}])/gu,'$1 dikurangi $2');
 if(lang==='id')text=text.replace(/\b[A-Z]{2,}\b/g,word=>word.toLowerCase());
 // Do not reinterpret decimals, versions, embedded identifiers or zero-padded codes.
 return text.replace(/(?<![\p{L}\p{N}])(?:[0-9]+|[٠-٩]+)(?![\p{L}\p{N}])/gu,(token,offset)=>{if(/[0-9٠-٩][.,]$/.test(text.slice(0,offset))||/^[.,][0-9٠-٩]/.test(text.slice(offset+token.length)))return token;const latin=token.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));if(latin.length>1&&latin[0]==='0')return token;return number(Number(latin),lang);});
}
function recording(lang,value){if(lang!=='ar')return null;const text=String(value).trim().replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));if(!/^(?:[1-9]|10)$/.test(text))return null;return 'audio/kamus/ar/angka-n'+Number(text)+'.mp3';}
root.HCSpeechText={prepare,number,recording,allowLegacy:lang=>lang!=='id'&&lang!=='ar'};
})(typeof window!=='undefined'?window:globalThis);
