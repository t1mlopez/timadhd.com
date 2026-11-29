// ui/questions.js
import { $, on, emit } from '../bus.js';
import { Store } from '../store.js';

export function initQuestionsUI(){
  function key(e){
    const n=document.getElementById('questions').children.length;
    if(!n) return;
    if(e.key==='ArrowDown'){ e.preventDefault(); Store.move(+1); }
    else if(e.key==='ArrowUp'){ e.preventDefault(); Store.move(-1); }
    else if(e.key==='Enter'||e.key===' '||e.code==='Space'){ e.preventDefault(); const focused=document.querySelector('#questions li.focused'); const idx=focused?Number(focused.dataset.idx):0; Store.select(idx); emit('user:manual-select',{}); }
    else if(e.key==='Escape'){ const cur=Store.getSelected(); if(cur){ const selectedIndex=[...document.querySelectorAll('#questions li')].findIndex(li=>li.classList.contains('selected')); Store.select(selectedIndex); } }
  }
  window.addEventListener('keydown',key);
}
