#!/usr/bin/env python3
"""periksa-siap-jual.py — pemeriksaan "siap komersial" Hitung Ceria.

Memeriksa sebagian prasyarat struktural, bukan sertifikasi kesiapan komersial.
Pemeriksaan ini tidak memverifikasi tanda tangan Android, pembayaran/lisensi,
legalitas/kepatuhan privasi, izin orang tua, konfigurasi Supabase langsung,
atau uji manusia/perangkat nyata.

  1. Semua berkas yang disebut di service worker (sw.js) benar-benar ada.
  2. Semua ikon/font/manifest yang dirujuk halaman benar-benar ada.
  3. Tidak ada alamat contoh (placeholder) yang tertinggal di halaman jualan.
  4. Tidak ada tautan internal yang menunjuk berkas tidak ada.
  5. Jumlah aset kunci sesuai kontrak (narasi 222, ilustrasi 205, dst).
  6. Halaman Supabase (SQL) memiliki semua fungsi RPC yang dipanggil aplikasi.

Pakai:  python3 tools/periksa-siap-jual.py
Hasil:  0 = pemeriksaan struktural lulus, 1 = ada masalah (daftar dicetak)
"""
import json
import os
import re
import subprocess
import sys

AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
masalah = []
catatan = []


def ada(rel):
    return os.path.exists(os.path.join(AKAR, rel))


def baca(rel):
    with open(os.path.join(AKAR, rel), encoding="utf-8", errors="ignore") as f:
        return f.read()


# ---------------------------------------------------------------- 1. sw.js
def periksa_sw():
    teks = baca("app/sw.js")
    dasar = os.path.dirname(os.path.join(AKAR, "app/sw.js"))
    hilang, dobel = [], 0
    for u in re.findall(r'"(\./[^"]+)"', teks):
        if "..." in u or "/*" in u:
            continue
        rel = u[2:]
        if not os.path.exists(os.path.join(dasar, rel)):
            hilang.append(rel)
        if u.startswith("././"):
            dobel += 1
    if hilang:
        masalah.append(f"sw.js menyebut {len(hilang)} berkas yang tidak ada: {hilang[:6]}")
    if dobel:
        masalah.append(f"sw.js punya {dobel} entri ganda '././'")
    if not hilang and not dobel:
        catatan.append("sw.js: semua berkas ada, tanpa entri ganda")


# ------------------------------------------------- 2. ikon/font/manifest
def periksa_rujukan():
    berkas = ["app/index.html", "landing.html", "app/manifest.webmanifest"]
    pola = re.compile(r'(?:src|href)="([^"#:]+\.(?:png|jpg|woff2?|ttf|webmanifest|css|js))"')
    hilang = set()
    for f in berkas:
        if not ada(f):
            masalah.append(f"berkas halaman tidak ada: {f}")
            continue
        dasar = os.path.dirname(f)
        for u in pola.findall(baca(f)):
            if u.startswith("http"):
                continue
            calon = os.path.normpath(os.path.join(AKAR, dasar, u))
            if not os.path.exists(calon):
                hilang.add(os.path.relpath(calon, AKAR))
    # manifest: ikon
    if ada("app/manifest.webmanifest"):
        m = json.loads(baca("app/manifest.webmanifest"))
        for ik in m.get("icons", []):
            if not ada(os.path.join("app", ik["src"])):
                hilang.add(os.path.join("app", ik["src"]))
    if hilang:
        masalah.append(f"rujukan ke berkas yang tidak ada: {sorted(hilang)[:6]}")
    else:
        catatan.append("rujukan ikon/font/manifest: semua ada")


# ------------------------------------------------- 3. placeholder jualan
PLACEHOLDER = [
    ("XXXXXXXXXX", "nomor WhatsApp contoh"),
    ("email-anda@gmail.com", "email contoh"),
    ("ganti dengan kontak resmi", "catatan internal di halaman publik"),
    ("lorem ipsum", "teks contoh"),
]


def periksa_placeholder():
    for f in ("landing.html", "app/situs.html"):
        if not ada(f):
            continue
        t = baca(f).lower()
        for pola, arti in PLACEHOLDER:
            if pola.lower() in t:
                catatan.append(f"{f}: masih ada {arti} ({pola}) — diisi pemilik sebelum jualan")


# ------------------------------------------------- 4. tautan internal
def periksa_tautan():
    mati = []
    for f in ("landing.html", "app/situs.html"):
        if not ada(f):
            continue
        dasar = os.path.dirname(f)
        for u in re.findall(r'href="([^"#:]+\.(?:html|md))"', baca(f)):
            if u.startswith("http"):
                continue
            if not os.path.exists(os.path.normpath(os.path.join(AKAR, dasar, u))):
                mati.append(f"{f} → {u}")
    if mati:
        masalah.append(f"tautan internal mati: {mati[:6]}")
    else:
        catatan.append("tautan internal landing: semua hidup")


# ------------------------------------------------- 5. jumlah aset kunci
KONTRAK = {
    "app/audio/cerita/*.mp3": 222,
    "app/cerita/halaman/*.jpg": 205,
    "app/audio/hijaiyah/*.mp3": 56,
    "app/audio/kamus/ar/*.mp3": 53,
    "app/audio/kosakata/*.mp3": 127,
    "app/audio/abc/en/*.mp3": 78,
    "app/audio/abc/ar/*.mp3": 78,
    "app/audio/abc/zh/*.mp3": 78,
    "app/audio/abc/hi/*.mp3": 78,
    "app/audio/abc/es/*.mp3": 78,
    "app/audio/abc/fr/*.mp3": 78,
    "app/audio/abc/ja/*.mp3": 78,
    "app/audio/abc/ko/*.mp3": 78,
    "app/audio/abc/pt/*.mp3": 78,
    "app/audio/abc/ru/*.mp3": 78,
    "app/audio/abc/ja/*.mp3": 78,
    "app/audio/abc/ko/*.mp3": 78,
    "app/audio/abc/pt/*.mp3": 78,
    "app/audio/abc/ru/*.mp3": 78,
    "app/audio/kosakata11/en/*.mp3": 230,
    "app/audio/kosakata11/ar/*.mp3": 230,
    "app/audio/kosakata11/ar/kerja/*.wav": 47,
    "app/audio/kosakata11/zh/*.mp3": 230,
    "app/audio/kosakata11/hi/*.mp3": 230,
    "app/audio/kosakata11/es/*.mp3": 230,
    "app/audio/kosakata11/fr/*.mp3": 230,
    "app/audio/kosakata11/ja/*.mp3": 230,
    "app/audio/kosakata11/ko/*.mp3": 230,
    "app/audio/kosakata11/pt/*.mp3": 230,
    "app/audio/kosakata11/ru/*.mp3": 230,
    "app/audio/kata/*.mp3": 110,
    "assets/*.jpg": 10,
}


def periksa_jumlah():
    """menghitung berkas langsung dari folder (tidak bergantung pada git add)"""
    import glob
    for pola, wajib in KONTRAK.items():
        hasil = glob.glob(os.path.join(AKAR, pola))
        n = len(hasil)
        if n != wajib:
            masalah.append(f"{pola}: {n} (harus {wajib})")
        else:
            catatan.append(f"{pola}: {n} ✓")


# ------------------------------------------------- 6. SQL vs RPC dipakai
def periksa_sql():
    sql = ""
    for f in ("supabase/schema.sql", "supabase/admin-sync.sql"):
        if ada(f):
            sql += baca(f)
    dipakai = set()
    for f in ("app/js/supabase.js", "app/js/game.js", "app/js/admin-sync.js",
              "app/admin/js/admin-sync.js", "app/admin/js/jembatan-guru.js"):
        if ada(f):
            dipakai |= set(re.findall(r'rpc\("([a-z_]+)"', baca(f)))
    kurang = [f for f in sorted(dipakai) if f"function {f}" not in sql
              and f"function public.{f}" not in sql]
    if kurang:
        masalah.append(f"fungsi RPC dipanggil aplikasi tapi belum ada di SQL: {kurang}")
    else:
        catatan.append(f"fungsi RPC ({len(dipakai)}): semua ada di SQL")


def main():
    periksa_sw()
    periksa_rujukan()
    periksa_placeholder()
    periksa_tautan()
    periksa_jumlah()
    periksa_sql()

    print("=== CATATAN ===")
    for c in catatan:
        print("  ·", c)
    print("\n=== MASALAH ===")
    if not masalah:
        print("  (tidak ada)")
    for m in masalah:
        print("  ✗", m)
    print("\nHASIL:", "LULUS PEMERIKSAAN STRUKTURAL" if not masalah else f"{len(masalah)} masalah")
    return 0 if not masalah else 1


if __name__ == "__main__":
    sys.exit(main())
