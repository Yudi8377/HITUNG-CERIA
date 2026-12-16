#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..','internal/platform');
const registry={'laboratorium-benda':'lab','kota-aksesibel':'kota','kebun-kelas':'kebun','orkestra-benda':'orkestra','studio-cerita':'studio','pasar-mini':'pasar','peta-rasa':'rasa'};
const D=require('../internal/platform/explorers-domain');
const files=['explorers.html','explorers.js','explorers-domain.js','explorers.css','explorers-backup.js','teacher-guides.js'];
function bytes(relative){if(typeof relative!=='string'||relative.includes('..')||!/^([a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+$/.test(relative))throw Error('Unsafe artifact path');const f=fs.realpathSync(path.resolve(root,relative));if(!f.startsWith(root+path.sep))throw Error('Artifact escaped module root');return fs.readFileSync(f);}
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function generate(id,version){const moduleId=registry[id];if(!moduleId||!/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(version))throw Error('Known module ID and semver required');const m=D.modules.find(m=>m.id===moduleId);return {module:id,version,objective:'Eksplorasi terarah bersama pendamping: '+m.subtitle+'.',languages:['id'],prototype:true,files:files.map(file=>({path:file,sha256:sha(bytes(file))}))};}
function verify(manifest){if(!manifest||!Array.isArray(manifest.files)||!manifest.files.length||manifest.files.length>500)throw Error('Invalid files');const seen=new Set();for(const f of manifest.files){if(seen.has(f.path)||typeof f.sha256!=='string'||!/^[a-f0-9]{64}$/.test(f.sha256))throw Error('Duplicate path or invalid hash');seen.add(f.path);if(sha(bytes(f.path))!==f.sha256)throw Error('Checksum mismatch: '+f.path);}return true;}
if(require.main===module){try{if(process.argv[2]==='--verify'){const f=path.resolve(process.argv[3]||'');const repo=path.resolve(__dirname,'..');if(!f.startsWith(repo+path.sep))throw Error('Manifest must be inside workspace');verify(JSON.parse(fs.readFileSync(f,'utf8')));console.log('Artifacts match manifest. This is not pedagogical, license or language approval.');}else console.log(JSON.stringify(generate(process.argv[2],process.argv[3]),null,2));}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={generate,verify};
