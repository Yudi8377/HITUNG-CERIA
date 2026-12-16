/* Local story language: never writes the homepage preference. */
(function(root){
  "use strict";
  const LP = root.HCLearningLanguage;
  // Keys: heading, menu, shelf, stories, pages, minutes, moral, next, previous,
  // finish, repeat, finished, missing, unavailable, stopped, autoOn, autoOff.
  const rows = {
    id:["Cerita Rakyat Nusantara","Menu","Daftar","cerita","halaman","menit","Pesan cerita","Berikutnya","Sebelumnya","Selesai","Ulang cerita","Cerita selesai!","Terjemahan cerita ini belum tersedia. Teks Indonesia ditampilkan.","Suara bahasa ini belum tersedia di perangkat ini.","Suara dihentikan","Narasi otomatis aktif","Narasi otomatis mati"],
    en:["Folktales of the Indonesian Archipelago","Menu","Library","stories","pages","minutes","Story lesson","Next","Previous","Finish","Read again","Story complete!","This story is not yet translated. Indonesian text is shown.","A voice for this language is not available on this device.","Audio stopped","Automatic narration on","Automatic narration off"],
    ar:["حكايات شعبية من الأرخبيل الإندونيسي","القائمة","المكتبة","حكاية","صفحات","دقائق","العبرة من القصة","التالي","السابق","إنهاء","اقرأ مرة أخرى","انتهت القصة!","ترجمة هذه القصة غير متاحة بعد. يُعرض النص الإندونيسي.","لا يتوفر صوت لهذه اللغة على هذا الجهاز.","توقف الصوت","السرد التلقائي مفعّل","السرد التلقائي متوقف"],
    zh:["印度尼西亚群岛民间故事","菜单","书架","个故事","页","分钟","故事寓意","下一页","上一页","完成","再读一次","故事读完了！","这个故事暂未翻译，当前显示印度尼西亚语原文。","此设备没有这种语言的语音。","语音已停止","自动朗读已开启","自动朗读已关闭"],
    hi:["इंडोनेशियाई द्वीपसमूह की लोककथाएँ","मेनू","पुस्तकालय","कहानियाँ","पृष्ठ","मिनट","कहानी की सीख","अगला","पिछला","समाप्त","फिर से पढ़ें","कहानी पूरी हुई!","इस कहानी का अनुवाद अभी उपलब्ध नहीं है। इंडोनेशियाई पाठ दिखाया जा रहा है।","इस उपकरण पर इस भाषा की आवाज़ उपलब्ध नहीं है।","आवाज़ रोक दी गई","अपने आप पढ़ना चालू","अपने आप पढ़ना बंद"],
    es:["Cuentos populares del archipiélago indonesio","Menú","Biblioteca","cuentos","páginas","minutos","Enseñanza","Siguiente","Anterior","Terminar","Leer otra vez","¡Cuento terminado!","Este cuento aún no está traducido. Se muestra el texto en indonesio.","Este dispositivo no dispone de una voz para este idioma.","Audio detenido","Narración automática activada","Narración automática desactivada"],
    fr:["Contes populaires de l’archipel indonésien","Menu","Bibliothèque","contes","pages","minutes","La leçon du conte","Suivant","Précédent","Terminer","Relire","Conte terminé !","Ce conte n’est pas encore traduit. Le texte indonésien est affiché.","Aucune voix pour cette langue n’est disponible sur cet appareil.","Lecture arrêtée","Narration automatique activée","Narration automatique désactivée"],
    ja:["インドネシア諸島の昔話","メニュー","本だな","話","ページ","分","お話の教え","次へ","前へ","おわり","もう一度読む","お話がおわりました！","このお話の翻訳はまだありません。インドネシア語の原文を表示しています。","この端末には、この言語の音声がありません。","音声を止めました","自動読み上げオン","自動読み上げオフ"],
    ko:["인도네시아 제도의 전래 동화","메뉴","책장","이야기","쪽","분","이야기의 교훈","다음","이전","완료","다시 읽기","이야기가 끝났어요!","이 이야기는 아직 번역되지 않았습니다. 인도네시아어 원문을 표시합니다.","이 기기에 이 언어의 음성이 없습니다.","음성이 멈췄어요","자동 읽기 켜짐","자동 읽기 꺼짐"],
    pt:["Contos populares do arquipélago indonésio","Menu","Biblioteca","contos","páginas","minutos","Lição da história","Próximo","Anterior","Concluir","Ler de novo","História concluída!","Este conto ainda não foi traduzido. O texto em indonésio está sendo exibido.","Este dispositivo não tem uma voz para este idioma.","Áudio interrompido","Narração automática ativada","Narração automática desativada"],
    ru:["Народные сказки Индонезийского архипелага","Меню","Библиотека","сказок","страниц","минут","Урок сказки","Далее","Назад","Завершить","Прочитать снова","Сказка окончена!","Эта сказка ещё не переведена. Показан индонезийский текст.","На этом устройстве нет голоса для этого языка.","Озвучивание остановлено","Автоматическое чтение включено","Автоматическое чтение выключено"]
  };
  const keys = "heading menu shelf stories pages minutes moral next previous finish repeat finished missing unavailable stopped autoOn autoOff".split(" ");
  const videoRows={
    id:["Video","Belum ada video berlisensi terbuka untuk cerita ini","Tutup","buka sumber","lisensi","Video cerita","Suasana Danau Toba (rekaman alam)"],
    en:["Video","No openly licensed video is available for this story yet","Close","open source","licence","Story video","Lake Toba scenery (nature footage)"],
    ar:["فيديو","لا يتوفر بعد فيديو بترخيص مفتوح لهذه القصة","إغلاق","افتح المصدر","الترخيص","فيديو القصة","مناظر بحيرة توبا (تصوير للطبيعة)"],
    zh:["视频","这个故事暂时没有开放许可的视频","关闭","查看来源","许可","故事视频","多巴湖风光（自然实录）"],
    hi:["वीडियो","इस कहानी के लिए खुली अनुमति वाला वीडियो अभी नहीं है","बंद करें","स्रोत खोलें","लाइसेंस","कहानी का वीडियो","टोबा झील के दृश्य (प्राकृतिक रिकॉर्डिंग)"],
    es:["Vídeo","Este cuento aún no tiene un vídeo con licencia abierta","Cerrar","abrir fuente","licencia","Vídeo del cuento","Paisaje del lago Toba (grabación natural)"],
    fr:["Vidéo","Aucune vidéo sous licence ouverte pour ce conte actuellement","Fermer","ouvrir la source","licence","Vidéo du conte","Paysage du lac Toba (images de nature)"],
    ja:["動画","このお話にはまだ公開ライセンスの動画がありません","閉じる","出典を開く","ライセンス","お話の動画","トバ湖の風景（自然の映像）"],
    ko:["동영상","이 이야기의 공개 라이선스 동영상은 아직 없어요","닫기","출처 열기","라이선스","이야기 동영상","토바호 풍경 (자연 영상)"],
    pt:["Vídeo","Ainda não há vídeo com licença aberta para este conto","Fechar","abrir fonte","licença","Vídeo do conto","Paisagem do lago Toba (filmagem da natureza)"],
    ru:["Видео","Для этой сказки пока нет видео с открытой лицензией","Закрыть","открыть источник","лицензия","Видео сказки","Виды озера Тоба (съёмка природы)"]
  };
  const videoKeys="video noVideo close source licence storyVideo natureVideo".split(" ");
  function text(lang,key){
    const index=keys.indexOf(key);
    if(index>=0)return (rows[lang]||rows.id)[index];
    const vi=videoKeys.indexOf(key);
    return vi<0?key:(videoRows[lang]||videoRows.id)[vi];
  }
  function translation(story,lang){
    if(lang === "id") return story;
    const entry = root.HCStoryTranslations && root.HCStoryTranslations[story.id] && root.HCStoryTranslations[story.id][lang];
    if(!entry || !entry.judul || !entry.moral || !Array.isArray(entry.halaman) || entry.halaman.length !== story.halaman.length || entry.halaman.some(page=>typeof page!=="string" || !page.trim())) return null;
    return entry;
  }
  function localize(story,lang){
    const entry=translation(story,lang);
    return Object.assign({},story,entry||{}, {contentLanguage:entry ? lang : "id", translated:!!entry});
  }
  function escape(value){return String(value).replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char]);}
  root.HCStoryLanguage=Object.freeze({text,translation,localize,escape});
})(window);
