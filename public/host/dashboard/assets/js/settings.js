(function attachSettings(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.TTDash = Object.assign(root.TTDash || {}, api);
}(typeof globalThis !== 'undefined' ? globalThis : this, function createSettingsApi() {
  const bool = (defaultValue) => ({ type: 'boolean', default: defaultValue });
  const text = (defaultValue = '') => ({ type: 'string', default: defaultValue });
  const integer = (defaultValue, min, max) => ({ type: 'integer', default: defaultValue, min, max });
  const choice = (defaultValue, values) => ({ type: 'choice', default: defaultValue, values });
  const json = (defaultValue) => ({ type: 'json', default: defaultValue });

  const SETTING_SCHEMA = Object.freeze({
    wsUrl: text('ws://localhost:21213/'),
    connectionPreset: choice('tikfinity', ['tikfinity', 'customConnector', 'manual']),
    theme: choice('midnight', ['midnight', 'aurora', 'blush', 'light', 'cream', 'pastel']),
    autoConnect: bool(true), seedDemo: bool(false), seedPersist: bool(false),
    textSize: choice('normal', ['small', 'normal', 'large', 'xl', 'xxl']), highVolume: bool(false),
    rawFeed: bool(false), rawFeedIncludeComments: bool(true), rawFeedIncludeGifts: bool(true),
    rawFeedIncludeShares: bool(true), rawFeedIncludeFollows: bool(true), rawFeedIncludeSubs: bool(true),
    crowdIncludeComments: bool(true), crowdIncludeGifts: bool(true), crowdIncludeShares: bool(true),
    crowdIncludeFollows: bool(true), crowdIncludeSubs: bool(true),
    nameFormat: choice('display', ['display', 'username']), thankYouReminderSeconds: integer(45, 5, 600),
    crowdSidebarPosition: choice('left', ['left', 'right', 'top', 'bottom']),
    crowdSidebarWidth: integer(30, 10, 100), crowdSidebarHeight: integer(100, 10, 100), crowdSidebarEnabled: bool(true),
    crowdCardWidth: integer(0, 0, 2000), crowdCardHeight: integer(0, 0, 2000),
    crowdBubbleMessageCount: integer(2, 1, 20), crowdBubblePadding: integer(4, 0, 100),
    crowdSnoozeMinutes: integer(5, 1, 1440), crowdHideMinutes: integer(30, 1, 10080),
    overlayNameFormat: choice('display', ['display', 'username']), overlayShowAvatar: bool(true),
    overlayChromaColor: text('#00ff00'), overlayCardBgColor: text('#05070c'), overlayCardBgOpacity: integer(75, 0, 100),
    overlayNameColor: text('#e8edf6'), overlayMessageColor: text('#e8edf6'), overlayBorderColor: text('#ffffff'),
    overlayCardWidth: integer(440, 120, 3000), overlayCardHeight: integer(113, 60, 2000), overlayMessageCount: integer(1, 1, 10),
    overlayCornerImageUrl: text(''), overlayCornerPosition: choice('top-right', ['top-left', 'top-right', 'bottom-left', 'bottom-right']),
    overlayCustomCss: text(''), overlayFadeInMs: integer(220, 0, 30000), overlayFadeOutMs: integer(180, 0, 30000),
    qaModeEnabled: bool(false), qaOverlayNameFormat: choice('display', ['display', 'username']), qaOverlayShowAvatar: bool(true),
    qaOverlayLabel: text('asks:'), qaChromaColor: text('#00ff00'), qaOverlayCardBgColor: text('#05070c'),
    qaOverlayCardBgOpacity: integer(75, 0, 100), qaOverlayNameColor: text('#e8edf6'),
    qaOverlayMessageColor: text('#e8edf6'), qaOverlayBorderColor: text('#ffffff'),
    qaFadeMs: integer(500, 0, 30000), qaQuestionHoldMs: integer(6000, 100, 600000), qaQuestionBackgroundUrl: text(''),
    qaQuestionScalePercent: integer(80, 10, 300), qaQuestionOffsetY: integer(0, -2000, 2000),
    qaQuestionDockOffsetY: integer(0, -2000, 2000), qaContainerWidth: integer(1280, 100, 5000), qaContainerHeight: integer(720, 100, 5000),
    qaImages: json([]), trollModeEnabled: bool(false), trollModeIncludeCorner: bool(false),
    hideForeignReplies: bool(false), hostUsername: text(''), tikfinityCid: text(''), tikfinityScreens: json([]),
    resetSettings: bool(false), collapseGifts: bool(false), collapseFollowers: bool(false), collapseLikers: bool(false), collapseOverlay: bool(false),
    hideComments: bool(false), hideGifts: bool(false), hideShares: bool(false),
    historyMaxMessages: integer(2000, 0, 100000), historyRetentionDays: integer(30, 0, 3650),
    displayMode: choice('standard', ['small', 'standard', 'large', 'magnified']),
    conversationSort: choice('wait', ['wait', 'recent']), conversationSortDirection: choice('forward', ['forward', 'reverse']),
    priorityFirst: bool(true), staleMinutes: integer(5, 1, 1440), longWaitMinutes: integer(15, 1, 10080),
    bigGiftThreshold: integer(1000, 0, 1000000000), leaderboardMetric: choice('likes', ['likes', 'coins']),
    leaderboardScope: choice('session', ['session', 'lifetime']), overlayPreset: choice('classic', ['classic', 'compact', 'spotlight', 'troll', 'custom']),
    eventFilterComments: bool(true), eventFilterGifts: bool(true),
    eventFilterShares: bool(true), eventFilterFollows: bool(true), eventFilterSubscriptions: bool(true),
  });
  const RETIRED_JOIN_SETTINGS = Object.freeze(['rawFeedIncludeJoins', 'crowdIncludeJoins', 'eventFilterJoins']);

  const cloneDefault = (definition) => (
    definition.type === 'json' ? JSON.parse(JSON.stringify(definition.default)) : definition.default
  );

  const parseValue = (raw, definition) => {
    if (definition.type === 'boolean') {
      if (raw === true || raw === 'true') return true;
      if (raw === false || raw === 'false') return false;
      return cloneDefault(definition);
    }
    if (definition.type === 'integer') {
      const numeric = Number.parseInt(raw, 10);
      if (!Number.isFinite(numeric) || numeric < definition.min || numeric > definition.max) return definition.default;
      return numeric;
    }
    if (definition.type === 'choice') return definition.values.includes(raw) ? raw : definition.default;
    if (definition.type === 'json') {
      if (raw && typeof raw === 'object') return JSON.parse(JSON.stringify(raw));
      try { return JSON.parse(raw); } catch { return cloneDefault(definition); }
    }
    return String(raw ?? '');
  };

  const resolveSettings = ({ search = '', saved = {}, defaults = {} } = {}) => {
    const params = new URLSearchParams(search);
    const output = {};
    Object.entries(SETTING_SCHEMA).forEach(([key, definition]) => {
      let value = cloneDefault(definition);
      if (Object.prototype.hasOwnProperty.call(defaults, key)) value = parseValue(defaults[key], definition);
      if (Object.prototype.hasOwnProperty.call(saved || {}, key)) value = parseValue(saved[key], definition);
      if (params.has(key)) value = parseValue(params.get(key), definition);
      output[key] = value;
    });
    return output;
  };

  const serializeValue = (value, definition) => {
    if (definition.type === 'json') return JSON.stringify(value ?? definition.default);
    if (definition.type === 'boolean') return value === true ? 'true' : 'false';
    return String(value ?? definition.default);
  };

  const serializeSettings = (settings = {}, currentSearch = '') => {
    const params = new URLSearchParams(currentSearch);
    RETIRED_JOIN_SETTINGS.forEach((key) => params.delete(key));
    Object.entries(settings).forEach(([key, value]) => {
      const definition = SETTING_SCHEMA[key];
      if (!definition) return;
      const normalized = parseValue(value, definition);
      params.set(key, serializeValue(normalized, definition));
    });
    const value = params.toString();
    return value ? `?${value}` : '';
  };

  const syncSettingsToLocation = (settings, locationLike, historyLike) => {
    const search = serializeSettings(settings, locationLike.search);
    const next = `${locationLike.pathname}${search}${locationLike.hash || ''}`;
    historyLike.replaceState(historyLike.state || null, '', next);
    return next;
  };

  const mergePersistedSettings = ({ defaults = {}, saved = {}, params = new URLSearchParams(), paramKeys = {}, transientKeys = [] } = {}) => {
    const transient = new Set(transientKeys);
    return Object.fromEntries(Object.keys(defaults).map((key) => {
      const hasSavedValue = !transient.has(key) && Object.prototype.hasOwnProperty.call(saved || {}, key);
      const keys = paramKeys[key] || [key];
      const hasUrlValue = keys.some((paramKey) => params.has(paramKey));
      const value = hasUrlValue || !hasSavedValue ? defaults[key] : saved[key];
      return [key, value];
    }));
  };

  const persistentSettingEntries = (settings = {}, defaults = {}, excludedKeys = []) => {
    const excluded = new Set(excludedKeys);
    return Object.fromEntries(Object.keys(defaults)
      .filter((key) => !excluded.has(key))
      .map((key) => [key, settings[key]]));
  };

  const bindExclusiveChoice = (root, { value, onChange = () => {} } = {}) => {
    const inputs = Array.from(root?.querySelectorAll('input[type="radio"]') || []);
    const control = {
      value: undefined,
      setValue(nextValue) {
        const selected = inputs.find((input) => input.value === nextValue);
        if (!selected) return false;
        inputs.forEach((input) => { input.checked = input === selected; });
        control.value = selected.value;
        return true;
      },
    };
    inputs.forEach((input) => {
      input.addEventListener('change', () => {
        if (!input.checked) return;
        control.setValue(input.value);
        onChange(input.value);
      });
    });
    control.setValue(value);
    return control;
  };

  return {
    SETTING_SCHEMA,
    resolveSettings,
    serializeSettings,
    syncSettingsToLocation,
    mergePersistedSettings,
    persistentSettingEntries,
    bindExclusiveChoice,
  };
}));
