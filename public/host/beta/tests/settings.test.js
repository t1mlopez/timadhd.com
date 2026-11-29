const test = require('node:test');
const assert = require('node:assert/strict');
const api = require('../assets/js/settings.js');

test('explicit URL values override saved values and defaults', () => {
  const settings = api.resolveSettings({
    search: '?theme=blush&bigGiftThreshold=9000',
    saved: { theme: 'aurora', bigGiftThreshold: 5000 },
  });
  assert.equal(settings.theme, 'blush');
  assert.equal(settings.bigGiftThreshold, 9000);
});

test('sync preserves debug and unknown query parameters', () => {
  const search = api.serializeSettings(
    { theme: 'aurora', displayMode: 'large' },
    '?debug=true&source=obs&theme=midnight',
  );
  const params = new URLSearchParams(search);
  assert.equal(params.get('debug'), 'true');
  assert.equal(params.get('source'), 'obs');
  assert.equal(params.get('theme'), 'aurora');
  assert.equal(params.get('displayMode'), 'large');
});

test('invalid numeric values use schema defaults', () => {
  const settings = api.resolveSettings({ search: '?bigGiftThreshold=-4&staleMinutes=words', saved: {} });
  assert.equal(settings.bigGiftThreshold, 1000);
  assert.equal(settings.staleMinutes, 5);
});

test('likes are not configurable as a conversation event filter', () => {
  const settings = api.resolveSettings({ search: '?eventFilterLikes=true', saved: { eventFilterLikes: true } });
  assert.equal(settings.eventFilterLikes, undefined);
});

test('join visibility is not configurable or serialized', () => {
  const settings = api.resolveSettings({
    search: '?rawFeedIncludeJoins=true&eventFilterJoins=true&crowdIncludeJoins=true',
    saved: { rawFeedIncludeJoins: true, eventFilterJoins: true, crowdIncludeJoins: true },
  });
  assert.equal(settings.rawFeedIncludeJoins, undefined);
  assert.equal(settings.eventFilterJoins, undefined);
  assert.equal(settings.crowdIncludeJoins, undefined);

  const serialized = new URLSearchParams(api.serializeSettings({
    rawFeedIncludeJoins: true,
    eventFilterJoins: true,
    crowdIncludeJoins: true,
  }, '?rawFeedIncludeJoins=true&eventFilterJoins=true&crowdIncludeJoins=true'));
  assert.equal(serialized.has('rawFeedIncludeJoins'), false);
  assert.equal(serialized.has('eventFilterJoins'), false);
  assert.equal(serialized.has('crowdIncludeJoins'), false);
});

test('sync replaces the current URL without reloading', () => {
  const calls = [];
  const locationLike = { pathname: '/index.html', search: '?debug=true', hash: '#queue' };
  const historyLike = { state: { keep: true }, replaceState: (...args) => calls.push(args) };
  const next = api.syncSettingsToLocation({ displayMode: 'magnified' }, locationLike, historyLike);
  assert.equal(new URLSearchParams(next.split('?')[1].split('#')[0]).get('debug'), 'true');
  assert.equal(calls.length, 1);
  assert.equal(calls[0][2], next);
});

test('URL values override saved settings, including composite attributes', () => {
  const params = new URLSearchParams('?theme=aurora&qaImage1Enabled=true&resetSettings=true');
  const merged = api.mergePersistedSettings({
    defaults: { theme: 'aurora', seedPersist: false, qaImages: [{ enabled: true }], resetSettings: true },
    saved: { theme: 'blush', seedPersist: true, qaImages: [{ enabled: false }], resetSettings: false, unknown: 'drop' },
    params,
    paramKeys: { qaImages: ['qaImage1Enabled'] },
    transientKeys: ['resetSettings'],
  });

  assert.deepEqual(merged, {
    theme: 'aurora',
    seedPersist: true,
    qaImages: [{ enabled: true }],
    resetSettings: true,
  });
});

test('persistent URL entries include every default except explicit composites and commands', () => {
  const defaults = {
    theme: 'midnight', seedPersist: false, trollModeEnabled: false,
    qaImages: [], tikfinityScreens: [], resetSettings: false,
  };
  const config = { ...defaults, seedPersist: true, trollModeEnabled: true };

  assert.deepEqual(api.persistentSettingEntries(config, defaults, ['qaImages', 'tikfinityScreens', 'resetSettings']), {
    theme: 'midnight', seedPersist: true, trollModeEnabled: true,
  });
});
