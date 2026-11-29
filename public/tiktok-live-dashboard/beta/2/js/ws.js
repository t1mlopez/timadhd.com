// ws.js - WebSocket connectors + overlay sender
import { emit } from './bus.js';
import { Config } from './config.js';
import { Store } from './store.js';

let q=null,c=null,o=null; let rq=0, rc=0, ro=0; const MAX=30000;
const safeClose = s=>{ try{ if(s) s.close(); }catch(_){} };

function connectQuestions(url, room, token){
  safeClose(q); emit('ws:status',{channel:'questions',status:'connecting',url}); if(!url) return;
  try{
    q=new WebSocket(url);
    q.addEventListener('open',()=>{ rq=0; emit('ws:status',{channel:'questions',status:'open',url}); try{ q.send(JSON.stringify({type:'hello',room,token:token||undefined})); }catch(_){} });
    q.addEventListener('message',(ev)=>{
      try{ const m=JSON.parse(ev.data);
        if(m.type==='questions'&&Array.isArray(m.items)) Store.set(m.items);
        else if(m.type==='question'&&m.item) Store.add(m.item);
      }catch(_){/* ignore */}
    });
    q.addEventListener('close',()=>reconnect('questions',()=>connectQuestions(url,room,token),++rq));
    q.addEventListener('error',()=>reconnect('questions',()=>connectQuestions(url,room,token),++rq));
  }catch(_){ reconnect('questions',()=>connectQuestions(url,room,token),++rq); }
}
function connectComments(url, room, token){
  safeClose(c); if(!url){ emit('ws:status',{channel:'comments',status:'closed'}); return; }
  try{
    c=new WebSocket(url);
    c.addEventListener('open',()=>{ rc=0; emit('ws:status',{channel:'comments',status:'open',url}); try{ c.send(JSON.stringify({type:'hello',room,token:token||undefined})); }catch(_){} });
    c.addEventListener('message',(ev)=>{
      try{
        const m=JSON.parse(ev.data);
        if(m.type==='comment'||m.comment||typeof m==='string'){
          const author=m.author||m.comment?.author||'user';
          const text=m.text||m.comment?.text||String(m.body||m)||'';
          emit('comments:message',{author,text});
        }
        if(m.type==='gift'||m.event==='gift'||m.gift){
          const u=m.user?.name||m.username||m.author||m.gift?.user||'user';
          const coins=m.coins??m.value??m.gift?.coins??m.gift?.diamond_count??0;
          emit('gifts:update',{user:u,coins:Number(coins)||0});
        }
        if(m.type==='like'||m.event==='like'||m.like){
          const u=m.user?.name||m.username||m.author||m.like?.user||'user';
          const count=m.count??m.like_count??m.like?.count??1;
          emit('likes:update',{user:u,count:Number(count)||1});
        }
      }catch(_){/* ignore */}
    });
    c.addEventListener('close',()=>reconnect('comments',()=>connectComments(url,room,token),++rc));
    c.addEventListener('error',()=>reconnect('comments',()=>connectComments(url,room,token),++rc));
  }catch(_){ reconnect('comments',()=>connectComments(url,room,token),++rc); }
}
function connectOverlay(url, room, token){
  safeClose(o); if(!url){ emit('ws:status',{channel:'overlay',status:'closed'}); return; }
  try{
    o=new WebSocket(url);
    o.addEventListener('open',()=>{ ro=0; emit('ws:status',{channel:'overlay',status:'open',url}); try{ o.send(JSON.stringify({type:'hello',room,token:token||undefined})); }catch(_){} });
    o.addEventListener('close',()=>reconnect('overlay',()=>connectOverlay(url,room,token),++ro));
    o.addEventListener('error',()=>reconnect('overlay',()=>connectOverlay(url,room,token),++ro));
  }catch(_){ reconnect('overlay',()=>connectOverlay(url,room,token),++ro); }
}
function reconnect(channel,fn,retry){
  const delay=Math.min(MAX,1000*Math.pow(2,Math.min(6,retry)));
  emit('ws:status',{channel,status:'reconnect',in:delay}); setTimeout(fn,delay);
}
export function sendOverlay(action,payload){
  try{ if(o&&o.readyState===1) o.send(JSON.stringify({type:'overlay',action,room:Config.read().oroom,payload})); }catch(_){}
}
export function applyWS(cfg){
  connectQuestions(cfg.qws||cfg.ws, cfg.room, cfg.token);
  connectComments(cfg.cws, cfg.room, cfg.token);
  if(cfg.overlay) connectOverlay(cfg.ows, cfg.oroom, cfg.token);
}
