/* Hitung Ceria — jembatan antar-dashboard (guru ⇄ admin)
   Dibaca oleh admin/index.html dan guru/index.html.
   Semua data tetap lokal (localStorage), tanpa jaringan. */
(function(){
  "use strict";
  const K_GURU  = "hc-guru-v1";
  const K_ADMIN = "hc-admin-v1";

  function baca(k){ try{ return JSON.parse(localStorage.getItem(k) || "null"); }catch(e){ return null; } }
  function tulis(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); return true; }catch(e){ return false; } }

  /* ---- daftar pengajuan dari semua "sekolah" di localStorage ---- */
  function pengajuanGuru(){
    const g = baca(K_GURU);
    if (!g || !Array.isArray(g.pengajuan)) return [];
    const namaSekolah = (g.sekolah && g.sekolah.nama) || "Sekolah";
    const kode = (g.sekolah && g.sekolah.kodeSekolah) || "-";
    return g.pengajuan.map(p => Object.assign({}, p, { sekolah: namaSekolah, kodeSekolah: kode }));
  }

  /* ---- admin memutuskan pengajuan ----
     Hanya mengubah data guru. Pencatatan pendapatan/audit dilakukan oleh
     Dashboard Admin lewat AdminData supaya tidak ditimpa cache internal. */
  function putuskan(id, status, catatan){
    const g = baca(K_GURU);
    if (!g || !Array.isArray(g.pengajuan)) return null;
    const p = g.pengajuan.find(x => x.id === id);
    if (!p) return null;
    p.status = status;
    p.catatanAdmin = catatan || "";
    p.diputuskan = new Date().toISOString().slice(0,10);
    tulis(K_GURU, g);
    return JSON.parse(JSON.stringify(p));
  }

  /* ---- admin → guru: pengumuman dari CMS admin ---- */
  function pengumumanUntukGuru(){
    const a = baca(K_ADMIN);
    if (!a) return [];
    const daftar = (a.konten || a.pengumuman || []).filter(k => k.aktif !== false);
    return daftar.map(k => ({ teks: k.judul || k.teks || "", tipe: k.tipe || "pengumuman" }));
  }

  /* ---- ringkasan untuk KPI admin ---- */
  function ringkasUntukAdmin(){
    const p = pengajuanGuru();
    const baru = p.filter(x => x.status === "menunggu");
    return {
      total: p.length,
      menunggu: baru.length,
      disetujui: p.filter(x => x.status === "disetujui").length,
      ditolak: p.filter(x => x.status === "ditolak").length,
      nilaiMenunggu: baru.reduce((s, x) => s + (x.harga || 0), 0),
      nilaiDisetujui: p.filter(x => x.status === "disetujui").reduce((s, x) => s + (x.harga || 0), 0),
      daftar: p
    };
  }

  /* ---- demo: buat satu pengajuan contoh agar panel tidak kosong ---- */
  function seedDemo(){
    const a = baca(K_ADMIN);
    if (!a) return false;
    return !!a;
  }

  window.HcJembatan = { pengajuanGuru, putuskan, pengumumanUntukGuru, ringkasUntukAdmin, seedDemo };
})();
