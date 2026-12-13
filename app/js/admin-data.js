/* Hitung Ceria — Lapisan data Dashboard Admin (Enterprise)
   Penyimpanan: localStorage (offline-first). Bisa diekspor/impor JSON,
   dan opsional disinkronkan ke Supabase lewat js/supabase.js. */
(function(){
  "use strict";
  const KUNCI = "hc-admin-v1";

  /* ---------- util ---------- */
  const uid = (pre) => pre + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2,6);
  const hari = (n) => { const d = new Date(); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10); };
  const kini = () => new Date().toISOString();

  /* ---------- data contoh (dapat dihapus dari Pengaturan) ---------- */
  function seed(){
    const sekolah = [
      { id:"sk-1", nama:"TK Tunas Harapan", kota:"Mojokerto", kontak:"Bu Rina", telp:"0812-0000-0011",
        tahap:"aktif", siswa:48, guru:4, paket:"pro", nilai:4500000, catatan:"Sudah pakai 3 bulan, minta tambahan 1 kelas.",
        aktivitas:[{waktu:hari(-3)+"T09:00", isi:"Demo ulang untuk guru baru"}], dibuat: hari(-95) },
      { id:"sk-2", nama:"PAUD Bunga Melati", kota:"Sidoarjo", kontak:"Pak Dimas", telp:"0813-0000-0022",
        tahap:"trial", siswa:22, guru:3, paket:"basic", nilai:1800000, catatan:"Trial 14 hari, suka modul hijaiyah.",
        aktivitas:[{waktu:hari(-1)+"T13:20", isi:"Minta video tutorial pemasangan"}], dibuat: hari(-12) },
      { id:"sk-3", nama:"TK Islam Al-Hikmah", kota:"Surabaya", kontak:"Ust. Nabila", telp:"0812-0000-0033",
        tahap:"negosiasi", siswa:96, guru:8, paket:"enterprise", nilai:12000000, catatan:"Butuh invoice resmi & PO.",
        aktivitas:[{waktu:hari(-2)+"T10:15", isi:"Kirim proposal enterprise"}], dibuat: hari(-30) },
      { id:"sk-4", nama:"KB Ceria Kids", kota:"Gresik", kontak:"Bu Sari", telp:"0851-0000-0044",
        tahap:"lead", siswa:15, guru:2, paket:"basic", nilai:900000, catatan:"Dapat dari pameran pendidikan.",
        aktivitas:[{waktu:hari(-5)+"T15:40", isi:"Kirim brosur lewat WhatsApp"}], dibuat: hari(-6) },
      { id:"sk-5", nama:"TK Taman Ceria", kota:"Malang", kontak:"Pak Yusuf", telp:"0878-0000-0055",
        tahap:"aktif", siswa:64, guru:5, paket:"pro", nilai:6000000, catatan:"Memakai dasbor guru tiap minggu.",
        aktivitas:[{waktu:hari(-7)+"T08:30", isi:"Pelatihan guru daring"}], dibuat: hari(-140) },
      { id:"sk-6", nama:"PAUD Kasih Ibu", kota:"Jombang", kontak:"Bu Ani", telp:"0821-0000-0066",
        tahap:"churn", siswa:0, guru:1, paket:"basic", nilai:0, catatan:"Berhenti karena pergantian kepala sekolah.",
        aktivitas:[{waktu:hari(-40)+"T11:00", isi:"Konfirmasi berhenti berlangganan"}], dibuat: hari(-300) }
    ];

    const paket = [
      { id:"basic", nama:"Basic", harga:1800000, periode:"tahun", kelash:2,
        fitur:["8 pulau pelajaran","Flashcard 11 bahasa","Mewarnai","Aset cetak (8 PDF)","Laporan dasar"],
        kuota:{siswa:40, guru:3, perangkat:3} },
      { id:"pro", nama:"Pro", harga:4500000, periode:"tahun", kelash:6,
        fitur:["Semua fitur Basic","Cerita rakyat 17 judul + narasi","Hijaiyah + audio","Dasbor guru","Laporan AI"],
        kuota:{siswa:150, guru:10, perangkat:12} },
      { id:"enterprise", nama:"Enterprise", harga:12000000, periode:"tahun", kelash:"tanpa batas",
        fitur:["Semua fitur Pro","Dashboard admin (CMS/CRM)","Multi-agen AI 24/7","SLA 98% + pendampingan","Kustomisasi merek"],
        kuota:{siswa:1000, guru:50, perangkat:80} }
    ];

    const langganan = [
      { id:"lg-1", sekolahId:"sk-1", paketId:"pro", mulai:hari(-95), akhir:hari(270), status:"aktif" },
      { id:"lg-2", sekolahId:"sk-2", paketId:"basic", mulai:hari(-12), akhir:hari(2), status:"trial" },
      { id:"lg-3", sekolahId:"sk-5", paketId:"pro", mulai:hari(-140), akhir:hari(225), status:"aktif" },
      { id:"lg-4", sekolahId:"sk-3", paketId:"enterprise", mulai:hari(0), akhir:hari(365), status:"menunggu-pembayaran" }
    ];

    const tiket = [
      { id:"tk-1", sekolahId:"sk-2", judul:"Suara hijaiyah tidak keluar di tablet", isi:"Sudah coba tekan tombol dengar, tetap diam.",
        prioritas:"tinggi", status:"terbuka", dibuat:kini(), sla:"4 jam", agen:"ai-support",
        balasan:[{oleh:"ai-support", waktu:kini(), isi:"Kami periksa: modul sudah memakai audio lokal. Mohon pastikan volume perangkat tidak 0 dan coba buka ulang halaman."}] },
      { id:"tk-2", sekolahId:"sk-4", judul:"PDF kartu alfabet tidak bisa dibuka", isi:"Diklik tapi kosong.",
        prioritas:"sedang", status:"terbuka", dibuat:kini(), sla:"1 hari", agen:"ai-support",
        balasan:[{oleh:"ai-support", waktu:kini(), isi:"Berkas PDF sekarang ada di dalam aplikasi (app/print). Silakan buka menu Aset Cetak lalu klik lagi."}] },
      { id:"tk-3", sekolahId:"sk-1", judul:"Minta tambah 1 kelas lagi", isi:"Kelas B mau ikut pakai.",
        prioritas:"rendah", status:"selesai", dibuat:hari(-4)+"T10:00", sla:"3 hari", agen:"admin",
        balasan:[{oleh:"admin", waktu:hari(-3)+"T09:00", isi:"Kuota ditambah, invoice dikirim."}] }
    ];

    const cms = {
      pengumuman: [
        { id:"pg-1", teks:"Modul baru: Belajar Huruf A–Z (kapital & kecil) dan Kosakata Arab 127 kata!", aktif:true, mulai:hari(-3), akhir:hari(30) }
      ],
      cerita: [],       // diisi dari HC_CERITA saat pertama kali dimuat
      flashcard: { aktif:true, catatan:"34 benda × 11 bahasa · 583 entri" },
      mewarnai: { aktif:true, jumlahSketsa:12, warna:32, ukuranPensil:4 },
      print: { aktif:true, paket:8 }
    };

  
  return {
      meta: { versi:1, dibuat:kini(), sumber:"demo" },
      kpi: { siswaAktif:245, sekolahAktif:3, tingkatPenyelesaian:0.78, errorHarian:0 },
      sekolah, paket, langganan, tiket, cms,
      audit: [{ waktu:kini(), aktor:"sistem", aksi:"inisialisasi", detail:"Data contoh dashboard dibuat" }],
      ai: { temuan:[], terakhir:null },
      error: []
    };
  }

  /* ---------- baca/tulis ---------- */
  let DB = null;
  function muat(){
    if (DB) return DB;
    try{
      const raw = localStorage.getItem(KUNCI);
      DB = raw ? JSON.parse(raw) : seed();
    }catch(e){ DB = seed(); }
    // lengkapi bagian yang mungkin belum ada (migrasi ringan)
    const dasar = seed();
    Object.keys(dasar).forEach(k=>{ if (DB[k] === undefined) DB[k] = dasar[k]; });
    DB.cms = DB.cms || {};
    DB.cms.pengumuman = DB.cms.pengumuman || [];
    DB.tiket = DB.tiket || [];
    DB.audit = DB.audit || [];
    DB.error = DB.error || [];
    return DB;
  }
  function simpan(){ try{ localStorage.setItem(KUNCI, JSON.stringify(DB)); }catch(e){} }
  function catat(aktor, aksi, detail){
    muat();
    DB.audit.unshift({ waktu:kini(), aktor, aksi, detail });
    if (DB.audit.length > 400) DB.audit.length = 400;
    simpan();
  }
  function resetDemo(){ DB = seed(); simpan(); return DB; }
  function kosongkan(){
    const s = seed();
    DB = { meta:{versi:1, dibuat:kini(), sumber:"kosong"}, kpi:{siswaAktif:0, sekolahAktif:0, tingkatPenyelesaian:0, errorHarian:0},
      sekolah:[], paket:s.paket, langganan:[], tiket:[], cms:{pengumuman:[], cerita:[], flashcard:{aktif:true}, mewarnai:{aktif:true}, print:{aktif:true}},
      audit:[{waktu:kini(), aktor:"admin", aksi:"kosongkan", detail:"Semua data bisnis dihapus"}], ai:{temuan:[], terakhir:null}, error:[] };
    simpan(); return DB;
  }

  /* ---------- CRUD generik ---------- */
  function tambah(koleksi, item, aktor){
    muat();
    const arr = DB[koleksi];
    item.id = item.id || uid(koleksi.slice(0,2));
    item.dibuat = item.dibuat || kini();
    arr.unshift(item); catat(aktor||"admin", "tambah", koleksi+": "+(item.nama||item.judul||item.id));
    simpan(); return item;
  }
  function ubah(koleksi, id, patch, aktor){
    muat();
    const it = DB[koleksi].find(x=>x.id===id);
    if (!it) return null;
    Object.assign(it, patch, {diubah:kini()});
    catat(aktor||"admin", "ubah", koleksi+": "+(it.nama||it.judul||id));
    simpan(); return it;
  }
  function hapus(koleksi, id, aktor){
    muat();
    const i = DB[koleksi].findIndex(x=>x.id===id);
    if (i < 0) return false;
    const nm = DB[koleksi][i].nama || DB[koleksi][i].judul || id;
    DB[koleksi].splice(i,1);
    catat(aktor||"admin", "hapus", koleksi+": "+nm);
    simpan(); return true;
  }

  /* ---------- perhitungan KPI ---------- */
  function hitungKpi(){
    muat();
    const aktif = DB.sekolah.filter(s=>s.tahap==="aktif");
    const siswa = aktif.reduce((a,s)=>a+(s.siswa||0),0);
    const nilaiTahunan = DB.sekolah.reduce((a,s)=>a+(s.nilai||0),0);
    const terbuka = DB.tiket.filter(t=>t.status!=="selesai").length;
    const trial = DB.sekolah.filter(s=>s.tahap==="trial").length;
    const lead = DB.sekolah.filter(s=>s.tahap==="lead"||s.tahap==="negosiasi").length;
    const churn = DB.sekolah.filter(s=>s.tahap==="churn").length;
    const totalSekolah = DB.sekolah.length || 1;
    return {
      siswaAktif: siswa, sekolahAktif: aktif.length, totalSekolah: DB.sekolah.length,
      nilaiTahunan, tiketTerbuka: terbuka, trial, lead, churn,
      churnRate: +(churn/totalSekolah*100).toFixed(1),
      konversi: +(aktif.length/totalSekolah*100).toFixed(1),
      errorTercatat: DB.error.length,
      temuanAi: (DB.ai.temuan||[]).length
    };
  }

  /* ---------- ekspor / impor ---------- */
  function ekspor(){
    muat();
    return JSON.stringify(DB, null, 2);
  }
  function impor(json){
    const d = JSON.parse(json);
    if (!d || typeof d !== "object" || !d.sekolah) throw new Error("Berkas tidak dikenali");
    DB = d; simpan(); catat("admin","impor","Data dipulihkan dari berkas cadangan");
    return true;
  }
  function csvSekolah(){
    muat();
    const head = ["nama","kota","kontak","telp","tahap","siswa","guru","paket","nilai","catatan"];
    const baris = DB.sekolah.map(s=>head.map(h=>{
      const v = String(s[h] === undefined ? "" : s[h]).replace(/"/g,'""');
      return '"'+v+'"';
    }).join(","));
    return [head.join(","), ...baris].join("\n");
  }

  /* ---------- pengumuman untuk aplikasi anak ---------- */
  function pengumumanAktif(){
    muat();
    const t = new Date().toISOString().slice(0,10);
    return DB.cms.pengumuman.filter(p=>p.aktif && (!p.mulai || p.mulai <= t) && (!p.akhir || p.akhir >= t));
  }

  /* ---------------- laporan bulanan untuk pemilik ---------------- */
  function laporanBulan(bulan){            // bulan: "YYYY-MM" (default bulan ini)
    const b = bulan || new Date().toISOString().slice(0,7);
    const dalam = (iso) => String(iso||"").slice(0,7) === b;
    const aktif = DB.sekolah.filter(s=>s.tahap==="aktif");
    const langganan = DB.langganan.filter(l=>dalam(l.mulai) || dalam(l.berakhir));
    const totalNilai = aktif.reduce((a,s)=>{
      const p = DB.paket.find(x=>x.id===s.paket); return a + (p? p.harga*(s.siswa>0?1:1) : 0);
    },0);
    const tiketBulan = DB.tiket.filter(t=>dalam(t.dibuat));
    const auditBulan = DB.audit.filter(a=>dalam(a.waktu));
    const tahap = {};
    DB.sekolah.forEach(s=>{ tahap[s.tahap] = (tahap[s.tahap]||0)+1; });
    return {
      bulan: b,
      judul: "Laporan Bulanan — Hitung Ceria",
      sekolah: { total: DB.sekolah.length, aktif: aktif.length, tahap },
      siswa: DB.sekolah.reduce((a,s)=>a+(s.siswa||0),0),
      nilaiLangganan: totalNilai,
      langganan: { jumlah: langganan.length, diperpanjang: langganan.filter(l=>l.status==="aktif").length },
      tiket: { total: tiketBulan.length,
               dijawabAi: tiketBulan.filter(t=>t.status==="terjawab-ai").length,
               selesai: tiketBulan.filter(t=>t.status==="selesai").length,
               perluPetugas: tiketBulan.filter(t=>t.status==="perlu-petugas").length },
      aktivitas: auditBulan.length,
      kesehatan: (DB.ai && DB.ai.diagnosa && DB.ai.diagnosa.skor) || 0,
      mutu: (DB.ai && DB.ai.kualitas && DB.ai.kualitas.skor) || 0,
      catatan: []
    };
  }

  window.AdminData = {
    muat, simpan, catat, resetDemo, kosongkan, seed,
    tambah, ubah, hapus, hitungKpi, ekspor, impor, csvSekolah, pengumumanAktif, laporanBulan,
    get DB(){ return muat(); },
    uid, hari
  };
})();
