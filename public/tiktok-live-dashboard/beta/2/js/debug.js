// debug.js - simulators
import { emit, on } from './bus.js';
import { Store } from './store.js';

export function initDebug(){
  const names=['alpha','beta','gamma','delta','fan','coder','anon','viewer'];
  const qs=['How do you pick questions?','What camera are you using?','How do overlays work?','Can you demo the new feature?','Any tips for new creators?'];
  let qT=null,cT=null,sT=null; let pauseUntil=0;

  function startQ(){ stopQ(); qT=setInterval(()=>{ const a=names[Math.random()*names.length|0]+(Math.random()*100|0); const t=qs[Math.random()*qs.length|0]; Store.add({author:a,text:t}); },2000);}
  function stopQ(){ if(qT){clearInterval(qT); qT=null;} }
  function startC(){ stopC(); const lines=['Nice!','Lol','👍','🔥','👏','What link?']; cT=setInterval(()=>{ const a=names[Math.random()*names.length|0]; emit('comments:message',{author:a,text:lines[Math.random()*lines.length|0]}); if(Math.random()<0.3) emit('likes:update',{user:a,count:1+((Math.random()*5)|0)}); if(Math.random()<0.15) emit('gifts:update',{user:a,coins:1+((Math.random()*25)|0)}); },1500);}
  function stopC(){ if(cT){clearInterval(cT); cT=null;} }
  function startSel(){ stopSel(); sT=setInterval(()=>{ const ul=document.getElementById('questions'); const n=ul?ul.children.length:0; if(n && Date.now()>=pauseUntil){ Store.select(n-1); } },5000);}
  function stopSel(){ if(sT){clearInterval(sT); sT=null;} }

  on('user:manual-select',()=>{ pauseUntil = Date.now()+10000; });

  on('config:changed',({detail:{config:c}})=>{
    if(c.debug){ startQ(); startC(); startSel(); } else { stopQ(); stopSel(); if(!c.debugc) stopC(); }
    if(c.debugc && !c.debug){ startC(); }
  });
}
