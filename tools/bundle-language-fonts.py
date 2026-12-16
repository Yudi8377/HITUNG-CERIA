#!/usr/bin/env python3
"""Bundle only 400-normal WOFF2 and OFL notices from pinned Fontsource npm packs.
Run npm pack @fontsource/{noto-sans-sc,noto-sans-jp,noto-sans-kr,noto-sans-devanagari}@5.3.2
inside .cache/font-packs first. Unicode subsets are requested locally as needed.
"""
import pathlib,tarfile,re,json,hashlib
root=pathlib.Path(__file__).resolve().parent.parent
out=root/'app/fonts/multilingual';out.mkdir(parents=True,exist_ok=True)
css=[];provenance=[]
for name in ['noto-sans-sc','noto-sans-jp','noto-sans-kr','noto-sans-devanagari']:
    archive=root/'.cache/font-packs'/f'fontsource-{name}-5.3.2.tgz'
    with tarfile.open(archive) as t:
        source=t.extractfile('package/400.css').read().decode()
        # WOFF fallback would duplicate assets; Android WebView supports WOFF2.
        source=re.sub(r", url\([^)]*\.woff\) format\('woff'\)", '',source)
        files=re.findall(r'url\(\./files/([^)]*\.woff2)\)',source)
        for f in files:(out/f).write_bytes(t.extractfile('package/files/'+f).read())
        (out/(name+'-LICENSE')).write_bytes(t.extractfile('package/LICENSE').read())
        css.append(source.replace('./files/','../fonts/multilingual/'))
        provenance.append({'package':'@fontsource/'+name,'version':'5.3.2','archiveSha256':hashlib.sha256(archive.read_bytes()).hexdigest(),'files':len(files),'license':'SIL Open Font License 1.1 (see bundled notice)'})
(root/'app/css/language-fonts.css').write_text('\n'.join(css))
(out/'PROVENANCE.json').write_text(json.dumps(provenance,indent=2)+'\n')
print(sum(x['files'] for x in provenance),'local font subsets bundled')
