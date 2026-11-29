// bus.js - shared event bus & helpers
export const Bus = new EventTarget();
export const on = (t,fn)=>Bus.addEventListener(t,fn);
export const off = (t,fn)=>Bus.removeEventListener(t,fn);
export const emit = (t,detail)=>Bus.dispatchEvent(new CustomEvent(t,{detail}));
export const $ = (id)=>document.getElementById(id);
export const escapeHtml = (s)=>String(s??'').replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[m]));
export const truthy=(v)=>{const s=String(v||'').trim().toLowerCase();return s==='1'||s==='yes'||s==='on'||s==='true'||s.startsWith('true')||s==='truel';};
export const validHex=(v,fb)=>{if(!v)return fb;v=String(v).trim();return /^#?[0-9a-fA-F]{6}$/.test(v)?(v[0]==='#'?v:'#'+v):fb;};
export const rgba=(hex,a)=>{hex=validHex(hex,null);if(!hex)return null;const r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);return`rgba(${r},${g},${b},${a})`;};
export const px=(v,fb)=>{const n=parseInt(String(v||'').trim(),10);return Number.isFinite(n)&&n>240?n:fb;};
export const pc=(v,fb)=>{const n=parseInt(String(v||'').trim(),10);if(!Number.isFinite(n))return fb;return Math.min(100,Math.max(10,n));};
