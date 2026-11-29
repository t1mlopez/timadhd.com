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
    li.addEventListener('click', ()=>ack(id));
    list.prepend(li);
    while(list.children.length>200) list.removeChild(list.lastChild);
    const t1 = setTimeout(()=>{ li.classList.remove('fresh'); li.classList.add('warn'); }, 10000);
    const t2 = setTimeout(()=>{ li.classList.remove('warn'); li.classList.add('stale'); }, 30000);
    registry.set(id,{li,t1,t2});
  }
  function ack(id){
    const it = registry.get(id);
    if(!it) return;
    clearTimeout(it.t1); clearTimeout(it.t2);
    it.li.classList.remove('fresh','warn','stale');
    it.li.classList.add('ack');
    registry.delete(id);
  }
  on('gifts:update',({detail:{user,coins}})=>{ add(user, coins); });
}
