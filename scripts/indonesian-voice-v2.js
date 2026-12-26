'use strict';
// Exact transcripts for the newly auditioned voice. Never derive a recording's
// transcript from changing lesson data: that could alias stale audio to new text.
module.exports=[
 ['compare-quantity','Mana yang lebih banyak?'],['compare-number','Mana bilangan yang lebih besar?'],['pattern-next','Apa gambar berikutnya?'],
 ...[['circle','lingkaran'],['square','persegi'],['triangle','segitiga'],['rectangle','persegi panjang'],['star','bintang'],['hexagon','segi enam'],['heart','hati']].map(([key,word])=>['shape-'+key,'Mana bentuk '+word+'?']),
 ['who-plays','Siapa yang mau bermain?'],
 ['math-correct','Hebat! Jawabanmu benar!'],['math-retry','Belum tepat. Coba lagi!'],['math-complete','Selesai! Kamu hebat!'],
 ...['Nol','Satu','Dua','Tiga','Empat','Lima'].map((word,n)=>['answer-'+n,'Hampir benar! '+n,'Hampir benar! '+word+'.']),
 ['where-to','Mau belajar apa hari ini?'],
 ['sub-3-1','3 dikurangi 1 sama dengan berapa?','Tiga dikurangi satu sama dengan berapa?'],
 ['praise-great','Hebat!'],['praise-super','Keren sekali!'],['praise-good','Bagus!'],['praise-perfect','Sempurna!'],
 ['try-again','Coba lagi ya','Coba lagi ya.'],
 ['letters-apple-initial','APEL. Huruf apa di awal kata APEL?','Apel. Huruf apa di awal kata apel?'],
 ['toba-00','Danau Toba. Tepati janji, dan jangan pernah malu pada keluarga sendiri.'],
 ['toba-01','Di sebuah lembah hijau di Sumatera Utara, hiduplah seorang petani muda bernama Toba. Rumahnya kecil, beratap ijuk, dan berdiri di tepi sungai yang airnya sangat jernih. Setiap pagi Toba pergi ke ladang, dan setiap sore ia duduk di batu besar sambil memancing.']
];
