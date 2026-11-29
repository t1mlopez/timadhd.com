import { on } from '../core/bus.js';
import { EventTypes } from '../core/schema.js';

const box = document.getElementById('overlay-box');
const pfp = document.getElementById('ov-pfp');
const label = document.getElementById('ov-label');
const comment = document.getElementById('ov-comment');

let bc = null;
try{ bc = new BroadcastChannel('tiktok-overlay'); }catch{}

export function initOverlayBus(){
  if(!bc) return;
  bc.onmessage = (e)=> renderOverlay(e.data);
}

export function setOverlayState(o){
  try{ localStorage.setItem('currentOverlay', JSON.stringify(o||null)); }catch{}
  if(bc) bc.postMessage(o||null);
}

export function renderOverlay(o){
  // Box is always visible: when null/empty, show chroma fill only (hide inner content)
  if(!o || !o.text){
    box.style.display = 'block';
    label.textContent = '';
    comment.textContent = '';
    pfp.style.display = 'none';
    pfp.src = '';
    return;
  }
  // Populate v1 style
  label.textContent = `${o.author||'Anon'} commented:`;
  comment.textContent = `"${o.text}"`;
  const showAvatar = (localStorage.getItem('overlayAvatar')==='1');
  if(showAvatar && o.profilePictureUrl){
    pfp.style.display='block';
    pfp.src = o.profilePictureUrl;
  }else{
    pfp.style.display='none';
    pfp.src='';
  }
  box.style.display = 'block';
}

// (Optional) also accept bus events if someone emits them directly
on(EventTypes.OVERLAY_SELECT, ({detail})=>renderOverlay(detail));
on(EventTypes.OVERLAY_CLEAR, ()=>renderOverlay(null));
