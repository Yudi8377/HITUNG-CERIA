#!/usr/bin/env python3
"""gen-kosakata-11.py — klip suara kosakata 11 bahasa.

Menghasilkan, untuk setiap kata (115) dan setiap bahasa (11):
  app/audio/kosakata11/<bhs>/<kunci>.mp3   kata + artinya (satu klip)
  app/audio/kosakata11/<bhs>/arti-<kunci>.mp3  artinya saja (bahasa Indonesia)

Bahasa Indonesia memakai klip lama (app/audio/kosakata/<kunci>.mp3) yang sudah ada,
jadi yang direkam: 10 bahasa x 115 kata x 2 = 2300 klip.

Pakai:
  python3 tools/gen-kosakata-11.py                 # semua bahasa
  python3 tools/gen-kosakata-11.py --bahasa en ar
  python3 tools/gen-kosakata-11.py --kata 0 1 2    # coba beberapa kata
"""
import asyncio
import importlib.util
import os
import sys

import numpy as np
import edge_tts

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_kosakata_inti import rapikan, simpan, potong, ke_array, SR  # noqa: E402

AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KELUAR = os.path.join(AKAR, "app", "audio", "kosakata11")
PARALEL = 4
JEDA = 0.38
COBA = 5

SUARA = {
    "en": "en-US-AvaNeural", "ar": "ar-SA-ZariyahNeural", "zh": "zh-CN-XiaoxiaoNeural",
    "hi": "hi-IN-SwaraNeural", "es": "es-ES-ElviraNeural", "fr": "fr-FR-DeniseNeural",
    "ja": "ja-JP-NanamiNeural", "ko": "ko-KR-SunHiNeural", "pt": "pt-BR-FranciscaNeural",
    "ru": "ru-RU-SvetlanaNeural",
}
RATE = {"ar": "-14%", "ja": "-10%", "ko": "-10%", "zh": "-8%", "hi": "-8%"}
ARTI = "id-ID-GadisNeural"


def muat():
    p = os.path.join(AKAR, "tools", "kosakata-11.py")
    spec = importlib.util.spec_from_file_location("ko11", p)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def aman(kunci):
    return kunci.replace(" ", "-")


async def tts(teks, suara, rate, keluar, sem):
    async def kerja():
        for c in range(1, COBA + 1):
            try:
                await edge_tts.Communicate(teks, suara, rate=rate).save(keluar)
                if os.path.getsize(keluar) > 380:
                    return True
            except Exception:
                pass
            await asyncio.sleep(0.6 * c)
        return False
    async with sem:
        return await kerja()


def sambung(a, b, jeda=JEDA):
    xf = int(SR * 0.015)
    if len(a) > xf and len(b) > xf:
        ekor = a[-xf:] * np.linspace(1, 0, xf, dtype=np.float32)
        kepala = b[:xf] * np.linspace(0, 1, xf, dtype=np.float32)
        inti = np.concatenate([a[:-xf], ekor + kepala, b[xf:]])
    else:
        inti = np.concatenate([a, b])
    y = np.concatenate([inti, np.zeros(int(SR * jeda), np.float32)])
    pk = float(np.max(np.abs(y))) or 1.0
    return y * (0.708 / pk)


async def satu(mod, bahasa, kunci, sem):
    b = mod.baris(kunci)
    kata = b[bahasa][0]
    arti = b["id"][0]
    suara = SUARA[bahasa]
    rate = RATE.get(bahasa, "-8%")
    fk = f"/tmp/k11_{bahasa}_{aman(kunci)}_k.mp3"
    fa = f"/tmp/k11_arti_{aman(kunci)}_a.mp3"
    if not await tts(kata, suara, rate, fk, sem):
        return (bahasa, kunci, "GAGAL kata")
    # klip arti (bahasa Indonesia) dibuat sekali per kata, bukan per bahasa
    tujuan = os.path.join(KELUAR, bahasa)
    os.makedirs(tujuan, exist_ok=True)
    y_kata = potong(ke_array(fk))
    fa_arti = os.path.join(tujuan, f"arti-{aman(kunci)}.mp3")
    if not os.path.exists(fa_arti):
        if await tts(arti, ARTI, "-8%", fa, sem):
            simpan(rapikan(potong(ke_array(fa))), fa_arti)
    if os.path.exists(fa_arti):
        y = rapikan(sambung(y_kata, potong(ke_array(fa_arti))))
    else:
        y = rapikan(y_kata)
    simpan(y, os.path.join(tujuan, f"{aman(kunci)}.mp3"))
    for f in (fk, fa):
        if os.path.exists(f):
            os.remove(f)
    return (bahasa, kunci, "ok")


async def main():
    mod = muat()
    kunci = list(mod.SEMUA.keys())
    bahasa = list(SUARA.keys())
    if "--bahasa" in sys.argv:
        k = sys.argv.index("--bahasa")
        pilih = []
        for x in sys.argv[k + 1:]:
            if x.startswith("--"):
                break
            pilih.append(x)
        bahasa = [b for b in bahasa if b in pilih]
    if "--kata" in sys.argv:
        k = sys.argv.index("--kata")
        idx = [int(x) for x in sys.argv[k + 1:] if x.isdigit()]
        kunci = [kunci[i] for i in idx if i < len(kunci)]
    sem = asyncio.Semaphore(PARALEL)
    tugas = [satu(mod, b, kk, sem) for b in bahasa for kk in kunci]
    print(f"{len(tugas)} klip akan dibuat ({len(bahasa)} bahasa x {len(kunci)} kata)")
    hasil = []
    for i in range(0, len(tugas), 40):
        hasil += await asyncio.gather(*tugas[i:i + 40])
        print(f"  {len(hasil)}/{len(tugas)}", flush=True)
    gagal = [h for h in hasil if h[2] != "ok"]
    print("gagal:", len(gagal))
    for g in gagal[:10]:
        print("  ", g)


if __name__ == "__main__":
    asyncio.run(main())
