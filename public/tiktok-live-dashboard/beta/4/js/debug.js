// debug.js - simulators
import { emit, on } from './bus.js';
import { Store } from './store.js';

export function initDebug(){
  const names=['alpha','beta','gamma','delta','fan','coder','anon','viewer'];
  const qs=['How do you pick questions?','What camera are you using?','How do overlays work?','Can you demo the new feature?','Any tips for new creators?'];
  let qT=null,cT=null;

  function startQ(){ stopQ(); qT=setInterval(()=>{ const a=names[Math.random()*names.length|0]+(Math.random()*100|0); const t=qs[Math.random()*qs.length|0]; Store.add({author:a,text:t}); },2000);}
  function stopQ(){ if(qT){clearInterval(qT); qT=null;} }
  function startC(){ stopC(); const lines=['Nice!','Lol','👍','🔥','👏','What link?']; cT=setInterval(()=>{ const a=names[Math.random()*names.length|0]; emit('comments:message',{author,a,text:lines[Math.random()*lines.length|0]}); },1500);}
  function stopC(){ if(cT){clearInterval(cT); cT=null;} }
    
  

  on('config:changed',({detail:{config:c}})=>{
    if(c.debug){ startQ(); startC(); } else { stopQ(); if(!c.debugc) stopC(); }
    if(c.debugc && !c.debug){ startC(); }
  });
}
