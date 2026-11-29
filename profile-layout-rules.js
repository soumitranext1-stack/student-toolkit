"use strict";
/* =====================================================================
   PURE PROFILE LAYOUT, MOMENTS, GUARD & FAMILY RULES ENGINE
   - Zero DOM dependencies so node:test can verify every invariant cleanly
   ===================================================================== */

const ProfileLayoutRules = (() => {
  const MAX_MOMENTS = 12;
  const MAX_MOMENT_LEN = 160;

  const MOMENT_MOODS = [
    { id: 'vibe', icon: '✨', label: 'Daily Vibe' },
    { id: 'win', icon: '🏆', label: 'Big Win' },
    { id: 'party', icon: '🎤', label: 'Voice Room' },
    { id: 'music', icon: '🎵', label: 'Music' },
    { id: 'love', icon: '💖', label: 'Duo Mood' }
  ];

  function getMoodMeta(moodId) {
    const id = String(moodId || 'vibe').toLowerCase();
    return MOMENT_MOODS.find(m => m.id === id) || MOMENT_MOODS[0];
  }

  function sanitizeMomentText(raw) {
    return String(raw || '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, MAX_MOMENT_LEN);
  }

  function normalizeMoments(rawList) {
    if (!Array.isArray(rawList)) return [];
    const seen = new Set();
    const out = [];
    for (const item of rawList) {
      if (!item || typeof item !== 'object') continue;
      const text = sanitizeMomentText(item.text);
      if (!text) continue;
      const id = String(item.id || ('m_' + Number(item.ts || 0) + '_' + out.length)).trim();
      if (!id || seen.has(id)) continue;
      seen.add(id);
      const moodMeta = getMoodMeta(item.mood);
      const likedBy = Array.isArray(item.likedBy)
        ? [...new Set(item.likedBy.map(String).filter(Boolean))].slice(-100)
        : [];
      const ts = Math.max(0, Number(item.ts || Date.now()));
      out.push({
        id,
        text,
        mood: moodMeta.id,
        moodIcon: moodMeta.icon,
        moodLabel: moodMeta.label,
        ts,
        likedBy,
        likes: Math.max(likedBy.length, Math.max(0, Math.floor(Number(item.likes || 0))))
      });
    }
    return out
      .sort((a, b) => Number(b.ts || 0) - Number(a.ts || 0))
      .slice(0, MAX_MOMENTS);
  }

  function addProfileMoment(existingList, { text = '', mood = 'vibe', now = Date.now() } = {}) {
    const cleanText = sanitizeMomentText(text);
    if (!cleanText) {
      return { ok: false, error: 'Write a short moment before posting.', moments: normalizeMoments(existingList) };
    }
    const moodMeta = getMoodMeta(mood);
    const ts = Math.max(1, Number(now) || Date.now());
    const moment = {
      id: `mom_${ts.toString(36)}_${Math.floor(Math.random() * 1000).toString(36)}`,
      text: cleanText,
      mood: moodMeta.id,
      moodIcon: moodMeta.icon,
      moodLabel: moodMeta.label,
      ts,
      likedBy: [],
      likes: 0
    };
    const next = normalizeMoments([moment, ...(Array.isArray(existingList) ? existingList : [])]);
    return { ok: true, moment, moments: next };
  }

  function removeProfileMoment(existingList, momentId) {
    const id = String(momentId || '').trim();
    const list = normalizeMoments(existingList);
    if (!id) return list;
    return list.filter(m => m.id !== id);
  }

  function toggleMomentLike(existingList, momentId, actorUid) {
    const id = String(momentId || '').trim();
    const actor = String(actorUid || '').trim();
    const list = normalizeMoments(existingList);
    if (!id || !actor) return { changed: false, liked: false, moments: list };
    let liked = false;
    let changed = false;
    const next = list.map(m => {
      if (m.id !== id) return m;
      changed = true;
      const set = new Set(m.likedBy || []);
      if (set.has(actor)) {
        set.delete(actor);
        liked = false;
      } else {
        set.add(actor);
        liked = true;
      }
      const nextLikedBy = Array.from(set).slice(-100);
      return { ...m, likedBy: nextLikedBy, likes: nextLikedBy.length };
    });
    return { changed, liked, moments: next };
  }

  function formatRelativeMomentTime(ts, now = Date.now()) {
    const diffMs = Math.max(0, Number(now || Date.now()) - Number(ts || 0));
    const min = Math.floor(diffMs / 60000);
    if (min < 1) return 'Just now';
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h ago`;
    const day = Math.floor(hr / 24);
    if (day < 30) return `${day}d ago`;
    return `${Math.floor(day / 30)}mo ago`;
  }

  function resolveProfileGuardSummary(userObj, partyRoomsList) {
    const u = userObj || {};
    const uidStr = String(u.uid || '').trim();
    const rooms = Array.isArray(partyRoomsList) ? partyRoomsList : [];
    const owned = u.ownedRoom && u.ownedRoom.unlocked ? u.ownedRoom : null;
    const liveOwned = owned
      ? rooms.find(r => r && (r.id === owned.roomId || (r.isOwnedRoom && String(r.ownerUid || '') === uidStr)))
      : null;

    const rawMyGuards = [
      ...(Array.isArray(owned?.guards) ? owned.guards : []),
      ...(Array.isArray(liveOwned?.guards) ? liveOwned.guards : [])
    ];
    const guardByUid = new Map();
    for (const g of rawMyGuards) {
      if (!g || !g.uid) continue;
      const gUid = String(g.uid);
      if (!guardByUid.has(gUid)) {
        guardByUid.set(gUid, {
          uid: gUid,
          name: String(g.name || 'Guardian').slice(0, 24),
          avatar: g.avatar || 'av_b1',
          frame: g.frame || 'none'
        });
      }
    }
    const myRoomGuards = Array.from(guardByUid.values());

    const guardingRooms = [];
    if (uidStr) {
      for (const rm of rooms) {
        if (!rm || !Array.isArray(rm.guards)) continue;
        if (rm.guards.some(g => g && String(g.uid || '') === uidStr)) {
          guardingRooms.push({
            roomId: String(rm.id || ''),
            title: String(rm.title || 'Voice Room').slice(0, 32),
            fixedId: String(rm.fixedId || '')
          });
        }
      }
    }

    return {
      hasOwnedRoom: Boolean(owned),
      ownedRoomTitle: owned ? String(liveOwned?.title || owned.title || 'My Room') : '',
      myRoomGuards,
      guardingRooms,
      totalCount: myRoomGuards.length + guardingRooms.length
    };
  }

  function resolveProfileFamilySummary(userObj, clansList) {
    const u = userObj || {};
    const list = Array.isArray(clansList) ? clansList : [];
    const clanId = String(u.clanId || '').trim();
    const clanTag = String(u.clanTag || '').trim().toUpperCase();
    const found = list.find(c =>
      c && (
        (clanId && String(c.id || '') === clanId) ||
        (!clanId && clanTag && String(c.tag || '').toUpperCase() === clanTag)
      )
    ) || null;

    if (!found && !clanTag) {
      return {
        hasClan: false,
        id: '',
        tag: '',
        name: '',
        emblem: '🛡️',
        weeklyGlory: 0,
        memberCount: 0,
        isLeader: false
      };
    }

    const members = Array.isArray(found?.members) ? found.members : [];
    const uidStr = String(u.uid || '');
    return {
      hasClan: true,
      id: String(found?.id || clanId),
      tag: String(found?.tag || clanTag || 'CLAN').toUpperCase(),
      name: String(found?.name || (clanTag ? `${clanTag} Family` : 'Family Clan')),
      emblem: String(found?.emblem || '🛡️'),
      weeklyGlory: Math.max(0, Math.floor(Number(found?.weeklyGlory || 0))),
      memberCount: Math.max(1, members.length || 1),
      isLeader: Boolean(uidStr && found && String(found.leaderUid || '') === uidStr)
    };
  }

  function buildProfileStatsSummary({ level = 1, coins = 0, charm = 0, gifts = 0, streakDays = 1, includeCoins = true } = {}) {
    const items = [
      { key: 'level', label: 'Level', value: Math.max(1, Math.floor(Number(level) || 1)), tone: 'default' }
    ];
    if (includeCoins) {
      items.push({ key: 'coins', label: 'Coins', value: Math.max(0, Math.floor(Number(coins) || 0)), tone: 'gold' });
    }
    items.push(
      { key: 'charm', label: 'Charm', value: Math.max(0, Math.floor(Number(charm) || 0)), tone: 'charm' },
      { key: 'gifts', label: 'Gifts', value: Math.max(0, Math.floor(Number(gifts) || 0)), tone: 'default' },
      { key: 'streak', label: 'Streak', value: Math.max(0, Math.floor(Number(streakDays) || 0)), tone: 'streak' }
    );
    return items;
  }

  function selectTopSwappingGifts(countsMap, catalog, receivedLog, maxPool = 9) {
    const counts = countsMap && typeof countsMap === 'object' ? countsMap : {};
    const list = Array.isArray(catalog) ? catalog.filter(g => g && g.id) : [];
    if (!list.length) return [];

    const byId = new Map();
    for (const g of list) byId.set(String(g.id), g);

    const recentTs = new Map();
    if (Array.isArray(receivedLog)) {
      for (const ev of receivedLog) {
        if (!ev || !ev.giftId) continue;
        const gid = String(ev.giftId);
        const ts = Number(ev.ts || 0);
        if (!recentTs.has(gid) || ts > recentTs.get(gid)) {
          recentTs.set(gid, ts);
        }
      }
    }

    const owned = [];
    for (const g of list) {
      const cnt = Math.max(0, Math.floor(Number(counts[g.id] || 0)));
      if (cnt > 0) {
        owned.push({
          id: String(g.id),
          name: String(g.name || 'Gift'),
          price: Math.max(0, Number(g.price || 0)),
          charm: Math.max(0, Number(g.charm || 0)),
          tier: Math.max(1, Number(g.tier || 1)),
          count: cnt,
          owned: true,
          recentTs: recentTs.get(String(g.id)) || 0
        });
      }
    }

    owned.sort((a, b) => {
      if (b.price !== a.price) return b.price - a.price;
      if (b.recentTs !== a.recentTs) return b.recentTs - a.recentTs;
      return b.count - a.count;
    });

    const poolCap = Math.max(3, Math.floor(Number(maxPool) || 9));
    const result = owned.slice(0, poolCap);
    const usedIds = new Set(result.map(x => x.id));

    // Ensure at least 3 balanced showcase slots even for brand-new users
    if (result.length < 3) {
      const fallback = list
        .slice()
        .sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
      for (const g of fallback) {
        if (result.length >= 3) break;
        const gid = String(g.id);
        if (usedIds.has(gid)) continue;
        usedIds.add(gid);
        result.push({
          id: gid,
          name: String(g.name || 'Gift'),
          price: Math.max(0, Number(g.price || 0)),
          charm: Math.max(0, Number(g.charm || 0)),
          tier: Math.max(1, Number(g.tier || 1)),
          count: 0,
          owned: false,
          recentTs: 0
        });
      }
    }

    return result;
  }

  function computeGiftSwapOrder(pool, tickIndex = 0, slotCount = 3) {
    const arr = Array.isArray(pool) ? pool : [];
    if (!arr.length) return [];
    const k = Math.max(1, Math.min(Math.floor(Number(slotCount) || 3), arr.length));
    const tick = Math.max(0, Math.floor(Number(tickIndex) || 0));
    const offset = tick % arr.length;
    const out = [];
    for (let i = 0; i < k; i++) {
      out.push(arr[(offset + i) % arr.length]);
    }
    return out;
  }

  function getGiftStripMetrics(statsObj) {
    const st = statsObj && typeof statsObj === 'object' ? statsObj : {};
    return {
      totalGifts: Math.max(0, Math.floor(Number(st.totalReceivedCount || 0))),
      totalCharm: Math.max(0, Math.floor(Number(st.totalCharm || 0))),
      collectedCount: Math.max(0, Math.floor(Number(st.collectedCount || 0))),
      totalCatalog: Math.max(0, Math.floor(Number(st.totalCatalog || 0)))
    };
  }

  return {
    MAX_MOMENTS,
    MAX_MOMENT_LEN,
    MOMENT_MOODS,
    getMoodMeta,
    sanitizeMomentText,
    normalizeMoments,
    addProfileMoment,
    removeProfileMoment,
    toggleMomentLike,
    formatRelativeMomentTime,
    resolveProfileGuardSummary,
    resolveProfileFamilySummary,
    buildProfileStatsSummary,
    selectTopSwappingGifts,
    computeGiftSwapOrder,
    getGiftStripMetrics
  };
})();

if (typeof window !== 'undefined') window.ProfileLayoutRules = ProfileLayoutRules;
if (typeof globalThis !== 'undefined') globalThis.ProfileLayoutRules = ProfileLayoutRules;
if (typeof module !== 'undefined' && module.exports) module.exports = ProfileLayoutRules;
