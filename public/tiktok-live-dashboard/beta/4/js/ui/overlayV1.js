// ui/overlayV1.js - match v1 overlay and sync via localStorage + BroadcastChannel
const box = document.getElementById('overlay-box');
const pfp = document.getElementById('ov-pfp');
const label = document.getElementById('ov-label');
const comment = document.getElementById('ov-comment');

export function renderOverlay(o){
  if(!o || !o.text){ if(box) box.style.display='none'; return; }
  if(box) box.style.display='flex';
  if(label) label.textContent = `${o.author||''} commented:`.trim();
  if(comment) comment.textContent = o.text ? `"${o.text}"` : '';
  if(pfp){
    if(o.profilePictureUrl){ pfp.src = o.profilePictureUrl; pfp.style.display='block'; }
    else { pfp.removeAttribute('src'); pfp.style.display='none'; }
  }
}

let bc;
try{ bc = new BroadcastChannel('tiktok-overlay'); }catch{}
export function setOverlayState(o){
  try{ localStorage.setItem('currentOverlay', JSON.stringify(o||null)); }catch{}
  try{ if(bc) bc.postMessage(o||null); }catch{}
  renderOverlay(o);
}

function currentFromDOM(){
  const sel = document.querySelector('#questions li.selected');
  if(!sel) return null;
  const author = sel.querySelector('.q-author')?.textContent?.trim() || '';
  const text = sel.querySelector('.q-text')?.textContent?.trim() || sel.textContent?.trim() || '';
  const img = sel.querySelector('.avatar-img, img')?.getAttribute('src') || '';
  return { author, text, profilePictureUrl: img };
}

function syncFromDOM(){
  const o = currentFromDOM();
  setOverlayState(o);
}

const list = document.getElementById('questions');
if(list){
  const mo = new MutationObserver(()=>syncFromDOM());
  mo.observe(list, { attributes: true, childList: true, subtree: true, attributeFilter: ['class'] });
  list.addEventListener('click', ()=>setTimeout(syncFromDOM, 0), true);
}

setInterval(()=>{
  const o = currentFromDOM();
  renderOverlay(o||null);
}, 800);

window.overlayV1 = { setOverlayState, renderOverlay };
