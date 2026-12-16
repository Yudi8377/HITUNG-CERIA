/* Layout responds to available WebView space, not device labels or UA strings.
 * Never scales canvases with CSS transforms: touch coordinates remain accurate. */
(function(){
  'use strict';
  const root=document.documentElement;
  const page=(location.pathname.split('/').pop()||'index.html').replace('.html','');
  root.dataset.page=page;
  let frame=0,previous='';
  function measure(){
    frame=0;
    const viewport=window.visualViewport;
    const height=Math.round(viewport?viewport.height:window.innerHeight);
    const width=Math.round(viewport?viewport.width:window.innerWidth);
    const signature=width+'x'+height;
    root.style.setProperty('--app-height',height+'px');
    root.style.setProperty('--app-width',width+'px');
    root.dataset.layout=width<600?'compact':width<1024?'medium':'wide';
    root.dataset.orientation=width>height?'landscape':'portrait';
    const bar=document.querySelector('body > .bar');
    if(bar)root.style.setProperty('--bar-height',Math.ceil(bar.getBoundingClientRect().height)+'px');
    if(signature!==previous){previous=signature;if(typeof window.CustomEvent==='function')window.dispatchEvent(new window.CustomEvent('hc:viewport',{detail:{width,height}}));}
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(measure);}
  window.addEventListener('resize',schedule,{passive:true});
  window.addEventListener('orientationchange',schedule,{passive:true});
  if(window.visualViewport){window.visualViewport.addEventListener('resize',schedule,{passive:true});}
  function start(){measure();if(window.ResizeObserver){const bar=document.querySelector('body > .bar');if(bar)new ResizeObserver(schedule).observe(bar);}if(document.fonts)document.fonts.ready.then(schedule);}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
