# -*- coding: utf-8 -*-
"""gen_kosakata_inti.py — bagian pembersihan audio bersama (dipakai beberapa generator)."""
import os
import subprocess
import wave

import numpy as np
import imageio_ffmpeg

FF = imageio_ffmpeg.get_ffmpeg_exe()
SR = 24000


def ke_array(path):
    tmp = path + ".wav"
    subprocess.run([FF, "-v", "quiet", "-y", "-i", path, "-ac", "1", "-ar", str(SR),
                    "-acodec", "pcm_s16le", tmp], check=True)
    with wave.open(tmp, "rb") as w:
        d = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768.0
    os.remove(tmp)
    return d


def potong(d, ambang=0.008):
    win = int(SR * 0.01)
    if len(d) < win * 3:
        return d
    e = np.array([np.sqrt(np.mean(d[i:i + win] ** 2)) for i in range(0, len(d) - win, win)])
    if not len(e):
        return d
    puncak = float(e.max()) or 1.0
    awal = np.where(e > ambang)[0]
    akhir = np.where(e > max(ambang, puncak * 0.12))[0]
    if not len(awal) or not len(akhir):
        return d
    return d[max(0, awal[0] * win - int(SR * 0.03)): min(len(d), akhir[-1] * win + int(SR * 0.06))]


def rapikan(d):
    a = float(np.exp(-2 * np.pi * 90 / SR))
    y = np.empty_like(d)
    acc = 0.0
    for i in range(len(d)):
        acc = a * (acc + d[i] - (d[i - 1] if i else 0))
        y[i] = acc
    pk = float(np.max(np.abs(y))) or 1.0
    y = y * (0.708 / pk)
    return np.concatenate([np.zeros(int(SR * 0.15), np.float32), y,
                           np.zeros(int(SR * 0.30), np.float32)])


def simpan(d, keluar):
    wav = keluar + ".tmp.wav"
    with wave.open(wav, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(d, -1, 1) * 32767).astype(np.int16).tobytes())
    subprocess.run([FF, "-v", "quiet", "-y", "-i", wav, "-codec:a", "libmp3lame",
                    "-b:a", "48k", "-ac", "1", keluar], check=True)
    os.remove(wav)


