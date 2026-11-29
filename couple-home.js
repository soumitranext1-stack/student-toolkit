"use strict";

/* ===== Study Game — My Home / Couple Ring Space, Ring Box & Ring Detail View (v64) =====
   Clean, zero-lag modal system inspired by My Home, Ring Box, and Ring of Dominion cards.
   Supports unlimited CP rings for one partner with instant Ring Box + Rings Owned sync. */

(function () {
  const CHR = () => (typeof window !== 'undefined' && window.CoupleHomeRules ? window.CoupleHomeRules : null);

  function fmtRelShort(ts) {
    const n = Number(ts || 0);
    if (!n) return '';
    const diff = Math.max(0, Date.now() - n);
    if (diff < 60000) return 'Just now';
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return `${Math.floor(diff / 86400000)}d ago`;
  }

  function renderRingGraphic(ringOrArt, size, withPlate) {
    const s = Math.max(14, Number(size || 46));
    const target = ringOrArt || 'diamond';
    if (typeof RingArt !== 'undefined' && typeof RingArt.renderRingSvg === 'function') {
      return RingArt.renderRingSvg(target, s, { plate: withPlate === true });
    }
    return `<span style="font-size:${Math.round(s * 0.65)}px;line-height:1">💍</span>`;
  }

  function getCatalogRings() {
    if (typeof RingRules !== 'undefined' && typeof RingRules.getAllWeddingRings === 'function') {
      return RingRules.getAllWeddingRings();
    }
    return [];
  }

  function getLiveUserDoc(targetUser) {
    if (!targetUser) return me;
    if (targetUser.uid === uid) return me;
    const found = typeof allUsers === 'function' ? allUsers().find(x => x && x.uid === targetUser.uid) : null;
    return found || targetUser;
  }

  function getCoupleHomeData(targetUser) {
    const liveU = getLiveUserDoc(targetUser);
    const rules = CHR();
    const usersList = typeof allUsers === 'function' ? allUsers() : [];
    const evs = typeof giftEvents !== 'undefined' && Array.isArray(giftEvents) ? giftEvents : [];
    const catalog = getCatalogRings();
    if (rules && typeof rules.resolveCoupleHomeSummary === 'function') {
      return {
        user: liveU,
        ...rules.resolveCoupleHomeSummary(liveU, usersList, evs, catalog, Date.now())
      };
    }
    return {
      user: liveU,
      hasPartner: false,
      bond: null,
      partner: null,
      daysTogether: 0,
      loveScore: 0,
      loveLevel: 1,
      blessings: Number(liveU.coupleBlessings || 0),
      ringsOwnedCount: Array.isArray(liveU.ownedRings) ? liveU.ownedRings.length : 0,
      totalRingsCollected: Array.isArray(liveU.ownedRings) ? liveU.ownedRings.length : 0,
      ringItems: [],
      recentGifts: []
    };
  }

  /* ===== Inline CP Partner / My Home Pill (placed cleanly below Name & ID) ===== */
  function renderCornerCpPartnerBadgeHtml(targetUser, isSelf) {
    const data = getCoupleHomeData(targetUser);
    const ownerUid = String((data.user && data.user.uid) || uid);

    if (data.hasPartner && data.partner) {
      const equippedRingDef = (data.user.equippedRing && typeof RingRules !== 'undefined' && RingRules.getRingById(data.user.equippedRing))
        || data.ringItems[0]
        || null;
      const miniRingHtml = renderRingGraphic(equippedRingDef || 'diamond', 15);
      return `
        <button type="button"
          class="pf-corner-cp-badge pf-inline-cp-badge has-partner"
          data-open-couple-home="${esc(ownerUid)}"
          data-testid="pf-corner-cp-badge"
          title="Open My Home &amp; Ring Box with ${esc(data.partner.name || 'Partner')}"
          aria-label="Open Couple Home and Ring Box with ${esc(data.partner.name || 'Partner')}">
          <span class="pf-cp-av-wrap">
            ${av(data.partner, 22)}
            <span class="pf-cp-ring-crest" aria-hidden="true">${miniRingHtml}</span>
          </span>
          <span class="pf-cp-inline-txt">
            <span class="pf-cp-heart" aria-hidden="true">💞</span>
            <b>${esc(data.partner.name || 'Partner')}</b>
            <span class="pf-cp-dot" aria-hidden="true">·</span>
            <small class="tabular-nums">${data.daysTogether}d${data.ringsOwnedCount > 0 ? ` · 💍 ${data.ringsOwnedCount}` : ''}</small>
          </span>
          <span class="pf-cp-chev" aria-hidden="true">›</span>
        </button>
      `;
    }

    if (isSelf) {
      return `
        <button type="button"
          class="pf-corner-cp-badge pf-inline-cp-badge solo"
          data-open-couple-home="${esc(ownerUid)}"
          data-testid="pf-corner-cp-badge"
          title="Open My Home &amp; Ring Box"
          aria-label="Open My Home and Ring Box">
          <span class="pf-cp-solo-ring" aria-hidden="true">${renderRingGraphic(data.user.equippedRing || 'diamond', 17)}</span>
          <span class="pf-cp-inline-txt">
            <b>My Home</b>
            <span class="pf-cp-dot" aria-hidden="true">·</span>
            <small class="tabular-nums">Ring Box ${data.ringsOwnedCount > 0 ? `(${data.ringsOwnedCount})` : ''}</small>
          </span>
          <span class="pf-cp-chev" aria-hidden="true">›</span>
        </button>
      `;
    }

    return '';
  }

  /* ===== Clean Inline CP / Partner Pill (Placed Under Name & ID — Never Overlaps Avatar/Crown) ===== */
  function renderInlineCpPartnerPillHtml(targetUser, isSelf) {
    const data = getCoupleHomeData(targetUser);
    const ownerUid = String((data.user && data.user.uid) || uid);

    if (data.hasPartner && data.partner) {
      const equippedRingDef = (data.user.equippedRing && typeof RingRules !== 'undefined' && RingRules.getRingById(data.user.equippedRing))
        || data.ringItems[0]
        || null;
      const miniRingHtml = renderRingGraphic(equippedRingDef || 'diamond', 16);
      return `
        <div class="pf-cp-inline-row">
          <button type="button"
            class="pf-cp-inline-pill has-partner"
            data-open-couple-home="${esc(ownerUid)}"
            data-testid="pf-cp-partner-pill"
            title="Open Couple Home &amp; Ring Box with ${esc(data.partner.name || 'Partner')}"
            aria-label="Couple partner ${esc(data.partner.name || 'Partner')}, ${data.daysTogether} days together, open Couple Home">
            <span class="pf-cp-inline-av" aria-hidden="true">${av(data.partner, 20)}</span>
            <span class="pf-cp-inline-heart" aria-hidden="true">💞</span>
            <b class="pf-cp-inline-name">${esc(data.partner.name || 'Partner')}</b>
            <span class="pf-cp-inline-sep" aria-hidden="true">·</span>
            <span class="pf-cp-inline-days tabular-nums">${data.daysTogether}d</span>
            <span class="pf-cp-inline-sep" aria-hidden="true">·</span>
            <span class="pf-cp-inline-ring" aria-hidden="true">${miniRingHtml}</span>
            <span class="pf-cp-inline-cnt tabular-nums">${data.ringsOwnedCount}</span>
            <span class="pf-cp-inline-chev" aria-hidden="true">›</span>
          </button>
        </div>
      `;
    }

    if (isSelf) {
      return `
        <div class="pf-cp-inline-row">
          <button type="button"
            class="pf-cp-inline-pill solo"
            data-open-couple-home="${esc(ownerUid)}"
            data-testid="pf-cp-partner-pill"
            title="Open My Home &amp; Ring Box"
            aria-label="Open My Home and Ring Box">
            <span class="pf-cp-inline-ring" aria-hidden="true">${renderRingGraphic(data.user.equippedRing || 'diamond', 16)}</span>
            <b class="pf-cp-inline-name">My Home</b>
            <span class="pf-cp-inline-sep" aria-hidden="true">·</span>
            <span class="pf-cp-inline-days tabular-nums">Ring Box (${data.ringsOwnedCount})</span>
            <span class="pf-cp-inline-chev" aria-hidden="true">›</span>
          </button>
        </div>
      `;
    }

    return '';
  }

  /* ===== Buy / Send Unlimited CP Ring Directly to Active Partner ===== */
  function executeSendCoupleRingToPartner(ringId, partnerUser, onDone) {
    if (!ringId) return false;
    const gift = typeof GIFT_BY_ID !== 'undefined' ? GIFT_BY_ID[ringId] : null;
    const ringDef = typeof RingRules !== 'undefined' ? RingRules.getRingById(ringId) : null;
    if (!gift && !ringDef) {
      toast('Ring not found');
      return false;
    }

    const pUid = partnerUser && partnerUser.uid ? String(partnerUser.uid) : '';
    const pName = (partnerUser && partnerUser.name) || 'Partner';

    // If user has an active CP partner & sendLuxuryGift is available, use the full gift/ring pipeline (supports unlimited rings for same partner!)
    if (pUid && typeof sendLuxuryGift === 'function' && gift) {
      const ev = sendLuxuryGift(pUid, gift.id, 1, {
        targetName: pName,
        fromCoupleHome: true,
        onSent: () => {
          if (typeof buildProfile === 'function') buildProfile();
          if (typeof onDone === 'function') onDone();
        }
      });
      if (ev) {
        if (typeof buildProfile === 'function') buildProfile();
        if (typeof onDone === 'function') onDone();
        return true;
      }
      return false;
    }

    // Fallback direct ring purchase/collect into Ring Box when solo or gift object missing
    const price = Number((ringDef && ringDef.price) || (gift && gift.price) || 0);
    if (price > 0 && me.coins < price) {
      toast(`Need ${fmtNum(price)} coins (You have ${fmtNum(me.coins)})`);
      return false;
    }
    if (price > 0) me.coins = clampCoins(me.coins - price);
    me.ownedRings = [...new Set([...(Array.isArray(me.ownedRings) ? me.ownedRings : []), ringId])];
    me.equippedRing = ringId;
    if (typeof BffRules !== 'undefined' && typeof BffRules.addCoupleRingWithPartner === 'function') {
      const res = BffRules.addCoupleRingWithPartner(me.bffState, {
        ringId,
        partnerUid: pUid || 'solo',
        partnerName: pName,
        equip: true,
        now: Date.now()
      });
      if (res && res.ok) me.bffState = res.state;
    }
    saveMe();
    patchUser(uid, base());
    updateHud();
    if (online && db && F) dbOp(() => F.setDoc(userRef(uid), base(), { merge: true }));
    if (typeof buildProfile === 'function') buildProfile();
    toast(`💍 Added ${(ringDef && ringDef.name) || (gift && gift.name) || 'Ring'} to your Ring Box!`);
    if (typeof onDone === 'function') onDone();
    return true;
  }

  /* ===== Ring Detail Showcase Modal ("Ring of Dominion" Style) ===== */
  function openRingDetailModal(ringId, ctx) {
    const o = ctx || {};
    const catalog = getCatalogRings();
    const rawRing = (typeof RingRules !== 'undefined' && RingRules.getRingById(ringId))
      || catalog.find(r => r && r.id === ringId)
      || (typeof GIFT_BY_ID !== 'undefined' && GIFT_BY_ID[ringId])
      || null;
    if (!rawRing) return toast('Ring details unavailable');

    const rules = CHR();
    const detail = rules ? rules.getRingDetailStats(rawRing) : {
      id: rawRing.id,
      name: rawRing.name || 'Couple Ring',
      art: rawRing.art || 'diamond',
      rarity: rawRing.rarity || 'rare',
      tier: rawRing.tier || 4,
      price: Number(rawRing.price || 0),
      charm: Number(rawRing.charm || 100),
      protection: 120,
      loveBonus: 200,
      weddingDays: Number(rawRing.weddingDays || 7),
      sourceLabel: 'Wedding Boutique',
      lore: rawRing.note || 'A luminous ring kept in your Couple Ring Box.'
    };

    const targetUser = getLiveUserDoc(o.targetUser || me);
    const isSelf = targetUser.uid === uid;
    const summary = getCoupleHomeData(targetUser);
    const ownedEntry = summary.ringItems.find(it => it.id === detail.id) || null;
    const isOwned = Boolean(ownedEntry);
    const isEquipped = isSelf && me.equippedRing === detail.id;
    const activePartner = isSelf ? summary.partner : null;

    const rarityLabel = detail.rarity.toUpperCase();
    const rarityCls = `rd-rar-${detail.rarity}`;

    const m = modal(detail.name, `
      <div class="rd-shell" data-testid="ring-detail-modal" data-ring-id="${esc(detail.id)}">
        <div class="rd-stage ${rarityCls}">
          <span class="rd-rarity-tag ${rarityCls}">${esc(rarityLabel)}</span>
          ${ownedEntry ? `<span class="rd-owned-pill tabular-nums">Owned ×${ownedEntry.count}</span>` : `<span class="rd-owned-pill locked">${detail.price > 0 ? `${fmtNum(detail.price)} 🪙` : esc(detail.sourceLabel)}</span>`}
          <div class="rd-art-halo">
            <div class="rd-art-orb">${renderRingGraphic(detail.art, 98)}</div>
          </div>
          <h3 class="rd-name">${esc(detail.name)}</h3>
          <div class="rd-source-line">${esc(detail.sourceLabel)} · ${detail.weddingDays}d Oath Glow</div>
        </div>

        <div class="rd-stats-grid" data-testid="ring-detail-stats">
          <div class="rd-stat-box charm">
            <small>CHARM</small>
            <b class="tabular-nums">+${fmtNum(detail.charm)}</b>
          </div>
          <div class="rd-stat-box shield">
            <small>PROTECTION</small>
            <b class="tabular-nums">+${fmtNum(detail.protection)}</b>
          </div>
          <div class="rd-stat-box love">
            <small>LOVE POWER</small>
            <b class="tabular-nums">+${fmtNum(detail.loveBonus)}</b>
          </div>
        </div>

        <div class="rd-story-card">
          <small class="rd-story-lbl">RING LORE &amp; OATH</small>
          <p class="rd-story-txt">${esc(detail.lore)}</p>
        </div>

        <div class="rd-actions">
          ${isSelf && isOwned
            ? `<button type="button" class="btn ${isEquipped ? 'ghost' : 'gold'} full" id="rdEquipBtn" ${isEquipped ? 'disabled' : ''} data-testid="rd-equip-btn">${isEquipped ? '✓ Equipped on Profile' : '✨ Equip Ring'}</button>`
            : ''}
          ${isSelf && activePartner
            ? `<button type="button" class="btn ok full" id="rdGiftPartnerBtn" data-testid="rd-gift-partner-btn">💍 ${isOwned ? 'Buy Another' : 'Buy &amp; Gift'} to ${esc(activePartner.name)} ${detail.price > 0 ? `(${fmtNum(detail.price)} 🪙)` : ''}</button>`
            : (isSelf
              ? `<button type="button" class="btn ok full" id="rdProposeBtn" data-testid="rd-propose-btn">💍 Gift / Pair with Partner</button>`
              : '')}
        </div>
      </div>
    `, 'rd-detail-sheet');

    const eqBtn = $('#rdEquipBtn', m);
    if (eqBtn) {
      eqBtn.onclick = () => {
        me.equippedRing = detail.id;
        saveMe();
        patchUser(uid, base());
        if (online && db && F) dbOp(() => F.setDoc(userRef(uid), { equippedRing: me.equippedRing }, { merge: true }));
        if (typeof buildProfile === 'function') buildProfile();
        toast(`💍 Equipped ${detail.name}`);
        m.close();
        if (typeof o.onUpdated === 'function') o.onUpdated();
      };
    }

    const giftPartnerBtn = $('#rdGiftPartnerBtn', m);
    if (giftPartnerBtn && activePartner) {
      giftPartnerBtn.onclick = () => {
        const ok = executeSendCoupleRingToPartner(detail.id, activePartner, () => {
          if (typeof o.onUpdated === 'function') o.onUpdated();
        });
        if (ok) m.close();
      };
    }

    const propBtn = $('#rdProposeBtn', m);
    if (propBtn) {
      propBtn.onclick = () => {
        m.close();
        if (typeof openGiftSendModal === 'function') {
          openGiftSendModal('', {
            allowPickPlayer: true,
            preselectFilter: 'rings',
            preselectGiftId: detail.id,
            onSent: () => { if (typeof o.onUpdated === 'function') o.onUpdated(); }
          });
        }
      };
    }
  }

  /* ===== Buy / Send Additional CP Ring Picker (Unlimited Rings for Same Partner) ===== */
  function openBuyCoupleRingPicker(partnerUser, onBought) {
    const rings = getCatalogRings().filter(r => r && Number(r.price || 0) > 0);
    const myOwnedSet = new Set(typeof RingRules !== 'undefined' ? RingRules.getUserOwnedRingIds(me) : (me.ownedRings || []));
    const partnerLabel = partnerUser && partnerUser.name ? partnerUser.name : 'Your Partner';

    const m = modal(`💍 Add CP Ring for ${partnerLabel}`, `
      <div class="ch-picker-shell" data-testid="cp-ring-picker-modal">
        <div class="ch-picker-head">
          <small>Buy &amp; send unlimited CP rings to <b>${esc(partnerLabel)}</b>. Every ring is saved to your Ring Box &amp; boosts Love score.</small>
          <span class="ch-coin-pill tabular-nums">🪙 ${fmtNum(me.coins)}</span>
        </div>
        <div class="ch-picker-grid">
          ${rings.map(r => {
            const owned = myOwnedSet.has(r.id);
            return `
              <div class="ch-pick-card ${owned ? 'owned' : ''}" data-pick-ring="${esc(r.id)}" data-testid="cp-pick-ring-${esc(r.id)}">
                <button type="button" class="ch-pick-info-btn" data-inspect-ring="${esc(r.id)}" title="Ring Details">
                  <div class="ch-pick-art">${renderRingGraphic(r.art, 42)}</div>
                  <b class="ch-pick-name">${esc(r.name)}</b>
                  <small class="ch-pick-charm tabular-nums">+${fmtNum(r.charm)} Charm</small>
                </button>
                <button type="button" class="btn sm ${owned ? 'ghost' : 'gold'} full ch-pick-buy-btn" data-buy-cp-ring="${esc(r.id)}" data-testid="cp-buy-ring-${esc(r.id)}">
                  ${owned ? 'Add +1' : 'Gift'} · ${fmtNum(r.price)} 🪙
                </button>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `, 'ch-picker-sheet');

    m.onclick = (e) => {
      const inspectBtn = e.target.closest('[data-inspect-ring]');
      if (inspectBtn) {
        openRingDetailModal(inspectBtn.dataset.inspectRing, {
          targetUser: me,
          onUpdated: () => {
            if (typeof onBought === 'function') onBought();
          }
        });
        return;
      }
      const buyBtn = e.target.closest('[data-buy-cp-ring]');
      if (buyBtn) {
        const rId = buyBtn.dataset.buyCpRing;
        if (!partnerUser || !partnerUser.uid) {
          m.close();
          if (typeof openGiftSendModal === 'function') {
            openGiftSendModal('', { allowPickPlayer: true, preselectFilter: 'rings', preselectGiftId: rId, onSent: onBought });
          }
          return;
        }
        const ok = executeSendCoupleRingToPartner(rId, partnerUser, () => {
          if (typeof onBought === 'function') onBought();
        });
        if (ok) m.close();
      }
    };
  }

  /* ===== Main "My Home / Couple Ring Space" Modal ===== */
  function openCoupleHomeModal(targetUser, opts) {
    const o = opts || {};
    let activeTab = o.initialTab === 'gifts' ? 'gifts' : 'ringbox';
    const initialData = getCoupleHomeData(targetUser || me);
    const isSelf = initialData.user.uid === uid;

    const m = modal('My Home', `<div id="coupleHomeBody" class="ch-root" data-testid="couple-home-modal"></div>`, 'ch-home-sheet');

    const paint = () => {
      const body = $('#coupleHomeBody', m);
      if (!body) return;
      const data = getCoupleHomeData(targetUser || me);
      const u = data.user;
      const partner = data.partner;
      const posterUrl = String(u.posterUrl || '').trim();
      const bannerStyle = posterUrl
        ? `style="background-image:linear-gradient(180deg,rgba(10,16,38,.32) 0%,rgba(10,16,38,.86) 100%),url('${esc(posterUrl)}');background-size:cover;background-position:center"`
        : '';

      const todayKey = typeof today === 'function' ? today() : new Date().toISOString().slice(0, 10);
      const blessedKey = `ch_bless_${u.uid}_${todayKey}`;
      const alreadyBlessedToday = Boolean(me.done && me.done[blessedKey]);

      const heroHtml = `
        <div class="ch-hero bn-box ${posterUrl ? 'has-poster' : esc(u.banner || 'bn-royal')}" ${bannerStyle}>
          <div class="ch-hero-top">
            <span class="ch-space-badge">💍 COUPLE RING SPACE</span>
            ${data.hasPartner
              ? `<span class="ch-days-pill tabular-nums" data-testid="ch-days-pill">♥ ${data.daysTogether} ${data.daysTogether === 1 ? 'day' : 'days'}</span>`
              : `<span class="ch-days-pill" data-testid="ch-days-pill">Ring Vault</span>`}
          </div>

          <div class="ch-couple-row">
            <button type="button" class="ch-av-card" data-ch-prof="${esc(u.uid)}" title="View ${esc(u.name || 'Profile')}">
              ${av(u, 60)}
              <b>${esc(u.name || 'Player')}</b>
            </button>

            <div class="ch-crest-mid" aria-hidden="true">
              <div class="ch-crest-ring">${renderRingGraphic((u.equippedRing && typeof RingRules !== 'undefined' && RingRules.getRingById(u.equippedRing)) || data.ringItems[0] || 'diamond', 44)}</div>
              <span class="ch-love-lv-pill tabular-nums" data-testid="ch-love-level">Lv.${data.loveLevel}</span>
            </div>

            ${data.hasPartner && partner
              ? `<button type="button" class="ch-av-card" data-ch-prof="${esc(partner.uid)}" title="View ${esc(partner.name || 'Partner')}">
                  ${av(partner, 60)}
                  <b>${esc(partner.name || 'Partner')}</b>
                </button>`
              : `<button type="button" class="ch-av-card empty" id="chInvitePartnerBtn" title="Pair with a CP Partner">
                  <span class="ch-empty-av">+</span>
                  <b>Pair CP</b>
                </button>`}
          </div>

          <div class="ch-stats-bar" data-testid="ch-stats-bar">
            <div class="ch-stat-cell">
              <small>Love</small>
              <b class="tabular-nums" data-testid="ch-love-score">${fmtNum(data.loveScore)}</b>
            </div>
            <div class="ch-stat-cell">
              <small>Blessing</small>
              <b class="tabular-nums" data-testid="ch-blessing-count">${fmtNum(data.blessings)}</b>
            </div>
            <div class="ch-stat-cell">
              <small>Duration</small>
              <b class="tabular-nums" data-testid="ch-duration-days">${data.hasPartner ? `${data.daysTogether}d` : '—'}</b>
            </div>
            <div class="ch-stat-cell act">
              <button type="button" class="ch-bless-btn ${alreadyBlessedToday ? 'done' : ''}" id="chBlessBtn" data-testid="ch-bless-btn">
                ${alreadyBlessedToday ? '✨ Blessed' : '✨ Bless'}
              </button>
            </div>
          </div>
        </div>
      `;

      const tabsHtml = `
        <div class="ch-tabs" role="tablist" aria-label="My Home sections">
          <button type="button" role="tab" aria-selected="${activeTab === 'ringbox'}" class="ch-tab ${activeTab === 'ringbox' ? 'active' : ''}" data-ch-tab="ringbox" data-testid="ch-tab-ringbox">
            Ring Box <span class="ch-tab-cnt tabular-nums">${data.ringsOwnedCount}</span>
          </button>
          <button type="button" role="tab" aria-selected="${activeTab === 'gifts'}" class="ch-tab ${activeTab === 'gifts' ? 'active' : ''}" data-ch-tab="gifts" data-testid="ch-tab-gifts">
            Recent gifts <span class="ch-tab-cnt tabular-nums">${data.recentGifts.length}</span>
          </button>
        </div>
      `;

      let contentHtml = '';
      if (activeTab === 'ringbox') {
        contentHtml = `
          <div class="ch-panel" data-testid="ch-ringbox-panel">
            <div class="ch-panel-head">
              <div>
                <b class="tabular-nums" data-testid="ch-rings-owned-count">Rings Owned: ${data.ringsOwnedCount}${data.totalRingsCollected > data.ringsOwnedCount ? ` (${data.totalRingsCollected} total)` : ''}</b>
                <small>Tap any ring to inspect stats &amp; lore</small>
              </div>
              ${isSelf
                ? `<button type="button" class="btn sm gold" id="chBuyRingBtn" data-testid="ch-buy-ring-btn">+ Buy CP Ring</button>`
                : ''}
            </div>
            ${data.ringItems.length
              ? `<div class="ch-ring-grid" data-testid="ch-ring-grid">
                  ${data.ringItems.map(it => `
                    <button type="button" class="ch-ring-tile ${it.equipped ? 'equipped' : ''}" data-ch-ring="${esc(it.id)}" data-testid="ch-ring-tile-${esc(it.id)}">
                      ${it.equipped ? '<span class="ch-ring-eq">ON</span>' : ''}
                      ${it.count > 1 ? `<span class="ch-ring-qty tabular-nums">×${it.count}</span>` : ''}
                      <div class="ch-ring-svg">${renderRingGraphic(it.art, 52)}</div>
                      <b class="ch-ring-nm">${esc(it.name)}</b>
                      <small class="ch-ring-meta tabular-nums">✨ ${fmtNum(it.charm)}</small>
                    </button>
                  `).join('')}
                </div>`
              : `<div class="ch-empty">
                  <b>No rings in Ring Box yet</b>
                  <small>Send any Couple Ring to your partner to unlock your shared Ring Box.</small>
                  ${isSelf ? `<button type="button" class="btn gold sm" id="chEmptyBuyBtn" style="margin-top:10px">Browse CP Rings</button>` : ''}
                </div>`}
          </div>
        `;
      } else {
        contentHtml = `
          <div class="ch-panel" data-testid="ch-gifts-panel">
            <div class="ch-panel-head">
              <div>
                <b>Recent gifts</b>
                <small>${data.hasPartner ? `Exchanged with ${esc(partner.name)}` : 'Your recent received gifts &amp; rings'}</small>
              </div>
              ${isSelf && partner
                ? `<button type="button" class="btn sm ok" id="chSendGiftBtn" data-testid="ch-send-gift-btn">🎁 Send Gift</button>`
                : ''}
            </div>
            ${data.recentGifts.length
              ? `<div class="ch-gift-list" data-testid="ch-gift-list">
                  ${data.recentGifts.map(ev => {
                    const gDef = typeof GIFT_BY_ID !== 'undefined' ? GIFT_BY_ID[ev.giftId] : null;
                    const isRing = typeof RingRules !== 'undefined' && RingRules.isWeddingRing(ev.giftId);
                    const iconHtml = isRing
                      ? renderRingGraphic(ev.giftId, 34)
                      : (typeof renderGiftIconHtml === 'function' && gDef ? renderGiftIconHtml(gDef, 34) : '<span style="font-size:24px">🎁</span>');
                    const sentByMe = ev.fromUid === u.uid;
                    const dirLine = sentByMe
                      ? `${esc(u.name || 'You')} → ${esc(ev.toName || (partner && partner.name) || 'Partner')}`
                      : `${esc(ev.fromName || 'Friend')} → ${esc(u.name || 'You')}`;
                    return `
                      <div class="ch-gift-row" ${isRing ? `data-ch-ring="${esc(ev.giftId)}"` : ''}>
                        <div class="ch-gift-ico">${iconHtml}</div>
                        <div class="ch-gift-mid">
                          <b>${esc(ev.giftName || (gDef && gDef.name) || 'Gift')}${Number(ev.qty || 1) > 1 ? ` ×${Number(ev.qty)}` : ''}</b>
                          <small>${dirLine}</small>
                        </div>
                        <div class="ch-gift-right">
                          <b class="tabular-nums">+${fmtNum(ev.charm || 0)} ✨</b>
                          <small>${esc(fmtRelShort(ev.ts))}</small>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>`
              : `<div class="ch-empty">
                  <b>No recent gifts yet</b>
                  <small>Send a CP ring or luxury gift to record your couple milestones here.</small>
                </div>`}
          </div>
        `;
      }

      body.innerHTML = heroHtml + tabsHtml + contentHtml;
    };

    paint();

    m.onclick = (e) => {
      const tabBtn = e.target.closest('[data-ch-tab]');
      if (tabBtn) {
        activeTab = tabBtn.dataset.chTab;
        if (typeof playSfx === 'function') playSfx('tap');
        paint();
        return;
      }

      const ringTile = e.target.closest('[data-ch-ring]');
      if (ringTile && ringTile.dataset.chRing) {
        openRingDetailModal(ringTile.dataset.chRing, {
          targetUser: targetUser || me,
          onUpdated: () => paint()
        });
        return;
      }

      const profBtn = e.target.closest('[data-ch-prof]');
      if (profBtn && profBtn.dataset.chProf) {
        const tUid = profBtn.dataset.chProf;
        m.close();
        if (typeof openPublicProfile === 'function') openPublicProfile(tUid);
        return;
      }

      if (e.target.closest('#chBlessBtn')) {
        const data = getCoupleHomeData(targetUser || me);
        const u = data.user;
        const todayKey = typeof today === 'function' ? today() : new Date().toISOString().slice(0, 10);
        const blessedKey = `ch_bless_${u.uid}_${todayKey}`;
        me.done = me.done && typeof me.done === 'object' ? me.done : {};
        if (me.done[blessedKey]) {
          toast('✨ Already sent Blessing today!');
          return;
        }
        me.done[blessedKey] = 1;
        if (u.uid === uid) {
          me.coupleBlessings = Math.max(0, Number(me.coupleBlessings || 0)) + 1;
          saveMe();
          patchUser(uid, { coupleBlessings: me.coupleBlessings });
          if (online && db && F) dbOp(() => F.setDoc(userRef(uid), { coupleBlessings: me.coupleBlessings }, { merge: true }));
        } else {
          const nextCnt = Math.max(0, Number(u.coupleBlessings || 0)) + 1;
          patchUser(u.uid, { coupleBlessings: nextCnt });
          saveMe();
          if (online && db && F) dbOp(() => F.setDoc(userRef(u.uid), { coupleBlessings: nextCnt }, { merge: true }));
        }
        if (typeof playSfx === 'function') playSfx('coin');
        toast('✨ Blessing sent! Love score +25');
        paint();
        return;
      }

      if (e.target.closest('#chBuyRingBtn') || e.target.closest('#chEmptyBuyBtn')) {
        const data = getCoupleHomeData(targetUser || me);
        openBuyCoupleRingPicker(data.partner, () => paint());
        return;
      }

      if (e.target.closest('#chInvitePartnerBtn')) {
        if (!isSelf) return;
        if (typeof openGiftSendModal === 'function') {
          openGiftSendModal('', {
            allowPickPlayer: true,
            preselectFilter: 'rings',
            preselectGiftId: 'g_wring_diamond',
            onSent: () => paint()
          });
        }
        return;
      }

      if (e.target.closest('#chSendGiftBtn')) {
        const data = getCoupleHomeData(targetUser || me);
        if (data.partner && typeof openGiftSendModal === 'function') {
          openGiftSendModal(data.partner.uid, {
            targetName: data.partner.name,
            onSent: () => paint()
          });
        }
      }
    };
  }

  window.renderCornerCpPartnerBadgeHtml = renderCornerCpPartnerBadgeHtml;
  window.renderInlineCpPartnerPillHtml = renderInlineCpPartnerPillHtml;
  window.openCoupleHomeModal = openCoupleHomeModal;
  window.openRingDetailModal = openRingDetailModal;
  window.openBuyCoupleRingPicker = openBuyCoupleRingPicker;
})();
