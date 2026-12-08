(function attachDashboardModel(root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.TTDash = Object.assign(root.TTDash || {}, api);
}(typeof globalThis !== 'undefined' ? globalThis : this, function createDashboardModel(root) {
  const EVENT_TYPES = new Set(['comment', 'join', 'like', 'gift', 'share', 'follow', 'subscription', 'stream']);
  const CONVERSATION_EVENT_TYPES = Object.freeze(['comment', 'gift', 'share', 'follow', 'subscription']);

  const cleanString = (value) => String(value ?? '').trim();

  const normalizeIdentity = (input = {}) => {
    const userId = cleanString(input.userId ?? input.user_id ?? input.uid);
    const username = [input.uniqueId, input.unique_id, input.username, input.userName, input.user_name]
      .map((value) => cleanString(value).replace(/^@/, ''))
      .find((value) => value && !/^\d+$/.test(value)) || '';
    const displayName = cleanString(input.displayName ?? input.display_name ?? input.nickname ?? input.nickName) || username || 'Guest';
    const id = userId || username.toLowerCase() || `guest:${displayName.toLowerCase()}`;
    const avatarUrl = cleanString(
      input.avatarUrl ?? input.avatar_url ?? input.avatarThumb ?? input.avatar_thumb
      ?? input.profilePictureUrl ?? input.profile_picture_url ?? input.avatar,
    );
    return { id, userId, username: username || displayName, displayName, avatarUrl };
  };

  const createParticipant = (identity, now = Date.now()) => ({
    id: identity.id,
    userId: identity.userId || '',
    username: identity.username || identity.displayName || 'Guest',
    displayName: identity.displayName || identity.username || 'Guest',
    avatarUrl: identity.avatarUrl || '',
    aliases: [...new Set([identity.userId, identity.username].filter(Boolean))],
    customName: '',
    generalNotes: '',
    experienceNotes: '',
    archivedAt: null,
    firstSeenAt: now,
    lastSeenAt: now,
    lifetimeLikes: 0,
    lifetimeCoins: 0,
    updatedAt: now,
  });

  const mergeParticipant = (participant, identity, now = Date.now()) => ({
    ...participant,
    userId: identity.userId || participant.userId || '',
    username: identity.username || participant.username,
    displayName: identity.displayName || participant.displayName,
    avatarUrl: identity.avatarUrl || participant.avatarUrl || '',
    aliases: [...new Set([...(participant.aliases || []), identity.userId, identity.username].filter(Boolean))],
    lastSeenAt: now,
    updatedAt: now,
  });

  const mergePersistedParticipant = (thread, participant = {}) => {
    const merged = {
      ...thread,
      username: (/^\d+$/.test(String(participant.username || '').trim()) ? '' : participant.username)
        || (/^\d+$/.test(String(thread.username || '').trim()) ? '' : thread.username)
        || [participant.displayName, thread.displayName].find((value) => value && !/^\d+$/.test(String(value).trim())) || 'Guest',
      displayName: [participant.displayName, thread.displayName, participant.username, thread.username].find((value) => value && !/^\d+$/.test(String(value).trim())) || 'Guest',
      avatarUrl: participant.avatarUrl || thread.avatarUrl,
    };
    if (Object.prototype.hasOwnProperty.call(participant, 'archivedAt')) {
      merged.shelvedAt = participant.archivedAt;
    }
    return merged;
  };

  const createEvent = (input = {}) => {
    const type = EVENT_TYPES.has(input.type) ? input.type : 'comment';
    const timestamp = Number(input.timestamp);
    return {
      id: cleanString(input.id) || `event:${Date.now()}:${Math.random().toString(36).slice(2)}`,
      providerEventId: cleanString(input.providerEventId) || null,
      participantId: cleanString(input.participantId) || null,
      sessionId: cleanString(input.sessionId) || null,
      type,
      timestamp: Number.isFinite(timestamp) ? timestamp : Date.now(),
      text: String(input.text ?? ''),
      unread: input.unread !== false,
      acknowledgedAt: Number.isFinite(Number(input.acknowledgedAt)) && input.acknowledgedAt !== null
        ? Number(input.acknowledgedAt)
        : null,
      payload: input.payload && typeof input.payload === 'object' ? { ...input.payload } : {},
    };
  };

  const typeIsVisible = (eventType, filters = {}) => eventType !== 'join' && filters[eventType] !== false;

  const eventStartsConversation = (eventType) => CONVERSATION_EVENT_TYPES.includes(eventType);

  const visibleConversationEventTypes = (filters = {}) => (
    CONVERSATION_EVENT_TYPES.filter((eventType) => typeIsVisible(eventType, filters))
  );

  const sanitizeDashboardSnapshot = (snapshot = {}) => {
    const output = { ...snapshot };
    if (Array.isArray(snapshot.events)) {
      output.events = snapshot.events.filter((item) => item?.type !== 'join').map((item) => ({ ...item }));
    }
    if (Array.isArray(snapshot.threads)) {
      output.threads = snapshot.threads.map((thread) => {
        const messages = Array.isArray(thread.messages)
          ? thread.messages.filter((message) => message?.type !== 'join').map((message) => ({ ...message }))
          : [];
        const unreadMessages = messages.filter((message) => message.unread !== false);
        return {
          ...thread,
          messages,
          lastAt: messages.reduce((latest, message) => Math.max(latest, Number(message.at) || 0), 0),
          unread: unreadMessages.length,
          firstUnreadAt: unreadMessages[0]?.at ?? null,
        };
      }).filter((thread) => thread.messages.length > 0);
      const participantIds = new Set(output.threads.map((thread) => thread.userKey));
      if (Array.isArray(snapshot.order)) output.order = snapshot.order.filter((id) => participantIds.has(id));
      if (snapshot.openUser && !participantIds.has(snapshot.openUser)) output.openUser = null;
    }
    if (snapshot.settings && typeof snapshot.settings === 'object') {
      output.settings = { ...snapshot.settings };
      ['rawFeedIncludeJoins', 'crowdIncludeJoins', 'eventFilterJoins'].forEach((key) => delete output.settings[key]);
    }
    return output;
  };

  const oldestUnacknowledgedAt = (events = [], filters = {}) => {
    const matches = events
      .filter((item) => typeIsVisible(item.type, filters) && !item.acknowledgedAt)
      .map((item) => Number(item.timestamp))
      .filter(Number.isFinite);
    return matches.length ? Math.min(...matches) : null;
  };

  const acknowledgeVisibleEvents = (events = [], filters = {}, at = Date.now()) => events.map((item) => (
    typeIsVisible(item.type, filters) && !item.acknowledgedAt
      ? { ...item, unread: false, acknowledgedAt: at }
      : { ...item }
  ));

  const archiveConversation = (participant, events = [], at = Date.now()) => ({
    participant: { ...participant, archivedAt: at, updatedAt: at },
    events: events.map((item) => ({ ...item, unread: false, acknowledgedAt: item.acknowledgedAt || at })),
  });

  const reviveForEvent = (participant, event, filters = {}) => (
    eventStartsConversation(event.type) && typeIsVisible(event.type, filters)
      ? { ...participant, archivedAt: null, lastSeenAt: event.timestamp, updatedAt: event.timestamp }
      : { ...participant }
  );

  const selectVisibleConversations = (threads = [], options = {}) => {
    const queueFilter = options.queueFilter || 'all';
    const search = cleanString(options.search).toLowerCase();
    const eventFilters = options.eventFilters || {};
    const profiles = options.profiles || new Map();
    const now = Number.isFinite(Number(options.now)) ? Number(options.now) : Date.now();
    const profileFor = (userKey) => (
      typeof profiles.get === 'function' ? profiles.get(userKey) : profiles[userKey]
    ) || {};
    const matchesQueue = (thread, visibleMessages) => {
      if (queueFilter === 'archived') return Boolean(thread.shelvedAt);
      if (thread.shelvedAt) return false;
      if (queueFilter === 'unread') return visibleMessages.some((message) => message.unread !== false);
      if (queueFilter === 'priority') return Boolean(thread.priority);
      if (queueFilter === 'nonpriority') return !thread.priority;
      if (queueFilter === 'recent') {
        const latestVisibleAt = visibleMessages.reduce((latest, message) => Math.max(latest, Number(message.at ?? message.timestamp) || 0), 0);
        return now - latestVisibleAt < 5 * 60 * 1000;
      }
      return true;
    };
    return threads
      .map((thread) => ({
        thread,
        visibleMessages: (thread.messages || []).filter((message) => (
          eventStartsConversation(message.type) && typeIsVisible(message.type, eventFilters)
        )),
      }))
      .filter(({ visibleMessages }) => visibleMessages.length > 0)
      .filter(({ thread, visibleMessages }) => matchesQueue(thread, visibleMessages))
      .filter(({ thread, visibleMessages }) => {
        if (!search) return true;
        const profile = profileFor(thread.userKey);
        return [thread.username, thread.displayName, profile.customName, profile.generalNotes, profile.experienceNotes]
          .some((value) => cleanString(value).toLowerCase().includes(search))
          || visibleMessages.some((message) => cleanString(message.text).toLowerCase().includes(search));
      });
  };

  const compareNullableNumbers = (left, right, direction) => {
    const leftValue = Number.isFinite(Number(left)) ? Number(left) : Number.POSITIVE_INFINITY;
    const rightValue = Number.isFinite(Number(right)) ? Number(right) : Number.POSITIVE_INFINITY;
    const comparison = leftValue - rightValue;
    return direction === 'reverse' ? -comparison : comparison;
  };

  const sortConversations = (rows = [], options = {}) => {
    const basis = options.basis === 'recent' ? 'recent' : 'wait';
    const direction = options.direction === 'reverse' ? 'reverse' : 'forward';
    const priorityFirst = options.priorityFirst !== false;
    return [...rows].sort((left, right) => {
      if (priorityFirst && Boolean(left.priority) !== Boolean(right.priority)) return left.priority ? -1 : 1;
      const field = basis === 'recent' ? 'latestAt' : 'waitAt';
      const byTime = compareNullableNumbers(left[field], right[field], direction);
      if (byTime) return byTime;
      return String(left.participantId || '').localeCompare(String(right.participantId || ''));
    });
  };

  const runDebugScenario = (items = [], initialState = {}) => {
    const participants = Object.fromEntries(Object.entries(initialState.participants || {}).map(([id, value]) => [id, { ...value }]));
    const eventsByParticipant = Object.fromEntries(Object.entries(initialState.eventsByParticipant || {}).map(([id, value]) => [id, value.map((item) => ({ ...item }))]));
    const dashboardApi = root.TTDash || {};
    let contributions = initialState.contributions
      ? JSON.parse(JSON.stringify(initialState.contributions))
      : dashboardApi.emptyContributionState?.(initialState.activeSession || null);
    if (!contributions) contributions = { activeSession: null, participants: {}, seenProviderEventIds: [] };

    for (const rawItem of items) {
      const item = createEvent(rawItem);
      if (item.type === 'stream') {
        const transition = dashboardApi.transitionStreamSession?.(contributions.activeSession, item.payload, item.timestamp);
        if (transition?.started) contributions = dashboardApi.resetSessionContributions(contributions, transition.session);
        else if (transition) contributions = { ...contributions, activeSession: transition.session };
        continue;
      }
      if (!item.participantId) continue;
      if (!eventStartsConversation(item.type)) {
        if (dashboardApi.applyContribution) contributions = dashboardApi.applyContribution(contributions, item);
        continue;
      }
      const existing = participants[item.participantId] || createParticipant({
        id: item.participantId,
        username: item.payload.username || item.participantId,
        displayName: item.payload.displayName || item.payload.username || item.participantId,
        avatarUrl: item.payload.avatarUrl || '',
      }, item.timestamp);
      participants[item.participantId] = reviveForEvent(existing, item, {});
      eventsByParticipant[item.participantId] = [...(eventsByParticipant[item.participantId] || []), item];
      if (dashboardApi.applyContribution) contributions = dashboardApi.applyContribution(contributions, item);
    }

    const queue = sortConversations(Object.values(participants)
      .filter((participant) => !participant.archivedAt)
      .map((participant) => {
        const participantEvents = eventsByParticipant[participant.id] || [];
        return {
          participantId: participant.id,
          priority: Boolean(participant.priority),
          waitAt: oldestUnacknowledgedAt(participantEvents, {}),
          latestAt: participantEvents.reduce((latest, item) => Math.max(latest, Number(item.timestamp) || 0), 0),
        };
      }), { basis: 'wait', direction: 'forward', priorityFirst: true });

    return { participants, eventsByParticipant, contributions, queue };
  };

  return {
    normalizeIdentity,
    createParticipant,
    mergeParticipant,
    mergePersistedParticipant,
    createEvent,
    oldestUnacknowledgedAt,
    acknowledgeVisibleEvents,
    archiveConversation,
    eventStartsConversation,
    visibleConversationEventTypes,
    sanitizeDashboardSnapshot,
    selectVisibleConversations,
    reviveForEvent,
    sortConversations,
    runDebugScenario,
  };
}));
