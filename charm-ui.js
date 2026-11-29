"use strict";
/* =====================================================================
   STUDY GAME — CHARM LEVELS & ACTIVE LEVELS UI + TIERED SVG BADGES
   - 7 Distinct Glossy Icon Families across 21 Levels (Star -> Diamond ->
     Gold Crown -> Ruby Crown -> Amethyst Crown -> Starburst Crest -> Mythic Crest)
   - Full Charm Levels / Active Levels Sheet matching WePlay visual clarity
   - Inline Charm Badge renderer for Profile, Voice Party Rooms, Chat & Ranking
   ===================================================================== */

(function initCharmUiModule() {
  let svgUidCounter = 0;

  function nextSvgId(prefix) {
    svgUidCounter += 1;
    return `${prefix}_${svgUidCounter}`;
  }

  function getUserEffectiveCharm(userOrVal) {
    if (typeof userOrVal === 'number') return Math.max(0, Math.floor(userOrVal || 0));
    if (!userOrVal || typeof userOrVal !== 'object') return 0;
    if (typeof getGiftWallStatsForUser === 'function') {
      const st = getGiftWallStatsForUser(userOrVal);
      if (st && Number.isFinite(Number(st.totalCharm))) {
        return Math.max(Number(st.totalCharm || 0), Number(userOrVal.charm || 0));
      }
    }
    return Math.max(0, Math.floor(Number(userOrVal.charm || 0)));
  }

  function getCharmStatusForUser(userOrVal) {
    const pts = getUserEffectiveCharm(userOrVal);
    if (typeof CharmRules !== 'undefined' && typeof CharmRules.resolveCharmStatus === 'function') {
      return CharmRules.resolveCharmStatus(pts);
    }
    return {
      charm: pts,
      level: 0,
      currentTier: null,
      nextTier: { level: 1, threshold: 1000, label: '1,000', family: 'star', title: 'Star I' },
      family: null,
      nextFamily: null,
      floorVal: 0,
      ceilVal: 1000,
      neededForNext: Math.max(0, 1000 - pts),
      progressPct: Math.min(100, Math.round((pts / 1000) * 100)),
      isMax: false
    };
  }

  /* ===== Crisp Tiered SVG Art for All 7 Charm Icon Families (Lv.1 .. Lv.21) ===== */
  function renderCharmBadgeSvg(familyOrLevel, size = 24, opts = {}) {
    let family = 'star';
    let numLabel = '';
    if (typeof familyOrLevel === 'number') {
      const tier = typeof CharmRules !== 'undefined' ? CharmRules.getTierByLevel(familyOrLevel) : null;
      family = tier ? tier.family : 'star';
      numLabel = opts.hideNumber ? '' : String(Math.max(1, Math.min(21, Math.floor(familyOrLevel))));
    } else if (familyOrLevel && typeof familyOrLevel === 'object') {
      family = familyOrLevel.family || 'star';
      numLabel = opts.hideNumber ? '' : (familyOrLevel.level ? String(familyOrLevel.level) : '');
    } else {
      family = String(familyOrLevel || 'star');
      if (opts.level && !opts.hideNumber) numLabel = String(opts.level);
    }

    const sz = Math.max(14, Math.min(64, Number(size) || 24));
    const g1 = nextSvgId('cg1');
    const g2 = nextSvgId('cg2');
    const g3 = nextSvgId('cg3');
    let body = '';
    let strokeColor = '#b45309';

    switch (family) {
      case 'star':
        strokeColor = '#c27803';
        body = `
          <defs>
            <linearGradient id="${g1}" x1="6" y1="4" x2="26" y2="28" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#fffbeb"/>
              <stop offset="30%" stop-color="#fde047"/>
              <stop offset="72%" stop-color="#f59e0b"/>
              <stop offset="100%" stop-color="#d97706"/>
            </linearGradient>
          </defs>
          <path d="M16 3.2l3.7 7.6 8.4 1.2-6.1 5.9 1.4 8.3L16 22.3l-7.4 3.9 1.4-8.3-6.1-5.9 8.4-1.2L16 3.2z" fill="url(#${g1})" stroke="#b45309" stroke-width="1.2" stroke-linejoin="round"/>
          <path d="M16 5.6l2.4 5.1 5.6.8-4.1 3.9.9 5.5L16 18.2l-4.8 2.7.9-5.5L8 11.5l5.6-.8L16 5.6z" fill="#ffffff" fill-opacity="0.28"/>
        `;
        break;

      case 'diamond':
        strokeColor = '#0369a1';
        body = `
          <defs>
            <linearGradient id="${g1}" x1="4" y1="5" x2="28" y2="27" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#e0f2fe"/>
              <stop offset="35%" stop-color="#38bdf8"/>
              <stop offset="75%" stop-color="#0284c7"/>
              <stop offset="100%" stop-color="#0369a1"/>
            </linearGradient>
            <linearGradient id="${g2}" x1="10" y1="6" x2="22" y2="14" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#ffffff" stop-opacity="0.9"/>
              <stop offset="100%" stop-color="#7dd3fc" stop-opacity="0.35"/>
            </linearGradient>
          </defs>
          <polygon points="8.5,6 23.5,6 28.8,13 16,27.6 3.2,13" fill="url(#${g1})" stroke="#0284c7" stroke-width="1.2" stroke-linejoin="round"/>
          <polygon points="8.5,6 23.5,6 20.6,13 11.4,13" fill="url(#${g2})"/>
          <polygon points="11.4,13 20.6,13 16,27.6" fill="#7dd3fc" fill-opacity="0.45"/>
          <path d="M3.4 13h25.2M11.4 13L8.5 6M20.6 13l2.9-7" stroke="#ffffff" stroke-opacity="0.6" stroke-width="0.9"/>
        `;
        break;

      case 'gold_crown':
        strokeColor = '#b45309';
        body = `
          <defs>
            <linearGradient id="${g1}" x1="4" y1="6" x2="28" y2="26" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#fef9c3"/>
              <stop offset="38%" stop-color="#facc15"/>
              <stop offset="82%" stop-color="#eab308"/>
              <stop offset="100%" stop-color="#b45309"/>
            </linearGradient>
          </defs>
          <path d="M4.5 23.5L6.5 10l5.6 5 3.9-7.4 3.9 7.4 5.6-5 2 13.5c0 1.4-1.1 2.3-2.5 2.3H7c-1.4 0-2.5-.9-2.5-2.3z" fill="url(#${g1})" stroke="#b45309" stroke-width="1.15" stroke-linejoin="round"/>
          <rect x="6.5" y="22.3" width="19" height="3.2" rx="1.4" fill="#d97706"/>
          <circle cx="16" cy="6.2" r="2.1" fill="#ef4444" stroke="#fef08a" stroke-width="0.9"/>
          <circle cx="6.2" cy="9.2" r="1.7" fill="#fde047" stroke="#b45309" stroke-width="0.8"/>
          <circle cx="25.8" cy="9.2" r="1.7" fill="#fde047" stroke="#b45309" stroke-width="0.8"/>
          <circle cx="16" cy="18.2" r="2.2" fill="#ef4444" stroke="#fef08a" stroke-width="0.8"/>
        `;
        break;

      case 'ruby_crown':
        strokeColor = '#be123c';
        body = `
          <defs>
            <linearGradient id="${g1}" x1="4" y1="7" x2="28" y2="25" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#fb7185"/>
              <stop offset="48%" stop-color="#e11d48"/>
              <stop offset="100%" stop-color="#881337"/>
            </linearGradient>
            <linearGradient id="${g2}" x1="4" y1="8" x2="28" y2="26" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#fef08a"/>
              <stop offset="55%" stop-color="#f59e0b"/>
              <stop offset="100%" stop-color="#92400e"/>
            </linearGradient>
          </defs>
          <path d="M7.5 18.5C7.5 10.8 11.4 8 16 8s8.5 2.8 8.5 10.5H7.5z" fill="url(#${g1})"/>
          <path d="M4.5 22.8L6 10.8l5.2 4.6L16 7.5l4.8 7.9 5.2-4.6 1.5 12c0 1.4-1.1 2.5-2.5 2.5H7c-1.4 0-2.5-1.1-2.5-2.5z" fill="url(#${g1})" fill-opacity="0.32" stroke="url(#${g2})" stroke-width="2" stroke-linejoin="round"/>
          <rect x="6" y="22.4" width="20" height="3.4" rx="1.6" fill="url(#${g2})" stroke="#92400e" stroke-width="0.7"/>
          <path d="M16 4.2l1.8 2.8-1.8 2.5-1.8-2.5L16 4.2z" fill="#fef08a" stroke="#b45309" stroke-width="0.7"/>
          <circle cx="16" cy="17.8" r="2.5" fill="#fde047" stroke="#9f1239" stroke-width="0.9"/>
        `;
        break;

      case 'amethyst_crown':
        strokeColor = '#7e22ce';
        body = `
          <defs>
            <linearGradient id="${g1}" x1="5" y1="6" x2="27" y2="25" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#e879f9"/>
              <stop offset="52%" stop-color="#9333ea"/>
              <stop offset="100%" stop-color="#4c1d95"/>
            </linearGradient>
            <linearGradient id="${g2}" x1="4" y1="5" x2="28" y2="27" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#fef9c3"/>
              <stop offset="50%" stop-color="#fbbf24"/>
              <stop offset="100%" stop-color="#b45309"/>
            </linearGradient>
          </defs>
          <path d="M6.8 19.5C6.8 11.2 11 7.6 16 7.6s9.2 3.6 9.2 11.9H6.8z" fill="url(#${g1})"/>
          <path d="M4.6 22.8L6 10.6l5 4.8L16 6.4l5 9 5-4.8 1.4 12.2c0 1.4-1.1 2.4-2.5 2.4H7.1c-1.4 0-2.5-1-2.5-2.4z" fill="none" stroke="url(#${g2})" stroke-width="2.1" stroke-linejoin="round"/>
          <path d="M16 6.8v15.4" stroke="url(#${g2})" stroke-width="1.6"/>
          <rect x="6" y="22.4" width="20" height="3.5" rx="1.6" fill="url(#${g2})"/>
          <circle cx="16" cy="4.8" r="2.2" fill="#f0abfc" stroke="#7e22ce" stroke-width="0.9"/>
          <polygon points="16,13 18.8,16.5 16,20 13.2,16.5" fill="#fde047" stroke="#6b21a8" stroke-width="0.8"/>
          <circle cx="10.2" cy="18.2" r="1.5" fill="#38bdf8"/>
          <circle cx="21.8" cy="18.2" r="1.5" fill="#38bdf8"/>
        `;
        break;

      case 'rose_crest':
        strokeColor = '#be185d';
        body = `
          <defs>
            <linearGradient id="${g1}" x1="3" y1="5" x2="29" y2="27" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#fef08a"/>
              <stop offset="48%" stop-color="#f59e0b"/>
              <stop offset="100%" stop-color="#b45309"/>
            </linearGradient>
            <linearGradient id="${g2}" x1="8" y1="7" x2="24" y2="25" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#fbcfe8"/>
              <stop offset="42%" stop-color="#f43f5e"/>
              <stop offset="100%" stop-color="#9f1239"/>
            </linearGradient>
          </defs>
          <path d="M2.5 12.5c3.2-.2 5.6 1.2 7.2 3.4l-2 5.6c-3-1.4-5-4.8-5.2-9z" fill="url(#${g1})" stroke="#b45309" stroke-width="0.8"/>
          <path d="M29.5 12.5c-3.2-.2-5.6 1.2-7.2 3.4l2 5.6c3-1.4 5-4.8 5.2-9z" fill="url(#${g1})" stroke="#b45309" stroke-width="0.8"/>
          <path d="M16 4.2l2.7 5.6 6.2.8-4.5 4.4 1.1 6.2L16 18.2l-5.5 3 1.1-6.2-4.5-4.4 6.2-.8L16 4.2z" fill="url(#${g2})" stroke="url(#${g1})" stroke-width="1.6" stroke-linejoin="round"/>
          <polygon points="16,9.2 18.2,13.6 22.8,14.2 19.4,17.4 20.2,22 16,19.8 11.8,22 12.6,17.4 9.2,14.2 13.8,13.6" fill="#fef08a" fill-opacity="0.72"/>
          <path d="M9.5 23.8h13l-2.2 2.8h-8.6l-2.2-2.8z" fill="url(#${g1})"/>
        `;
        break;

      case 'mythic_crest':
      default:
        strokeColor = '#6d28d9';
        body = `
          <defs>
            <linearGradient id="${g1}" x1="2" y1="4" x2="30" y2="28" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#fef9c3"/>
              <stop offset="45%" stop-color="#f59e0b"/>
              <stop offset="100%" stop-color="#92400e"/>
            </linearGradient>
            <linearGradient id="${g2}" x1="7" y1="6" x2="25" y2="24" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#f5d0fe"/>
              <stop offset="45%" stop-color="#9333ea"/>
              <stop offset="100%" stop-color="#3b0764"/>
            </linearGradient>
            <linearGradient id="${g3}" x1="11" y1="9" x2="21" y2="21" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#ffffff"/>
              <stop offset="50%" stop-color="#fde047"/>
              <stop offset="100%" stop-color="#f472b6"/>
            </linearGradient>
          </defs>
          <path d="M2.2 13.8c2.6-4.2 6.8-6.4 13.8-8.8 7 2.4 11.2 4.6 13.8 8.8-1.2 6.4-5.8 11.2-13.8 13.8C8 25 3.4 20.2 2.2 13.8z" fill="url(#${g1})" stroke="#78350f" stroke-width="0.95"/>
          <path d="M5.5 14.2c2.1-3.1 5.3-4.8 10.5-6.6 5.2 1.8 8.4 3.5 10.5 6.6-1 4.6-4.4 8.2-10.5 10.2-6.1-2-9.5-5.6-10.5-10.2z" fill="url(#${g2})" stroke="#fde047" stroke-width="1"/>
          <polygon points="16,8.4 18.3,13.1 23.4,13.8 19.7,17.4 20.6,22.4 16,20 11.4,22.4 12.3,17.4 8.6,13.8 13.7,13.1" fill="url(#${g3})" stroke="#581c87" stroke-width="0.8" stroke-linejoin="round"/>
          <circle cx="16" cy="4.4" r="1.9" fill="#fef08a" stroke="#92400e" stroke-width="0.7"/>
        `;
        break;
    }

    const numOverlay = numLabel
      ? `<text x="23.5" y="28.2" text-anchor="middle" font-family="Plus Jakarta Sans, system-ui, sans-serif" font-size="${numLabel.length > 1 ? '10.6' : '11.6'}" font-weight="900" fill="${strokeColor}" stroke="#ffffff" stroke-width="3.2" paint-order="stroke" stroke-linejoin="round">${numLabel}</text>`
      : '';

    return `<svg class="sg-charm-svg fam-${esc(family)}" width="${sz}" height="${sz}" viewBox="0 0 32 32" fill="none" aria-hidden="true">${body}${numOverlay}</svg>`;
  }

  /* ===== Inline Charm Badge Shown Next to Player Nickname (Profile, Rooms, Chat, Rank) ===== */
  function renderUserCharmBadge(userOrCharm, size = 20, opts = {}) {
    const st = getCharmStatusForUser(userOrCharm);
    if (!st.currentTier) {
      if (!opts.showZeroPlaceholder) return '';
      return `<span class="sg-charm-inline is-unranked" title="Earn 1,000 Charm from gifts to unlock Star 1 badge">✨ Lv.0</span>`;
    }
    const label = `Charm Lv.${st.level} · ${st.currentTier.title} (${fmtNum(st.charm)} Charm)`;
    const svg = renderCharmBadgeSvg(st.level, size);
    if (opts.interactive) {
      const targetUid = userOrCharm && typeof userOrCharm === 'object' && userOrCharm.uid ? String(userOrCharm.uid) : '';
      return `<button type="button" class="sg-charm-inline-btn" data-open-charm-levels="${esc(targetUid)}" data-testid="charm-inline-badge" title="${esc(label)}" aria-label="Open Charm Levels (${esc(label)})">${svg}</button>`;
    }
    return `<span class="sg-charm-inline" data-charm-level="${st.level}" title="${esc(label)}">${svg}</span>`;
  }

  /* ===== Full-Featured Charm Levels & Active Levels Modal ===== */
  function openCharmLevelsModal(targetUser, initialTab = 'charm') {
    const u = targetUser && typeof targetUser === 'object' ? targetUser : (typeof me !== 'undefined' ? me : {});
    let activeTab = initialTab === 'active' ? 'active' : 'charm';

    const m = modal('', `<div id="charmModalBody" class="cl-root" data-testid="charm-levels-modal"></div>`, 'cl-sheet');

    const paint = () => {
      const body = $('#charmModalBody', m);
      if (!body) return;

      const charmSt = getCharmStatusForUser(u);
      const lvl = typeof calcLevel === 'function' ? calcLevel(u.exp || 0) : Math.max(1, Math.floor((u.exp || 0) / 100) + 1);
      const streakDays = typeof calcStreak === 'function' ? calcStreak(u.activeDays) : Math.max(1, Number(u.streakDays || 1));
      const activeSt = typeof CharmRules !== 'undefined'
        ? CharmRules.resolveActiveLevelStatus(u.exp || 0, streakDays, typeof MAX_LEVEL !== 'undefined' ? MAX_LEVEL : 100)
        : { exp: Number(u.exp || 0), level: lvl, expInLevel: Number(u.exp || 0) % 100, neededForNext: 100 - (Number(u.exp || 0) % 100), progressPct: Number(u.exp || 0) % 100, streakDays, isMax: false, currentMilestone: { badge: 'Player', accent: '#6366f1' }, nextMilestone: null };

      const families = typeof CharmRules !== 'undefined' ? CharmRules.CHARM_FAMILIES : [];
      const tiers = typeof CharmRules !== 'undefined' ? CharmRules.CHARM_TIERS : [];
      const activeMilestones = typeof CharmRules !== 'undefined' ? CharmRules.ACTIVE_LEVEL_MILESTONES : [];

      const headerHtml = `
        <div class="cl-sticky-nav ${activeTab === 'active' ? 'is-active-tab' : ''}">
          <div class="cl-topbar">
            <button type="button" class="cl-back-btn" id="clBackBtn" aria-label="Close Charm Levels">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>
            </button>
            <div class="cl-tabs" role="tablist" aria-label="Level Categories">
              <button type="button" role="tab" aria-selected="${activeTab === 'charm' ? 'true' : 'false'}" class="cl-tab ${activeTab === 'charm' ? 'on' : ''}" data-cl-tab="charm" data-testid="cl-tab-charm">Charm Levels</button>
              <button type="button" role="tab" aria-selected="${activeTab === 'active' ? 'true' : 'false'}" class="cl-tab ${activeTab === 'active' ? 'on' : ''}" data-cl-tab="active" data-testid="cl-tab-active">Active Levels</button>
            </div>
            <span class="cl-topbar-spacer" aria-hidden="true"></span>
          </div>
        </div>
        <div class="cl-hero-grad ${activeTab === 'active' ? 'is-active-tab' : ''}">
          <div class="cl-user-card" data-testid="cl-user-card">
            <div class="cl-user-av">${typeof av === 'function' ? av(u, 58) : ''}</div>
            <div class="cl-user-meta">
              <div class="cl-user-name-row">
                <b class="cl-user-name">${esc(u.name || 'Player')}</b>
                ${activeTab === 'charm'
                  ? (charmSt.currentTier
                    ? `<span class="cl-current-badge" title="${esc(charmSt.currentTier.title)}">${renderCharmBadgeSvg(charmSt.level, 26)}</span>`
                    : `<span class="cl-unranked-tag">Starter</span>`)
                  : `<span class="cl-active-lv-tag">Lv.${fmtNum(activeSt.level)}</span>`}
              </div>
              <div class="cl-user-score tabular-nums" data-testid="cl-user-score">
                ${activeTab === 'charm'
                  ? `Charm: <strong>${Number(charmSt.charm || 0).toLocaleString('en-US')}</strong>`
                  : `Active EXP: <strong>${Number(activeSt.exp || 0).toLocaleString('en-US')}</strong> · Streak ${activeSt.streakDays}d`}
              </div>
            </div>
          </div>

          <div class="cl-upgrade-strip" data-testid="cl-upgrade-strip">
            ${activeTab === 'charm'
              ? (charmSt.isMax
                ? `<div class="cl-upgrade-text"><b>Maximum Charm Tier Reached!</b> ${renderCharmBadgeSvg(21, 22)}</div>`
                : `<div class="cl-upgrade-text">Need <strong class="tabular-nums">${Number(charmSt.neededForNext).toLocaleString('en-US')}</strong> to Upgrade Charm to <span class="cl-next-ico">${renderCharmBadgeSvg(charmSt.nextTier.level, 22)}</span></div>`)
              : (activeSt.isMax
                ? `<div class="cl-upgrade-text"><b>Max Active Level Lv.${activeSt.maxLevel} Reached!</b></div>`
                : `<div class="cl-upgrade-text">Need <strong class="tabular-nums">${activeSt.neededForNext}</strong> EXP to Upgrade to <b>Lv.${activeSt.level + 1}</b></div>`)}
            <div class="cl-progress-track" role="progressbar" aria-valuenow="${activeTab === 'charm' ? Math.round(charmSt.progressPct) : Math.round(activeSt.progressPct)}" aria-valuemin="0" aria-valuemax="100">
              <i style="width:${Math.max(4, activeTab === 'charm' ? charmSt.progressPct : activeSt.progressPct)}%"></i>
            </div>
          </div>
        </div>
      `;

      let contentHtml = '';
      if (activeTab === 'charm') {
        const previewBadge = charmSt.currentTier
          ? renderCharmBadgeSvg(charmSt.level, 20)
          : renderCharmBadgeSvg(1, 20);
        const previewNote = charmSt.currentTier
          ? `Your live badge in Voice Rooms & Chat`
          : `Preview once you unlock Star 1 (1,000 Charm)`;

        contentHtml = `
          <div class="cl-content">
            <section class="cl-sec">
              <h3 class="cl-sec-title">Charm Levels</h3>
              <p class="cl-copy">Charm represents a player's popularity. Players performing well in games often get likes and gifts that increase their Charm.</p>
              <p class="cl-copy">Reaching Charm goals unlocks special icons. When a player speaks in a voice room or chats, their Charm icon appears right next to their nickname to highlight their popularity.</p>

              <div class="cl-family-tray" aria-label="Charm Badge Tier Progression" data-testid="cl-family-tray">
                ${families.map(f => {
                  const isCurrentFam = charmSt.family && charmSt.family.id === f.id;
                  const unlockedFam = charmSt.level >= f.levels[0];
                  return `
                    <div class="cl-fam-item ${isCurrentFam ? 'is-current' : ''} ${unlockedFam ? 'is-unlocked' : ''}" title="${esc(f.name)} (Lv.${f.levels[0]}–${f.levels[f.levels.length - 1]})">
                      <span class="cl-fam-circle">${renderCharmBadgeSvg(f.id, 30, { hideNumber: true })}</span>
                    </div>
                  `;
                }).join('')}
              </div>

              <div class="cl-room-preview" data-testid="cl-room-preview">
                <div class="cl-rp-lbl">Room &amp; Chat Preview</div>
                <div class="cl-rp-bubble">
                  <span class="cl-rp-mic" aria-hidden="true">🎙️</span>
                  <b class="cl-rp-name">${esc(u.name || 'Player')}</b>
                  ${previewBadge}
                  <span class="cl-rp-msg">Good game everyone!</span>
                </div>
                <small class="cl-rp-hint">${esc(previewNote)}</small>
              </div>
            </section>

            <section class="cl-sec">
              <h3 class="cl-sec-title">How to Increase Charm</h3>
              <div class="cl-how-card">
                <div class="cl-how-ico" aria-hidden="true">
                  <svg viewBox="0 0 36 36" width="32" height="32" fill="none">
                    <rect x="6" y="13" width="24" height="5" rx="2" fill="#8b5cf6"/>
                    <rect x="8" y="18" width="20" height="12" rx="2.5" fill="#c4b5fd"/>
                    <rect x="16" y="13" width="4" height="17" fill="#6d28d9"/>
                    <path d="M18 13c-3.5 0-6-2-6-4.2C12 7.2 13.4 6 15 6c1.9 0 3 2.5 3 7zm0 0c3.5 0 6-2 6-4.2C24 7.2 22.6 6 21 6c-1.9 0-3 2.5-3 7z" fill="#7c3aed"/>
                  </svg>
                </div>
                <div class="cl-how-copy">
                  <b>Receive Gifts</b>
                  <small>5 Gold's worth of gift = 1 Charm</small>
                </div>
                ${typeof openGiftSendModal === 'function' ? `<button type="button" class="cl-how-cta" id="clOpenGiftsBtn">Gifts ›</button>` : ''}
              </div>
            </section>

            <section class="cl-sec">
              <h3 class="cl-sec-title">Charm Icons</h3>
              <div class="cl-table" role="table" aria-label="Charm Level Milestones" data-testid="cl-milestones-table">
                <div class="cl-trow cl-thead" role="row">
                  <span role="columnheader">Charm</span>
                  <span role="columnheader">Icon</span>
                </div>
                ${tiers.map(t => {
                  const isCurrent = charmSt.level === t.level;
                  const isNext = charmSt.nextTier && charmSt.nextTier.level === t.level;
                  const achieved = charmSt.level >= t.level;
                  return `
                    <div class="cl-trow ${isCurrent ? 'is-current' : ''} ${isNext ? 'is-next' : ''} ${achieved ? 'is-achieved' : ''}" role="row" data-charm-tier="${t.level}">
                      <span class="cl-tval tabular-nums" role="cell">
                        ${esc(t.label)}
                        ${isCurrent ? '<em class="cl-row-tag cur">Current</em>' : (isNext ? '<em class="cl-row-tag nxt">Next</em>' : '')}
                      </span>
                      <span class="cl-tico" role="cell" title="${esc(t.title)}">
                        ${renderCharmBadgeSvg(t.level, 30)}
                      </span>
                    </div>
                  `;
                }).join('')}
              </div>
            </section>
          </div>
        `;
      } else {
        contentHtml = `
          <div class="cl-content">
            <section class="cl-sec">
              <h3 class="cl-sec-title">Active Levels</h3>
              <p class="cl-copy">Active Level reflects your daily participation across Study Game matches, Voice Party Rooms, daily missions, and study streaks.</p>
              <div class="cl-active-stats-grid">
                <div class="cl-as-box">
                  <small>Current Rank</small>
                  <b>${esc(activeSt.currentMilestone.badge)}</b>
                </div>
                <div class="cl-as-box">
                  <small>Active Level</small>
                  <b class="tabular-nums">Lv.${fmtNum(activeSt.level)}</b>
                </div>
                <div class="cl-as-box">
                  <small>Login Streak</small>
                  <b class="tabular-nums">${activeSt.streakDays}d</b>
                </div>
              </div>
            </section>

            <section class="cl-sec">
              <h3 class="cl-sec-title">How to Increase Active Level</h3>
              <div class="cl-how-list">
                <div class="cl-how-card compact">
                  <div class="cl-how-ico alt" aria-hidden="true">🎮</div>
                  <div class="cl-how-copy">
                    <b>Play Arena Games</b>
                    <small>Earn +15 to +40 EXP per completed match</small>
                  </div>
                </div>
                <div class="cl-how-card compact">
                  <div class="cl-how-ico alt" aria-hidden="true">🎙️</div>
                  <div class="cl-how-copy">
                    <b>Join Voice Party Rooms</b>
                    <small>Speaking &amp; hosting rooms grants daily activity EXP</small>
                  </div>
                </div>
                <div class="cl-how-card compact">
                  <div class="cl-how-ico alt" aria-hidden="true">🔥</div>
                  <div class="cl-how-copy">
                    <b>Daily Check-in &amp; Tasks</b>
                    <small>Complete daily missions to level up faster</small>
                  </div>
                </div>
              </div>
            </section>

            <section class="cl-sec">
              <h3 class="cl-sec-title">Active Level Milestones</h3>
              <div class="cl-table" role="table" aria-label="Active Level Milestones" data-testid="cl-active-table">
                <div class="cl-trow cl-thead" role="row">
                  <span role="columnheader">Level</span>
                  <span role="columnheader">Title</span>
                </div>
                ${activeMilestones.map(ms => {
                  const achieved = activeSt.level >= ms.level;
                  const isCurrent = activeSt.currentMilestone.level === ms.level;
                  return `
                    <div class="cl-trow ${isCurrent ? 'is-current' : ''} ${achieved ? 'is-achieved' : ''}" role="row">
                      <span class="cl-tval tabular-nums" role="cell">Lv.${ms.level}</span>
                      <span class="cl-tico" role="cell">
                        <span class="cl-active-tier-lbl" style="color:${ms.accent}">${esc(ms.badge)}</span>
                      </span>
                    </div>
                  `;
                }).join('')}
              </div>
            </section>
          </div>
        `;
      }

      body.innerHTML = headerHtml + contentHtml;

      const backBtn = $('#clBackBtn', body);
      if (backBtn) backBtn.onclick = () => m.close();

      $$('[data-cl-tab]', body).forEach(btn => {
        btn.onclick = () => {
          const next = btn.dataset.clTab === 'active' ? 'active' : 'charm';
          if (next !== activeTab) {
            activeTab = next;
            paint();
          }
        };
      });

      const giftsBtn = $('#clOpenGiftsBtn', body);
      if (giftsBtn) {
        giftsBtn.onclick = () => {
          m.close();
          if (typeof openGiftSendModal === 'function') {
            const isSelf = typeof uid !== 'undefined' && u.uid === uid;
            openGiftSendModal(isSelf ? '' : u.uid, { allowPickPlayer: isSelf, targetName: u.name || 'Player' });
          }
        };
      }
    };

    paint();
    return m;
  }

  window.getUserEffectiveCharm = getUserEffectiveCharm;
  window.getCharmStatusForUser = getCharmStatusForUser;
  window.renderCharmBadgeSvg = renderCharmBadgeSvg;
  window.renderUserCharmBadge = renderUserCharmBadge;
  window.openCharmLevelsModal = openCharmLevelsModal;
})();
