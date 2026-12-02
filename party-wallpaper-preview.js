"use strict";
/* =====================================================================
   PARTY WALLPAPER PREVIEW (v1 · Task B)
   Full-screen mock of the real room (wallpaper, seat circles, chat strip, bottom bar).
   LOCAL ONLY: it never reads or writes the real room, never persists, never syncs.
   Two modes:  "room"    -> how it looks to me
               "members" -> how other members see it (their avatars + dark overlay)
   Used by the Wallpaper Store (every card) and the Developer Studio forms (required step).
   Performance: pauses on hidden tab, honors prefers-reduced-motion, full cleanup on close.
   Pure helpers (buildMockHtml / barState / canPublish) are unit-tested in Node.
   ===================================================================== */
(function (global) {
  const MODES = [
    { id: 'room', label: '👤 In my room' },
    { id: 'members', label: '👥 How members see it' }
  ];
  const FAKE_MEMBERS = [
    { name: 'Aarav', color: '#6366f1' }, { name: 'Riya', color: '#ec4899' }, { name: 'Kabir', color: '#10b981' },
    { name: 'Meera', color: '#f59e0b' }, { name: 'Zoya', color: '#06b6d4' }, { name: 'Dev', color: '#8b5cf6' }, { name: 'Isha', color: '#ef4444' }
  ];

  const esc = (s) => {
    if (typeof global.esc === 'function') return global.esc(s);
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  };
  const initial = (n) => (String(n || '?').trim().charAt(0) || '?').toUpperCase();
  const isShortGlyph = (a) => typeof a === 'string' && a && a.length <= 4 && !/^(https?:|data:)/i.test(a);

  /** Both previews (room + members) must be seen before a developer can publish. */
  function canPublish(flags) { return Boolean(flags && flags.room && flags.members); }

  /** Bottom bar: Back + (Buy 7d · N coins | Apply | Equipped | nothing for drafts). */
  function barState(cta, armed) {
    if (!cta || cta.type === 'none') return { back: 'Back', go: null };
    if (cta.type === 'equipped') return { back: 'Back', go: { text: '✓ Equipped', disabled: true, type: 'equipped' } };
    if (cta.type === 'locked') return { back: 'Back', go: { text: cta.text || '🔒 Locked', disabled: true, type: 'locked' } };
    if (cta.type === 'buy') {
      const price = Math.max(0, Number(cta.price) || 0);
      return {
        back: 'Back',
        go: {
          text: armed ? `Tap again to pay ${price.toLocaleString()} 🪙` : (cta.text || `Buy 7d · ${price.toLocaleString()} 🪙`),
          disabled: Boolean(cta.disabled), type: 'buy', confirm: Boolean(armed), reason: cta.reason || ''
        }
      };
    }
    return { back: 'Back', go: { text: cta.text || 'Apply', disabled: Boolean(cta.disabled), type: 'apply', reason: cta.reason || '' } };
  }

  function seatHtml(label, color, cls, glyph) {
    return `<div class="pwp-seat"><span class="pwp-av ${cls || ''}"${color ? ` style="background:${esc(color)}"` : ''}>${glyph}</span><span>${esc(label)}</span></div>`;
  }

  /** The UI that sits above the wallpaper. spec: { kind, name, roomName, mode, me:{name,avatar}, dpBg, dpGlyph, tag } */
  function buildMockHtml(spec) {
    const mode = spec.mode === 'members' ? 'members' : 'room';
    const me = spec.me || { name: 'You' };
    const roomName = spec.roomName || 'My Party Room';
    const dpStyle = spec.dpBg ? ` style="background:${esc(spec.dpBg)}"` : ' style="background:linear-gradient(135deg,#6366f1,#a855f7)"';
    const dpInner = spec.dpGlyph ? esc(spec.dpGlyph) : '';
    const meGlyph = isShortGlyph(me.avatar) ? esc(me.avatar) : esc(initial(me.name));

    let seats = '';
    if (mode === 'members') {
      seats += seatHtml(me.name || 'You', '#fbbf24', 'me', meGlyph);
      FAKE_MEMBERS.forEach((m) => { seats += seatHtml(m.name, m.color, '', esc(initial(m.name))); });
      seats += seatHtml('Seat 8', '', 'empty', '+');
    } else {
      seats += seatHtml(me.name || 'You', '#fbbf24', 'me', meGlyph);
      for (let i = 2; i <= 8; i++) seats += seatHtml(`Seat ${i}`, '', 'empty', '+');
    }

    const stage = spec.kind === 'dp'
      ? `<div class="pwp-dpcard"><div class="pwp-dp"${dpStyle}>${dpInner}</div><b>${esc(roomName)}</b><br><small>${esc(spec.name || 'Room DP')} · how your room card looks</small></div>`
      : `<div class="pwp-seats" data-testid="pwp-seats">${seats}</div>`;

    const chat = mode === 'members'
      ? '<span><b>Riya</b>Wallpaper is so good 😍</span><span><b>Aarav</b>Which one is this?</span><span class="sys">🎨 Owner changed the background</span>'
      : '<span class="sys">🎨 You changed the background</span><span><b>You</b>Looks great here ✨</span>';

    return `
      <div class="pwp-room-h"><span class="pwp-dp"${dpStyle}>${dpInner}</span><div><b>${esc(roomName)}</b><small>${mode === 'members' ? '8 members · Live' : '1 member · Preview'}</small></div></div>
      <div class="pwp-stage">${stage}</div>
      <div class="pwp-chat" data-testid="pwp-chat">${chat}</div>
      <div class="pwp-dock"><i>🔊</i><i>🎙️</i><em>Message…</em><i>➤</i></div>
      <div class="pwp-note">${mode === 'members' ? 'Members see it with their own avatars and the dark theme overlay' : 'Preview only — nothing is saved or sent to anyone'}</div>`;
  }

  let active = null;

  function close() {
    const a = active;
    if (!a) return;
    active = null;
    clearTimeout(a.armTimer);
    try { document.removeEventListener('visibilitychange', a.onVis); } catch (_) { /* ignore */ }
    try { document.removeEventListener('keydown', a.onKey, true); } catch (_) { /* ignore */ }
    if (a.video) {
      try { a.video.pause(); a.video.removeAttribute('src'); a.video.load(); } catch (_) { /* ignore */ }
    }
    try { a.root.remove(); } catch (_) { /* ignore */ }
    try { if (a.prevFocus && a.prevFocus.focus) a.prevFocus.focus(); } catch (_) { /* ignore */ }
    if (typeof a.opts.onClose === 'function') { try { a.opts.onClose(a.mode); } catch (_) { /* ignore */ } }
  }

  /**
   * spec: { kind, name, bgCss, artHtml, videoSrc, poster, dpBg, dpGlyph, roomName, me }
   * opts: { mode, cta:{type,price,text,disabled,reason}, onGo(), onClose(mode), onMode(mode) }
   */
  function open(spec, opts) {
    if (typeof document === 'undefined' || !spec) return null;
    close();
    const o = opts || {};
    const a = { opts: o, mode: o.mode === 'members' ? 'members' : 'room', armed: false, armTimer: 0, video: null, root: null, prevFocus: document.activeElement };
    const root = document.createElement('div');
    root.className = 'pwp-root';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', `Preview ${spec.name || ''}`);
    root.setAttribute('data-testid', 'pwp-root');
    a.root = root;

    const bg = document.createElement('div');
    bg.className = 'pwp-bg';
    if (spec.bgCss) bg.style.background = spec.bgCss;
    if (spec.videoSrc) {
      if (spec.poster) bg.style.background = `#050812 url("${spec.poster}") center / cover no-repeat`;
      const v = document.createElement('video');
      v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
      v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
      if (spec.poster) v.poster = spec.poster;
      v.src = spec.videoSrc;
      bg.appendChild(v);
      a.video = v;
    } else if (spec.artHtml) {
      bg.insertAdjacentHTML('beforeend', spec.artHtml);
    }
    root.appendChild(bg);
    const dim = document.createElement('div'); dim.className = 'pwp-dim'; root.appendChild(dim);

    const ui = document.createElement('div');
    ui.className = 'pwp-ui';
    ui.innerHTML = `
      <div class="pwp-top"><b>${esc(spec.name || 'Preview')}<small>· Preview</small></b><span class="pwp-tag">LOCAL ONLY</span></div>
      <div class="pwp-modes" role="tablist">${MODES.map((m) => `<button type="button" class="pwp-mode" role="tab" data-pwp-mode="${m.id}" data-testid="pwp-mode-${m.id}">${m.label}</button>`).join('')}</div>
      <div class="pwp-body"></div>
      <div class="pwp-bar"></div>`;
    ui.querySelector('.pwp-body').style.cssText = 'display:flex;flex-direction:column;flex:1;min-height:0';
    root.appendChild(ui);

    const paint = () => {
      root.dataset.mode = a.mode;
      ui.querySelectorAll('[data-pwp-mode]').forEach((b) => {
        const on = b.dataset.pwpMode === a.mode;
        b.classList.toggle('on', on);
        b.setAttribute('aria-selected', String(on));
      });
      ui.querySelector('.pwp-body').innerHTML = buildMockHtml({ ...spec, mode: a.mode });
      const st = barState(o.cta, a.armed);
      const bar = ui.querySelector('.pwp-bar');
      bar.innerHTML = `<button type="button" class="pwp-btn" data-pwp-back data-testid="pwp-back">${esc(st.back)}</button>` +
        (st.go ? `<button type="button" class="pwp-btn go${st.go.confirm ? ' confirm' : ''}" data-pwp-go data-testid="pwp-go" ${st.go.disabled ? 'disabled' : ''}${st.go.reason ? ` title="${esc(st.go.reason)}"` : ''}>${esc(st.go.text)}</button>` : '');
    };
    const setMode = (m) => {
      a.mode = m === 'members' ? 'members' : 'room';
      paint();
      if (typeof o.onMode === 'function') { try { o.onMode(a.mode); } catch (_) { /* ignore */ } }
    };

    root.addEventListener('click', (e) => {
      const mb = e.target.closest('[data-pwp-mode]');
      if (mb) return setMode(mb.dataset.pwpMode);
      if (e.target.closest('[data-pwp-back]')) return close();
      const go = e.target.closest('[data-pwp-go]');
      if (go && !go.disabled) {
        const cta = o.cta || {};
        if (cta.type === 'buy' && !a.armed) {
          a.armed = true; paint();
          a.armTimer = setTimeout(() => { a.armed = false; if (active === a) paint(); }, 4000);
          return;
        }
        const fn = o.onGo;
        close();
        if (typeof fn === 'function') fn();
      }
    });
    a.onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    document.addEventListener('keydown', a.onKey, true);

    const reduced = (() => { try { return Boolean(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (_) { return false; } })();
    const playVideo = () => { if (a.video && !reduced) { const p = a.video.play(); if (p && typeof p.catch === 'function') p.catch(() => {}); } };
    a.onVis = () => {
      const hidden = document.hidden;
      root.classList.toggle('pwp-paused', hidden);
      if (a.video) { if (hidden) { try { a.video.pause(); } catch (_) { /* ignore */ } } else playVideo(); }
    };
    document.addEventListener('visibilitychange', a.onVis);

    active = a;
    paint();
    document.body.appendChild(root);
    playVideo();
    if (typeof o.onMode === 'function') { try { o.onMode(a.mode); } catch (_) { /* ignore */ } }
    const back = root.querySelector('[data-pwp-back]');
    if (back && back.focus) back.focus();
    return { close };
  }

  global.PartyWallpaperPreview = {
    open, close, MODES, canPublish,
    isOpen: () => Boolean(active),
    _test: { buildMockHtml, barState, canPublish }
  };
})(typeof window !== 'undefined' ? window : globalThis);
