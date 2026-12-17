"""Build static narration with local CPU engines. No online speech endpoint.
Research/debug previews only; pronunciation and device review remain required.
"""
import argparse, hashlib, json, subprocess, tempfile, os, sys
from pathlib import Path
import numpy as np
import soundfile as sf

def exception(kind,error,tb):
    print('::error title=Local narration::'+str(error).replace('%','%25').replace('\n',' '),flush=True)
    sys.__excepthook__(kind,error,tb)
sys.excepthook=exception
ROOT=Path(__file__).resolve().parent.parent
CACHE=ROOT/'.cache/offline-speech'
OUT=CACHE/'pack'
rows=json.loads((CACHE/'corpus.json').read_text())
p=argparse.ArgumentParser();p.add_argument('--language');p.add_argument('--finalize',action='store_true');p.add_argument('--probe',action='store_true');args=p.parse_args()
sha=lambda b:hashlib.sha256(b).hexdigest()
if args.finalize:
    audits=[]
    for lang in sorted({r['language'] for r in rows}):
        record=json.loads((OUT/f'{lang}-CHECK.json').read_text())
        assert record['complete'] and record['entries']==sum(r['language']==lang for r in rows)
        audits.append(record)
    # Do not ship unused clips left by an earlier corpus/cache.
    expected={r['file'] for r in rows if r['generate']}
    for old in (OUT/'audio/offline-v102').glob('*'):
        if old.is_file() and old.relative_to(OUT).as_posix() not in expected: old.unlink()
    files=[]
    for row in rows:
        file=(OUT if row['generate'] else ROOT/'app')/row['file']
        assert file.stat().st_size>200, row['file']
        files.append({'file':row['file'],'language':row['language'],'generated':row['generate'],'textSha256':sha(row['text'].encode()),'sha256':sha(file.read_bytes())})
    manifest={r['key']:r['file'] for r in rows}
    (OUT/'js').mkdir(parents=True,exist_ok=True)
    (OUT/'js/offline-audio-manifest.js').write_text('window.HCOfflineAudioManifest='+json.dumps(manifest,ensure_ascii=False)+';\n')
    audit={'sourceAudioRun':os.environ.get('HC_AUDIO_SOURCE_RUN',''),'version':102,'engine':'Local CPU: eSpeak NG, Kokoro ONNX, Mimic3 via sherpa-onnx','entries':len(rows),'newClips':sum(r['generate'] for r in rows),'languages':sorted({r['language'] for r in rows}),'humanPronunciationReview':False,'physicalDeviceReview':False,'productionApproved':False,'localeChecks':audits,'files':files}
    (OUT/'audio').mkdir(exist_ok=True)
    (OUT/'audio/LOCAL-NARRATION-NOTICE.txt').write_text((ROOT/'docs/local-audio-preview-notice.txt').read_text())
    (OUT/'AUDIT.json').write_text(json.dumps(audit,ensure_ascii=False))
    sys.exit(0)
lang=args.language
assert lang in {r['language'] for r in rows}, 'Unknown language'
selected=[r for r in rows if r['language']==lang]
(OUT).mkdir(parents=True,exist_ok=True)
(OUT/f'{lang}-CHECK.json').unlink(missing_ok=True)
models=ROOT/'.cache/local-models'
engine=None;g2p=None
voices={'en':'af_heart','es':'ef_dora','fr':'ff_siwis','hi':'hf_alpha','ja':'jf_alpha','pt':'pf_dora','zh':'zf_xiaobei'}
if lang in voices:
    from kokoro_onnx import Kokoro
    engine=Kokoro(str(models/'kokoro-v1.0.int8.onnx'),str(models/'voices-v1.0.bin'))
    if lang=='ja':
        from misaki.ja import JAG2P
        g2p=JAG2P()
    elif lang=='zh':
        from misaki.zh import ZHG2P
        g2p=ZHG2P()
    elif lang!='en':
        from misaki.espeak import EspeakG2P
        g2p=EspeakG2P(language={'pt':'pt-br','fr':'fr-fr'}.get(lang,lang))
elif lang=='ko':
    import sherpa_onnx
    directory=models/'vits-mimic3-ko_KO-kss_low'
    onnx=list(directory.glob('*.onnx'));assert len(onnx)==1
    config=sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=str(onnx[0]),tokens=str(directory/'tokens.txt'),data_dir=str(directory/'espeak-ng-data')),num_threads=2),max_num_sentences=1)
    assert config.validate()
    engine=sherpa_onnx.OfflineTts(config)
else:
    assert lang in ['id','ar','ru']
    # Explicit locale; never substitute an installed default voice.
    subprocess.run(['espeak-ng','-q','-v',lang,'satu' if lang=='id' else '1'],check=True)

def generate(row):
    dest=OUT/row['file'] if row['generate'] else ROOT/'app'/row['file']
    if row['generate'] and not dest.exists():
        dest.parent.mkdir(parents=True,exist_ok=True)
        with tempfile.TemporaryDirectory() as tmp:
            wav=Path(tmp)/'speech.wav'
            if lang=='en' and row.get('category')=='curriculum-token':
                subprocess.run(['espeak-ng','-v','en-us','-s','145','-w',str(wav),'--stdin'],input=row['text'].encode(),check=True)
                samples,rate=sf.read(wav)
                assert len(samples)>rate*0.05 and np.isfinite(samples).all() and np.sqrt(np.mean(samples*samples))>0.0001
            elif lang in voices:
                text=row['text']
                if g2p:
                    phonemes,_=g2p(text)
                    assert phonemes.strip() and '❓' not in phonemes, 'Unmapped phonemes: '+lang+' '+text
                    samples,rate=engine.create(phonemes,voice=voices[lang],speed=0.95,is_phonemes=True)
                else:
                    samples,rate=engine.create(text,voice=voices[lang],speed=0.95,lang='en-us')
                samples=np.asarray(samples,dtype=np.float32)
                assert samples.size>rate*0.05 and np.isfinite(samples).all() and np.sqrt(np.mean(samples*samples))>0.0001
                sf.write(wav,samples,rate,subtype='PCM_16')
            elif lang=='ko':
                result=engine.generate(row['text'],sid=0,speed=0.95)
                samples=np.asarray(result.samples,dtype=np.float32)
                assert samples.size>result.sample_rate*0.05 and np.isfinite(samples).all() and np.sqrt(np.mean(samples*samples))>0.0001
                sf.write(wav,samples,result.sample_rate,subtype='PCM_16')
            else:
                subprocess.run(['espeak-ng','-v',lang,'-s','145','-w',str(wav),'--stdin'],input=row['text'].encode(),check=True)
                samples,rate=sf.read(wav)
                assert len(samples)>rate*0.05 and np.isfinite(samples).all() and np.sqrt(np.mean(samples*samples))>0.0001
            temp=dest.with_suffix('.part.mp3')
            subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-ac','1','-ar','22050','-codec:a','libmp3lame','-b:a','64k',str(temp)],check=True)
            temp.replace(dest)
    assert dest.stat().st_size>200
    subprocess.run(['ffmpeg','-v','error','-i',str(dest),'-f','null','-'],check=True)

if args.probe:
    sample=max((r for r in selected if r['generate']),key=lambda r:len(r['text']),default=max(selected,key=lambda r:len(r['text'])))
    try: generate(sample)
    except Exception as error: raise RuntimeError(lang+' probe '+repr(sample['text'])+': '+repr(error)) from error
    print('Local language probe OK:',lang,flush=True)
else:
    for index,row in enumerate(selected):
        try: generate(row)
        except Exception as error: raise RuntimeError(lang+' corpus row '+str(index)+' '+repr(row['text'])+': '+repr(error)) from error
        if index%100==0:print(lang,index,'/',len(selected),flush=True)
    (OUT/f'{lang}-CHECK.json').write_text(json.dumps({'language':lang,'complete':True,'entries':len(selected),'engine':'Kokoro ONNX + eSpeak English curriculum tokens' if lang=='en' else 'Kokoro ONNX' if lang in voices else 'Mimic3 KSS' if lang=='ko' else 'eSpeak NG (synthetic/robotic)','humanPronunciationReview':False}))
