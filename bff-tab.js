"use strict";
/* =====================================================================
   DEDICATED ZERO-LAG "MY BFF" & "INTIMATE SPACE" TAB VIEW (#v-bff)
   - Lazy sub-tab rendering (My BFF | Intimate Space)
   - HD Couple Banner + Days Together Milestones (7d / 30d / 100d)
   - Unlimited Extra Tag Slots (1,000 Coins Each)
   - Unlimited Multiple CP Rings with One Partner
   - HD Bond Cards (Boss & Henchman, Prince & Prince, Wealthy Man & Wife, Prince & Princess)
   - Intimate Space Room Tokens (Wooden House, Sakura Teahouse, Moonlit Villa, Crystal Castle)
   ===================================================================== */

let _bffViewTargetUid = '';
let _bffViewingSelf = true;
let _bffSubTab = 'mybff'; // 'mybff' | 'intimate'

function getBffArtSvg(kind, size = 120) {
  const uidSeq = (getBffArtSvg._seq = (getBffArtSvg._seq || 0) + 1);
  const s = Math.max(40, Number(size || 120));

  if (kind === 'boss_henchman') {
    return `<svg class="bff-hd-svg" width="${s}" height="${Math.round(s * 0.66)}" viewBox="0 0 180 120" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="bhBg_${uidSeq}" x1="0" y1="0" x2="180" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#2a1530"/><stop offset="55%" stop-color="#4c1d2e"/><stop offset="100%" stop-color="#191021"/>
        </linearGradient>
        <linearGradient id="bhGold_${uidSeq}" x1="50" y1="16" x2="130" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#fef08a"/><stop offset="52%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#b45309"/>
        </linearGradient>
      </defs>
      <rect width="180" height="120" rx="16" fill="url(#bhBg_${uidSeq})"/>
      <circle cx="90" cy="58" r="46" fill="#f59e0b" fill-opacity=".14"/>
      <path d="M50 74l-8-30 22 14 26-28 26 28 22-14-8 30H50z" fill="url(#bhGold_${uidSeq})" stroke="#fffbeb" stroke-width="2" stroke-linejoin="round"/>
      <path d="M90 54l26 11v18c0 14-10.5 23-26 28-15.5-5-26-14-26-28V65l26-11z" fill="#1e1b4b" fill-opacity=".86" stroke="#fde68a" stroke-width="2"/>
      <path d="M90 65l7 10-7 16-7-16 7-10z" fill="#fbbf24"/>
      <circle cx="42" cy="34" r="2.5" fill="#fef08a"/><circle cx="138" cy="34" r="2.5" fill="#fef08a"/>
      <circle cx="90" cy="22" r="3" fill="#fff"/>
    </svg>`;
  }

  if (kind === 'prince_prince') {
    return `<svg class="bff-hd-svg" width="${s}" height="${Math.round(s * 0.66)}" viewBox="0 0 180 120" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="ppBg_${uidSeq}" x1="0" y1="0" x2="180" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#0f234a"/><stop offset="55%" stop-color="#1d4ed8"/><stop offset="100%" stop-color="#0b1530"/>
        </linearGradient>
        <linearGradient id="ppCr_${uidSeq}" x1="36" y1="22" x2="144" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#e0f2fe"/><stop offset="48%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#818cf8"/>
        </linearGradient>
      </defs>
      <rect width="180" height="120" rx="16" fill="url(#ppBg_${uidSeq})"/>
      <circle cx="66" cy="60" r="34" fill="#38bdf8" fill-opacity=".18"/>
      <circle cx="114" cy="60" r="34" fill="#a78bfa" fill-opacity=".18"/>
      <path d="M36 74l-4-24 16 11 16-20 14 20 14-10-4 23H36z" fill="url(#ppCr_${uidSeq})" stroke="#e0f2fe" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M92 74l-4-23 14 10 14-20 16 20 16-11-4 24H92z" fill="#fef08a" fill-opacity=".92" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M62 88h56" stroke="#bae6fd" stroke-width="3" stroke-linecap="round"/>
      <polygon points="90,20 94,30 104,32 94,36 90,46 86,36 76,32 86,30" fill="#fff"/>
    </svg>`;
  }

  if (kind === 'wealthy_wife') {
    return `<svg class="bff-hd-svg" width="${s}" height="${Math.round(s * 0.66)}" viewBox="0 0 180 120" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="wwBg_${uidSeq}" x1="0" y1="0" x2="180" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#3d1228"/><stop offset="55%" stop-color="#7c2d12"/><stop offset="100%" stop-color="#220b18"/>
        </linearGradient>
        <linearGradient id="wwGem_${uidSeq}" x1="65" y1="22" x2="115" y2="94" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#fff"/><stop offset="35%" stop-color="#fde047"/><stop offset="72%" stop-color="#f472b6"/><stop offset="100%" stop-color="#be185d"/>
        </linearGradient>
      </defs>
      <rect width="180" height="120" rx="16" fill="url(#wwBg_${uidSeq})"/>
      <circle cx="90" cy="60" r="46" fill="#fbbf24" fill-opacity=".16"/>
      <circle cx="72" cy="66" r="22" stroke="#fde047" stroke-width="5.5"/>
      <circle cx="108" cy="66" r="22" stroke="#f9a8d4" stroke-width="5.5"/>
      <polygon points="90,18 110,40 90,64 70,40" fill="url(#wwGem_${uidSeq})" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M70 40h40M90 18l8 22-8 24-8-24 8-22z" stroke="#fff" stroke-opacity=".55" stroke-width="1.2"/>
      <circle cx="38" cy="30" r="2.4" fill="#fef08a"/><circle cx="144" cy="32" r="2.8" fill="#fbcfe8"/>
    </svg>`;
  }

  if (kind === 'prince_princess') {
    return `<svg class="bff-hd-svg" width="${s}" height="${Math.round(s * 0.66)}" viewBox="0 0 180 120" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="pprBg_${uidSeq}" x1="0" y1="0" x2="180" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#2e1065"/><stop offset="52%" stop-color="#831843"/><stop offset="100%" stop-color="#170b33"/>
        </linearGradient>
        <linearGradient id="pprHeart_${uidSeq}" x1="60" y1="24" x2="120" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#fbcfe8"/><stop offset="48%" stop-color="#f472b6"/><stop offset="100%" stop-color="#a855f7"/>
        </linearGradient>
      </defs>
      <rect width="180" height="120" rx="16" fill="url(#pprBg_${uidSeq})"/>
      <circle cx="90" cy="60" r="46" fill="#f472b6" fill-opacity=".18"/>
      <path d="M58 46l-5-16 14 9 11-14 12 14 12-14 11 14 14-9-5 16H58z" fill="#fef08a" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M90 100S54 78 54 57c0-10.5 8-18 18-18 6.8 0 12.2 3.6 18 10 5.8-6.4 11.2-10 18-10 10 0 18 7.5 18 18 0 21-36 43-36 43z" fill="url(#pprHeart_${uidSeq})" stroke="#fff" stroke-width="2"/>
      <path d="M90 54l9 13-9 14-9-14 9-13z" fill="#fff" fill-opacity=".75"/>
      <circle cx="34" cy="40" r="2.4" fill="#fef08a"/><circle cx="146" cy="36" r="2.6" fill="#fbcfe8"/>
    </svg>`;
  }

  if (kind === 'soulmate_wings' || kind === 'ride_or_die') {
    const isWings = kind === 'soulmate_wings';
    const c1 = isWings ? '#1e1b4b' : '#0b2545';
    const c2 = isWings ? '#6b21a8' : '#0e7490';
    const acc = isWings ? '#f0abfc' : '#67e8f9';
    return `<svg class="bff-hd-svg" width="${s}" height="${Math.round(s * 0.66)}" viewBox="0 0 180 120" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="swBg_${uidSeq}" x1="0" y1="0" x2="180" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="${c1}"/><stop offset="100%" stop-color="${c2}"/>
        </linearGradient>
      </defs>
      <rect width="180" height="120" rx="16" fill="url(#swBg_${uidSeq})"/>
      <path d="M90 66c-18-24-44-28-56-12 8 18 28 24 56 26 28-2 48-8 56-26-12-16-38-12-56 12z" fill="${acc}" fill-opacity=".35" stroke="#fff" stroke-width="1.8"/>
      <polygon points="90,26 102,52 130,56 108,74 114,102 90,88 66,102 72,74 50,56 78,52" fill="${acc}" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>
    </svg>`;
  }

  if (kind === 'wooden_house') {
    return `<svg class="bff-hd-svg" width="${s}" height="${Math.round(s * 0.66)}" viewBox="0 0 180 120" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="whSky_${uidSeq}" x1="0" y1="0" x2="0" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#1e1b4b"/><stop offset="55%" stop-color="#582f22"/><stop offset="100%" stop-color="#291710"/>
        </linearGradient>
        <linearGradient id="whRoof_${uidSeq}" x1="40" y1="24" x2="140" y2="66" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#fb923c"/><stop offset="100%" stop-color="#9a3412"/>
        </linearGradient>
      </defs>
      <rect width="180" height="120" rx="16" fill="url(#whSky_${uidSeq})"/>
      <circle cx="142" cy="28" r="14" fill="#fef08a" fill-opacity=".85"/>
      <ellipse cx="90" cy="108" rx="76" ry="18" fill="#14532d" fill-opacity=".65"/>
      <rect x="52" y="56" width="76" height="46" rx="5" fill="#7c2d12" stroke="#fdba74" stroke-width="2"/>
      <path d="M52 70h76M52 84h76" stroke="#431407" stroke-width="2"/>
      <polygon points="90,24 38,60 142,60" fill="url(#whRoof_${uidSeq})" stroke="#ffedd5" stroke-width="2" stroke-linejoin="round"/>
      <rect x="81" y="72" width="18" height="30" rx="4" fill="#431407" stroke="#fde68a" stroke-width="1.6"/>
      <rect x="60" y="68" width="14" height="14" rx="3" fill="#fef08a"/>
      <rect x="106" y="68" width="14" height="14" rx="3" fill="#fef08a"/>
      <path d="M90 38c3-3 7 0 0 6-7-6-3-9 0-6z" fill="#fecdd3"/>
    </svg>`;
  }

  /* Sakura Teahouse, Moonlit Villa, Crystal Sky Castle */
  const pal = kind === 'sakura_teahouse'
    ? ['#3b1332', '#9d174d', '#fbcfe8', '#fde047']
    : (kind === 'moonlit_villa'
      ? ['#0c1c3d', '#1d4ed8', '#93c5fd', '#fef08a']
      : ['#24104a', '#7c3aed', '#f0abfc', '#fde047']);
  return `<svg class="bff-hd-svg" width="${s}" height="${Math.round(s * 0.66)}" viewBox="0 0 180 120" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="rtBg_${uidSeq}" x1="0" y1="0" x2="180" y2="120" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${pal[0]}"/><stop offset="100%" stop-color="${pal[1]}"/>
      </linearGradient>
    </defs>
    <rect width="180" height="120" rx="16" fill="url(#rtBg_${uidSeq})"/>
    <circle cx="140" cy="28" r="14" fill="${pal[3]}" fill-opacity=".85"/>
    <path d="M44 98V56l20-16 26-18 26 18 20 16v42H44z" fill="#0f172a" fill-opacity=".55" stroke="${pal[2]}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M36 58l54-32 54 32" stroke="${pal[3]}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="80" y="70" width="20" height="28" rx="9" fill="${pal[3]}" fill-opacity=".88"/>
    <circle cx="62" cy="70" r="6" fill="${pal[2]}"/><circle cx="118" cy="70" r="6" fill="${pal[2]}"/>
    <circle cx="34" cy="30" r="2.2" fill="#fff"/><circle cx="100" cy="18" r="2.5" fill="${pal[3]}"/>
  </svg>`;
}

function persistBffStateChanges(msg) {
  if (typeof BffRules !== 'undefined') {
    me.bffState = BffRules.normalizeBffState(me.bffState, me.bonds);
  }
  if (typeof saveMe === 'function') saveMe();
  if (typeof patchUser === 'function') {
    patchUser(uid, {
      coins: me.coins,
      bffState: me.bffState,
      equippedRing: me.equippedRing || '',
      ownedRings: me.ownedRings || []
    });
  }
  if (typeof dbOp === 'function' && typeof F !== 'undefined' && typeof userRef === 'function') {
    dbOp(() => F.setDoc(userRef(uid), {
      coins: me.coins,
      bffState: me.bffState,
      equippedRing: me.equippedRing || '',
      ownedRings: me.ownedRings || []
    }, { merge: true }));
  }
  if (typeof updateHud === 'function') updateHud();
  if (typeof markTabsDirty === 'function') markTabsDirty(['profile', 'bff']);
  if (typeof activeAppTab !== 'undefined' && activeAppTab === 'bff') {
    renderBffTabView();
  }
  if (msg && typeof toast === 'function') toast(msg);
}

function openBffTab(targetUser, opts) {
  const o = opts || {};
  const isMeTarget = !targetUser || targetUser === me || !targetUser.uid || targetUser.uid === uid;
  _bffViewingSelf = isMeTarget;
  const u = isMeTarget ? me : targetUser;
  _bffViewTargetUid = u.uid || uid;
  if (o.subTab === 'mybff' || o.subTab === 'intimate') {
    _bffSubTab = o.subTab;
  }
  if (typeof markTabsDirty === 'function') markTabsDirty(['bff']);
  if (typeof showTab === 'function') {
    showTab('bff');
  } else {
    renderBffTabView();
  }
}
window.openBffTab = openBffTab;

function openAssignExtraSlotModal(slotObj) {
  const candidates = (typeof allUsers === 'function' ? allUsers() : []).filter(u => u && u.uid && u.uid !== uid);
  const themes = typeof BffRules !== 'undefined' ? BffRules.HD_BOND_CARDS : [];
  const m = modal(`Assign ${slotObj.label}`, `
    <div class="bff-assign-modal" data-testid="bff-assign-modal">
      <label for="bffSlotLabel">Custom Tag Name</label>
      <input id="bffSlotLabel" type="text" maxlength="28" value="${esc(slotObj.label || '')}" placeholder="e.g. Boss &amp; Henchman, Bestie #2">

      <label for="bffSlotTheme" style="margin-top:10px;display:block">HD Card Style</label>
      <select id="bffSlotTheme">
        ${themes.map(t => `<option value="${esc(t.id)}" ${t.id === slotObj.themeId ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}
      </select>

      <label for="bffSlotFriend" style="margin-top:10px;display:block">Select Friend / Partner</label>
      <select id="bffSlotFriend">
        ${candidates.length
          ? candidates.slice(0, 40).map(u => `<option value="${esc(u.uid)}" ${u.uid === slotObj.partnerUid ? 'selected' : ''}>${esc(u.name || u.uid)} (Lv.${calcLevel(u.exp)})</option>`).join('')
          : '<option value="">No players found</option>'}
      </select>

      <label for="bffSlotNote" style="margin-top:10px;display:block">Shared Vibe Note (optional)</label>
      <input id="bffSlotNote" type="text" maxlength="120" value="${esc(slotObj.vibeNote || '')}" placeholder="e.g. Unstoppable squad duo ✨">

      <div class="row" style="gap:8px;margin-top:14px">
        ${slotObj.partnerUid ? `<button type="button" class="btn red sm" id="bffSlotClearBtn">Unbind</button>` : ''}
        <button type="button" class="btn gold" id="bffSlotSaveBtn" style="flex:1" data-testid="bff-slot-save-btn">Save Tag Bond</button>
      </div>
    </div>
  `);

  if ($('#bffSlotClearBtn', m)) {
    $('#bffSlotClearBtn', m).onclick = () => {
      const res = BffRules.unbindExtraSlot(me.bffState, slotObj.id);
      if (res.ok) {
        me.bffState = res.state;
        m.close();
        persistBffStateChanges('Tag slot cleared!');
      }
    };
  }

  $('#bffSlotSaveBtn', m).onclick = () => {
    const fUid = $('#bffSlotFriend', m)?.value || '';
    if (!fUid) return toast('Pick a friend first');
    const friend = candidates.find(u => u.uid === fUid) || { uid: fUid, name: 'Friend', avatar: 'av_g1', frame: 'none' };
    const res = BffRules.assignFriendToExtraSlot(me.bffState, slotObj.id, {
      partnerUid: friend.uid,
      partnerName: friend.name || 'Friend',
      partnerAvatar: friend.avatar || 'av_g1',
      partnerFrame: friend.frame || 'none',
      label: $('#bffSlotLabel', m)?.value || slotObj.label,
      themeId: $('#bffSlotTheme', m)?.value || slotObj.themeId,
      vibeNote: $('#bffSlotNote', m)?.value || ''
    });
    if (!res.ok) return toast(res.error || 'Could not save tag');
    me.bffState = res.state;
    m.close();
    if (typeof playSfx === 'function') playSfx('win');
    persistBffStateChanges(`Assigned ${friend.name} to ${res.slot.label}!`);
  };
}

function openEditVibeNoteModal(curNote) {
  const m = modal('Love & Bond Vibe Note', `
    <div class="bff-note-modal" data-testid="bff-note-modal">
      <label for="bffVibeInput" style="display:block;margin-bottom:6px;font-size:12px;color:var(--mu)">Write a sweet note for your Couple / BFF banner (max 120 chars)</label>
      <textarea id="bffVibeInput" data-testid="bff-vibe-input" maxlength="120" rows="3" placeholder="Together through every match &amp; late-night voice room ✨">${esc(curNote || '')}</textarea>
      <div class="row" style="justify-content:flex-end;gap:8px;margin-top:12px">
        <button type="button" class="btn ghost sm" id="bffVibeCancel">Cancel</button>
        <button type="button" class="btn gold sm" id="bffVibeSave" data-testid="bff-vibe-save">Save Note</button>
      </div>
    </div>
  `);
  $('#bffVibeCancel', m).onclick = () => m.close();
  $('#bffVibeSave', m).onclick = () => {
    const val = $('#bffVibeInput', m)?.value || '';
    const res = BffRules.updateBondVibeNote(me.bffState, val);
    me.bffState = res.state;
    m.close();
    persistBffStateChanges('Bond vibe note saved!');
  };
}

function renderBffTabView() {
  const root = $('#v-bff');
  if (!root) return;

  const isSelf = _bffViewingSelf || !_bffViewTargetUid || _bffViewTargetUid === uid;
  const targetUid = isSelf ? uid : _bffViewTargetUid;
  if (isSelf) _bffViewTargetUid = uid;
  const userObj = isSelf ? me : ((typeof allUsers === 'function' ? allUsers().find(u => u.uid === targetUid) : null) || me);
  const normBonds = typeof normalizeExclusiveUserBonds === 'function'
    ? normalizeExclusiveUserBonds(userObj.bonds)
    : (Array.isArray(userObj.bonds) ? userObj.bonds : []);
  const bffState = typeof BffRules !== 'undefined'
    ? BffRules.normalizeBffState(userObj.bffState, normBonds)
    : { extraSlots: [], coupleRings: [], equippedBondCardId: 'prince_princess', unlockedBondCards: ['boss_henchman', 'prince_princess'], equippedRoomTokenId: 'wooden_house', unlockedRoomTokens: ['wooden_house'], vibeNote: '' };

  if (isSelf) me.bffState = bffState;

  const cpBond = normBonds.find(b => b.type === 'couple') || null;
  const broBond = normBonds.find(b => b.type === 'bro') || null;
  const bestieBond = normBonds.find(b => b.type === 'bestie') || null;
  const primaryBond = cpBond || broBond || bestieBond || bffState.extraSlots.find(s => s.partnerUid) || null;
  const milestoneInfo = typeof BffRules !== 'undefined'
    ? BffRules.computeBondDaysAndMilestones(primaryBond ? primaryBond.since : 0)
    : { active: false, days: 0, milestones: [], unlockedCount: 0, nextMilestone: null };

  const activeCard = typeof BffRules !== 'undefined' ? BffRules.getBondCardById(bffState.equippedBondCardId) : { name: 'Prince and Princess', bgA: '#2e1065', bgB: '#831843', accent: '#f472b6', art: 'prince_princess' };
  const activeToken = typeof BffRules !== 'undefined' ? BffRules.getRoomTokenById(bffState.equippedRoomTokenId) : { name: 'Wooden House', art: 'wooden_house', accent: '#fb923c' };

  const partnerUser = cpBond
    ? ((typeof allUsers === 'function' ? allUsers().find(u => u.uid === cpBond.partnerUid) : null) || { uid: cpBond.partnerUid, name: cpBond.partnerName, avatar: cpBond.partnerAvatar || 'av_g1', frame: 'fx_gold' })
    : (primaryBond && primaryBond.partnerUid
      ? ((typeof allUsers === 'function' ? allUsers().find(u => u.uid === primaryBond.partnerUid) : null) || { uid: primaryBond.partnerUid, name: primaryBond.partnerName, avatar: primaryBond.partnerAvatar || 'av_g1', frame: 'none' })
      : null);

  const partnerCpRings = cpBond
    ? bffState.coupleRings.filter(r => r.partnerUid === cpBond.partnerUid)
    : bffState.coupleRings;
  const activeRingEntry = partnerCpRings.find(r => r.equipped) || partnerCpRings[0] || null;
  const bannerRingId = (activeRingEntry && activeRingEntry.ringId) || (cpBond && cpBond.giftId) || userObj.equippedRing || 'g_wring_diamond';
  const bannerRingArt = typeof RingArt !== 'undefined'
    ? RingArt.renderRingSvg(bannerRingId, 52, { plate: true })
    : (typeof GLOSSY_SVG !== 'undefined' ? GLOSSY_SVG.coupleRings : '💍');

  const totalSlots = (typeof BffRules !== 'undefined' ? BffRules.BASE_TAG_SLOTS : 3) + bffState.extraSlots.length;
  const totalActiveBonds = normBonds.length + bffState.extraSlots.filter(s => s.partnerUid).length;

  let panelHtml = '';
  if (_bffSubTab === 'mybff') {
    const baseSlotCfgs = [
      { slot: 'couple', label: 'Couple Ring', bond: cpBond, giftId: 'g_ring_royal', cls: 'lv3' },
      { slot: 'bro', label: 'Bro Tag', bond: broBond, giftId: 'g_bond_bro', cls: 'lv2' },
      { slot: 'bestie', label: 'Bestie Tag', bond: bestieBond, giftId: 'g_bond_bestie', cls: 'lv1' }
    ];

    const baseCardsHtml = baseSlotCfgs.map(cfg => {
      if (cfg.bond) {
        const d = Math.max(1, Math.floor((Date.now() - Number(cfg.bond.since || Date.now())) / 86400000) + 1);
        const pLive = (typeof allUsers === 'function' ? allUsers().find(u => u.uid === cfg.bond.partnerUid) : null) || { avatar: cfg.bond.partnerAvatar || 'av_g1', frame: 'none' };
        return `<div class="bff-slot-card active ${cfg.cls}" data-testid="bff-base-slot-${cfg.slot}">
          <div class="bff-slot-top">
            <span class="bff-slot-badge">${esc(cfg.label)}</span>
            <span class="bff-slot-days">${d}d</span>
          </div>
          <button type="button" class="bff-slot-center" data-bff-prof="${esc(cfg.bond.partnerUid)}">
            <div class="bff-slot-av">${av({ avatar: pLive.avatar || cfg.bond.partnerAvatar, frame: pLive.frame || 'none' }, 44)}</div>
            <b>${esc(cfg.bond.partnerName)}</b>
            <small>${cfg.slot === 'couple' ? `${Math.max(1, partnerCpRings.length)} CP Ring${partnerCpRings.length === 1 ? '' : 's'}` : 'Active Bond'}</small>
          </button>
          <div class="bff-slot-acts">
            <button type="button" class="btn gold sm" data-bff-quick-gift="${esc(cfg.bond.partnerUid)}" data-bff-quick-filter="${cfg.slot === 'couple' ? 'rings' : 'all'}">${cfg.slot === 'couple' ? '💍 Ring' : '🎁 Gift'}</button>
            ${isSelf ? `<button type="button" class="btn ghost sm" data-bff-unbind-base="${cfg.slot}">Unbind</button>` : ''}
          </div>
        </div>`;
      }
      return `<button type="button" class="bff-slot-card open" data-bff-send-base="${esc(cfg.giftId)}" data-testid="bff-base-slot-${cfg.slot}">
        <span class="bff-slot-badge muted">${esc(cfg.label)}</span>
        <div class="bff-slot-emblem">${typeof GLOSSY_SVG !== 'undefined' ? GLOSSY_SVG.bondEmblem(cfg.slot, cfg.giftId) : '💎'}</div>
        <span class="bff-slot-plus">+</span>
        <small>${isSelf ? 'Send Request' : 'Open Slot'}</small>
      </button>`;
    }).join('');

    const extraCardsHtml = bffState.extraSlots.map(slot => {
      const theme = typeof BffRules !== 'undefined' ? BffRules.getBondCardById(slot.themeId) : activeCard;
      if (slot.partnerUid) {
        const d = Math.max(1, Math.floor((Date.now() - Number(slot.since || Date.now())) / 86400000) + 1);
        return `<div class="bff-slot-card active is-extra" data-testid="bff-extra-slot" data-extra-slot-id="${esc(slot.id)}" style="--slot-acc:${theme.accent}">
          <div class="bff-slot-top">
            <span class="bff-slot-badge extra">${esc(slot.label)}</span>
            <span class="bff-slot-days">${d}d</span>
          </div>
          <button type="button" class="bff-slot-center" data-bff-prof="${esc(slot.partnerUid)}">
            <div class="bff-slot-av">${av({ avatar: slot.partnerAvatar || 'av_g1', frame: slot.partnerFrame || 'none' }, 44)}</div>
            <b>${esc(slot.partnerName)}</b>
            <small>${esc(slot.vibeNote || theme.shortTag)}</small>
          </button>
          <div class="bff-slot-acts">
            <button type="button" class="btn gold sm" data-bff-quick-gift="${esc(slot.partnerUid)}" data-bff-quick-filter="all">🎁 Gift</button>
            ${isSelf ? `<button type="button" class="btn ghost sm" data-bff-edit-extra="${esc(slot.id)}">Edit</button>` : ''}
          </div>
        </div>`;
      }
      return `<button type="button" class="bff-slot-card open is-extra" data-bff-edit-extra="${esc(slot.id)}" data-testid="bff-extra-slot" data-extra-slot-id="${esc(slot.id)}" style="--slot-acc:${theme.accent}">
        <span class="bff-slot-badge extra">${esc(slot.label)}</span>
        <span class="bff-slot-plus">+</span>
        <b>Assign Friend</b>
        <small>Extra Tag Slot #${slot.slotNumber}</small>
      </button>`;
    }).join('');

    const multiRingsHtml = `
      <section class="pf-card-v2 bff-rings-vault" data-testid="bff-cp-rings-vault">
        <div class="pf-sec-head">
          <div class="pf-sec-title">
            <b>Couple Rings Collection</b>
            <span class="pf-sec-meta">${partnerCpRings.length} Ring${partnerCpRings.length === 1 ? '' : 's'} · Unlimited</span>
          </div>
          ${isSelf ? `<button type="button" class="btn gold sm" id="bffAddCpRingBtn" data-testid="bff-add-cp-ring-btn">+ Send CP Ring</button>` : ''}
        </div>
        ${partnerCpRings.length ? `
          <div class="bff-rings-strip">
            ${partnerCpRings.map(r => {
              const meta = typeof RingRules !== 'undefined' ? RingRules.getRingById(r.ringId) : null;
              const rName = (meta && meta.name) || (typeof GIFT_BY_ID !== 'undefined' && GIFT_BY_ID[r.ringId]?.name) || 'Couple Ring';
              return `<button type="button" class="bff-ring-chip ${r.equipped ? 'on' : ''}" data-bff-equip-ring="${esc(r.ringId)}" data-bff-ring-partner="${esc(r.partnerUid)}" data-testid="bff-cp-ring-item">
                <span class="bff-ring-art">${typeof RingArt !== 'undefined' ? RingArt.renderRingSvg(r.ringId, 42, { plate: true }) : '💍'}</span>
                <b class="bff-ring-name">${esc(rName)}</b>
                <small>${r.equipped ? '✓ Equipped' : (r.qty > 1 ? `×${r.qty} · Tap to Equip` : 'Tap to Equip')}</small>
              </button>`;
            }).join('')}
          </div>
        ` : `
          <div class="pf-empty-row compact">
            <div class="pf-empty-copy">
              <b>Collect unlimited CP rings with one partner</b>
              <small>Give or keep multiple wedding &amp; couple rings with your partner—no 1-ring cap.</small>
            </div>
            ${isSelf ? `<button type="button" class="btn ghost sm" data-bff-open-rings-store>Browse 32 Rings</button>` : ''}
          </div>
        `}
      </section>
    `;

    panelHtml = `
      <section class="bff-hd-banner" data-testid="bff-hd-banner" style="--bn-a:${activeCard.bgA};--bn-b:${activeCard.bgB};--bn-acc:${activeCard.accent}">
        <div class="bff-bn-top">
          <span class="bff-bn-pill">✦ ${esc(activeCard.name)}</span>
          <span class="bff-bn-token" data-bff-goto-intimate>🏡 ${esc(activeToken.name)} ›</span>
        </div>

        <div class="bff-bn-duo">
          <div class="bff-bn-person">
            ${av(userObj, 68)}
            <b>${esc(userObj.name || 'Player')}</b>
            <small>Lv.${calcLevel(userObj.exp)}</small>
          </div>

          <div class="bff-bn-center">
            <div class="bff-bn-ring-wrap">${bannerRingArt}</div>
            <div class="bff-bn-days" data-testid="bff-days-counter">
              ${milestoneInfo.active ? `Be together <b>${milestoneInfo.days}</b> day${milestoneInfo.days === 1 ? '' : 's'}` : 'Ready for your Duo'}
            </div>
            <span class="bff-bn-lv">Bond Lv.${cpBond ? cpBond.level : (primaryBond ? (primaryBond.level || 1) : 1)} · ${totalActiveBonds}/${totalSlots} Tags</span>
          </div>

          <div class="bff-bn-person">
            ${partnerUser
              ? `${av(partnerUser, 68)}<b>${esc(partnerUser.name)}</b><small>${cpBond ? 'CP Partner' : 'BFF Bond'}</small>`
              : `<button type="button" class="bff-bn-empty-av" id="bffInvitePartnerBtn" aria-label="Invite Partner">+</button><b>Open Slot</b><small>Invite Partner</small>`}
          </div>
        </div>

        <div class="bff-milestones-bar" data-testid="bff-milestones-bar">
          ${milestoneInfo.milestones.map(ms => `
            <div class="bff-ms-item ${ms.unlocked ? 'unlocked' : ''}">
              <div class="bff-ms-head">
                <span>${ms.badge} ${ms.days}d</span>
                <small>${ms.unlocked ? 'Unlocked' : `${ms.remainingDays}d left`}</small>
              </div>
              <div class="bff-ms-track"><i style="width:${ms.pct}%"></i></div>
            </div>
          `).join('')}
        </div>
      </section>

      <section class="pf-card-v2 bff-vibe-card" data-testid="bff-vibe-card">
        <div class="pf-sec-head">
          <div class="pf-sec-title"><b>Bond Vibe Note</b></div>
          <div class="bff-vibe-acts">
            ${isSelf ? `<button type="button" class="pf-sec-action" id="bffEditNoteBtn" data-testid="bff-edit-note-btn">Edit Note</button>` : ''}
            <button type="button" class="btn gold sm" id="bffQuickGiftBtn" data-testid="bff-quick-gift-btn">🎁 Quick Gift</button>
          </div>
        </div>
        <p class="bff-vibe-text ${bffState.vibeNote ? '' : 'is-empty'}">
          ${bffState.vibeNote ? esc(bffState.vibeNote) : 'Add a sweet shared vibe note for your partner or squad BFFs ✨'}
        </p>
      </section>

      ${multiRingsHtml}

      <section class="pf-card-v2 bff-slots-section" data-testid="bff-slots-section">
        <div class="pf-sec-head">
          <div class="pf-sec-title">
            <b>Tag &amp; BFF Slots</b>
            <span class="pf-sec-meta" data-testid="bff-slot-count">${totalActiveBonds}/${totalSlots} Active</span>
          </div>
          ${isSelf ? `<button type="button" class="btn gold sm" id="bffBuySlotBtn" data-testid="bff-buy-slot-btn">+ Unlock Slot (1,000 🪙)</button>` : ''}
        </div>
        <div class="bff-slots-grid">
          ${baseCardsHtml}
          ${extraCardsHtml}
          ${isSelf ? `
            <button type="button" class="bff-slot-card unlock-tile" id="bffBuySlotTile" data-testid="bff-buy-slot-tile">
              <span class="bff-unlock-plus">+</span>
              <b>Extra Tag Slot</b>
              <span class="bff-unlock-price">1,000 🪙</span>
              <small>Unlimited Slots</small>
            </button>
          ` : ''}
        </div>
      </section>

      ${isSelf && typeof renderPendingBondRequestsBannerHtml === 'function' ? renderPendingBondRequestsBannerHtml(false) : ''}
    `;
  } else {
    /* Lazy-rendered Intimate Space Sub-Tab: HD Bond Cards + Room Tokens (Wooden House, etc.) */
    const cards = typeof BffRules !== 'undefined' ? BffRules.HD_BOND_CARDS : [];
    const tokens = typeof BffRules !== 'undefined' ? BffRules.INTIMATE_ROOM_TOKENS : [];

    panelHtml = `
      <section class="pf-card-v2 bff-space-section" data-testid="bff-hd-cards-section">
        <div class="pf-sec-head">
          <div class="pf-sec-title">
            <b>HD Bond Theme Cards</b>
            <span class="pf-sec-meta">${bffState.unlockedBondCards.length}/${cards.length} Collected</span>
          </div>
        </div>
        <div class="bff-hd-grid">
          ${cards.map(card => {
            const unlocked = bffState.unlockedBondCards.includes(card.id) || card.cost <= 0;
            const equipped = bffState.equippedBondCardId === card.id;
            return `<article class="bff-hd-card ${equipped ? 'equipped' : ''} ${unlocked ? 'unlocked' : 'locked'}" data-testid="bff-card-${esc(card.id)}" style="--card-acc:${card.accent}">
              <div class="bff-hd-art-wrap">
                ${getBffArtSvg(card.art, 180)}
                <span class="bff-hd-rarity">${esc(card.rarity.toUpperCase())}</span>
                ${equipped ? `<span class="bff-hd-eq-badge">✓ Active</span>` : ''}
              </div>
              <div class="bff-hd-info">
                <b>${esc(card.name)}</b>
                <small>${esc(card.subtitle)}</small>
                ${isSelf ? `<button type="button" class="btn ${equipped ? 'ghost' : 'gold'} sm full" data-bff-card-action="${esc(card.id)}" ${equipped ? 'disabled' : ''}>
                  ${equipped ? 'Equipped on Banner' : (unlocked ? 'Equip Card' : `Unlock · ${fmtNum(card.cost)} 🪙`)}
                </button>` : ''}
              </div>
            </article>`;
          }).join('')}
        </div>
      </section>

      <section class="pf-card-v2 bff-space-section" data-testid="bff-room-tokens-section">
        <div class="pf-sec-head">
          <div class="pf-sec-title">
            <b>Intimate Space · Room Tokens</b>
            <span class="pf-sec-meta">${bffState.unlockedRoomTokens.length}/${tokens.length} Collected</span>
          </div>
        </div>
        <div class="bff-hd-grid">
          ${tokens.map(tok => {
            const unlocked = bffState.unlockedRoomTokens.includes(tok.id) || tok.cost <= 0;
            const equipped = bffState.equippedRoomTokenId === tok.id;
            return `<article class="bff-hd-card ${equipped ? 'equipped' : ''} ${unlocked ? 'unlocked' : 'locked'}" data-testid="bff-token-${esc(tok.id)}" style="--card-acc:${tok.accent}">
              <div class="bff-hd-art-wrap">
                ${getBffArtSvg(tok.art, 180)}
                <span class="bff-hd-rarity">${esc(tok.rarity.toUpperCase())}</span>
                ${equipped ? `<span class="bff-hd-eq-badge">✓ Active</span>` : ''}
              </div>
              <div class="bff-hd-info">
                <b>${esc(tok.name)}</b>
                <small>${esc(tok.subtitle)}</small>
                ${isSelf ? `<button type="button" class="btn ${equipped ? 'ghost' : 'gold'} sm full" data-bff-token-action="${esc(tok.id)}" ${equipped ? 'disabled' : ''}>
                  ${equipped ? 'Active Sanctuary' : (unlocked ? 'Equip Token' : `Unlock · ${fmtNum(tok.cost)} 🪙`)}
                </button>` : ''}
              </div>
            </article>`;
          }).join('')}
        </div>
      </section>
    `;
  }

  root.innerHTML = `
    <div class="bff-page-shell" data-testid="bff-tab-view">
      <div class="bff-topbar">
        <button type="button" class="bff-back-btn" id="bffBackToProfileBtn" data-testid="bff-back-btn">‹ Profile</button>
        <div class="bff-topbar-title">
          <b>${isSelf ? 'My BFF & Bonds' : `${esc(userObj.name)}’s BFF`}</b>
          <small>${totalActiveBonds} Active · ${partnerCpRings.length} CP Rings</small>
        </div>
        <div class="bff-coin-pill">🪙 <b class="coinval">${fmtNum(me.coins)}</b></div>
      </div>

      <div class="bff-subtabs" role="tablist" aria-label="BFF Views">
        <button type="button" class="bff-subtab ${_bffSubTab === 'mybff' ? 'on' : ''}" data-bff-subtab="mybff" data-testid="bff-subtab-mybff" role="tab" aria-selected="${_bffSubTab === 'mybff' ? 'true' : 'false'}">💖 My BFF</button>
        <button type="button" class="bff-subtab ${_bffSubTab === 'intimate' ? 'on' : ''}" data-bff-subtab="intimate" data-testid="bff-subtab-intimate" role="tab" aria-selected="${_bffSubTab === 'intimate' ? 'true' : 'false'}">🏡 Intimate Space</button>
      </div>

      <div class="bff-panel-wrap">
        ${panelHtml}
      </div>
    </div>
  `;

  /* Bind lightweight delegated events */
  if ($('#bffBackToProfileBtn', root)) {
    $('#bffBackToProfileBtn', root).onclick = () => {
      if (typeof showTab === 'function') showTab('profile');
    };
  }

  $$('[data-bff-subtab]', root).forEach(btn => {
    btn.onclick = () => {
      const next = btn.dataset.bffSubtab;
      if (next === _bffSubTab) return;
      _bffSubTab = next;
      if (typeof playSfx === 'function') playSfx('tap');
      renderBffTabView();
    };
  });

  $$('[data-bff-goto-intimate]', root).forEach(el => {
    el.onclick = () => {
      _bffSubTab = 'intimate';
      renderBffTabView();
    };
  });

  $$('[data-bff-prof]', root).forEach(btn => {
    btn.onclick = () => {
      if (btn.dataset.bffProf && typeof openPublicProfile === 'function') {
        openPublicProfile(btn.dataset.bffProf);
      }
    };
  });

  const handleBuySlot = () => {
    if (typeof BffRules === 'undefined') return;
    const res = BffRules.purchaseExtraTagSlot(me.bffState, me.coins, { now: Date.now() });
    if (!res.ok) return toast(res.error || 'Need 1,000 coins to unlock an extra tag slot');
    me.coins = clampCoins(res.remainingCoins);
    me.bffState = res.state;
    if (typeof playSfx === 'function') playSfx('win');
    persistBffStateChanges(`Unlocked Extra Tag Slot #${res.slot.slotNumber} (-1,000 🪙)!`);
  };
  if ($('#bffBuySlotBtn', root)) $('#bffBuySlotBtn', root).onclick = handleBuySlot;
  if ($('#bffBuySlotTile', root)) $('#bffBuySlotTile', root).onclick = handleBuySlot;

  $$('[data-bff-edit-extra]', root).forEach(btn => {
    btn.onclick = () => {
      const slot = bffState.extraSlots.find(s => s.id === btn.dataset.bffEditExtra);
      if (slot) openAssignExtraSlotModal(slot);
    };
  });

  if ($('#bffEditNoteBtn', root)) {
    $('#bffEditNoteBtn', root).onclick = () => openEditVibeNoteModal(bffState.vibeNote);
  }

  const openGiftForPrimary = (filterKey) => {
    const defaultPartnerUid = (cpBond && cpBond.partnerUid) || (partnerUser && partnerUser.uid) || '';
    if (typeof openGiftSendModal === 'function') {
      openGiftSendModal(defaultPartnerUid, {
        allowPickPlayer: !defaultPartnerUid,
        preselectFilter: filterKey || 'all',
        preselectGiftId: filterKey === 'rings' ? 'g_wring_diamond' : undefined,
        onSent: () => renderBffTabView()
      });
    }
  };

  if ($('#bffQuickGiftBtn', root)) $('#bffQuickGiftBtn', root).onclick = () => openGiftForPrimary('all');
  if ($('#bffAddCpRingBtn', root)) $('#bffAddCpRingBtn', root).onclick = () => openGiftForPrimary('rings');
  if ($('#bffInvitePartnerBtn', root)) $('#bffInvitePartnerBtn', root).onclick = () => openGiftForPrimary('rings');

  $$('[data-bff-open-rings-store]', root).forEach(btn => {
    btn.onclick = () => {
      if (typeof openWeddingRingsStore === 'function') openWeddingRingsStore();
      else openGiftForPrimary('rings');
    };
  });

  $$('[data-bff-quick-gift]', root).forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation();
      const toUid = btn.dataset.bffQuickGift || '';
      const f = btn.dataset.bffQuickFilter || 'all';
      if (typeof openGiftSendModal === 'function') {
        openGiftSendModal(toUid, {
          allowPickPlayer: !toUid,
          preselectFilter: f,
          onSent: () => renderBffTabView()
        });
      }
    };
  });

  $$('[data-bff-send-base]', root).forEach(btn => {
    btn.onclick = () => {
      if (typeof openGiftSendModal === 'function') {
        openGiftSendModal('', {
          allowPickPlayer: true,
          preselectFilter: 'rings',
          preselectGiftId: btn.dataset.bffSendBase || 'g_ring_royal',
          onSent: () => renderBffTabView()
        });
      }
    };
  });

  $$('[data-bff-unbind-base]', root).forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation();
      if (typeof unbindMyBondSlot === 'function') {
        unbindMyBondSlot(btn.dataset.bffUnbindBase);
        renderBffTabView();
      }
    };
  });

  $$('[data-bff-equip-ring]', root).forEach(btn => {
    btn.onclick = () => {
      if (!isSelf || typeof BffRules === 'undefined') return;
      const rid = btn.dataset.bffEquipRing;
      const pUid = btn.dataset.bffRingPartner || '';
      const res = BffRules.equipCoupleRing(me.bffState, rid, pUid);
      if (res.ok) {
        me.bffState = res.state;
        me.equippedRing = rid;
        if (typeof playSfx === 'function') playSfx('tap');
        persistBffStateChanges('Couple Ring equipped on your Banner & Profile!');
      }
    };
  });

  $$('[data-bff-card-action]', root).forEach(btn => {
    btn.onclick = () => {
      if (!isSelf || typeof BffRules === 'undefined') return;
      const res = BffRules.unlockOrEquipBondCard(me.bffState, btn.dataset.bffCardAction, me.coins, Date.now());
      if (!res.ok) return toast(res.error || 'Could not unlock card');
      me.coins = clampCoins(res.remainingCoins);
      me.bffState = res.state;
      if (typeof playSfx === 'function') playSfx(res.purchased ? 'win' : 'tap');
      persistBffStateChanges(res.purchased ? `Unlocked & equipped ${res.card.name}!` : `Equipped ${res.card.name}!`);
    };
  });

  $$('[data-bff-token-action]', root).forEach(btn => {
    btn.onclick = () => {
      if (!isSelf || typeof BffRules === 'undefined') return;
      const res = BffRules.unlockOrEquipRoomToken(me.bffState, btn.dataset.bffTokenAction, me.coins, Date.now());
      if (!res.ok) return toast(res.error || 'Could not unlock token');
      me.coins = clampCoins(res.remainingCoins);
      me.bffState = res.state;
      if (typeof playSfx === 'function') playSfx(res.purchased ? 'win' : 'tap');
      persistBffStateChanges(res.purchased ? `Unlocked & equipped ${res.token.name}!` : `Equipped ${res.token.name}!`);
    };
  });

  $$('[data-accept-bond]', root).forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation();
      if (typeof acceptPendingBondProposal === 'function') {
        acceptPendingBondProposal(btn.dataset.acceptBond);
        renderBffTabView();
      }
    };
  });
  $$('[data-decline-bond]', root).forEach(btn => {
    btn.onclick = e => {
      e.stopPropagation();
      if (typeof declinePendingBondProposal === 'function') {
        declinePendingBondProposal(btn.dataset.declineBond);
        renderBffTabView();
      }
    };
  });
}
window.renderBffTabView = renderBffTabView;
