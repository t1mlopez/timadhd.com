// Boot the dashboard: wire settings, debug, feeds, overlay, chat.
import { on, emit } from './core/bus.js';
import { EventTypes } from './core/schema.js';
import { startUnifiedDebug, stopUnifiedDebug } from './debug/unifiedDebug.js';
import { mountFeed } from './ui/feedWidget.js';
import { renderOverlay, setOverlayState, initOverlayBus } from './ui/overlayV1.js';
import './config.js'; // Save handler for settings

const $ = s => document.querySelector(s);
const params = new URLSearchParams(location.search);

// --- Settings modal open/close
(function modal(){
  const open = $('#btn-settings'), close = $('#btn-close'), bd = $('#backdrop');
  if(open) open.addEventListener('click', ()=>bd.classList.add('show'));
  if(close) close.addEventListener('click', ()=>bd.classList.remove('show'));
  // Refresh button simply reloads (state is in URL)
  const ref = $('#btn-refresh'); if(ref) ref.addEventListener('click', ()=>location.reload());
})();

// --- Reflect URL params into modal defaults
(function reflect(){
  const dbg = params.get('debug') === '1';
  $('#debug-global') && ($('#debug-global').checked = dbg);
  if(dbg) $('#badge-debug')?.style?.setProperty('display','inline-block');

  const overlayAvatar = params.get('overlayAvatar') === '1';
  $('#overlay-avatar') && ($('#overlay-avatar').checked = overlayAvatar);
  localStorage.setItem('overlayAvatar', overlayAvatar ? '1' : '0');

  const wA = params.get('widgetA') || 'gifts:update';
  const wB = params.get('widgetB') || 'mod:update';
  $('#widgetA-type') && ($('#widgetA-type').value = wA);
  $('#widgetB-type') && ($('#widgetB-type').value = wB);
})();

// --- Start/stop unified debug (single global switch)
(function debug(){
  const dbg = params.get('debug') === '1';
  if(dbg) startUnifiedDebug(); else stopUnifiedDebug();
})();

// --- Mount Widget A and B feeds
(function widgets(){
  const typeA = $('#widgetA-type')?.value || 'gifts:update';
  const typeB = $('#widgetB-type')?.value || 'mod:update';
  mountFeed($('#widgetA'), typeA);
  mountFeed($('#widgetB'), typeB);
})();

// --- Overlay: listen to select/clear events and render; keep always-visible frame
(function overlay(){
  initOverlayBus(); // sets up BroadcastChannel listeners inside overlayV1

  on(EventTypes.OVERLAY_SELECT, ({detail})=>{
    setOverlayState(detail);       // persist + broadcast
    renderOverlay(detail);         // update in-page overlay
    logOverlay('SELECT', detail);
  });
  on(EventTypes.OVERLAY_CLEAR, ()=>{
    setOverlayState(null);
    renderOverlay(null);
    logOverlay('CLEAR', {});
  });

  // Always render whatever is in localStorage on boot (so empty shows chroma)
  try{ renderOverlay(JSON.parse(localStorage.getItem('currentOverlay'))); }catch{ renderOverlay(null); }
})();

// --- Chat (comments)
import { mountComments } from './ui/comments.js';
mountComments();

// --- Overlay log UI helper
function logOverlay(kind, data){
  const ul = $('#overlay-log'); if(!ul) return;
  const li = document.createElement('li');
  if(kind==='SELECT'){
    li.textContent = `${data.author||'Anon'}: "${data.text||''}"`;
  }else{
    li.textContent = 'Overlay cleared';
  }
  ul.prepend(li);
  while(ul.children.length>200) ul.removeChild(ul.lastChild);
}
