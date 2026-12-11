/* Hitung Ceria — kamus 11 bahasa
   Setiap kata: [tulisan asli, petunjuk pengucapan (bila aksara berbeda)]
   Dipakai oleh flashcard.html dan modul lain. */
const HC_LANG = {
  id: { nama: "Indonesia",  kode: "id-ID", bendera: "🇮🇩" },
  en: { nama: "English",    kode: "en-US", bendera: "🇬🇧" },
  ar: { nama: "العربية",    kode: "ar-SA", bendera: "🇸🇦", rtl: true },
  zh: { nama: "中文",       kode: "zh-CN", bendera: "🇨🇳" },
  hi: { nama: "हिन्दी",      kode: "hi-IN", bendera: "🇮🇳" },
  es: { nama: "Español",    kode: "es-ES", bendera: "🇪🇸" },
  fr: { nama: "Français",   kode: "fr-FR", bendera: "🇫🇷" },
  ja: { nama: "日本語",      kode: "ja-JP", bendera: "🇯🇵" },
  ko: { nama: "한국어",      kode: "ko-KR", bendera: "🇰🇷" },
  pt: { nama: "Português",  kode: "pt-BR", bendera: "🇧🇷" },
  ru: { nama: "Русский",    kode: "ru-RU", bendera: "🇷🇺" }
};

const HC_URUT = ["id","en","ar","zh","hi","es","fr","ja","ko","pt","ru"];

/* objek bergambar (memakai aset 3D) */
const HC_BENDA = {
  apel:        { img:"apple",       v:{ id:["Apel"], en:["Apple"], ar:["تُفَّاحَة","tuffāḥa"], zh:["苹果","píngguǒ"], hi:["सेब","seb"], es:["Manzana"], fr:["Pomme"], ja:["りんご","ringo"], ko:["사과","sagwa"], pt:["Maçã"], ru:["яблоко","yabloko"] } },
  pisang:      { img:"banana",      v:{ id:["Pisang"], en:["Banana"], ar:["مَوْز","mawz"], zh:["香蕉","xiāngjiāo"], hi:["केला","kelā"], es:["Plátano"], fr:["Banane"], ja:["バナナ","banana"], ko:["바나나","banana"], pt:["Banana"], ru:["банан","banan"] } },
  jeruk:       { img:"orange",      v:{ id:["Jeruk"], en:["Orange"], ar:["بُرْتُقَال","burtuqāl"], zh:["橙子","chéngzi"], hi:["संतरा","santarā"], es:["Naranja"], fr:["Orange"], ja:["オレンジ","orenji"], ko:["오렌지","orenji"], pt:["Laranja"], ru:["апельсин","apel'sin"] } },
  anggur:      { img:"grapes",      v:{ id:["Anggur"], en:["Grapes"], ar:["عِنَب","'inab"], zh:["葡萄","pútáo"], hi:["अंगूर","aṅgūr"], es:["Uvas"], fr:["Raisin"], ja:["ぶどう","budō"], ko:["포도","podo"], pt:["Uva"], ru:["виноград","vinograd"] } },
  ceri:        { img:"cherry",      v:{ id:["Ceri"], en:["Cherry"], ar:["كَرَزَة","karaza"], zh:["樱桃","yīngtáo"], hi:["चेरी","cerī"], es:["Cereza"], fr:["Cerise"], ja:["さくらんぼ","sakuranbo"], ko:["체리","cheri"], pt:["Cereja"], ru:["вишня","vishnya"] } },
  semangka:    { img:"watermelon",  v:{ id:["Semangka"], en:["Watermelon"], ar:["بِطِّيخَة","battīkha"], zh:["西瓜","xīguā"], hi:["तरबूज़","tarbūz"], es:["Sandía"], fr:["Pastèque"], ja:["すいか","suika"], ko:["수박","subak"], pt:["Melancia"], ru:["арбуз","arbuz"] } },
  nanas:       { img:"pineapple",   v:{ id:["Nanas"], en:["Pineapple"], ar:["أَنَانَاس","anānās"], zh:["菠萝","bōluó"], hi:["अनानास","anānās"], es:["Piña"], fr:["Ananas"], ja:["パイナップル","painappuru"], ko:["파인애플","painaepeul"], pt:["Abacaxi"], ru:["ананас","ananas"] } },
  mangga:      { img:"mango",       v:{ id:["Mangga"], en:["Mango"], ar:["مَانْجَا","māngā"], zh:["芒果","mángguǒ"], hi:["आम","ām"], es:["Mango"], fr:["Mangue"], ja:["マンゴー","mangō"], ko:["망고","manggo"], pt:["Manga"], ru:["манго","mango"] } },
  wortel:      { img:"carrot",      v:{ id:["Wortel"], en:["Carrot"], ar:["جَزَر","jazar"], zh:["胡萝卜","húluóbo"], hi:["गाजर","gājar"], es:["Zanahoria"], fr:["Carotte"], ja:["にんじん","ninjin"], ko:["당근","danggeun"], pt:["Cenoura"], ru:["морковь","morkov'"] } },
  eskrim:      { img:"icecream",    v:{ id:["Es Krim"], en:["Ice Cream"], ar:["آيْس كْرِيم","āys krīm"], zh:["冰淇淋","bīngqílín"], hi:["आइसक्रीम","āisakrīm"], es:["Helado"], fr:["Glace"], ja:["アイスクリーム","aisukurīmu"], ko:["아이스크림","aiseukeurim"], pt:["Sorvete"], ru:["мороженое","morozhenoe"] } },
  kue:         { img:"cookie",      v:{ id:["Kue"], en:["Cookie"], ar:["كَعْك","ka'k"], zh:["饼干","bǐnggān"], hi:["बिस्कुट","biskuṭ"], es:["Galleta"], fr:["Biscuit"], ja:["クッキー","kukkī"], ko:["쿠키","kuki"], pt:["Biscoito"], ru:["печенье","pechen'e"] } },
  balon:       { img:"balloon",     v:{ id:["Balon"], en:["Balloon"], ar:["بَالُون","bālūn"], zh:["气球","qìqiú"], hi:["गुब्बारा","gubbārā"], es:["Globo"], fr:["Ballon"], ja:["風船","fūsen"], ko:["풍선","pungseon"], pt:["Balão"], ru:["воздушный шар","vozdushnyy shar"] } },
  bola:        { img:"ball",        v:{ id:["Bola"], en:["Ball"], ar:["كُرَة","kura"], zh:["球","qiú"], hi:["गेंद","gend"], es:["Pelota"], fr:["Ballon"], ja:["ボール","bōru"], ko:["공","gong"], pt:["Bola"], ru:["мяч","myach"] } },
  bintang:     { img:"star",        v:{ id:["Bintang"], en:["Star"], ar:["نَجْمَة","najma"], zh:["星星","xīngxing"], hi:["तारा","tārā"], es:["Estrella"], fr:["Étoile"], ja:["星","hoshi"], ko:["별","byeol"], pt:["Estrela"], ru:["звезда","zvezda"] } },
  ikan:        { img:"fish",        v:{ id:["Ikan"], en:["Fish"], ar:["سَمَكَة","samaka"], zh:["鱼","yú"], hi:["मछली","machhlī"], es:["Pez"], fr:["Poisson"], ja:["魚","sakana"], ko:["물고기","mulgogi"], pt:["Peixe"], ru:["рыба","ryba"] } },
  burung:      { img:"bird",        v:{ id:["Burung"], en:["Bird"], ar:["طَائِر","ṭā'ir"], zh:["鸟","niǎo"], hi:["पक्षी","pakṣī"], es:["Pájaro"], fr:["Oiseau"], ja:["鳥","tori"], ko:["새","sae"], pt:["Pássaro"], ru:["птица","ptitsa"] } },
  kucing:      { img:"cat",         v:{ id:["Kucing"], en:["Cat"], ar:["قِطّ","qiṭṭ"], zh:["猫","māo"], hi:["बिल्ली","billī"], es:["Gato"], fr:["Chat"], ja:["猫","neko"], ko:["고양이","goyangi"], pt:["Gato"], ru:["кошка","koshka"] } },
  kelinci:     { img:"rabbit",      v:{ id:["Kelinci"], en:["Rabbit"], ar:["أَرْنَب","arnab"], zh:["兔子","tùzi"], hi:["खरगोश","khargosh"], es:["Conejo"], fr:["Lapin"], ja:["うさぎ","usagi"], ko:["토끼","tokki"], pt:["Coelho"], ru:["кролик","krolik"] } },
  bebek:       { img:"duck",        v:{ id:["Bebek"], en:["Duck"], ar:["بَطَّة","baṭṭa"], zh:["鸭子","yāzi"], hi:["बत्तख","battakh"], es:["Pato"], fr:["Canard"], ja:["あひる","ahiru"], ko:["오리","ori"], pt:["Pato"], ru:["утка","utka"] } },
  kupu:        { img:"butterfly",   v:{ id:["Kupu-kupu"], en:["Butterfly"], ar:["فَرَاشَة","farāsha"], zh:["蝴蝶","húdié"], hi:["तितली","titlī"], es:["Mariposa"], fr:["Papillon"], ja:["ちょうちょ","chōcho"], ko:["나비","nabi"], pt:["Borboleta"], ru:["бабочка","babochka"] } },
  ayam:        { img:"chicken",     v:{ id:["Ayam"], en:["Chicken"], ar:["دَجَاجَة","dajāja"], zh:["鸡","jī"], hi:["मुर्गी","murgī"], es:["Gallina"], fr:["Poule"], ja:["にわとり","niwatori"], ko:["닭","dak"], pt:["Galinha"], ru:["курица","kuritsa"] } },
  gajah:       { img:"elephant",    v:{ id:["Gajah"], en:["Elephant"], ar:["فِيل","fīl"], zh:["大象","dàxiàng"], hi:["हाथी","hāthī"], es:["Elefante"], fr:["Éléphant"], ja:["ぞう","zō"], ko:["코끼리","kokkiri"], pt:["Elefante"], ru:["слон","slon"] } },
  singa:       { img:"lion",        v:{ id:["Singa"], en:["Lion"], ar:["أَسَد","asad"], zh:["狮子","shīzi"], hi:["शेर","sher"], es:["León"], fr:["Lion"], ja:["ライオン","raion"], ko:["사자","saja"], pt:["Leão"], ru:["лев","lev"] } },
  kurakura:    { img:"turtle",      v:{ id:["Kura-kura"], en:["Turtle"], ar:["سُلَحْفَاة","sulaḥfā"], zh:["乌龟","wūguī"], hi:["कछुआ","kachhuā"], es:["Tortuga"], fr:["Tortue"], ja:["かめ","kame"], ko:["거북이","geobugi"], pt:["Tartaruga"], ru:["черепаха","cherepakha"] } },
  sapi:        { img:"cow",         v:{ id:["Sapi"], en:["Cow"], ar:["بَقَرَة","baqara"], zh:["奶牛","nǎiniú"], hi:["गाय","gāy"], es:["Vaca"], fr:["Vache"], ja:["うし","ushi"], ko:["소","so"], pt:["Vaca"], ru:["корова","korova"] } },
  bunga:       { img:"flower",      v:{ id:["Bunga"], en:["Flower"], ar:["زَهْرَة","zahra"], zh:["花","huā"], hi:["फूल","phūl"], es:["Flor"], fr:["Fleur"], ja:["花","hana"], ko:["꽃","kkot"], pt:["Flor"], ru:["цветок","tsvetok"] } },
  pohon:       { img:"tree",        v:{ id:["Pohon"], en:["Tree"], ar:["شَجَرَة","shajara"], zh:["树","shù"], hi:["पेड़","peṛ"], es:["Árbol"], fr:["Arbre"], ja:["木","ki"], ko:["나무","namu"], pt:["Árvore"], ru:["дерево","derevo"] } },
  rumah:       { img:"house",       v:{ id:["Rumah"], en:["House"], ar:["بَيْت","bayt"], zh:["房子","fángzi"], hi:["घर","ghar"], es:["Casa"], fr:["Maison"], ja:["家","ie"], ko:["집","jip"], pt:["Casa"], ru:["дом","dom"] } },
  mobil:       { img:"car",         v:{ id:["Mobil"], en:["Car"], ar:["سَيَّارَة","sayyāra"], zh:["汽车","qìchē"], hi:["कार","kār"], es:["Coche"], fr:["Voiture"], ja:["車","kuruma"], ko:["자동차","jadongcha"], pt:["Carro"], ru:["машина","mashina"] } },
  matahari:    { img:"sun",         v:{ id:["Matahari"], en:["Sun"], ar:["شَمْس","shams"], zh:["太阳","tàiyáng"], hi:["सूरज","sūraj"], es:["Sol"], fr:["Soleil"], ja:["太陽","taiyō"], ko:["해","hae"], pt:["Sol"], ru:["солнце","solntse"] } },
  bulan:       { img:"moon",        v:{ id:["Bulan"], en:["Moon"], ar:["قَمَر","qamar"], zh:["月亮","yuèliang"], hi:["चाँद","chānd"], es:["Luna"], fr:["Lune"], ja:["月","tsuki"], ko:["달","dal"], pt:["Lua"], ru:["луна","luna"] } },
  hati:        { img:"heart",       v:{ id:["Hati"], en:["Heart"], ar:["قَلْب","qalb"], zh:["心","xīn"], hi:["दिल","dil"], es:["Corazón"], fr:["Cœur"], ja:["ハート","hāto"], ko:["심장","simjang"], pt:["Coração"], ru:["сердце","serdtse"] } },
  payung:      { img:"umbrella",    v:{ id:["Payung"], en:["Umbrella"], ar:["مِظَلَّة","miẓalla"], zh:["雨伞","yǔsǎn"], hi:["छाता","chhātā"], es:["Paraguas"], fr:["Parapluie"], ja:["かさ","kasa"], ko:["우산","usan"], pt:["Guarda-chuva"], ru:["зонт","zont"] } },
  layangan:    { img:"kite",        v:{ id:["Layang-layang"], en:["Kite"], ar:["طَائِرَة وَرَقِيَّة","ṭā'ira waraqiyya"], zh:["风筝","fēngzheng"], hi:["पतंग","pataṅg"], es:["Cometa"], fr:["Cerf-volant"], ja:["たこ","tako"], ko:["연","yeon"], pt:["Pipa"], ru:["воздушный змей","vozdushnyy zmey"] } }
};

/* warna */
const HC_WARNA = {
  merah:  { hex:"#e63946", v:{ id:["Merah"], en:["Red"], ar:["أَحْمَر","aḥmar"], zh:["红色","hóngsè"], hi:["लाल","lāl"], es:["Rojo"], fr:["Rouge"], ja:["赤","aka"], ko:["빨강","ppalgang"], pt:["Vermelho"], ru:["красный","krasnyy"] } },
  biru:   { hex:"#2f9fd6", v:{ id:["Biru"], en:["Blue"], ar:["أَزْرَق","azraq"], zh:["蓝色","lánsè"], hi:["नीला","nīlā"], es:["Azul"], fr:["Bleu"], ja:["青","ao"], ko:["파랑","parang"], pt:["Azul"], ru:["синий","siniy"] } },
  hijau:  { hex:"#2fbd8f", v:{ id:["Hijau"], en:["Green"], ar:["أَخْضَر","akhḍar"], zh:["绿色","lǜsè"], hi:["हरा","harā"], es:["Verde"], fr:["Vert"], ja:["緑","midori"], ko:["초록","chorok"], pt:["Verde"], ru:["зелёный","zelyonyy"] } },
  kuning: { hex:"#f7b538", v:{ id:["Kuning"], en:["Yellow"], ar:["أَصْفَر","aṣfar"], zh:["黄色","huángsè"], hi:["पीला","pīlā"], es:["Amarillo"], fr:["Jaune"], ja:["黄色","kiiro"], ko:["노랑","norang"], pt:["Amarelo"], ru:["жёлтый","zhyoltyy"] } },
  ungu:   { hex:"#8b6cf0", v:{ id:["Ungu"], en:["Purple"], ar:["بَنَفْسَجِيّ","banafsajī"], zh:["紫色","zǐsè"], hi:["बैंगनी","baiṅganī"], es:["Morado"], fr:["Violet"], ja:["紫","murasaki"], ko:["보라","bora"], pt:["Roxo"], ru:["фиолетовый","fioletovyy"] } },
  jingga: { hex:"#ff9800", v:{ id:["Jingga"], en:["Orange"], ar:["بُرْتُقَالِيّ","burtuqālī"], zh:["橙色","chéngsè"], hi:["नारंगी","nāraṅgī"], es:["Naranja"], fr:["Orange"], ja:["オレンジ","orenji"], ko:["주황","juhwang"], pt:["Laranja"], ru:["оранжевый","oranzhevyy"] } },
  hitam:  { hex:"#16324f", v:{ id:["Hitam"], en:["Black"], ar:["أَسْوَد","aswad"], zh:["黑色","hēisè"], hi:["काला","kālā"], es:["Negro"], fr:["Noir"], ja:["黒","kuro"], ko:["검정","geomjeong"], pt:["Preto"], ru:["чёрный","chyornyy"] } },
  putih:  { hex:"#ffffff", v:{ id:["Putih"], en:["White"], ar:["أَبْيَض","abyaḍ"], zh:["白色","báisè"], hi:["सफ़ेद","safed"], es:["Blanco"], fr:["Blanc"], ja:["白","shiro"], ko:["하양","hayang"], pt:["Branco"], ru:["белый","belyy"] } }
};

/* angka 0–10 (ditulis dengan benar, bukan "angka 5") */
const HC_ANGKA = [
  { n:0, v:{ id:["Nol"], en:["Zero"], ar:["صِفْر","ṣifr"], zh:["零","líng"], hi:["शून्य","shūnya"], es:["Cero"], fr:["Zéro"], ja:["ゼロ","zero"], ko:["영","yeong"], pt:["Zero"], ru:["ноль","nol'"] } },
  { n:1, v:{ id:["Satu"], en:["One"], ar:["وَاحِد","wāḥid"], zh:["一","yī"], hi:["एक","ek"], es:["Uno"], fr:["Un"], ja:["いち","ichi"], ko:["하나","hana"], pt:["Um"], ru:["один","odin"] } },
  { n:2, v:{ id:["Dua"], en:["Two"], ar:["اِثْنَان","ithnān"], zh:["二","èr"], hi:["दो","do"], es:["Dos"], fr:["Deux"], ja:["に","ni"], ko:["둘","dul"], pt:["Dois"], ru:["два","dva"] } },
  { n:3, v:{ id:["Tiga"], en:["Three"], ar:["ثَلَاثَة","thalātha"], zh:["三","sān"], hi:["तीन","tīn"], es:["Tres"], fr:["Trois"], ja:["さん","san"], ko:["셋","set"], pt:["Três"], ru:["три","tri"] } },
  { n:4, v:{ id:["Empat"], en:["Four"], ar:["أَرْبَعَة","arba'ah"], zh:["四","sì"], hi:["चार","chār"], es:["Cuatro"], fr:["Quatre"], ja:["よん","yon"], ko:["넷","net"], pt:["Quatro"], ru:["четыре","chetyre"] } },
  { n:5, v:{ id:["Lima"], en:["Five"], ar:["خَمْسَة","khamsa"], zh:["五","wǔ"], hi:["पाँच","pāñch"], es:["Cinco"], fr:["Cinq"], ja:["ご","go"], ko:["다섯","daseot"], pt:["Cinco"], ru:["пять","pyat'"] } },
  { n:6, v:{ id:["Enam"], en:["Six"], ar:["سِتَّة","sitta"], zh:["六","liù"], hi:["छह","chhah"], es:["Seis"], fr:["Six"], ja:["ろく","roku"], ko:["여섯","yeoseot"], pt:["Seis"], ru:["шесть","shest'"] } },
  { n:7, v:{ id:["Tujuh"], en:["Seven"], ar:["سَبْعَة","sab'ah"], zh:["七","qī"], hi:["सात","sāt"], es:["Siete"], fr:["Sept"], ja:["なな","nana"], ko:["일곱","ilgop"], pt:["Sete"], ru:["семь","sem'"] } },
  { n:8, v:{ id:["Delapan"], en:["Eight"], ar:["ثَمَانِيَة","thamāniya"], zh:["八","bā"], hi:["आठ","āṭh"], es:["Ocho"], fr:["Huit"], ja:["はち","hachi"], ko:["여덟","yeodeol"], pt:["Oito"], ru:["восемь","vosem'"] } },
  { n:9, v:{ id:["Sembilan"], en:["Nine"], ar:["تِسْعَة","tis'ah"], zh:["九","jiǔ"], hi:["नौ","nau"], es:["Nueve"], fr:["Neuf"], ja:["きゅう","kyū"], ko:["아홉","ahop"], pt:["Nove"], ru:["девять","devyat'"] } },
  { n:10, v:{ id:["Sepuluh"], en:["Ten"], ar:["عَشَرَة","'asyarah"], zh:["十","shí"], hi:["दस","das"], es:["Diez"], fr:["Dix"], ja:["じゅう","jū"], ko:["열","yeol"], pt:["Dez"], ru:["десять","desyat'"] } }
];

/* ambil [kata, pengucapan] untuk satu bahasa */
function hcKata(entri, lang){
  const v = entri && entri.v && entri.v[lang];
  if (!v) return ["", ""];
  return [v[0] || "", v[1] || ""];
}
