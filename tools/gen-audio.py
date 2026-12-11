#!/usr/bin/env python3
"""
gen-audio.py — pembuat audio Hitung Ceria (Piper TTS, offline)
Menghasilkan:
  app/audio/hijaiyah/huruf-NN.mp3   (nama huruf, Arab, suara kualitas medium)
  app/audio/hijaiyah/kata-NN.mp3    (kata contoh + arti Indonesia)
  app/audio/kamus/<bahasa>/<kunci>.mp3  (flashcard 11 bahasa, penutur asli per bahasa)
Aturan audio anak:
  - lafal lambat (length_scale 1.18–1.30)
  - ada jeda pendek sebelum & sesudah (tidak menabrak suara lain)
  - dinormalkan -3 dBFS, high-pass ringan untuk menghilangkan gemuruh
"""
import json, os, re, subprocess, sys, wave
import numpy as np
from piper import PiperVoice, SynthesisConfig
import imageio_ffmpeg

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
APP = "/home/user/hitung-ceria/app"
VOICES = "/home/user/voices"

# ---------- util audio ----------
def baca_wav(path):
    with wave.open(path, "rb") as w:
        return w.getframerate(), np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0

def tulis_wav(path, sr, d):
    d = np.clip(d, -1, 1)
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes((d * 32767).astype(np.int16).tobytes())

def rapikan(d, sr):
    """potong hening di ujung, beri jeda, normalisasi, high-pass sederhana"""
    # high-pass 1 kutub (buang gemuruh < ~120 Hz)
    a = np.exp(-2 * np.pi * 120 / sr)
    y = np.empty_like(d); acc = 0.0
    for i in range(len(d)):
        acc = a * (acc + d[i] - (d[i-1] if i else 0))
        y[i] = acc
    d = y
    # deteksi batas suara
    win = int(sr * 0.02)
    e = np.array([np.sqrt(np.mean(d[i:i+win]**2)) for i in range(0, max(1, len(d)-win), win)])
    if len(e) == 0: return d
    ambang = max(np.percentile(e, 20) * 2.2, 0.006)
    idx = np.where(e > ambang)[0]
    if len(idx):
        mulai = max(0, idx[0]*win - int(sr*0.06))
        akhir = min(len(d), idx[-1]*win + int(sr*0.10))
        d = d[mulai:akhir]
    # normalisasi ke -3 dBFS
    pk = np.max(np.abs(d)) or 1.0
    d = d * (0.708 / pk)
    jeda = np.zeros(int(sr*0.12), dtype=np.float32)
    return np.concatenate([jeda, d, jeda])

_cache = {}
def keras(teks):  # tambah jeda & penekanan pada teks yang dibaca
    return teks

def suara(nama, model, length=1.18, noise=0.60, noisew=0.72):
    if model not in _cache:
        _cache[model] = PiperVoice.load(os.path.join(VOICES, model))
    v = _cache[model]
    if nama not in _cache:
        cfg = SynthesisConfig(length_scale=length, noise_scale=noise, noise_w_scale=noisew)
        out = f"/tmp/_tts_{abs(hash((model,nama,length)))}.wav"
        with wave.open(out, "wb") as w:
            v.synthesize_wav(nama, w, syn_config=cfg)
        sr, d = baca_wav(out)
        _cache[nama] = (sr, d)
        os.remove(out)
    return _cache[nama]

def simpan(sr, d, keluar, lambat=1.0):
    """lambat>1 → audio diperlambat TANPA mengubah nada (atempo).
    Model suara perempuan Arab bicara sangat cepat dan mengabaikan length_scale,
    sehingga artikulasi perlu diperlambat agar jelas untuk anak."""
    d = rapikan(d, sr)
    wav = keluar.replace(".mp3", ".wav")
    tulis_wav(wav, sr, d)
    filt = ["-filter:a", f"atempo={1.0/lambat:.3f}"] if lambat and lambat != 1.0 else []
    subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", wav] + filt +
                   ["-codec:a", "libmp3lame", "-b:a", "64k", "-ar", "22050", "-ac", "1", keluar], check=True)
    os.remove(wav)
    return os.path.getsize(keluar), (len(d) / sr) * (lambat or 1.0)

# ---------- 1. hijaiyah ----------
HURUF = [
    ("Alif",  "أَلِف",      "أَسَد",      "asad",      "singa"),
    ("Ba",    "بَاء",       "بَطَّة",     "batthah",   "bebek"),
    ("Ta",    "تَاء",       "تُفَّاحَة",  "tuffahah",  "apel"),
    ("Tsa",   "ثَاء",       "ثَوْر",      "tsaur",     "sapi"),
    ("Jim",   "جِيم",       "جَزَر",      "jazar",     "wortel"),
    ("Ha",    "حَاء",       "حُوت",       "hut",       "ikan besar"),
    ("Kho",   "خَاء",       "خُبْز",      "khubz",     "roti"),
    ("Dal",   "دَال",       "دُبّ",       "dubb",      "beruang"),
    ("Dzal",  "ذَال",       "ذُرَة",      "dzurah",    "jagung"),
    ("Ra",    "رَاء",       "رُمَّان",    "rumman",    "delima"),
    ("Zai",   "زَاي",       "زَهْرَة",    "zahrah",    "bunga"),
    ("Sin",   "سِين",       "سَمَكَة",    "samakah",   "ikan"),
    ("Syin",  "شِين",       "شَمْس",      "syams",     "matahari"),
    ("Shad",  "صَاد",       "صَقْر",      "shaqr",     "burung elang"),
    ("Dhad",  "ضَاد",       "ضِفْدَع",    "dhifda",    "katak"),
    ("Tha",   "طَاء",       "طَائِر",     "tha-ir",    "burung"),
    ("Zha",   "ظَاء",       "ظَرْف",      "zharf",     "amplop"),
    ("'Ain",  "عَيْن",      "عِنَب",      "inab",      "anggur"),
    ("Ghain", "غَيْن",      "غَيْم",      "ghaim",     "awan"),
    ("Fa",    "فَاء",       "فِيل",       "fil",       "gajah"),
    ("Qaf",   "قَاف",       "قَمَر",      "qamar",     "bulan"),
    ("Kaf",   "كَاف",       "كِتَاب",     "kitab",     "buku"),
    ("Lam",   "لَام",       "لَيْمُون",   "laimun",    "jeruk"),
    ("Mim",   "مِيم",       "مَوْز",      "mauz",      "pisang"),
    ("Nun",   "نُون",       "نَمِر",      "namir",     "harimau"),
    ("Wau",   "وَاو",       "وَرْدَة",    "wardah",    "bunga mawar"),
    ("Ha2",   "هَاء",       "هِلَال",     "hilal",     "bulan sabit"),
    ("Ya",    "يَاء",       "يَد",        "yad",       "tangan"),
]

def gen_hijaiyah():
    outdir = os.path.join(APP, "audio", "hijaiyah")
    os.makedirs(outdir, exist_ok=True)
    total = []
    for i, (latin, nama_ar, kata_ar, trans, arti) in enumerate(HURUF):
        n = f"{i:02d}"
        # nama huruf: sebut huruf Arab, lalu namanya (lebih pelan)
        sr, d1 = suara(nama_ar, "ar-female.onnx", length=1.10)
        ukuran, dur = simpan(sr, d1, f"{outdir}/huruf-{n}.mp3", lambat=1.55)
        total.append((f"huruf-{n}.mp3", ukuran, dur, f"{nama_ar} / {latin}"))
        # kata contoh saja
        sr3, d3 = suara(kata_ar, "ar-female.onnx", length=1.10)
        ukuran, dur = simpan(sr3, d3, f"{outdir}/kata-{n}.mp3", lambat=1.45)
        total.append((f"kata-{n}.mp3", ukuran, dur, f"{kata_ar} = {arti}"))
        print(f"  {i+1:2d}/28 {latin:6s} {nama_ar:10s} {ukuran/1024:5.1f} KB {dur:.2f}s")
    return total

# ---------- 2. flashcard 11 bahasa ----------
LANG_FILE = {"id":"id-medium.onnx", "en":"en.onnx", "ar":"ar-female.onnx", "zh":"zh.onnx",
             "hi":"hi.onnx", "es":"es.onnx", "fr":"fr.onnx", "ja":"ja.onnx",
             "ko":"ko.onnx", "pt":"pt.onnx", "ru":"ru.onnx"}
LANG_RATE = {"id":1.10, "en":1.10, "ar":1.22, "zh":1.28, "hi":1.22, "es":1.10,
             "fr":1.10, "ja":1.30, "ko":1.26, "pt":1.10, "ru":1.14}

def ambil_kamus():
    """baca HC_BENDA / HC_WARNA / HC_ANGKA dari kamus11.js lewat node"""
    js = open(os.path.join(APP, "js", "kamus11.js")).read()
    skrip = js + """
    const out = { benda:{}, warna:{}, angka:{} };
    for (const k in HC_BENDA) out.benda[k] = HC_BENDA[k].v;
    for (const k in HC_WARNA) out.warna[k] = HC_WARNA[k].v;
    HC_ANGKA.forEach(a => out.angka["n"+a.n] = a.v);
    console.log(JSON.stringify(out));
    """
    r = subprocess.run(["node", "-e", skrip], capture_output=True, text=True)
    return json.loads(r.stdout)

def gen_flashcard():
    data = ambil_kamus()
    dasar = os.path.join(APP, "audio", "kamus")
    laporan = {}
    for grup, isi in data.items():
        for kunci, per_bahasa in isi.items():
            for lang, nilai in per_bahasa.items():
                if lang not in LANG_FILE: continue
                teks = nilai[0]
                if not teks: continue
                d = os.path.join(dasar, lang)
                os.makedirs(d, exist_ok=True)
                keluar = os.path.join(d, f"{grup}-{kunci}.mp3")
                if os.path.exists(keluar) and os.path.getsize(keluar) > 800: continue
                try:
                    sr, dd = suara(teks, LANG_FILE[lang], length=LANG_RATE[lang], noise=0.58, noisew=0.70)
                    ukuran, dur = simpan(sr, dd, keluar)
                    laporan.setdefault(lang, []).append(ukuran)
                except Exception as e:
                    print("  GAGAL", lang, kunci, e)
    for lang, uk in sorted(laporan.items()):
        print(f"  {lang}: {len(uk)} berkas, rata-rata {sum(uk)/len(uk)/1024:.1f} KB")
    return laporan


def _kerja(args):
    lang, model, teks, keluar, length = args
    try:
        sr, d = suara(teks, model, length=length, noise=0.58, noisew=0.70)
        ukuran, dur = simpan(sr, d, keluar)
        return (lang, keluar, ukuran, dur, None)
    except Exception as e:
        return (lang, keluar, 0, 0, str(e))

def gen_flashcard_paralel():
    from multiprocessing import Pool
    data = ambil_kamus()
    dasar = os.path.join(APP, "audio", "kamus")
    tugas = []
    for grup, isi in data.items():
        for kunci, per_bahasa in isi.items():
            for lang, nilai in per_bahasa.items():
                if lang not in LANG_FILE: continue
                teks = nilai[0]
                if not teks: continue
                d = os.path.join(dasar, lang)
                os.makedirs(d, exist_ok=True)
                keluar = os.path.join(d, f"{grup}-{kunci}.mp3")
                if os.path.exists(keluar) and os.path.getsize(keluar) > 800: continue
                tugas.append((lang, LANG_FILE[lang], teks, keluar, LANG_RATE[lang]))
    print("  tugas:", len(tugas), "klip, 6 proses")
    ringkas = {}
    with Pool(processes=6) as pool:
        for i, (lang, keluar, ukuran, dur, err) in enumerate(pool.imap_unordered(_kerja, tugas, chunksize=4)):
            if err: print("   GAGAL", lang, os.path.basename(keluar), err)
            else: ringkas.setdefault(lang, []).append(ukuran)
            if (i+1) % 100 == 0: print("   ", i+1, "/", len(tugas))
    for lang, uk in sorted(ringkas.items()):
        print("  ", lang, len(uk), "klip, rata-rata", round(sum(uk)/len(uk)/1024,1), "KB")
    return ringkas

if __name__ == "__main__":
    apa = sys.argv[1] if len(sys.argv) > 1 else "semua"
    if apa in ("semua", "hijaiyah"):
        print("== hijaiyah ==")
        tot = gen_hijaiyah()
        print(f"   {len(tot)} berkas, total {sum(t[1] for t in tot)/1024:.0f} KB")
    if apa in ("semua", "flashcard"):
        print("== flashcard 11 bahasa ==")
        gen_flashcard_paralel()
