"use strict";let _bffViewTargetUid="",_bffViewingSelf=!0,_bffSubTab="mybff";function getBffArtSvg(a,f=120){const i=getBffArtSvg._seq=(getBffArtSvg._seq||0)+1,s=Math.max(40,Number(f||120));if(a==="boss_henchman")return`<svg class="bff-hd-svg" width="${s}" height="${Math.round(s*.66)}" viewBox="0 0 180 120" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="bhBg_${i}" x1="0" y1="0" x2="180" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#2a1530"/><stop offset="55%" stop-color="#4c1d2e"/><stop offset="100%" stop-color="#191021"/>
        </linearGradient>
        <linearGradient id="bhGold_${i}" x1="50" y1="16" x2="130" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#fef08a"/><stop offset="52%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#b45309"/>
        </linearGradient>
      </defs>
      <rect width="180" height="120" rx="16" fill="url(#bhBg_${i})"/>
      <circle cx="90" cy="58" r="46" fill="#f59e0b" fill-opacity=".14"/>
      <path d="M50 74l-8-30 22 14 26-28 26 28 22-14-8 30H50z" fill="url(#bhGold_${i})" stroke="#fffbeb" stroke-width="2" stroke-linejoin="round"/>
      <path d="M90 54l26 11v18c0 14-10.5 23-26 28-15.5-5-26-14-26-28V65l26-11z" fill="#1e1b4b" fill-opacity=".86" stroke="#fde68a" stroke-width="2"/>
      <path d="M90 65l7 10-7 16-7-16 7-10z" fill="#fbbf24"/>
      <circle cx="42" cy="34" r="2.5" fill="#fef08a"/><circle cx="138" cy="34" r="2.5" fill="#fef08a"/>
      <circle cx="90" cy="22" r="3" fill="#fff"/>
    </svg>`;if(a==="prince_prince")return`<svg class="bff-hd-svg" width="${s}" height="${Math.round(s*.66)}" viewBox="0 0 180 120" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="ppBg_${i}" x1="0" y1="0" x2="180" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#0f234a"/><stop offset="55%" stop-color="#1d4ed8"/><stop offset="100%" stop-color="#0b1530"/>
        </linearGradient>
        <linearGradient id="ppCr_${i}" x1="36" y1="22" x2="144" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#e0f2fe"/><stop offset="48%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#818cf8"/>
        </linearGradient>
      </defs>
      <rect width="180" height="120" rx="16" fill="url(#ppBg_${i})"/>
      <circle cx="66" cy="60" r="34" fill="#38bdf8" fill-opacity=".18"/>
      <circle cx="114" cy="60" r="34" fill="#a78bfa" fill-opacity=".18"/>
      <path d="M36 74l-4-24 16 11 16-20 14 20 14-10-4 23H36z" fill="url(#ppCr_${i})" stroke="#e0f2fe" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M92 74l-4-23 14 10 14-20 16 20 16-11-4 24H92z" fill="#fef08a" fill-opacity=".92" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M62 88h56" stroke="#bae6fd" stroke-width="3" stroke-linecap="round"/>
      <polygon points="90,20 94,30 104,32 94,36 90,46 86,36 76,32 86,30" fill="#fff"/>
    </svg>`;if(a==="wealthy_wife")return`<svg class="bff-hd-svg" width="${s}" height="${Math.round(s*.66)}" viewBox="0 0 180 120" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="wwBg_${i}" x1="0" y1="0" x2="180" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#3d1228"/><stop offset="55%" stop-color="#7c2d12"/><stop offset="100%" stop-color="#220b18"/>
        </linearGradient>
        <linearGradient id="wwGem_${i}" x1="65" y1="22" x2="115" y2="94" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#fff"/><stop offset="35%" stop-color="#fde047"/><stop offset="72%" stop-color="#f472b6"/><stop offset="100%" stop-color="#be185d"/>
        </linearGradient>
      </defs>
      <rect width="180" height="120" rx="16" fill="url(#wwBg_${i})"/>
      <circle cx="90" cy="60" r="46" fill="#fbbf24" fill-opacity=".16"/>
      <circle cx="72" cy="66" r="22" stroke="#fde047" stroke-width="5.5"/>
      <circle cx="108" cy="66" r="22" stroke="#f9a8d4" stroke-width="5.5"/>
      <polygon points="90,18 110,40 90,64 70,40" fill="url(#wwGem_${i})" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M70 40h40M90 18l8 22-8 24-8-24 8-22z" stroke="#fff" stroke-opacity=".55" stroke-width="1.2"/>
      <circle cx="38" cy="30" r="2.4" fill="#fef08a"/><circle cx="144" cy="32" r="2.8" fill="#fbcfe8"/>
    </svg>`;if(a==="prince_princess")return`<svg class="bff-hd-svg" width="${s}" height="${Math.round(s*.66)}" viewBox="0 0 180 120" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="pprBg_${i}" x1="0" y1="0" x2="180" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#2e1065"/><stop offset="52%" stop-color="#831843"/><stop offset="100%" stop-color="#170b33"/>
        </linearGradient>
        <linearGradient id="pprHeart_${i}" x1="60" y1="24" x2="120" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#fbcfe8"/><stop offset="48%" stop-color="#f472b6"/><stop offset="100%" stop-color="#a855f7"/>
        </linearGradient>
      </defs>
      <rect width="180" height="120" rx="16" fill="url(#pprBg_${i})"/>
      <circle cx="90" cy="60" r="46" fill="#f472b6" fill-opacity=".18"/>
      <path d="M58 46l-5-16 14 9 11-14 12 14 12-14 11 14 14-9-5 16H58z" fill="#fef08a" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M90 100S54 78 54 57c0-10.5 8-18 18-18 6.8 0 12.2 3.6 18 10 5.8-6.4 11.2-10 18-10 10 0 18 7.5 18 18 0 21-36 43-36 43z" fill="url(#pprHeart_${i})" stroke="#fff" stroke-width="2"/>
      <path d="M90 54l9 13-9 14-9-14 9-13z" fill="#fff" fill-opacity=".75"/>
      <circle cx="34" cy="40" r="2.4" fill="#fef08a"/><circle cx="146" cy="36" r="2.6" fill="#fbcfe8"/>
    </svg>`;if(a==="soulmate_wings"||a==="ride_or_die"){const d=a==="soulmate_wings",r=d?"#1e1b4b":"#0b2545",m=d?"#6b21a8":"#0e7490",y=d?"#f0abfc":"#67e8f9";return`<svg class="bff-hd-svg" width="${s}" height="${Math.round(s*.66)}" viewBox="0 0 180 120" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="swBg_${i}" x1="0" y1="0" x2="180" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="${r}"/><stop offset="100%" stop-color="${m}"/>
        </linearGradient>
      </defs>
      <rect width="180" height="120" rx="16" fill="url(#swBg_${i})"/>
      <path d="M90 66c-18-24-44-28-56-12 8 18 28 24 56 26 28-2 48-8 56-26-12-16-38-12-56 12z" fill="${y}" fill-opacity=".35" stroke="#fff" stroke-width="1.8"/>
      <polygon points="90,26 102,52 130,56 108,74 114,102 90,88 66,102 72,74 50,56 78,52" fill="${y}" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/>
    </svg>`}if(a==="wooden_house")return`<svg class="bff-hd-svg" width="${s}" height="${Math.round(s*.66)}" viewBox="0 0 180 120" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="whSky_${i}" x1="0" y1="0" x2="0" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#1e1b4b"/><stop offset="55%" stop-color="#582f22"/><stop offset="100%" stop-color="#291710"/>
        </linearGradient>
        <linearGradient id="whRoof_${i}" x1="40" y1="24" x2="140" y2="66" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#fb923c"/><stop offset="100%" stop-color="#9a3412"/>
        </linearGradient>
      </defs>
      <rect width="180" height="120" rx="16" fill="url(#whSky_${i})"/>
      <circle cx="142" cy="28" r="14" fill="#fef08a" fill-opacity=".85"/>
      <ellipse cx="90" cy="108" rx="76" ry="18" fill="#14532d" fill-opacity=".65"/>
      <rect x="52" y="56" width="76" height="46" rx="5" fill="#7c2d12" stroke="#fdba74" stroke-width="2"/>
      <path d="M52 70h76M52 84h76" stroke="#431407" stroke-width="2"/>
      <polygon points="90,24 38,60 142,60" fill="url(#whRoof_${i})" stroke="#ffedd5" stroke-width="2" stroke-linejoin="round"/>
      <rect x="81" y="72" width="18" height="30" rx="4" fill="#431407" stroke="#fde68a" stroke-width="1.6"/>
      <rect x="60" y="68" width="14" height="14" rx="3" fill="#fef08a"/>
      <rect x="106" y="68" width="14" height="14" rx="3" fill="#fef08a"/>
      <path d="M90 38c3-3 7 0 0 6-7-6-3-9 0-6z" fill="#fecdd3"/>
    </svg>`;const o=a==="sakura_teahouse"?["#3b1332","#9d174d","#fbcfe8","#fde047"]:a==="moonlit_villa"?["#0c1c3d","#1d4ed8","#93c5fd","#fef08a"]:["#24104a","#7c3aed","#f0abfc","#fde047"];return`<svg class="bff-hd-svg" width="${s}" height="${Math.round(s*.66)}" viewBox="0 0 180 120" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="rtBg_${i}" x1="0" y1="0" x2="180" y2="120" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${o[0]}"/><stop offset="100%" stop-color="${o[1]}"/>
      </linearGradient>
    </defs>
    <rect width="180" height="120" rx="16" fill="url(#rtBg_${i})"/>
    <circle cx="140" cy="28" r="14" fill="${o[3]}" fill-opacity=".85"/>
    <path d="M44 98V56l20-16 26-18 26 18 20 16v42H44z" fill="#0f172a" fill-opacity=".55" stroke="${o[2]}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M36 58l54-32 54 32" stroke="${o[3]}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="80" y="70" width="20" height="28" rx="9" fill="${o[3]}" fill-opacity=".88"/>
    <circle cx="62" cy="70" r="6" fill="${o[2]}"/><circle cx="118" cy="70" r="6" fill="${o[2]}"/>
    <circle cx="34" cy="30" r="2.2" fill="#fff"/><circle cx="100" cy="18" r="2.5" fill="${o[3]}"/>
  </svg>`}function persistBffStateChanges(a){typeof BffRules<"u"&&(me.bffState=BffRules.normalizeBffState(me.bffState,me.bonds)),typeof saveMe=="function"&&saveMe(),typeof patchUser=="function"&&patchUser(uid,{coins:me.coins,bffState:me.bffState,equippedRing:me.equippedRing||"",ownedRings:me.ownedRings||[]}),typeof dbOp=="function"&&typeof F<"u"&&typeof userRef=="function"&&dbOp(()=>F.setDoc(userRef(uid),{coins:me.coins,bffState:me.bffState,equippedRing:me.equippedRing||"",ownedRings:me.ownedRings||[]},{merge:!0})),typeof updateHud=="function"&&updateHud(),typeof markTabsDirty=="function"&&markTabsDirty(["profile","bff"]),typeof activeAppTab<"u"&&activeAppTab==="bff"&&renderBffTabView(),a&&typeof toast=="function"&&toast(a)}function openBffTab(a,f){const i=f||{},s=!a||a===me||!a.uid||a.uid===uid;_bffViewingSelf=s,_bffViewTargetUid=(s?me:a).uid||uid,(i.subTab==="mybff"||i.subTab==="intimate")&&(_bffSubTab=i.subTab),typeof markTabsDirty=="function"&&markTabsDirty(["bff"]),typeof showTab=="function"?showTab("bff"):renderBffTabView()}window.openBffTab=openBffTab;function openAssignExtraSlotModal(a){const f=(typeof allUsers=="function"?allUsers():[]).filter(o=>o&&o.uid&&o.uid!==uid),i=typeof BffRules<"u"?BffRules.HD_BOND_CARDS:[],s=modal(`Assign ${a.label}`,`
    <div class="bff-assign-modal" data-testid="bff-assign-modal">
      <label for="bffSlotLabel">Custom Tag Name</label>
      <input id="bffSlotLabel" type="text" maxlength="28" value="${esc(a.label||"")}" placeholder="e.g. Boss &amp; Henchman, Bestie #2">

      <label for="bffSlotTheme" style="margin-top:10px;display:block">HD Card Style</label>
      <select id="bffSlotTheme">
        ${i.map(o=>`<option value="${esc(o.id)}" ${o.id===a.themeId?"selected":""}>${esc(o.name)}</option>`).join("")}
      </select>

      <label for="bffSlotFriend" style="margin-top:10px;display:block">Select Friend / Partner</label>
      <select id="bffSlotFriend">
        ${f.length?f.slice(0,40).map(o=>`<option value="${esc(o.uid)}" ${o.uid===a.partnerUid?"selected":""}>${esc(o.name||o.uid)} (Lv.${calcLevel(o.exp)})</option>`).join(""):'<option value="">No players found</option>'}
      </select>

      <label for="bffSlotNote" style="margin-top:10px;display:block">Shared Vibe Note (optional)</label>
      <input id="bffSlotNote" type="text" maxlength="120" value="${esc(a.vibeNote||"")}" placeholder="e.g. Unstoppable squad duo \u2728">

      <div class="row" style="gap:8px;margin-top:14px">
        ${a.partnerUid?'<button type="button" class="btn red sm" id="bffSlotClearBtn">Unbind</button>':""}
        <button type="button" class="btn gold" id="bffSlotSaveBtn" style="flex:1" data-testid="bff-slot-save-btn">Save Tag Bond</button>
      </div>
    </div>
  `);$("#bffSlotClearBtn",s)&&($("#bffSlotClearBtn",s).onclick=()=>{const o=BffRules.unbindExtraSlot(me.bffState,a.id);o.ok&&(me.bffState=o.state,s.close(),persistBffStateChanges("Tag slot cleared!"))}),$("#bffSlotSaveBtn",s).onclick=()=>{const o=$("#bffSlotFriend",s)?.value||"";if(!o)return toast("Pick a friend first");const d=f.find(m=>m.uid===o)||{uid:o,name:"Friend",avatar:"av_g1",frame:"none"},r=BffRules.assignFriendToExtraSlot(me.bffState,a.id,{partnerUid:d.uid,partnerName:d.name||"Friend",partnerAvatar:d.avatar||"av_g1",partnerFrame:d.frame||"none",label:$("#bffSlotLabel",s)?.value||a.label,themeId:$("#bffSlotTheme",s)?.value||a.themeId,vibeNote:$("#bffSlotNote",s)?.value||""});if(!r.ok)return toast(r.error||"Could not save tag");me.bffState=r.state,s.close(),typeof playSfx=="function"&&playSfx("win"),persistBffStateChanges(`Assigned ${d.name} to ${r.slot.label}!`)}}function openEditVibeNoteModal(a){const f=modal("Love & Bond Vibe Note",`
    <div class="bff-note-modal" data-testid="bff-note-modal">
      <label for="bffVibeInput" style="display:block;margin-bottom:6px;font-size:12px;color:var(--mu)">Write a sweet note for your Couple / BFF banner (max 120 chars)</label>
      <textarea id="bffVibeInput" data-testid="bff-vibe-input" maxlength="120" rows="3" placeholder="Together through every match &amp; late-night voice room \u2728">${esc(a||"")}</textarea>
      <div class="row" style="justify-content:flex-end;gap:8px;margin-top:12px">
        <button type="button" class="btn ghost sm" id="bffVibeCancel">Cancel</button>
        <button type="button" class="btn gold sm" id="bffVibeSave" data-testid="bff-vibe-save">Save Note</button>
      </div>
    </div>
  `);$("#bffVibeCancel",f).onclick=()=>f.close(),$("#bffVibeSave",f).onclick=()=>{const i=$("#bffVibeInput",f)?.value||"",s=BffRules.updateBondVibeNote(me.bffState,i);me.bffState=s.state,f.close(),persistBffStateChanges("Bond vibe note saved!")}}function renderBffTabView(){const a=$("#v-bff");if(!a)return;const f=_bffViewingSelf||!_bffViewTargetUid||_bffViewTargetUid===uid,i=f?uid:_bffViewTargetUid;f&&(_bffViewTargetUid=uid);const s=f?me:(typeof allUsers=="function"?allUsers().find(e=>e.uid===i):null)||me,o=typeof normalizeExclusiveUserBonds=="function"?normalizeExclusiveUserBonds(s.bonds):Array.isArray(s.bonds)?s.bonds:[],d=typeof BffRules<"u"?BffRules.normalizeBffState(s.bffState,o):{extraSlots:[],coupleRings:[],equippedBondCardId:"prince_princess",unlockedBondCards:["boss_henchman","prince_princess"],equippedRoomTokenId:"wooden_house",unlockedRoomTokens:["wooden_house"],vibeNote:""};f&&(me.bffState=d);const r=o.find(e=>e.type==="couple")||null,m=o.find(e=>e.type==="bro")||null,y=o.find(e=>e.type==="bestie")||null,p=r||m||y||d.extraSlots.find(e=>e.partnerUid)||null,B=typeof BffRules<"u"?BffRules.computeBondDaysAndMilestones(p?p.since:0):{active:!1,days:0,milestones:[],unlockedCount:0,nextMilestone:null},v=typeof BffRules<"u"?BffRules.getBondCardById(d.equippedBondCardId):{name:"Prince and Princess",bgA:"#2e1065",bgB:"#831843",accent:"#f472b6",art:"prince_princess"},U=typeof BffRules<"u"?BffRules.getRoomTokenById(d.equippedRoomTokenId):{name:"Wooden House",art:"wooden_house",accent:"#fb923c"},h=r?(typeof allUsers=="function"?allUsers().find(e=>e.uid===r.partnerUid):null)||{uid:r.partnerUid,name:r.partnerName,avatar:r.partnerAvatar||"av_g1",frame:"fx_gold"}:p&&p.partnerUid?(typeof allUsers=="function"?allUsers().find(e=>e.uid===p.partnerUid):null)||{uid:p.partnerUid,name:p.partnerName,avatar:p.partnerAvatar||"av_g1",frame:"none"}:null,b=r?d.coupleRings.filter(e=>e.partnerUid===r.partnerUid):d.coupleRings,w=b.find(e=>e.equipped)||b[0]||null,T=w&&w.ringId||r&&r.giftId||s.equippedRing||"g_wring_diamond",C=typeof RingArt<"u"?RingArt.renderRingSvg(T,52,{plate:!0}):typeof GLOSSY_SVG<"u"?GLOSSY_SVG.coupleRings:"\u{1F48D}",R=(typeof BffRules<"u"?BffRules.BASE_TAG_SLOTS:3)+d.extraSlots.length,k=o.length+d.extraSlots.filter(e=>e.partnerUid).length;let x="";if(_bffSubTab==="mybff"){const n=[{slot:"couple",label:"Couple Ring",bond:r,giftId:"g_ring_royal",cls:"lv3"},{slot:"bro",label:"Bro Tag",bond:m,giftId:"g_bond_bro",cls:"lv2"},{slot:"bestie",label:"Bestie Tag",bond:y,giftId:"g_bond_bestie",cls:"lv1"}].map(t=>{if(t.bond){const u=Math.max(1,Math.floor((Date.now()-Number(t.bond.since||Date.now()))/864e5)+1),g=(typeof allUsers=="function"?allUsers().find(G=>G.uid===t.bond.partnerUid):null)||{avatar:t.bond.partnerAvatar||"av_g1",frame:"none"};return`<div class="bff-slot-card active ${t.cls}" data-testid="bff-base-slot-${t.slot}">
          <div class="bff-slot-top">
            <span class="bff-slot-badge">${esc(t.label)}</span>
            <span class="bff-slot-days">${u}d</span>
          </div>
          <button type="button" class="bff-slot-center" data-bff-prof="${esc(t.bond.partnerUid)}">
            <div class="bff-slot-av">${av({avatar:g.avatar||t.bond.partnerAvatar,frame:g.frame||"none"},44)}</div>
            <b>${esc(t.bond.partnerName)}</b>
            <small>${t.slot==="couple"?`${Math.max(1,b.length)} CP Ring${b.length===1?"":"s"}`:"Active Bond"}</small>
          </button>
          <div class="bff-slot-acts">
            <button type="button" class="btn gold sm" data-bff-quick-gift="${esc(t.bond.partnerUid)}" data-bff-quick-filter="${t.slot==="couple"?"rings":"all"}">${t.slot==="couple"?"\u{1F48D} Ring":"\u{1F381} Gift"}</button>
            ${f?`<button type="button" class="btn ghost sm" data-bff-unbind-base="${t.slot}">Unbind</button>`:""}
          </div>
        </div>`}return`<button type="button" class="bff-slot-card open" data-bff-send-base="${esc(t.giftId)}" data-testid="bff-base-slot-${t.slot}">
        <span class="bff-slot-badge muted">${esc(t.label)}</span>
        <div class="bff-slot-emblem">${typeof GLOSSY_SVG<"u"?GLOSSY_SVG.bondEmblem(t.slot,t.giftId):"\u{1F48E}"}</div>
        <span class="bff-slot-plus">+</span>
        <small>${f?"Send Request":"Open Slot"}</small>
      </button>`}).join(""),l=d.extraSlots.map(t=>{const u=typeof BffRules<"u"?BffRules.getBondCardById(t.themeId):v;if(t.partnerUid){const g=Math.max(1,Math.floor((Date.now()-Number(t.since||Date.now()))/864e5)+1);return`<div class="bff-slot-card active is-extra" data-testid="bff-extra-slot" data-extra-slot-id="${esc(t.id)}" style="--slot-acc:${u.accent}">
          <div class="bff-slot-top">
            <span class="bff-slot-badge extra">${esc(t.label)}</span>
            <span class="bff-slot-days">${g}d</span>
          </div>
          <button type="button" class="bff-slot-center" data-bff-prof="${esc(t.partnerUid)}">
            <div class="bff-slot-av">${av({avatar:t.partnerAvatar||"av_g1",frame:t.partnerFrame||"none"},44)}</div>
            <b>${esc(t.partnerName)}</b>
            <small>${esc(t.vibeNote||u.shortTag)}</small>
          </button>
          <div class="bff-slot-acts">
            <button type="button" class="btn gold sm" data-bff-quick-gift="${esc(t.partnerUid)}" data-bff-quick-filter="all">\u{1F381} Gift</button>
            ${f?`<button type="button" class="btn ghost sm" data-bff-edit-extra="${esc(t.id)}">Edit</button>`:""}
          </div>
        </div>`}return`<button type="button" class="bff-slot-card open is-extra" data-bff-edit-extra="${esc(t.id)}" data-testid="bff-extra-slot" data-extra-slot-id="${esc(t.id)}" style="--slot-acc:${u.accent}">
        <span class="bff-slot-badge extra">${esc(t.label)}</span>
        <span class="bff-slot-plus">+</span>
        <b>Assign Friend</b>
        <small>Extra Tag Slot #${t.slotNumber}</small>
      </button>`}).join(""),c=`
      <section class="pf-card-v2 bff-rings-vault" data-testid="bff-cp-rings-vault">
        <div class="pf-sec-head">
          <div class="pf-sec-title">
            <b>Couple Rings Collection</b>
            <span class="pf-sec-meta">${b.length} Ring${b.length===1?"":"s"} \xB7 Unlimited</span>
          </div>
          ${f?'<button type="button" class="btn gold sm" id="bffAddCpRingBtn" data-testid="bff-add-cp-ring-btn">+ Send CP Ring</button>':""}
        </div>
        ${b.length?`
          <div class="bff-rings-strip">
            ${b.map(t=>{const u=typeof RingRules<"u"?RingRules.getRingById(t.ringId):null,g=u&&u.name||typeof GIFT_BY_ID<"u"&&GIFT_BY_ID[t.ringId]?.name||"Couple Ring";return`<button type="button" class="bff-ring-chip ${t.equipped?"on":""}" data-bff-equip-ring="${esc(t.ringId)}" data-bff-ring-partner="${esc(t.partnerUid)}" data-testid="bff-cp-ring-item">
                <span class="bff-ring-art">${typeof RingArt<"u"?RingArt.renderRingSvg(t.ringId,42,{plate:!0}):"\u{1F48D}"}</span>
                <b class="bff-ring-name">${esc(g)}</b>
                <small>${t.equipped?"\u2713 Equipped":t.qty>1?`\xD7${t.qty} \xB7 Tap to Equip`:"Tap to Equip"}</small>
              </button>`}).join("")}
          </div>
        `:`
          <div class="pf-empty-row compact">
            <div class="pf-empty-copy">
              <b>Collect unlimited CP rings with one partner</b>
              <small>Give or keep multiple wedding &amp; couple rings with your partner\u2014no 1-ring cap.</small>
            </div>
            ${f?'<button type="button" class="btn ghost sm" data-bff-open-rings-store>Browse 32 Rings</button>':""}
          </div>
        `}
      </section>
    `;x=`
      <section class="bff-hd-banner" data-testid="bff-hd-banner" style="--bn-a:${v.bgA};--bn-b:${v.bgB};--bn-acc:${v.accent}">
        <div class="bff-bn-top">
          <span class="bff-bn-pill">\u2726 ${esc(v.name)}</span>
          <span class="bff-bn-token" data-bff-goto-intimate>\u{1F3E1} ${esc(U.name)} \u203A</span>
        </div>

        <div class="bff-bn-duo">
          <div class="bff-bn-person">
            ${av(s,68)}
            <b>${esc(s.name||"Player")}</b>
            <small>Lv.${calcLevel(s.exp)}</small>
          </div>

          <div class="bff-bn-center">
            <div class="bff-bn-ring-wrap">${C}</div>
            <div class="bff-bn-days" data-testid="bff-days-counter">
              ${B.active?`Be together <b>${B.days}</b> day${B.days===1?"":"s"}`:"Ready for your Duo"}
            </div>
            <span class="bff-bn-lv">Bond Lv.${r?r.level:p&&p.level||1} \xB7 ${k}/${R} Tags</span>
          </div>

          <div class="bff-bn-person">
            ${h?`${av(h,68)}<b>${esc(h.name)}</b><small>${r?"CP Partner":"BFF Bond"}</small>`:'<button type="button" class="bff-bn-empty-av" id="bffInvitePartnerBtn" aria-label="Invite Partner">+</button><b>Open Slot</b><small>Invite Partner</small>'}
          </div>
        </div>

        <div class="bff-milestones-bar" data-testid="bff-milestones-bar">
          ${B.milestones.map(t=>`
            <div class="bff-ms-item ${t.unlocked?"unlocked":""}">
              <div class="bff-ms-head">
                <span>${t.badge} ${t.days}d</span>
                <small>${t.unlocked?"Unlocked":`${t.remainingDays}d left`}</small>
              </div>
              <div class="bff-ms-track"><i style="width:${t.pct}%"></i></div>
            </div>
          `).join("")}
        </div>
      </section>

      <section class="pf-card-v2 bff-vibe-card" data-testid="bff-vibe-card">
        <div class="pf-sec-head">
          <div class="pf-sec-title"><b>Bond Vibe Note</b></div>
          <div class="bff-vibe-acts">
            ${f?'<button type="button" class="pf-sec-action" id="bffEditNoteBtn" data-testid="bff-edit-note-btn">Edit Note</button>':""}
            <button type="button" class="btn gold sm" id="bffQuickGiftBtn" data-testid="bff-quick-gift-btn">\u{1F381} Quick Gift</button>
          </div>
        </div>
        <p class="bff-vibe-text ${d.vibeNote?"":"is-empty"}">
          ${d.vibeNote?esc(d.vibeNote):"Add a sweet shared vibe note for your partner or squad BFFs \u2728"}
        </p>
      </section>

      ${c}

      <section class="pf-card-v2 bff-slots-section" data-testid="bff-slots-section">
        <div class="pf-sec-head">
          <div class="pf-sec-title">
            <b>Tag &amp; BFF Slots</b>
            <span class="pf-sec-meta" data-testid="bff-slot-count">${k}/${R} Active</span>
          </div>
          ${f?'<button type="button" class="btn gold sm" id="bffBuySlotBtn" data-testid="bff-buy-slot-btn">+ Unlock Slot (1,000 \u{1FA99})</button>':""}
        </div>
        <div class="bff-slots-grid">
          ${n}
          ${l}
          ${f?`
            <button type="button" class="bff-slot-card unlock-tile" id="bffBuySlotTile" data-testid="bff-buy-slot-tile">
              <span class="bff-unlock-plus">+</span>
              <b>Extra Tag Slot</b>
              <span class="bff-unlock-price">1,000 \u{1FA99}</span>
              <small>Unlimited Slots</small>
            </button>
          `:""}
        </div>
      </section>

      ${f&&typeof renderPendingBondRequestsBannerHtml=="function"?renderPendingBondRequestsBannerHtml(!1):""}
    `}else{const e=typeof BffRules<"u"?BffRules.HD_BOND_CARDS:[],n=typeof BffRules<"u"?BffRules.INTIMATE_ROOM_TOKENS:[];x=`
      <section class="pf-card-v2 bff-space-section" data-testid="bff-hd-cards-section">
        <div class="pf-sec-head">
          <div class="pf-sec-title">
            <b>HD Bond Theme Cards</b>
            <span class="pf-sec-meta">${d.unlockedBondCards.length}/${e.length} Collected</span>
          </div>
        </div>
        <div class="bff-hd-grid">
          ${e.map(l=>{const c=d.unlockedBondCards.includes(l.id)||l.cost<=0,t=d.equippedBondCardId===l.id;return`<article class="bff-hd-card ${t?"equipped":""} ${c?"unlocked":"locked"}" data-testid="bff-card-${esc(l.id)}" style="--card-acc:${l.accent}">
              <div class="bff-hd-art-wrap">
                ${getBffArtSvg(l.art,180)}
                <span class="bff-hd-rarity">${esc(l.rarity.toUpperCase())}</span>
                ${t?'<span class="bff-hd-eq-badge">\u2713 Active</span>':""}
              </div>
              <div class="bff-hd-info">
                <b>${esc(l.name)}</b>
                <small>${esc(l.subtitle)}</small>
                ${f?`<button type="button" class="btn ${t?"ghost":"gold"} sm full" data-bff-card-action="${esc(l.id)}" ${t?"disabled":""}>
                  ${t?"Equipped on Banner":c?"Equip Card":`Unlock \xB7 ${fmtNum(l.cost)} \u{1FA99}`}
                </button>`:""}
              </div>
            </article>`}).join("")}
        </div>
      </section>

      <section class="pf-card-v2 bff-space-section" data-testid="bff-room-tokens-section">
        <div class="pf-sec-head">
          <div class="pf-sec-title">
            <b>Intimate Space \xB7 Room Tokens</b>
            <span class="pf-sec-meta">${d.unlockedRoomTokens.length}/${n.length} Collected</span>
          </div>
        </div>
        <div class="bff-hd-grid">
          ${n.map(l=>{const c=d.unlockedRoomTokens.includes(l.id)||l.cost<=0,t=d.equippedRoomTokenId===l.id;return`<article class="bff-hd-card ${t?"equipped":""} ${c?"unlocked":"locked"}" data-testid="bff-token-${esc(l.id)}" style="--card-acc:${l.accent}">
              <div class="bff-hd-art-wrap">
                ${getBffArtSvg(l.art,180)}
                <span class="bff-hd-rarity">${esc(l.rarity.toUpperCase())}</span>
                ${t?'<span class="bff-hd-eq-badge">\u2713 Active</span>':""}
              </div>
              <div class="bff-hd-info">
                <b>${esc(l.name)}</b>
                <small>${esc(l.subtitle)}</small>
                ${f?`<button type="button" class="btn ${t?"ghost":"gold"} sm full" data-bff-token-action="${esc(l.id)}" ${t?"disabled":""}>
                  ${t?"Active Sanctuary":c?"Equip Token":`Unlock \xB7 ${fmtNum(l.cost)} \u{1FA99}`}
                </button>`:""}
              </div>
            </article>`}).join("")}
        </div>
      </section>
    `}a.innerHTML=`
    <div class="bff-page-shell" data-testid="bff-tab-view">
      <div class="bff-topbar">
        <button type="button" class="bff-back-btn" id="bffBackToProfileBtn" data-testid="bff-back-btn">\u2039 Profile</button>
        <div class="bff-topbar-title">
          <b>${f?"My BFF & Bonds":`${esc(s.name)}\u2019s BFF`}</b>
          <small>${k} Active \xB7 ${b.length} CP Rings</small>
        </div>
        <div class="bff-coin-pill">\u{1FA99} <b class="coinval">${fmtNum(me.coins)}</b></div>
      </div>

      <div class="bff-subtabs" role="tablist" aria-label="BFF Views">
        <button type="button" class="bff-subtab ${_bffSubTab==="mybff"?"on":""}" data-bff-subtab="mybff" data-testid="bff-subtab-mybff" role="tab" aria-selected="${_bffSubTab==="mybff"?"true":"false"}">\u{1F496} My BFF</button>
        <button type="button" class="bff-subtab ${_bffSubTab==="intimate"?"on":""}" data-bff-subtab="intimate" data-testid="bff-subtab-intimate" role="tab" aria-selected="${_bffSubTab==="intimate"?"true":"false"}">\u{1F3E1} Intimate Space</button>
      </div>

      <div class="bff-panel-wrap">
        ${x}
      </div>
    </div>
  `,$("#bffBackToProfileBtn",a)&&($("#bffBackToProfileBtn",a).onclick=()=>{typeof showTab=="function"&&showTab("profile")}),$$("[data-bff-subtab]",a).forEach(e=>{e.onclick=()=>{const n=e.dataset.bffSubtab;n!==_bffSubTab&&(_bffSubTab=n,typeof playSfx=="function"&&playSfx("tap"),renderBffTabView())}}),$$("[data-bff-goto-intimate]",a).forEach(e=>{e.onclick=()=>{_bffSubTab="intimate",renderBffTabView()}}),$$("[data-bff-prof]",a).forEach(e=>{e.onclick=()=>{e.dataset.bffProf&&typeof openPublicProfile=="function"&&openPublicProfile(e.dataset.bffProf)}});const _=()=>{if(typeof BffRules>"u")return;const e=BffRules.purchaseExtraTagSlot(me.bffState,me.coins,{now:Date.now()});if(!e.ok)return toast(e.error||"Need 1,000 coins to unlock an extra tag slot");me.coins=clampCoins(e.remainingCoins),me.bffState=e.state,typeof playSfx=="function"&&playSfx("win"),persistBffStateChanges(`Unlocked Extra Tag Slot #${e.slot.slotNumber} (-1,000 \u{1FA99})!`)};$("#bffBuySlotBtn",a)&&($("#bffBuySlotBtn",a).onclick=_),$("#bffBuySlotTile",a)&&($("#bffBuySlotTile",a).onclick=_),$$("[data-bff-edit-extra]",a).forEach(e=>{e.onclick=()=>{const n=d.extraSlots.find(l=>l.id===e.dataset.bffEditExtra);n&&openAssignExtraSlotModal(n)}}),$("#bffEditNoteBtn",a)&&($("#bffEditNoteBtn",a).onclick=()=>openEditVibeNoteModal(d.vibeNote));const S=e=>{const n=r&&r.partnerUid||h&&h.uid||"";typeof openGiftSendModal=="function"&&openGiftSendModal(n,{allowPickPlayer:!n,preselectFilter:e||"all",preselectGiftId:e==="rings"?"g_wring_diamond":void 0,onSent:()=>renderBffTabView()})};$("#bffQuickGiftBtn",a)&&($("#bffQuickGiftBtn",a).onclick=()=>S("all")),$("#bffAddCpRingBtn",a)&&($("#bffAddCpRingBtn",a).onclick=()=>S("rings")),$("#bffInvitePartnerBtn",a)&&($("#bffInvitePartnerBtn",a).onclick=()=>S("rings")),$$("[data-bff-open-rings-store]",a).forEach(e=>{e.onclick=()=>{typeof openWeddingRingsStore=="function"?openWeddingRingsStore():S("rings")}}),$$("[data-bff-quick-gift]",a).forEach(e=>{e.onclick=n=>{n.stopPropagation();const l=e.dataset.bffQuickGift||"",c=e.dataset.bffQuickFilter||"all";typeof openGiftSendModal=="function"&&openGiftSendModal(l,{allowPickPlayer:!l,preselectFilter:c,onSent:()=>renderBffTabView()})}}),$$("[data-bff-send-base]",a).forEach(e=>{e.onclick=()=>{typeof openGiftSendModal=="function"&&openGiftSendModal("",{allowPickPlayer:!0,preselectFilter:"rings",preselectGiftId:e.dataset.bffSendBase||"g_ring_royal",onSent:()=>renderBffTabView()})}}),$$("[data-bff-unbind-base]",a).forEach(e=>{e.onclick=n=>{n.stopPropagation(),typeof unbindMyBondSlot=="function"&&(unbindMyBondSlot(e.dataset.bffUnbindBase),renderBffTabView())}}),$$("[data-bff-equip-ring]",a).forEach(e=>{e.onclick=()=>{if(!f||typeof BffRules>"u")return;const n=e.dataset.bffEquipRing,l=e.dataset.bffRingPartner||"",c=BffRules.equipCoupleRing(me.bffState,n,l);c.ok&&(me.bffState=c.state,me.equippedRing=n,typeof playSfx=="function"&&playSfx("tap"),persistBffStateChanges("Couple Ring equipped on your Banner & Profile!"))}}),$$("[data-bff-card-action]",a).forEach(e=>{e.onclick=()=>{if(!f||typeof BffRules>"u")return;const n=BffRules.unlockOrEquipBondCard(me.bffState,e.dataset.bffCardAction,me.coins,Date.now());if(!n.ok)return toast(n.error||"Could not unlock card");me.coins=clampCoins(n.remainingCoins),me.bffState=n.state,typeof playSfx=="function"&&playSfx(n.purchased?"win":"tap"),persistBffStateChanges(n.purchased?`Unlocked & equipped ${n.card.name}!`:`Equipped ${n.card.name}!`)}}),$$("[data-bff-token-action]",a).forEach(e=>{e.onclick=()=>{if(!f||typeof BffRules>"u")return;const n=BffRules.unlockOrEquipRoomToken(me.bffState,e.dataset.bffTokenAction,me.coins,Date.now());if(!n.ok)return toast(n.error||"Could not unlock token");me.coins=clampCoins(n.remainingCoins),me.bffState=n.state,typeof playSfx=="function"&&playSfx(n.purchased?"win":"tap"),persistBffStateChanges(n.purchased?`Unlocked & equipped ${n.token.name}!`:`Equipped ${n.token.name}!`)}}),$$("[data-accept-bond]",a).forEach(e=>{e.onclick=n=>{n.stopPropagation(),typeof acceptPendingBondProposal=="function"&&(acceptPendingBondProposal(e.dataset.acceptBond),renderBffTabView())}}),$$("[data-decline-bond]",a).forEach(e=>{e.onclick=n=>{n.stopPropagation(),typeof declinePendingBondProposal=="function"&&(declinePendingBondProposal(e.dataset.declineBond),renderBffTabView())}})}window.renderBffTabView=renderBffTabView;