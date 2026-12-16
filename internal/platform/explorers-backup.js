/* Strict, bounded transfer of the local prototype workspace. No emotion data. */
(function(root){'use strict';
function validate(data,today){
 const D=root.HCExplorers||(typeof require==='function'?require('./explorers-domain'):null);
 function fail(){throw Error('Berkas cadangan tidak valid atau tidak sesuai format prototipe.');}
 function obj(v,keys){if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!keys.includes(k)))fail();}
 function text(v,max){if(typeof v!=='string'||v.length>max)fail();}
 obj(data,['format','savedAt','state']);if(data.format!=='hc-explorers-backup-1')fail();text(data.savedAt,40);if(!Number.isFinite(Date.parse(data.savedAt)))fail();const s=data.state;
 obj(s,['version','lab','garden','rhythm','story','cart','receipts']);if(s.version!==1)fail();obj(s.lab,D.experiments.map(e=>e.id));
 for(const [id,row]of Object.entries(s.lab)){obj(row,['predict','adult','observed','note']);const e=D.experiments.find(x=>x.id===id);if(row.predict!==undefined&&!e.options.includes(row.predict))fail();if(row.adult!==undefined&&typeof row.adult!=='boolean')fail();if(row.observed!==undefined&&(![...e.options,'Hasil berbeda'].includes(row.observed)||!row.predict||!row.adult))fail();if(row.note!==undefined)text(row.note,300);}
 if(!Array.isArray(s.garden)||s.garden.length>60)fail();const dates=new Set();for(const row of s.garden){obj(row,['date','stage','height','note']);text(row.note,300);if(row.height!==null&&typeof row.height!=='number')fail();D.observation({...row,height:row.height===null?'':row.height},today);if(dates.has(row.date))fail();dates.add(row.date);}
 if(!Array.isArray(s.rhythm)||s.rhythm.length!==8||s.rhythm.some(x=>!['diam','tepuk','ketuk','gemerincing'].includes(x)))fail();
 if(!Array.isArray(s.story)||s.story.length>12)fail();for(const row of s.story){obj(row,['who','where','what']);text(row.who,100);text(row.where,100);text(row.what,200);}
 obj(s.cart,D.products.map(p=>p.id));D.total(s.cart);
 if(!Array.isArray(s.receipts)||s.receipts.length>5)fail();for(const row of s.receipts){obj(row,['ok','total','change','items']);if(row.ok!==true||!Number.isInteger(row.total)||!Number.isInteger(row.change)||row.total<1||row.total>10||row.change<0||row.change>10||row.total+row.change!==10)fail();text(row.items,300);}
 return JSON.parse(JSON.stringify(s));
}
const api={validate};if(typeof module!=='undefined')module.exports=api;root.HCExplorerBackup=api;
})(typeof window!=='undefined'?window:globalThis);
