"""Measure real source assets or APK ZIP entries; never infer ZIP size from source."""
import argparse, collections, json, zipfile
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--apk');p.add_argument('--source',default='app');p.add_argument('--output',default='.cache/size-audit.json');args=p.parse_args()
def category(name):
    public=name.startswith('assets/public/')
    if args.apk and not public:return 'native-and-other'
    name=name.removeprefix('assets/public/')
    if name.startswith('audio/offline-v102/'):return 'new-local-audio'
    if name.startswith('audio/'):return 'existing-audio'
    if name.startswith('assets3d/'):return '3d-images'
    if name.startswith('fonts/'):return 'fonts'
    if name.startswith('print/'):return 'printable-materials'
    if name.startswith(('js/','css/')) or name.endswith(('.html','.webmanifest','.json')):return 'web-code-and-data'
    if not public and args.apk:return 'native-and-other'
    return 'other-web-assets'
groups=collections.defaultdict(lambda:{'files':0,'storedBytes':0,'expandedBytes':0})
files=[]
if args.apk:
    with zipfile.ZipFile(args.apk) as archive: entries=[(i.filename,i.compress_size,i.file_size) for i in archive.infolist() if not i.is_dir()]
    basis='APK ZIP compressed entries';total=Path(args.apk).stat().st_size
else:
    root=Path(args.source);entries=[(f.relative_to(root).as_posix(),f.stat().st_size,f.stat().st_size) for f in root.rglob('*') if f.is_file()];basis='Source bytes, not installed or compressed APK size';total=sum(v[1] for v in entries)
for original in entries:
    name,stored,expanded=original;group=groups[category(name)];group['files']+=1;group['storedBytes']+=stored;group['expandedBytes']+=expanded
    files.append({'path':name,'storedBytes':stored,'expandedBytes':expanded})
report={'basis':basis,'totalBytes':total,'fileCount':len(entries),'categories':dict(sorted(groups.items(),key=lambda item:-item[1]['storedBytes'])),'largestFiles':sorted(files,key=lambda f:-f['storedBytes'])[:20]}
out=Path(args.output);out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(report,indent=2)+'\n')
print(json.dumps({k:v for k,v in report.items() if k!='largestFiles'},indent=2))
if args.apk:print('::notice title=Actual APK size audit::'+json.dumps({k:v for k,v in report.items() if k!='largestFiles'},separators=(',',':')))
