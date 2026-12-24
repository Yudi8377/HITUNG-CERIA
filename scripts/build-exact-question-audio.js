'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const phrases=[
 ['count','كم عدد الأشياء؟'],
 ['tap-all','المس جميع الأشياء وعدّها.'],
 ['compare','أي مجموعة فيها أشياء أكثر؟'],
 ['bigger','أي عدد أكبر؟'],
 ['order','المس المجموعات من الأقل إلى الأكثر.'],
 ['pattern','ما الصورة التالية في النمط؟'],
 ['first','ما الحرف الأول في الكلمة المعروضة والمكتوبة بالحروف اللاتينية؟'],
 ['build','رتّب الحروف اللاتينية لتكوين الكلمة المعروضة.'],
 ['lower','المس الحرف اللاتيني الصغير المطابق للحرف الكبير المعروض.'],
 ['upper','المس الحرف اللاتيني الكبير المطابق للحرف الصغير المعروض.']
];
function build(root=path.resolve(__dirname,'..')){
 const mapping={},files=phrases.map(([name,text])=>{
  const file='audio/questions-ar-v1/'+name+'.mp3',raw=fs.readFileSync(path.join(root,'app',file));
  if(raw.length<1000)throw Error('Missing/truncated exact recording: '+file);
  const key='ar\u0000'+text.normalize('NFC').trim().replace(/\s+/g,' ');
  if(mapping[key])throw Error('Duplicate exact question '+text);mapping[key]=file;
  return {language:'ar',text,file,bytes:raw.length,sha256:crypto.createHash('sha256').update(raw).digest('hex')};
 });
 const manifest={version:1,voice:'voice-04 (user selected)',scope:'Ten exact Arabic spoken instructions for count/tap-all, comparison/order, pattern and Latin-letter activities. No aliases for changing numbers, shapes, arithmetic or stories. Not complete curriculum narration.',humanPronunciationReview:false,physicalDeviceAcceptance:false,files};
 fs.writeFileSync(path.join(root,'app/audio/questions-ar-v1/manifest.json'),JSON.stringify(manifest,null,2)+'\n');
 fs.writeFileSync(path.join(root,'app/js/exact-question-audio.js'),`/* Exact text/language recordings only; no generic question aliases. */\n(function(root){'use strict';const files=${JSON.stringify(mapping)};\nroot.HCExactQuestionAudio={source:function(language,text){return files[language+'\\u0000'+String(text||'').normalize('NFC').trim().replace(/\\s+/g,' ')]||null;}};\n})(typeof window!=='undefined'?window:globalThis);\n`);
 return manifest;
}
if(require.main===module)console.log('Exact question recordings:',build().files.length);module.exports={build,phrases};
