// ui/toolbar.js
import { $, on } from '../bus.js';
import { Config } from '../config.js';
import { applyWS } from '../ws.js';

export function initToolbar(){
  const dbg=$('badge-debug'), qm=$('questions-meta');
  on('config:changed',({detail:{config:c}})=>{
    dbg.style.display=c.debug?'inline-block':'none';
    Config.applyThemeLayout(c);
    applyWS(c);
  });
  on('ws:status',({detail:d})=>{
    if(d.channel==='questions'){
      if(d.status==='connecting') qm.textContent=`Connecting: ${d.url||''}`;
      else if(d.status==='open') qm.textContent=`Connected: ${d.url||''}`;
      else if(d.status==='reconnect') qm.textContent=`Reconnecting in ${Math.round((d.in||0)/1000)}s`;
      else if(d.status==='closed') qm.textContent='Questions: Closed';
      else if(d.status==='error') qm.textContent='Questions: Error';
    }
  });
}
