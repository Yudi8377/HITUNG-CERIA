#!/usr/bin/env python3
"""kosakata-11.py — kosakata anak TK/PAUD dalam 11 bahasa.

Sumber tunggal untuk:
  app/js/kosakata-11.js   (data yang dibaca halaman Kosakata)
  tools/gen-kosakata-11.py (pembuat klip suara audio/kosakata11/<bhs>/<kunci>.mp3)

Kunci kata = kunci bahasa Indonesia yang sudah dipakai aplikasi
(mis. "apel", "kucing", "matahari") sehingga tema, emoji, dan susunan
kartu tetap sama seperti sebelumnya.

Bahasa: id, en, ar, zh, hi, es, fr, ja, ko, pt, ru
Aturan penulisan: lihat catatan di bawah setiap tabel.
"""

URUT = ["id", "en", "ar", "zh", "hi", "es", "fr", "ja", "ko", "pt", "ru"]

NAMA_BHS = {
    "id": "Indonesia", "en": "English", "ar": "العربية", "zh": "中文", "hi": "हिन्दी",
    "es": "Español", "fr": "Français", "ja": "日本語", "ko": "한국어", "pt": "Português",
    "ru": "Русский",
}
BENDERA = {"id": "🇮🇩", "en": "🇬🇧", "ar": "🇸🇦", "zh": "🇨🇳", "hi": "🇮🇳", "es": "🇪🇸",
           "fr": "🇫🇷", "ja": "🇯🇵", "ko": "🇰🇷", "pt": "🇧🇷", "ru": "🇷🇺"}

# ---------------------------------------------------------------------------
# BUAH & MAKANAN
# ---------------------------------------------------------------------------
BUAH = {
 "apel":      ("apel","apple","تُفَّاحَة|tuffāḥah","苹果","píngguǒ","सेब","seb","manzana","pomme","りんご","ringo","사과","sagwa","maçã","яблоко","yabloko"),
 "pisang":    ("pisang","banana","مَوْز|mauz","香蕉","xiāngjiāo","केला","kelā","plátano","banane","バナナ","banana","바나나","banana","banana","банан","banan"),
 "jeruk":     ("jeruk","orange","بُرْتُقَال|burtuqāl","橙子","chéngzi","संतरा","santarā","naranja","orange","オレンジ","orenji","오렌지","orenji","laranja","апельсин","apel'sin"),
 "anggur":    ("anggur","grapes","عِنَب|ʿinab","葡萄","pútao","अंगूर","aṅgūr","uvas","raisin","ぶどう","budō","포도","podo","uva","виноград","vinograd"),
 "semangka":  ("semangka","watermelon","بِطِّيخ|biṭṭīkh","西瓜","xīguā","तरबूज़","tarbūz","sandía","pastèque","すいか","suika","수박","subak","melancia","арбуз","arbuz"),
 "nanas":     ("nanas","pineapple","أَنَانَاس|anānās","菠萝","bōluó","अनानास","anānās","piña","ananas","パイナップル","painappuru","파인애플","painaepeul","abacaxi","ананас","anas"),
 "mangga":    ("mangga","mango","مَانْجُو|mānjū","芒果","mángguǒ","आम","ām","mango","mangue","マンゴー","mangō","망고","manggo","manga","манго","mango"),
 "ceri":      ("ceri","cherry","كَرَز|karaz","樱桃","yīngtáo","चेरी","cerī","cereza","cerise","さくらんぼ","sakuranbo","체리","cheri","cereja","вишня","vishnya"),
 "delima":    ("delima","pomegranate","رُمَّان|rummān","石榴","shíliú","अनार","anār","granada","grenade","ざくろ","zakuro","석류","seongnyu","romã","гранат","granat"),
 "stroberi":  ("stroberi","strawberry","فَرَاوِلَة|farāwilah","草莓","cǎoméi","स्ट्रॉबेरी","sṭrāberī","fresa","fraise","いちご","ichigo","딸기","ttalgi","morango","земляника","zemlyanika"),
 "lemon":     ("lemon","lemon","لَيْمُون|laimūn","柠檬","níngméng","नींबू","nīmbū","limón","citron","レモン","remon","레몬","remon","limão","лимон","limon"),
 "kelapa":    ("kelapa","coconut","جَوْزُ الْهِنْد|jauz al-hind","椰子","yēzi","नारियल","nāriyal","coco","noix de coco","やし","yashi","코코넛","kokoneot","coco","кокос","kokos"),
 "roti":      ("roti","bread","خُبْز|khubz","面包","miànbāo","रोटी","roṭī","pan","pain","パン","pan","빵","ppang","pão","хлеб","khleb"),
 "kue":       ("kue","cake","كَعْك|kaʿk","蛋糕","dàngāo","केक","kek","pastel","gâteau","ケーキ","kēki","케이크","keikeu","bolo","торт","tort"),
 "susu":      ("susu","milk","حَلِيب|ḥalīb","牛奶","niúnǎi","दूध","dūdh","leche","lait","牛乳","gyūnyū","우유","uyu","leite","молоко","moloko"),
 "air":       ("air","water","مَاء|māʾ","水","shuǐ","पानी","pānī","agua","eau","水","mizu","물","mul","água","вода","voda"),
 "nasi":      ("nasi","rice","أَرُز|aruz","米饭","mǐfàn","चावल","cāval","arroz","riz","ご飯","gohan","밥","bap","arroz","рис","ris"),
 "telur":     ("telur","egg","بَيْضَة|baiḍah","鸡蛋","jīdàn","अंडा","aṇḍā","huevo","œuf","たまご","tamago","달걀","dalgyal","ovo","яйцо","yaytso"),
 "keju":      ("keju","cheese","جُبْن|jubn","奶酪","nǎilào","पनीर","panīr","queso","fromage","チーズ","chīzu","치즈","chijeu","queijo","сыр","syr"),
 "eskrim":    ("eskrim","ice cream","آيْس كِرِيم|āys kirīm","冰淇淋","bīngqílín","आइसक्रीम","āisakrīm","helado","glace","アイスクリーム","aisukurīmu","아이스크림","aiseukeurim","sorvete","мороженое","morozhenoye"),
 "madu":      ("madu","honey","عَسَل|ʿasal","蜂蜜","fēngmì","शहद","śahad","miel","miel","はちみつ","hachimitsu","꿀","kkul","mel","мёд","myod"),
 "sayur":     ("sayur","vegetables","خُضَار|khuḍār","蔬菜","shūcài","सब्ज़ी","sabzī","verduras","légumes","やさい","yasai","채소","chaeso","legumes","овощи","ovoshchi"),
 "wortel":    ("wortel","carrot","جَزَر|jazar","胡萝卜","húluóbo","गाजर","gājar","zanahoria","carotte","にんじん","ninjin","당근","danggeun","cenoura","морковь","morkov'"),
 "tomat":     ("tomat","tomato","طَمَاطِم|ṭamāṭim","西红柿","xīhóngshì","टमाटर","ṭamāṭar","tomate","tomate","トマト","tomato","토마토","tomato","tomate","помидор","pomidor"),
 "jagung":    ("jagung","corn","ذُرَة|żurah","玉米","yùmǐ","मक्का","makkā","maíz","maïs","とうもろこし","tōmorokoshi","옥수수","oksusu","milho","кукуруза","kukuruza"),
 "kentang":   ("kentang","potato","بَطَاطَا|baṭāṭā","土豆","tǔdòu","आलू","ālū","patata","pomme de terre","じゃがいも","jagaimo","감자","gamja","batata","картофель","kartofel'"),
}

# ---------------------------------------------------------------------------
# HEWAN
# ---------------------------------------------------------------------------
HEWAN = {
 "kucing":    ("kucing","cat","قِطّ|qiṭṭ","猫","māo","बिल्ली","billī","gato","chat","ねこ","neko","고양이","goyangi","gato","кошка","koshka"),
 "anjing":    ("anjing","dog","كَلْب|kalb","狗","gǒu","कुत्ता","kuttā","perro","chien","いぬ","inu","개","gae","cachorro","собака","sobaka"),
 "bebek":     ("bebek","duck","بَطَّة|baṭṭah","鸭子","yāzi","बत्तख","battakh","pato","canard","あひる","ahiru","오리","ori","pato","утка","utka"),
 "ayam":      ("ayam","chicken","دَجَاجَة|dajājah","鸡","jī","मुर्गी","murgī","gallina","poule","にわとり","niwatori","닭","dak","galinha","курица","kuritsa"),
 "sapi":      ("sapi","cow","بَقَرَة|baqarah","牛","niú","गाय","gāy","vaca","vache","うし","ushi","소","so","vaca","корова","korova"),
 "kambing":   ("kambing","goat","عَنْز|ʿanz","山羊","shānyáng","बकरी","bakrī","cabra","chèvre","やぎ","yagi","염소","yeomso","cabra","коза","koza"),
 "domba":     ("domba","sheep","خَرُوف|kharūf","绵羊","miányáng","भेड़","bheṛ","oveja","mouton","ひつじ","hitsuji","양","yang","ovelha","овца","ovtsa"),
 "kuda":      ("kuda","horse","حِصَان|ḥiṣān","马","mǎ","घोड़ा","ghoṛā","caballo","cheval","うま","uma","말","mal","cavalo","лошадь","loshad'"),
 "kelinci":   ("kelinci","rabbit","أَرْنَب|arnab","兔子","tùzi","खरगोश","khargoś","conejo","lapin","うさぎ","usagi","토끼","tokki","coelho","кролик","krolik"),
 "singa":     ("singa","lion","أَسَد|asad","狮子","shīzi","शेर","śer","león","lion","ライオン","raion","사자","saja","leão","лев","lev"),
 "harimau":   ("harimau","tiger","نَمِر|namir","老虎","lǎohǔ","बाघ","bāgh","tigre","tigre","とら","tora","호랑이","horangi","tigre","тигр","tigr"),
 "gajah":     ("gajah","elephant","فِيل|fīl","大象","dàxiàng","हाथी","hāthī","elefante","éléphant","ぞう","zō","코끼리","kokkiri","elefante","слон","slon"),
 "ikan":      ("ikan","fish","سَمَكَة|samakah","鱼","yú","मछली","machlī","pez","poisson","さかな","sakana","물고기","mulgogi","peixe","рыба","ryba"),
 "burung":    ("burung","bird","طَائِر|ṭāʾir","鸟","niǎo","पक्षी","pakṣī","pájaro","oiseau","とり","tori","새","sae","pássaro","птица","ptitsa"),
 "kupu-kupu": ("kupu-kupu","butterfly","فَرَاشَة|farāsyah","蝴蝶","húdié","तितली","titlī","mariposa","papillon","ちょう","chō","나비","nabi","borboleta","бабочка","babochka"),
 "kura-kura": ("kura-kura","turtle","سُلَحْفَاة|sulaḥfāh","乌龟","wūguī","कछुआ","kachuā","tortuga","tortue","かめ","kame","거북이","geobugi","tartaruga","черепаха","cherepakha"),
 "katak":     ("katak","frog","ضِفْدَع|ḍifdaʿ","青蛙","qīngwā","मेंढक","meṇḍhak","rana","grenouille","かえる","kaeru","개구리","gaeguri","rã","лягушка","lyagushka"),
 "monyet":    ("monyet","monkey","قِرْد|qird","猴子","hóuzi","बंदर","bandar","mono","singe","さる","saru","원숭이","wonsungi","macaco","обезьяна","obez'yana"),
 "beruang":   ("beruang","bear","دُبّ|dubb","熊","xióng","भालू","bhālū","oso","ours","くま","kuma","곰","gom","urso","медведь","medved'"),
 "lebah":     ("lebah","bee","نَحْلَة|naḥlah","蜜蜂","mìfēng","मधुमक्खी","madhumakkhī","abeja","abeille","はち","hachi","벌","beol","abelha","пчела","pchela"),
 "semut":     ("semut","ant","نَمْلَة|namlah","蚂蚁","mǎyǐ","चींटी","chīṇṭī","hormiga","fourmi","あり","ari","개미","gaemi","formiga","муравей","muravey"),
 "ulat":      ("ulat","caterpillar","دُودَة|dūdah","毛毛虫","máomaochóng","इल्ली","illī","oruga","chenille","いもむし","imomushi","애벌레","aebeolle","lagarta","гусеница","gusenitsa"),
 "pinguin":   ("pinguin","penguin","بِطْرِيق|biṭrīq","企鹅","qǐ'é","पेंगुइन","peṅguin","pingüino","pingouin","ペンギン","pingin","펭귄","penggwin","pinguim","пингвин","pingvin"),
 "zirafah":   ("zirafah","giraffe","زَرَافَة|zarāfah","长颈鹿","chángjǐnglù","जिराफ़","jirāf","jirafa","girafe","きりん","kirin","기린","girin","girafa","жираф","zhiraf"),
 "gurita":    ("gurita","octopus","أُخْطُبُوط|ukhṭubūṭ","章鱼","zhāngyú","ऑक्टोपस","okṭopas","pulpo","pieuvre","たこ","tako","문어","muneo","polvo","осьминог","os'minog"),
 "ikan hiu":  ("ikan hiu","shark","قِرْش|qirsh","鲨鱼","shāyú","शार्क","śārk","tiburón","requin","さめ","same","상어","sang-eo","tubarão","акула","akula"),
}

# ---------------------------------------------------------------------------
# TUBUH
# ---------------------------------------------------------------------------
TUBUH = {
 "mata":     ("mata","eye","عَيْن|ʿain","眼睛","yǎnjing","आँख","āṅkh","ojo","œil","め","me","눈","nun","olho","глаз","glaz"),
 "hidung":   ("hidung","nose","أَنْف|anf","鼻子","bízi","नाक","nāk","nariz","nez","はな","hana","코","ko","nariz","нос","nos"),
 "mulut":    ("mulut","mouth","فَم|fam","嘴","zuǐ","मुँह","mũh","boca","bouche","くち","kuchi","입","ip","boca","рот","rot"),
 "telinga":  ("telinga","ear","أُذُن|udhun","耳朵","ěrduo","कान","kān","oreja","oreille","みみ","mimi","귀","gwi","orelha","ухо","ukho"),
 "tangan":   ("tangan","hand","يَد|yad","手","shǒu","हाथ","hāth","mano","main","て","te","손","son","mão","рука","ruka"),
 "kaki":     ("kaki","leg","رِجْل|rijl","腿","tuǐ","पैर","pair","pierna","jambe","あし","ashi","다리","dari","perna","нога","noga"),
 "rambut":   ("rambut","hair","شَعْر|syaʿr","头发","tóufa","बाल","bāl","pelo","cheveux","かみ","kami","머리카락","meorikarak","cabelo","волосы","volosy"),
 "gigi":     ("gigi","tooth","سِنّ|sinn","牙齿","yáchǐ","दाँत","dāṅt","diente","dent","は","ha","이","i","dente","зуб","zub"),
 "lidah":    ("lidah","tongue","لِسَان|lisān","舌头","shétou","जीभ","jībh","lengua","langue","した","shita","혀","hyeo","língua","язык","yazyk"),
 "perut":    ("perut","stomach","بَطْن|baṭn","肚子","dùzi","पेट","peṭ","barriga","ventre","おなか","onaka","배","bae","barriga","живот","zhivot"),
 "jantung":  ("jantung","heart","قَلْب|qalb","心脏","xīnzàng","दिल","dil","corazón","cœur","しんぞう","shinzō","심장","simjang","coração","сердце","serdtse"),
}

# ---------------------------------------------------------------------------
# RUMAH & BENDA
# ---------------------------------------------------------------------------
RUMAH = {
 "rumah":        ("rumah","house","بَيْت|bait","房子","fángzi","घर","ghar","casa","maison","いえ","ie","집","jip","casa","дом","dom"),
 "pintu":        ("pintu","door","بَاب|bāb","门","mén","दरवाज़ा","darvāzā","puerta","porte","ドア","doa","문","mun","porta","дверь","dver'"),
 "jendela":      ("jendela","window","نَافِذَة|nāfidhah","窗户","chuānghu","खिड़की","khiṛkī","ventana","fenêtre","まど","mado","창문","changmun","janela","окно","okno"),
 "kursi":        ("kursi","chair","كُرْسِيّ|kursī","椅子","yǐzi","कुर्सी","kursī","silla","chaise","いす","isu","의자","uija","cadeira","стул","stul"),
 "meja":         ("meja","table","طَاوِلَة|ṭāwilah","桌子","zhuōzi","मेज़","mez","mesa","table","つくえ","tsukue","책상","chaeksang","mesa","стол","stol"),
 "tempat tidur": ("tempat tidur","bed","سَرِير|sarīr","床","chuáng","बिस्तर","bistar","cama","lit","ベッド","beddo","침대","chimdae","cama","кровать","krovat'"),
 "buku":         ("buku","book","كِتَاب|kitāb","书","shū","किताब","kitāb","libro","livre","ほん","hon","책","chaek","livro","книга","kniga"),
 "pensil":       ("pensil","pencil","قَلَم رَصَاص|qalam raṣāṣ","铅笔","qiānbǐ","पेंसिल","pensil","lápiz","crayon","えんぴつ","enpitsu","연필","yeonpil","lápis","карандаш","karandash"),
 "tas":          ("tas","bag","حَقِيبَة|ḥaqībah","书包","shūbāo","बस्ता","bastā","bolsa","sac","かばん","kaban","가방","gabang","bolsa","сумка","sumka"),
 "sepatu":       ("sepatu","shoes","حِذَاء|ḥidhāʾ","鞋子","xiézi","जूता","jūtā","zapatos","chaussures","くつ","kutsu","신발","sinbal","sapato","обувь","obuv'"),
 "baju":         ("baju","shirt","قَمِيص|qamīṣ","衣服","yīfu","कमीज़","kamīz","camisa","chemise","シャツ","shatsu","옷","ot","camisa","рубашка","rubashka"),
 "topi":         ("topi","hat","قُبَّعَة|qubbaʿah","帽子","màozi","टोपी","ṭopī","sombrero","chapeau","ぼうし","bōshi","모자","moja","chapéu","шапка","shapka"),
 "jam":          ("jam","clock","سَاعَة|sāʿah","钟","zhōng","घड़ी","ghaṛī","reloj","horloge","とけい","tokei","시계","sigye","relógio","часы","chasy"),
 "kunci":        ("kunci","key","مِفْتَاح|miftāḥ","钥匙","yàoshi","चाबी","chābī","llave","clé","かぎ","kagi","열쇠","yeolsoe","chave","ключ","klyuch"),
 "sendok":       ("sendok","spoon","مِلْعَقَة|milʿaqah","勺子","sháozi","चम्मच","chammach","cuchara","cuillère","スプーン","supūn","숟가락","sutgarak","colher","ложка","lozhka"),
 "gelas":        ("gelas","glass","كُوب|kūb","杯子","bēizi","गिलास","gilās","vaso","verre","コップ","koppu","컵","keop","copo","стакан","stakan"),
 "piring":       ("piring","plate","صَحْن|ṣaḥn","盘子","pánzi","थाली","thālī","plato","assiette","さら","sara","접시","jeopsi","prato","тарелка","tarelka"),
 "sabun":        ("sabun","soap","صَابُون|ṣābūn","肥皂","féizào","साबुन","sābun","jabón","savon","せっけん","sekken","비누","binu","sabão","мыло","mylo"),
 "handuk":       ("handuk","towel","مِنْشَفَة|minsyafah","毛巾","máojīn","तौलिया","tauliyā","toalla","serviette","タオル","taoru","수건","sugeon","toalha","полотенце","polotentse"),
 "lampu":        ("lampu","lamp","مِصْبَاح|miṣbāḥ","灯","dēng","लैंप","laimp","lámpara","lampe","ランプ","ranpu","램프","raempeu","lâmpada","лампа","lampa"),
 "bola":         ("bola","ball","كُرَة|kurah","球","qiú","गेंद","gend","pelota","ballon","ボール","bōru","공","gong","bola","мяч","myach"),
 "balon":        ("balon","balloon","بَالُون|bālūn","气球","qìqiú","गुब्बारा","gubbārā","globo","ballon de baudruche","ふうせん","fūsen","풍선","pungseon","balão","воздушный шар","vozdushnyy shar"),
 "layang-layang":("layang-layang","kite","طَائِرَة وَرَقِيَّة|ṭāʾirah waraqiyyah","风筝","fēngzheng","पतंग","pataṅg","cometa","cerf-volant","たこ","tako","연","yeon","pipa","воздушный змей","vozdushnyy zmey"),
 "mobil":        ("mobil","car","سَيَّارَة|sayyārah","汽车","qìchē","कार","kār","coche","voiture","くるま","kuruma","자동차","jadongcha","carro","машина","mashina"),
 "sepeda":       ("sepeda","bicycle","دَرَّاجَة|darrājah","自行车","zìxíngchē","साइकिल","sāikil","bicicleta","vélo","じてんしゃ","jitensha","자전거","jajeongeo","bicicleta","велосипед","velosiped"),
 "pesawat":      ("pesawat","airplane","طَائِرَة|ṭāʾirah","飞机","fēijī","हवाई जहाज़","havāī jahāz","avión","avion","ひこうき","hikōki","비행기","bihaenggi","avião","самолёт","samolyot"),
 "kapal":        ("kapal","ship","سَفِينَة|safīnah","船","chuán","जहाज़","jahāz","barco","bateau","ふね","fune","배","bae","navio","корабль","korabl'"),
 "kereta":       ("kereta","train","قِطَار|qiṭār","火车","huǒchē","रेलगाड़ी","relgāṛī","tren","train","でんしゃ","densha","기차","gicha","trem","поезд","poyezd"),
 "payung":       ("payung","umbrella","مِظَلَّة|miẓallah","雨伞","yǔsǎn","छाता","chhātā","paraguas","parapluie","かさ","kasa","우산","usan","guarda-chuva","зонт","zont"),
 "amplop":       ("amplop","envelope","ظَرْف|ẓarf","信封","xìnfēng","लिफ़ाफ़ा","lifāfā","sobre","enveloppe","ふうとう","fūtō","봉투","bongtu","envelope","конверт","konvert"),
 "bendera":      ("bendera","flag","عَلَم|ʿalam","旗子","qízi","झंडा","jhaṇḍā","bandera","drapeau","はた","hata","깃발","gitbal","bandeira","флаг","flag"),
 "rumah sakit":  ("rumah sakit","hospital","مُسْتَشْفَى|mustasyfā","医院","yīyuàn","अस्पताल","aspataal","hospital","hôpital","びょういん","byōin","병원","byeongwon","hospital","больница","bol'nitsa"),
 "sekolah":      ("sekolah","school","مَدْرَسَة|madrasah","学校","xuéxiào","स्कूल","skūl","escuela","école","がっこう","gakkō","학교","hakgyo","escola","школа","shkola"),
 "masjid":       ("masjid","mosque","مَسْجِد|masjid","清真寺","qīngzhēnsì","मस्जिद","masjid","mezquita","mosquée","モスク","mosuku","모스크","moseukeu","mesquita","мечеть","mechet'"),
}

# ---------------------------------------------------------------------------
# ALAM & LAIN
# ---------------------------------------------------------------------------
ALAM = {
 "bintang":  ("bintang","star","نَجْم|najm","星星","xīngxing","तारा","tārā","estrella","étoile","ほし","hoshi","별","byeol","estrela","звезда","zvezda"),
 "bulan":    ("bulan","moon","قَمَر|qamar","月亮","yuèliang","चाँद","chāṅd","luna","lune","つき","tsuki","달","dal","lua","луна","luna"),
 "matahari": ("matahari","sun","شَمْس|syams","太阳","tàiyáng","सूरज","sūraj","sol","soleil","たいよう","taiyō","해","hae","sol","солнце","solntse"),
 "awan":     ("awan","cloud","غَيْم|ġaim","云","yún","बादल","bādal","nube","nuage","くも","kumo","구름","gureum","nuvem","облако","oblako"),
 "hujan":    ("hujan","rain","مَطَر|maṭar","雨","yǔ","बारिश","bāriś","lluvia","pluie","あめ","ame","비","bi","chuva","дождь","dozhd'"),
 "pohon":    ("pohon","tree","شَجَرَة|syajarah","树","shù","पेड़","peṛ","árbol","arbre","き","ki","나무","namu","árvore","дерево","derevo"),
 "bunga":    ("bunga","flower","زَهْرَة|zahrah","花","huā","फूल","phūl","flor","fleur","はな","hana","꽃","kkot","flor","цветок","tsvetok"),
 "rumput":   ("rumput","grass","عُشْب|ʿusyb","草","cǎo","घास","ghās","hierba","herbe","くさ","kusa","풀","pul","grama","трава","trava"),
 "gunung":   ("gunung","mountain","جَبَل|jabal","山","shān","पहाड़","pahāṛ","montaña","montagne","やま","yama","산","san","montanha","гора","gora"),
 "laut":     ("laut","sea","بَحْر|baḥr","海","hǎi","समुद्र","samudra","mar","mer","うみ","umi","바다","bada","mar","море","more"),
 "pasir":    ("pasir","sand","رَمْل|raml","沙子","shāzi","रेत","ret","arena","sable","すな","suna","모래","morae","areia","песок","pesok"),
 "tanah":    ("tanah","ground","تُرَاب|turāb","土地","tǔdì","ज़मीन","zamīn","tierra","terre","つち","tsuchi","땅","ttang","terra","земля","zemlya"),
 "api":      ("api","fire","نَار|nār","火","huǒ","आग","āg","fuego","feu","ひ","hi","불","bul","fogo","огонь","ogon'"),
 "es":       ("es","ice","ثَلْج|ṡalj","冰","bīng","बर्फ़","barf","hielo","glace","こおり","kōri","얼음","eoreum","gelo","лёд","lyod"),
 "angin":    ("angin","wind","رِيح|rīḥ","风","fēng","हवा","havā","viento","vent","かぜ","kaze","바람","baram","vento","ветер","veter"),
 "warna":    ("warna","colour","لَوْن|laun","颜色","yánsè","रंग","raṅg","color","couleur","いろ","iro","색깔","saekkkal","cor","цвет","tsvet"),
 "angka":    ("angka","number","رَقَم|raqam","数字","shùzì","अंक","aṅk","número","nombre","すうじ","sūji","숫자","sutja","número","число","chislo"),
 "huruf":    ("huruf","letter","حَرْف|ḥarf","字母","zìmǔ","अक्षर","akṣar","letra","lettre","もじ","moji","글자","geulja","letra","буква","bukva"),
}

SEMUA = {}
for bagian in (BUAH, HEWAN, TUBUH, RUMAH, ALAM):
    SEMUA.update(bagian)

TEMA_KUNCI = {}
for nama, bagian in (("buah", BUAH), ("hewan", HEWAN), ("tubuh", TUBUH), ("rumah", RUMAH), ("alam", ALAM)):
    for k in bagian:
        TEMA_KUNCI[k] = nama


def baris(kunci):
    """kembalikan dict bahasa -> (kata, transliterasi) untuk satu kunci Indonesia"""
    d = SEMUA[kunci]
    hasil = {"id": (d[0], ""), "en": (d[1], "")}
    ar_kata, ar_tr = d[2].split("|")
    hasil["ar"] = (ar_kata, ar_tr)
    hasil["zh"] = (d[3], d[4])
    hasil["hi"] = (d[5], d[6])
    hasil["es"] = (d[7], "")
    hasil["fr"] = (d[8], "")
    hasil["ja"] = (d[9], d[10])
    hasil["ko"] = (d[11], d[12])
    hasil["pt"] = (d[13], "")
    hasil["ru"] = (d[14], d[15])
    return hasil


def __masalah():
    """pemeriksaan ejaan & kelengkapan"""
    m = []
    for k, d in SEMUA.items():
        if len(d) != 16:
            m.append(f"{k}: kolom {len(d)} (harus 16)")
        for i, x in enumerate(d):
            if not str(x).strip():
                m.append(f"{k}: kolom {i} kosong")
        b = baris(k)
        for l in URUT:
            if l not in b or not b[l][0].strip():
                m.append(f"{k}: bahasa {l} kosong")
        # transliterasi Latin tidak boleh kosong untuk ar/ja/ko/ru/zh/hi
        for l in ("ar", "ja", "ko", "ru", "zh", "hi"):
            if not b[l][1].strip():
                m.append(f"{k}: transliterasi {l} kosong")
    return m


if __name__ == "__main__":
    print("jumlah kata:", len(SEMUA))
    for t in ("buah", "hewan", "tubuh", "rumah", "alam"):
        print(" ", t, sum(1 for v in TEMA_KUNCI.values() if v == t))
    sisa = __masalah()
    print("MASALAH:", len(sisa))
    for x in sisa[:20]:
        print("  -", x)
