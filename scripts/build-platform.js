'use strict';
const fs=require('node:fs'),path=require('node:path');
const {readConfig}=require('./build-internal-cms');
const root=path.resolve(__dirname,'..');
function build(env=process.env){const config=readConfig({CMS_SUPABASE_URL:env.PLATFORM_SUPABASE_URL,CMS_SUPABASE_ANON_KEY:env.PLATFORM_SUPABASE_ANON_KEY});const out=path.join(root,'internal-platform-dist');fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});for(const file of ['connected.html','connected.js','connected-admin.js','explorers.css']){let content=fs.readFileSync(path.join(root,'internal/platform',file),'utf8');if(file==='connected.html')content=content.replace('<a href="index.html">← Demo terpisah</a>','<span>Portal internal terautentikasi</span>');fs.writeFileSync(path.join(out,file==='connected.html'?'index.html':file),content);};fs.writeFileSync(path.join(out,'platform-config.js'),'window.HC_PLATFORM_CONFIG = '+JSON.stringify(config)+';\n');return out;}
if(require.main===module){try{console.log('Portal internal: '+build()+'. Host terpisah dari aplikasi publik; migrasi dan membership wajib disiapkan.');}catch(e){console.error(e.message);process.exitCode=1;}}module.exports={build};
