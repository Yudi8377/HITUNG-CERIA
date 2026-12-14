#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Sumber data Kata Kerja dalam 11 bahasa.

Jalankan `python3 tools/kosakata-kerja-11.py` untuk membangkitkan
`app/js/kosakata-kerja-11.js`. Setiap kata berisi (teks, transliterasi);
transliterasi disediakan untuk Arab, Mandarin, Hindi, Jepang, Korea, dan Rusia.
"""
import json
import sys
from pathlib import Path

LANGUAGES = ("id", "en", "ar", "zh", "hi", "es", "fr", "ja", "ko", "pt", "ru")
NEEDS_TRANSLITERATION = ("ar", "zh", "hi", "ja", "ko", "ru")
ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "app" / "js" / "kosakata-kerja-11.js"


def entry(key, emoji, id_, en, ar, zh, hi, es, fr, ja, ko, pt, ru):
    """Bentuk satu entri dengan urutan bahasa tetap agar mudah diaudit."""
    return {
        "k": key,
        "emoji": emoji,
        "kata": {
            language: [word, latin]
            for language, (word, latin) in zip(
                LANGUAGES, (id_, en, ar, zh, hi, es, fr, ja, ko, pt, ru)
            )
        },
    }


VERBS = [
    # 12 kata awal dipertahankan dengan urutan dan kunci Indonesia yang sama.
    entry("makan", "🍽️", ("makan", ""), ("eat", ""), ("يَأْكُل", "yaʾkul"), ("吃", "chī"), ("खाना", "khānā"), ("comer", ""), ("manger", ""), ("食べる", "taberu"), ("먹다", "meokda"), ("comer", ""), ("есть", "yest'")),
    entry("minum", "🥤", ("minum", ""), ("drink", ""), ("يَشْرَب", "yasyrab"), ("喝", "hē"), ("पीना", "pīnā"), ("beber", ""), ("boire", ""), ("飲む", "nomu"), ("마시다", "masida"), ("beber", ""), ("пить", "pit'")),
    entry("tidur", "😴", ("tidur", ""), ("sleep", ""), ("يَنَام", "yanām"), ("睡觉", "shuìjiào"), ("सोना", "sonā"), ("dormir", ""), ("dormir", ""), ("寝る", "neru"), ("자다", "jada"), ("dormir", ""), ("спать", "spat'")),
    entry("duduk", "🪑", ("duduk", ""), ("sit", ""), ("يَجْلِس", "yajlis"), ("坐", "zuò"), ("बैठना", "baiṭhnā"), ("sentarse", ""), ("s'asseoir", ""), ("座る", "suwaru"), ("앉다", "anjda"), ("sentar-se", ""), ("сидеть", "sidet'")),
    entry("berdiri", "🧍", ("berdiri", ""), ("stand", ""), ("يَقِف", "yaqif"), ("站", "zhàn"), ("खड़ा होना", "khaṛā honā"), ("ponerse de pie", ""), ("se tenir debout", ""), ("立つ", "tatsu"), ("서다", "seoda"), ("ficar de pé", ""), ("стоять", "stoyat'")),
    entry("berjalan", "🚶", ("berjalan", ""), ("walk", ""), ("يَمْشِي", "yamsyī"), ("走路", "zǒulù"), ("चलना", "calnā"), ("caminar", ""), ("marcher", ""), ("歩く", "aruku"), ("걷다", "geotda"), ("andar", ""), ("ходить", "khodit'")),
    entry("berlari", "🏃", ("berlari", ""), ("run", ""), ("يَجْرِي", "yajrī"), ("跑步", "pǎobù"), ("दौड़ना", "dauṛnā"), ("correr", ""), ("courir", ""), ("走る", "hashiru"), ("달리다", "dallida"), ("correr", ""), ("бегать", "begat'")),
    entry("membaca", "📖", ("membaca", ""), ("read", ""), ("يَقْرَأ", "yaqraʾ"), ("读书", "dúshū"), ("पढ़ना", "paṛhnā"), ("leer", ""), ("lire", ""), ("読む", "yomu"), ("읽다", "ikda"), ("ler", ""), ("читать", "chitat'")),
    entry("menulis", "✍️", ("menulis", ""), ("write", ""), ("يَكْتُب", "yaktub"), ("写", "xiě"), ("लिखना", "likhnā"), ("escribir", ""), ("écrire", ""), ("書く", "kaku"), ("쓰다", "sseuda"), ("escrever", ""), ("писать", "pisat'")),
    entry("bermain", "🧸", ("bermain", ""), ("play", ""), ("يَلْعَب", "yalʿab"), ("玩", "wán"), ("खेलना", "khelnā"), ("jugar", ""), ("jouer", ""), ("遊ぶ", "asobu"), ("놀다", "nolda"), ("brincar", ""), ("играть", "igrat'")),
    entry("mendengar", "👂", ("mendengar", ""), ("listen", ""), ("يَسْمَع", "yasmaʿ"), ("听", "tīng"), ("सुनना", "sunnā"), ("escuchar", ""), ("écouter", ""), ("聞く", "kiku"), ("듣다", "deutda"), ("ouvir", ""), ("слушать", "slushat'")),
    entry("melihat", "👀", ("melihat", ""), ("see", ""), ("يَنْظُر", "yanẓur"), ("看", "kàn"), ("देखना", "dekhnā"), ("ver", ""), ("voir", ""), ("見る", "miru"), ("보다", "boda"), ("ver", ""), ("смотреть", "smotret'")),

    # 35 kata tambahan yang dekat dengan rutinitas dan aktivitas anak.
    entry("bangun", "⏰", ("bangun", ""), ("wake up", ""), ("يَسْتَيْقِظ", "yastayqiẓ"), ("醒来", "xǐnglái"), ("जागना", "jāgnā"), ("despertarse", ""), ("se réveiller", ""), ("起きる", "okiru"), ("일어나다", "ireonada"), ("acordar", ""), ("просыпаться", "prosypat'sya")),
    entry("mandi", "🛁", ("mandi", ""), ("bathe", ""), ("يَسْتَحِمّ", "yastaḥimm"), ("洗澡", "xǐzǎo"), ("नहाना", "nahānā"), ("bañarse", ""), ("prendre un bain", ""), ("お風呂に入る", "ofuro ni hairu"), ("목욕하다", "mogyokhada"), ("tomar banho", ""), ("купаться", "kupat'sya")),
    entry("mencuci", "🧼", ("mencuci", ""), ("wash", ""), ("يَغْسِل", "yaġsil"), ("洗", "xǐ"), ("धोना", "dhonā"), ("lavar", ""), ("laver", ""), ("洗う", "arau"), ("씻다", "ssitda"), ("lavar", ""), ("мыть", "myt'")),
    entry("menyikat gigi", "🪥", ("menyikat gigi", ""), ("brush teeth", ""), ("يُفَرِّشُ أَسْنَانَه", "yufarrišu asnānah"), ("刷牙", "shuāyá"), ("दाँत साफ़ करना", "dā̃t sāf karnā"), ("cepillarse los dientes", ""), ("se brosser les dents", ""), ("歯を磨く", "ha o migaku"), ("이를 닦다", "ireul dakda"), ("escovar os dentes", ""), ("чистить зубы", "chistit' zuby")),
    entry("berpakaian", "👕", ("berpakaian", ""), ("get dressed", ""), ("يَرْتَدِي", "yartadī"), ("穿衣服", "chuān yīfu"), ("कपड़े पहनना", "kapaṛe pahanā"), ("vestirse", ""), ("s'habiller", ""), ("服を着る", "fuku o kiru"), ("옷을 입다", "oseul ipda"), ("vestir-se", ""), ("одеваться", "odevat'sya")),
    entry("membuka", "🚪", ("membuka", ""), ("open", ""), ("يَفْتَح", "yaftaḥ"), ("打开", "dǎkāi"), ("खोलना", "kholnā"), ("abrir", ""), ("ouvrir", ""), ("開ける", "akeru"), ("열다", "yeolda"), ("abrir", ""), ("открывать", "otkryvat'")),
    entry("menutup", "🚪", ("menutup", ""), ("close", ""), ("يُغْلِق", "yuġliq"), ("关上", "guānshàng"), ("बंद करना", "band karnā"), ("cerrar", ""), ("fermer", ""), ("閉める", "shimeru"), ("닫다", "datda"), ("fechar", ""), ("закрывать", "zakryvat'")),
    entry("mengambil", "🤲", ("mengambil", ""), ("take", ""), ("يَأْخُذ", "yaʾkhuḏ"), ("拿", "ná"), ("उठाना", "uṭhānā"), ("recoger", ""), ("prendre", ""), ("取る", "toru"), ("집다", "jipda"), ("pegar", ""), ("брать", "brat'")),
    entry("memberi", "🎁", ("memberi", ""), ("give", ""), ("يُعْطِي", "yuʿṭī"), ("给", "gěi"), ("देना", "denā"), ("dar", ""), ("donner", ""), ("あげる", "ageru"), ("주다", "juda"), ("dar", ""), ("давать", "davat'")),
    entry("membawa", "🎒", ("membawa", ""), ("carry", ""), ("يَحْمِل", "yaḥmil"), ("带", "dài"), ("ले जाना", "le jānā"), ("llevar", ""), ("porter", ""), ("運ぶ", "hakobu"), ("나르다", "nareuda"), ("carregar", ""), ("нести", "nesti")),
    entry("melempar", "⚾", ("melempar", ""), ("throw", ""), ("يَرْمِي", "yarmī"), ("扔", "rēng"), ("फेंकना", "pheṅknā"), ("lanzar", ""), ("lancer", ""), ("投げる", "nageru"), ("던지다", "deonjida"), ("arremessar", ""), ("бросать", "brosat'")),
    entry("menangkap", "🥎", ("menangkap", ""), ("catch", ""), ("يَلْتَقِط", "yaltaqiṭ"), ("接住", "jiēzhù"), ("पकड़ना", "pakaṛnā"), ("atrapar", ""), ("attraper", ""), ("捕まえる", "tsukamaeru"), ("잡다", "japda"), ("pegar", ""), ("ловить", "lovit'")),
    entry("menendang", "⚽", ("menendang", ""), ("kick", ""), ("يَرْكُل", "yarkul"), ("踢", "tī"), ("लात मारना", "lāt mārnā"), ("patear", ""), ("donner un coup de pied", ""), ("蹴る", "keru"), ("차다", "chada"), ("chutar", ""), ("пинать", "pinat'")),
    entry("melompat", "🦘", ("melompat", ""), ("jump", ""), ("يَقْفِز", "yaqfiz"), ("跳", "tiào"), ("कूदना", "kūdnā"), ("saltar", ""), ("sauter", ""), ("跳ぶ", "tobu"), ("뛰다", "ttwida"), ("pular", ""), ("прыгать", "prygat'")),
    entry("menari", "💃", ("menari", ""), ("dance", ""), ("يَرْقُص", "yarquṣ"), ("跳舞", "tiàowǔ"), ("नाचना", "nācnā"), ("bailar", ""), ("danser", ""), ("踊る", "odoru"), ("춤추다", "chumchuda"), ("dançar", ""), ("танцевать", "tantsevat'")),
    entry("bernyanyi", "🎤", ("bernyanyi", ""), ("sing", ""), ("يُغَنِّي", "yuġannī"), ("唱歌", "chànggē"), ("गाना", "gānā"), ("cantar", ""), ("chanter", ""), ("歌う", "utau"), ("노래하다", "noraehada"), ("cantar", ""), ("петь", "pet'")),
    entry("berbicara", "💬", ("berbicara", ""), ("talk", ""), ("يَتَكَلَّم", "yatakallam"), ("说话", "shuōhuà"), ("बात करना", "bāt karnā"), ("hablar", ""), ("parler", ""), ("話す", "hanasu"), ("말하다", "malhada"), ("falar", ""), ("говорить", "govorit'")),
    entry("tersenyum", "😊", ("tersenyum", ""), ("smile", ""), ("يَبْتَسِم", "yabtasim"), ("微笑", "wēixiào"), ("मुस्कुराना", "muskurānā"), ("sonreír", ""), ("sourire", ""), ("微笑む", "hohoemu"), ("미소 짓다", "miso jitda"), ("sorrir", ""), ("улыбаться", "ulybat'sya")),
    entry("tertawa", "😆", ("tertawa", ""), ("laugh", ""), ("يَضْحَك", "yaḍḥak"), ("笑", "xiào"), ("हँसना", "hãsnā"), ("reír", ""), ("rire", ""), ("笑う", "warau"), ("웃다", "utda"), ("rir", ""), ("смеяться", "smeyat'sya")),
    entry("menangis", "😢", ("menangis", ""), ("cry", ""), ("يَبْكِي", "yabkī"), ("哭", "kū"), ("रोना", "ronā"), ("llorar", ""), ("pleurer", ""), ("泣く", "naku"), ("울다", "ulda"), ("chorar", ""), ("плакать", "plakat'")),
    entry("menggambar", "🎨", ("menggambar", ""), ("draw", ""), ("يَرْسُم", "yarsum"), ("画画", "huàhuà"), ("चित्र बनाना", "citra banānā"), ("dibujar", ""), ("dessiner", ""), ("描く", "kaku"), ("그리다", "geurida"), ("desenhar", ""), ("рисовать", "risovat'")),
    entry("mewarnai", "🖍️", ("mewarnai", ""), ("color", ""), ("يُلَوِّن", "yulawwin"), ("涂色", "túsè"), ("रंग भरना", "raṅg bharanā"), ("colorear", ""), ("colorier", ""), ("色を塗る", "iro o nuru"), ("색칠하다", "saekchilhada"), ("colorir", ""), ("раскрашивать", "raskrashivat'")),
    entry("menghitung", "🔢", ("menghitung", ""), ("count", ""), ("يَعُدّ", "yaʿudd"), ("数数", "shǔshù"), ("गिनना", "ginnā"), ("contar", ""), ("compter", ""), ("数える", "kazoeru"), ("세다", "seda"), ("contar", ""), ("считать", "schitat'")),
    entry("belajar", "📚", ("belajar", ""), ("learn", ""), ("يَتَعَلَّم", "yataʿallam"), ("学习", "xuéxí"), ("सीखना", "sīkhnā"), ("aprender", ""), ("apprendre", ""), ("習う", "narau"), ("배우다", "baeuda"), ("aprender", ""), ("учиться", "uchit'sya")),
    entry("mengajar", "🧑‍🏫", ("mengajar", ""), ("teach", ""), ("يُعَلِّم", "yuʿallim"), ("教", "jiāo"), ("सिखाना", "sikhānā"), ("enseñar", ""), ("enseigner", ""), ("教える", "oshieru"), ("가르치다", "gareuchida"), ("ensinar", ""), ("учить", "uchit'")),
    entry("membantu", "🤝", ("membantu", ""), ("help", ""), ("يُسَاعِد", "yusāʿid"), ("帮助", "bāngzhù"), ("मदद करना", "madad karnā"), ("ayudar", ""), ("aider", ""), ("手伝う", "tetsudau"), ("돕다", "dopda"), ("ajudar", ""), ("помогать", "pomogat'")),
    entry("memasak", "🍳", ("memasak", ""), ("cook", ""), ("يَطْبُخ", "yaṭbukh"), ("做饭", "zuòfàn"), ("पकाना", "pakānā"), ("cocinar", ""), ("cuisiner", ""), ("料理する", "ryōri suru"), ("요리하다", "yorihada"), ("cozinhar", ""), ("готовить", "gotovit'")),
    entry("menyapu", "🧹", ("menyapu", ""), ("sweep", ""), ("يَكْنُس", "yaknus"), ("扫地", "sǎodì"), ("झाड़ू लगाना", "jhāṛū lagānā"), ("barrer", ""), ("balayer", ""), ("掃く", "haku"), ("쓸다", "sseulda"), ("varrer", ""), ("подметать", "podmetat'")),
    entry("menyiram", "💧", ("menyiram", ""), ("water plants", ""), ("يَسْقِي", "yasqī"), ("浇水", "jiāoshuǐ"), ("पानी देना", "pānī denā"), ("regar", ""), ("arroser", ""), ("水をやる", "mizu o yaru"), ("물을 주다", "mureul juda"), ("regar", ""), ("поливать", "polivat'")),
    entry("mendorong", "🛒", ("mendorong", ""), ("push", ""), ("يَدْفَع", "yadfaʿ"), ("推", "tuī"), ("धक्का देना", "dhakkā denā"), ("empujar", ""), ("pousser", ""), ("押す", "osu"), ("밀다", "milda"), ("empurrar", ""), ("толкать", "tolkat'")),
    entry("menarik", "🪢", ("menarik", ""), ("pull", ""), ("يَسْحَب", "yasḥab"), ("拉", "lā"), ("खींचना", "khīñcnā"), ("tirar", ""), ("tirer", ""), ("引く", "hiku"), ("당기다", "dangida"), ("puxar", ""), ("тянуть", "tyanut'")),
    entry("berenang", "🏊", ("berenang", ""), ("swim", ""), ("يَسْبَح", "yasbaḥ"), ("游泳", "yóuyǒng"), ("तैरना", "tairnā"), ("nadar", ""), ("nager", ""), ("泳ぐ", "oyogu"), ("수영하다", "suyeonghada"), ("nadar", ""), ("плавать", "plavat'")),
    entry("memanjat", "🧗", ("memanjat", ""), ("climb", ""), ("يَتَسَلَّق", "yatasallaq"), ("爬", "pá"), ("चढ़ना", "caṛhnā"), ("trepar", ""), ("grimper", ""), ("登る", "noboru"), ("오르다", "oreuda"), ("escalar", ""), ("взбираться", "vzbirat'sya")),
    entry("terbang", "🦋", ("terbang", ""), ("fly", ""), ("يَطِير", "yaṭīr"), ("飞", "fēi"), ("उड़ना", "uṛnā"), ("volar", ""), ("voler", ""), ("飛ぶ", "tobu"), ("날다", "nalda"), ("voar", ""), ("летать", "letat'")),
    entry("bersepeda", "🚲", ("bersepeda", ""), ("ride a bicycle", ""), ("يَرْكَبُ الدَّرَّاجَة", "yarkab ad-darrājah"), ("骑自行车", "qí zìxíngchē"), ("साइकिल चलाना", "sāikil calānā"), ("montar en bicicleta", ""), ("faire du vélo", ""), ("自転車に乗る", "jitensha ni noru"), ("자전거를 타다", "jajeongeoreul tada"), ("andar de bicicleta", ""), ("ездить на велосипеде", "yezdit' na velosipede")),
]


def masalah():
    errors = []
    keys = [item["k"] for item in VERBS]
    if len(VERBS) < 47:
        errors.append(f"jumlah kata kerja {len(VERBS)}; minimum 47")
    if len(keys) != len(set(keys)):
        errors.append("ada kunci kata kerja duplikat")
    for item in VERBS:
        if set(item["kata"]) != set(LANGUAGES):
            errors.append(f"{item['k']}: peta bahasa tidak lengkap")
            continue
        if item["kata"]["id"][0] != item["k"]:
            errors.append(f"{item['k']}: teks Indonesia harus sama dengan kunci")
        for language in LANGUAGES:
            pair = item["kata"][language]
            if len(pair) != 2 or not pair[0].strip():
                errors.append(f"{item['k']}/{language}: teks kosong atau format salah")
            if language in NEEDS_TRANSLITERATION and (len(pair) < 2 or not pair[1].strip()):
                errors.append(f"{item['k']}/{language}: transliterasi kosong")
    return errors


def javascript():
    data = json.dumps(VERBS, ensure_ascii=False, indent=2)
    return (
        "/* Dibangkitkan dari tools/kosakata-kerja-11.py — jangan edit manual. */\n"
        f"const HC_KERJA_11 = {data};\n"
        "const HC_KERJA = HC_KERJA_11.map(x => [\n"
        "  x.k, x.kata.ar[0], x.kata.ar[1], x.kata.id[0], x.emoji\n"
        "]);\n"
    )


def main():
    errors = masalah()
    if errors:
        print("Data kata kerja bermasalah:")
        for error in errors:
            print(" -", error)
        return 1
    expected = javascript()
    if "--check" in sys.argv:
        current = OUTPUT.read_text(encoding="utf-8") if OUTPUT.exists() else ""
        if current != expected:
            print(f"{OUTPUT.relative_to(ROOT)} belum sinkron; jalankan generator.")
            return 1
        print(f"ok: {len(VERBS)} kata kerja, {len(LANGUAGES)} bahasa; JS sinkron.")
        return 0
    OUTPUT.write_text(expected, encoding="utf-8")
    print(f"dibuat {OUTPUT.relative_to(ROOT)}: {len(VERBS)} kata kerja × {len(LANGUAGES)} bahasa")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
