#!/usr/bin/env python3
"""Tulis app/cerita/halaman/manifest.js — daftar halaman yang SUDAH punya gambar.

Story.html hanya memakai berkas yang terdaftar di sini, sehingga halaman yang
belum selesai jatuh ke gambar cadangan tanpa memicu 404 di konsol.
Jalankan setiap kali gambar baru ditambahkan.
"""
import os, re, json, datetime

AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FOLDER = os.path.join(AKAR, "app", "cerita", "halaman")
KELUAR = os.path.join(FOLDER, "manifest.js")

def main():
    peta = {}
    for f in sorted(os.listdir(FOLDER)):
        m = re.match(r"^([a-z0-9]+)-(\d{2})\.jpg$", f)
        if not m:
            continue
        peta.setdefault(m.group(1), []).append(int(m.group(2)))
    for k in peta:
        peta[k] = sorted(peta[k])
    total = sum(len(v) for v in peta.values())
    waktu = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")
    isi = (
        "/* dibuat otomatis oleh tools/gen-manifest-cerita.py — jangan disunting tangan\n"
        f"   {waktu} · {len(peta)} cerita · {total} halaman bergambar */\n"
        "window.HC_HALAMAN = " + json.dumps(peta, separators=(",", ":")) + ";\n"
    )
    with open(KELUAR, "w") as f:
        f.write(isi)
    print(f"✓ {KELUAR}\n  {len(peta)} cerita · {total} halaman bergambar")
    for k, v in peta.items():
        print(f"   {k:<12} {len(v):>2} halaman → {v[0]}..{v[-1]}")

if __name__ == "__main__":
    main()
