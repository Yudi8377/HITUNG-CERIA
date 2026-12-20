'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
(async()=>{const handlers={},core={status:200,body:'complete precached MP3'},asset={status:200,body:'complete runtime MP3'};let runtimeHit=null,coreHit=core,networkError=true,status=200,puts=0;
const c=vm.createContext({self:{addEventListener:(name,fn)=>handlers[name]=fn},location:{origin:'https://example.test'},URL,Response:{error:()=>({error:true})},caches:{open:async()=>({match:async()=>runtimeHit,put:async()=>{puts++;}}),match:async()=>coreHit},fetch:async()=>{if(networkError)throw Error('offline');return {status,ok:true,clone(){return this;}};}});
vm.runInContext(fs.readFileSync('app/sw.js','utf8'),c);
async function request(){let response;handlers.fetch({request:{url:'https://example.test/app/audio/narration-id-v1/where-to.mp3',method:'GET',mode:'cors'},respondWith:p=>response=p});return response;}
assert.equal(await request(),core,'offline first use must find precached narration without HTTP media cache');runtimeHit=asset;assert.equal(await request(),asset);runtimeHit=null;coreHit=null;assert.equal((await request()).error,true);
networkError=false;status=206;assert.equal((await request()).status,206);assert.equal(puts,0,'partial responses must not be written to Cache API');status=200;await request();assert.equal(puts,1);
console.log('narration-cache-test: offline core-cache fallback, runtime-cache priority, missing media error and complete-only cache writes PASS.');
})().catch(e=>{console.error(e);process.exitCode=1;});
