// ui/comments.js
import { $, on } from '../bus.js';
export function initCommentsUI(){
  const list=$('comments-log');
  on('comments:message',({detail:{author,text}})=>{
    const li=document.createElement('li'); li.textContent=`${author}: ${text}`;
    list.prepend(li); while(list.children.length>200) list.removeChild(list.lastChild);
  });
}
