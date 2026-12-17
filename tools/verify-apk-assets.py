#!/usr/bin/env python3
"""Fail a release if *any* bundled web/font/language asset differs from webDir."""
import pathlib,zipfile,hashlib,sys
root=pathlib.Path(__file__).resolve().parent.parent
apk=pathlib.Path(sys.argv[1]) if len(sys.argv)>1 else root/'android/app/build/outputs/apk/debug/app-debug.apk'
web=root/'www'
with zipfile.ZipFile(apk) as z:
    count=0
    for source in web.rglob('*'):
        if not source.is_file():continue
        path='assets/public/'+source.relative_to(web).as_posix()
        assert hashlib.sha256(z.read(path)).digest()==hashlib.sha256(source.read_bytes()).digest(),path
        count+=1
    assert not any('/admin/' in x or '/guru/' in x or x.endswith(('/admin-dashboard.html','/dashboard.html','/report.html')) for x in z.namelist()), 'Teacher/admin payload must not be bundled in the child APK'
    # Extract exactly the payload to run browser regression on APK bytes, not source.
    output=root/'.cache/apk-web'
    for name in z.namelist():
        if not name.startswith('assets/public/') or name.endswith('/'):continue
        relative=pathlib.PurePosixPath(name).relative_to('assets/public')
        assert '..' not in relative.parts
        target=output.joinpath(*relative.parts);target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(z.read(name))
    print(f'APK verified: {count} web assets match webDir byte-for-byte, including all languages/fonts. Payload extracted to .cache/apk-web.')
