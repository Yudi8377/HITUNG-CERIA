/* Product roadmap, not a claim that planned learning content already exists. */
(function(root){'use strict';
const items=[];
function add(id,parent,name,area,status,description,outcome,format,dependency=[]){items.push({id,parent,name,area,status,description,outcome,format,dependency,version:status==='available'?'1.0.0':null,age:'4–6 tahun (usulan; perlu review)',price:null});}
add('pusat',null,'Pusat Belajar','Fondasi','available','Modul yang telah ada dalam aplikasi.','Literasi dan numerasi dasar','Interaktif');
add('flash',null,'Flash Card','Bahasa','available','Modul kartu visual yang telah ada.','Pengenalan dan ingatan kosakata','Interaktif');
add('menulis',null,'Latihan Menulis','Motorik','available','Latihan menulis yang telah ada.','Koordinasi mata–tangan pada layar','Interaktif');
add('warna',null,'Mewarnai','Kreativitas','available','Kegiatan mewarnai yang telah ada.','Eksplorasi warna','Interaktif');
add('cerita',null,'Cerita Rakyat','Bahasa','available','Pembaca cerita yang telah ada.','Mendengarkan dan memahami narasi','Interaktif + audio');
add('cerita-nusantara','cerita','Cerita Rakyat Nusantara · 17 cerita','Bahasa','available','Koleksi yang saat ini sudah ada; bukan 17 cerita baru.','Budaya dan pemahaman cerita','Cerita + audio',['cerita']);
add('cerita-bercabang','cerita','Petualangan Pilihan Baik','Sosial emosional','planned','Cerita bercabang: anak memilih tindakan dan membicarakan akibatnya bersama guru.','Penalaran sebab–akibat dan empati','Cerita interaktif',['cerita']);
add('cerita-lokal','cerita','Cerita dari Kampungku','Budaya','planned','Templat cerita lokal yang dapat dikurasi sekolah; tanpa unggahan data pribadi anak.','Bahasa lisan dan identitas budaya','Cerita + aktivitas kelas',['cerita']);
add('cetak',null,'Cetak','Aktivitas offline','available','Fungsi cetak yang telah ada.','Pendamping kegiatan tanpa layar','Cetak');
add('cetak-bermain','cetak','Lembar Bermain','Aktivitas offline','planned','Paket baru maze, cari pasangan, pola, dan permainan gunting-tempel dengan pendamping.','Logika dan motorik halus di luar layar','PDF A4 + panduan',['cetak']);
add('cetak-misi','cetak','Kartu Misi Rumah–Sekolah','Keterlibatan keluarga','planned','Kartu aktivitas singkat berpasangan; refleksi orang tua tanpa kompetisi skor.','Percakapan keluarga dan transfer belajar','PDF A4 + rubrik',['cetak']);
add('cetak-panggung','cetak','Panggung Cerita Kertas','Kreativitas','planned','Tokoh kertas, panggung lipat dan kartu alur untuk menceritakan ulang.','Imajinasi dan urutan kejadian','PDF + panduan aman',['cetak','cerita']);
add('angka-lanjutan','pusat','Tangga Angka 10–100','Numerasi','planned','Paket perluasan bertahap; bukan materi yang sudah diverifikasi tersedia.','Kuantitas, lambang dan puluhan–satuan','Interaktif + manipulatif',['pusat']);
for(let n=10;n<100;n+=10)add('angka-'+n+'-'+(n+10),'angka-lanjutan','Pengenalan Angka '+n+'–'+(n+10),'Numerasi','planned','Kenali lambang, hitung benda, susun urutan, dan cocokkan jumlah. Angka batas diulang untuk penguatan.','Puluhan–satuan dan urutan bilangan','Interaktif + lembar bermain',['pusat','angka-lanjutan']);
add('laboratorium-benda',null,'Lab Benda Sehari-hari','Sains','planned','Prediksi lalu coba mengapung/tenggelam, bayangan, dan campur warna bersama guru.','Membuat dugaan dan mengamati bukti','Misi layar → eksperimen offline');
add('detektif-pola',null,'Detektif Pola & Langkah','Logika','planned','Susun langkah untuk membantu tokoh; lanjutkan dengan permainan lantai tanpa layar.','Pola, urutan, dan debugging sederhana','Interaktif + kartu arah');
add('kota-aksesibel',null,'Kota Ramah Semua','Sosial emosional','planned','Rancang rute yang ramah kursi roda dan bantu tokoh dengan kebutuhan berbeda; review inklusi wajib.','Empati dan pemecahan masalah','Permainan kolaboratif');
add('kebun-kelas',null,'Kebun Mini Kelas','Sains & keberlanjutan','planned','Rawat tanaman nyata, bandingkan perubahan lewat gambar; tidak perlu foto atau identitas anak.','Pengamatan jangka panjang dan tanggung jawab','Proyek 2–4 minggu');
add('orkestra-benda',null,'Orkestra Benda Aman','Musik & kreativitas','planned','Ciptakan pola ritme dari tepuk tangan/benda aman dan rangkai cerita bunyi tanpa rekaman suara.','Ritme dan kreasi terbuka','Audio + kegiatan offline');
add('pasar-mini',null,'Pasar Mini Nusantara','Numerasi kontekstual','planned','Bermain peran belanja, mengelompokkan barang dan berbagi; bukan transaksi uang sungguhan.','Kuantitas, komunikasi dan keputusan','Simulasi + kartu cetak');
add('peta-rasa',null,'Peta Rasa & Ruang Tenang','Sosial emosional','planned','Kenali emosi melalui tokoh fiksi dan pilihan cara meminta bantuan; tidak mendiagnosis anak.','Kosakata emosi dan regulasi bersama','Cerita + panduan guru');
add('studio-cerita',null,'Studio Cerita Tanpa Jawaban Tunggal','Kreativitas','planned','Susun tokoh, latar dan alur bebas; guru mendokumentasikan proses tanpa peringkat anak.','Berpikir divergen dan ekspresi','Kreasi visual');
// Working content samples exist only in the internal lab, not the child app.
for(const item of items){if(item.id==='cetak-bermain'||item.id==='angka-lanjutan'||item.id.startsWith('angka-')&&item.id!=='angka-lanjutan'){item.status='prototype';item.prototypeUrl='numerasi.html'+(/^angka-\d/.test(item.id)?'?range='+item.id.split('-')[1]:'');}}
const labs={'laboratorium-benda':'lab','kota-aksesibel':'kota','kebun-kelas':'kebun','orkestra-benda':'orkestra','studio-cerita':'studio','pasar-mini':'pasar','peta-rasa':'rasa'};
for(const item of items){if(labs[item.id]){item.status='prototype';item.prototypeUrl='explorers.html?module='+labs[item.id];}}
// Additional functional activities; still unreleased review prototypes.
add('ukur-sekitar',null,'Bengkel Ukur Sekitar','Numerasi','prototype','Bandingkan dua panjang dengan satuan tidak baku yang sama.','Perbandingan dan satuan','Interaktif + praktik nyata');
add('jembatan-mainan',null,'Bengkel Jembatan Mainan','Rekayasa awal','prototype','Rancang sambungan jalur mainan; model tidak menghitung kekuatan bahan.','Rancang, uji, perbaiki','Model sambungan + praktik aman');
add('jalur-gerak',null,'Jalur Gerak Aman','Gerak','prototype','Susun kartu gerak opsional, panduan langkah demi langkah tanpa batas waktu.','Urutan dan pilihan gerak','Kartu + kegiatan pendamping');
add('kebiasaan-bersih',null,'Urutan Kebiasaan Bersih','Kemandirian','prototype','Susun urutan contoh dan diskusikan praktik bersama pendamping.','Urutan kegiatan','Interaktif + praktik aman');
add('lingkungan-kita',null,'Cerita Lingkungan Kita','Budaya','prototype','Buat cerita rekaan tentang kegiatan bersama; bukan klaim representasi budaya.','Bahasa dan menghargai perbedaan','Cerita + cetak');
const enrichment={'ukur-sekitar':'ukur','detektif-pola':'pola','jembatan-mainan':'jembatan','jalur-gerak':'gerak','kebiasaan-bersih':'bersih','lingkungan-kita':'budaya','cerita-bercabang':'bercabang','cerita-lokal':'lokal','cetak-misi':'misi','cetak-panggung':'panggung','cetak-bermain':'lembar'};
const appPages={pusat:'belajar',flash:'flashcard',menulis:'tracing',warna:'mewarnai',cerita:'story','cerita-nusantara':'story',cetak:'print'};
for(const item of items){if(enrichment[item.id]){item.status='prototype';item.prototypeUrl='enrichment.html?module='+enrichment[item.id];}if(appPages[item.id])item.appUrl='https://yudi8377.github.io/HITUNG-CERIA/app/'+appPages[item.id]+'.html';}
function ancestors(id){const out=[];let row=items.find(x=>x.id===id);while(row&&row.parent){out.unshift(row.parent);row=items.find(x=>x.id===row.parent);}return out;}
root.HCCatalog={items,ancestors};if(typeof module!=='undefined')module.exports=root.HCCatalog;
})(typeof window!=='undefined'?window:globalThis);
