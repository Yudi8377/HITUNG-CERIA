"""Build-time synthesis of static app copy only. No child/user text is sent.
Output is a review audio pack, not a native-speaker pronunciation certificate.
"""
from pathlib import Path
import json, hashlib, time, concurrent.futures, subprocess, os, sys
def speech_exception(kind, error, traceback):
    message=(kind.__name__+": "+str(error)).replace("\n"," ").replace("%","%25")
    print("::error title=Offline audio generation::"+message,flush=True)
    sys.__excepthook__(kind,error,traceback)
sys.excepthook=speech_exception
from gtts import gTTS
ROOT=Path(__file__).resolve().parent.parent
CACHE=ROOT/'.cache/offline-speech'
rows=json.loads((CACHE/'corpus.json').read_text())
OUTPUT=CACHE/'pack'
OUTPUT.mkdir(parents=True,exist_ok=True)
# Never leave an old completion marker after a failed or interrupted rebuild.
(OUTPUT/'AUDIT.json').unlink(missing_ok=True)
def generate(row):
    target=OUTPUT/row['file']
    if not row['generate']:
        source=ROOT/'app'/row['file']
        if not source.exists(): raise RuntimeError('Missing existing source: '+str(source))
        result=subprocess.run(['ffmpeg','-v','error','-i',str(source),'-f','null','-'],capture_output=True)
        if result.returncode: raise RuntimeError('Undecodable existing audio: '+row['file'])
        return
    target.parent.mkdir(parents=True,exist_ok=True)
    if not target.exists() or target.stat().st_size<200:
        temp=target.with_suffix('.part')
        for attempt in range(5):
            try:
                time.sleep(1.5)
                gTTS(row['text'],lang=row['language'],lang_check=False,slow=False,timeout=(10,90)).save(str(temp))
                if temp.stat().st_size<200: raise RuntimeError('Empty audio')
                temp.replace(target)
                break
            except Exception:
                if attempt==4: raise
                time.sleep(min(600,120*(attempt+1)))
    result=subprocess.run(['ffmpeg','-v','error','-i',str(target),'-f','null','-'],capture_output=True)
    if result.returncode: target.unlink(missing_ok=True); raise RuntimeError('Undecodable MP3: '+row['file'])
# Fail early if provider is unavailable or any requested language is rejected.
for lang in sorted({r['language'] for r in rows}):
    sample=next(r for r in rows if r['language']==lang and r['generate'])
    generate(sample)
    print('Language probe OK:',lang,flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=1) as pool:
    futures={pool.submit(generate,row):row for row in rows}
    completed=0
    for future in concurrent.futures.as_completed(futures):
        try: future.result()
        except Exception:
            for pending in futures: pending.cancel()
            raise
        completed+=1
        if completed%100==0: print('Checked',completed,'/',len(rows),flush=True)
manifest={r['key']:r['file'] for r in rows}
(OUTPUT/'js').mkdir(exist_ok=True)
(OUTPUT/'js/offline-audio-manifest.js').write_text('window.HCOfflineAudioManifest='+json.dumps(manifest,ensure_ascii=False)+';\n')
audit={'version':102,'engine':'gTTS 2.5.4 (build-time service)','source':'Static application material only','languages':sorted({r['language'] for r in rows}),'entries':len(rows),'newClips':sum(r['generate'] for r in rows),'humanPronunciationReview':False,'files':[]}
for row in rows:
    file=OUTPUT/row['file'] if row['generate'] else ROOT/'app'/row['file']
    audit['files'].append({'file':row['file'],'language':row['language'],'textSha256':hashlib.sha256(row['text'].encode()).hexdigest(),'sha256':hashlib.sha256(file.read_bytes()).hexdigest(),'generated':row['generate']})
(OUTPUT/'AUDIT.json').write_text(json.dumps(audit,ensure_ascii=False))
print('Complete audio pack:',audit['entries'],'entries;',audit['newClips'],'new clips',flush=True)
