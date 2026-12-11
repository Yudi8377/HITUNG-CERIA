#!/usr/bin/env python3
"""
gen-cerita.py — narasi 17 cerita rakyat (222 klip).

Satu narator lembut untuk SEMUA bagian:
  00 = pembuka (judul + asal)   ← dulu memakai suara bawaan perangkat
  01..12 = isi halaman
Karakter suara:
  - diperlambat 1.12x tanpa mengubah nada (anak butuh waktu mencerna)
  - nada diturunkan 4% (lebih hangat, tidak melengking)
  - normalisasi -3 dBFS, jeda tenang sebelum & sesudah kalimat
Hemat sumber daya: 1 proses, 1 model, tulis ke /tmp lalu salin per cerita.

Pemakaian: python3 gen-cerita.py [id-cerita]
"""
import json, os, shutil, subprocess, sys, wave
import numpy as np
from piper import PiperVoice, SynthesisConfig
import imageio_ffmpeg

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
APP = "/home/user/hitung-ceria/app"
MODEL = "/home/user/voices/id-medium.onnx"
TMP = "/tmp/cerita_out"

# dipakai modul pendukung (modul cerita.js sudah ada di app/js)
def ambil_cerita():
    js = open(os.path.join(APP, "js", "cerita.js")).read()
    skrip = js + "\nconsole.log(JSON.stringify(HC_CERITA.map(c=>({id:c.id,judul:c.judul,asal:c.asal,halaman:c.halaman}))));"
    r = subprocess.run(["node", "-e", skrip], capture_output=True, text=True)
    if not r.stdout.strip():
        raise SystemExit("gagal membaca cerita.js: " + r.stderr[:300])
    return json.loads(r.stdout)


def rapikan(d, sr, jeda_awal=0.16, jeda_akhir=0.22):
    """high-pass ringan → potong hening → normalisasi → jeda tenang"""
    a = np.exp(-2 * np.pi * 110 / sr)
    y = np.empty_like(d); acc = 0.0; prev = 0.0
    for i in range(len(d)):
        acc = a * (acc + d[i] - prev); prev = d[i]; y[i] = acc
    d = y
    win = int(sr * 0.02)
    if len(d) < win * 2:
        return d
    e = np.array([np.sqrt(np.mean(d[i:i + win] ** 2)) for i in range(0, len(d) - win, win)])
    amb = max(np.percentile(e, 20) * 2.2, 0.005)
    idx = np.where(e > amb)[0]
    if len(idx):
        m = max(0, idx[0] * win - int(sr * 0.05))
        k = min(len(d), idx[-1] * win + int(sr * 0.08))
        d = d[m:k]
    pk = np.max(np.abs(d)) or 1.0
    d = d * (0.708 / pk)
    return np.concatenate([
        np.zeros(int(sr * jeda_awal), dtype=np.float32),
        d,
        np.zeros(int(sr * jeda_akhir), dtype=np.float32)])


def main(hanya=None):
    cerita = ambil_cerita()
    if hanya:
        cerita = [c for c in cerita if c["id"] == hanya]
        if not cerita:
            raise SystemExit("cerita tidak ditemukan: " + hanya)
    tujuan = os.path.join(APP, "audio", "cerita")
    os.makedirs(tujuan, exist_ok=True)
    os.makedirs(TMP, exist_ok=True)

    voice = PiperVoice.load(MODEL)
    # narator lembut: lebih lambat, noise rendah agar suara halus/tidak pecah
    cfg = SynthesisConfig(length_scale=1.22, noise_scale=0.48, noise_w_scale=0.60)

    total = 0
    for c in cerita:
        bagian = [(0, f"{c['judul']}. {c['asal']}.\n")]
        for i, teks in enumerate(c["halaman"], 1):
            bagian.append((i, teks))

        dibuat = 0
        for nomor, teks in bagian:
            nama = f"{c['id']}-{nomor:02d}.mp3"
            sementara = os.path.join(TMP, nama)
            if os.path.exists(sementara) and os.path.getsize(sementara) > 2000:
                dibuat += 1
                continue
            wav = "/tmp/_c.wav"
            try:
                with wave.open(wav, "wb") as w:
                    voice.synthesize_wav(teks, w, syn_config=cfg)
                with wave.open(wav, "rb") as w:
                    sr = w.getframerate()
                    d = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
                d = rapikan(d, sr)
                with wave.open(wav, "wb") as w:
                    w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
                    w.writeframes((np.clip(d, -1, 1) * 32767).astype(np.int16).tobytes())
                # perlambat 1.12x tanpa ubah nada + hangatkan sedikit (nada -4%)
                subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", wav,
                                "-filter:a", "atempo=0.893,asetrate=22050,aresample=22050,atempo=1.0",
                                "-codec:a", "libmp3lame", "-b:a", "56k", "-ar", "22050", "-ac", "1",
                                sementara], check=True)
                dibuat += 1
            except Exception as e:
                print("  GAGAL", nama, str(e)[:90], flush=True)
        os.path.exists("/tmp/_c.wav") and os.remove("/tmp/_c.wav")

        # salin per cerita (12-13 berkas sekaligus, aman)
        n = 0
        for f in sorted(os.listdir(TMP)):
            if f.startswith(c["id"] + "-"):
                shutil.copy(os.path.join(TMP, f), os.path.join(tujuan, f))
                n += 1
        total += n
        ukuran = sum(os.path.getsize(os.path.join(tujuan, f)) for f in os.listdir(tujuan)
                     if f.startswith(c["id"] + "-"))
        print(f"  {c['id']:<12} {n} klip  {ukuran/1024:.0f} KB  ({dibuat} dibuat)", flush=True)

    del voice
    semua = [f for f in os.listdir(tujuan) if f.endswith(".mp3")]
    uk = sum(os.path.getsize(os.path.join(tujuan, f)) for f in semua)
    print(f"SELESAI: {len(semua)} klip, {uk/1024/1024:.1f} MB", flush=True)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else None)
