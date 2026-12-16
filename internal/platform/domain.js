/* Shared demonstration domain. Never an authorization boundary. */
(function(root){
'use strict';
const modules=[
 ['pusat','Pusat Belajar','Fondasi','Literasi dan numerasi dasar',40000,'PB'],
 ['flash','Flash Card','Bahasa','Kartu visual untuk belajar kosakata',25000,'FC'],
 ['menulis','Latihan Menulis','Motorik','Latihan bentuk dan koordinasi tangan',30000,'LM'],
 ['warna','Mewarnai','Kreativitas','Eksplorasi warna dan ekspresi anak',25000,'MW'],
 ['cerita','Cerita Rakyat','Bahasa','17 cerita Nusantara, 11 bahasa',35000,'CR'],
 ['cetak','Cetak','Aktivitas offline','Materi pendamping belajar di luar layar',20000,'CT']
].map(([id,name,category,description,price,icon])=>({id,name,category,description,price,icon,version:'1.0.0',systemMin:'1.0.0'}));
const money=n=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(n);
function validIds(ids){if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length||ids.some(id=>!modules.some(m=>m.id===id)))throw Error('Pilih minimal satu modul yang valid.');}
function estimate(ids,seats,months){validIds(ids);if(!Number.isInteger(seats)||seats<1||seats>10000||![1,12].includes(months))throw Error('Jumlah siswa harus 1–10.000 dan periode 1 atau 12 bulan.');const base=100000, moduleFee=modules.filter(m=>ids.includes(m.id)).reduce((s,m)=>s+m.price,0),seatFee=seats*2000;return {base,moduleFee,seatFee,monthly:base+moduleFee+seatFee,months,total:(base+moduleFee+seatFee)*months,currency:'IDR',tariffVersion:'demo-1'};}
function seed(){return {schema:1,schools:[{id:'demo-pelangi',name:'TK Pelangi Nusantara',city:'Mojokerto',seats:60,active:['pusat','flash','warna'],revision:1},{id:'demo-tunas',name:'PAUD Tunas Bangsa',city:'Surabaya',seats:35,active:['pusat','menulis'],revision:1}],requests:[],events:[]};}
function event(s,actor,action,id){s.events.unshift({at:new Date().toISOString(),actor,action,id});}
function submit(s,schoolId,ids,seats,months,note){const school=s.schools.find(x=>x.id===schoolId);if(!school)throw Error('Sekolah tidak ditemukan.');if(s.requests.some(r=>r.schoolId===schoolId&&!['active','rejected','declined'].includes(r.status)))throw Error('Selesaikan permintaan sebelumnya terlebih dahulu.');const pricing=estimate(ids,seats,months);const r={id:'REQ-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),schoolId,modules:[...ids],seats,months,note:String(note||'').slice(0,1000),status:'submitted',pricing,baseRevision:school.revision,createdAt:new Date().toISOString()};s.requests.unshift(r);event(s,'sekolah','Permintaan diajukan',r.id);return r;}
function transition(s,id,action,actor,options={}){const r=s.requests.find(x=>x.id===id);if(!r)throw Error('Permintaan tidak ditemukan.');const rules={quote:['developer','submitted','quoted'],reject:['developer','submitted','rejected'],accept:['school','quoted','accepted'],decline:['school','quoted','declined'],activate:['developer','accepted','active']};const rule=rules[action];if(!rule||actor!==rule[0]||r.status!==rule[1])throw Error('Transisi atau peran tidak diizinkan.');if(action==='quote'){const adjustment=Number(options.adjustment||0);if(!Number.isSafeInteger(adjustment)||Math.abs(adjustment)>r.pricing.total||r.pricing.total+adjustment<0)throw Error('Penyesuaian harus rupiah bulat, maksimum sebesar estimasi.');const reason=String(options.reason||'').trim();if(adjustment&&!reason)throw Error('Alasan penyesuaian harga wajib diisi.');r.quote={...r.pricing,adjustment,total:r.pricing.total+adjustment,reason:reason.slice(0,1000),expiresAt:Date.now()+7*86400000,modules:[...r.modules]};}
if(action==='accept'&&Date.now()>r.quote.expiresAt)throw Error('Penawaran kedaluwarsa; minta penawaran baru.');
if(action==='activate'){const school=s.schools.find(x=>x.id===r.schoolId);if(school.revision!==r.baseRevision)throw Error('Paket berubah; perlu penawaran ulang.');if(Date.now()>r.quote.expiresAt)throw Error('Penawaran kedaluwarsa; buat permintaan baru.');school.active=[...r.modules];school.seats=r.seats;school.revision++;school.contract={requestId:r.id,total:r.quote.total,months:r.months,activatedAt:new Date().toISOString()};}
if(action==='reject'&&!String(options.reason||'').trim())throw Error('Alasan penolakan wajib diisi.');if(action==='reject')r.rejection=String(options.reason).slice(0,1000);r.status=rule[2];event(s,actor,action,r.id);return r;}
// Explicit cancel for expired quotes; no automatic activation or payment claims.
function cancel(s,id,schoolId){const r=s.requests.find(x=>x.id===id&&x.schoolId===schoolId);if(!r||!['submitted','quoted','accepted'].includes(r.status))throw Error('Permintaan tidak dapat dibatalkan.');r.status='declined';event(s,'school','Permintaan dibatalkan',id);}
const api={modules,money,estimate,seed,submit,transition,cancel};if(typeof module!=='undefined')module.exports=api;root.HCPlatform=api;
})(typeof window!=='undefined'?window:globalThis);
