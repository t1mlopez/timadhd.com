(function attachStorage(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.TTDash = Object.assign(root.TTDash || {}, api);
}(typeof globalThis !== 'undefined' ? globalThis : this, function createStorageApi() {
  const DATABASE_NAME = 'ttdash';
  const DATABASE_VERSION = 1;
  const BACKUP_VERSION = 1;
  const MIGRATION_KEY = 'legacyMigrationV1';
  const memoryWarning = {
    mode: 'memory',
    saved: false,
    message: 'Local saving is unavailable; changes will last until this page closes.',
  };

  const clone = (value) => (value === undefined ? undefined : JSON.parse(JSON.stringify(value)));
  const arrayToMap = (items, key = 'id') => new Map((items || []).filter((item) => item && item[key]).map((item) => [item[key], clone(item)]));
  const pruneEventList = (items, { maxMessages = 0, retentionDays = 0, now = Date.now() } = {}) => {
    let retained = [...items];
    if (Number(retentionDays) > 0) {
      const cutoff = now - Number(retentionDays) * 24 * 60 * 60 * 1000;
      retained = retained.filter((item) => Number(item.timestamp || 0) >= cutoff);
    }
    const joins = retained.filter((item) => item.type === 'join');
    let visible = retained.filter((item) => item.type !== 'join');
    visible.sort((left, right) => Number(left.timestamp || 0) - Number(right.timestamp || 0));
    if (Number(maxMessages) > 0 && visible.length > Number(maxMessages)) visible = visible.slice(-Number(maxMessages));
    return [...visible, ...joins].sort((left, right) => Number(left.timestamp || 0) - Number(right.timestamp || 0));
  };

  const validateSnapshot = (snapshot) => {
    if (!snapshot || snapshot.version !== BACKUP_VERSION) throw new Error(`Unsupported backup version: ${snapshot?.version ?? 'missing'}`);
    for (const key of ['participants', 'events', 'sessions', 'meta']) {
      if (!Array.isArray(snapshot[key])) throw new Error(`Invalid backup: ${key} must be an array`);
    }
    if (!snapshot.participants.every((item) => item && typeof item.id === 'string')) throw new Error('Invalid backup: participant id missing');
    if (!snapshot.events.every((item) => item && typeof item.id === 'string')) throw new Error('Invalid backup: event id missing');
    if (!snapshot.sessions.every((item) => item && typeof item.id === 'string')) throw new Error('Invalid backup: session id missing');
    if (!snapshot.meta.every((item) => item && typeof item.key === 'string')) throw new Error('Invalid backup: meta key missing');
    return snapshot;
  };

  const createMemoryStore = (seed = {}) => {
    let participants = arrayToMap(seed.participants);
    let events = arrayToMap(seed.events);
    let sessions = arrayToMap(seed.sessions);
    let meta = arrayToMap(seed.meta, 'key');

    return {
      mode: 'memory',
      async getParticipant(id) { return clone(participants.get(id) || null); },
      async putParticipant(participant) { participants.set(participant.id, clone(participant)); return clone(participant); },
      async listParticipants() { return [...participants.values()].map(clone); },
      async putEvents(items) { (items || []).forEach((item) => events.set(item.id, clone(item))); return items?.length || 0; },
      async listEvents(filters = {}) {
        return [...events.values()]
          .filter((item) => !filters.participantId || item.participantId === filters.participantId)
          .filter((item) => !filters.sessionId || item.sessionId === filters.sessionId)
          .filter((item) => !filters.type || item.type === filters.type)
          .sort((left, right) => Number(left.timestamp || 0) - Number(right.timestamp || 0))
          .map(clone);
      },
      async getSession(id) { return clone(sessions.get(id) || null); },
      async putSession(session) { sessions.set(session.id, clone(session)); return clone(session); },
      async getMeta(key) { return clone(meta.get(key)?.value ?? null); },
      async putMeta(key, value) { meta.set(key, { key, value: clone(value) }); return clone(value); },
      async exportSnapshot(settings = {}) {
        const snapshot = this._snapshot();
        return {
          version: BACKUP_VERSION,
          participants: snapshot.participants.sort((a, b) => a.id.localeCompare(b.id)),
          events: snapshot.events.sort((a, b) => Number(a.timestamp || 0) - Number(b.timestamp || 0) || a.id.localeCompare(b.id)),
          sessions: snapshot.sessions.sort((a, b) => a.id.localeCompare(b.id)),
          meta: snapshot.meta.sort((a, b) => a.key.localeCompare(b.key)),
          settings: clone(settings),
        };
      },
      async importSnapshot(snapshot) {
        validateSnapshot(snapshot);
        this._replace(snapshot);
        return { imported: true, participants: snapshot.participants.length, events: snapshot.events.length };
      },
      async pruneEvents({ maxMessages = 0, retentionDays = 0, now = Date.now() } = {}) {
        const kept = pruneEventList([...events.values()], { maxMessages, retentionDays, now });
        events = arrayToMap(kept);
        return { remaining: events.size };
      },
      _replace(snapshot) {
        participants = arrayToMap(snapshot.participants);
        events = arrayToMap(snapshot.events);
        sessions = arrayToMap(snapshot.sessions);
        meta = arrayToMap(snapshot.meta, 'key');
      },
      _snapshot() {
        return {
          participants: [...participants.values()].map(clone),
          events: [...events.values()].map(clone),
          sessions: [...sessions.values()].map(clone),
          meta: [...meta.values()].map(clone),
        };
      },
    };
  };

  const requestResult = (request) => new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('IndexedDB request failed'));
  });

  const transactionComplete = (transaction) => new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error('IndexedDB transaction failed'));
    transaction.onabort = () => reject(transaction.error || new Error('IndexedDB transaction aborted'));
  });

  const createIndexedDbStore = (db) => ({
    mode: 'durable',
    async getParticipant(id) {
      const transaction = db.transaction('participants', 'readonly');
      return clone((await requestResult(transaction.objectStore('participants').get(id))) || null);
    },
    async putParticipant(participant) {
      const transaction = db.transaction('participants', 'readwrite');
      transaction.objectStore('participants').put(clone(participant));
      await transactionComplete(transaction);
      return clone(participant);
    },
    async listParticipants() {
      const transaction = db.transaction('participants', 'readonly');
      return clone(await requestResult(transaction.objectStore('participants').getAll()));
    },
    async putEvents(items) {
      const transaction = db.transaction('events', 'readwrite');
      (items || []).forEach((item) => transaction.objectStore('events').put(clone(item)));
      await transactionComplete(transaction);
      return items?.length || 0;
    },
    async listEvents(filters = {}) {
      const transaction = db.transaction('events', 'readonly');
      const all = await requestResult(transaction.objectStore('events').getAll());
      return all
        .filter((item) => !filters.participantId || item.participantId === filters.participantId)
        .filter((item) => !filters.sessionId || item.sessionId === filters.sessionId)
        .filter((item) => !filters.type || item.type === filters.type)
        .sort((left, right) => Number(left.timestamp || 0) - Number(right.timestamp || 0));
    },
    async getSession(id) {
      const transaction = db.transaction('sessions', 'readonly');
      return clone((await requestResult(transaction.objectStore('sessions').get(id))) || null);
    },
    async putSession(session) {
      const transaction = db.transaction('sessions', 'readwrite');
      transaction.objectStore('sessions').put(clone(session));
      await transactionComplete(transaction);
      return clone(session);
    },
    async getMeta(key) {
      const transaction = db.transaction('meta', 'readonly');
      const result = await requestResult(transaction.objectStore('meta').get(key));
      return clone(result?.value ?? null);
    },
    async putMeta(key, value) {
      const transaction = db.transaction('meta', 'readwrite');
      transaction.objectStore('meta').put({ key, value: clone(value) });
      await transactionComplete(transaction);
      return clone(value);
    },
    async exportSnapshot(settings = {}) {
      const transaction = db.transaction(['participants', 'events', 'sessions', 'meta'], 'readonly');
      const participants = await requestResult(transaction.objectStore('participants').getAll());
      const events = await requestResult(transaction.objectStore('events').getAll());
      const sessions = await requestResult(transaction.objectStore('sessions').getAll());
      const meta = await requestResult(transaction.objectStore('meta').getAll());
      return {
        version: BACKUP_VERSION,
        participants: participants.sort((a, b) => a.id.localeCompare(b.id)),
        events: events.sort((a, b) => Number(a.timestamp || 0) - Number(b.timestamp || 0) || a.id.localeCompare(b.id)),
        sessions: sessions.sort((a, b) => a.id.localeCompare(b.id)),
        meta: meta.sort((a, b) => a.key.localeCompare(b.key)),
        settings: clone(settings),
      };
    },
    async importSnapshot(snapshot) {
      validateSnapshot(snapshot);
      const transaction = db.transaction(['participants', 'events', 'sessions', 'meta'], 'readwrite');
      const stores = {
        participants: transaction.objectStore('participants'),
        events: transaction.objectStore('events'),
        sessions: transaction.objectStore('sessions'),
        meta: transaction.objectStore('meta'),
      };
      Object.values(stores).forEach((store) => store.clear());
      snapshot.participants.forEach((item) => stores.participants.put(clone(item)));
      snapshot.events.forEach((item) => stores.events.put(clone(item)));
      snapshot.sessions.forEach((item) => stores.sessions.put(clone(item)));
      snapshot.meta.forEach((item) => stores.meta.put(clone(item)));
      await transactionComplete(transaction);
      return { imported: true, participants: snapshot.participants.length, events: snapshot.events.length };
    },
    async pruneEvents({ maxMessages = 0, retentionDays = 0, now = Date.now() } = {}) {
      const readTransaction = db.transaction('events', 'readonly');
      const all = await requestResult(readTransaction.objectStore('events').getAll());
      const kept = pruneEventList(all, { maxMessages, retentionDays, now });
      const writeTransaction = db.transaction('events', 'readwrite');
      const store = writeTransaction.objectStore('events');
      store.clear();
      kept.forEach((item) => store.put(item));
      await transactionComplete(writeTransaction);
      return { remaining: kept.length };
    },
  });

  const openDashboardStore = async ({ indexedDB, localStorage, onStatus = () => {} } = {}) => {
    const fallback = async () => {
      const store = createMemoryStore();
      onStatus(memoryWarning);
      if (localStorage) await migrateLegacyData(store, localStorage);
      return store;
    };
    if (!indexedDB || typeof indexedDB.open !== 'function') return fallback();
    return new Promise((resolve) => {
      let settled = false;
      const useFallback = async () => {
        if (settled) return;
        settled = true;
        resolve(await fallback());
      };
      let request;
      try { request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION); } catch { useFallback(); return; }
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('participants')) db.createObjectStore('participants', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('sessions')) db.createObjectStore('sessions', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'key' });
        if (!db.objectStoreNames.contains('events')) {
          const eventStore = db.createObjectStore('events', { keyPath: 'id' });
          eventStore.createIndex('participantId', 'participantId', { unique: false });
          eventStore.createIndex('sessionId', 'sessionId', { unique: false });
          eventStore.createIndex('type', 'type', { unique: false });
          eventStore.createIndex('timestamp', 'timestamp', { unique: false });
        }
      };
      request.onerror = useFallback;
      request.onblocked = useFallback;
      request.onsuccess = async () => {
        if (settled) { request.result.close(); return; }
        settled = true;
        const store = createIndexedDbStore(request.result);
        if (localStorage) await migrateLegacyData(store, localStorage);
        onStatus({ mode: 'durable', saved: true, message: 'Saved locally in this browser.' });
        resolve(store);
      };
    });
  };

  const safeParse = (raw) => {
    try { return JSON.parse(raw); } catch { return null; }
  };

  async function migrateLegacyData(store, localStorage, now = Date.now()) {
    if (await store.getMeta(MIGRATION_KEY)) return { migrated: false, participants: 0, events: 0 };
    const history = safeParse(localStorage?.getItem('ttdashHistory')) || {};
    const userData = safeParse(localStorage?.getItem('ttdashUserData')) || {};
    const profiles = Array.isArray(userData) ? userData : (userData.profiles || []);
    const profileByKey = new Map(profiles.map((profile) => [String(profile.userKey || ''), profile]));
    const participantByKey = new Map();
    const migratedEvents = [];

    for (const thread of history.threads || []) {
      const id = String(thread.userKey || thread.username || '').trim();
      if (!id) continue;
      const profile = profileByKey.get(id) || {};
      const messages = Array.isArray(thread.messages) ? thread.messages : [];
      participantByKey.set(id, {
        id,
        userId: '',
        username: thread.username || id,
        displayName: thread.displayName || thread.username || id,
        avatarUrl: thread.avatarUrl || '',
        aliases: [id],
        customName: profile.customName || '',
        generalNotes: profile.generalNotes ?? profile.notes ?? '',
        experienceNotes: profile.experienceNotes || '',
        archivedAt: thread.shelvedAt ?? null,
        firstSeenAt: messages.length ? Math.min(...messages.map((item) => Number(item.at) || now)) : now,
        lastSeenAt: Number(thread.lastAt) || now,
        lifetimeLikes: Number(thread.likeCount) || 0,
        lifetimeCoins: Number(thread.coinCount) || 0,
        updatedAt: Math.max(Number(profile.updatedAt) || 0, Number(thread.lastAt) || now),
      });
      for (const message of messages) {
        migratedEvents.push({
          id: message.id || `legacy:${id}:${message.at}:${migratedEvents.length}`,
          providerEventId: null,
          participantId: id,
          sessionId: null,
          type: message.type || 'comment',
          timestamp: Number(message.at) || now,
          text: String(message.text || ''),
          unread: message.unread !== false,
          acknowledgedAt: message.acknowledgedAt || null,
          payload: { coins: Number(message.coins) || 0 },
        });
      }
    }

    for (const profile of profiles) {
      const id = String(profile.userKey || '').trim();
      if (!id || participantByKey.has(id)) continue;
      participantByKey.set(id, {
        id, userId: '', username: id, displayName: id, avatarUrl: '', aliases: [id],
        customName: profile.customName || '', generalNotes: profile.generalNotes ?? profile.notes ?? '', experienceNotes: profile.experienceNotes || '',
        archivedAt: null, firstSeenAt: now, lastSeenAt: now, lifetimeLikes: 0, lifetimeCoins: 0,
        updatedAt: Number(profile.updatedAt) || now,
      });
    }

    for (const participant of participantByKey.values()) await store.putParticipant(participant);
    await store.putEvents(migratedEvents);
    await store.putMeta(MIGRATION_KEY, { migratedAt: now, sourceKeys: ['ttdashHistory', 'ttdashUserData'] });
    return { migrated: true, participants: participantByKey.size, events: migratedEvents.length };
  }

  return { createMemoryStore, openDashboardStore, migrateLegacyData };
}));
