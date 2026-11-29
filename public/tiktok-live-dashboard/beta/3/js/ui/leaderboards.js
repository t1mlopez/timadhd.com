// ui/leaderboards.js
import { $, on, escapeHtml } from '../bus.js';
export function initLeaderboards(){
  const giftsList=$('gifts-list'), likersList=$('likers-list');
  const gifts=new Map(), likes=new Map();
  function paint(map,el){
    const arr=[...map.entries()].sort((a,b)=>b[1]-a[1]).slice(0,10);
    el.innerHTML = arr.length ? arr.map(([u,v],i)=>`<li><span class='lb-rank'>${String(i+1).padStart(2,'0')}</span><span class='lb-name'>${escapeHtml(u)}</span><span class='lb-val'>${v}</span></li>`).join('') : '';
  }
  on('gifts:update',({detail:{user,coins}})=>{ gifts.set(user,(gifts.get(user)||0)+Number(coins||0)); paint(gifts,giftsList); });
  on('likes:update',({detail:{user,count}})=>{ likes.set(user,(likes.get(user)||0)+Number(count||1)); paint(likes,likersList); });
}
