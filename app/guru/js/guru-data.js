/* ============================================================
   guru-data.js — data Dashboard Guru (Hitung Ceria)
   Menyimpan: profil sekolah, kelas, siswa (nama panggilan saja),
   kemajuan belajar, konten kelas, dan PENGAJUAN menu tambahan
   yang diteruskan ke Dashboard Admin (dengan perkiraan biaya).
   Privasi: tidak ada email, telepon, alamat, atau foto anak.
   ============================================================ */
(function(){
  "use strict";
  const KUNCI = "hc-guru-v1";
  const KUNCI_ADMIN = "hc-admin-v1";     // untuk membaca pengumuman & paket dari admin

  const uid  = (p) => p + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2,6);
  const hari = (n) => { const d = new Date(); d.setDate(d.getDate()+n); return d.toISOString().slice(0,10); };
  const kini = () => new Date().toISOString();

  /* ---------- katalog menu yang bisa diajukan (harga acuan) ---------- */
  const KATALOG = [
    { id:"menu-kelas",   nama:"Tambah 1 Kelas Baru",           harga:350000,  unit:"per kelas / tahun",
      ket:"Kuota satu rombongan belajar (maks 25 anak) + dasbor kelas." },
    { id:"menu-siswa",   nama:"Tambah Kuota Siswa (+50)",       harga:600000,  unit:"per 50 anak / tahun",
      ket:"Menambah kapasitas siswa aktif pada akun sekolah." },
    { id:"menu-guru",    nama:"Akun Guru Tambahan",             harga:200000,  unit:"per guru / tahun",
      ket:"Akses dasbor guru untuk satu pendidik." },
    { id:"menu-laporan", nama:"Laporan PDF Bulanan Otomatis",   harga:450000,  unit:"per sekolah / tahun",
      ket:"Rapor capaian per anak, siap cetak, dikirim tiap bulan." },
    { id:"menu-hijaiyah",nama:"Paket Hijaiyah Lengkap + Kuis",  harga:500000,  unit:"sekali bayar",
      ket:"28 huruf berharakat, audio perempuan Arab, kuis interaktif." },
    { id:"menu-cetak",   nama:"Paket Aset Cetak Premium",       harga:400000,  unit:"sekali bayar",
      ket:"8 paket PDF 300 DPI: kartu, menulis, mewarnai." },
    { id:"menu-cerita",  nama:"Paket 17 Cerita Rakyat + Narasi",harga:750000,  unit:"sekali bayar",
      ket:"Buku interaktif, gambar per halaman, narasi otomatis." },
    { id:"menu-bahasa",  nama:"Flashcard 11 Bahasa",            harga:650000,  unit:"sekali bayar",
      ket:"583 kata dengan suara penutur asli tiap bahasa." },
    { id:"menu-custom",  nama:"Modul Khusus (permintaan sendiri)", harga:0,    unit:"sesuai penawaran",
      ket:"Mis. modul bahasa daerah, tema sekolah, atau integrasi rapor." }
  ];

  /* ---------- data contoh ---------- */
  function seed(){
    const siswa = [
      { id:"sw-1", panggilan:"Nara",  avatar:"rabbit",  kelas:"kb-a", lahir:2020, aktif:true },
      { id:"sw-2", panggilan:"Bima",  avatar:"cat",     kelas:"kb-a", lahir:2020, aktif:true },
      { id:"sw-3", panggilan:"Salsa", avatar:"duck",    kelas:"kb-a", lahir:2021, aktif:true },
      { id:"sw-4", panggilan:"Raka",  avatar:"lion",    kelas:"kb-b", lahir:2020, aktif:true },
      { id:"sw-5", panggilan:"Dewi",  avatar:"bird",    kelas:"kb-b", lahir:2021, aktif:true },
      { id:"sw-6", panggilan:"Fajar", avatar:"fish",    kelas:"tk-a", lahir:2019, aktif:true },
      { id:"sw-7", panggilan:"Intan", avatar:"cat",     kelas:"tk-a", lahir:2019, aktif:true }
    ];
    const kelas = [
      { id:"kb-a", nama:"KB A — Melati",  guru:"Bu Rina",  kuota:20 },
      { id:"kb-b", nama:"KB B — Anggrek", guru:"Bu Sari",  kuota:20 },
      { id:"tk-a", nama:"TK A — Matahari",guru:"Pak Dimas",kuota:25 }
    ];
    /* kemajuan: pulau, level, bintang, benar, total */
    const kemajuan = [
      { siswaId:"sw-1", pulau:"count",   level:6, bintang:3, benar:28, total:30, waktu: hari(-1)+"T09:12" },
      { siswaId:"sw-1", pulau:"compare", level:4, bintang:2, benar:17, total:20, waktu: hari(-1)+"T09:30" },
      { siswaId:"sw-1", pulau:"add",     level:2, bintang:3, benar:15, total:15, waktu: hari(-2)+"T10:05" },
      { siswaId:"sw-2", pulau:"count",   level:3, bintang:2, benar:13, total:15, waktu: hari(-1)+"T09:40" },
      { siswaId:"sw-2", pulau:"shape",   level:1, bintang:1, benar:8,  total:10, waktu: hari(-3)+"T11:00" },
      { siswaId:"sw-3", pulau:"count",   level:2, bintang:3, benar:10, total:10, waktu: hari(-2)+"T08:50" },
      { siswaId:"sw-4", pulau:"count",   level:5, bintang:3, benar:24, total:25, waktu: hari(-1)+"T13:20" },
      { siswaId:"sw-4", pulau:"letters", level:3, bintang:2, benar:14, total:15, waktu: hari(-4)+"T14:10" },
      { siswaId:"sw-5", pulau:"count",   level:4, bintang:2, benar:18, total:20, waktu: hari(-2)+"T09:15" },
      { siswaId:"sw-6", pulau:"count",   level:6, bintang:3, benar:30, total:30, waktu: hari(-1)+"T10:00" },
      { siswaId:"sw-6", pulau:"sub",     level:5, bintang:3, benar:23, total:25, waktu: hari(-1)+"T10:40" },
      { siswaId:"sw-6", pulau:"pattern", level:4, bintang:2, benar:16, total:20, waktu: hari(-5)+"T09:00" },
      { siswaId:"sw-7", pulau:"count",   level:1, bintang:1, benar:6,  total:10, waktu: hari(-6)+"T08:30" }
    ];
    const konten = [
      { id:"kt-1", judul:"Pesan pagi: cuci tangan dulu", tipe:"pengumuman", aktif:true,
        isi:"Sebelum belajar, cuci tangan dengan sabun ya. Kabi sudah siap menunggu!", dibuat: hari(-2) },
      { id:"kt-2", judul:"Tugas rumah: hitung 5 benda", tipe:"tugas", aktif:true,
        isi:"Minta anak menghitung 5 benda di rumah (sendok, mainan) lalu ceritakan besok.", dibuat: hari(-1) }
    ];
    const orangtua = [
      { id:"ot-1", nama:"Ibu Wulan",  anakId:"sw-1", topik:"Perkembangan belajar", status:"selesai",
        catatan:"Nara sudah lancar berhitung 1-10. Lanjut ke Pulau Banding.", dibuat: hari(-4) },
      { id:"ot-2", nama:"Bapak Andi", anakId:"sw-4", topik:"Tagihan", status:"diproses",
        catatan:"Menanyakan invoice tambahan kelas baru.", dibuat: hari(-2) },
      { id:"ot-3", nama:"Ibu Sari",   anakId:"sw-7", topik:"Kehadiran", status:"baru",
        catatan:"Intan absen 2 hari karena sakit.", dibuat: hari(-1) }
    ];
    return {
      meta: { versi:1, dibuat:kini(), sumber:"contoh" },
      sekolah: { id:"sk-lokal", nama:"TK Tunas Harapan", kota:"Mojokerto",
                 narahubung:"Bu Rina", paket:"pro", kodeSekolah:"TUNAS7",
                 berlakuSampai: hari(200), maksSiswa:60, maksGuru:6 },
      kelas, siswa, kemajuan, konten, orangtua,
      pengajuan: [
        { id:"pg-1", menuId:"menu-laporan", nama:"Laporan PDF Bulanan Otomatis",
          harga:450000, alasan:"Orang tua minta rapor bulanan.", status:"menunggu",
          dibuat: hari(-3), catatanAdmin:"" }
      ],
      audit: [{ waktu:kini(), aktor:"sistem", aksi:"inisialisasi", detail:"Data contoh dashboard guru dibuat" }]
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
    if (!DB || !DB.sekolah) DB = seed();
    DB.orangtua = DB.orangtua || [];
    DB.pengajuan = DB.pengajuan || [];
    DB.konten = DB.konten || [];
    // migrasi status lama "diajukan" → "menunggu"
    DB.pengajuan.forEach(p=>{ if (p.status === "diajukan") p.status = "menunggu"; });
    return DB;
  }
  function simpan(){
    try{ localStorage.setItem(KUNCI, JSON.stringify(DB)); }catch(e){}
  }
  function catat(aksi, detail){
    DB.audit.unshift({ waktu:kini(), aktor:"guru", aksi, detail });
    if (DB.audit.length > 300) DB.audit.length = 300;
    simpan();
  }
  function reset(){ DB = seed(); simpan(); return DB; }

  /* ---------- CRUD ---------- */
  function tambah(tabel, isi){
    const d = muat();
    if (!d[tabel]) d[tabel] = [];
    const baris = Object.assign({ id: uid(tabel.slice(0,2)) }, isi);
    d[tabel].push(baris);
    catat("tambah", tabel + ": " + (baris.nama || baris.judul || baris.panggilan || baris.id));
    return baris;
  }
  function ubah(tabel, id, ubahan){
    const d = muat();
    const i = (d[tabel]||[]).findIndex(x=>x.id===id);
    if (i < 0) return null;
    d[tabel][i] = Object.assign({}, d[tabel][i], ubahan);
    catat("ubah", tabel + ": " + (d[tabel][i].nama || d[tabel][i].judul || d[tabel][i].id));
    return d[tabel][i];
  }
  function hapus(tabel, id){
    const d = muat();
    const i = (d[tabel]||[]).findIndex(x=>x.id===id);
    if (i < 0) return false;
    const nama = d[tabel][i].nama || d[tabel][i].judul || d[tabel][i].id;
    d[tabel].splice(i,1);
    catat("hapus", tabel + ": " + nama);
    return true;
  }

  /* ---------- ringkasan (KPI guru) ---------- */
  function hitungKpi(){
    const d = muat();
    const siswaAktif = d.siswa.filter(s=>s.aktif).length;
    const kelasAktif = d.kelas.length;
    const totalBenar = d.kemajuan.reduce((a,k)=>a+k.benar,0);
    const totalSoal  = d.kemajuan.reduce((a,k)=>a+k.total,0);
    const pulauSelesai = d.kemajuan.filter(k=>k.level>=6).length;
    return {
      siswaAktif, kelasAktif,
      maksSiswa: d.sekolah.maksSiswa,
      persenKuota: Math.round(siswaAktif / Math.max(1,d.sekolah.maksSiswa) * 100),
      ketepatan: totalSoal ? Math.round(totalBenar/totalSoal*100) : 0,
      pulauSelesai,
      pengajuanBaru: (d.pengajuan||[]).filter(p=>p.status==="diajukan").length,
      pengajuanDisetujui: (d.pengajuan||[]).filter(p=>p.status==="disetujui").length,
      nilaiPengajuan: (d.pengajuan||[]).filter(p=>p.status!=="ditolak").reduce((a,p)=>a+(p.harga||0),0),
      sisaHari: Math.max(0, Math.ceil((new Date(d.sekolah.berlakuSampai) - new Date())/86400000))
    };
  }

  /* ---------- rekap per anak ---------- */
  function rekapSiswa(){
    const d = muat();
    return d.siswa.map(s=>{
      const k = d.kemajuan.filter(x=>x.siswaId===s.id);
      const benar = k.reduce((a,x)=>a+x.benar,0);
      const total = k.reduce((a,x)=>a+x.total,0);
      const pulau = {};
      k.forEach(x=>{ pulau[x.pulau] = Math.max(pulau[x.pulau]||0, x.level); });
      return {
        id:s.id, panggilan:s.panggilan, avatar:s.avatar, kelas:s.kelas, aktif:s.aktif,
        jumlahSesi:k.length,
        ketepatan: total ? Math.round(benar/total*100) : 0,
        bintang: k.reduce((a,x)=>a+(x.bintang||0),0),
        pulau, terakhir: k.map(x=>x.waktu).sort().pop() || null
      };
    });
  }

  /* ---------- rekap per kelas ---------- */
  function rekapKelas(){
    const d = muat(), anak = rekapSiswa();
    return d.kelas.map(k=>{
      const anggota = anak.filter(a=>a.kelas===k.id);
      const tepat = anggota.length ? Math.round(anggota.reduce((a,x)=>a+x.ketepatan,0)/anggota.length) : 0;
      return Object.assign({}, k, {
        jumlah: anggota.length,
        sisaKuota: Math.max(0, (k.kuota||0) - anggota.length),
        ketepatan: tepat,
        bintang: anggota.reduce((a,x)=>a+x.bintang,0)
      });
    });
  }

  /* ---------- pengajuan menu ke admin ---------- */
  function ajukanMenu(menuId, alasan){
    const d = muat();
    const menu = KATALOG.find(m=>m.id===menuId);
    if (!menu) return null;
    const baris = {
      id: uid("pg"), menuId, nama: menu.nama, harga: menu.harga,
      alasan: alasan || "", status: "menunggu", dibuat: kini(), catatanAdmin: ""
    };
    d.pengajuan.unshift(baris);
    catat("ajukan", "menu: " + menu.nama);
    return baris;
  }
  function batalkanPengajuan(id){
    const d = muat();
    const i = d.pengajuan.findIndex(p=>p.id===id);
    if (i < 0) return false;
    d.pengajuan.splice(i,1);
    catat("batalkan", "pengajuan " + id);
    return true;
  }

  /* ---------- baca pengumuman & paket dari Dashboard Admin ---------- */
  function dariAdmin(){
    try{
      const raw = localStorage.getItem(KUNCI_ADMIN);
      if (!raw) return { pengumuman:[], paket:[] };
      const a = JSON.parse(raw);
      return {
        pengumuman: ((a.cms && a.cms.pengumuman) || []).filter(p => p.aktif !== false),
        paket: a.paket || []
      };
    }catch(e){ return { pengumuman:[], paket:[] }; }
  }

  /* ---------- ekspor ---------- */
  function ekspor(){ return JSON.stringify(muat(), null, 1); }
  function csvSiswa(){
    const baris = [["Nama panggilan","Kelas","Sesi","Ketepatan (%)","Bintang","Terakhir belajar"]];
    rekapSiswa().forEach(s=>{
      baris.push([s.panggilan, (muat().kelas.find(k=>k.id===s.kelas)||{}).nama || s.kelas,
        s.jumlahSesi, s.ketepatan, s.bintang, s.terakhir||"-"]);
    });
    return baris.map(r=>r.join(",")).join("\n");
  }

  window.GuruData = {
    muat, simpan, catat, reset, tambah, ubah, hapus,
    hitungKpi, rekapSiswa, rekapKelas, ajukanMenu, batalkanPengajuan,
    dariAdmin, ekspor, csvSiswa, KATALOG,
    get DB(){ return muat(); }
  };
})();
