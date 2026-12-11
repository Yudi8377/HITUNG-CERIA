const { chromium } = require("playwright");
const BASE="http://127.0.0.1:8080";
(async()=>{
  const b=await chromium.launch({args:["--gl=swiftshader","--enable-unsafe-swiftshader","--disable-dev-shm-usage"]});
  const p=await b.newPage({viewport:{width:1280,height:860}});
  const err=[]; let total404=0, totalHalaman=0;
  p.on("pageerror",e=>err.push("JS:"+e.message));
  p.on("response",r=>{ if(r.status()>=400){ err.push("HTTP"+r.status()+" "+r.url().replace(BASE,"")); total404++; } });
  await p.goto(BASE+"/story.html",{waitUntil:"load"});
  await p.waitForTimeout(900);

  const judul = await p.evaluate(()=>[...document.querySelectorAll("#grid > *")]
      .map(e=>{const b=e.querySelector(".isi b"); return b?b.textContent.trim():null;}).filter(Boolean));
  console.log("Cerita di rak:", judul.length);

  let semuaSempurna=0;
  for (const j of judul){
    await p.evaluate(()=>{ document.getElementById("keRak").click(); });
    await p.waitForTimeout(700);
    await p.evaluate(t=>{
      const kartu=[...document.querySelectorAll("#grid > *")];
      const i=kartu.findIndex(e=>{const b=e.querySelector(".isi b");return b&&b.textContent.trim()===t;});
      if(i>=0) kartu[i].click();
    }, j);
    await p.waitForTimeout(1500);
    // lewati sampul (halaman 0 tidak punya .kaki)
    await p.evaluate(()=>document.getElementById("btnNext").click());
    for(let t=0;t<40;t++){
      await p.waitForTimeout(150);
      if(await p.evaluate(()=>!!document.querySelector(".kaki"))) break;
    }
    let n=0, cadangan=0, max=0; const dilihat=new Set();
    for(let i=0;i<16;i++){
      // baca dengan percobaan ulang: gambar latar dipasang setelah animasi masuk
      let info=null;
      for(let t=0;t<14;t++){
        info = await p.evaluate(()=>{
          const f=document.querySelector(".lembar .foto");
          const k=document.querySelector(".kaki");
          const m=f?(f.style.backgroundImage||"").match(/halaman\/([^'")]+)/):null;
          return {gambar:m?m[1]:null, kaki:k?k.innerText.replace(/\n/g," "):""};
        });
        if(info && info.gambar) break;
        await p.waitForTimeout(160);
      }
      if(!info || !info.kaki) break;
      const nomor=(info.kaki.match(/Halaman (\d+) \/ (\d+)/)||[]);
      if(nomor.length){
        max=+nomor[2];
        const no=+nomor[1];
        if(!dilihat.has(no)){              // abaikan pembacaan ganda saat animasi
          dilihat.add(no);
          if(info.gambar) n++; else cadangan++;
        }
      }
      if(nomor.length && +nomor[1]===max) break;
      const lama=(info.kaki.match(/Halaman (\d+)/)||[])[1];
      await p.evaluate(()=>document.getElementById("btnNext").click());
      for(let t=0;t<40;t++){
        await p.waitForTimeout(140);
        const kini=await p.evaluate(()=>{const k=document.querySelector(".kaki");return k?k.innerText:"";});
        const nn=(kini.match(/Halaman (\d+)/)||[])[1];
        if(nn && nn!==lama) break;
      }
    }
    totalHalaman+=n;
    const ok = cadangan===0 && n===max;
    if(ok) semuaSempurna++;
    console.log(`${ok?"✓":"✗"} ${j.padEnd(28)} ${n}/${max} bergambar${cadangan?` · ${cadangan} cadangan`:""}`);
  }
  console.log(`\nRINGKASAN: ${semuaSempurna}/${judul.length} cerita bergambar penuh · ${totalHalaman} halaman dimuat · HTTP gagal: ${total404}`);
  console.log("GALAT:", err.length?err.slice(0,5).join("\n"):"0");
  await p.screenshot({path:"shots/web/cerita-final.png"});
  await b.close();
})();
