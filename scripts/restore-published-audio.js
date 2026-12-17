'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
function validate(config){if(!config||!/^child-local-audio-[0-9]+$/.test(config.release)||!/^[a-f0-9]{64}$/.test(config.sha256))throw Error('Invalid pinned audio release');return config;}
function restore(root=path.resolve(__dirname,'..')){
 const pin=path.join(root,'audio-release.json');if(!fs.existsSync(pin)){console.log('No published audio overlay pinned; existing app audio only.');return false;}
 const config=validate(JSON.parse(fs.readFileSync(pin,'utf8'))),download=path.join(root,'.cache/published-audio'),pack=path.join(root,'.cache/offline-speech/pack');
 fs.mkdirSync(download,{recursive:true});const name='Hitung-Ceria-Audio-v102.tar.gz';
 execFileSync('gh',['release','download',config.release,'--repo','Yudi8377/HITUNG-CERIA','--pattern',name,'--dir',download,'--clobber'],{stdio:'inherit'});
 const archive=path.join(download,name);if(crypto.createHash('sha256').update(fs.readFileSync(archive)).digest('hex')!==config.sha256)throw Error('Published audio archive hash mismatch');
 fs.rmSync(pack,{recursive:true,force:true});fs.mkdirSync(pack,{recursive:true});
 execFileSync('python3',['-c',`import pathlib,sys,tarfile
archive,dest=sys.argv[1:]
root=pathlib.Path(dest).resolve()
with tarfile.open(archive,'r:gz') as tar:
 for member in tar.getmembers():
  assert not member.issym() and not member.islnk() and (member.isfile() or member.isdir()), 'Unsafe archive entry'
  assert (root/member.name).resolve().is_relative_to(root), 'Archive traversal'
 tar.extractall(root,filter='data')
`,archive,pack],{stdio:'inherit'});
 execFileSync(process.execPath,[path.join(root,'scripts/collect-offline-speech.js')],{cwd:root,stdio:'inherit'});
 const result=require('./verify-offline-speech-pack').verify(pack,path.join(root,'app'),path.join(root,'.cache/offline-speech/corpus.json'));
 console.log('Restored pinned multilingual audio overlay:',config.release,result);return true;
}
if(require.main===module)restore();module.exports={validate,restore};
