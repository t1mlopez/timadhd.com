// store.js - questions store + rendering
import { $, emit, escapeHtml } from './bus.js';
import { Config } from './config.js';

let questions=[]; let selected=-1; let focus=-1;

function set(items){
  questions=(items||[]).map(q=>({author:q.author||'', text:q.text||q.body||q.title||String(q)}));
  emit('questions:set',{items:questions.slice()}); render();
}
function add(item){
  questions.push({author:item.author||'', text:item.text||item.body||item.title||String(item)});
  if(questions.length>200) questions.shift();
  emit('questions:append',{item:questions[questions.length-1]});
  render();
}
function select(idx){
  if(idx===selected){
    const prev=questions[idx]; selected=-1; render(true);
    emit('selection:changed',{selectedIndex:-1,item:null,last:prev}); return;
  }
  selected=idx; render(); emit('selection:changed',{selectedIndex:idx,item:questions[idx]});
}
function move(delta){
  const n=questions.length; if(!n) return;
  focus=Math.max(0,Math.min(n-1, (focus<0?0:focus+delta)));
  scrollIntoView(focus); render();
}
function scrollIntoView(i){
  const li=document.querySelector(`[data-idx="${i}"]`); if(li) li.scrollIntoView({block:'nearest'});
}
function render(unselectFlash){
  const ul=$('questions'); ul.innerHTML='';
  questions.forEach((q,i)=>{
    const li=document.createElement('li'); li.dataset.idx=i; li.tabIndex=0;
    const showAv = !!Config.read().avatars;
const a = (q.author||'').trim();
const initial = (a||'?').charAt(0).toUpperCase();
const avatar = q.avatar||q.photo||q.pic||'';
const avatarHtml = showAv ? (avatar ? `<span class="avatar"><img class="avatar-img" src="${escapeHtml(avatar)}" alt="${escapeHtml(a)}"/></span>` : `<span class="avatar" aria-hidden="true">${escapeHtml(initial)}</span>`) : '';
li.innerHTML = `<div class="q-author" title="${escapeHtml(q.author)}">${avatarHtml}<span class="name">${escapeHtml(q.author)}</span></div><div class="q-text" title="${escapeHtml(q.text)}">${escapeHtml(q.text)}</div><div class="q-idx">${String(i+1).padStart(2,'0')}</div>`;
    if(i===selected) li.classList.add('selected');
    if(i===focus) li.classList.add('focused');
    li.addEventListener('mousedown',()=>{ focus=i; render(); });
    li.addEventListener('click',(e)=>{ select(Number(e.currentTarget.dataset.idx)); emit('user:manual-select',{}); });
    ul.appendChild(li);
  });
  if(selected<0 && unselectFlash && typeof focus==='number'){
    const li=document.querySelector(`[data-idx="${focus}"]`);
    if(li){ li.classList.add('unselected-flash'); setTimeout(()=>li.classList.remove('unselected-flash'),600); }
  }
  const info=$('selection-info');
  info.textContent= selected>=0?`Selected: ${questions[selected]?.text||''}`:'No question selected';
}
function getSelected(){ return selected>=0?questions[selected]:null; }

export const Store = { set, add, select, move, getSelected };
