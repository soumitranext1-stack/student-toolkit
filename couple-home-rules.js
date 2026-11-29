"use strict";

/* ===== Study Game — Pure Couple Home, Ring Box, Live Presence & VR Mic Health Rules (v64) =====
   Zero DOM / Zero Firebase dependencies — shared by browser runtime and node:test unit tests. */

(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.CoupleHomeRules = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : this), function () {

  const FRESH_ACTIVITY_MS = 45 * 60 * 1000;
  const ONLINE_WINDOW_MS = 5 * 60 * 1000;
  const ROOM_STALE_MS = 35 * 60 * 1000;

  const GAME_NAME_MAP = Object.freeze({
    ludo: 'Ludo',
    jackaroo: 'Jackaroo',
    uno: 'UNO',
    pool_8ball: '8-Ball Pool',
    chess_arena: 'Chess Arena',
    number_match: 'Number Match',
    ludo_snakes: 'Ludo Express',
    blitz_dots: 'Blitz Dots',
    squad_arena: 'Squad Arena',
    undercover: 'Undercover',
    budget_clash: 'Budget Clash',
    couple_arena: 'Couple Arena'
  });

  const RING_LORE_TEMPLATES = Object.freeze({
    legendary: 'Forged for soulmates who reign together across every arena. Radiates sovereign aura and shields your Couple Home with timeless prestige.',
    epic: 'A luminous oath sealed in starlight and crystal. Amplifies bond warmth and marks every milestone you share together.',
    rare: 'Crafted with delicate jewelwork to celebrate daily devotion, sparkling across your Ring Box and Couple Space.',
    common: 'A heartfelt keepsake symbolizing the first spark of your bond, ready to grow alongside your shared journey.'
  });

  function cleanStr(v, maxLen) {
    return String(v == null ? '' : v).trim().slice(0, maxLen || 200);
  }

  function safeInt(v, fallback) {
    const n = Math.floor(Number(v));
    return Number.isFinite(n) ? n : (fallback || 0);
  }

  /* ===== 1. Ring Detail Stats (Charm, Protection, Love Bonus, Lore) ===== */
  function getRingDetailStats(ringObj) {
    const r = ringObj && typeof ringObj === 'object' ? ringObj : {};
    const price = Math.max(0, safeInt(r.price, 0));
    const charm = Math.max(10, safeInt(r.charm, Math.max(20, Math.round(price * 0.2))));
    const tier = Math.max(1, Math.min(7, safeInt(r.tier, 3)));
    const rarity = cleanStr(r.rarity || (tier >= 6 ? 'legendary' : tier >= 5 ? 'epic' : tier >= 3 ? 'rare' : 'common'), 24).toLowerCase();

    // Protection (Guard Shield power) & Love Bonus scale deterministically with ring tier & charm
    const protection = Math.max(
      15,
      safeInt(r.protection, Math.round((charm * 0.65) + (tier * 35) + (price >= 10000 ? 180 : 0)))
    );
    const loveBonus = Math.max(
      25,
      safeInt(r.loveBonus, Math.round((charm * 1.15) + (tier * 50)))
    );
    const weddingDays = Math.max(1, safeInt(r.weddingDays, tier >= 5 ? 14 : 7));

    const source = cleanStr(r.source || 'store', 24).toLowerCase();
    const sourceLabel = source === 'activity'
      ? 'Activity Exclusive'
      : (source === 'family'
        ? 'Family Milestone'
        : (price >= 10000 ? 'Royal Vault' : 'Wedding Boutique'));

    const customStory = cleanStr(r.story || r.lore || '', 320);
    const fallbackNote = cleanStr(r.note || '', 180);
    const lore = customStory || (
      fallbackNote
        ? `${fallbackNote}. ${RING_LORE_TEMPLATES[rarity] || RING_LORE_TEMPLATES.rare}`
        : (RING_LORE_TEMPLATES[rarity] || RING_LORE_TEMPLATES.rare)
    );

    return {
      id: cleanStr(r.id, 64),
      name: cleanStr(r.name || 'Couple Ring', 64),
      art: cleanStr(r.art || 'diamond', 48),
      rarity,
      tier,
      price,
      charm,
      protection,
      loveBonus,
      weddingDays,
      source,
      sourceLabel,
      lore
    };
  }

  /* ===== 2. Couple Home & Ring Box Summary (Unlimited CP Rings for One Partner) ===== */
  function collectUserRingCounts(userObj, ringCatalogList) {
    const catalog = Array.isArray(ringCatalogList) ? ringCatalogList : [];
    const byId = new Map();
    catalog.forEach((r) => {
      if (r && r.id) byId.set(r.id, r);
    });
    const isKnownRing = (id) => (byId.size > 0 ? byId.has(id) : Boolean(id && String(id).includes('ring')));

    const counts = new Map();
    const acquiredAtMap = new Map();

    const bumpAtLeast = (id, minCnt, ts) => {
      if (!isKnownRing(id)) return;
      const cur = counts.get(id) || 0;
      counts.set(id, Math.max(cur, Math.max(1, safeInt(minCnt, 1))));
      if (ts && (!acquiredAtMap.has(id) || ts > acquiredAtMap.get(id))) {
        acquiredAtMap.set(id, ts);
      }
    };

    if (userObj && Array.isArray(userObj.ownedRings)) {
      userObj.ownedRings.forEach((id) => bumpAtLeast(id, 1, 0));
    }

    const wallet = userObj && userObj.giftWallet && typeof userObj.giftWallet === 'object'
      ? userObj.giftWallet : {};
    Object.entries(wallet).forEach(([id, cnt]) => {
      const n = safeInt(cnt, 0);
      if (n > 0) bumpAtLeast(id, n, 0);
    });

    if (userObj && Array.isArray(userObj.bonds)) {
      userObj.bonds.forEach((b) => {
        if (b && b.type === 'couple' && b.giftId) {
          bumpAtLeast(b.giftId, 1, safeInt(b.since, 0));
        }
      });
    }

    if (userObj && userObj.equippedRing) {
      bumpAtLeast(userObj.equippedRing, 1, 0);
    }

    // Unlimited CP rings collected with partner in bffState.coupleRings
    const cpRings = userObj && userObj.bffState && Array.isArray(userObj.bffState.coupleRings)
      ? userObj.bffState.coupleRings
      : [];
    cpRings.forEach((entry) => {
      if (!entry || !entry.ringId || !isKnownRing(entry.ringId)) return;
      const id = entry.ringId;
      const prev = counts.get(id) || 0;
      const entryCnt = Math.max(1, safeInt(entry.count, 1));
      counts.set(id, Math.max(prev, entryCnt));
      const ts = safeInt(entry.acquiredAt, 0);
      if (ts && (!acquiredAtMap.has(id) || ts > acquiredAtMap.get(id))) {
        acquiredAtMap.set(id, ts);
      }
    });

    const items = [];
    counts.forEach((count, id) => {
      const def = byId.get(id) || { id, name: id, art: 'diamond', tier: 4, price: 2500, charm: 500 };
      items.push({
        ...getRingDetailStats(def),
        count,
        acquiredAt: acquiredAtMap.get(id) || 0,
        equipped: Boolean(userObj && userObj.equippedRing === id)
      });
    });

    items.sort((a, b) => {
      if (b.equipped !== a.equipped) return (b.equipped ? 1 : 0) - (a.equipped ? 1 : 0);
      if (b.tier !== a.tier) return b.tier - a.tier;
      return b.price - a.price;
    });

    const totalRingCount = items.reduce((sum, it) => sum + Math.max(1, it.count), 0);
    return {
      items,
      uniqueCount: items.length,
      totalCount: totalRingCount
    };
  }

  function resolveCoupleHomeSummary(userObj, allUsersList, giftEventsList, ringCatalogList, nowMs) {
    const now = safeInt(nowMs, Date.now()) || Date.now();
    const u = userObj && typeof userObj === 'object' ? userObj : {};
    const usersArr = Array.isArray(allUsersList) ? allUsersList : [];
    const eventsArr = Array.isArray(giftEventsList) ? giftEventsList : [];

    const bonds = Array.isArray(u.bonds) ? u.bonds : [];
    const cpBond = bonds.find((b) => b && (b.type === 'couple' || b.type === 'cp') && (b.partnerUid || b.uid)) || null;
    const cpPartnerUid = cpBond ? String(cpBond.partnerUid || cpBond.uid) : '';
    const partnerDoc = cpBond && cpPartnerUid
      ? (usersArr.find((x) => x && x.uid === cpPartnerUid) || {
          uid: cpPartnerUid,
          name: cpBond.partnerName || cpBond.name || 'Partner',
          avatar: cpBond.partnerAvatar || 'av_g2',
          frame: 'none'
        })
      : null;

    const ringBox = collectUserRingCounts(u, ringCatalogList);

    // Filter recent gifts between the couple (or received rings/gifts if solo)
    const recentGifts = eventsArr
      .filter((ev) => {
        if (!ev || !ev.giftId) return false;
        if (partnerDoc && partnerDoc.uid) {
          const a = String(ev.fromUid || '');
          const b = String(ev.toUid || '');
          const uId = String(u.uid || '');
          const pId = String(partnerDoc.uid || '');
          return (a === uId && b === pId) || (a === pId && b === uId);
        }
        return String(ev.toUid || '') === String(u.uid || '');
      })
      .sort((a, b) => safeInt(b.ts, 0) - safeInt(a.ts, 0))
      .slice(0, 30);

    const daysTogether = cpBond && cpBond.since
      ? Math.max(1, Math.floor((now - safeInt(cpBond.since, now)) / 86400000) + 1)
      : 0;

    const ringLoveSum = ringBox.items.reduce((acc, it) => acc + (it.loveBonus * Math.max(1, it.count)), 0);
    const giftLoveSum = recentGifts.reduce((acc, ev) => acc + Math.max(10, safeInt(ev.charm, 0)), 0);
    const bondBaseLove = cpBond ? (Math.max(1, safeInt(cpBond.level, 1)) * 200 + daysTogether * 35) : 0;
    const blessings = Math.max(0, safeInt(u.coupleBlessings, 0) + safeInt(cpBond && cpBond.blessings, 0));

    const loveScore = Math.max(0, bondBaseLove + ringLoveSum + giftLoveSum + (blessings * 25));
    const loveLevel = Math.max(1, Math.min(99, Math.floor(Math.sqrt(loveScore / 120)) + 1));

    return {
      hasPartner: Boolean(cpBond && partnerDoc),
      bond: cpBond,
      partner: partnerDoc,
      daysTogether,
      loveScore,
      loveLevel,
      blessings,
      ringsOwnedCount: ringBox.uniqueCount,
      totalRingsCollected: ringBox.totalCount,
      ringItems: ringBox.items,
      recentGifts
    };
  }

  /* ===== 3. Live Friend Presence Classification for Message Tab ===== */
  function isPresenceUserOnline(u, nowMs) {
    if (!u || typeof u !== 'object') return false;
    if (u.accountType === 'guest' && !u.online) return false;
    const now = safeInt(nowMs, Date.now()) || Date.now();
    const lsTs = safeInt(u.lastSeen, 0);
    if (u.online === false && lsTs > 0 && (now - lsTs) >= ONLINE_WINDOW_MS) return false;
    if (lsTs > 0 && (now - lsTs) < ONLINE_WINDOW_MS) return true;
    if (u.online === true && (lsTs === 0 || (now - lsTs) < 30 * 60 * 1000)) return true;
    return false;
  }

  function findActiveVrRoomForUser(targetUid, partyRoomsList, nowMs) {
    if (!targetUid || !Array.isArray(partyRoomsList)) return null;
    const now = safeInt(nowMs, Date.now()) || Date.now();
    const tUid = String(targetUid);

    for (let i = 0; i < partyRoomsList.length; i++) {
      const rm = partyRoomsList[i];
      if (!rm || rm.status === 'closed') continue;
      // Check seats first
      const seats = rm.seats && typeof rm.seats === 'object' ? rm.seats : {};
      const seatMatch = Object.values(seats).some((s) => s && String(s.uid) === tUid);
      if (seatMatch) {
        return { roomId: String(rm.id || ''), roomTitle: cleanStr(rm.title || 'Voice Room', 48) };
      }
      // Check fresh members map
      const mb = rm.members && rm.members[tUid];
      if (mb && (!mb.lastSeen || (now - safeInt(mb.lastSeen, 0)) < ROOM_STALE_MS)) {
        return { roomId: String(rm.id || ''), roomTitle: cleanStr(rm.title || 'Voice Room', 48) };
      }
    }
    return null;
  }

  function resolveLiveFriendPresence(userObj, partyRoomsList, nowMs) {
    const now = safeInt(nowMs, Date.now()) || Date.now();
    if (!userObj || !userObj.uid) {
      return {
        status: 'offline',
        isOnline: false,
        label: 'Offline',
        subLabel: '',
        badgeCls: 'off',
        actionType: null,
        actionLabel: '',
        roomId: '',
        roomCode: '',
        gameId: '',
        gameName: ''
      };
    }

    // 1. Live check against active VR rooms first (highest priority, never stale)
    const liveVr = findActiveVrRoomForUser(userObj.uid, partyRoomsList, now);
    if (liveVr && liveVr.roomId) {
      return {
        status: 'vr',
        isOnline: true,
        label: 'In VR',
        subLabel: liveVr.roomTitle,
        badgeCls: 'vr',
        actionType: 'enter_vr',
        actionLabel: 'Enter',
        roomId: liveVr.roomId,
        roomCode: '',
        gameId: 'party',
        gameName: liveVr.roomTitle
      };
    }

    const on = isPresenceUserOnline(userObj, now);
    const act = userObj.activity && typeof userObj.activity === 'object' ? userObj.activity : null;
    const fresh = !act || !act.updatedAt || (now - safeInt(act.updatedAt, 0)) < FRESH_ACTIVITY_MS;

    // 2. User activity explicitly says party / VR
    if (on && act && fresh && (act.type === 'party' || act.type === 'vr')) {
      const rId = cleanStr(act.roomId || '', 80);
      const rTitle = cleanStr(act.roomTitle || act.gameName || 'Voice Room', 48);
      return {
        status: 'vr',
        isOnline: true,
        label: 'In VR',
        subLabel: rTitle,
        badgeCls: 'vr',
        actionType: rId ? 'enter_vr' : null,
        actionLabel: rId ? 'Enter' : '',
        roomId: rId,
        roomCode: cleanStr(act.roomCode || '', 24),
        gameId: 'party',
        gameName: rTitle
      };
    }

    // 3. User activity says playing a game
    if (on && act && fresh && (act.type === 'playing' || act.type === 'game') && (act.gameId || act.gameName)) {
      const gId = cleanStr(act.gameId || 'ludo', 32).toLowerCase();
      const gName = cleanStr(act.gameName || GAME_NAME_MAP[gId] || 'Game', 36).replace(/\s+(Royal|Garden)$/i, '');
      return {
        status: 'game',
        isOnline: true,
        label: 'In Game',
        subLabel: gName,
        badgeCls: 'game',
        actionType: 'live_watch',
        actionLabel: 'Live Watch',
        roomId: cleanStr(act.roomId || '', 80),
        roomCode: cleanStr(act.roomCode || '', 24),
        gameId: gId,
        gameName: gName
      };
    }

    // 4. Online
    if (on) {
      return {
        status: 'online',
        isOnline: true,
        label: 'Online',
        subLabel: '',
        badgeCls: 'on',
        actionType: null,
        actionLabel: '',
        roomId: '',
        roomCode: '',
        gameId: '',
        gameName: ''
      };
    }

    // 5. Offline
    return {
      status: 'offline',
      isOnline: false,
      label: 'Offline',
      subLabel: '',
      badgeCls: 'off',
      actionType: null,
      actionLabel: '',
      roomId: '',
      roomCode: '',
      gameId: '',
      gameName: ''
    };
  }

  /* ===== 4. VR Mic Off/On Stream & Pipeline Health Evaluator ===== */
  function inspectTrackList(stream) {
    if (!stream || typeof stream.getAudioTracks !== 'function') {
      return { count: 0, liveCount: 0, mutedCount: 0 };
    }
    const tracks = stream.getAudioTracks() || [];
    let liveCount = 0;
    let mutedCount = 0;
    for (let i = 0; i < tracks.length; i++) {
      const t = tracks[i];
      if (!t) continue;
      if (t.readyState === 'live') liveCount++;
      if (t.muted === true) mutedCount++;
    }
    return { count: tracks.length, liveCount, mutedCount };
  }

  function evaluateMicRefreshNeed(opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const rawInfo = inspectTrackList(o.rawStream);
    const procInfo = inspectTrackList(o.processedStream);
    const ctxState = cleanStr(o.audioCtxState || '', 24).toLowerCase();
    const hqChanged = Boolean(o.hqChanged);
    const hasAnalyser = o.hasAnalyser !== false;

    const rawEndedOrMissing = rawInfo.count === 0 || rawInfo.liveCount === 0;
    const rawHardwareMuted = rawInfo.count > 0 && rawInfo.mutedCount === rawInfo.count && Boolean(o.fromToggle);
    const needsCapture = rawEndedOrMissing || rawHardwareMuted || hqChanged;
    const needsPipelineRebuild = needsCapture || procInfo.count === 0 || procInfo.liveCount === 0 || !hasAnalyser;
    const needsContextResume = ctxState === 'suspended' || ctxState === 'interrupted';
    const needsPeerTrackSync = needsCapture || needsPipelineRebuild || Boolean(o.fromToggle);

    return {
      needsCapture,
      needsPipelineRebuild,
      needsContextResume,
      needsPeerTrackSync,
      rawLiveCount: rawInfo.liveCount,
      processedLiveCount: procInfo.liveCount
    };
  }

  return {
    FRESH_ACTIVITY_MS,
    ONLINE_WINDOW_MS,
    ROOM_STALE_MS,
    GAME_NAME_MAP,
    getRingDetailStats,
    collectUserRingCounts,
    resolveCoupleHomeSummary,
    isPresenceUserOnline,
    findActiveVrRoomForUser,
    resolveLiveFriendPresence,
    evaluateMicRefreshNeed
  };
});
