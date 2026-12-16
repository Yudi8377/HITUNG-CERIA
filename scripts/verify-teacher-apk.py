from pathlib import Path
import zipfile, os, subprocess
apk=Path('.cache/teacher-android/android/app/build/outputs/apk/debug/app-debug.apk')
source=Path('.cache/teacher-web')
with zipfile.ZipFile(apk) as z:
    for f in source.rglob('*'):
        if f.is_file(): assert z.read('assets/public/'+f.relative_to(source).as_posix())==f.read_bytes(),str(f)
    names=z.namelist()
    assert not any('audio/' in n or n.endswith('/game.js') or 'admin-dashboard' in n or 'parent.js' in n for n in names)
sdk=Path(os.environ.get('ANDROID_HOME') or os.environ.get('ANDROID_SDK_ROOT','/usr/local/lib/android/sdk'))
aapt=sorted(sdk.glob('build-tools/*/aapt'))[-1]
info=subprocess.check_output([str(aapt),'dump','badging',str(apk)],text=True)
assert "package: name='id.hitungceria.teacher'" in info
print('Teacher APK identity and teacher-only payload verified:',apk.stat().st_size,'bytes')
