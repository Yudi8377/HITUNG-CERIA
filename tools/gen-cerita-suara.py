#!/usr/bin/env python3
"""
gen-cerita-suara.py — narator cerita rakyat Hitung Ceria (gaya pendongeng manusia)

Resep:
  1. Setiap halaman dipecah menjadi frasa pendek (mengikuti tanda baca).
  2. Tiap frasa disuarakan terpisah dengan tempo/nada berbeda sesuai jenis kalimat:
       - narasi biasa   : -16% , -12 Hz
       - kalimat aksi   : -13% , -9 Hz   (terasa lebih hidup)
       - dialog         : -20% , -10 Hz  (lebih pelan, seperti menirukan tokoh)
       - kalimat moral  : -23% , -16 Hz  (paling pelan, menghanyut)
  3. Jeda antar frasa tidak seragam (0,28 - 0,80 detik) dan makin panjang
     menjelang kalimat penutup — meniru kebiasaan pendongeng.
  4. Hening di ujung tiap potongan dipotong, sambungan diberi crossfade 15 ms,
     gemuruh < 90 Hz dibuang, puncak dinormalkan -3 dBFS, ada jeda 0,15 s di
     awal dan 0,30 s di akhir.

Hasil: app/audio/cerita/<id>-NN.mp3 (NN = 00 untuk pembuka judul)
Pakai: python3 tools/gen-cerita-suara.py [--uji toba] [--paksa]
"""
import asyncio, json, os, re, subprocess, sys, wave
import numpy as np
import imageio_ffmpeg
import edge_tts

FF = imageio_ffmpeg.get_ffmpeg_exe()
AKAR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.path.join(AKAR, "app")
KELUAR = os.path.join(APP, "audio", "cerita")
SUARA = "id-ID-GadisNeural"
SR = 24000
NOMOR_PARALEL = 6          # permintaan TTS bersamaan
KERAS_MAKS = 5             # percobaan ulang per frasa

# ---------- gaya per jenis kalimat: (rate, pitch) ----------
def gaya(teks, akhir_halaman, i, n):
    t = teks.strip()
    dialog = bool(re.match(r'^[“"\'—-]', t)) or bool(re.search(r'[“"]', t))
    if akhir_halaman and i == n - 1:
        return "-23%", "-16Hz"          # kalimat penutup halaman
    if dialog:
        return "-20%", "-10Hz"
    if t.endswith("!"):
        return "-11%", "-7Hz"
    if i == 0:
        return "-15%", "-10Hz"          # pembuka: sedikit lebih tinggi
    if len(t) > 150:
        return "-19%", "-14Hz"
    return "-16%", "-12Hz"

JEDA = {"," : 0.30, ";" : 0.34, ":" : 0.34, "." : 0.55, "!" : 0.60, "?" : 0.58}

def pecah(teks):
    """Pecah kalimat panjang menjadi frasa yang enak didengar."""
    teks = teks.replace("  ", " ").strip()
    kasar = re.split(r'(?<=[.!?…])\s+', teks)
    hasil = []
    for k in kasar:
        k = k.strip()
        if not k:
            continue
        if len(k) <= 140:
            hasil.append(k); continue
        # pecah lagi pada koma / kata sambung
        # pecah pada koma/titik dua, atau tepat SEBELUM kata sambung
        bagian = [b for b in re.split(r'(?<=[,;:])\s+', k) if b.strip()]
        rinci = []
        for b in bagian:
            potong = re.split(r'\s+(?=(?:dan|tetapi|namun|lalu|kemudian|karena|sambil|ketika|sehingga|tetapi|meski)\s)', b)
            rinci.extend(x for x in potong if x.strip())
        gab = ""
        for b in rinci:
            b = b.strip()
            # gabungkan bila masih pendek, pecah bila terlalu panjang
            if gab and len(gab) + len(b) <= 110:
                gab = gab + " " + b
                continue
            if gab:
                hasil.append(gab)
            gab = b
        if gab:
            hasil.append(gab)
    # gabungkan sisa frasa yang terlalu pendek ke frasa sebelumnya
    rapi = []
    for h in hasil:
        if rapi and len(h) < 45:
            rapi[-1] = rapi[-1] + " " + h
        else:
            rapi.append(h)
    return [x.strip() for x in rapi if x.strip()]

def jeda_setelah(frasa):
    akhir = frasa.rstrip()[-1:] if frasa.strip() else ""
    return JEDA.get(akhir, 0.42)

# ---------- TTS ----------
async def frasa_ke_mp3(teks, rate, pitch, keluar, sem):
    async with sem:
        for coba in range(1, KERAS_MAKS + 1):
            try:
                c = edge_tts.Communicate(teks, SUARA, rate=rate, pitch=pitch)
                await c.save(keluar)
                if os.path.getsize(keluar) > 600:
                    return True
            except Exception:
                pass
            await asyncio.sleep(0.7 * coba)
        return False

def mp3_ke_array(path):
    tmp = path + ".wav"
    subprocess.run([FF, "-v", "quiet", "-y", "-i", path, "-ac", "1", "-ar", str(SR),
                    "-acodec", "pcm_s16le", tmp], check=True)
    with wave.open(tmp, "rb") as w:
        d = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768.0
    os.remove(tmp)
    return d

def potong_hening(d, ambang=0.008):
    win = int(SR * 0.01)
    if len(d) < win * 3:
        return d
    e = np.array([np.sqrt(np.mean(d[i:i+win]**2)) for i in range(0, len(d)-win, win)])
    idx = np.where(e > ambang)[0]
    if not len(idx):
        return d
    return d[max(0, idx[0]*win - int(SR*0.03)): min(len(d), idx[-1]*win + int(SR*0.05))]

def sambung(potongan, jeda):
    """Gabung potongan dengan crossfade 15 ms dan jeda sesuai tanda baca."""
    xf = int(SR * 0.015)
    hasil = potongan[0]
    for i, d in enumerate(potongan[1:]):
        j = int(SR * jeda[i])
        if len(hasil) > xf and len(d) > xf:
            ekor = hasil[-xf:] * np.linspace(1, 0, xf, dtype=np.float32)
            kepala = d[:xf] * np.linspace(0, 1, xf, dtype=np.float32)
            hasil = np.concatenate([hasil[:-xf], ekor + kepala, d[xf:]])
        else:
            hasil = np.concatenate([hasil, d])
        hasil = np.concatenate([hasil, np.zeros(j, np.float32)])
    return hasil

def rapikan(d):
    # high-pass 90 Hz (buang gemuruh)
    a = float(np.exp(-2 * np.pi * 90 / SR))
    y = np.empty_like(d); acc = 0.0
    for i in range(len(d)):
        acc = a * (acc + d[i] - (d[i-1] if i else 0))
        y[i] = acc
    d = y
    pk = float(np.max(np.abs(d))) or 1.0
    d = d * (0.708 / pk)                          # -3 dBFS
    return np.concatenate([np.zeros(int(SR*0.15), np.float32), d, np.zeros(int(SR*0.30), np.float32)])

def simpan_mp3(d, keluar):
    wav = keluar + ".tmp.wav"
    with wave.open(wav, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(d, -1, 1) * 32767).astype(np.int16).tobytes())
    subprocess.run([FF, "-v", "quiet", "-y", "-i", wav, "-codec:a", "libmp3lame",
                    "-b:a", "72k", "-ac", "1", keluar], check=True)
    os.remove(wav)

# ---------- alur utama ----------
def ambil_cerita():
    js = os.path.join(APP, "js", "cerita.js")
    out = subprocess.run(["node", "-e",
        'const fs=require("fs");const s=fs.readFileSync(process.argv[1],"utf8");'
        'const g={};eval(s.replace("const HC_CERITA","globalThis.HC_CERITA"));'
        'fs.writeFileSync(process.argv[2], JSON.stringify(globalThis.HC_CERITA));',
        js, "/tmp/_cerita.json"], capture_output=True, text=True)
    if out.returncode:
        raise SystemExit("gagal baca cerita.js: " + out.stderr[:200])
    with open("/tmp/_cerita.json") as f:
        return json.load(f)

async def buat_satu(cerita, halaman_ke, teks, sem, paksa):
    nomor = f"{halaman_ke:02d}"
    keluar = os.path.join(KELUAR, f"{cerita['id']}-{nomor}.mp3")
    if not paksa and os.path.exists(keluar) and os.path.getsize(keluar) > 8000 and os.path.exists(keluar + ".baru"):
        return "lewati"
    frasa = pecah(teks)
    if not frasa:
        return "kosong"
    tugas = []
    for i, f in enumerate(frasa):
        rate, pitch = gaya(f, True, i, len(frasa))
        tmp = f"/tmp/frasa_{cerita['id']}_{nomor}_{i}.mp3"
        tugas.append((frasa_ke_mp3(f, rate, pitch, tmp, sem), tmp, i))
    hasil = await asyncio.gather(*[t[0] for t in tugas])
    ada = [t for t, ok in zip(tugas, hasil) if ok]
    if not ada:
        return "gagal"
    potongan, jeda = [], []
    for _, tmp, i in ada:
        potongan.append(potong_hening(mp3_ke_array(tmp)))
        jeda.append(jeda_setelah(frasa[i]))
        os.remove(tmp)
    if len(potongan) == 1:
        jeda = []
    d = rapikan(sambung(potongan, jeda[:-1] if jeda else []))
    simpan_mp3(d, keluar)
    open(keluar + ".baru", "w").write("v37")
    return f"{len(potongan)}f {len(d)/SR:.0f}s"

async def main():
    paksa = "--paksa" in sys.argv
    uji = None
    if "--uji" in sys.argv:
        uji = sys.argv[sys.argv.index("--uji") + 1]
    os.makedirs(KELUAR, exist_ok=True)
    cerita = ambil_cerita()
    sem = asyncio.Semaphore(NOMOR_PARALEL)
    daftar = []
    for c in cerita:
        if uji and c["id"] != uji:
            continue
        daftar.append((c, 0, f"{c['judul']}. Cerita rakyat dari {c['asal']}."))
        for i, h in enumerate(c["halaman"]):
            daftar.append((c, i + 1, h))
    print(f"{len(daftar)} berkas akan dibuat, {NOMOR_PARALEL} paralel", flush=True)
    selesai = 0
    for c, i, teks in daftar:
        hasil = await buat_satu(c, i, teks, sem, paksa)
        selesai += 1
        print(f"[{selesai}/{len(daftar)}] {c['id']}-{i:02d} -> {hasil}", flush=True)
    print("SELESAI", flush=True)

if __name__ == "__main__":
    asyncio.run(main())
