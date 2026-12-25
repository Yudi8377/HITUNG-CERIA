'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const phrases={
'id-arithmetic':'Perhatikan soal hitung di layar. Hitung dengan teliti, lalu pilih jawaban yang benar.',
'id-letters':'Perhatikan huruf dan kata di layar. Ikuti petunjuk untuk memilih atau menyusun huruf yang tepat.',
'id-story':'Perhatikan soal cerita di layar. Hitung benda yang ditambahkan atau diambil, lalu pilih jawaban yang benar.',
'ar-welcome':'ماذا تريد أن تتعلم اليوم؟ هيا نلعب ونتعلم معًا. اختر النشاط الذي تحبه.',
'ar-count':'انظر إلى السؤال والصور على الشاشة. عد الأشياء واحدًا واحدًا، ثم اتبع التعليمات واختر الإجابة الصحيحة.',
'ar-compare':'قارن الأعداد أو مجموعات الأشياء على الشاشة. انظر إلى السؤال، ثم اختر الإجابة الصحيحة أو رتّب المجموعات كما هو مطلوب.',
'ar-arithmetic':'انظر إلى مسألة الحساب على الشاشة. عد الأشياء التي أضيفت أو أُخذت، ثم اختر الإجابة الصحيحة.',
'ar-pattern':'انظر إلى ترتيب الصور على الشاشة. اكتشف النمط، ثم اختر الصورة التي تأتي بعد ذلك.',
'ar-shape':'انظر إلى اسم الشكل المطلوب في السؤال على الشاشة، ثم المس الشكل الصحيح.',
'ar-letters':'انظر إلى الحروف والكلمة على الشاشة. اتبع التعليمات لاختيار الحرف اللاتيني الصحيح أو ترتيب الحروف لتكوين الكلمة المطلوبة.'
};
function build(root=path.resolve(__dirname,'..')){
 const files=Object.entries(phrases).map(([key,text])=>{const file='audio/guidance-id-ar-v1/'+key+'.mp3',raw=fs.readFileSync(path.join(root,'app',file));if(raw.length<1000)throw Error('Truncated guidance '+file);return {key,language:key.slice(0,2),text,file,bytes:raw.length,sha256:crypto.createHash('sha256').update(raw).digest('hex'),voice:key.startsWith('id-')?'voice-03':'voice-04'};});
 const manifest={version:1,scope:'Arabic home greeting and optional recorded WORLD GUIDANCE when full question TTS is unavailable. Guidance is NOT a complete reading of variable questions. Existing complete question recordings retain priority.',voiceSelection:'User selected id voice-03 and ar voice-04 in this session',humanPronunciationReview:false,physicalDeviceAcceptance:false,files};
 fs.writeFileSync(path.join(root,'app/audio/guidance-id-ar-v1/manifest.json'),JSON.stringify(manifest,null,2)+'\n');
 const helper=path.join(root,'app/js/recorded-guidance.js');
 const source=fs.readFileSync(helper,'utf8');
 fs.writeFileSync(helper,source.replace(/const files=.*?;\nfunction pick/s,'const files='+JSON.stringify(Object.fromEntries(files.map(row=>[row.key,row])))+';\nfunction pick'));
 return manifest;
}
if(require.main===module)console.log('Recorded guidance:',build().files.length);module.exports={build,phrases};
