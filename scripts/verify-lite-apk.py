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
    child_js=archive.read('assets/public/lite.js').decode()
    assert 'function manager(' not in child_js and 'function gate(' not in child_js
    assert b'id="packages"' not in archive.read('assets/public/index.html')
    names=archive.namelist()
    assert not any('/packs/' in n or '/guru/' in n or 'dashboard.html' in n or 'definitions.json' in n or '.pem' in n for n in names)
    extras={n for n in names if n.startswith('assets/public/') and not n.endswith('/')} - expected
    assert extras <= {'assets/public/'+n for n in ['capacitor.js','capacitor_plugins.js','cordova.js','cordova_plugins.js']},extras
    for name in extras:
        assert archive.read(name)==(root/'android/app/src/main'/name).read_bytes(),name
sdk=Path(os.environ.get('ANDROID_HOME') or os.environ.get('ANDROID_SDK_ROOT','/usr/local/lib/android/sdk'))
aapt=sorted(sdk.glob('build-tools/*/aapt'))[-1]
info=subprocess.check_output([str(aapt),'dump','badging',str(apk)],text=True)
assert "package: name='id.hitungceria.lite.child105'" in info
assert "versionCode='105'" in info
permissions=subprocess.check_output([str(aapt),'dump','permissions',str(apk)],text=True)
for forbidden in ['RECORD_AUDIO','CAMERA','ACCESS_FINE_LOCATION','READ_CONTACTS','READ_EXTERNAL_STORAGE']:
    assert forbidden not in permissions,forbidden
print('::notice title=Measured lite APK::'+json.dumps({'bytes':apk.stat().st_size,'sha256':hashlib.sha256(apk.read_bytes()).hexdigest(),'webAssets':len(expected),'package':'id.hitungceria.lite.child105','optionalPacksBundled':0}))
