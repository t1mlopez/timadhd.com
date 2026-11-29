(function attachLeaderboard(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.TTDash = Object.assign(root.TTDash || {}, api);
}(typeof globalThis !== 'undefined' ? globalThis : this, function createLeaderboard() {
  const LIVE_STATES = new Set(['live', 'started', 'online', 'running']);
  const END_STATES = new Set(['ended', 'offline', 'stopped', 'finished']);
  const MAX_SEEN_IDS = 5_000;

  const clean = (value) => String(value ?? '').trim();
  const positiveNumber = (value) => {
    const numeric = Number(value);
    return Number.isFinite(numeric) && numeric > 0 ? numeric : 0;
  };

  const localSessionId = (now) => `local:${now}`;

  const transitionStreamSession = (current, statusEvent = {}, now = Date.now()) => {
    const status = clean(statusEvent.status).toLowerCase() || 'unknown';
    const streamId = clean(statusEvent.streamId) || null;
    const isLive = LIVE_STATES.has(status);
    const currentIsLive = LIVE_STATES.has(clean(current?.status).toLowerCase());
    const sameStream = !streamId || !current?.streamId || streamId === current.streamId;

    if (isLive && currentIsLive && sameStream) return { session: current, started: false };
    if (isLive) {
      return {
        session: {
          id: streamId ? `stream:${streamId}` : localSessionId(now),
          streamId,
          status: 'live',
          startedAt: now,
          endedAt: null,
        },
        started: true,
      };
    }
    if (!current) return { session: null, started: false };
    if (END_STATES.has(status)) {
      return { session: { ...current, status: 'ended', endedAt: now }, started: false };
    }
    return { session: { ...current, status }, started: false };
  };

  const emptyContributionState = (activeSession = null) => ({
    activeSession,
    participants: {},
    seenProviderEventIds: [],
  });

  const resetSessionContributions = (state, activeSession) => {
    const participants = Object.fromEntries(Object.entries(state?.participants || {}).map(([id, row]) => [id, {
      ...row,
      sessionLikes: 0,
      sessionCoins: 0,
    }]));
    return { activeSession, participants, seenProviderEventIds: [] };
  };

  const baseParticipant = (event, existing = {}) => ({
    participantId: event.participantId,
    username: event.payload?.username || existing.username || '',
    displayName: event.payload?.displayName || existing.displayName || event.payload?.username || event.participantId,
    avatarUrl: event.payload?.avatarUrl || existing.avatarUrl || '',
    sessionLikes: Number(existing.sessionLikes) || 0,
    lifetimeLikes: Number(existing.lifetimeLikes) || 0,
    sessionCoins: Number(existing.sessionCoins) || 0,
    lifetimeCoins: Number(existing.lifetimeCoins) || 0,
    lastContributionAt: Number(existing.lastContributionAt) || 0,
  });

  const applyContribution = (state, event = {}) => {
    const current = state || emptyContributionState();
    if (!event.participantId || !['like', 'gift'].includes(event.type)) return current;
    const providerId = clean(event.providerEventId);
    if (providerId && current.seenProviderEventIds.includes(providerId)) return current;

    const existing = current.participants[event.participantId] || {};
    const row = baseParticipant(event, existing);
    if (event.type === 'like') {
      const delta = positiveNumber(event.payload?.delta);
      if (!delta) return current;
      row.sessionLikes += delta;
      row.lifetimeLikes += delta;
    } else {
      const total = positiveNumber(event.payload?.totalCoins)
        || positiveNumber(event.payload?.unitCoins) * Math.max(1, positiveNumber(event.payload?.repeatCount));
      if (!total) return current;
      row.sessionCoins += total;
      row.lifetimeCoins += total;
    }
    row.lastContributionAt = Number(event.timestamp) || Date.now();

    const seenProviderEventIds = providerId
      ? [...current.seenProviderEventIds, providerId].slice(-MAX_SEEN_IDS)
      : [...current.seenProviderEventIds];
    return {
      activeSession: current.activeSession || null,
      participants: { ...current.participants, [event.participantId]: row },
      seenProviderEventIds,
    };
  };

  const contributionValue = (row, metric, scope) => {
    const prefix = scope === 'lifetime' ? 'lifetime' : 'session';
    const suffix = metric === 'coins' ? 'Coins' : 'Likes';
    return Number(row[`${prefix}${suffix}`]) || 0;
  };

  const rankContributors = (state, options = {}) => {
    const metric = options.metric === 'coins' ? 'coins' : 'likes';
    const scope = options.scope === 'lifetime' ? 'lifetime' : 'session';
    const limit = Math.max(0, Number(options.limit) || 10);
    return Object.values(state?.participants || {})
      .map((row) => ({ ...row, value: contributionValue(row, metric, scope) }))
      .filter((row) => row.value > 0)
      .sort((left, right) => (
        right.value - left.value
        || (Number(right.lastContributionAt) || 0) - (Number(left.lastContributionAt) || 0)
        || String(left.displayName || left.participantId).localeCompare(String(right.displayName || right.participantId))
      ))
      .slice(0, limit);
  };

  return {
    transitionStreamSession,
    emptyContributionState,
    resetSessionContributions,
    applyContribution,
    rankContributors,
  };
}));
