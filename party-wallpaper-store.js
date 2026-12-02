"use strict";
/* =====================================================================
   STUDY GAME — UNIFIED WALLPAPER STORE (v2 · Tasks A + B + D)
   One full-screen store for every room wallpaper / DP:
     Free · Coin Shop (7-day passes) · Live Video (7-day room passes) · Room DP
   Opened from: Edit Room button, room "Theme" button, Room Info → Backgrounds.
   It REUSES the existing purchase / ownership / 7-day logic (no data is migrated or lost):
     - Coin passes  : party.js  partyBuyCoinWallpaper / partyApplyCoinWallpaper
     - Live video   : party-room-extras.js  buyRoomVideoWallpaper / applyRoomVideoWallpaper
     - Free scenes  : party.js  applyRoomBackgroundInPlace
     - Room DP      : party.js  partySetRoomDp
   Pure logic (formatTimeLeft / classifyItem / buildItems) is exposed on
   PartyWallpaperStore._test so it can be unit-tested in Node.
   ===================================================================== */
(function (global) {
  const DAY_MS = 86400000;
  const HOUR_MS = 3600000;
  const MIN_MS = 60000;
  const PASS_DAYS = 7;

  const TABS = [
    { id: 'free', label: 'Free', icon: '🎁' },
    { id: 'coin', label: 'Coin Shop', icon: '🪙' },
    { id: 'video', label: 'Live Video', icon: '🎬' },
    { id: 'dp', label: 'Room DP', icon: '🖼' }
  ];

  /* ------------------------------------------------------------------
     PURE LOGIC (no DOM, no globals) — unit-tested in Node
     ------------------------------------------------------------------ */
  function formatTimeLeft(ms) {
    const rem = Math.max(0, Number(ms) || 0);
    if (rem <= 0) return 'Expired';
    const d = Math.floor(rem / DAY_MS);
    const h = Math.floor((rem % DAY_MS) / HOUR_MS);
    if (d >= 1) return `${d}d ${h}h left`;
    const mins = Math.max(1, Math.floor((rem % HOUR_MS) / MIN_MS));
    return `${h}h ${mins}m left`;
  }

  /** Decides badge / sub-text / button for one store item. */
  function classifyItem(it, perms) {
    const canChange = Boolean(perms && perms.canChange);
    const isOwner = Boolean(perms && perms.isOwner);
    const price = Math.max(0, Number(it.price) || 0);
    const kind = it.kind;
    const devLeft = it.devAsset && Number(it.devDaysLeft) > 0 ? ` · ${Number(it.devDaysLeft)}d in store` : '';

    if (it.levelLocked) {
      const lv = Number(it.minLevel || 1);
      return {
        state: 'locked',
        badge: `🔒 Lv.${lv}`,
        sub: it.lockReason || `Reach Room Lv.${lv} to use`,
        cta: { type: 'locked', text: `🔒 Lv.${lv}`, disabled: true, reason: it.lockReason || '' }
      };
    }
    if (it.equipped) {
      return {
        state: 'equipped',
        badge: 'Equipped',
        sub: (price > 0 ? formatTimeLeft(it.remainingMs) : 'In use') + devLeft,
        cta: { type: 'equipped', text: '✓ Equipped', disabled: true, reason: '' }
      };
    }
    if (price > 0 && !it.owned) {
      const needOwner = kind === 'video';
      const allowed = needOwner ? isOwner : canChange;
      const reason = allowed ? '' : (needOwner ? 'Only the Room Owner can buy Live Video wallpapers' : 'Only Room Owner or Admins can buy wallpapers');
      return {
        state: it.expired ? 'expired' : 'buy',
        badge: it.expired ? 'Expired · Renew' : `🪙 ${price.toLocaleString()}`,
        sub: `${PASS_DAYS}-day pass · ${price.toLocaleString()} 🪙${devLeft}`,
        cta: { type: 'buy', text: `${it.expired ? 'Renew' : 'Buy'} ${PASS_DAYS}d · ${price.toLocaleString()} 🪙`, disabled: !allowed, reason, price }
      };
    }
    if (price > 0 && it.owned) {
      return {
        state: 'owned',
        badge: 'Owned',
        sub: formatTimeLeft(it.remainingMs) + devLeft,
        cta: { type: 'apply', text: 'Apply', disabled: !canChange, reason: canChange ? '' : 'Only Room Owner or Admins can apply wallpapers' }
      };
    }
    return {
      state: 'free',
      badge: 'Free',
      sub: (kind === 'dp' ? 'Room DP' : 'Free scene') + devLeft,
      cta: { type: 'apply', text: 'Apply', disabled: !canChange, reason: canChange ? '' : 'Only Room Owner or Admins can change this' }
    };
  }

  const STATE_RANK = { equipped: 0, owned: 1, free: 2, buy: 3, expired: 3, locked: 4 };

  /**
   * env = {
   *   now, roomLv, activeBgId, coverId, meta, covers, ownedSet, passExpiry, videoCatalog,
   *   canChange, isOwner, canSelect(id) -> {allowed,minLevel,reason}, devDaysLeft(id) -> number
   * }
   * Returns { free:[], coin:[], video:[], dp:[] } — each item already carries `.ui` (classifyItem result).
   */
  function buildItems(env) {
    const now = Number(env.now) || Date.now();
    const activeId = String(env.activeBgId || 'club');
    const out = { free: [], coin: [], video: [], dp: [] };
    const perms = { canChange: env.canChange, isOwner: env.isOwner };
    const devLeft = (id) => (typeof env.devDaysLeft === 'function' ? Number(env.devDaysLeft(id)) || 0 : 0);

    Object.values(env.meta || {}).forEach((b) => {
      if (!b || !b.id || b.type === 'video' || b.id === 'custom') return;
      const price = Math.max(0, Math.round(Number(b.coinPrice || 0)));
      const base = {
        id: String(b.id),
        name: String(b.name || b.id),
        price,
        accent: b.accent || '#fbbf24',
        thumb: b.css || '',
        animated: Boolean(b.animated || b.artType || (b.fx && b.fx !== 'none')),
        devAsset: Boolean(b.devAsset),
        devDaysLeft: b.devAsset ? devLeft(b.id) : 0,
        desc: b.desc || '',
        minLevel: Number(b.minLevel || 1)
      };
      if (price > 0) {
        const exp = Number((env.passExpiry || {})[b.id] || 0);
        const owned = Boolean(env.ownedSet && env.ownedSet.has(b.id));
        const it = {
          ...base,
          kind: 'coin',
          owned,
          expired: !owned && exp > 0 && exp <= now,
          remainingMs: owned && exp > 0 ? Math.max(0, exp - now) : 0,
          equipped: owned && activeId === b.id,
          levelLocked: owned && Number(env.roomLv || 1) < base.minLevel
        };
        out.coin.push(it);
      } else {
        const gate = typeof env.canSelect === 'function' ? env.canSelect(b.id) : { allowed: true, minLevel: base.minLevel };
        out.free.push({
          ...base,
          kind: 'free',
          owned: true,
          minLevel: Number((gate && gate.minLevel) || base.minLevel),
          levelLocked: Boolean(gate && gate.allowed === false),
          lockReason: (gate && gate.reason) || '',
          equipped: activeId === b.id
        });
      }
    });

    (env.videoCatalog || []).forEach((v) => {
      if (!v || !v.id) return;
      const exp = Number(v.expiresAt || 0);
      const remaining = v.owned ? (exp > 0 ? Math.max(0, exp - now) : Number(v.daysLeft || PASS_DAYS) * DAY_MS) : 0;
      out.video.push({
        kind: 'video',
        id: String(v.id),
        name: String(v.name || v.id),
        price: Math.max(0, Number(v.price || 0)),
        accent: v.accent || '#fbbf24',
        thumb: v.poster ? `linear-gradient(180deg, rgba(8,10,20,.12), rgba(8,10,20,.4)), url("${v.poster}") center / cover no-repeat` : '',
        poster: v.poster || '',
        videoSrc: v.videoSrc || '',
        desc: v.desc || '',
        devAsset: Boolean(v.devAsset),
        devDaysLeft: v.devAsset ? devLeft(v.id) : 0,
        owned: Boolean(v.owned),
        expired: Boolean(v.expired),
        remainingMs: remaining,
        equipped: Boolean(v.owned) && activeId === v.id,
        animated: true,
        minLevel: 1,
        levelLocked: false
      });
    });

    const coverId = String(env.coverId || 'cover_tensura');
    Object.entries(env.covers || {}).forEach(([id, cv]) => {
      if (!cv) return;
      out.dp.push({
        kind: 'dp',
        id,
        name: String(cv.name || id),
        price: 0,
        accent: '#fbbf24',
        thumb: cv.bg || '',
        glyph: cv.glyph || '',
        devAsset: Boolean(cv.devAsset),
        devDaysLeft: cv.devAsset ? (devLeft(id) || Number(cv.daysLeft || 0)) : 0,
        owned: true,
        equipped: coverId === id,
        minLevel: 1,
        levelLocked: false
      });
    });

    TABS.forEach(({ id: tab }) => {
      out[tab].forEach((it) => { it.ui = classifyItem(it, perms); });
      out[tab] = out[tab]
        .map((it, i) => ({ it, i }))
        .sort((a, b) => (STATE_RANK[a.it.ui.state] - STATE_RANK[b.it.ui.state]) || (a.i - b.i))
        .map((x) => x.it);
    });
    return out;
  }

  /**
   * Turns one store item into the spec the local Preview screen needs. Pure (no DOM).
   * ctx = { backdropFor(id) -> {css, artHtml}, current: {css, artHtml}, roomName, me }
   */
  function buildPreviewSpec(it, ctx) {
    const c = ctx || {};
    const base = { kind: it.kind, name: it.name, roomName: c.roomName || 'My Party Room', me: c.me || { name: 'You' } };
    if (it.kind === 'video') {
      return { ...base, videoSrc: it.videoSrc || '', poster: it.poster || '', bgCss: it.thumb || '' };
    }
    if (it.kind === 'dp') {
      const cur = c.current || { css: '', artHtml: '' };
      return { ...base, dpBg: it.thumb || '', dpGlyph: it.glyph || '', bgCss: cur.css || '', artHtml: cur.artHtml || '' };
    }
    const b = typeof c.backdropFor === 'function' ? (c.backdropFor(it.id) || {}) : {};
    return { ...base, bgCss: b.css || it.thumb || '', artHtml: b.artHtml || '' };
  }

  /** CTA the preview bottom bar uses: same rules as the card button (buy / apply / equipped / locked). */
  function previewCta(it) {
    const cta = (it.ui && it.ui.cta) || { type: 'apply', text: 'Apply' };
    if (cta.type === 'buy') return { type: 'buy', price: cta.price, text: cta.text, disabled: cta.disabled, reason: cta.reason };
    return { type: cta.type, text: cta.text, disabled: cta.disabled, reason: cta.reason };
  }

  /** Developer Studio list: only developer-published items, soonest-to-expire first. */
  function devOwnItems(items) {
    const out = [];
    ['free', 'coin', 'video', 'dp'].forEach((t) => (items[t] || []).forEach((it) => { if (it.devAsset) out.push(it); }));
    return out.sort((a, b) => (Number(a.devDaysLeft) || 0) - (Number(b.devDaysLeft) || 0));
  }

  /** Which tab holds the currently equipped wallpaper (so the store opens on it). */
  function pickStartTab(items) {
    for (const t of ['video', 'coin', 'free']) {
      if ((items[t] || []).some((it) => it.equipped)) return t;
    }
    return 'free';
  }

  /* ------------------------------------------------------------------
     UI (browser only)
     ------------------------------------------------------------------ */
  const escS = (s) => {
    if (typeof global.esc === 'function') return global.esc(s);
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  };
  const say = (msg) => { if (typeof global.toast === 'function') global.toast(msg); };
  const isDev = () => { try { return typeof global.partyIsDev === 'function' && Boolean(global.partyIsDev()); } catch (_) { return false; } };
  const rulesOf = () => global.PartyRoomRules || null;
  const extrasOf = () => global.PartyRoomExtras || null;

  let current = null; // { m, roomId, rm, tab, pending, pendingTimer, tick }

  function liveRoom(st) {
    try {
      if (typeof partyRooms !== 'undefined' && Array.isArray(partyRooms)) {
        return partyRooms.find((r) => r && r.id === st.roomId) || st.rm;
      }
    } catch (_) { /* ignore */ }
    return st.rm;
  }

  function myCoins() {
    try { return Number((typeof me !== 'undefined' && me && me.coins) || 0); } catch (_) { return 0; }
  }

  function gatherEnv(rm) {
    const rules = rulesOf();
    const extras = extrasOf();
    if (extras && typeof extras.hydrateOwnedBackgrounds === 'function') {
      try { extras.hydrateOwnedBackgrounds(rm); } catch (_) { /* ignore */ }
    }
    const myUid = (typeof uid !== 'undefined') ? uid : '';
    const lvInfo = rules && typeof rules.computeRoomLevel === 'function' ? rules.computeRoomLevel(rm.roomXp || 0) : { level: 1 };
    let canChange = false;
    try {
      if (rules && typeof rules.canPerformRoomAction === 'function') canChange = Boolean(rules.canPerformRoomAction(rm, myUid, 'edit_settings').allowed);
      else if (typeof canModerateRoom === 'function') canChange = Boolean(canModerateRoom(rm));
    } catch (_) { canChange = false; }
    const isOwner = Boolean(rules && typeof rules.isRoomOwner === 'function' && rules.isRoomOwner(rm, myUid));

    let activeBgId = rm.background || 'club';
    try {
      if (typeof getRoomEffectiveBgId === 'function') activeBgId = getRoomEffectiveBgId(rm);
      if (rules && rules.isVideoBackground && rules.isVideoBackground(activeBgId) && rules.isVideoBackgroundExpired(rm, activeBgId)) activeBgId = 'club';
    } catch (_) { /* ignore */ }

    let ownedSet = new Set();
    let passExpiry = {};
    try { if (typeof getOwnedRoyalBackgroundIds === 'function') ownedSet = getOwnedRoyalBackgroundIds(); } catch (_) { /* ignore */ }
    try { if (typeof getWallpaperPassExpiryMap === 'function') passExpiry = getWallpaperPassExpiryMap(); } catch (_) { /* ignore */ }

    const assets = (() => {
      try { return typeof readLocalDevBgAssets === 'function' ? readLocalDevBgAssets() : []; } catch (_) { return []; }
    })();
    const byId = new Map(assets.map((a) => [String(a && a.id), a]));
    const devDaysLeft = (id) => {
      const a = byId.get(String(id));
      try { return a && typeof devAssetDaysLeft === 'function' ? devAssetDaysLeft(a) : 0; } catch (_) { return 0; }
    };

    return {
      now: Date.now(),
      roomLv: Number(lvInfo.level || 1),
      activeBgId,
      coverId: rm.cover || 'cover_tensura',
      meta: typeof global.partyGetBgMeta === 'function' ? global.partyGetBgMeta() : {},
      covers: typeof global.partyGetCovers === 'function' ? global.partyGetCovers() : {},
      ownedSet,
      passExpiry,
      videoCatalog: rules && typeof rules.getVideoBackgroundCatalog === 'function' ? rules.getVideoBackgroundCatalog(rm) : [],
      canChange,
      isOwner,
      canSelect: (id) => (rules && typeof rules.canSelectRoomBackground === 'function' ? rules.canSelectRoomBackground(rm, id) : { allowed: true, minLevel: 1 }),
      devDaysLeft
    };
  }

  /** Frozen (non-animated) snapshot of the art wallpaper for the card thumbnail — no running animations in the grid. */
  function staticArt(it) {
    const A = global.PartyWallpaperArt;
    if (!A || it.kind !== 'coin' || !A.has(it.id)) return '';
    return A.render(it.id).replace('class="pwa-art ', 'class="pwa-art pwa-static ');
  }

  function cardHtml(it) {
    const ui = it.ui;
    const cta = ui.cta;
    const isPrimary = cta.type === 'buy';
    const tags = [];
    if (it.kind === 'video') tags.push('<span class="pws-tag live">▶ LIVE</span>');
    else if (it.animated) tags.push('<span class="pws-tag anim">✦ Animated</span>');
    if (it.devAsset) tags.push('<span class="pws-tag dev">DEV</span>');
    const preview = `<button type="button" class="btn sm ghost pws-btn" data-pws-preview="${escS(it.id)}" data-pws-kind="${escS(it.kind)}" data-testid="pws-preview-${escS(it.id)}">👁 Preview</button>`;
    const del = (isDev() && it.devAsset)
      ? `<button type="button" class="btn sm red pws-btn pws-del" data-pws-devdel="${escS(it.id)}" data-pws-kind="${escS(it.kind)}" title="Delete for everyone" aria-label="Delete">🗑</button>`
      : '';
    return `
      <article class="pws-card ${escS(ui.state)}${it.equipped ? ' on' : ''}" data-testid="pws-card-${escS(it.id)}" style="--pws-accent:${escS(it.accent)}">
        <div class="pws-thumb pws-thumb-${escS(it.kind)}" style="background:${escS(it.thumb)}">
          ${staticArt(it)}
          ${it.kind === 'dp' ? `<span class="pws-dp-glyph">${escS(it.glyph || '')}</span>` : ''}
          <div class="pws-tags">${tags.join('')}</div>
          <span class="pws-badge ${escS(ui.state)}">${escS(ui.badge)}</span>
        </div>
        <div class="pws-meta"><b>${escS(it.name)}</b><small data-pws-sub="${escS(it.id)}">${escS(ui.sub)}</small></div>
        <div class="pws-acts">
          ${preview}
          <button type="button" class="btn sm ${isPrimary ? 'gold' : (cta.type === 'equipped' ? 'ok' : 'ghost')} pws-btn pws-cta" data-pws-act="${escS(cta.type)}" data-pws-kind="${escS(it.kind)}" data-pws-id="${escS(it.id)}" data-pws-label="${escS(cta.text)}" ${isPrimary ? `data-pws-price="${Number(cta.price || 0)}"` : ''} ${cta.disabled ? 'disabled' : ''} ${cta.reason ? `title="${escS(cta.reason)}"` : ''} data-testid="pws-${escS(cta.type)}-${escS(it.id)}">${escS(cta.text)}</button>
          ${del}
        </div>
      </article>`;
  }

  function render(st) {
    const m = st.m;
    if (!m || !m.isConnected) return;
    const rm = liveRoom(st);
    if (!rm) return;
    const env = gatherEnv(rm);
    const items = buildItems(env);
    st.items = items;
    if (!st.tab) st.tab = pickStartTab(items);

    const list = items[st.tab] || [];
    const activeName = (() => {
      const all = [...items.free, ...items.coin, ...items.video];
      const hit = all.find((x) => x.id === env.activeBgId);
      return hit ? hit.name : 'Club';
    })();
    const dev = isDev();
    const note = !env.canChange
      ? '👀 Browse only — Room Owner &amp; Admins can buy and apply wallpapers.'
      : (st.tab === 'video' && !env.isOwner ? 'Only the Room Owner can buy Live Video wallpapers · Admins can apply owned ones.' : '');

    const root = m.querySelector('.pws-root');
    const prevScroll = m.querySelector('.pws-scroll');
    const keepTop = prevScroll ? prevScroll.scrollTop : 0;

    root.innerHTML = `
      <div class="pws-top">
        <div class="pws-sum" data-testid="pws-summary">
          <div class="pws-sum-l"><small>Now in your room</small><b>${escS(activeName)}</b></div>
          <div class="pws-sum-r">
            ${dev ? '<span class="pws-pill dev" data-testid="pws-dev-badge">🛠 Dev mode: ON</span>' : ''}
            <span class="pws-pill">Lv.${env.roomLv}</span>
            <span class="pws-pill gold" data-testid="pws-coins">🪙 ${myCoins().toLocaleString()}</span>
          </div>
        </div>
        ${dev ? `
        <div class="pws-dev" data-testid="pws-dev-strip">
          <small>🛠 Developer Studio · every item needs a room + member preview, and auto-expires in max 7 days</small>
          <div class="pws-dev-row">
            <button type="button" class="btn sm gold" data-pws-dev="bg" data-testid="pws-dev-add-bg">➕ Wallpaper</button>
            <button type="button" class="btn sm gold" data-pws-dev="vbg" data-testid="pws-dev-add-vbg">🎬 Live Video</button>
            <button type="button" class="btn sm gold" data-pws-dev="dp" data-testid="pws-dev-add-dp">🖼 Room DP</button>
          </div>
          ${(() => { const mine = devOwnItems(items); return mine.length ? `<div class="pws-dev-list" data-testid="pws-dev-list">${mine.map((x) => `<div class="pws-dev-item"><b>${escS(x.name)}</b><small>${escS(x.kind === 'video' ? 'Live' : (x.kind === 'dp' ? 'DP' : 'Wallpaper'))} · ${Number(x.devDaysLeft) || 0}d left</small><button type="button" class="btn sm red pws-btn pws-del" data-pws-devdel="${escS(x.id)}" data-pws-kind="${escS(x.kind)}" aria-label="Delete ${escS(x.name)}">🗑</button></div>`).join('')}</div>` : '<small>No published items yet.</small>'; })()}
        </div>` : ''}
        <div class="pws-tabs" role="tablist" aria-label="Wallpaper store sections">
          ${TABS.map((t) => `<button type="button" role="tab" aria-selected="${st.tab === t.id}" class="pws-tab${st.tab === t.id ? ' on' : ''}" data-pws-tab="${t.id}" data-testid="pws-tab-${t.id}"><span>${t.icon} ${t.label}</span><i>${(items[t.id] || []).length}</i></button>`).join('')}
        </div>
        ${note ? `<div class="pws-note">${note}</div>` : ''}
      </div>
      <div class="pws-scroll">
        ${list.length ? `<div class="pws-grid" data-testid="pws-grid-${escS(st.tab)}">${list.map(cardHtml).join('')}</div>`
          : '<div class="pws-empty">Nothing here yet.</div>'}
      </div>`;
    const sc = m.querySelector('.pws-scroll');
    if (sc && keepTop) sc.scrollTop = keepTop;
  }

  function clearPending(st) {
    clearTimeout(st.pendingTimer);
    st.pending = '';
  }

  function afterChange(st) {
    const extras = extrasOf();
    try { if (extras && typeof extras.syncRoomVideoBackdrop === 'function') extras.syncRoomVideoBackdrop(); } catch (_) { /* ignore */ }
    render(st);
  }

  function runAction(st, kind, act, id) {
    const rm = liveRoom(st);
    const extras = extrasOf();
    if (!rm) return;

    if (act === 'buy') {
      if (kind === 'coin') {
        const res = typeof global.partyBuyCoinWallpaper === 'function' ? global.partyBuyCoinWallpaper(rm, id) : { ok: false, error: 'Store not ready' };
        if (!res.ok) { if (!res.silent) say(res.error || 'Could not buy wallpaper'); return; }
        say(res.days ? `✨ Unlocked ${res.name} for ${res.days} days!` : `✨ Unlocked & applied ${res.name}!`);
        return afterChange(st);
      }
      if (kind === 'video') {
        if (!extras || typeof extras.buyRoomVideoWallpaper !== 'function') return say('Live wallpapers are not ready yet');
        const res = extras.buyRoomVideoWallpaper(rm, id);
        if (!res.ok) { say(res.error || 'Could not buy wallpaper'); return; }
        if (res.applied && !res.applied.ok) say(res.applied.error || 'Bought, but could not apply');
        else say(res.alreadyOwned ? `Background: ${res.bg.name}` : `🎬 ${res.bg.name} unlocked for 7 days · ${Number(res.cost).toLocaleString()} 🪙`);
        return afterChange(st);
      }
      return;
    }

    if (act === 'apply') {
      let res = { ok: false, error: 'Could not apply' };
      if (kind === 'free') {
        res = typeof global.applyRoomBackgroundInPlace === 'function' ? global.applyRoomBackgroundInPlace(rm, id) : res;
        if (res && res.ok) say(`🎨 Background applied: ${res.name || id}`); // errors are already toasted by the applier
        return afterChange(st);
      }
      if (kind === 'coin') {
        res = typeof global.partyApplyCoinWallpaper === 'function' ? global.partyApplyCoinWallpaper(rm, id) : res;
      } else if (kind === 'video') {
        res = extras && typeof extras.applyRoomVideoWallpaper === 'function' ? extras.applyRoomVideoWallpaper(rm, id) : res;
      } else if (kind === 'dp') {
        res = typeof global.partySetRoomDp === 'function' ? global.partySetRoomDp(rm, id) : res;
        if (res.ok) say('✓ Room DP updated');
        else if (!res.silent) say(res.error || 'Could not change DP');
        return afterChange(st);
      }
      if (res.ok) say(`🎨 Background applied: ${res.name || id}`);
      else if (!res.silent) say(res.error || 'Could not apply wallpaper');
      return afterChange(st);
    }
  }

  function onClick(st, e) {
    const tab = e.target.closest('[data-pws-tab]');
    if (tab) {
      clearPending(st);
      st.tab = tab.dataset.pwsTab;
      render(st);
      return;
    }

    const devBtn = e.target.closest('[data-pws-dev]');
    if (devBtn) {
      if (!isDev()) return say('Developer only tool');
      if (typeof global.openDevAddBackgroundModal !== 'function') return say('Developer tool not loaded');
      const kind = devBtn.dataset.pwsDev;
      const done = () => { st.tab = kind === 'vbg' ? 'video' : (kind === 'dp' ? 'dp' : 'free'); render(st); };
      if (kind === 'bg') global.openDevAddBackgroundModal(done);
      else global.openDevAddBackgroundModal(done, { kind });
      return;
    }

    const del = e.target.closest('[data-pws-devdel]');
    if (del) {
      if (!isDev()) return say('Developer only tool');
      const id = del.dataset.pwsDevdel;
      const kind = del.dataset.pwsKind;
      if (!window.confirm('Delete this item for everyone?')) return;
      const apiKind = kind === 'video' ? 'vbg' : (kind === 'dp' ? 'dp' : 'bg');
      if (typeof global.partyDeleteDevAsset === 'function' && global.partyDeleteDevAsset(id, apiKind)) say('🗑 Deleted');
      render(st);
      return;
    }

    const prev = e.target.closest('[data-pws-preview]');
    if (prev) {
      clearPending(st);
      const P = global.PartyWallpaperPreview;
      if (!P || typeof P.open !== 'function') return say('Preview not available');
      const all = [].concat(st.items.free, st.items.coin, st.items.video, st.items.dp);
      const it = all.find((x) => x.id === prev.dataset.pwsPreview && x.kind === prev.dataset.pwsKind);
      if (!it) return say('Preview not available');
      const rm = liveRoom(st);
      const env = gatherEnv(rm);
      const backdropFor = (id) => (typeof global.partyPreviewBackdrop === 'function' ? global.partyPreviewBackdrop(id, 'default') : {});
      let meInfo = { name: 'You' };
      try { if (typeof me !== 'undefined' && me) meInfo = { name: me.name || 'You', avatar: me.avatar || '' }; } catch (_) { /* ignore */ }
      const spec = buildPreviewSpec(it, { backdropFor, current: backdropFor(env.activeBgId), roomName: rm && rm.name, me: meInfo });
      const cta = previewCta(it);
      P.open(spec, {
        mode: 'room',
        cta,
        onGo: () => { if (cta.type === 'buy' || cta.type === 'apply') runAction(st, it.kind, cta.type, it.id); }
      });
      return;
    }

    const cta = e.target.closest('[data-pws-act]');
    if (!cta || cta.disabled) return;
    const act = cta.dataset.pwsAct;
    const kind = cta.dataset.pwsKind;
    const id = cta.dataset.pwsId;
    if (act === 'locked' || act === 'equipped') return;

    if (act === 'buy') {
      const key = `${kind}:${id}`;
      if (st.pending !== key) {
        // First tap arms the purchase, second tap pays — avoids accidental coin spend.
        clearPending(st);
        st.pending = key;
        const price = Number(cta.dataset.pwsPrice || 0);
        cta.classList.add('confirm');
        cta.textContent = `Tap again to pay ${price.toLocaleString()} 🪙`;
        st.pendingTimer = setTimeout(() => {
          st.pending = '';
          if (cta.isConnected) {
            cta.classList.remove('confirm');
            cta.textContent = cta.dataset.pwsLabel || 'Buy';
          }
        }, 4000);
        return;
      }
      clearPending(st);
    }
    runAction(st, kind, act, id);
  }

  function close() {
    try { if (global.PartyWallpaperPreview) global.PartyWallpaperPreview.close(); } catch (_) { /* ignore */ }
    if (current && current.m && current.m.isConnected) {
      try { current.m.close(); } catch (_) { /* ignore */ }
    }
    current = null;
  }

  function open(rm, opts) {
    if (!rm || typeof modal !== 'function') return false;
    if (current && current.m && current.m.isConnected) close();
    const st = { m: null, roomId: rm.id, rm, tab: (opts && opts.tab) || '', pending: '', pendingTimer: 0, tick: 0, items: null };
    const m = modal('🎨 Wallpaper Store', '<div class="pws-root" data-testid="pws-store"></div>', 'pws-sheet');
    m.classList.add('pws-mb');
    st.m = m;
    current = st;
    m.addEventListener('click', (e) => onClick(st, e));
    m.onclose = () => {
      try { if (global.PartyWallpaperPreview) global.PartyWallpaperPreview.close(); } catch (_) { /* ignore */ }
      clearInterval(st.tick);
      clearTimeout(st.pendingTimer);
      if (current === st) current = null;
    };
    st.tick = setInterval(() => {
      if (!m.isConnected) { clearInterval(st.tick); return; }
      if (typeof document !== 'undefined' && document.hidden) return; // no work while the tab is hidden
      if (!st.pending) render(st);
    }, 30000);
    render(st);
    if (typeof global.partySyncDevAssets === 'function') {
      Promise.resolve(global.partySyncDevAssets()).then((changed) => { if (changed && m.isConnected) render(st); }).catch(() => {});
    }
    return true;
  }

  global.PartyWallpaperStore = {
    open,
    close,
    TABS,
    _test: { formatTimeLeft, classifyItem, buildItems, pickStartTab, buildPreviewSpec, previewCta, devOwnItems }
  };
})(typeof window !== 'undefined' ? window : globalThis);
