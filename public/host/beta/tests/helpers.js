const participant = (overrides = {}) => ({
  id: 'p1',
  username: 'alex',
  displayName: 'Alex',
  archivedAt: null,
  ...overrides,
});

const event = (overrides = {}) => ({
  id: 'e1',
  participantId: 'p1',
  type: 'comment',
  timestamp: 1_000,
  text: 'Question?',
  acknowledgedAt: null,
  ...overrides,
});

const memoryLocalStorage = (seed = {}) => {
  const values = new Map(Object.entries(seed));
  return {
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
  };
};

module.exports = { participant, event, memoryLocalStorage };
