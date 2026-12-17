/* Collapse optional footer information, never exercise/navigation controls. */
(function(){
 'use strict';
 const selector='.home-links,.practice-footer,.language-foot,[data-hc-auto-footer]';
 const mounted=new WeakSet();
 const idle=Math.max(150,Number(window.HC_FOOTER_IDLE_MS)||6000);
 function mount(panel){
  if(mounted.has(panel)||panel.closest('.hc-auto-footer'))return;
  mounted.add(panel);
  const shell=document.createElement('details'),toggle=document.createElement('summary');
  shell.className='hc-auto-footer';toggle.textContent='⋯';
  toggle.setAttribute('aria-label','Informasi dan pengaturan tambahan');toggle.title='Informasi dan pengaturan tambahan';
  if(panel.style.position==='fixed'){
   shell.style.cssText=panel.style.cssText;shell.classList.add('hc-auto-footer-floating');
   panel.style.position='static';panel.style.right='';panel.style.bottom='';panel.style.zIndex='';
  }
  panel.parentNode.insertBefore(shell,panel);shell.append(toggle,panel);panel.classList.add('hc-auto-footer-panel');
  let timer;
  function schedule(){clearTimeout(timer);if(shell.open)timer=setTimeout(()=>{if(panel.contains(document.activeElement))schedule();else shell.open=false;},idle);}
  shell.addEventListener('toggle',schedule);
  shell.addEventListener('pointerdown',schedule,{passive:true});
  shell.addEventListener('keydown',event=>{if(event.key==='Escape'){shell.open=false;toggle.focus();}else schedule();});
  shell.addEventListener('focusin',schedule);
  document.addEventListener('pointerdown',event=>{if(shell.open&&!shell.contains(event.target))shell.open=false;},{passive:true});
 }
 function scan(){document.querySelectorAll(selector).forEach(mount);}
 function start(){scan();if(typeof MutationObserver==='function')new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes){if(node.nodeType!==1)continue;if(node.matches(selector))mount(node);node.querySelectorAll(selector).forEach(mount);}}).observe(document.body,{childList:true,subtree:true});}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
