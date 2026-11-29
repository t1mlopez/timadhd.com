// ui/overlayPreview.js
import { $, on } from '../bus.js';
import { sendOverlay } from '../ws.js';
import { Config } from '../config.js';

export function initOverlayPreview(){
  const cur=$('overlay-current'), log=$('overlay-log');
  on('selection:changed',({detail:{item,last}})=>{
    cur.textContent=item?`${item.author||''} — ${item.text}`:'(no active selection)';
    const cfg=Config.read();
    if(cfg.overlay){
      if(item){
        const idx=[...document.querySelectorAll('#questions li')].findIndex(li=>li.classList.contains('selected'));
        const payload={ id: idx>=0?('q-'+idx):('q-'+Date.now()), idx, author:item.author, text:item.text, ts: Date.now() };
        sendOverlay('select', payload);
        logLine(`[overlay] select #${idx>=0?String(idx+1):'?'} — ${item.text}`);
      } else {
        sendOverlay('clear', {clear:true,last});
        logLine('[overlay] clear');
      }
    } else {
      logLine('[overlay] Preview only');
    }
  });
  function logLine(s){ const li=document.createElement('li'); li.textContent=s; log.prepend(li); while(log.children.length>200) log.removeChild(log.lastChild); }
}
