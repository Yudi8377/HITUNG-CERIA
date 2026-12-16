from pathlib import Path
import zipfile
import hashlib
apk = Path('.cache/parent-android/android/app/build/outputs/apk/debug/app-debug.apk')
with zipfile.ZipFile(apk) as z:
    web = [n for n in z.namelist() if n.startswith('assets/public/') and not n.endswith('/')]
    allowed = {'index.html', 'parent.css', 'parent.js', 'parent-config.js', 'capacitor.js', 'capacitor_plugins.js', 'cordova.js', 'cordova_plugins.js'}
    for n in web:
        assert n.removeprefix('assets/public/') in allowed, n
    for f in ['index.html', 'parent.css', 'parent.js', 'parent-config.js']:
        assert z.read('assets/public/' + f) == Path('parent-app', f).read_bytes(), f
    assert b'null' in z.read('assets/public/parent-config.js')
print('PASS parent-only APK payload, byte-matched source, fail-closed configuration:', apk.stat().st_size, 'bytes; sha256', hashlib.sha256(apk.read_bytes()).hexdigest())
