/* Hitung Ceria — 17 cerita rakyat Nusantara (versi panjang untuk narasi)
   Struktur: id, judul, asal, gambar, warna, moral, durasi (perkiraan menit), halaman[12]
   Catatan: bahasa Indonesia sederhana, kalimat pendek, tanpa adegan menakutkan.
   Setiap halaman ±55–75 kata → narasi ±30 detik per halaman, lembut untuk anak 4–8 tahun. */

const HC_CERITA = [
  { id:"toba", judul:"Danau Toba", asal:"Sumatera Utara", img:"cerita-toba",
    warna:"#2f9fd6", moral:"Tepati janji, dan jangan pernah malu pada keluarga sendiri.",
    halaman:[
      "Di sebuah lembah hijau di Sumatera Utara, hiduplah seorang petani muda bernama Toba. Rumahnya kecil, beratap ijuk, dan berdiri di tepi sungai yang airnya sangat jernih. Setiap pagi Toba pergi ke ladang, dan setiap sore ia duduk di batu besar sambil memancing.",
      "Pada suatu sore, kail Toba bergetar kuat. Ia menarik talinya perlahan, dan betapa kagetnya ia melihat seekor ikan besar berwarna keemasan. Sisiknya berkilau seperti mata uang. Toba membawa ikan itu pulang dengan hati gembira.",
      "Ketika Toba hendak memasak ikan itu, tiba-tiba terdengar suara lembut memanggil namanya. Ikan keemasan itu berubah menjadi seorang perempuan cantik berpakaian putih. Namanya Putri. Ia tersenyum tenang, lalu berkata, \"Terima kasih sudah tidak menyakitiku.\"",
      "Toba jatuh hati. Ia meminta Putri menjadi istrinya. Putri bersedia, tetapi ia mengajukan satu syarat yang sangat penting. \"Jangan pernah menyebut bahwa aku berasal dari ikan,\" katanya. \"Bila janji itu dilanggar, semua akan berubah.\" Toba berjanji dengan sungguh-sungguh.",
      "Mereka menikah dan hidup bahagia. Ladang mereka subur, panen selalu melimpah. Setahun kemudian lahir seorang anak laki-laki yang mereka beri nama Samosir. Anak itu sehat, ceria, dan sangat disayangi kedua orang tuanya.",
      "Samosir tumbuh menjadi anak yang rajin membantu. Ia suka membawa bekal ayahnya ke ladang. Suatu siang, karena sangat lapar, Samosir memakan bekal itu sampai habis. Ia lupa bahwa ayahnya belum makan sama sekali.",
      "Sore itu Toba pulang dengan perut kosong dan badan lelah. Ia mencari bekalnya, tetapi hanya menemukan daun pembungkus yang kosong. Api di dalam hatinya menyala. Ia memanggil Samosir dengan suara keras, dan tanpa berpikir panjang ia berkata, \"Dasar anak ikan!\"",
      "Kata-kata itu keluar begitu saja. Sedetik kemudian, langit berubah gelap. Angin bertiup dingin, dan Putri muncul di depan pintu dengan mata berkaca-kaca. \"Ayah sudah melanggar janji,\" katanya pelan. \"Aku harus kembali.\"",
      "Putri memeluk Samosir erat-erat. Ia berpesan agar anaknya tumbuh menjadi orang yang baik dan tidak pernah malu pada ibunya. Lalu ia melangkah ke arah sungai, dan air mulai naik dengan sangat cepat.",
      "Hujan turun deras sepanjang malam. Air menutupi ladang, rumah, dan lembah. Toba berlari mencari Putri, tetapi air semakin tinggi. Ia menyesal dengan seluruh hatinya, namun janji yang sudah dilanggar tidak dapat diambil kembali.",
      "Ketika pagi tiba, lembah itu telah berubah menjadi danau yang sangat luas dan tenang. Airnya biru seperti langit. Di tengahnya berdiri sebuah pulau kecil, yang kemudian diberi nama Pulau Samosir.",
      "Orang-orang menyebut danau itu Danau Toba. Sampai hari ini, ketika angin bertiup di atas airnya, orang tua bercerita kepada anak-anaknya: jagalah janji, dan jangan pernah malu pada ibu dan ayahmu."
    ]},

  { id:"malin", judul:"Malin Kundang", asal:"Sumatera Barat", img:"cerita-malin",
    warna:"#ff7b6b", moral:"Berbakti kepada ibu adalah jalan yang paling mulia.",
    halaman:[
      "Di pesisir Sumatera Barat, dekat pantai yang ombaknya putih, tinggal seorang janda bernama Mande Rubayah bersama anaknya, Malin Kundang. Mereka hidup dari menjual kayu bakar dan ikan hasil tangkapan.",
      "Sejak kecil Malin adalah anak yang cekatan. Ia membantu ibunya mengangkat air, menyapu halaman, dan mengurut kaki ibunya yang lelah. Mande Rubayah selalu berkata, \"Kamu adalah harta ibu satu-satunya.\"",
      "Ketika Malin beranjak dewasa, ia melihat kapal besar berlabuh di pelabuhan. Ia ingin merantau, ingin mengubah nasib, ingin membahagiakan ibunya. Ia meminta izin dengan hati berdebar.",
      "Mande Rubayah terdiam lama. Air matanya jatuh, tetapi ia merelakan. Ia membekali Malin dengan sepotong kain berdoa dan sedikit uang. \"Asal kamu jangan lupa pulang,\" pesannya sambil memeluk anaknya.",
      "Malin berlayar jauh. Ia bekerja keras di atas kapal dagang, belajar berniaga, dan menyimpan setiap keping uang. Bertahun-tahun berlalu. Ia berhasil menjadi kapten kapal yang kaya dan disegani.",
      "Suatu hari Malin kembali ke kampung halaman. Kapunya besar, layarnya putih, dan ia didampingi seorang istri yang anggun. Penduduk berlari ke pelabuhan, dan kabar itu cepat sampai ke telinga Mande Rubayah.",
      "Ibu itu berlari sekuat tenaga ke tepi pantai. Tubuhnya gemetar, rambutnya sudah memutih. Ia ingin memeluk anak yang telah ia rindukan selama bertahun-tahun. Ia memanggil nama Malin dengan suara penuh haru.",
      "Tetapi Malin tidak turun. Ia malu pada istrinya dan pada tamu-tamunya. Ia melihat ibu tua yang berlumpur dan berpakaian sederhana, lalu ia berkata, \"Aku tidak mengenal perempuan itu. Ia cuma pengemis.\"",
      "Mande Rubayah terpaku. Ia tidak percaya apa yang ia dengar. Ia mengulurkan tangan sekali lagi, dan untuk kedua kalinya Malin menolaknya. Dengan suara pelan, ibu itu berkata, \"Bila benar engkau anakku, jangan durhaka.\"",
      "Ia lalu berdoa dengan tangis yang tidak tertahan. \"Ya Allah, bila benar ia anakku, tunjukkan keadilan-Mu.\" Ia tidak minta hukuman, ia hanya minta kebenaran ditegakkan.",
      "Langit tiba-tiba gelap. Angin kencang menghantam kapal. Petir menyambar layar yang putih, dan dalam hitungan detik kapal itu pecah menghantam karang. Ombak mengangkat dan melemparkan kayunya ke pantai.",
      "Pagi harinya, orang-orang menemukan batu di tepi pantai yang bentuknya seperti tubuh manusia yang menunduk. Mereka menyebutnya Batu Malin Kundang. Pesannya sederhana dan selalu diulang: sayangilah ibumu, jangan pernah malu padanya."
    ]},

  { id:"timun", judul:"Timun Mas", asal:"Jawa Tengah", img:"cerita-timun",
    warna:"#2fbd8f", moral:"Keberanian dan doa mengalahkan ketakutan.",
    halaman:[
      "Di sebuah desa di Jawa Tengah, tinggal seorang janda bernama Mbok Srini. Ia sudah lama mendambakan seorang anak. Setiap malam ia berdoa sambil menatap langit yang penuh bintang.",
      "Suatu malam, seorang raksasa hijau besar muncul di depan rumahnya. Raksasa itu memberikan sebuah biji mentimun ajaib. \"Tanamlah,\" katanya. \"Bila buahnya besar, serahkan anakmu kepadaku.\" Mbok Srini terlalu bahagia untuk menolak.",
      "Biji itu ditanam di halaman belakang. Setiap pagi Mbok Srini menyiraminya dengan air sungai. Tidak lama kemudian tumbuh sulur-sulur hijau, lalu sebuah mentimun keemasan yang besar sekali.",
      "Ketika mentimun itu dibuka, di dalamnya tidur seorang bayi perempuan yang tersenyum. Mbok Srini menangis bahagia. Ia menamai bayi itu Timun Mas. Ia merawatnya dengan penuh kasih, memberinya makan sayur, dan memeluknya setiap malam.",
      "Tahun demi tahun berlalu. Timun Mas tumbuh menjadi gadis yang pemberani, ramah, dan suka menolong tetangga. Ia tahu cerita tentang raksasa hijau yang menuntutnya, tetapi ia tidak takut. Ia berdoa dan bersiap.",
      "Suatu sore, tanah di halaman bergetar. Raksasa hijau itu datang lagi. Langkahnya berat, nafasnya berbunyi. Ia menagih janji. Mbok Srini berdiri di depan anaknya, tetapi tubuhnya gemetar hebat.",
      "Timun Mas memegang tangan ibunya. \"Percayalah, Ibu,\" katanya. Ia membawa empat bungkusan kecil yang diberikan seorang pertapa di gunung: biji mentimun, jarum, garam, dan terasi. Ia lalu berlari ke arah hutan dengan raksasa di belakangnya.",
      "Di tengah jalan, Timun Mas menebar biji mentimun. Seketika tumbuh hutan mentimun yang sangat lebat, menjulang tinggi, dan berduri. Raksasa tersangkut dan tertinggal beberapa saat, tetapi ia berhasil lolos.",
      "Timun Mas kemudian menebar jarum. Jarum-jarum itu menjadi hutan pohon bambu yang rapat. Raksasa berjalan pelan-pelan melewatinya dengan susah payah. Kakinya lecet, tetapi ia masih terus mengejar.",
      "Nafas Timun Mas mulai habis. Ia menebar garam. Ladang garam yang luas dan licin terbentang di hadapannya. Raksasa terpeleset, berdiri, jatuh lagi, berkali-kali. Namun ia tetap bangkit dan berjalan menuju sisi timur.",
      "Tinggal satu bungkusan. Timun Mas membuka terasi dan menebarnya ke arah raksasa. Awan terasi terbentuk menjadi lautan lumpur yang sangat luas dan dalam. Raksasa melangkah dan tenggelam perlahan-lahan.",
      "Timun Mas berlari pulang tanpa menoleh ke belakang. Ia memeluk ibunya erat-erat sampai keduanya menangis. Sejak hari itu, desa mereka tenang. Timun Mas hidup bahagia, dan selalu menolong orang dengan keberanian yang sama."
    ]},

  { id:"keong", judul:"Keong Mas", asal:"Jawa Timur", img:"cerita-keong",
    warna:"#8b6cf0", moral:"Kebaikan yang tulus akan berbuah manis pada akhirnya.",
    halaman:[
      "Di sebuah kerajaan di Jawa Timur, hidup dua putri yang sangat berbeda sifat. Keduanya cantik, tetapi hanya satu yang berhati mulia. Putri Candra wangi selalu membantu rakyat, sedangkan Putri Galuh Ajeng hanya memikirkan dirinya sendiri.",
      "Suatu pagi, ketika mereka berjalan-jalan di taman istana, Galuh Ajeng melihat seekor lebah yang terperangkap di kolam. Ia tidak memedulikannya. Candra wangi dengan hati-hati menolong lebah itu hingga terbang kembali.",
      "Sebagai balas budi, lebah itu memperlihatkan sebuah gua bunga di balik air terjun. Di dalamnya tumbuh pohon emas yang berbuah jubah berkilau. Jubah itu hanya bisa dipakai oleh orang yang berhati baik.",
      "Candra wangi tidak tamak. Ia mengambil satu jubah kecil saja, cukup untuk dipakai saat pesta rakyat. Namun Galuh Ajeng mengikutinya diam-diam, lalu mengambil semua jubah yang tersisa dengan tergesa-gesa.",
      "Ketika pesta tiba, Candra wangi tampil sederhana dan tetap bercahaya. Rakyat bersorak gembira. Galuh Ajeng yang memakai jubah paling indah justru terlihat kaku dan tidak bahagia. Iri hati membuat hatinya panas.",
      "Malam itu, Galuh Ajeng menemui seorang penyihir tua. Ia meminta agar kakaknya disingkirkan. Penyihir itu memberikan sebutir telur hitam. Ia dijoel dengan hati berat, karena ia sendiri tahu perbuatannya salah.",
      "Pagi berikutnya, Candra wangi tidak ditemukan di istananya. Yang tersisa hanya seekor keong emas di tepi sumur taman. Keong itu berkilau, tetapi tidak dapat berbicara. Galuh Ajeng menutup sumur itu dan berjalan pergi dengan dada yang berdebar.",
      "Beberapa bulan kemudian, seorang nenek penjual kain lewat di depan taman yang sunyi. Ia menemukan keong emas dan membawanya pulang. Ia menaruh keong itu di tempayan air agar aman.",
      "Malam itu, nenek kaget mendengar suara halus dari dapur. Sebuah masakan hangat sudah tersedia di meja, dan rumahnya telah tersapu bersih. Ia menunggu setiap malam, dan hal yang sama selalu terjadi.",
      "Suatu malam ia berpura-pura tidur. Ia melihat keong emas itu berubah menjadi perempuan cantik yang menyalakan tungku dan menyapu lantai. Nenek itu langsung memeluknya, dan Candra wangi menceritakan semuanya sambil menangis.",
      "Kabar itu menyebar sampai ke kediaman seorang pangeran dari kerajaan tetangga. Pangeran datang dan terpesona pada kebaikan hati Candra wangi. Ia menyadari bahwa ia telah lama mencari perempuan berbudi mulia.",
      "Pangeran membawa Candra wangi kembali ke istana. Ia mengunjungi tepi sumur dan berkata, \"Kalau saja ada yang meminta, aku sudah mencarinya sejak lama.\" Galuh Ajeng akhirnya mengaku dan meminta maaf. Candra wangi memaafkannya, karena kebaikan hatinya tidak pernah berubah."
    ]},

  { id:"bawang", judul:"Bawang Merah & Bawang Putih", asal:"Riau", img:"cerita-bawang",
    warna:"#f7b538", moral:"Orang yang sabar dan jujur akan menemukan kebahagiaan.",
    halaman:[
      "Di sebuah rumah di Riau, tinggal dua gadis bersaudara. Bawang Putih adalah kakak yang sabar dan lembut. Bawang Merah adalah adik yang manja dan suka memerintah. Ibu mereka sudah meninggal, dan ayah mereka bekerja jauh di seberang laut.",
      "Sejak pagi Bawang Putih sudah mencuci pakaian, menanak nasi, dan menyapu halaman. Bawang Merah hanya duduk bermalas-malasan, meminta ini dan itu. Bila Bawang Putih salah sedikit, ia marah besar.",
      "Suatu hari, ibu tiri meminta Bawang Putih mencuci kain sutra kesayangannya di sungai. Bawang Putih mengerjakannya dengan hati-hati, walau air sungai sangat dingin di pagi hari.",
      "Angin bertiup kencang. Kain sutra itu terlepas dari tangan Bawang Putih dan terbawa arus. Ia berlari mengikuti sungai sambil menangis. Ia tahu ia akan dimarahi, tetapi ia tetap mencari.",
      "Di hilir sungai, ia bertemu seorang nenek yang sedang mengerjakan jemuran. Bawang Putih menoleh dan langsung membantu mengangkat keranjang berat tanpa diminta. Ia juga menyisir rambut nenek itu yang kusut sampai rapi.",
      "Nenek itu tersenyum dan berkata, \"Kain yang kamu cari ada di gubukku. Ambillah, dan pilih juga satu labu dari rakku sebagai hadiah.\" Bawang Putih melihat banyak labu: besar, kecil, kuning, dan hijau.",
      "Bawang Putih tidak tamak. Ia memilih labu yang paling kecil dan paling jelek. \"Yang ini cukup, Nek. Terima kasih banyak,\" katanya sambil membungkuk sopan, lalu pulang dengan hati ringan.",
      "Di rumah, Bawang Merah membelah labu itu dengan pisau dapur. Betapa terkejutnya mereka: di dalam labu berisi emas berkilau, permata, dan kain sutra yang sangat halus. Seluruh rumah terang oleh cahaya emas.",
      "Ibu tiri dan Bawang Merah menjadi sangat iri. Esok paginya Bawang Merah sengaja pergi ke sungai, sengaja membuang kain, dan sengaja mencari nenek itu. Ia ingin labu yang lebih besar dan lebih banyak.",
      "Di gubuk nenek, Bawang Merah tidak membantu apa pun. Ia bahkan membanting pintu dan memilih labu terbesar dengan rakus. Nenek hanya diam sambil tersenyum tipis, karena ia tahu hati setiap orang.",
      "Sampai di rumah, Bawang Merah membelah labu raksasa itu dengan penuh harapan. Tetapi yang keluar bukan emas. Keluarlah asap tebal, kalajengking, dan udara berbau busuk yang memenuhi ruangan. Mereka batuk dan berlarian keluar.",
      "Sejak itu, Bawang Putih tetap hidup sederhana, tetapi selalu dikelilingi orang-orang yang menyayanginya. Ia menolong siapa saja tanpa mengharap balasan. Orang-orang di kampung berkata, \"Hati yang baik tidak pernah memilih hadiah yang paling besar, tetapi selalu mendapat yang paling berkah.\""
    ]},

  { id:"sangkuriang", judul:"Sangkuriang", asal:"Jawa Barat", img:"cerita-sangkuriang",
    warna:"#2f9fd6", moral:"Jangan memaksakan kehendak; terimalah kenyataan dengan lapang dada.",
    halaman:[
      "Alkisah di tanah Jawa Barat, hiduplah seorang ibu bernama Dayang Sumbi bersama anak laki-lakinya, Sangkuriang. Mereka tinggal di tepi hutan yang sejuk, dikelilingi pohon pinus dan suara burung.",
      "Sangkuriang sangat hobi berburu. Setiap hari ia masuk ke hutan dengan panah dan anjing kesayangannya, Si Tumang. Ia tidak tahu satu hal yang disembunyikan ibunya: Si Tumang adalah titisan dewa, dan ayahnya sendiri.",
      "Suatu hari Sangkuriang pulang dengan wajah gembira. Ia meletakkan hasil buruan di depan pintu sambil berkata, \"Hari ini aku berhasil, Ibu! Aku memburu seekor binatang besar di hutan.\" Ia tidak tahu itu Si Tumang.",
      "Dayang Sumbi terkejut dan marah luar biasa. Karena tidak dapat menahan diri, ia memukul kepala Sangkuriang dengan sendok nasi. Sangkuriang merasa tidak bersalah, dan hatinya sangat terluka.",
      "Malam itu Sangkuriang meninggalkan rumah. Bertahun-tahun ia mengembara ke timur, belajar silat, dan tumbuh menjadi pemuda yang kuat dan tampan. Wajahnya berubah, sehingga tak seorang pun mengenalinya.",
      "Suatu hari ia bertemu seorang perempuan cantik di tengah hutan. Mereka berbincang lama dan saling menyukai. Sangkuriang tidak mengenal bahwa perempuan itu adalah ibunya sendiri, yang tetap awet muda oleh anugerah dewata.",
      "Menjelang pernikahan, Dayang Sumbi menemukan tanda lahir di kepala pemuda itu. Ia terkejut dan sedih luar biasa. Dengan suara bergetar ia berkata, \"Aku tidak bisa menikah denganmu. Aku ibumu.\"",
      "Sangkuriang menolak percaya. Ia bersikeras menikah. Dayang Sumbi akhirnya mengajukan syarat yang menurutnya mustahil: dalam satu malam, Sangkuriang harus membendung sungai dan membuat perahu besar.",
      "Sangkuriang memanggil pasukan makhluk halus. Mereka bekerja cepat menumpuk tanah, batu, dan kayu. Sungai mulai terbendung. Perahu raksasa pun terbentuk hampir sempurna sebelum fajar.",
      "Melihat itu, Dayang Sumbi berdoa meminta pertolongan. Ia menaburkan bunga dan mengibaskan selendangnya ke arah timur. Ayam jantan pun berkokok, seolah fajar telah tiba.",
      "Makhluk-makhluk halus itu ketakutan dan berhamburan pergi. Sangkuriang marah luar biasa. Ia menendang perahu besar yang belum selesai itu, dan perahu itu terbalik menjadi sebuah gunung yang tertutup rapat.",
      "Gunung itu kini dikenal sebagai Tangkuban Perahu, yang berarti perahu terbalik. Orang-orang bercerita kepada anak cucunya: jangan memaksakan kehendak, dan terimalah kenyataan meski terasa berat."
    ]},

  { id:"lutung", judul:"Lutung Kasarung", asal:"Jawa Barat", img:"cerita-lutung",
    warna:"#2fbd8f", moral:"Ketulusan hati lebih berharga daripada rupa.",
    halaman:[
      "Di sebuah kerajaan di Jawa Barat, hiduplah dua putri bersaudara. Purbararang sangat cantik tetapi sombong. Purbasari lembut dan baik hati, tetapi ia selalu direndahkan kakaknya karena dianggap kurang cantik.",
      "Raja sudah tua dan harus memilih penggantinya. Ia melihat Purbasari lebih disayangi rakyat, jadi ia menunjuk putri bungsunya sebagai pewaris. Purbararang marah dan tidak terima.",
      "Dengan bantuan seorang dukun, Purbararang menaruh penyakit pada tubuh Purbasari. Kulit putri itu menjadi gelap dan berbintik. Purbararang menuduhnya kena kutukan dan meminta raja mengusirnya ke hutan.",
      "Purbasari pergi ke hutan tanpa membawa apa pun selain pakaian di badannya. Ia menangis di bawah pohon besar. Ia tidak mengutuk siapa pun. Ia hanya berdoa agar diberi kekuatan untuk bersabar.",
      "Di dalam hutan hiduplah seekor lutung abu-abu bernama Kasarung. Ia bukan lutung biasa: ia memiliki kesaktian dan bisa berbicara, tetapi ia memilih hidup sederhana di antara pohon-pohon tinggi.",
      "Lutung Kasarung menemani Purbasari setiap hari. Ia memandu putri itu ke mata air jernih dan mencari buah-buahan. Ketika Purbasari sedih, ia duduk di dekatnya tanpa berkata apa pun, sehingga putri itu merasa tidak sendirian.",
      "Suatu malam, Lutung Kasarung memanjat ke atas bukit dan bersemedi. Langit terbuka, dan cahaya indah turun ke bawah. Purbasari terbangun dan melihat wajahnya di cermin air: kulitnya kembali bersih dan bercahaya.",
      "Kabar itu sampai ke istana. Purbararang tidak percaya dan menantang adiknya untuk datang ke istana. Ia menyiapkan tiga ujian untuk mempermalukan Purbasari di depan seluruh rakyat.",
      "Ujian pertama: siapa yang lebih pandai menyusun rangkaian bunga. Purbararang menyuruh pelayan istana menyusun bunganya, sementara Purbasari menyusunnya sendiri dengan tangan. Hasil Purbasari jauh lebih indah.",
      "Ujian kedua: siapa yang lebih tinggi rambutnya. Rambut Purbararang menyentuh lantai, tetapi rambut Purbasari tumbuh memanjang sampai menyentuh tanah dan berkilau seperti benang emas. Rakyat bersorak.",
      "Ujian ketiga: siapa yang lebih tampan pasangannya. Purbararang memamerkan tunangannya yang gagah. Lalu Lutung Kasarung datang, dan tubuhnya berubah menjadi seorang pemuda yang sangat tampan dan berwibawa.",
      "Purbararang akhirnya menunduk dan mengaku salah. Purbasari menjadi ratu yang welas asih. Ia memaafkan kakaknya. Lutung Kasarung tinggal di istana, dan rakyat bercerita: jangan menilai orang dari rupanya, tetapi dari hatinya."
    ]},

  { id:"jaka", judul:"Jaka Tarub", asal:"Jawa Tengah", img:"cerita-jaka",
    warna:"#8b6cf0", moral:"Jangan mengambil yang bukan milik kita.",
    halaman:[
      "Di sebuah desa di Jawa Tengah, tinggal seorang pemuda bernama Jaka Tarub. Ia yatim piatu dan hidup dari berburu serta mencari kayu di hutan. Hatinya baik, tetapi ia sering bertindak tanpa berpikir panjang.",
      "Suatu pagi, ketika ia sedang berjalan di hutan, ia mendengar suara air gemercik dan tawa perempuan. Ia mendekat perlahan. Di balik rimbun pohon, ada sebuah telaga jernih yang belum pernah ia lihat.",
      "Di telaga itu, tujuh bidadari sedang mandi. Mereka tampak seperti cahaya yang menyentuh air. Jubah mereka yang berkilau diletakkan di atas batu. Jaka Tarub terpesona dan tidak dapat memalingkan pandangan.",
      "Jaka Tarub melihat salah satu bidadari bernama Nawang Wulan. Ia sangat cantik dan tampak lembut. Dengan tangan gemetar, Jaka Tarub mengambil satu jubah milik bidadari itu dan menyembunyikannya di balik pohon.",
      "Para bidadari selesai mandi dan kembali ke langit. Namun Nawang Wulan tidak menemukan jubahnya. Ia berputar-putar mencari, lalu duduk di tepi batu dan menangis. Ia tidak bisa pulang.",
      "Jaka Tarub pun muncul seolah kebetulan. Ia pura-pura menolong, menawarkan tempat tinggal, dan menyembunyikan bahwa ia tahu jubah itu ada. Nawang Wulan menerima bantuannya karena tidak ada pilihan lain.",
      "Mereka menikah dan memiliki seorang anak perempuan bernama Nawangwulan Kecil. Keluarga itu hidup sederhana, tetapi Nawang Wulan selalu melakukan hal ajaib: ia memasak nasi dalam jumlah besar hanya dengan sebutir beras.",
      "Nawang Wulan berpesan satu hal kepada suaminya. \"Jangan pernah membuka tungku nasi itu,\" katanya. Jaka Tarub berjanji. Selama beberapa tahun, ia menepati janji itu dengan sabar.",
      "Tetapi suatu hari rasa penasaran mengalahkan janjinya. Ketika Nawang Wulan sedang mencuci di sungai, Jaka Tarub membuka tungku itu. Beras sedikit itu langsung berubah menjadi sangat banyak dan tumpah ke lantai.",
      "Sejak hari itu, kesaktian Nawang Wulan hilang. Ia dengan sabar memisahkan beras dari sekam setiap hari. Tetapi ia mulai gelisah. Ia merasa ada sesuatu yang tidak diberitahukan suaminya.",
      "Suatu siang, ia mencari ke balik tumpukan kayu di rumah dan menemukan jubah berkilau miliknya. Ia terdiam lama. Air matanya jatuh. Ia tahu bahwa suaminya telah menyembunyikan kebenaran selama ini.",
      "Malam itu, Nawang Wulan memeluk anaknya dengan sangat erat. Ia membisikkan doa dan pesan agar anaknya tumbuh baik. Ia memakai jubahnya, melangkah ke halaman, dan naik ke langit menuju tempat asalnya.",
      "Jaka Tarub hanya bisa memandang langit yang terang. Ia menyesal selama hidupnya. Anaknya tumbuh menjadi perempuan yang baik, dan orang-orang berkata: jangan mengambil yang bukan milik kita, karena kejujuran jauh lebih berharga daripada apa yang ingin kita miliki."
    ]},

  { id:"ande", judul:"Ande-Ande Lumut", asal:"Jawa Timur", img:"cerita-ande",
    warna:"#2f9fd6", moral:"Kebaikan hati dan kesetiaan selalu menemukan jalannya.",
    halaman:[
      "Di sebuah desa di Jawa Timur, hidup dua putri yang sangat disayangi ayah mereka. Panji Laras dan Sekartaji. Mereka selalu bersama, seperti dua bunga dalam satu taman. Ayah mereka berjanji tidak akan memisahkan mereka.",
      "Kabar itu sampai ke telinga Klenting Kuning, ibu tiri yang culas. Ia ingin menguasai harta keluarga, dan dua putri itu dianggap penghalang. Diam-diam ia menyusun rencana yang licik.",
      "Suatu pagi, ibu tiri berpura-pura mengajak dua putri itu ke tepian kali untuk mencuci. Di tengah aliran yang deras, ia mendorong perahu mereka. Panji Laras dan Sekartaji terpisah oleh arus.",
      "Sekartaji berhasil menyelamatkan diri dan sampai di hutan. Ia berjalan tanpa arah sampai menemukan rumah seorang janda tua yang baik hati. Ia tinggal di sana dan membantu sehari-hari, meski hatinya gelisah memikirkan kakaknya.",
      "Di desa lain, hidup pemuda tampan bernama Ande-Ande Lumut. Ia dikenal gagah, adil, dan sangat dicintai rakyat. Banyak perempuan ingin menjadi istrinya, tetapi ia hanya ingin menikah dengan gadis yang berhati tulus.",
      "Kabar itu sampai ke ibu tiri. Ia datang ke rumah Ande-Ande Lumut bersama tiga putri angkatnya: Klenting Abang, Klenting Ijo, dan Klenting Putih. Ia sangat ingin salah satu anaknya dipilih.",
      "Ande-Ande Lumut tidak memilih dari rupa. Ia memberikan syarat: siapa yang berhasil mengambil barang dari sumur tua di tepi desa, dialah yang akan dinikahi. Sumur itu dalam, gelap, dan berbau lumut.",
      "Klenting Abang masuk ke sumur, lalu berteriak minta ditarik karena takut. Klenting Ijo juga sama. Klenting Putih menangis dan mundur sebelum menyentuh air. Tidak ada yang berani.",
      "Di tengah kebingungan, datang seorang gadis penuh lumpur bernama Klenting Kuning, yaitu Sekartaji yang datang mencari kakaknya. Ia turun dengan tenang, mengambil barang di dasar sumur, lalu naik tanpa mengeluh.",
      "Ande-Ande Lumut melihat lumpur di wajah gadis itu, tetapi ia melihat kesabaran dan ketulusan di matanya. Ia percaya bahwa rupa bisa dibersihkan, sedangkan hati yang baik tidak bisa dipalsukan.",
      "Ia meminta gadis itu membersihkan diri. Ketika massa dipisahkan dari wajahnya, sekalian orang terkejut: gadis itu sangat cantik, dan sebenarnya penuh cahaya. Sekartaji akhirnya menemukan kakaknya, Panji Laras, yang juga selamat.",
      "Ande-Ande Lumut menikah dengan Sekartaji. Ia juga menolong Panji Laras agar berkumpul kembali dengan keluarganya. Ibu tiri akhirnya mengaku dan menyesal. Sejak itu, orang bercerita: pilih pemimpin dari hatinya, bukan dari rupanya."
    ]},

  { id:"cindelaras", judul:"Cindelaras", asal:"Jawa Timur", img:"cerita-cindelaras",
    warna:"#f7b538", moral:"Kebenaran tidak bisa dikalahkan, meski butuh waktu.",
    halaman:[
      "Di hutan di Jawa Timur, hiduplah seorang perempuan bernama Kertaningsih bersama anaknya, Cindelaras. Mereka tinggal di gubuk sederhana dan hidup dari hasil hutan. Cindelaras tumbuh menjadi anak yang sangat pemberani.",
      "Setiap pagi, Cindelaras menuntun ayam jantan kesayangannya ke tempat terbuka. Ayam itu berasal dari telur yang ditemukan di hutan. Anehnya, ketika berkokok, suaranya terdengar jelas ke seluruh hutan.",
      "Suatu hari seekor burung elang terbang tinggi dan menjatuhkan sesuatu di dekat mereka. Ternyata itu sebuah surat. Surat itu berkata bahwa Cindelaras akan bertemu ayahnya, dan bahwa ayahnya adalah seorang raja.",
      "Cindelaras membawa surat itu kepada ibunya. Kertaningsih menangis dan menceritakan semuanya. Ayahnya adalah Raja Jenggala, yang termakan fitnah seorang pejabat licik. Ia diusir dari istana bersama ibunya.",
      "Cindelaras memutuskan untuk pergi ke istana. Ia membawa ayamnya di dalam keranjang. Ibunya memberkati kepergiannya sambil berpesan agar ia selalu jujur dan tidak sombong.",
      "Di jalan, ia bertemu dua orang bersaudara yang bertengkar tentang ayam. Cindelaras membantu mendamaikan mereka dengan sabar, lalu diberi sepotong tempe sebagai bekal. Ia terus berjalan dengan hati gembira.",
      "Di alun-alun, ayam Cindelaras pernah berkokok menantang ayam milik Raja. Sejak itu kabar menyebar bahwa ada pemuda desa yang berani menantang raja, dan raja tidak menyukainya.",
      "Raja memerintahkan ayam Cindelaras diadu dengan ayam kesayangannya. Ayam kerajaan itu berbadan besar dan gagah. Rakyat menahan napas, karena taruhannya sangat berat: nyawa.",
      "Namun ayam Cindelaras bertarung dengan tenang. Ia melompat tinggi, memukul sekali dengan tepat, dan ayam raja langsung kalah. Alun-alun bergemuruh. Cindelaras tidak bersorak, ia hanya tersenyum dan memberi hormat.",
      "Raja kagum dan memanggil pemuda itu. Ketika ia bertanya siapa namanya, Cindelaras menyebut namanya dan nama ibunya. Wajah raja langsung berubah pucat. Ia sadar pemuda itu adalah anaknya.",
      "Pejabat yang memfitnah akhirnya mengaku karena takut. Ia pernah melempar bayi Cindelaras ke hutan. Raja menangis, memeluk anaknya, dan menyesal karena telah percaya pada kabar bohong.",
      "Cindelaras dan ibunya kembali ke istana. Ia menjadi pangeran yang biasadan sering menolong rakyatnya. Rakyat selalu menceritakan: kebenaran mungkin terlambat datang, tetapi ia tidak pernah benar-benar hilang."
    ]},

  { id:"surabaya", judul:"Sura & Baya", asal:"Jawa Timur", img:"cerita-surabaya",
    warna:"#2f9fd6", moral:"Kerja sama mengalahkan permusuhan.",
    halaman:[
      "Dahulu, di muara sungai yang luas di Jawa Timur, hiduplah dua hewan penguasa wilayah. Yang pertama adalah Sura, seekor ikan hiu yang ganas dan sudah tua. Yang kedua adalah Baya, seekor buaya besar bertubuh kokoh.",
      "Mereka sebenarnya sahabat. Setiap sore mereka berkeliling mencari makan bersama. Sura menggigit bekal dan membaginya dua, dan Baya dengan ekornya mendorong makanan ke arah Sura agar tidak hilang.",
      "Suatu hari, keadaan menjadi sulit. Sungai kering, ikan menghilang, dan makanan sangat sedikit. Keduanya mulai gelisah. Perut yang lapar membuat pikiran menjadi sempit.",
      "Baya gemar makan daging besar, dan Sura gemar memangsa hewan kecil. Suatu ketika Baya memakan hewan yang juga diburu Sura. Sura merasa diambil haknya, dan sejak itu ia menyimpan hati.",
      "Desas-desus berkembang. Ada yang berkata Sura akan memakan Baya, dan ada yang berkata Baya akan menyerang Sura lebih dulu. Keduanya mulai saling curiga, padahal tidak ada yang berniat buruk.",
      "Mereka bertemu di tengah sungai untuk berbicara. Tetapi perkataan yang tenang pun terdengar seperti ancaman karena hati sudah diliputi prasangka. Percakapan berubah menjadi pertengkaran.",
      "Sura menantang Baya berkelahi. Baya menerima tantangan karena merasa harga dirinya diinjak. Keduanya sepakat bertemu di tempat terbuka di tepi laut, tempat rakyat sungai dapat menyaksikan.",
      "Pertarungan itu sangat seru. Sura menyambar dengan gigi-giginya yang tajam, sedangkan Baya memukul dengan ekor besarnya. Air memercik tinggi, pasir beterbangan, dan suara mereka terdengar sampai ke desa.",
      "Pertarungan berlangsung lama, tetapi tidak ada yang menang. Keduanya sama kuat. Sura kelelahan, Baya juga kelelahan. Keduanya tersadar bahwa mereka sedang merusak wilayah mereka sendiri.",
      "Sura berhenti lebih dulu. Ia berkata dengan nafas berat, \"Kalau kita terus begini, ikan di sungai ini habis dan kita berdua juga habis.\" Baya terdiam dan mengangguk pelan.",
      "Mereka akhirnya berdamai dan membuat kesepakatan: berbagi wilayah dan berbagi makanan. Keduanya menjaga muara dengan cara masing-masing. Sungai kembali ramai dan desa sekitar kembali hidup.",
      "Orang-orang menamai tempat itu Surabaya, dari kata Sura dan Baya. Sampai sekarang, cerita ini diingat sebagai pesan: permusuhan menghabiskan tenaga, tetapi kerja sama menghidupkan negeri."
    ]},

  { id:"banyuwangi", judul:"Banyuwangi", asal:"Jawa Timur", img:"cerita-banyuwangi",
    warna:"#8b6cf0", moral:"Kesetiaan sejati tidak akan pernah goyah.",
    halaman:[
      "Di sebuah kerajaan di ujung timur Pulau Jawa, hiduplah seorang raja yang adil bersama istrinya yang lembut dan anak mereka yang masih kecil. Kerajaan itu makmur dan rakyatnya hidup damai.",
      "Raja sering pergi keluar istana untuk urusan negara. Istrinya setia menunggu. Ia mengisi hari-hari dengan merawat anaknya dan membantu rakyat kecil. Setiap malam ia berdoa agar suaminya selalu selamat.",
      "Seorang patih muda yang ambisius menyimpan hasrat terlarang. Ia ingin merebut istri raja dan takhta kerajaan. Ia menyusun rencana yang sangat licik, karena ia tahu raja tidak akan menyerahkan keduanya dengan rela.",
      "Suatu hari, raja pergi jauh. Patih itu datang ke istana dan menyampaikan pesan palsu. Ia berkata bahwa raja meminta putranya datang ke hutan terpencil di tepi sungai untuk menerima upacara khusus.",
      "Ibunya ragu, tetapi ia selalu patuh pada perintah raja. Ia membawa anaknya yang masih balita ke dalam hutan. Di sana tidak ada upacara apa pun, hanya kesunyian dan angin yang dingin.",
      "Di tepi sungai, patih itu mengangkat tangannya. Ia berharap ibunya akan menurut karena takut. Namun ibu itu tidak takut. Ia memeluk anaknya dan berkata, \"Kerajaan adalah rumah. Aku tidak akan menodainya.\"",
      "Patih menjadi marah. Ia mengancam akan melaporkan bahwa ibunya berselingkuh. Ia meminta ibunya bersaksi palsu di depan raja. Dengan tenang, ibu itu menolak, walau ia tahu akibatnya sangat berat.",
      "Patih pulang lebih dulu dan melapor kepada raja bahwa permaisuri berkhianat. Raja sangat terkejut, lalu marah. Karena percaya pada patihnya, ia memutuskan memberi hukuman berat tanpa memeriksa lebih dulu.",
      "Ibu itu dibawa ke tepi sungai. Ia tidak membela diri dengan membalas. Ia hanya berkata, \"Bila aku bersalah, sungai ini akan keruh dan berbau. Bila aku tidak bersalah, sungai ini akan harum.\"",
      "Raja sendiri diam-diam ikut menyaksikan. Hatinya gelisah. Ketika hukuman dijalankan, air sungai itu bergolak sebentar, lalu berubah jernih dan mengeluarkan aroma wangi yang menenangkan seluruh hutan.",
      "Wangi itu menyebar jauh sampai ke istana. Rakyat menangis, dan raja jatuh berlutut menyadari kesalahannya. Ia memeriksa ulang semua laporan dan menemukan kebohongan patih itu, lalu menjatuhkan hukuman yang adil.",
      "Sejak itu sungai itu dikenal sebagai Banyuwangi, artinya air yang wangi. Rakyat bercerita kepada anak-anak mereka: kesetiaan yang jujur akan selalu terbukti, sekeras apa pun ujiannya."
    ]},

  { id:"kancil", judul:"Kancil & Buaya", asal:"Jawa", img:"cerita-kancil",
    warna:"#2fbd8f", moral:"Kepintaran tanpa kerja sama akan menipu orang lain; pintar harus disertai jujur.",
    halaman:[
      "Di dalam hutan yang lebat di Pulau Jawa, hiduplah Kancil yang kecil, lincah, dan sangat cerdik. Ia hebat mencari akal, tetapi sering memakai akalnya untuk kebaikan dirinya sendiri saja.",
      "Suatu siang Kancil merasa haus dan ingin makan buah yang segar. Di seberang sungai ada pohon jambu yang berbuah lebat dan manis. Sayangnya, sungai itu lebar dan airnya sangat dalam.",
      "Kancil duduk di tepi sungai sambil memikirkan cara menyeberang. Ia melongok ke air dan melihat banyak sekali buaya berjemur, seolah menjadi batu yang bergerigi.",
      "Kancil memanggil salah satu buaya. Buaya besar itu muncul dengan mata tajam. \"Ada apa, Kancil? Aku sedang lapar, jangan banyak bicara,\" katanya dengan suara berat.",
      "Kancil tidak takut. Ia berkata perlahan, \"Aku diutus raja hutan untuk menghitung berapa banyak buaya di sungai ini. Kalau kalian mau berderet ke seberang, aku bisa menghitung dengan tepat dan raja akan memberi hadiah.\"",
      "Buaya itu terlihat tertarik. Ia memang suka dipuji dan suka hadiah. Ia memanggil seluruh barisan buaya, dan dalam waktu singkat mereka sudah berderet dari tepi ke tepi. Langit seperti tertutup punggung mereka.",
      "Kancil melompat ke punggung buaya pertama. \"Satu,\" katanya. Ia melompat ke punggung buaya kedua. \"Dua.\" Ia melompat satu demi satu, sambil menghitung dengan suara nyaring dan wajah serius.",
      "Sampai di buaya terakhir, Kancil melompat ke tepi sebelah. Ia berputar dan menghitung dengan lengkap. Buaya-buaya itu menunggu dengan harap, karena mereka percaya penghitungan itu penting.",
      "Kancil tertawa kecil lalu berkata, \"Terima kasih, jumlah kalian sudah kuhitung. Tidak ada hadiah, tetapi aku tidak jadi dimakan.\" Ia langsung berlari ke arah pohon jambu, meninggalkan buaya yang terkejut dan marah.",
      "Kancil makan sepuasnya di bawah pohon. Namun ia tidak menyadari sesuatu: sejak hari itu, seluruh buaya di sungai mengingat wajahnya. Tidak ada lagi yang mau menolong Kancil menyeberang.",
      "Beberapa hari kemudian, Kancil sakit dan tidak bisa berenang sendiri. Ia membutuhkan bantuan, tetapi buaya hanya menatap dari jauh. Akal yang dipakai menipu ternyata menutup pintu pertolongan.",
      "Kancil akhirnya belajar dua hal: cerdik itu baik, tetapi menipu itu merugikan diri sendiri. Ia kemudian tumbuh menjadi hewan yang pintar sekaligus jujur, dan sejak itu ia punya banyak sahabat."
    ]},

  { id:"kancil2", judul:"Kancil & Harimau", asal:"Jawa", img:"cerita-kancil2",
    warna:"#ff7b6b", moral:"Jangan sombong pada yang lemah; kekuatan sejati ada pada akal dan keberanian.",
    halaman:[
      "Di tepi hutan hidup seekor harimau yang sangat kuat dan sangat sombong. Ia suka berjalan di jalan kecil di hutan, seolah seluruh hutan itu miliknya. Semua hewan menghindar saat melihat belangnya.",
      "Suatu pagi, harimau bertemu Kancil di jalan setapak. Harimau tertawa keras dan berkata, \"Hai kancil kecil, minggir! Aku yang paling kuat di hutan ini. Aku bisa menghentak tanah dan semua binatang lari.\"",
      "Kancil tidak segera menyingkir. Ia menatap harimau dengan tenang, lalu berkata, \"Tuan Harimau memang kuat. Tetapi ada yang lebih kuat darimu. Ia tinggal di dasar kolam itu, dan ia menantangmu.\"",
      "Harimau terkejut dan marah. Tidak ada yang boleh lebih kuat darinya. \"Tunjukkan padaku!\" katanya. Kancil membawa harimau ke tepi kolam yang jernih, tempat air diam seperti cermin.",
      "Di permukaan air, terlihat bayangan harimau sendiri. Karena angin kecil, bayangan itu bergerak seperti hendak menerkam. Harimau mengira itu binatang lain yang menantangnya.",
      "Harimau menggeram. Bayangan itu juga menggeram. Ia mencakar udara. Bayangan itu mencakar balik. Semakin ia marah, semakin bayangan itu terlihat seperti lawan yang mengejek.",
      "\"Turun ke sini!\" bentak harimau ke arah permukaan air. Tidak ada jawaban, hanya pantulan suaranya sendiri. Kancil menahan tawa dan tidak memberi tahu rahasianya.",
      "Harimau tidak dapat menahan diri. Ia melompat ke dalam kolam dengan seluruh tenaganya. Air memercik tinggi, dan suara gedebuk itu terdengar sampai ke tepi hutan.",
      "Di dalam air, harimau kebingungan. Ia tidak menemukan lawan. Ia hanya melihat dirinya sendiri. Ia berenang berputar-putar sampai lelah, lalu naik ke tepi dengan tubuh basah dan napas berat.",
      "Kancil berkata dengan suara tenang, \"Tuan, lawan yang tadi adalah bayangan Tuan sendiri. Tuan kalah bukan karena ada yang lebih kuat, tetapi karena Tuan melawan diri sendiri.\"",
      "Harimau terdiam lama. Ia merasa malu, bukan karena kalah, tetapi karena ia sudah sombong. Ia melihat Kancil yang kecil, yang berani menegurnya tanpa membalas dengan kekerasan.",
      "Sejak hari itu, harimau tidak lagi berjalan menakut-nakuti hewan lain. Rakyat hutan belajar bahwa kekuatan tidak diukur dari besar tubuh, tetapi dari cara berpikir dan keberanian menegur yang salah."
    ]},

  { id:"batu", judul:"Batu Menangis", asal:"Kalimantan Barat", img:"cerita-batu",
    warna:"#2f9fd6", moral:"Jangan pernah menyakiti hati orang tua.",
    halaman:[
      "Di sebuah desa di Kalimantan Barat, hiduplah seorang janda bernama Tantri bersama anak perempuannya, Darmi. Mereka hidup sederhana dari menjual hasil kebun dan mencari kayu di hutan.",
      "Tantri sangat mencintai anaknya. Setiap pagi ia bangun sebelum matahari terbit untuk menyiapkan sarapan. Ia selalu menyisakan makanan paling enak untuk Darmi, sedangkan ia sendiri makan sekadarnya.",
      "Darmi tumbuh menjadi gadis yang cantik, tetapi sayangnya ia mulai malu pada ibunya. Ia malu karena ibunya bekerja di ladang, berpakaian sederhana, dan kadang pulang dengan tangan kotor.",
      "Ketika Darmi berumur lima belas tahun, ia berubah menjadi pemuda yang angkuh. Ia tidak mau berjalan di samping ibunya ke pasar. Ia meminta ibunya berjalan di belakang dan tidak memanggil namanya.",
      "Tantri sangat sedih, tetapi ia tetap mencoba bersikap lembut. Ia percaya anaknya akan menyadari kesalahannya. Maka ia terus menemani Darmi, meskipun harus berjalan lima langkah di belakangnya.",
      "Suatu sore, mereka pergi ke pasar desa untuk menjual hasil kebun. Darmi berjalan paling depan dengan pakaian paling bagus. Tantri di belakang, membawa keranjang yang berat, dan menyeka keringatnya dengan lengan.",
      "Di tengah jalan, seorang pembeli bertanya kepada Darmi, \"Siapa perempuan tua yang di belakangmu itu?\" Darmi menjawab keras, \"Itu bukan ibuku. Dia hanya pembantu yang ikut.\"",
      "Tantri mendengar semuanya. Air matanya jatuh dan tidak bisa berhenti. Ia tidak marah, tetapi ia berhenti berjalan. Ia menatap anaknya, sambil memeluk keranjang di depannya.",
      "Dari langit tiba-tiba turun cahaya putih. Tubuh Darmi mulai berubah. Kakinya mengeras menjadi batu, kemudian pinggangnya, dadanya, sampai lehernya. Ia tidak bisa bergerak maupun berkata.",
      "Tantri menjerit dan memeluk anaknya, tetapi semua telah terlambat. Ia hanya bisa memeluk setengah tubuh yang telah berubah menjadi batu. Ia menangis sepanjang malam, tanpa henti.",
      "Pagi berikutnya, orang-orang berkumpul. Batu itu berbentuk tubuh seorang gadis, dan dari matanya mengalir tetesan air yang tidak pernah kering. Anehnya, air itu terasa hangat.",
      "Rakyat menamai batu itu Batu Menangis. Sampai hari ini, cerita ini diceritakan agar anak-anak tidak pernah malu pada orang tua, sebab kasih ibu tidak dapat diganti oleh apa pun."
    ]},

  { id:"putrihijau", judul:"Putri Hijau", asal:"Aceh", img:"cerita-putrihijau",
    warna:"#2fbd8f", moral:"Kebaikan dan keberanian seorang perempuan bisa menyelamatkan banyak orang.",
    halaman:[
      "Di Kerajaan Deli, wilayah pesisir Sumatera yang berudara hangat, hiduplah seorang raja dengan dua anaknya. Anak pertama laki-laki bernama Mambang Yazid. Anak kedua perempuan, sangat cantik, dan selalu berpakaian hijau.",
      "Putri itu dikenal sebagai Putri Hijau. Kulitnya bersinar dan suaranya sangat merdu. Rakyat menyayanginya karena ia suka turun ke desa dan mengajar anak-anak menabuh gendang dan menyanyi.",
      "Kabar tentang kecantikan Putri Hijau sampai ke kerajaan tetangga. Raja itu mengirim utusan untuk melamar. Ia datang dengan hadiah banyak, tetapi niatnya tidak baik: ia ingin menguasai seluruh wilayah.",
      "Putri Hijau menolak dengan sopan. Ia berkata, \"Aku tidak ingin dinikahi karena hartamu, tetapi karena hatimu. Bila tujuanmu bukan mencintai rakyatku, aku memilih tetap tinggal di sini.\"",
      "Raja itu sangat marah. Ia mengirim pasukan besar dengan kapal-kapal yang memenuhi lautan. Mereka berlayar untuk menaklukkan Kerajaan Deli dan mengambil Putri Hijau dengan paksa.",
      "Rakyat panik. Sebagian ingin melarikan diri ke hutan. Putri Hijau berdiri di depan mereka. Ia berkata, \"Jangan takut. Aku tidak akan menikah dengan laki-laki yang membawa bencana untuk kita.\"",
      "Abangnya, Mambang Yazid, memimpin pertahanan. Ia mengatur rakyat membuat benteng dari kayu. Putri Hijau sendiri mengatur dapur umum, membuat bubur hangat dan membagi air minum untuk semua yang berjaga.",
      "Pasukan besar itu tiba, tetapi rakyat Deli tidak mundur. Mereka bertahan dengan gencar berpikir. Malam hari, mereka membakar api unggun di pantai sejauh mata memandang, seolah jumlah mereka tak terhitung.",
      "Laut itu tertutup cahaya. Dari kejauhan, pasukan penyerang mengira Kerajaan Deli sangat besar dan siap siaga. Ketakutan merambat ke dalam pasukan itu, dan keributan pecah di antara kapal-kapal mereka.",
      "Dengan bantuan cuaca buruk, kapal-kapal itu terombang-ambing dan pecah. Banyak yang tenggelam sebelum menyentuh pantai. Rakyat Deli menang tanpa perlu berperang besar-besaran.",
      "Putri Hijau lalu dikenal sebagai perempuan yang tidak hanya cantik, tetapi juga berani dan pintar mengatur. Ia akhirnya menikah dengan orang yang benar-benar mencintai rakyatnya, bukan dengan orang yang ingin menguasainya.",
      "Hingga kini, orang bercerita: kecantikan yang paling kuat bukan yang terlihat, tetapi yang melindungi orang banyak dan tidak menundukkan kepala pada orang yang tidak adil."
    ]},

  { id:"bromo", judul:"Gunung Bromo", asal:"Jawa Timur", img:"cerita-bromo",
    warna:"#f7b538", moral:"Doa yang tulus dengan pengorbanan yang benar akan mendatangkan berkah.",
    halaman:[
      "Di tengah hamparan pasir luas di Jawa Timur, berdirilah kerajaan yang damai. Rajanya bernama Raja Joko Seger, dan permaisurinya bernama Roro Anteng. Mereka dicintai rakyat, tetapi belum dikaruniai seorang anak.",
      "Setiap malam mereka berdoa dan bertapa memohon ke hadirat Yang Maha Kuasa. Bertahun-tahun mereka menunggu. Rakyat pun menunggu bersama mereka, karena mereka ingin seorang pewaris takhta.",
      "Suatu malam, ketika mereka bersemedi, terdengar suara dari dalam cahaya. Suara itu berkata bahwa permohonan mereka akan dikabulkan dengan syarat: anak terakhir mereka harus mereka persembahkan ke gunung.",
      "Roro Anteng menangis mendengar syarat itu, tetapi ia percaya pada doa. Ia menyanggupinya dengan hati yang penuh harap. Tidak lama kemudian, ia mengandung. Kabar itu tersiar ke seluruh negeri.",
      "Roro Anteng melahirkan banyak anak, satu demi satu. Anak-anak itu tumbuh bijak, saling menjaga, dan sangat disayangi rakyat. Negeri itu menjadi semakin makmur dan hidup penuh tawa.",
      "Tetapi ada satu hal yang membuat Roro Anteng gelisah setiap malam. Syarat yang dulu ia sampaikan belum ditunaikan. Ia menunduk dan berdoa agar diberi jalan yang paling baik bagi semua.",
      "Ia melahirkan anak terakhir yang dinamai Raden Kusuma. Anak itu sangat lembut dan sangat dicintai kakak-kakaknya. Roro Anteng memeluknya lama sekali sambil menangis dan berdoa.",
      "Untuk menghindari pengorbanan, keluarga kerajaan mencoba menawarkan harta yang banyak. Tetapi gunung itu tetap diam. Akhirnya Raden Kusuma sendiri berkata dengan tenang, \"Bila ini jalan terbaik untuk keluarga kita, aku siap.\"",
      "Rakyat menangis. Kakak-kakaknya memeluk adik mereka erat-erat, lalu merelakan. Kusuma dibawa ke puncak gunung dengan pakaian yang paling indah, ditemani doa dari seluruh negeri.",
      "Tiba-tiba gunung itu bergemuruh. Asap dan api naik tinggi ke langit. Sebelum cahaya itu menutup puncak, terdengar suara Kusuma berpesan agar rakyat menjaga persaudaraan dan menghentikan perselisihan.",
      "Segera setelah itu, dari kawah keluar suara-suara indah seperti musik. Rakyat percaya bahwa suara itu adalah anak-anak mereka yang hadir kembali dalam bentuk yang berbeda, untuk menjaga negeri.",
      "Gunung itu kini dikenal sebagai Gunung Bromo. Udara dingin di bawahnya, dan suara gemuruh dari kawahnya selalu dikenang. Rakyat bercerita: doa yang tulus harus disertai tindakan yang benar, dan keberanian harus lahir dari kasih pada keluarga."
    ]}
];

/* data ringkas untuk tampilan */
if (typeof window !== "undefined") window.HC_CERITA = HC_CERITA;
