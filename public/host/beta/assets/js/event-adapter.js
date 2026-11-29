(function attachEventAdapter(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.TTDash = Object.assign(root.TTDash || {}, api);
}(typeof globalThis !== 'undefined' ? globalThis : this, function createEventAdapter() {
  const clean = (value) => String(value ?? '').trim();
  const numberOr = (value, fallback) => {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : fallback;
  };

  const unwrap = (input) => {
    let outer = input;
    if (typeof outer === 'string') {
      try { outer = JSON.parse(outer); } catch { return null; }
    }
    if (!outer || typeof outer !== 'object') return null;
    if (outer.parsed && typeof outer.parsed === 'object') return outer.parsed;
    if (typeof outer.raw === 'string') {
      try { return JSON.parse(outer.raw); } catch { return outer; }
    }
    return outer;
  };

  const actorPayload = (data = {}) => {
    const actor = data.actor || {};
    return {
      userId: clean(actor.user_id ?? data.userId ?? data.user_id ?? data.uid),
      username: clean(actor.unique_id ?? data.uniqueId ?? data.unique_id ?? data.username ?? data.userName),
      displayName: clean(actor.display_name ?? data.nickname ?? data.nickName ?? data.displayName ?? data.display_name),
      avatarUrl: clean(
        actor.avatar_url ?? actor.avatar_thumb ?? actor.avatarUrl ?? actor.avatarThumb
        ?? actor.profile_picture_url ?? data.avatarUrl ?? data.avatarThumb
        ?? data.profilePictureUrl ?? data.profile_picture_url ?? data.avatar,
      ),
    };
  };

  const timestampPayload = (data = {}) => {
    const value = data.timestamp ?? data.createTime ?? data.created_at ?? null;
    if (value === null || value === undefined || value === '') return null;
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : value;
  };

  const normalizeKind = (name = '') => {
    const key = clean(name).toLowerCase();
    const aliases = {
      chat: 'comment', comment: 'comment', message: 'comment', chatmessage: 'comment', chat_message: 'comment',
      member: 'join', join: 'join', user_join: 'join',
      gift: 'gift', follow: 'follow', subscribe: 'subscription', subscription: 'subscription', subscribed: 'subscription',
      like: 'like', likes: 'like', digg: 'like', share: 'share', social: 'share',
      roomuser: 'viewer', viewers: 'viewer', onlineuser: 'viewer', stream: 'stream',
    };
    return aliases[key] || null;
  };

  const canonicalMap = {
    'event.chat.message': 'comment',
    'event.gift.received': 'gift',
    'event.like.updated': 'like',
    'event.viewer.count.updated': 'viewer',
    'event.follow.created': 'follow',
    'event.member.joined': 'join',
    'event.share.created': 'share',
    'event.subscription.created': 'subscription',
    'event.stream.status': 'stream',
  };

  const payloadForKind = (kind, data) => {
    if (kind === 'stream') {
      const stream = data.stream || data.room || data;
      return {
        streamId: clean(stream.id ?? stream.stream_id ?? stream.room_id) || null,
        status: clean(stream.status ?? stream.state ?? data.status).toLowerCase() || 'unknown',
        timestamp: timestampPayload(data),
      };
    }
    if (kind === 'viewer') {
      return {
        viewerCount: numberOr(data.room?.viewer_count ?? data.viewerCount ?? data.viewers ?? data.onlineUserCount, 0),
        timestamp: timestampPayload(data),
      };
    }
    const identity = actorPayload(data);
    const base = { ...identity, timestamp: timestampPayload(data) };
    if (kind === 'comment') return { ...base, text: String(data.message ?? data.comment ?? data.text ?? data.msg ?? data.content ?? '') };
    if (kind === 'gift') {
      const gift = data.gift && typeof data.gift === 'object' ? data.gift : {};
      const repeatCount = Math.max(1, numberOr(gift.per_tap_count ?? data.repeatCount ?? data.count, 1));
      const unitCoins = Math.max(0, numberOr(gift.diamonds_per_gift ?? data.diamondCount ?? data.coinCount, 0));
      return {
        ...base,
        giftName: clean(gift.name ?? data.giftName ?? (typeof data.gift === 'string' ? data.gift : '')) || 'Gift',
        giftId: clean(gift.gift_id ?? data.giftId) || null,
        repeatCount,
        unitCoins,
        totalCoins: unitCoins * repeatCount,
      };
    }
    if (kind === 'like') {
      const like = data.like || {};
      return { ...base, delta: Math.max(1, numberOr(like.delta ?? data.likeCount ?? data.count ?? data.likes, 1)), total: numberOr(like.total ?? data.totalLikeCount, null) };
    }
    if (kind === 'subscription') {
      return { ...base, tier: clean(data.subLevel ?? data.level ?? data.subscriptionLevel) || null, months: numberOr(data.month ?? data.months ?? data.streak, null) };
    }
    return base;
  };

  const adaptConnectorEvent = (input) => {
    const event = unwrap(input);
    if (!event) return null;
    const canonicalKind = event.provider_type === 'tiktok' ? canonicalMap[event.type] : null;
    const kind = canonicalKind || normalizeKind(event.event ?? event.type ?? event.action ?? event.cmd);
    const data = canonicalKind ? (event.payload || {}) : (event.data ?? event.payload ?? event);
    if (!kind) {
      const looksLikeComment = data && (data.comment || data.text || data.message || data.msg || data.content);
      if (!looksLikeComment) return null;
      return { kind: 'comment', providerEventId: clean(event.id ?? event.event_id) || null, payload: payloadForKind('comment', data) };
    }
    return {
      kind,
      providerEventId: clean(event.id ?? event.event_id ?? data.eventId ?? data.event_id) || null,
      payload: payloadForKind(kind, data),
    };
  };

  return { adaptConnectorEvent };
}));
