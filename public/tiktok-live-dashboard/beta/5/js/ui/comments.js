import { on } from '../core/bus.js';
import { EventTypes } from '../core/schema.js';

export function mountComments(){
  const list = document.getElementById('comments-log');
  if(!list) return;
  on(EventTypes.COMMENT, ({detail})=>{
    const li = document.createElement('li');
    const u = detail.user || detail.author || 'Anon';
    const t = detail.text || detail.message || '';
    li.textContent = `${u}: ${t}`;
    list.appendChild(li);
    const sc = list.parentElement || list;
    requestAnimationFrame(()=>{ sc.scrollTop = sc.scrollHeight; });
    while(list.children.length>200) list.removeChild(list.firstChild);
  });
}
