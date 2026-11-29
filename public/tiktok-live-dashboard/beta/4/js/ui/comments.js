// ui/comments.js
import { $, on } from '../bus.js';
export function initCommentsUI(){
  const list=$('comments-log');
  on('comments:message',({detail:{author,text}})=>{
    const li=document.createElement('li'); li.textContent=`${author}: ${text}`;
    list.appendChild(li);
    const sc = list.parentElement || list;
    requestAnimationFrame(() => { sc.scrollTop = sc.scrollHeight; });
    while(list.children.length>200) list.removeChild(list.firstChild);
  });
}
