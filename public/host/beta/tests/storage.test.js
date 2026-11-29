const test = require('node:test');
const assert = require('node:assert/strict');
const storage = require('../assets/js/storage.js');
const { memoryLocalStorage } = require('./helpers.js');

test('legacy history and profiles migrate once without deleting source keys', async () => {
  const local = memoryLocalStorage({
    ttdashHistory: JSON.stringify({
      version: 1,
      threads: [{
        userKey: 'alex', username: 'alex', displayName: 'Alex',
        messages: [{ id: 'm1', text: 'Question?', at: 1_000, type: 'comment', unread: true }],
      }],
    }),
    ttdashUserData: JSON.stringify({
      version: 1,
      profiles: [{ userKey: 'alex', customName: 'Alex L', notes: 'Returning viewer', updatedAt: 2_000 }],
    }),
  });
  const store = storage.createMemoryStore();
  const first = await storage.migrateLegacyData(store, local, 10_000);
  const second = await storage.migrateLegacyData(store, local, 11_000);
  assert.equal(first.migrated, true);
  assert.equal(second.migrated, false);
  assert.equal((await store.listParticipants()).length, 1);
  assert.ok(local.getItem('ttdashHistory'));
  assert.ok(local.getItem('ttdashUserData'));
});

test('failed IndexedDB open returns an in-memory store and unsaved status', async () => {
  const statuses = [];
  const fakeIndexedDB = { open() { throw new Error('blocked'); } };
  const store = await storage.openDashboardStore({
    indexedDB: fakeIndexedDB,
    localStorage: memoryLocalStorage(),
    onStatus: (status) => statuses.push(status),
  });
  await store.putParticipant({ id: 'p1', displayName: 'Alex' });
  assert.equal((await store.getParticipant('p1')).displayName, 'Alex');
  assert.deepEqual(statuses.at(-1), {
    mode: 'memory',
    saved: false,
    message: 'Local saving is unavailable; changes will last until this page closes.',
  });
});

test('invalid import is atomic and leaves current data unchanged', async () => {
  const store = storage.createMemoryStore({ participants: [{ id: 'kept' }] });
  await assert.rejects(store.importSnapshot({ version: 99, participants: [] }), /Unsupported backup version/);
  assert.equal((await store.getParticipant('kept')).id, 'kept');
});

test('memory store lists participant events in timestamp order', async () => {
  const store = storage.createMemoryStore();
  await store.putEvents([
    { id: 'later', participantId: 'p1', timestamp: 2_000 },
    { id: 'other', participantId: 'p2', timestamp: 500 },
    { id: 'first', participantId: 'p1', timestamp: 1_000 },
  ]);
  assert.deepEqual((await store.listEvents({ participantId: 'p1' })).map((item) => item.id), ['first', 'later']);
});

test('backup round trip retains notes, history, sessions, and totals', async () => {
  const source = storage.createMemoryStore({
    participants: [{
      id: 'p1', customName: 'Alex L', generalNotes: 'Returning viewer',
      experienceNotes: 'Asked about lighting', lifetimeLikes: 20, lifetimeCoins: 900,
    }],
    events: [{
      id: 'e1', participantId: 'p1', sessionId: 's1', type: 'comment',
      timestamp: 1_000, text: 'Question?', acknowledgedAt: null,
    }],
    sessions: [{ id: 's1', streamId: 'room-1', status: 'live', startedAt: 500 }],
    meta: [],
  });
  const snapshot = await source.exportSnapshot({ theme: 'aurora' });
  const target = storage.createMemoryStore();
  await target.importSnapshot(snapshot);
  assert.deepEqual(await target.exportSnapshot({ theme: 'aurora' }), snapshot);
});

test('event pruning never changes participant lifetime totals', async () => {
  const store = storage.createMemoryStore({
    participants: [{ id: 'p1', lifetimeLikes: 80, lifetimeCoins: 900 }],
    events: [
      { id: 'old', participantId: 'p1', timestamp: 1_000 },
      { id: 'new', participantId: 'p1', timestamp: 2_000 },
    ],
  });
  await store.pruneEvents({ maxMessages: 1, now: 3_000 });
  assert.deepEqual((await store.listEvents()).map((item) => item.id), ['new']);
  assert.equal((await store.getParticipant('p1')).lifetimeCoins, 900);
  assert.equal((await store.getParticipant('p1')).lifetimeLikes, 80);
});

test('join events do not consume the visible history message limit', async () => {
  const store = storage.createMemoryStore({
    events: [
      { id: 'comment', participantId: 'p1', type: 'comment', timestamp: 1_000 },
      { id: 'join', participantId: 'p2', type: 'join', timestamp: 2_000 },
    ],
  });

  await store.pruneEvents({ maxMessages: 1, now: 3_000 });

  assert.deepEqual((await store.listEvents()).map((item) => item.id), ['comment', 'join']);
});
