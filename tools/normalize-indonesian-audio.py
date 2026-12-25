#!/usr/bin/env python3
"""Level the additive Indonesian packs only; never rewrite Arabic/pinned corpus files.
Requires ffmpeg (or imageio-ffmpeg). --apply writes media/audit; --check only validates.
"""
import argparse, concurrent.futures, hashlib, json, math, os, shutil, subprocess, tempfile
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
TARGET = -16.0
TRUE_PEAK = -2.0
AUDIT = ROOT / 'app/audio/questions-id-v1/loudness-audit.json'

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--apply', action='store_true')
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--ffmpeg', default=os.environ.get('HC_FFMPEG') or shutil.which('ffmpeg'))
    args = parser.parse_args()
    if args.apply == args.check:
        parser.error('Choose exactly one of --apply or --check')
    ffmpeg = args.ffmpeg
    if not ffmpeg:
        import imageio_ffmpeg
        ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
    selected = json.loads((ROOT / 'app/audio/questions-id-v1/manifest.json').read_text())['files']
    guidance = json.loads((ROOT / 'app/audio/guidance-id-ar-v1/manifest.json').read_text())['files']
    files = sorted({r['file'] for r in selected + guidance if r['language'] == 'id'})
    previous = json.loads(AUDIT.read_text()) if AUDIT.exists() else {'files': []}
    old = {r['file']: r for r in previous['files']}
    def measure(path):
        result = subprocess.run([ffmpeg, '-hide_banner', '-nostdin', '-i', str(path), '-af', 'loudnorm=I=-16:TP=-2:LRA=7:print_format=json', '-f', 'null', '-'], capture_output=True, text=True, check=True)
        data = json.JSONDecoder().raw_decode(result.stderr[result.stderr.rfind('{'):])[0]
        if not all(math.isfinite(float(data[k])) for k in ['input_i', 'input_tp', 'input_lra', 'input_thresh', 'target_offset']):
            raise ValueError('Cannot measure finite loudness: ' + str(path))
        return data
    def stats(data):
        return {'integratedLUFS': float(data['input_i']), 'truePeakDBTP': float(data['input_tp']), 'rangeLU': float(data['input_lra'])}
    def validate(data, file):
        if abs(float(data['input_i']) - TARGET) > 1.5 or float(data['input_tp']) > -1.0:
            raise ValueError('Outside speech loudness/headroom bounds: ' + file + ' ' + str(stats(data)))
    def process(file):
        if not file.startswith(('audio/questions-id-v1/', 'audio/questions-id-v2/', 'audio/guidance-id-ar-v1/id-')):
            raise ValueError('Refusing unrelated asset: ' + file)
        path = ROOT / 'app' / file
        digest = sha(path)
        before = measure(path)
        if file in old and old[file]['sha256'] == digest:
            validate(before, file)
            return old[file]
        if not args.apply:
            raise ValueError('New/modified media not in loudness audit: ' + file)
        backup = ROOT / '.cache/indonesian-audio-originals' / (digest + '.mp3')
        backup.parent.mkdir(parents=True, exist_ok=True)
        if not backup.exists():
            shutil.copyfile(path, backup)
        compressed = backup.parent / (digest + '-compressed.wav')
        subprocess.run([ffmpeg, '-v', 'error', '-nostdin', '-i', str(path), '-af', 'acompressor=threshold=0.025:ratio=6:attack=3:release=100:makeup=1', '-y', str(compressed)], check=True)
        measured = measure(compressed)
        filt = ('loudnorm=I=-16:TP=-2:LRA=7:measured_I={input_i}:measured_TP={input_tp}:'
                'measured_LRA={input_lra}:measured_thresh={input_thresh}:offset={target_offset}:linear=false').format(**measured)
        with tempfile.TemporaryDirectory(dir=backup.parent) as directory:
            output = Path(directory) / 'levelled.mp3'
            subprocess.run([ffmpeg, '-v', 'error', '-nostdin', '-i', str(compressed), '-af', filt, '-ar', '44100', '-ac', '1', '-codec:a', 'libmp3lame', '-b:a', '96k', '-y', str(output)], check=True)
            after = measure(output)
            for attempt in range(5):
                if abs(float(after['input_i']) - TARGET) <= 0.7 and float(after['input_tp']) <= -1:
                    break
                revised = Path(directory) / ('adjusted-' + str(attempt) + '.mp3')
                gain = TARGET - float(after['input_i'])
                subprocess.run([ffmpeg, '-v', 'error', '-nostdin', '-i', str(output), '-af', 'volume=' + str(gain) + 'dB,alimiter=limit=0.794:level=false:attack=5:release=50', '-ar', '44100', '-ac', '1', '-codec:a', 'libmp3lame', '-b:a', '96k', '-y', str(revised)], check=True)
                output = revised
                after = measure(output)
            validate(after, file)
            shutil.copyfile(output, path)
        return {'file': file, 'originalSHA256': digest, 'before': stats(before), 'sha256': sha(path), 'after': stats(after)}
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        rows = list(pool.map(process, files))
    if args.check:
        if set(old) != set(files):
            raise ValueError('Audit media set does not match current Indonesian packs')
    else:
        AUDIT.write_text(json.dumps({'schemaVersion': 1, 'scope': 'Additive selected Indonesian recordings and three Indonesian guidance clips only; Arabic and immutable original corpus untouched.', 'targetLUFS': TARGET, 'encodingTruePeakTargetDBTP': TRUE_PEAK, 'acceptedLoudnessToleranceLU': 1.5, 'maximumDecodedTruePeakDBTP': -1, 'method': 'ffmpeg compression and two-pass EBU R128 loudnorm, with measured post-encoding gain/peak-limiter correction as needed; mono 44.1kHz 96kbps MP3. Measurements taken again after encoding.', 'files': rows}, indent=2) + '\n')
    print(('Checked' if args.check else 'Levelled') + ' ' + str(len(rows)) + ' Indonesian files at -16 LUFS +/-1.5; decoded true peak <= -1 dBTP. Not a pronunciation certification.')
if __name__ == '__main__':
    main()
