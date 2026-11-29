const test = require('node:test');
const assert = require('node:assert/strict');
const model = require('../assets/js/model.js');
const { participant, event } = require('./helpers.js');

test('repeated messages retain the oldest unanswered wait timestamp', () => {
  const events = [
    event({ id: 'q1', timestamp: 1_000, type: 'comment' }),
    event({ id: 'q2', timestamp: 2_000, type: 'comment' }),
    event({ id: 'q3', timestamp: 3_000, type: 'comment' }),
  ];
  assert.equal(model.oldestUnacknowledgedAt(events, { comment: true }), 1_000);
});

test('acknowledging visible events advances to the next previously hidden event', () => {
  const input = [
    event({ id: 'c1', timestamp: 1_000, type: 'comment' }),
    event({ id: 'g1', timestamp: 1_500, type: 'gift' }),
  ];
  const acknowledged = model.acknowledgeVisibleEvents(input, { comment: true, gift: false }, 2_000);
  assert.equal(acknowledged[0].acknowledgedAt, 2_000);
  assert.equal(acknowledged[1].acknowledgedAt, null);
  assert.equal(model.oldestUnacknowledgedAt(acknowledged, { comment: true, gift: true }), 1_500);
});

test('new qualifying activity revives an archived participant', () => {
  const history = [event({ id: 'old', timestamp: 3_000, text: 'Earlier question' })];
  const archived = participant({ archivedAt: 4_000, history });
  const revived = model.reviveForEvent(archived, event({ type: 'comment', timestamp: 5_000 }), { comment: true });
  assert.equal(revived.archivedAt, null);
  assert.equal(revived.history, history);
  assert.equal(revived.history[0].text, 'Earlier question');
});

test('durable unarchive state wins without replacing local conversation history', () => {
  const messages = [{ id: 'old', type: 'comment', text: 'Earlier question', at: 3_000, unread: false }];
  const localThread = {
    userKey: 'p1', username: 'alex', displayName: 'Alex', avatarUrl: '', shelvedAt: 4_000, messages,
  };

  const hydrated = model.mergePersistedParticipant(localThread, {
    id: 'p1', username: 'alex', displayName: 'Alex', avatarUrl: 'avatar.png', archivedAt: null,
  });

  assert.equal(hydrated.shelvedAt, null);
  assert.equal(hydrated.messages, messages);
  assert.equal(hydrated.messages[0].text, 'Earlier question');
  assert.equal(hydrated.avatarUrl, 'avatar.png');
});

test('likes never create or revive a conversation', () => {
  assert.equal(model.eventStartsConversation('like'), false);
  assert.equal(model.eventStartsConversation('comment'), true);

  const archived = participant({ archivedAt: 4_000 });
  const unchanged = model.reviveForEvent(archived, event({ type: 'like', timestamp: 5_000 }), { like: true });
  assert.equal(unchanged.archivedAt, 4_000);
});

test('joins never create or revive a conversation', () => {
  assert.equal(model.eventStartsConversation('join'), false);

  const archived = participant({ archivedAt: 4_000 });
  const unchanged = model.reviveForEvent(archived, event({ type: 'join', timestamp: 5_000 }), { join: true });
  assert.equal(unchanged.archivedAt, 4_000);
});

test('joins do not affect wait times or acknowledgements', () => {
  const input = [
    event({ id: 'j1', timestamp: 1_000, type: 'join' }),
    event({ id: 'c1', timestamp: 2_000, type: 'comment' }),
  ];

  assert.equal(model.oldestUnacknowledgedAt(input, { join: true, comment: true }), 2_000);
  const acknowledged = model.acknowledgeVisibleEvents(input, { join: true, comment: true }, 3_000);
  assert.equal(acknowledged[0].acknowledgedAt, null);
  assert.equal(acknowledged[1].acknowledgedAt, 3_000);
});

test('enabled conversation event controls exclude disabled settings and likes', () => {
  assert.deepEqual(
    model.visibleConversationEventTypes({
      comment: true, join: true, like: true, gift: true, share: false, follow: false, subscription: false,
    }),
    ['comment', 'gift'],
  );
});

test('join-only history is excluded from visible conversations', () => {
  const joined = {
    userKey: 'alex', username: 'alex', displayName: 'Alex', priority: false, shelvedAt: null,
    messages: [{ id: 'j1', type: 'join', text: 'joined the live', at: 1_000, unread: true }],
  };

  assert.deepEqual(
    model.selectVisibleConversations([joined], { eventFilters: { join: true } }),
    [],
  );
});

test('join activity does not make a conversation unread or recent', () => {
  const thread = {
    userKey: 'alex', username: 'alex', displayName: 'Alex', priority: false, shelvedAt: null, lastAt: 9_000,
    messages: [
      { id: 'c1', type: 'comment', text: 'Earlier question', at: 1_000, unread: false },
      { id: 'j1', type: 'join', text: 'joined the live', at: 9_000, unread: true },
    ],
  };

  assert.deepEqual(model.selectVisibleConversations([thread], {
    queueFilter: 'unread', eventFilters: { comment: true, join: true }, now: 10_000,
  }), []);
  assert.deepEqual(model.selectVisibleConversations([thread], {
    queueFilter: 'recent', eventFilters: { comment: true, join: true }, now: 10 * 60 * 1000,
  }), []);
});

test('dashboard exports omit join events and retired join settings', () => {
  const snapshot = model.sanitizeDashboardSnapshot({
    version: 1,
    participants: [{ id: 'p1' }],
    events: [event({ id: 'j1', type: 'join' }), event({ id: 'c1', type: 'comment' })],
    settings: {
      theme: 'midnight',
      rawFeedIncludeJoins: true,
      crowdIncludeJoins: true,
      eventFilterJoins: true,
    },
  });

  assert.deepEqual(snapshot.events.map((item) => item.id), ['c1']);
  assert.deepEqual(snapshot.settings, { theme: 'midnight' });
  assert.deepEqual(snapshot.participants, [{ id: 'p1' }]);
});

test('stored history previews recompute metadata after removing joins', () => {
  const snapshot = model.sanitizeDashboardSnapshot({
    threads: [
      {
        userKey: 'mixed', lastAt: 9_000, unread: 2, firstUnreadAt: 8_000,
        messages: [
          { id: 'c1', type: 'comment', at: 1_000, unread: false },
          { id: 'j1', type: 'join', at: 9_000, unread: true },
        ],
      },
      {
        userKey: 'join-only', lastAt: 8_000, unread: 1, firstUnreadAt: 8_000,
        messages: [{ id: 'j2', type: 'join', at: 8_000, unread: true }],
      },
    ],
    order: ['join-only', 'mixed'],
    openUser: 'join-only',
  });

  assert.deepEqual(snapshot.threads, [{
    userKey: 'mixed', lastAt: 1_000, unread: 0, firstUnreadAt: null,
    messages: [{ id: 'c1', type: 'comment', at: 1_000, unread: false }],
  }]);
  assert.deepEqual(snapshot.order, ['mixed']);
  assert.equal(snapshot.openUser, null);
});

test('visible conversation selection honors queue, search, and event settings', () => {
  const rows = [
    {
      userKey: 'alex', username: 'alex', displayName: 'Alex', priority: true, shelvedAt: null,
      messages: [
        { id: 'a1', type: 'like', text: 'liked', at: 1_000, unread: true },
        { id: 'a2', type: 'comment', text: 'Need help with lighting', at: 2_000, unread: true },
      ],
    },
    {
      userKey: 'sam', username: 'sam', displayName: 'Sam', priority: true, shelvedAt: null,
      messages: [{ id: 's1', type: 'gift', text: 'sent a rose', at: 3_000, unread: true }],
    },
  ];

  const visible = model.selectVisibleConversations(rows, {
    queueFilter: 'priority',
    search: 'lighting',
    eventFilters: { comment: true, gift: false },
    now: 10_000,
  });

  assert.deepEqual(visible.map(({ thread }) => thread.userKey), ['alex']);
  assert.deepEqual(visible[0].visibleMessages.map((message) => message.id), ['a2']);
});

test('visible conversation selection includes the active thread for bulk archive', () => {
  const active = {
    userKey: 'active', username: 'active', displayName: 'Active', priority: false, shelvedAt: null,
    messages: [{ id: 'm1', type: 'comment', text: 'Still visible', at: 1_000, unread: true }],
  };

  assert.deepEqual(
    model.selectVisibleConversations([active], { eventFilters: { comment: true } }).map(({ thread }) => thread.userKey),
    ['active'],
  );
});

test('longest wait order ignores a participant newer messages', () => {
  const rows = [
    { participantId: 'frequent', waitAt: 1_000, latestAt: 9_000, priority: false },
    { participantId: 'quiet', waitAt: 2_000, latestAt: 2_000, priority: false },
  ];
  assert.deepEqual(
    model.sortConversations(rows, { basis: 'wait', direction: 'forward', priorityFirst: true }).map((row) => row.participantId),
    ['frequent', 'quiet'],
  );
});
