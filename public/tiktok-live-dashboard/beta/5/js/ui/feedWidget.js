// js/ui/feedWidget.js
import { on } from '../core/bus.js';
import { EventTypes } from '../core/schema.js';

const LABELS = {
  [EventTypes.COMMENT]: 'Comments',
  [EventTypes.GIFT]: 'Gifts',
  [EventTypes.LIKE]: 'Likes',
  [EventTypes.SHARE]: 'Shares',
  [EventTypes.FOLLOW]: 'Follows',
  [EventTypes.SUBSCRIBE]: 'Subscribes',
  [EventTypes.JOIN]: 'Joins',
  [EventTypes.MODERATION]: 'Moderation'
};

function renderItem(type, data){
  const li = document.createElement('li');
  li.className = 'feed-item';
  switch(type){
    case EventTypes.COMMENT:
      li.textContent = `${data.author}: ${data.text}`;
      break;
    case EventTypes.GIFT:
      li.textContent = `${data.user} sent ${data.quantity}x ${data.gift} (${data.coins} coins)`;
      break;
    case EventTypes.LIKE:
      li.textContent = `${data.user} liked x${data.count}`;
      break;
    case EventTypes.SHARE:
      li.textContent = `${data.user} shared the live`;
      break;
    case EventTypes.FOLLOW:
      li.textContent = `${data.user} followed`;
      break;
    case EventTypes.SUBSCRIBE:
      li.textContent = `${data.user} subscribed (${data.tier})`;
      break;
    case EventTypes.JOIN:
      li.textContent = `${data.user} joined`;
      break;
    case EventTypes.MODERATION:
      li.textContent = `Mod ${data.by} ${data.action} → ${data.target}`;
      break;
    default:
      li.textContent = JSON.stringify(data);
  }
  return li;
}

export function mountFeed(el, type){
  const list = el.querySelector('ul');
  const header = el.querySelector('header span');
  if(header && LABELS[type]) header.textContent = LABELS[type];
  const unsub = on(type, ({detail})=>{
    const li = renderItem(type, detail);
    list.prepend(li);
    while(list.children.length>200) list.removeChild(list.lastChild);
  });
  return ()=>unsub();
}
