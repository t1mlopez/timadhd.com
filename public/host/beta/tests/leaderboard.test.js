const test = require('node:test');
const assert = require('node:assert/strict');
const board = require('../assets/js/leaderboard.js');

test('a non-live to live transition starts a new session once', () => {
  const offline = { id: 'session-1', streamId: 'room-1', status: 'ended', startedAt: 100 };
  const first = board.transitionStreamSession(offline, { status: 'live', streamId: 'room-2' }, 1_000);
  const repeated = board.transitionStreamSession(first.session, { status: 'live', streamId: 'room-2' }, 1_100);
  assert.equal(first.started, true);
  assert.equal(repeated.started, false);
  assert.equal(repeated.session.id, first.session.id);
});

test('restored live session is not reset by reload-equivalent live status', () => {
  const restored = { id: 'session-live', streamId: 'room-7', status: 'live', startedAt: 500 };
  const result = board.transitionStreamSession(restored, { status: 'live', streamId: 'room-7' }, 9_000);
  assert.deepEqual(result, { session: restored, started: false });
});

test('duplicate provider gift id adds coins only once', () => {
  const gift = {
    providerEventId: 'gift-22',
    participantId: 'p1',
    type: 'gift',
    timestamp: 1_000,
    payload: { unitCoins: 100, repeatCount: 3, totalCoins: 300 },
  };
  const once = board.applyContribution(board.emptyContributionState({ id: 's1' }), gift);
  const twice = board.applyContribution(once, gift);
  assert.equal(twice.participants.p1.sessionCoins, 300);
  assert.equal(twice.participants.p1.lifetimeCoins, 300);
});

test('likes and coins can be ranked independently by stream or lifetime', () => {
  const state = {
    activeSession: { id: 's1' },
    participants: {
      p1: { participantId: 'p1', displayName: 'Alex', sessionLikes: 2, lifetimeLikes: 4, sessionCoins: 100, lifetimeCoins: 900, lastContributionAt: 1_000 },
      p2: { participantId: 'p2', displayName: 'Blair', sessionLikes: 8, lifetimeLikes: 8, sessionCoins: 50, lifetimeCoins: 50, lastContributionAt: 2_000 },
    },
    seenProviderEventIds: [],
  };
  assert.deepEqual(board.rankContributors(state, { metric: 'likes', scope: 'session', limit: 10 }).map((row) => row.participantId), ['p2', 'p1']);
  assert.deepEqual(board.rankContributors(state, { metric: 'coins', scope: 'lifetime', limit: 10 }).map((row) => row.participantId), ['p1', 'p2']);
});

test('a new session clears session totals without changing lifetime totals', () => {
  const state = {
    activeSession: { id: 'old', streamId: 'old-room', status: 'ended' },
    participants: {
      p1: { participantId: 'p1', sessionLikes: 20, lifetimeLikes: 80, sessionCoins: 300, lifetimeCoins: 900 },
    },
    seenProviderEventIds: ['old-event'],
  };
  const reset = board.resetSessionContributions(state, { id: 'new', streamId: 'new-room', status: 'live' });
  assert.equal(reset.participants.p1.sessionLikes, 0);
  assert.equal(reset.participants.p1.sessionCoins, 0);
  assert.equal(reset.participants.p1.lifetimeLikes, 80);
  assert.equal(reset.participants.p1.lifetimeCoins, 900);
});
