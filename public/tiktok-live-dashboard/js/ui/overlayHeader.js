// ui/overlayHeader.js
import { $, on } from '../bus.js';
export function initOverlayHeader(){
  const a=$('ov-author'), t=$('ov-text');
  if(!a||!t) return;
  on('selection:changed',({detail:{item}})=>{
    a.textContent=item?.author||''; t.textContent=item?.text||'';
  });
}
