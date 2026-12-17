from pathlib import Path
import zipfile, hashlib, os, subprocess, json
root=Path('.cache/lite-android')
apk=root/'android/app/build/outputs/apk/debug/app-debug.apk'
web=root/'www'
assert apk.stat().st_size<20*1024*1024, 'Lite APK exceeded 20 MiB release gate'
with zipfile.ZipFile(apk) as archive:
    expected=set()
    for f in web.rglob('*'):
        if f.is_file():
            name='assets/public/'+f.relative_to(web).as_posix()
            assert archive.read(name)==f.read_bytes(),name
            expected.add(name)
    names=archive.namelist()
    assert not any('/packs/' in n or '/guru/' in n or 'dashboard.html' in n or 'definitions.json' in n or '.pem' in n for n in names)
    extras={n for n in names if n.startswith('assets/public/') and not n.endswith('/')} - expected
    assert not extras,extras
sdk=Path(os.environ.get('ANDROID_HOME') or os.environ.get('ANDROID_SDK_ROOT','/usr/local/lib/android/sdk'))
aapt=sorted(sdk.glob('build-tools/*/aapt'))[-1]
info=subprocess.check_output([str(aapt),'dump','badging',str(apk)],text=True)
assert "package: name='id.hitungceria.lite'" in info
print('::notice title=Measured lite APK::'+json.dumps({'bytes':apk.stat().st_size,'sha256':hashlib.sha256(apk.read_bytes()).hexdigest(),'webAssets':len(expected),'package':'id.hitungceria.lite','optionalPacksBundled':0}))
