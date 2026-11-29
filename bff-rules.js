"use strict";
/* =====================================================================
   PURE BFF, INTIMATE SPACE, UNLIMITED TAG SLOTS & MULTI-CP RINGS ENGINE
   - Zero DOM dependencies so node:test verifies every rule cleanly
   ===================================================================== */

const BffRules = (() => {
  const EXTRA_SLOT_COST = 1000;
  const BASE_TAG_SLOTS = 3;
  const MAX_VIBE_NOTE_LEN = 120;
  const MAX_SLOT_LABEL_LEN = 28;

  const BOND_MILESTONES = [
    { id: 'm7', days: 7, title: '7-Day Spark', badge: '✨', reward: 'Bronze Heart Aura' },
    { id: 'm30', days: 30, title: '30-Day Devotion', badge: '💫', reward: 'Silver Ribbon Crest' },
    { id: 'm100', days: 100, title: '100-Day Eternal', badge: '👑', reward: 'Royal Crown Seal' }
  ];

  const HD_BOND_CARDS = [
    {
      id: 'boss_henchman',
      name: 'Boss and Henchman',
      shortTag: 'Boss & Henchman',
      subtitle: 'Loyal Duo · Command & Shield',
      rarity: 'epic',
      cost: 0,
      accent: '#f59e0b',
      bgA: '#1c1326',
      bgB: '#4a1d2c',
      art: 'boss_henchman'
    },
    {
      id: 'prince_prince',
      name: 'Prince and Prince',
      shortTag: 'Prince & Prince',
      subtitle: 'Twin Crowns · Royal Brotherhood',
      rarity: 'legendary',
      cost: 800,
      accent: '#38bdf8',
      bgA: '#0f1f42',
      bgB: '#1e3a8a',
      art: 'prince_prince'
    },
    {
      id: 'wealthy_wife',
      name: 'Wealthy Man and Beautiful Wife',
      shortTag: 'Wealthy & Wife',
      subtitle: 'Imperial Gold · Velvet Romance',
      rarity: 'mythic',
      cost: 1500,
      accent: '#fbbf24',
      bgA: '#3a1426',
      bgB: '#7c2d12',
      art: 'wealthy_wife'
    },
    {
      id: 'prince_princess',
      name: 'Prince and Princess',
      shortTag: 'Prince & Princess',
      subtitle: 'Fairytale Castle · Eternal Vow',
      rarity: 'mythic',
      cost: 1500,
      accent: '#f472b6',
      bgA: '#2e1065',
      bgB: '#831843',
      art: 'prince_princess'
    },
    {
      id: 'soulmate_wings',
      name: 'Soulmate Wings',
      shortTag: 'Soulmate Wings',
      subtitle: 'Celestial Pair · Starlight Aura',
      rarity: 'legendary',
      cost: 1200,
      accent: '#c084fc',
      bgA: '#1e1b4b',
      bgB: '#581c87',
      art: 'soulmate_wings'
    },
    {
      id: 'ride_or_die',
      name: 'Ride or Die Squad',
      shortTag: 'Ride or Die',
      subtitle: 'Unbreakable Besties · Neon Bond',
      rarity: 'epic',
      cost: 600,
      accent: '#22d3ee',
      bgA: '#0c2742',
      bgB: '#164e63',
      art: 'ride_or_die'
    }
  ];

  const INTIMATE_ROOM_TOKENS = [
    {
      id: 'wooden_house',
      name: 'Wooden House',
      subtitle: 'Cozy Lantern Sanctuary · Starter Space',
      rarity: 'classic',
      cost: 0,
      accent: '#fb923c',
      bgA: '#291a10',
      bgB: '#5c3317',
      art: 'wooden_house'
    },
    {
      id: 'sakura_teahouse',
      name: 'Sakura Teahouse',
      subtitle: 'Blossom Garden · Moonlight Tea',
      rarity: 'epic',
      cost: 1200,
      accent: '#f9a8d4',
      bgA: '#3b1332',
      bgB: '#701a4a',
      art: 'sakura_teahouse'
    },
    {
      id: 'moonlit_villa',
      name: 'Moonlit Villa',
      subtitle: 'Ocean Terrace · Starry Reflection',
      rarity: 'legendary',
      cost: 2500,
      accent: '#60a5fa',
      bgA: '#0f2147',
      bgB: '#1d4ed8',
      art: 'moonlit_villa'
    },
    {
      id: 'crystal_castle',
      name: 'Crystal Sky Castle',
      subtitle: 'Cloud Sovereign Estate · Royal Crest',
      rarity: 'mythic',
      cost: 5000,
      accent: '#e879f9',
      bgA: '#27124d',
      bgB: '#6d28d9',
      art: 'crystal_castle'
    }
  ];

  function sanitizeText(raw, maxLen) {
    return String(raw || '').replace(/\s+/g, ' ').trim().slice(0, maxLen);
  }

  function getBondCardById(cardId) {
    const id = String(cardId || '').trim();
    return HD_BOND_CARDS.find(c => c.id === id) || HD_BOND_CARDS[0];
  }

  function getRoomTokenById(tokenId) {
    const id = String(tokenId || '').trim();
    return INTIMATE_ROOM_TOKENS.find(t => t.id === id) || INTIMATE_ROOM_TOKENS[0];
  }

  function createDefaultBffState() {
    return {
      extraSlots: [],
      coupleRings: [],
      equippedBondCardId: 'prince_princess',
      unlockedBondCards: ['boss_henchman', 'prince_princess'],
      equippedRoomTokenId: 'wooden_house',
      unlockedRoomTokens: ['wooden_house'],
      vibeNote: '',
      updatedAt: 0
    };
  }

  function normalizeExtraSlot(raw, idx) {
    const o = raw && typeof raw === 'object' ? raw : {};
    const id = sanitizeText(o.id || `extra_slot_${idx + 1}`, 40) || `extra_slot_${idx + 1}`;
    const theme = getBondCardById(o.themeId || 'boss_henchman');
    const label = sanitizeText(o.label || theme.shortTag || `Tag Slot #${idx + 1}`, MAX_SLOT_LABEL_LEN) || `Tag Slot #${idx + 1}`;
    const partnerUid = sanitizeText(o.partnerUid || '', 64);
    return {
      id,
      slotNumber: idx + 1,
      label,
      themeId: theme.id,
      partnerUid,
      partnerName: partnerUid ? (sanitizeText(o.partnerName || 'Friend', 32) || 'Friend') : '',
      partnerAvatar: partnerUid ? String(o.partnerAvatar || 'av_g1') : '',
      partnerFrame: partnerUid ? String(o.partnerFrame || 'none') : 'none',
      since: partnerUid ? Math.max(1, Number(o.since || Date.now())) : 0,
      vibeNote: sanitizeText(o.vibeNote || '', MAX_VIBE_NOTE_LEN),
      level: Math.max(1, Math.floor(Number(o.level || 1)))
    };
  }

  function normalizeCoupleRingEntry(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const ringId = sanitizeText(raw.ringId || raw.id || '', 64);
    if (!ringId) return null;
    return {
      ringId,
      partnerUid: sanitizeText(raw.partnerUid || '', 64),
      partnerName: sanitizeText(raw.partnerName || 'Partner', 32) || 'Partner',
      qty: Math.max(1, Math.floor(Number(raw.qty || 1))),
      giftedAt: Math.max(1, Number(raw.giftedAt || Date.now())),
      equipped: Boolean(raw.equipped)
    };
  }

  function normalizeBffState(rawState, fallbackBonds) {
    const def = createDefaultBffState();
    const src = rawState && typeof rawState === 'object' ? rawState : {};

    const extraSlots = Array.isArray(src.extraSlots)
      ? src.extraSlots.map((slot, idx) => normalizeExtraSlot(slot, idx))
      : [];

    const ringMap = new Map();
    const rawRings = Array.isArray(src.coupleRings) ? src.coupleRings : [];
    for (const r of rawRings) {
      const norm = normalizeCoupleRingEntry(r);
      if (!norm) continue;
      const key = `${norm.partnerUid || 'any'}::${norm.ringId}`;
      const prev = ringMap.get(key);
      if (prev) {
        prev.qty += norm.qty;
        prev.giftedAt = Math.max(prev.giftedAt, norm.giftedAt);
        prev.equipped = prev.equipped || norm.equipped;
      } else {
        ringMap.set(key, norm);
      }
    }

    // Seed couple ring entry if user already has an active couple bond without a coupleRings entry
    if (Array.isArray(fallbackBonds)) {
      const cp = fallbackBonds.find(b => b && b.type === 'couple' && b.partnerUid);
      if (cp && cp.giftId) {
        const key = `${cp.partnerUid}::${cp.giftId}`;
        if (!ringMap.has(key)) {
          ringMap.set(key, {
            ringId: String(cp.giftId),
            partnerUid: String(cp.partnerUid),
            partnerName: String(cp.partnerName || 'Partner'),
            qty: 1,
            giftedAt: Math.max(1, Number(cp.since || Date.now())),
            equipped: ringMap.size === 0
          });
        }
      }
    }

    const coupleRings = Array.from(ringMap.values()).sort((a, b) => b.giftedAt - a.giftedAt);
    if (coupleRings.length && !coupleRings.some(r => r.equipped)) {
      coupleRings[0].equipped = true;
    }

    const unlockedBondCards = Array.from(new Set([
      ...def.unlockedBondCards,
      ...(Array.isArray(src.unlockedBondCards) ? src.unlockedBondCards.filter(Boolean) : [])
    ]));
    const equippedBondCardId = unlockedBondCards.includes(src.equippedBondCardId)
      ? src.equippedBondCardId
      : def.equippedBondCardId;

    const unlockedRoomTokens = Array.from(new Set([
      ...def.unlockedRoomTokens,
      ...(Array.isArray(src.unlockedRoomTokens) ? src.unlockedRoomTokens.filter(Boolean) : [])
    ]));
    const equippedRoomTokenId = unlockedRoomTokens.includes(src.equippedRoomTokenId)
      ? src.equippedRoomTokenId
      : def.equippedRoomTokenId;

    return {
      extraSlots,
      coupleRings,
      equippedBondCardId,
      unlockedBondCards,
      equippedRoomTokenId,
      unlockedRoomTokens,
      vibeNote: sanitizeText(src.vibeNote || '', MAX_VIBE_NOTE_LEN),
      updatedAt: Number(src.updatedAt || 0)
    };
  }

  function purchaseExtraTagSlot(currentState, currentCoins, opts = {}) {
    const coins = Math.max(0, Math.floor(Number(currentCoins || 0)));
    const state = normalizeBffState(currentState);
    if (coins < EXTRA_SLOT_COST) {
      return {
        ok: false,
        error: `Need ${EXTRA_SLOT_COST.toLocaleString()} coins to unlock an extra tag slot.`,
        cost: EXTRA_SLOT_COST,
        remainingCoins: coins,
        state
      };
    }

    const nextNum = state.extraSlots.length + 1;
    const theme = getBondCardById(opts.themeId || HD_BOND_CARDS[(nextNum - 1) % HD_BOND_CARDS.length].id);
    const label = sanitizeText(opts.label || `${theme.shortTag} #${nextNum}`, MAX_SLOT_LABEL_LEN) || `Extra Tag #${nextNum}`;
    const now = Math.max(1, Number(opts.now || Date.now()));
    const newSlot = normalizeExtraSlot({
      id: `extra_${now.toString(36)}_${nextNum}`,
      label,
      themeId: theme.id,
      partnerUid: '',
      partnerName: '',
      partnerAvatar: '',
      partnerFrame: 'none',
      since: 0,
      vibeNote: '',
      level: 1
    }, nextNum - 1);

    const nextState = {
      ...state,
      extraSlots: [...state.extraSlots, newSlot],
      updatedAt: now
    };
    return {
      ok: true,
      slot: newSlot,
      cost: EXTRA_SLOT_COST,
      remainingCoins: coins - EXTRA_SLOT_COST,
      totalSlots: BASE_TAG_SLOTS + nextState.extraSlots.length,
      state: nextState
    };
  }

  function assignFriendToExtraSlot(currentState, slotId, payload = {}) {
    const state = normalizeBffState(currentState);
    const sid = String(slotId || '').trim();
    const partnerUid = sanitizeText(payload.partnerUid || '', 64);
    if (!sid || !partnerUid) {
      return { ok: false, error: 'Select a friend and slot first.', state };
    }
    const idx = state.extraSlots.findIndex(s => s.id === sid);
    if (idx < 0) {
      return { ok: false, error: 'Tag slot not found.', state };
    }
    const now = Math.max(1, Number(payload.now || Date.now()));
    const cur = state.extraSlots[idx];
    const nextTheme = payload.themeId ? getBondCardById(payload.themeId) : getBondCardById(cur.themeId);
    const nextLabel = sanitizeText(payload.label || cur.label || nextTheme.shortTag, MAX_SLOT_LABEL_LEN) || cur.label;
    const updatedSlot = {
      ...cur,
      label: nextLabel,
      themeId: nextTheme.id,
      partnerUid,
      partnerName: sanitizeText(payload.partnerName || 'Friend', 32) || 'Friend',
      partnerAvatar: String(payload.partnerAvatar || 'av_g1'),
      partnerFrame: String(payload.partnerFrame || 'none'),
      since: cur.partnerUid === partnerUid && cur.since > 0 ? cur.since : now,
      vibeNote: payload.vibeNote !== undefined ? sanitizeText(payload.vibeNote, MAX_VIBE_NOTE_LEN) : cur.vibeNote
    };
    const nextSlots = state.extraSlots.slice();
    nextSlots[idx] = updatedSlot;
    return {
      ok: true,
      slot: updatedSlot,
      state: { ...state, extraSlots: nextSlots, updatedAt: now }
    };
  }

  function unbindExtraSlot(currentState, slotId, now = Date.now()) {
    const state = normalizeBffState(currentState);
    const sid = String(slotId || '').trim();
    const idx = state.extraSlots.findIndex(s => s.id === sid);
    if (idx < 0) return { ok: false, state };
    const nextSlots = state.extraSlots.slice();
    nextSlots[idx] = {
      ...nextSlots[idx],
      partnerUid: '',
      partnerName: '',
      partnerAvatar: '',
      partnerFrame: 'none',
      since: 0,
      vibeNote: ''
    };
    return {
      ok: true,
      state: { ...state, extraSlots: nextSlots, updatedAt: Math.max(1, Number(now || Date.now())) }
    };
  }

  function canSendCoupleRingToPartner(currentCoupleBond, targetUid) {
    const target = String(targetUid || '').trim();
    if (!target) return { allowed: false, isAdditionalRing: false, reason: 'missing_target' };
    if (!currentCoupleBond || !currentCoupleBond.partnerUid) {
      return { allowed: true, isAdditionalRing: false, reason: 'open_slot' };
    }
    if (String(currentCoupleBond.partnerUid) === target) {
      return { allowed: true, isAdditionalRing: true, reason: 'same_partner_multi_ring' };
    }
    return {
      allowed: false,
      isAdditionalRing: false,
      reason: 'different_partner_active',
      activePartnerUid: String(currentCoupleBond.partnerUid),
      activePartnerName: String(currentCoupleBond.partnerName || 'Partner')
    };
  }

  function addCoupleRingWithPartner(currentState, { ringId, partnerUid, partnerName = 'Partner', equip = true, now = Date.now() } = {}) {
    const state = normalizeBffState(currentState);
    const rid = sanitizeText(ringId || '', 64);
    const pUid = sanitizeText(partnerUid || '', 64);
    if (!rid || !pUid) {
      return { ok: false, error: 'Missing ring or partner.', state };
    }
    const ts = Math.max(1, Number(now || Date.now()));
    const existingIdx = state.coupleRings.findIndex(r => r.partnerUid === pUid && r.ringId === rid);
    let nextRings = state.coupleRings.map(r => equip ? { ...r, equipped: false } : { ...r });

    if (existingIdx >= 0) {
      nextRings[existingIdx] = {
        ...nextRings[existingIdx],
        partnerName: sanitizeText(partnerName || nextRings[existingIdx].partnerName, 32),
        qty: nextRings[existingIdx].qty + 1,
        giftedAt: ts,
        equipped: equip ? true : nextRings[existingIdx].equipped
      };
    } else {
      nextRings.unshift({
        ringId: rid,
        partnerUid: pUid,
        partnerName: sanitizeText(partnerName || 'Partner', 32),
        qty: 1,
        giftedAt: ts,
        equipped: Boolean(equip) || nextRings.length === 0
      });
    }

    const partnerRings = nextRings.filter(r => r.partnerUid === pUid);
    return {
      ok: true,
      partnerRingCount: partnerRings.length,
      totalRingCopies: partnerRings.reduce((sum, r) => sum + r.qty, 0),
      state: { ...state, coupleRings: nextRings, updatedAt: ts }
    };
  }

  function equipCoupleRing(currentState, ringId, partnerUid) {
    const state = normalizeBffState(currentState);
    const rid = sanitizeText(ringId || '', 64);
    const pUid = sanitizeText(partnerUid || '', 64);
    let found = false;
    const nextRings = state.coupleRings.map(r => {
      const match = r.ringId === rid && (!pUid || r.partnerUid === pUid);
      if (match) found = true;
      return { ...r, equipped: match };
    });
    if (!found) return { ok: false, state };
    return {
      ok: true,
      equippedRingId: rid,
      state: { ...state, coupleRings: nextRings, updatedAt: Date.now() }
    };
  }

  function computeBondDaysAndMilestones(sinceTs, now = Date.now()) {
    const start = Number(sinceTs || 0);
    if (!start || start <= 0) {
      return {
        active: false,
        days: 0,
        milestones: BOND_MILESTONES.map(m => ({ ...m, unlocked: false, pct: 0, remainingDays: m.days })),
        unlockedCount: 0,
        nextMilestone: BOND_MILESTONES[0]
      };
    }
    const elapsedMs = Math.max(0, Number(now || Date.now()) - start);
    const days = Math.max(1, Math.floor(elapsedMs / 86400000) + 1);
    const milestones = BOND_MILESTONES.map(m => ({
      ...m,
      unlocked: days >= m.days,
      pct: Math.min(100, Math.round((Math.min(days, m.days) / m.days) * 100)),
      remainingDays: Math.max(0, m.days - days)
    }));
    const unlockedCount = milestones.filter(m => m.unlocked).length;
    const nextMilestone = milestones.find(m => !m.unlocked) || null;
    return { active: true, days, milestones, unlockedCount, nextMilestone };
  }

  function updateBondVibeNote(currentState, rawNote, now = Date.now()) {
    const state = normalizeBffState(currentState);
    const vibeNote = sanitizeText(rawNote || '', MAX_VIBE_NOTE_LEN);
    return {
      ok: true,
      vibeNote,
      state: { ...state, vibeNote, updatedAt: Math.max(1, Number(now || Date.now())) }
    };
  }

  function unlockOrEquipBondCard(currentState, cardId, currentCoins, now = Date.now()) {
    const state = normalizeBffState(currentState);
    const card = HD_BOND_CARDS.find(c => c.id === String(cardId || ''));
    if (!card) return { ok: false, error: 'Bond card not found.', remainingCoins: currentCoins, state };

    const alreadyUnlocked = state.unlockedBondCards.includes(card.id) || card.cost <= 0;
    const coins = Math.max(0, Math.floor(Number(currentCoins || 0)));
    if (!alreadyUnlocked && coins < card.cost) {
      return { ok: false, error: `Need ${card.cost.toLocaleString()} coins to unlock ${card.name}.`, remainingCoins: coins, state };
    }
    const spent = alreadyUnlocked ? 0 : card.cost;
    const nextUnlocked = alreadyUnlocked ? state.unlockedBondCards : [...state.unlockedBondCards, card.id];
    return {
      ok: true,
      purchased: !alreadyUnlocked,
      spent,
      remainingCoins: coins - spent,
      card,
      state: {
        ...state,
        unlockedBondCards: nextUnlocked,
        equippedBondCardId: card.id,
        updatedAt: Math.max(1, Number(now || Date.now()))
      }
    };
  }

  function unlockOrEquipRoomToken(currentState, tokenId, currentCoins, now = Date.now()) {
    const state = normalizeBffState(currentState);
    const token = INTIMATE_ROOM_TOKENS.find(t => t.id === String(tokenId || ''));
    if (!token) return { ok: false, error: 'Room token not found.', remainingCoins: currentCoins, state };

    const alreadyUnlocked = state.unlockedRoomTokens.includes(token.id) || token.cost <= 0;
    const coins = Math.max(0, Math.floor(Number(currentCoins || 0)));
    if (!alreadyUnlocked && coins < token.cost) {
      return { ok: false, error: `Need ${token.cost.toLocaleString()} coins to unlock ${token.name}.`, remainingCoins: coins, state };
    }
    const spent = alreadyUnlocked ? 0 : token.cost;
    const nextUnlocked = alreadyUnlocked ? state.unlockedRoomTokens : [...state.unlockedRoomTokens, token.id];
    return {
      ok: true,
      purchased: !alreadyUnlocked,
      spent,
      remainingCoins: coins - spent,
      token,
      state: {
        ...state,
        unlockedRoomTokens: nextUnlocked,
        equippedRoomTokenId: token.id,
        updatedAt: Math.max(1, Number(now || Date.now()))
      }
    };
  }

  return {
    EXTRA_SLOT_COST,
    BASE_TAG_SLOTS,
    MAX_VIBE_NOTE_LEN,
    BOND_MILESTONES,
    HD_BOND_CARDS,
    INTIMATE_ROOM_TOKENS,
    getBondCardById,
    getRoomTokenById,
    createDefaultBffState,
    normalizeBffState,
    purchaseExtraTagSlot,
    assignFriendToExtraSlot,
    unbindExtraSlot,
    canSendCoupleRingToPartner,
    addCoupleRingWithPartner,
    equipCoupleRing,
    computeBondDaysAndMilestones,
    updateBondVibeNote,
    unlockOrEquipBondCard,
    unlockOrEquipRoomToken
  };
})();

if (typeof window !== 'undefined') window.BffRules = BffRules;
if (typeof globalThis !== 'undefined') globalThis.BffRules = BffRules;
if (typeof module !== 'undefined' && module.exports) module.exports = BffRules;
