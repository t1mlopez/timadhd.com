// ui/recentGifts.js
import { $, on, escapeHtml } from '../bus.js';
export function initRecentGifts(){

  const list = $('recent-gifts');
  if(!list) return;
  const registry = new Map(); // id -> {li, t1, t2}
  let seq = 0;
  const nowStr = () => new Date().toLocaleTimeString();
  function add(user, coins){
    const id = 'g'+Date.now()+'-'+(++seq);
    const li = document.createElement('li');
    li.className = 'gift-item fresh';
    li.dataset.id = id;
    li.innerHTML = `<div class="gift-row"><span class="gift-user">${escapeHtml(user)}</span><span class="gift-coins">+${Number(coins)||0}</span></div><div class="gift-timestamp">${nowStr()}</div>`;
    li.addEventListener('click', ()=>ack(id,true));
    list.prepend(li);
    while(list.children.length>200) list.removeChild(list.lastChild);
    const t1 = setTimeout(()=>{ li.classList.remove('fresh'); li.classList.add('warn'); }, 10000);
    const t2 = setTimeout(()=>{ li.classList.remove('warn'); li.classList.add('stale'); }, 30000);
    registry.set(id,{li,t1,t2});
  }
  function ack(id, remove=false){
    const it = registry.get(id);
    if(!it) return;
    clearTimeout(it.t1); clearTimeout(it.t2);
    const li = it.li;
    registry.delete(id);
    if(remove){ li.remove(); }
    else { li.classList.remove('fresh','warn','stale'); li.classList.add('ack'); }
  }
  on('gifts:update',({detail:{user,coins}})=>{ add(user, coins); });
  const clearBtn = document.getElementById('btn-clear-gifts');
  if(clearBtn){ clearBtn.addEventListener('click', ()=>{
    // cancel timers and remove all nodes
    for(const [id,it] of registry.entries()){ try{ clearTimeout(it.t1); clearTimeout(it.t2); }catch(_){} }
    registry.clear();
    list.innerHTML='';
  }); }
}
