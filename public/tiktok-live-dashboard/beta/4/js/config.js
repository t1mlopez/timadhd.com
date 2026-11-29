// config.js - URL-as-source-of-truth settings + modal
import { $, emit, on, rgba, validHex, truthy, px, pc } from './bus.js';

const els = {
  qws: $('api-qws'), cws: $('api-cws'), ows: $('api-ows'), oroom: $('api-oroom'), overlayEnable: $('overlay-enable'),
  url: $('ws-url'), room: $('ws-room'), token: $('ws-token'),
  lineHeight: $('line-height'), fontSize: $('font-size'), dashWidth: $('dash-width'), chatHeight: $('chat-height'), feedHeight: $('feed-height'),
  overlayWidth: $('overlay-width'), keyColor: $('key-color'), keyHex: $('key-hex'),
  cUser: $('c-username'), cComment: $('c-comment'), cBg: $('c-bg'), cSel: $('c-selector'), cAct: $('c-active'), cComp: $('c-complete'),
  debugQ: $('debug-beta'), debugC: $('debug-comments'),
  avatars: $('opt-avatars'),
  open: $('btn-settings'), close: $('btn-close'), save: $('btn-save'), copy: $('btn-copy'), refresh: $('btn-refresh'), backdrop: $('backdrop')
};

const params=()=>new URLSearchParams(location.search);

function read(){
  const p=params(); return {
    qws:p.get('qws')||'', cws:p.get('cws')||'', ows:p.get('ows')||'', oroom:p.get('oroom')||'overlay', overlay:truthy(p.get('overlay')),
    ws:p.get('ws')||'ws://localhost:8080', room:p.get('room')||'default', token:p.get('token')||'',
    lh:p.get('lh')||'1.5', fs:p.get('fs')||'14', dw:px(p.get('dw'),520), ch:px(p.get('ch'),320), fh:pc(p.get('fh'),78), ow:px(p.get('ow'),420), key:(p.get('key')||'green'), keyhex:validHex(p.get('keyhex'),''),
    userc:validHex(p.get('userc'),'#9aa7b4'), commentc:validHex(p.get('commentc'),'#e6eaf2'), bgc:validHex(p.get('bgc'),'#0b0e13'),
    selectc:validHex(p.get('selectc'),'#7aa2ff'), activec:validHex(p.get('activec'),'#ff4757'), completec:validHex(p.get('completec'),'#32d583'),
    debug:truthy(p.get('debug')), debugc:truthy(p.get('debugc')), avatars:truthy(p.get('avatars'))
  };
}

function write(cfg){
  const p=new URLSearchParams();
  p.set('qws',cfg.qws||''); p.set('cws',cfg.cws||''); p.set('ows',cfg.ows||''); p.set('oroom',cfg.oroom||'overlay'); p.set('overlay',cfg.overlay?'true':'false');
  p.set('ws',cfg.ws||'ws://localhost:8080'); p.set('room',cfg.room||'default'); p.set('token',cfg.token||'');
  p.set('lh',cfg.lh||'1.5'); p.set('fs',cfg.fs||'14'); p.set('dw',String(px(cfg.dw,520))); p.set('ch',String(px(cfg.ch,320))); p.set('fh',String(pc(cfg.fh,78)));
  p.set('ow', String(px(cfg.ow,420)));
  p.set('key', cfg.key||'green');
  p.set('keyhex', cfg.keyhex||'');
  p.set('userc',cfg.userc); p.set('commentc',cfg.commentc); p.set('bgc',cfg.bgc); p.set('selectc',cfg.selectc); p.set('activec',cfg.activec); p.set('completec',cfg.completec);
  p.set('debug',cfg.debug?'true':'false'); p.set('debugc',cfg.debugc?'true':'false'); p.set('avatars',cfg.avatars?'true':'false');
  history.replaceState(null,'',location.pathname+'?'+p.toString());
}

function hydrate(){
  const c=read(), e=els;
  e.qws.value=c.qws; e.cws.value=c.cws; e.ows.value=c.ows; e.oroom.value=c.oroom; e.overlayEnable.checked=c.overlay;
  e.url.value=c.ws; e.room.value=c.room; e.token.value=c.token;
  e.lineHeight.value=c.lh; e.fontSize.value=c.fs; e.dashWidth.value=String(c.dw); e.chatHeight.value=String(c.ch); e.feedHeight.value=String(c.fh); e.overlayWidth.value=String(c.ow); e.keyColor.value=c.key; e.keyHex.value=c.keyhex||'';
  e.cUser.value=c.userc; e.cComment.value=c.commentc; e.cBg.value=c.bgc; e.cSel.value=c.selectc; e.cAct.value=c.activec; e.cComp.value=c.completec;
  e.debugQ.checked=c.debug; e.debugC.checked=c.debugc; e.avatars.checked=!!c.avatars;
  return c;
}

function applyThemeLayout(c){
  document.documentElement.style.setProperty('--c-username', c.userc);
  document.documentElement.style.setProperty('--c-comment',  c.commentc);
  document.documentElement.style.setProperty('--bg', c.bgc);
  document.documentElement.style.setProperty('--focus-blue', rgba(c.selectc,.12)||'rgba(122,162,255,.12)');
  document.documentElement.style.setProperty('--sel-red', rgba(c.activec,.20)||'rgba(255,71,87,.20)');
  document.documentElement.style.setProperty('--unsel-green', rgba(c.completec,.22)||'rgba(50,213,131,.22)');
  document.getElementById('questions').style.lineHeight=c.lh;
  document.getElementById('questions').style.fontSize=c.fs+'px';
  document.documentElement.style.setProperty('--dash-w', c.dw+'px');
  document.documentElement.style.setProperty('--chat-h', c.ch+'px');
  document.documentElement.style.setProperty('--overlay-w', (c.ow||420)+'px');
  const _key = (c.keyhex && c.keyhex.length) ? c.keyhex : ((String(c.key||'green').toLowerCase()==='blue') ? '#0000ff' : '#00ff00');
  document.documentElement.style.setProperty('--key-color', _key);
}

function open(){ hydrate(); els.backdrop.classList.add('show'); els.backdrop.setAttribute('aria-hidden','false'); }
function close(){ els.backdrop.classList.remove('show'); els.backdrop.setAttribute('aria-hidden','true'); }
function save(){
  const c={
    qws:els.qws.value, cws:els.cws.value, ows:els.ows.value, oroom:els.oroom.value, overlay:els.overlayEnable.checked,
    ws:els.url.value, room:els.room.value, token:els.token.value,
    lh:els.lineHeight.value, fs:els.fontSize.value, dw:els.dashWidth.value, ch:els.chatHeight.value, fh:els.feedHeight.value, ow:els.overlayWidth.value,
    userc:els.cUser.value, commentc:els.cComment.value, bgc:els.cBg.value, selectc:els.cSel.value, activec:els.cAct.value, completec:els.cComp.value,
    key:els.keyColor.value, keyhex:els.keyHex.value,
    debug:els.debugQ.checked, debugc:els.debugC.checked, avatars:els.avatars.checked
  };
  write(c); emit('config:changed',{config:c}); return c;
}
function initDefaultsIfEmpty(){
  if(!location.search){
    const c={
      qws:'', cws:'', ows:'', oroom:'overlay', overlay:false,
      ws:'ws://localhost:8080', room:'default', token:'',
      lh:'1.5', fs:'14', dw:520, ch:320, fh:78, ow:420,
      userc:'#9aa7b4', commentc:'#e6eaf2', bgc:'#0b0e13', selectc:'#7aa2ff', activec:'#ff4757', completec:'#32d583',
      debug:false, debugc:false, key:'green', keyhex:''
    }; write(c);
  }
}
function wire(){
  els.open.addEventListener('click',open);
  els.close.addEventListener('click',close);
  els.save.addEventListener('click',()=>{ save(); close(); });
  els.copy.addEventListener('click',()=>{ save(); navigator.clipboard.writeText(location.href).catch(()=>{}); });
  els.refresh.addEventListener('click',()=>{ const c=read(); applyThemeLayout(c); emit('config:changed',{config:c}); });
}

export const Config = { read, write, hydrate, save, open, close, wire, initDefaultsIfEmpty, applyThemeLayout };
