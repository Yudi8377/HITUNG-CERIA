/* Shared labels for fixed-content activities. Changes UI only: writing stays
 * Latin/digits, Hijaiyah stays Arabic, and printable source materials unchanged. */
(function(){
 'use strict';
 const LP=window.HCLearningLanguage;if(!LP)return;
 const page=location.pathname.split('/').pop(),lang=LP.current();
 if(!['tracing.html','mewarnai.html','hijaiyah.html','print.html'].includes(page))return;
 document.documentElement.lang=lang;
 const rows={
 id:['Hapus langkah','Bersihkan','Simpan','Cetak','Tebalkan huruf dengan jari','Pilih warna, lalu warnai gambar'],
 en:['Undo','Clear','Save','Print','Trace the letter with your finger','Pick a color, then paint the picture'],
 ar:['تراجع','مسح','حفظ','طباعة','تتبع الحرف بإصبعك','اختر لونًا ثم لوّن الصورة'],
 zh:['撤销','清空','保存','打印','用手指描写字母','选择颜色，然后给图片涂色'],
 hi:['पूर्ववत करें','साफ़ करें','सहेजें','प्रिंट करें','अपनी उंगली से अक्षर पर रेखा खींचें','रंग चुनें, फिर चित्र में रंग भरें'],
 es:['Deshacer','Borrar','Guardar','Imprimir','Traza la letra con el dedo','Elige un color y pinta el dibujo'],
 fr:['Annuler le trait','Effacer','Enregistrer','Imprimer','Trace la lettre avec ton doigt','Choisis une couleur et colorie le dessin'],
 ja:['ひとつ戻す','消す','保存','印刷','指で文字をなぞろう','色を選んで絵をぬろう'],
 ko:['실행 취소','지우기','저장','인쇄','손가락으로 글자를 따라 써 보세요','색을 고르고 그림을 칠해 보세요'],
 pt:['Desfazer','Limpar','Salvar','Imprimir','Trace a letra com o dedo','Escolha uma cor e pinte o desenho'],
 ru:['Отменить','Очистить','Сохранить','Печать','Обведи букву пальцем','Выбери цвет и раскрась рисунок']
 };
 const r=rows[lang]||rows.id;
 function label(selector,text){const el=document.querySelector(selector);if(el)el.textContent=text;}
 const titleKey={'tracing.html':'hubTracing','mewarnai.html':'hubColoring','print.html':'hubPrint'}[page];
 if(titleKey){label('.bar h1',LP.text(lang,titleKey));document.title=LP.text(lang,titleKey)+' — Hitung Ceria';}
 label('#back',LP.text(lang,'back'));label('#home',LP.text(lang,'back'));
 label('#next',LP.text(lang,'next'));label('#btnLanjut',LP.text(lang,'next'));label('#btnDengar',LP.text(lang,'listen'));
 label('#undo',r[0]);label('#clear',r[1]);label('#save',r[2]);
 if(page==='tracing.html')label('#hint',r[4]);
 // Expose scope without pretending that fixed PDFs or Latin exercises were translated.
 const meta=LP.language(lang);if(meta)document.body.dataset.uiLanguage=meta.code;
})();
