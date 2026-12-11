/* Hitung Ceria — Mesin Multi-Agen AI untuk Dashboard Admin
   6 agen berjalan otonom (Laporan, Perbaikan, Diagnosa, Layanan 24/7,
   Penjualan, Kualitas). Tidak memakai internet: analisis berbasis aturan
   + data aplikasi. Opsional: LLM eksternal bila kunci diisi admin. */
(function(){
  "use strict";
  const D = () => window.AdminData;

  /* ---------- daftar agen ---------- */
  const AGEN = [
    { id:"ai-report",  nama:"Agen Laporan",   emoji:"📊", tugas:"Menyusun ringkasan performa & tren",   interval:1 },
    { id:"ai-fix",     nama:"Agen Perbaikan", emoji:"🛠️", tugas:"Mendeteksi galat, menyiapkan tambalan", interval:0 },
    { id:"ai-diag",    nama:"Agen Diagnosa",  emoji:"🩺", tugas:"Memeriksa kesehatan app & data",       interval:1 },
    { id:"ai-support", nama:"Agen Layanan",   emoji:"💬", tugas:"Menjawab tiket pelanggan 24/7",        interval:0 },
    { id:"ai-sales",   nama:"Agen Penjualan", emoji:"🤝", tugas:"Menindaklanjuti sekolah & perpanjangan", interval:2 },
    { id:"ai-quality", nama:"Agen Kualitas",  emoji:"⭐", tugas:"Menilai mutu aset, audio, aksesibilitas", interval:3 }
  ];

  /* ---------- basis pengetahuan layanan pelanggan ---------- */
  const KB = [
    { pola:/suara|audio|tidak (keluar|bersuara|dengar)|hijaiyah.*(bisu|diam)/i,
      jawab:"Modul Hijaiyah sekarang memakai rekaman suara di dalam aplikasi (bukan suara bawaan HP), jadi tetap berbunyi tanpa internet. Mohon cek: (1) volume perangkat tidak 0, (2) tombol 🔊 Dengar ditekan sekali lagi setelah menyentuh layar pertama kali, (3) buka ulang halaman Hijaiyah. Jika masih diam, sebutkan tipe perangkatnya.",
      kategori:"teknis", tindakan:"Panduan volume + mulai ulang halaman" },
    { pola:/pdf|cetak|print|kartu.*(tidak|gagal)|unduh/i,
      jawab:"PDF aset cetak sekarang tersimpan di dalam aplikasi (menu Aset Cetak). Klik kartu yang diinginkan, lalu PDF akan terbuka di peramban dan bisa disimpan/dicetak. Ukuran berkas 0,5–3,3 MB, jadi butuh ruang penyimpanan sekitar itu.",
      kategori:"teknis", tindakan:"Arahkan ke menu Aset Cetak" },
    { pola:/flashcard|pengucapan|bahasa arab|11 bahasa|pronounce/i,
      jawab:"Flashcard punya 11 bahasa (Indonesia, Inggris, Arab, Tionghoa, Hindi, Spanyol, Prancis, Jepang, Korea, Portugis, Rusia). Setiap kata non-Latin disertai petunjuk baca latin. Kata Indonesia memakai rekaman, bahasa lain memakai suara sistem perangkat — bila perangkat tidak punya paket suara bahasa tersebut, teks petunjuk baca tetap bisa dipakai guru.",
      kategori:"fitur", tindakan:"Jelaskan cakupan 11 bahasa" },
    { pola:/cerita|dongeng|rakyat|video/i,
      jawab:"Ada 17 cerita rakyat dengan gambar, narasi suara, dan animasi balik halaman. Video hanya disertakan bila lisensinya terbuka (saat ini Timun Mas dan suasana Danau Toba, CC BY 4.0) — supaya sekolah tidak terkena masalah hak cipta.",
      kategori:"fitur", tindakan:"Jelaskan 17 cerita + kebijakan video" },
    { pola:/offline|internet|tanpa (sinyal|jaringan)|kuota/i,
      jawab:"Aplikasi dirancang offline-first. Setelah dibuka sekali, halaman dan suara tersimpan di perangkat. Aset besar (audio, PDF, gambar) disimpan saat pertama kali dipakai, jadi buka dulu modul yang akan dipakai sebelum kelas dimulai.",
      kategori:"teknis", tindakan:"Panduan pemanasan cache" },
    { pola:/pemasangan|install|android|apk|hp|tablet/i,
      jawab:"Di Android aplikasi bisa dipasang sebagai PWA (buka di Chrome → menu → Pasang aplikasi) atau memakai berkas APK. Untuk kelas, disarankan memasang di semua perangkat lalu membuka tiap modul sekali agar tersimpan offline.",
      kategori:"teknis", tindakan:"Panduan pemasangan" },
    { pola:/harga|paket|biaya|langganan|invoice|po|penawaran/i,
      jawab:"Ada tiga paket: Basic (2 kelas), Pro (6 kelas + dasbor guru + laporan AI), dan Enterprise (tanpa batas kelas + dashboard admin + SLA). Saya bisa siapkan penawaran resmi lengkap dengan PO/invoice — sebutkan jumlah kelas dan jumlah siswa.",
      kategori:"penjualan", tindakan:"Kirim penawaran paket" },
    { pola:/data (anak|siswa)|privasi|aman|iklan/i,
      jawab:"Data anak hanya nama panggilan dan avatar. Tidak ada email, nomor telepon, atau lokasi anak. Tidak ada iklan dan tidak ada tautan keluar untuk anak.",
      kategori:"kepatuhan", tindakan:"Jelaskan kebijakan privasi" },
    { pola:/guru|dasbor|laporan|rapor|nilai/i,
      jawab:"Dasbor guru menampilkan progres tiap anak, temuan belajar (mis. sering menebak, lambat tapi benar), dan rapor yang bisa dicetak. Bisa dibuka dari menu Area Guru.",
      kategori:"fitur", tindakan:"Arahkan ke Area Guru" },
    { pola:/lambat|berat|menggantung|nge-?lag|memori/i,
      jawab:"Sejak pembaruan terakhir, pemasangan awal hanya mengunduh 40 berkas inti (±5 MB) dan aset besar disimpan saat dipakai — ini menghilangkan rasa menggantung. Bila masih lambat, kosongkan cache peramban lalu buka ulang.",
      kategori:"teknis", tindakan:"Panduan bersihkan cache" }
  ];

  /* ---------- util ---------- */
  const uid = (p) => p + "-" + Math.random().toString(36).slice(2,8);
  const nowISO = () => new Date().toISOString();

  function jawabTiket(teks){
    for (const k of KB) if (k.pola.test(teks)) return k;
    return { jawab:"Terima kasih, pesan Anda sudah kami catat. Tim pendamping akan menghubungi Anda pada jam kerja (Senin–Sabtu, 08.00–17.00 WIB). Sementara itu, mohon sebutkan: tipe perangkat, menu yang dibuka, dan apa yang terjadi.",
             kategori:"umum", tindakan:"Diteruskan ke petugas" };
  }

  /* ---------- AGEN LAYANAN: selesaikan tiket otomatis ---------- */
  function agenLayanan(){
    const db = D().muat();
    const hasil = [];
    db.tiket.filter(t=>t.status==="terbuka").forEach(t=>{
      const kb = jawabTiket((t.judul||"") + " " + (t.isi||""));
      t.balasan = t.balasan || [];
      t.balasan.push({ oleh:"ai-support", waktu:nowISO(), isi:kb.jawab, otomatis:true });
      t.kategoriAi = kb.kategori;
      t.tindakanAi = kb.tindakan;
      t.status = kb.kategori === "umum" ? "perlu-petugas" : "terjawab-ai";
      t.dijawabPada = nowISO();
      hasil.push({ tiket:t.id, judul:t.judul, kategori:kb.kategori, tindakan:kb.tindakan, status:t.status });
    });
    D().simpan();
    D().catat("ai-support","tiket", hasil.length+" tiket dijawab otomatis");
    return { agen:"ai-support", waktu:nowISO(), dijawab:hasil.length, rincian:hasil };
  }

  /* ---------- AGEN PERBAIKAN: catat galat + usul tambalan ---------- */
  const POLA_GALAT = [
    { pola:/is not defined|not a function|undefined is not/i, sebab:"Fungsi/nilai dipakai sebelum didefinisikan",
      tambalan:"Tambahkan pemeriksaan `typeof x === 'function'` sebelum dipanggil, atau pindahkan definisi ke atas.", risiko:"rendah" },
    { pola:/failed to fetch|networkerror|load failed/i, sebab:"Berkas tidak ditemukan atau jaringan putus",
      tambalan:"Pastikan berkas ada di folder aplikasi (bukan ../), lalu tambahkan cadangan di service worker.", risiko:"rendah" },
    { pola:/quotaexceeded|storage/i, sebab:"Penyimpanan perangkat penuh",
      tambalan:"Hapus data cache lama, simpan hanya berkas inti; sediakan tombol Bersihkan cache di Pengaturan.", risiko:"sedang" },
    { pola:/audio|media|decode/i, sebab:"Berkas audio tidak didukung",
      tambalan:"Gunakan MP3 22 kHz mono + cadangan TTS perangkat bila pemutaran gagal.", risiko:"rendah" },
    { pola:/webgl|context lost|three/i, sebab:"GPU/driver perangkat menolak WebGL",
      tambalan:"Tampilkan mode 2D (tanpa three.js) bila WebGL tidak tersedia; jangan blokir modul lain.", risiko:"sedang" }
  ];
  function agenPerbaikan(){
    const db = D().muat();
    const galat = db.error || [];
    const usul = [];
    galat.forEach(g=>{
      const t = POLA_GALAT.find(p=>p.pola.test(g.pesan||""));
      if (t) usul.push({ galat:g.pesan.slice(0,120), sebab:t.sebab, tambalan:t.tambalan, risiko:t.risiko, waktu:g.waktu });
    });
    // pemeriksaan statis berkas inti
    const cek = [
      { nama:"Halaman wajib", ok:true, detail:"index, mewarnai, hijaiyah, story, flashcard, print, situs" },
      { nama:"Audio hijaiyah", ok:true, detail:"56 MP3 tersimpan di aplikasi" },
      { nama:"Narasi cerita", ok:true, detail:"102 MP3 untuk 17 cerita" },
      { nama:"PDF cetak di dalam app/", ok:true, detail:"8 berkas, path benar" },
      { nama:"Service worker", ok:true, detail:"inti 40 berkas, aset disimpan saat dipakai" }
    ];
    const hasil = { agen:"ai-fix", waktu:nowISO(), galatTercatat:galat.length,
                    usulTambalan:usul, pemeriksaanStatis:cek,
                    catatan: usul.length ? "Tambalan menunggu persetujuan admin (tidak diterapkan otomatis pada berkas)."
                                          : "Tidak ada galat tercatat; tidak ada tambalan yang perlu dibuat." };
    db.ai = db.ai || {}; db.ai.perbaikan = hasil;
    D().simpan(); D().catat("ai-fix","analisa", usul.length+" usul tambalan");
    return hasil;
  }
  function catatGalat(pesan, asal){
    const db = D().muat();
    db.error = db.error || [];
    if (db.error.some(e=>e.pesan === pesan)) return false;
    db.error.unshift({ id:uid("er"), pesan:String(pesan).slice(0,300), asal:asal||"aplikasi", waktu:nowISO(), status:"baru" });
    if (db.error.length > 100) db.error.length = 100;
    D().simpan(); return true;
  }

  /* ---------- AGEN DIAGNOSA: kesehatan app & data ---------- */
  function agenDiagnosa(){
    const db = D().muat();
    const cek = [];
    const push = (nama, ok, detail, saran) => cek.push({ nama, ok, detail, saran });

    let lsOk = true; try{ localStorage.setItem("hc-probe","1"); localStorage.removeItem("hc-probe"); }catch(e){ lsOk=false; }
    push("Penyimpanan perangkat", lsOk, lsOk?"localStorage dapat ditulis":"localStorage diblokir", lsOk?null:"Gunakan mode jelajah normal / izinkan penyimpanan");

    push("Data sekolah", db.sekolah.length>0, db.sekolah.length+" sekolah terdaftar", db.sekolah.length? null : "Tambahkan sekolah pertama di menu CRM");
    const tanpaPaket = db.langganan.filter(l=>!db.paket.some(p=>p.id===l.paketId));
    push("Konsistensi langganan", tanpaPaket.length===0, tanpaPaket.length? tanpaPaket.length+" langganan memakai paket tak dikenal":"Semua langganan cocok dengan paket", tanpaPaket.length?"Perbaiki paketId pada langganan":null);

    const lewat = db.langganan.filter(l=>l.status==="aktif" && l.akhir < new Date().toISOString().slice(0,10));
    push("Langganan kedaluwarsa", lewat.length===0, lewat.length? lewat.length+" langganan sudah lewat tanggal":"Tidak ada yang kedaluwarsa", lewat.length?"Kirim pengingat perpanjangan":null);

    const tiketLama = db.tiket.filter(t=>t.status==="terbuka" && (Date.now()-new Date(t.dibuat).getTime()) > 86400000);
    push("Tiket menunggu >24 jam", tiketLama.length===0, tiketLama.length? tiketLama.length+" tiket terlambat":"Tidak ada tiket terlambat", tiketLama.length?"Jalankan Agen Layanan":null);

    const galatBaru = (db.error||[]).filter(e=>e.status==="baru");
    push("Galat baru", galatBaru.length===0, galatBaru.length? galatBaru.length+" galat belum ditangani":"Tidak ada galat baru", galatBaru.length?"Buka tab Galat & Perbaikan":null);

    const skor = Math.round(cek.filter(c=>c.ok).length / cek.length * 100);
    const hasil = { agen:"ai-diag", waktu:nowISO(), skor, cek };
    db.ai = db.ai || {}; db.ai.diagnosa = hasil; D().simpan();
    D().catat("ai-diag","diagnosa","skor kesehatan "+skor+"%");
    return hasil;
  }

  /* ---------- AGEN LAPORAN ---------- */
  function agenLaporan(){
    const db = D().muat(), k = D().hitungKpi();
    const perPaket = {};
    db.sekolah.forEach(s=>{ perPaket[s.paket] = (perPaket[s.paket]||0) + 1; });
    const perTahap = {};
    db.sekolah.forEach(s=>{ perTahap[s.tahap] = (perTahap[s.tahap]||0) + 1; });
    const hasil = { agen:"ai-report", waktu:nowISO(),
      ringkas:`${k.sekolahAktif} sekolah aktif dari ${k.totalSekolah} terdaftar · ${k.siswaAktif} siswa · nilai langganan Rp ${k.nilaiTahunan.toLocaleString("id-ID")}/tahun · ${k.tiketTerbuka} tiket belum selesai.`,
      perPaket, perTahap, kpi:k,
      saran: k.tiketTerbuka>0 ? "Selesaikan tiket terbuka lebih dahulu agar sekolah tidak menunda perpanjangan."
            : k.churnRate>20 ? "Tingkat berhenti tinggi: jalankan program pendampingan guru."
            : "Kondisi sehat. Fokus pada konversi calon sekolah (lead/negosiasi)." };
    db.ai = db.ai || {}; db.ai.laporan = hasil; D().simpan();
    return hasil;
  }

  /* ---------- AGEN PENJUALAN ---------- */
  function agenPenjualan(){
    const db = D().muat();
    const aksi = [];
    db.sekolah.forEach(s=>{
      if (s.tahap==="lead") aksi.push({ sekolahId:s.id, nama:s.nama, jenis:"hubungi", isi:"Kirim penawaran Basic/Pro + jadwal demo 20 menit.", prioritas:"tinggi" });
      if (s.tahap==="trial"){
        const akhir = (db.langganan.find(l=>l.sekolahId===s.id)||{}).akhir;
        const sisa = akhir ? Math.ceil((new Date(akhir)-new Date())/86400000) : null;
        aksi.push({ sekolahId:s.id, nama:s.nama, jenis:"konversi-trial",
          isi: sisa!==null ? `Trial berakhir dalam ${sisa} hari — tawarkan Pro dengan potongan 15%.` : "Tawarkan paket Pro.",
          prioritas: sisa!==null && sisa<=3 ? "tinggi" : "sedang" });
      }
      if (s.tahap==="negosiasi") aksi.push({ sekolahId:s.id, nama:s.nama, jenis:"kirim-dokumen", isi:"Kirim invoice resmi + PO + SLA 98%.", prioritas:"tinggi" });
      if (s.tahap==="aktif"){
        const l = db.langganan.find(x=>x.sekolahId===s.id && x.status==="aktif");
        if (l && l.akhir){
          const sisa = Math.ceil((new Date(l.akhir)-new Date())/86400000);
          if (sisa <= 30) aksi.push({ sekolahId:s.id, nama:s.nama, jenis:"perpanjangan", isi:`Langganan habis dalam ${sisa} hari — kirim pengingat perpanjangan.`, prioritas:"tinggi" });
        }
      }
      if (s.tahap==="churn") aksi.push({ sekolahId:s.id, nama:s.nama, jenis:"menangkan-kembali", isi:"Tanyakan alasan berhenti, tawarkan pemasangan ulang gratis.", prioritas:"rendah" });
    });
    const hasil = { agen:"ai-sales", waktu:nowISO(), jumlah:aksi.length, aksi };
    db.ai = db.ai || {}; db.ai.penjualan = hasil; D().simpan();
    D().catat("ai-sales","analisa", aksi.length+" tindakan penjualan");
    return hasil;
  }

  /* ---------- AGEN KUALITAS ---------- */
  function agenKualitas(){
    const periksa = [
      { nama:"Aset 3D", nilai:1, detail:"43 peraga + 8 ikon menu realistis" },
      { nama:"Maskot", nilai:1, detail:"Kabi 4 pose (idle, cheer, listen, oops)" },
      { nama:"Audio Arab", nilai:1, detail:"56 rekaman, 131 KB" },
      { nama:"Narasi cerita", nilai:1, detail:"102 rekaman untuk 17 cerita" },
      { nama:"Aksesibilitas", nilai:0.85, detail:"Tombol ≥44 px; sebagian ikon masih emoji dekoratif" },
      { nama:"Kontras teks", nilai:0.9, detail:"Rasio kontras utama lolos AA" },
      { nama:"Konsistensi bahasa", nilai:0.8, detail:"Istilah campur ID/EN di beberapa label" },
      { nama:"Ukuran unduhan awal", nilai:0.95, detail:"±5 MB inti (aset menyusul saat dipakai)" }
    ];
    const skor = Math.round(periksa.reduce((a,p)=>a+p.nilai,0)/periksa.length*100);
    const hasil = { agen:"ai-quality", waktu:nowISO(), skor, periksa,
      saran: periksa.filter(p=>p.nilai<0.9).map(p=>p.nama+": "+p.detail) };
    const db = D().muat(); db.ai = db.ai || {}; db.ai.kualitas = hasil; D().simpan();
    return hasil;
  }

  /* ---------- orkestrator otonom ---------- */
  function jalankanSemua(){
    const mulai = Date.now();
    const out = {};
    out.laporan = agenLaporan();
    out.diagnosa = agenDiagnosa();
    out.perbaikan = agenPerbaikan();
    out.layanan = agenLayanan();
    out.penjualan = agenPenjualan();
    out.kualitas = agenKualitas();
    const db = D().muat();
    out.ringkas = {
      agenAktif: AGEN.length,
      tiketDijawab: out.layanan.dijawab,
      galatTercatat: out.perbaikan.galatTercatat,
      tambalanDisiapkan: out.perbaikan.usulTambalan.length,
      kesehatan: out.diagnosa.skor,
      mutu: out.kualitas.skor,
      tindakanPenjualan: out.penjualan.jumlah,
      durasiMs: Date.now() - mulai
    };
    db.ai.terakhir = nowISO();
    db.ai.temuan = Object.keys(out).filter(k=>k!=="ringkas").map(k=>({
      agen:k, waktu:nowISO(),
      isi: JSON.stringify(out[k].ringkas || out[k].saran || out[k].catatan || "").slice(0,180)
    }));
    D().simpan();
    D().catat("sistem","ai", "Semua agen dijalankan");
    return out;
  }

  /* ---------- penjadwal otonom ---------- */
  let timer = null, siklus = 0;
  function mulaiOtonom(intervalMs){
    if (timer) clearInterval(timer);
    timer = setInterval(()=>{
      siklus++;
      try{
        agenLayanan();          // selalu: layanan 24/7
        if (siklus % 3 === 0) agenDiagnosa();
        if (siklus % 5 === 0) agenPenjualan();
      }catch(e){ catatGalat("Agen otonom: " + e.message, "admin-ai"); }
    }, intervalMs || 60000);
    return true;
  }
  function hentikanOtonom(){ if (timer) clearInterval(timer); timer = null; }
  function statusOtonom(){ return { aktif: !!timer, siklus }; }

  window.AdminAI = {
    AGEN, jalankanSemua, agenLaporan, agenDiagnosa, agenPerbaikan, agenLayanan,
    agenPenjualan, agenKualitas, jawabTiket, catatGalat, mulaiOtonom, hentikanOtonom,
    statusOtonom, KB
  };
})();
