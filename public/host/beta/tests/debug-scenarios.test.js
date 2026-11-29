const test = require('node:test');
const assert = require('node:assert/strict');
require('../assets/js/leaderboard.js');
const { runDebugScenario } = require('../assets/js/model.js');

const debugEvents = {
  busyConversation: [
    { id: 'b1', participantId: 'busy-viewer', type: 'comment', timestamp: 1_000, text: 'First unanswered question', acknowledgedAt: null },
    { id: 'n1', participantId: 'new-viewer', type: 'comment', timestamp: 2_000, text: 'New question', acknowledgedAt: null },
    { id: 'b2', participantId: 'busy-viewer', type: 'comment', timestamp: 3_000, text: 'More context', acknowledgedAt: null },
    { id: 'b3', participantId: 'busy-viewer', type: 'comment', timestamp: 4_000, text: 'Still waiting', acknowledgedAt: null },
  ],
  archiveAndNewStream: [
    { id: 'old-gift', participantId: 'returning-viewer', sessionId: 'old', type: 'gift', timestamp: 1_000, payload: { totalCoins: 1_000 } },
    { id: 'stream-start', type: 'stream', timestamp: 2_000, payload: { streamId: 'new', status: 'live' } },
    { id: 'new-comment', participantId: 'returning-viewer', sessionId: 'new', type: 'comment', timestamp: 3_000, text: 'I am back', acknowledgedAt: null },
    { id: 'new-gift', participantId: 'returning-viewer', sessionId: 'new', type: 'gift', timestamp: 4_000, payload: { totalCoins: 500 } },
  ],
};

test('seeded busy participant remains ahead until acknowledged', () => {
  const state = runDebugScenario(debugEvents.busyConversation);
  assert.deepEqual(state.queue.map((row) => row.participantId), ['busy-viewer', 'new-viewer']);
  assert.equal(state.queue[0].waitAt, 1_000);
});

test('seeded archive return and new stream update the correct scopes', () => {
  const state = runDebugScenario(debugEvents.archiveAndNewStream, {
    participants: { 'returning-viewer': { id: 'returning-viewer', displayName: 'Returning Viewer', archivedAt: 1_500 } },
  });
  assert.equal(state.participants['returning-viewer'].archivedAt, null);
  assert.equal(state.contributions.participants['returning-viewer'].sessionCoins, 500);
  assert.equal(state.contributions.participants['returning-viewer'].lifetimeCoins, 1_500);
});

test('like-only activity updates contributions without creating a conversation', () => {
  const state = runDebugScenario([
    { id: 'like-1', participantId: 'liker', type: 'like', timestamp: 1_000, payload: { delta: 25 } },
  ]);

  assert.equal(state.participants.liker, undefined);
  assert.deepEqual(state.queue, []);
  assert.equal(state.contributions.participants.liker.lifetimeLikes, 25);
});
