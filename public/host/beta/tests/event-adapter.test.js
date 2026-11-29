const test = require('node:test');
const assert = require('node:assert/strict');
const adapter = require('../assets/js/event-adapter.js');

test('canonical and legacy comments produce the same normalized payload', () => {
  const canonical = adapter.adaptConnectorEvent({
    id: 'evt-1',
    type: 'event.chat.message',
    provider_type: 'tiktok',
    payload: {
      actor: { user_id: '42', unique_id: 'alex', display_name: 'Alex' },
      message: 'Question?',
    },
  });
  const legacy = adapter.adaptConnectorEvent({
    event: 'chat',
    data: { userId: '42', uniqueId: 'alex', nickname: 'Alex', comment: 'Question?' },
  });
  assert.deepEqual(canonical.payload, legacy.payload);
});

test('stream status retains provider stream identity and live state', () => {
  const result = adapter.adaptConnectorEvent({
    id: 'stream-event',
    type: 'event.stream.status',
    provider_type: 'tiktok',
    payload: { stream: { id: 'room-9', status: 'live' } },
  });
  assert.deepEqual(result, {
    kind: 'stream',
    providerEventId: 'stream-event',
    payload: { streamId: 'room-9', status: 'live', timestamp: null },
  });
});

test('canonical gift preserves repeat and per-gift coin values', () => {
  const result = adapter.adaptConnectorEvent({
    id: 'gift-1',
    type: 'event.gift.received',
    provider_type: 'tiktok',
    payload: {
      actor: { user_id: '42', unique_id: 'alex', display_name: 'Alex' },
      gift: { name: 'Galaxy', per_tap_count: 3, diamonds_per_gift: 100 },
    },
  });
  assert.equal(result.kind, 'gift');
  assert.equal(result.payload.repeatCount, 3);
  assert.equal(result.payload.unitCoins, 100);
});

test('join aliases remain normalized for connector compatibility', () => {
  const canonical = adapter.adaptConnectorEvent({
    id: 'join-1',
    type: 'event.member.joined',
    provider_type: 'tiktok',
    payload: { actor: { user_id: '42', unique_id: 'alex', display_name: 'Alex' } },
  });
  const legacy = adapter.adaptConnectorEvent({
    event: 'member',
    data: { userId: '42', uniqueId: 'alex', nickname: 'Alex' },
  });

  assert.equal(canonical.kind, 'join');
  assert.equal(legacy.kind, 'join');
  assert.equal(canonical.payload.userId, '42');
  assert.equal(legacy.payload.userId, '42');
});
