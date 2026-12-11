#!/usr/bin/env python3
"""
gen-kamus.py — pembuat audio flashcard per bahasa (hemat CPU/RAM).

Kenapa terpisah dari gen-audio.py:
  Sandbox hanya 2 CPU / 2 GB RAM. Menjalankan banyak proses sekaligus membuat
  OOM dan FUSE macet. Skrip ini:
    - SATU proses, tanpa multiprocessing
    - memuat SATU model suara per putaran, lalu melepasnya
    - menulis ke /tmp dulu, menyalin ke workspace sekali per bahasa
Pemakaian:  python3 gen-kamus.py id      (atau: en, ar, zh, hi, es, fr, ja, ko, pt, ru)
"""
import json, os, shutil, subprocess, sys, wave
import numpy as np
from piper import PiperVoice, SynthesisConfig
import imageio_ffmpeg

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
APP = "/home/user/hitung-ceria/app"
VOICES = "/home/user/voices"
TMP = "/tmp/kamus_out"

MODEL = {"id": "id-medium.onnx", "en": "en.onnx", "ar": "ar-female.onnx", "zh": "zh.onnx",
         "hi": "hi.onnx", "es": "es.onnx", "fr": "fr.onnx", "ja": "ja.onnx",
         "ko": "ko.onnx", "pt": "pt.onnx", "ru": "ru.onnx"}
# bahasa yang modelnya berbicara cepat → diperlambat tanpa mengubah nada
LAMBAT = {"ar": 1.45, "ja": 1.12, "ko": 1.10, "zh": 1.14, "hi": 1.10}
# panjang ucapan (length_scale) — lebih besar = lebih lambat
SKALA = {"id": 1.10, "en": 1.08, "ar": 1.10, "zh": 1.22, "hi": 1.18, "es": 1.08,
         "fr": 1.08, "ja": 1.22, "ko": 1.18, "pt": 1.08, "ru": 1.12}


def kamus():
    js = open(os.path.join(APP, "js", "kamus11.js")).read()
    skrip = js + """
    const out = { benda:{}, warna:{}, angka:{} };
    for (const k in HC_BENDA) out.benda[k] = HC_BENDA[k].v;
    for (const k in HC_WARNA) out.warna[k] = HC_WARNA[k].v;
    HC_ANGKA.forEach(a => out.angka["n"+a.n] = a.v);
    console.log(JSON.stringify(out));
    """
    r = subprocess.run(["node", "-e", skrip], capture_output=True, text=True)
    if not r.stdout.strip():
        raise SystemExit("gagal membaca kamus: " + r.stderr[:200])
    return json.loads(r.stdout)


def rapikan(d, sr):
    """high-pass ringan, potong hening, normalisasi -3 dBFS, beri jeda"""
    a = np.exp(-2 * np.pi * 120 / sr)
    y = np.empty_like(d); acc = 0.0
    prev = 0.0
    for i in range(len(d)):
        acc = a * (acc + d[i] - prev); prev = d[i]; y[i] = acc
    d = y
    win = int(sr * 0.02)
    if len(d) < win * 2:
        return d
    e = np.array([np.sqrt(np.mean(d[i:i + win] ** 2)) for i in range(0, len(d) - win, win)])
    amb = max(np.percentile(e, 20) * 2.2, 0.006)
    idx = np.where(e > amb)[0]
    if len(idx):
        m = max(0, idx[0] * win - int(sr * 0.05))
        k = min(len(d), idx[-1] * win + int(sr * 0.09))
        d = d[m:k]
    pk = np.max(np.abs(d)) or 1.0
    d = d * (0.708 / pk)
    jeda = np.zeros(int(sr * 0.10), dtype=np.float32)
    return np.concatenate([jeda, d, jeda])


def main(lang):
    if lang not in MODEL:
        raise SystemExit("bahasa tidak dikenal: " + lang)
    data = kamus()
    keluar_dir = os.path.join(TMP, lang)
    os.makedirs(keluar_dir, exist_ok=True)
    tujuan = os.path.join(APP, "audio", "kamus", lang)

    tugas = []
    for grup, isi in data.items():
        for kunci, per_bahasa in isi.items():
            nilai = per_bahasa.get(lang)
            if not nilai or not nilai[0]:
                continue
            tugas.append((grup, kunci, nilai[0]))
    print(f"[{lang}] {len(tugas)} klip, model {MODEL[lang]}", flush=True)

    voice = PiperVoice.load(os.path.join(VOICES, MODEL[lang]))
    cfg = SynthesisConfig(length_scale=SKALA.get(lang, 1.10), noise_scale=0.58, noise_w_scale=0.70)
    lambat = LAMBAT.get(lang, 1.0)
    ok = 0
    for i, (grup, kunci, teks) in enumerate(tugas, 1):
        nama = f"{grup}-{kunci}.mp3"
        out_mp3 = os.path.join(keluar_dir, nama)
        if os.path.exists(out_mp3) and os.path.getsize(out_mp3) > 800:
            ok += 1
            continue
        wav = "/tmp/_k.wav"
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
            filt = ["-filter:a", f"atempo={1.0/lambat:.3f}"] if lambat != 1.0 else []
            subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", wav] + filt +
                           ["-codec:a", "libmp3lame", "-b:a", "64k", "-ar", "22050", "-ac", "1", out_mp3],
                           check=True)
            ok += 1
        except Exception as e:
            print("  GAGAL", nama, str(e)[:80], flush=True)
        if i % 15 == 0:
            print(f"  {i}/{len(tugas)}", flush=True)
    os.path.exists("/tmp/_k.wav") and os.remove("/tmp/_k.wav")
    del voice

    # salin ke workspace sekaligus untuk bahasa ini (jangan per berkas)
    os.makedirs(tujuan, exist_ok=True)
    n = 0
    for nama in os.listdir(keluar_dir):
        if nama.endswith(".mp3"):
            shutil.copy(os.path.join(keluar_dir, nama), os.path.join(tujuan, nama))
            n += 1
    ukuran = sum(os.path.getsize(os.path.join(keluar_dir, f)) for f in os.listdir(keluar_dir) if f.endswith(".mp3"))
    print(f"[{lang}] SELESAI {ok}/{len(tugas)} klip, {ukuran/1024:.0f} KB, {n} disalin", flush=True)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "id")
