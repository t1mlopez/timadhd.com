// js/core/schema.js
export const EventTypes = {
  COMMENT: 'comments:message',
  GIFT: 'gifts:update',
  LIKE: 'likes:update',
  SHARE: 'shares:update',
  FOLLOW: 'follows:update',
  SUBSCRIBE: 'subs:update',
  JOIN: 'joins:update',
  MODERATION: 'mod:update',
  OVERLAY_SELECT: 'overlay:select',
  OVERLAY_CLEAR: 'overlay:clear'
};

export function normalize(evt){
  return evt;
}
