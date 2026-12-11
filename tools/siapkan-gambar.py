#!/usr/bin/env python3
"""Siapkan ilustrasi cerita: app/cerita/raw/<id>-NN.jpg → app/cerita/halaman/<id>-NN.jpg

- dipotong ke rasio 16:9 (tengah), diperkecil ke 1000×562
- JPEG kualitas 84 (ukuran ±100–200 KB per halaman)
- berkas mentah dihapus setelah berhasil

Pakai:  python3 tools/siapkan-gambar.py [id]
        python3 tools/siapkan-gambar.py          # semua berkas di raw/
        python3 tools/siapkan-gambar.py malin    # hanya satu cerita
"""
import os
import sys
from PIL import Image

AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(AKAR, "app", "cerita", "raw")
HAL = os.path.join(AKAR, "app", "cerita", "halaman")
LEBAR, TINGGI, MUTU = 1000, 562, 84


def potong_16_9(im):
    """Potong tengah ke rasio 16:9 lalu perkecil."""
    w, h = im.size
    target = LEBAR / TINGGI
    if w / h > target:                      # terlalu lebar → potong kiri-kanan
        baru_w = int(h * target)
        kiri = (w - baru_w) // 2
        im = im.crop((kiri, 0, kiri + baru_w, h))
    else:                                   # terlalu tinggi → potong atas-bawah
        baru_h = int(w / target)
        atas = (h - baru_h) // 2
        im = im.crop((0, atas, w, atas + baru_h))
    return im.resize((LEBAR, TINGGI), Image.LANCZOS)


def main():
    saring = sys.argv[1] if len(sys.argv) > 1 else None
    if not os.path.isdir(RAW):
        print("Tidak ada folder mentah:", RAW)
        return
    os.makedirs(HAL, exist_ok=True)
    berkas = sorted(f for f in os.listdir(RAW) if f.lower().endswith((".jpg", ".jpeg", ".png")))
    if saring:
        berkas = [f for f in berkas if f.startswith(saring)]
    if not berkas:
        print("Tidak ada berkas untuk diproses.")
        return
    total = 0
    for f in berkas:
        asal = os.path.join(RAW, f)
        nama = os.path.splitext(f)[0] + ".jpg"
        tujuan = os.path.join(HAL, nama)
        try:
            im = Image.open(asal).convert("RGB")
            im = potong_16_9(im)
            im.save(tujuan, "JPEG", quality=MUTU, optimize=True, progressive=True)
            ukuran = os.path.getsize(tujuan)
            total += ukuran
            os.remove(asal)
            print(f"✓ {nama:16s} {ukuran/1024:6.1f} KB")
        except Exception as e:
            print(f"✗ {f}: {e}")
    print(f"\nSelesai: {len(berkas)} berkas, {total/1e6:.2f} MB → {HAL}")
    sisa = os.listdir(RAW)
    if not sisa:
        os.rmdir(RAW)
        print("Folder mentah dibersihkan.")
    else:
        print("Masih ada", len(sisa), "berkas di folder mentah.")


if __name__ == "__main__":
    main()
