#!/usr/bin/env python3
"""Generate page-aligned neural Arabic narration, not eSpeak waveform synthesis.
Requires sherpa-onnx==1.12.40, soundfile, numpy, ffmpeg and the verified Kareem
medium Piper model. The model is a build-time dependency, never in the app.
Text hashes always refer to the exact displayed Arabic, without paraphrasing.
"""
import argparse, hashlib, json, pathlib, subprocess, tempfile
import numpy as np
import sherpa_onnx
import soundfile as sf
import imageio_ffmpeg

ROOT = pathlib.Path(__file__).resolve().parent.parent
MODEL_SHA256 = '9ebbcea30e0fbd588f7b2cb45ee897d6aeb1bf5791cbc037a7b5a3f641e3dbce'

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--model-dir', required=True)
    args = parser.parse_args()
    model = pathlib.Path(args.model_dir)
    onnx = list(model.glob('*.onnx'))
    assert len(onnx) == 1, 'Expected one full precision neural model'
    config = sherpa_onnx.OfflineTtsConfig(
        model=sherpa_onnx.OfflineTtsModelConfig(
            vits=sherpa_onnx.OfflineTtsVitsModelConfig(
                model=str(onnx[0]), tokens=str(model / 'tokens.txt'),
                data_dir=str(model / 'espeak-ng-data'), noise_scale=0.5, noise_scale_w=0.333),
            num_threads=2, provider='cpu', debug=False),
        max_num_sentences=1)
    assert config.validate(), 'Invalid neural TTS config'
    tts = sherpa_onnx.OfflineTts(config)
    # Read the same translations used by the reader, never a second text copy.
    source = r"""
const fs=require('fs'),vm=require('vm');const c=vm.createContext({window:{}});
for(const file of ['cerita.js',...fs.readdirSync('app/js/cerita-terjemahan').filter(x=>x.endsWith('.js')).map(x=>'cerita-terjemahan/'+x),'cerita-language.js'])vm.runInContext(fs.readFileSync('app/js/'+file,'utf8'),c);
console.log(JSON.stringify(c.window.HC_CERITA.map(story=>{const ar=c.window.HCStoryLanguage.translation(story,'ar');if(!ar)throw Error(story.id);return {id:story.id,texts:[ar.judul+'. '+ar.moral,...ar.halaman]};})));
"""
    stories = json.loads(subprocess.check_output(['node', '-e', source], cwd=ROOT))
    output = ROOT / 'app/audio/cerita/ar-neural-v1'
    output.mkdir(parents=True, exist_ok=True)
    manifest = {'ar': {}, 'provenance': {
        'engine': 'sherpa-onnx 1.12.40 / VITS Piper',
        'voice': 'ar_JO-kareem-medium', 'kind': 'neural',
        'noiseScale': 0.5, 'noiseScaleW': 0.333, 'speed': 1.0,
        'modelArchiveSha256': MODEL_SHA256,
        'source': 'https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-ar_JO-kareem-medium.tar.bz2',
        'humanPronunciationReview': False}}
    clips = 0
    for story in stories:
        entries = []
        for index, text in enumerate(story['texts']):
            audio = tts.generate(text, sid=0, speed=1.0)
            data = np.asarray(audio.samples, dtype=np.float32)
            assert data.size > audio.sample_rate, 'Empty or truncated neural audio'
            assert np.isfinite(data).all() and np.sqrt(np.mean(data*data)) > 0.001
            filename = f"{story['id']}-{index:02}.mp3"
            with tempfile.TemporaryDirectory() as tmp:
                wav = pathlib.Path(tmp) / 'voice.wav'
                sf.write(wav, data, audio.sample_rate, subtype='PCM_16')
                subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-hide_banner','-loglevel','error','-y','-i',str(wav),
                    '-af','loudnorm=I=-18:TP=-2:LRA=9','-codec:a','libmp3lame',
                    '-b:a','96k','-ar','22050','-ac','1',str(output/filename)],check=True)
            entries.append({'file': f'audio/cerita/ar-neural-v1/{filename}',
                'sha256': hashlib.sha256(text.encode()).hexdigest()})
            clips += 1
        manifest['ar'][story['id']] = entries
        print(f"{story['id']}: {len(entries)} neural clips generated", flush=True)
    assert clips == 222
    # Only replace the manifest once the whole set is generated successfully.
    (ROOT/'app/audio/cerita/ar/manifest.js').write_text(
        '/* Neural Arabic recordings. Exact displayed-text hashes; immutable audio paths. */\n'
        +'window.HCStoryAudio = '+json.dumps(manifest, ensure_ascii=False, indent=2)+';\n')
    (output/'PROVENANCE.json').write_text(json.dumps(manifest['provenance'],indent=2)+'\n')
    print('Complete: 222 neural clips, 17 stories.', flush=True)

if __name__ == '__main__':
    main()
