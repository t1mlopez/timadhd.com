// js/core/bus.js
const listeners = new Map(); // type -> Set<fn>

export function on(type, fn){
  if(!listeners.has(type)) listeners.set(type, new Set());
  listeners.get(type).add(fn);
  return () => off(type, fn);
}
export function off(type, fn){
  const set = listeners.get(type);
  if(set) set.delete(fn);
}
export function emit(type, payload){
  const set = listeners.get(type);
  if(!set) return;
  for(const fn of set) {
    try { fn({ type, detail: payload }); } catch(e){ console.error('[bus]', e); }
  }
}

// Helper: emit many types (for unified debug/ingest)
export function dispatch(evt){
  if(!evt || !evt.type) return;
  emit(evt.type, evt.payload || evt.detail || evt.data || {});
}
