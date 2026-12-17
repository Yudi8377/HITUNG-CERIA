"""Private build-time research only: never publishes audio to the app or a release.
Model license and human pronunciation approval remain separate release gates.
Run with a verified, extracted Indonesian Piper archive directory.
"""
import argparse, hashlib, json, subprocess, time
from pathlib import Path
import numpy as np
import sherpa_onnx
import soundfile as sf

parser=argparse.ArgumentParser()
parser.add_argument('--model-dir',required=True)
args=parser.parse_args()
model=Path(args.model_dir)
onnx=list(model.glob('*.onnx'))
assert len(onnx)==1, 'Expected exactly one model'
root=Path(__file__).resolve().parent.parent
out=root/'.cache/local-speech-research'
out.mkdir(parents=True,exist_ok=True)
config=sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(
    vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=str(onnx[0]),tokens=str(model/'tokens.txt'),data_dir=str(model/'espeak-ng-data')),
    num_threads=2,provider='cpu'),max_num_sentences=1)
assert config.validate(), 'Invalid local model configuration'
tts=sherpa_onnx.OfflineTts(config)
# Only static curriculum text: no child, school or conversation data.
texts=['Satu, dua, tiga. Ayo kita belajar berhitung.', 'Ada lima apel. Berapa jumlah apel semuanya?']
checks=[]
for index,text in enumerate(texts):
    start=time.monotonic()
    audio=tts.generate(text,sid=0,speed=1.0)
    samples=np.asarray(audio.samples,dtype=np.float32)
    assert audio.sample_rate>0 and samples.size>audio.sample_rate
    assert np.isfinite(samples).all() and float(np.sqrt(np.mean(samples*samples)))>0.001
    wav=out/f'id-probe-{index}.wav'
    mp3=wav.with_suffix('.mp3')
    sf.write(wav,samples,audio.sample_rate,subtype='PCM_16')
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-ac','1','-ar','22050','-codec:a','libmp3lame','-b:a','64k',str(mp3)],check=True)
    subprocess.run(['ffmpeg','-v','error','-i',str(mp3),'-f','null','-'],check=True)
    checks.append({'text':text,'seconds':len(samples)/audio.sample_rate,'generationAndEncodingSeconds':time.monotonic()-start,'file':mp3.name,'sha256':hashlib.sha256(mp3.read_bytes()).hexdigest()})
report={'purpose':'Local engine feasibility, not production approval','language':'id','model':'vits-piper-id_ID-news_tts-medium','modelArchiveSha256':'634b0169fe41c368e9fafe128f30647f9e0301e852ce503cd78146db524f1f12','engine':'sherpa-onnx 1.12.40 CPU','networkDuringSynthesis':False,'modelLicenseApproved':False,'humanPronunciationReview':False,'physicalDeviceReview':False,'checks':checks}
(out/'REPORT.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
print(json.dumps(report,ensure_ascii=False,indent=2))
