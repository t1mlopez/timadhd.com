// js/debug/unifiedDebug.js
import { emit } from '../core/bus.js';
import { EventTypes } from '../core/schema.js';

let timer=null;
const names = ['Luna','Kai','Nova','Milo','Zoe','Ava','Jax','Ivy','Finn','Skye','Theo','Aria'];
const avatars = [
  'https://i.pravatar.cc/64?img=1','https://i.pravatar.cc/64?img=2','https://i.pravatar.cc/64?img=3',
  'https://i.pravatar.cc/64?img=4','https://i.pravatar.cc/64?img=5','https://i.pravatar.cc/64?img=6'
];
const gifts = ['Rose','Lion','Fireworks','Castle','Galaxy','Ice Cream'];

function rand(arr){ return arr[(Math.random()*arr.length)|0]; }
function rint(n){ return (Math.random()*n)|0; }

function tick(){
  if(Math.random()<0.5){
    emit(EventTypes.COMMENT, {
      author: rand(names),
      avatar: rand(avatars),
      text: ['Nice!', 'Let’s go!', '🔥🔥', 'How do overlays work?', 'That’s clean!', 'Where’s the link?'][rint(6)]
    });
  }
  if(Math.random()<0.4){
    emit(EventTypes.LIKE, { user: rand(names), avatar: rand(avatars), count: 1 + rint(10) });
  }
  if(Math.random()<0.25){
    const n = 1 + rint(3);
    emit(EventTypes.GIFT, { user: rand(names), avatar: rand(avatars), gift: rand(gifts), coins: (n*5), quantity: n });
  }
  if(Math.random()<0.15){
    emit(EventTypes.SHARE, { user: rand(names) });
  }
  if(Math.random()<0.12){
    emit(EventTypes.FOLLOW, { user: rand(names) });
  }
  if(Math.random()<0.08){
    emit(EventTypes.SUBSCRIBE, { user: rand(names), tier: ['Basic','Plus','VIP'][rint(3)] });
  }
  if(Math.random()<0.15){
    emit(EventTypes.JOIN, { user: rand(names) });
  }
  if(Math.random()<0.08){
    emit(EventTypes.MODERATION, { action: ['mute','ban','timeout'][rint(3)], target: rand(names), by: 'Mod_'+rand(names) });
  }
}

export function startUnifiedDebug(){
  if(timer) return;
  timer = setInterval(tick, 900);
}
export function stopUnifiedDebug(){
  if(timer) { clearInterval(timer); timer=null; }
}
