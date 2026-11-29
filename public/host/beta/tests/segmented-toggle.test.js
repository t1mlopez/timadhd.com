const test = require('node:test');
const assert = require('node:assert/strict');
const api = require('../assets/js/settings.js');

class FakeRadio {
  constructor(value) {
    this.value = value;
    this.checked = false;
    this.listeners = new Map();
  }

  addEventListener(type, listener) {
    this.listeners.set(type, listener);
  }

  choose() {
    this.checked = true;
    this.listeners.get('change')?.({ target: this });
  }
}

const createGroup = (values) => {
  const inputs = values.map((value) => new FakeRadio(value));
  return {
    inputs,
    root: {
      querySelectorAll(selector) {
        assert.equal(selector, 'input[type="radio"]');
        return inputs;
      },
    },
  };
};

test('persisted dashboard choices activate exactly one matching segment', () => {
  const saved = api.resolveSettings({
    saved: {
      conversationSort: 'recent',
      conversationSortDirection: 'reverse',
      leaderboardMetric: 'coins',
      leaderboardScope: 'lifetime',
    },
  });
  const cases = [
    ['conversationSort', ['wait', 'recent']],
    ['conversationSortDirection', ['forward', 'reverse']],
    ['leaderboardMetric', ['likes', 'coins']],
    ['leaderboardScope', ['session', 'lifetime']],
  ];

  cases.forEach(([setting, values]) => {
    const { root, inputs } = createGroup(values);
    api.bindExclusiveChoice(root, { value: saved[setting] });
    assert.deepEqual(inputs.map((input) => input.checked), [false, true], setting);
  });
});

test('choosing a segment deactivates its opposite and reports the existing setting value', () => {
  const { root, inputs } = createGroup(['likes', 'coins']);
  const changes = [];
  const control = api.bindExclusiveChoice(root, {
    value: 'likes',
    onChange: (value) => changes.push(value),
  });

  inputs[1].choose();

  assert.deepEqual(inputs.map((input) => input.checked), [false, true]);
  assert.deepEqual(changes, ['coins']);
  assert.equal(control.value, 'coins');
});
