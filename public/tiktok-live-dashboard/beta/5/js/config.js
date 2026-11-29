

// Extended settings save: debug + overlayAvatar + widget A/B
(function(){
  const btn = document.getElementById('btn-save');
  if(!btn) return;
  btn.addEventListener('click', ()=>{
    const p = new URLSearchParams(location.search);
    const dbg = document.getElementById('debug-global');
    if(dbg) p.set('debug', dbg.checked ? '1' : '0');
    const oa = document.getElementById('overlay-avatar');
    if(oa) p.set('overlayAvatar', oa.checked ? '1' : '0');
    const wa = document.getElementById('widgetA-type');
    const wb = document.getElementById('widgetB-type');
    if(wa) p.set('widgetA', wa.value);
    if(wb) p.set('widgetB', wb.value);
    const url = location.pathname + '?' + p.toString();
    history.replaceState(null, '', url);
  });
})();
