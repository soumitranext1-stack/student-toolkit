"use strict";
/* =====================================================================
   PURE CHARM LEVELS & ACTIVE LEVELS RULES ENGINE (STUDY GAME)
   - Zero DOM dependencies so node:test can verify every invariant cleanly
   - 5 Gold Coins worth of gift = 1 Charm (matches gifts.js 5:1 economy)
   - 21 Charm Level milestones (1,000 to 360m) across 7 icon families
   ===================================================================== */

const CharmRules = (() => {
  const GOLD_PER_CHARM = 5;

  const CHARM_FAMILIES = [
    { id: 'star', name: 'Rising Star', levels: [1, 2, 3], accent: '#f59e0b', tint: '#fef3c7' },
    { id: 'diamond', name: 'Sky Diamond', levels: [4, 5, 6], accent: '#0ea5e9', tint: '#e0f2fe' },
    { id: 'gold_crown', name: 'Gold Crown', levels: [7, 8, 9], accent: '#eab308', tint: '#fef9c3' },
    { id: 'ruby_crown', name: 'Royal Ruby Crown', levels: [10, 11, 12], accent: '#e11d48', tint: '#ffe4e6' },
    { id: 'amethyst_crown', name: 'Imperial Amethyst Crown', levels: [13, 14, 15], accent: '#9333ea', tint: '#f3e8ff' },
    { id: 'rose_crest', name: 'Starburst Crest', levels: [16, 17, 18], accent: '#ec4899', tint: '#fce7f3' },
    { id: 'mythic_crest', name: 'Mythic Sovereign Crest', levels: [19, 20, 21], accent: '#7c3aed', tint: '#ede9fe' }
  ];

  const CHARM_TIERS = [
    { level: 1,  threshold: 1000,      label: '1,000', family: 'star',           title: 'Star I' },
    { level: 2,  threshold: 4000,      label: '4,000', family: 'star',           title: 'Star II' },
    { level: 3,  threshold: 12000,     label: '12k',   family: 'star',           title: 'Star III' },
    { level: 4,  threshold: 30000,     label: '30k',   family: 'diamond',        title: 'Diamond IV' },
    { level: 5,  threshold: 80000,     label: '80k',   family: 'diamond',        title: 'Diamond V' },
    { level: 6,  threshold: 160000,    label: '160k',  family: 'diamond',        title: 'Diamond VI' },
    { level: 7,  threshold: 300000,    label: '300k',  family: 'gold_crown',     title: 'Gold Crown VII' },
    { level: 8,  threshold: 500000,    label: '500k',  family: 'gold_crown',     title: 'Gold Crown VIII' },
    { level: 9,  threshold: 1000000,   label: '1m',    family: 'gold_crown',     title: 'Gold Crown IX' },
    { level: 10, threshold: 2000000,   label: '2m',    family: 'ruby_crown',     title: 'Ruby Crown X' },
    { level: 11, threshold: 3500000,   label: '3.5m',  family: 'ruby_crown',     title: 'Ruby Crown XI' },
    { level: 12, threshold: 6000000,   label: '6m',    family: 'ruby_crown',     title: 'Ruby Crown XII' },
    { level: 13, threshold: 8500000,   label: '8.5m',  family: 'amethyst_crown', title: 'Amethyst Crown XIII' },
    { level: 14, threshold: 12000000,  label: '12m',   family: 'amethyst_crown', title: 'Amethyst Crown XIV' },
    { level: 15, threshold: 16000000,  label: '16m',   family: 'amethyst_crown', title: 'Amethyst Crown XV' },
    { level: 16, threshold: 26000000,  label: '26m',   family: 'rose_crest',     title: 'Starburst Crest XVI' },
    { level: 17, threshold: 48000000,  label: '48m',   family: 'rose_crest',     title: 'Starburst Crest XVII' },
    { level: 18, threshold: 86000000,  label: '86m',   family: 'rose_crest',     title: 'Starburst Crest XVIII' },
    { level: 19, threshold: 120000000, label: '120m',  family: 'mythic_crest',   title: 'Mythic Crest XIX' },
    { level: 20, threshold: 240000000, label: '240m',  family: 'mythic_crest',   title: 'Mythic Crest XX' },
    { level: 21, threshold: 360000000, label: '360m',  family: 'mythic_crest',   title: 'Mythic Crest XXI' }
  ];

  const ACTIVE_LEVEL_MILESTONES = [
    { level: 1,   expRequired: 0,     badge: 'Newcomer',    accent: '#64748b' },
    { level: 5,   expRequired: 400,   badge: 'Regular',     accent: '#0ea5e9' },
    { level: 10,  expRequired: 900,   badge: 'Challenger',  accent: '#10b981' },
    { level: 20,  expRequired: 1900,  badge: 'Arena Pro',   accent: '#6366f1' },
    { level: 35,  expRequired: 3400,  badge: 'Veteran',     accent: '#8b5cf6' },
    { level: 50,  expRequired: 4900,  badge: 'Master',      accent: '#ec4899' },
    { level: 75,  expRequired: 7400,  badge: 'Grandmaster', accent: '#f59e0b' },
    { level: 100, expRequired: 9900,  badge: 'Legend',      accent: '#ef4444' }
  ];

  function safeNonNegInt(val) {
    const n = Number(val);
    if (!Number.isFinite(n) || n <= 0) return 0;
    return Math.floor(n);
  }

  function calcCharmFromGold(goldAmount) {
    const gold = safeNonNegInt(goldAmount);
    if (gold < GOLD_PER_CHARM) return 0;
    return Math.floor(gold / GOLD_PER_CHARM);
  }

  function calcGoldForCharm(charmPoints) {
    return safeNonNegInt(charmPoints) * GOLD_PER_CHARM;
  }

  function getFamilyMeta(familyId) {
    return CHARM_FAMILIES.find(f => f.id === familyId) || CHARM_FAMILIES[0];
  }

  function getTierByLevel(level) {
    const lv = Math.floor(Number(level) || 0);
    return CHARM_TIERS.find(t => t.level === lv) || null;
  }

  function formatCharmThreshold(value) {
    const n = safeNonNegInt(value);
    const exact = CHARM_TIERS.find(t => t.threshold === n);
    if (exact) return exact.label;
    if (n >= 1000000) {
      const m = n / 1000000;
      return `${Number.isInteger(m) ? m : Number(m.toFixed(1))}m`;
    }
    if (n >= 10000) {
      const k = n / 1000;
      return `${Number.isInteger(k) ? k : Number(k.toFixed(1))}k`;
    }
    return n.toLocaleString('en-US');
  }

  function resolveCharmStatus(rawCharm) {
    const charm = safeNonNegInt(rawCharm);
    let currentTier = null;
    for (let i = 0; i < CHARM_TIERS.length; i++) {
      if (charm >= CHARM_TIERS[i].threshold) {
        currentTier = CHARM_TIERS[i];
      } else {
        break;
      }
    }

    const level = currentTier ? currentTier.level : 0;
    const nextTier = currentTier
      ? (CHARM_TIERS[currentTier.level] || null)
      : CHARM_TIERS[0];
    const isMax = !nextTier;

    const floorVal = currentTier ? currentTier.threshold : 0;
    const ceilVal = nextTier ? nextTier.threshold : CHARM_TIERS[CHARM_TIERS.length - 1].threshold;
    const neededForNext = nextTier ? Math.max(0, nextTier.threshold - charm) : 0;

    let progressPct = 100;
    if (!isMax) {
      const span = Math.max(1, ceilVal - floorVal);
      const earnedInBand = Math.max(0, charm - floorVal);
      progressPct = Math.max(0, Math.min(100, Math.round((earnedInBand / span) * 1000) / 10));
    }

    const family = currentTier ? getFamilyMeta(currentTier.family) : null;
    const nextFamily = nextTier ? getFamilyMeta(nextTier.family) : family;

    return {
      charm,
      level,
      currentTier,
      nextTier,
      family,
      nextFamily,
      floorVal,
      ceilVal,
      neededForNext,
      progressPct,
      isMax
    };
  }

  function resolveActiveLevelStatus(rawExp, rawStreakDays = 1, maxLevel = 100) {
    const exp = safeNonNegInt(rawExp);
    const maxLv = Math.max(1, safeNonNegInt(maxLevel) || 100);
    const level = Math.min(maxLv, Math.floor(exp / 100) + 1);
    const isMax = level >= maxLv;
    const expInLevel = isMax ? 100 : (exp % 100);
    const neededForNext = isMax ? 0 : (100 - expInLevel);
    const progressPct = isMax ? 100 : Math.max(0, Math.min(100, expInLevel));
    const streakDays = Math.max(0, safeNonNegInt(rawStreakDays));

    let currentMilestone = ACTIVE_LEVEL_MILESTONES[0];
    for (const ms of ACTIVE_LEVEL_MILESTONES) {
      if (level >= ms.level) currentMilestone = ms;
    }
    const nextMilestone = ACTIVE_LEVEL_MILESTONES.find(ms => ms.level > level) || null;

    return {
      exp,
      level,
      maxLevel: maxLv,
      expInLevel,
      neededForNext,
      progressPct,
      streakDays,
      isMax,
      currentMilestone,
      nextMilestone
    };
  }

  return {
    GOLD_PER_CHARM,
    CHARM_FAMILIES,
    CHARM_TIERS,
    ACTIVE_LEVEL_MILESTONES,
    calcCharmFromGold,
    calcGoldForCharm,
    getFamilyMeta,
    getTierByLevel,
    formatCharmThreshold,
    resolveCharmStatus,
    resolveActiveLevelStatus
  };
})();

if (typeof window !== 'undefined') window.CharmRules = CharmRules;
if (typeof globalThis !== 'undefined') globalThis.CharmRules = CharmRules;
if (typeof module !== 'undefined' && module.exports) module.exports = CharmRules;
