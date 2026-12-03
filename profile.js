"use strict";function applyDevUI(){refreshDevMode();const i=$("#devBadge");i&&(i.hidden=!devMode),$$(".dev-only").forEach(c=>c.hidden=!devMode)}function switchToIdentity(i,c,s){const o=s||{},t=uid,l=me&&me.accountType,a=c&&c.accountType||"guest",n=!!o.forceHome||l==="account"&&a!=="account"||l!=="account"&&a==="account";n&&$$("#modals .mb").forEach(r=>r.remove()),n&&(cur=null,$("#thread").hidden=!0),uid=i,localStorage.setItem("sg_uid",uid),me=normalizeProfile(c,i),t&&t!==i&&!n&&typeof migratePartyRoomsIdentity=="function"&&migratePartyRoomsIdentity(t,i),refreshDevMode(),stats={calc_open:0,pdf_open:0,tool_open:0,profile_save:0,games_played:0,store_buy:0,ad_watch:0,gifts_sent:0,party_join:0,...ls.get("sg_stats_"+uid,{})},chats=ls.get("sg_chats_"+uid,{}),ensureDevChat(),saveMe(),saveStats(),applyDevUI(),checkBan(),checkDailyLoginBonus(),typeof applyPendingRefToMe=="function"&&applyPendingRefToMe({silent:!0,skipSync:!0}),typeof checkPendingWarnings=="function"&&checkPendingWarnings(),typeof checkPendingProposals=="function"&&checkPendingProposals(),dbOp(()=>F.setDoc(userRef(uid),{...base(),createdAt:Date.now()},{merge:!0})),claimRankReward(),updateUnreadDots(),updateHud(),buildProfile(),renderAll(),n&&showTab("tools")}function openAuthModal(){const i=me.accountType==="account",c=me.referredBy||(typeof getPendingRefCode=="function"?getPendingRefCode():REF_PARAM)||"",s=modal("Google Account",`
    <div class="auth-status-card">
      <div class="auth-status-label">${i?"Signed in with Google":"Guest Session"}</div>
      <div class="auth-status-val">${i?esc(me.accountId):"Guest ID: "+esc(uid)}</div>
      <small>${i?"Your coins, Gift Vault, VIP Pass, and Bonds sync securely across devices & APK.":"Guest sessions auto-clean after 7 days of inactivity. Sign in with Google to save permanently."}</small>
    </div>
    ${i?'<button type="button" class="btn red full" id="auLogout">Sign Out of Google</button>':`
      <label for="auRef">Invite Code (optional)</label>
      <input id="auRef" type="text" placeholder="SG... or REF_..." value="${esc(c)}" autocomplete="off">
      <button type="button" class="btn google-btn full" id="auGoogle">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.9 3.5 14.7 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12S6.8 21.5 12 21.5c6.9 0 9.1-4.8 9.1-7.3 0-.5-.1-.9-.1-1.3H12z"/>
        </svg>
        Continue with Google
      </button>
    `}
  `);$("#auGoogle",s)&&($("#auGoogle",s).onclick=async()=>{const o=($("#auRef",s)?.value||"").trim().toUpperCase();o&&(typeof savePendingRefCode=="function"&&savePendingRefCode(o),me.referredBy=o,saveMe());const t=$("#auGoogle",s);if(typeof signInWithGoogleReliable=="function"){await signInWithGoogleReliable(t)&&s.close();return}toast("Connecting\u2026 try again in a moment")}),$("#auLogout",s)&&($("#auLogout",s).onclick=async()=>{if(!auth||!AUTH){s.close();return}try{await AUTH.signOut(auth),await AUTH.signInAnonymously(auth)}catch(o){toast(authMsg(o))}s.close(),toast("Signed out")})}function mergePairs(i,c){const s=new Set,o=[];return[...i||[],...c||[]].forEach(t=>{!Array.isArray(t)||s.has(t[0])||(s.add(t[0]),o.push(t))}),o}function labelForPair(i,c,s){const o=(i||[]).find(t=>t[0]===c);return o?o[1]:s||c||"Default"}function persistProfileChanges(i){if(me=normalizeProfile(me,uid),typeof evaluateAchievementTitles=="function"&&evaluateAchievementTitles(),saveMe(),patchUser(uid,base()),dbOp(()=>F.setDoc(userRef(uid),base(),{merge:!0})),typeof syncFrameToRooms=="function"&&typeof partyRooms<"u"&&Array.isArray(partyRooms)){if(syncFrameToRooms(partyRooms,uid,me.frame||"none")>0&&typeof ls<"u"&&typeof ls.set=="function")try{ls.set("sg_party_rooms",partyRooms)}catch{}typeof activePartyRoomId<"u"&&activePartyRoomId&&typeof renderFullScreenPartyRoom=="function"&&renderFullScreenPartyRoom(!0)}updateHud(),buildProfile(),renderAll(),i&&toast(i)}function cropSquareAvatarDataUrl(i,c=200){return new Promise((s,o)=>{const t=new FileReader;t.onerror=o,t.onload=()=>{const l=new Image;l.onerror=o,l.onload=()=>{const a=Math.min(l.width,l.height),n=Math.floor((l.width-a)/2),r=Math.floor((l.height-a)/2),m=document.createElement("canvas");m.width=c,m.height=c,m.getContext("2d").drawImage(l,n,r,a,a,0,0,c,c);let y=.76,k=m.toDataURL("image/jpeg",y);for(;k.length>48e3&&y>.4;)y-=.08,k=m.toDataURL("image/jpeg",y);s(k)},l.src=t.result},t.readAsDataURL(i)})}function cropCoverPosterDataUrl(i,c=760,s=380){return new Promise((o,t)=>{if(!i||!i.type||!i.type.startsWith("image/"))return t(new Error("Invalid image"));const l=new FileReader;l.onerror=t,l.onload=()=>{const a=new Image;a.onerror=t,a.onload=()=>{const n=a.naturalWidth||a.width||c,r=a.naturalHeight||a.height||s,m=c/s,w=n/r;let y=0,k=0,d=n,v=r;w>m?(d=Math.round(r*m),y=Math.floor((n-d)/2)):(v=Math.round(n/m),k=Math.floor((r-v)/2));const f=document.createElement("canvas");f.width=c,f.height=s,f.getContext("2d").drawImage(a,y,k,d,v,0,0,c,s);let b=.8,S=f.toDataURL("image/jpeg",b);for(;S.length>96e3&&b>.42;)b-=.08,S=f.toDataURL("image/jpeg",b);o(S)},a.src=l.result},l.readAsDataURL(i)})}function openBannerPicker(i){const c=i.filter(n=>isUnlocked("banner:"+n[0])),s=!!me.posterUrl,o=s?`style="background-image:linear-gradient(180deg,rgba(8,14,32,.2),rgba(8,14,32,.72)),url('${esc(me.posterUrl)}');background-size:cover;background-position:center"`:"",t=modal("Profile Poster & Cover",`
    <div class="pf-poster-picker" data-testid="pf-poster-picker">
      <div class="pf-poster-preview bn-box ${s?"has-custom-poster":esc(me.banner||"bn-aurora")}" ${o}>
        <span class="pf-poster-prev-badge">${s?"Custom Poster Active":"Preset Cover Active"}</span>
      </div>
      <div class="pf-poster-upload-row">
        <label class="btn gold sm" style="cursor:pointer;flex:1" data-testid="pf-upload-poster-btn">
          \u{1F5BC}\uFE0F Upload Large Poster
          <input type="file" id="pfPosterFileIn" accept="image/*" hidden>
        </label>
        ${s?'<button type="button" class="btn ghost sm" id="pfClearPosterBtn" data-testid="pf-clear-poster-btn">Remove Poster</button>':""}
      </div>
      <small class="pf-poster-hint">Auto-fitted widescreen cover banner \xB7 Compressed for instant loading &amp; cloud sync.</small>
      <div class="pf-poster-presets-lbl">Preset Cover Themes</div>
      <div class="bn-pick-grid">
        ${c.map(n=>`<button type="button" class="bn-pick-item bn-box ${esc(n[0])} ${!s&&n[0]===me.banner?"on":""}" data-pickbn="${esc(n[0])}">${esc(n[1])}</button>`).join("")}
      </div>
    </div>
  `),l=$("#pfPosterFileIn",t);l&&(l.onchange=async n=>{const r=n.target.files?.[0];if(r)try{const m=await cropCoverPosterDataUrl(r,760,380);me.posterUrl=m,t.close(),persistProfileChanges("Profile poster updated!")}catch{toast("Could not process poster image. Try a JPG or PNG file.")}});const a=$("#pfClearPosterBtn",t);a&&(a.onclick=()=>{me.posterUrl="",t.close(),persistProfileChanges("Custom poster removed")}),t.onclick=n=>{const r=n.target.closest("[data-pickbn]");r&&(me.banner=r.dataset.pickbn,me.posterUrl="",t.close(),persistProfileChanges("Cover banner updated"))}}function openAvatarPicker(){let i="boys";const c=typeof FX_BOY_AVATARS<"u"?FX_BOY_AVATARS:["av_b1","av_b2","av_b3","av_b4","av_b5"],s=typeof FX_GIRL_AVATARS<"u"?FX_GIRL_AVATARS:["av_g1","av_g2","av_g3","av_g4","av_g5"],o=(typeof LB_EXCLUSIVE_AVATARS<"u"?Object.keys(LB_EXCLUSIVE_AVATARS):[]).filter(a=>isUnlocked("avatar:"+a)),t=modal("Avatar & Custom Photo",`
    <div class="av-upload-box">
      <div id="avUploadPrev">${av(me,68)}</div>
      <div class="mid">
        <b>Upload Custom Photo</b>
        <small style="display:block;color:var(--mu)">Auto-cropped circularly &amp; compressed for fast cloud sync.</small>
        <label class="btn sm gold" style="display:inline-flex;margin-top:6px;cursor:pointer">
          Choose Photo
          <input type="file" id="avPhotoIn" accept="image/*" hidden>
        </label>
      </div>
    </div>
    <div class="row" style="gap:6px;margin:12px 0 8px" id="avCatTabs">
      <button type="button" class="btn sm" data-avcat="boys">Boys (5)</button>
      <button type="button" class="btn ghost sm" data-avcat="girls">Girls (5)</button>
      ${o.length?`<button type="button" class="btn ghost sm" data-avcat="crests">Top Crests (${o.length})</button>`:""}
    </div>
    <div class="pick" id="avGridBox"></div>
  `),l=()=>{$$("[data-avcat]",t).forEach(n=>{n.className=n.dataset.avcat===i?"btn sm":"btn ghost sm"});const a=i==="girls"?s:i==="crests"?o:c;$("#avGridBox",t).innerHTML=a.map(n=>{const r=typeof FX_AVATAR_META<"u"&&FX_AVATAR_META[n]||typeof LB_EXCLUSIVE_AVATARS<"u"&&LB_EXCLUSIVE_AVATARS[n]||{name:n};return`<button type="button" class="av-pick-tile ${n===me.avatar?"on":""}" data-pickav="${esc(n)}" title="${esc(r.name)}">
        <span class="av-pick-circle">${typeof renderAvatarGlyph=="function"?renderAvatarGlyph(n):esc(n)}</span>
        <small>${esc(r.name)}</small>
      </button>`}).join("")};l(),$("#avCatTabs",t).onclick=a=>{const n=a.target.closest("[data-avcat]");n&&(i=n.dataset.avcat,l())},$("#avGridBox",t).onclick=a=>{const n=a.target.closest("[data-pickav]");n&&(me.avatar=n.dataset.pickav,t.close(),persistProfileChanges("Avatar updated"))},$("#avPhotoIn",t).onchange=async a=>{const n=a.target.files?.[0];if(n)try{const r=await cropSquareAvatarDataUrl(n,200);me.avatar=r,t.close(),persistProfileChanges("Custom profile photo uploaded!")}catch{toast("Could not process image. Try a JPG or PNG photo.")}}}function openFramePreviewModal(i,c){const s=c||{},o=String(i||"none").trim()||"none",t=typeof getFrameMeta=="function"?getFrameMeta(o):{id:o,name:o,rarity:"rare",price:0,desc:"Animated profile frame",motionProfile:{icon:"\u2726",label:"Animated Motion"}},l=t.motionProfile||{icon:"\u2726",label:"Animated Motion"},a=isUnlocked("frame:"+o),n=me.frame===o,r=typeof fxRarityPill=="function"&&t.rarity?fxRarityPill(t.rarity):"",m=typeof storeItems<"u"?storeItems.find(u=>u.kind==="frame"&&u.value===o):null,w=!!t.rank||typeof isRankExclusiveKey=="function"&&isRankExclusiveKey("frame:"+o),y=Number(me.tempUnlocks&&me.tempUnlocks["frame:"+o]||0),k=y>Date.now()?`<span class="dur-pill">${Math.max(1,Math.ceil((y-Date.now())/36e5))}h left</span>`:"";let d="";a?d=n?'<button type="button" class="btn gold full" disabled data-testid="fp-equipped-btn">\u2713 Equipped Everywhere</button>':'<button type="button" class="btn gold full" id="fpEquipBtn" data-testid="fp-equip-btn">Equip Animated Frame</button>':m&&typeof DURATIONS<"u"?d=`
      <div class="fp-dur-grid">
        ${Object.entries(DURATIONS).map(([u,b])=>{const S=Math.max(5,Math.round((m.basePrice||t.price||40)*b.mult));return`<button type="button" class="btn gold sm" data-fp-buy="${esc(m.id)}" data-fp-dur="${esc(u)}" data-testid="fp-buy-${esc(u)}"><b>${esc(b.label)}</b><br><small>${fmtNum(S)} \u{1FA99}</small></button>`}).join("")}
      </div>`:w?d=`<div class="dur-pill" style="padding:7px 12px;font-size:11.5px">\u{1F3C6} Leaderboard Top #${t.rank||"1-3"} Exclusive Reward</div>`:t.exclusive==="budget_clash"?d='<div class="dur-pill" style="padding:7px 12px;font-size:11.5px">\u{1F4BC} Earn from Budget Clash \u20B91 Cr Jackpots</div>':t.exclusive==="couple_arena"?d='<div class="dur-pill" style="padding:7px 12px;font-size:11.5px">\u{1F49E} Earn from Couple &amp; Bestie Arena</div>':d='<div class="dur-pill" style="padding:7px 12px;font-size:11.5px">\u{1F512} Unlock from Events, Tasks or Store</div>';const v=modal(t.name||"Avatar Frame",`
    <div class="fp-modal-shell" data-testid="frame-preview-modal" data-preview-frame-id="${esc(o)}">
      <div class="fp-stage">
        <span class="fp-live-pill"><i class="fp-live-dot" aria-hidden="true"></i>LIVE ANIMATED</span>
        ${av({avatar:me.avatar||"av_b1",frame:o},96)}
      </div>
      <div class="fp-meta-row">
        ${r}
        <span class="fp-motion-chip" data-testid="fp-motion-label">${esc(l.icon)} ${esc(l.label)}</span>
        ${k}
      </div>
      <p class="fp-desc">${esc(t.desc||"Smooth GPU-composited animated frame synced across Profile, VR, Room & Ranking.")}</p>
      ${d}
    </div>
  `),f=$("#fpEquipBtn",v);return f&&(f.onclick=()=>{typeof syncEquippedFrameEverywhere=="function"?syncEquippedFrameEverywhere(o,`\u2728 Equipped ${t.name}! Synced everywhere`):(me.frame=o,persistProfileChanges(`\u2728 Equipped ${t.name}!`)),typeof playSfx=="function"&&playSfx("taskClaim"),v.close(),typeof s.onUpdated=="function"&&s.onUpdated(o)}),$$("[data-fp-buy]",v).forEach(u=>{u.onclick=()=>{if(needLogin("the Store"))return;const b=typeof storeItems<"u"?storeItems.find(x=>x.id===u.dataset.fpBuy):null,S=typeof DURATIONS<"u"?DURATIONS[u.dataset.fpDur]:null;if(!b||!S)return;const M=Math.max(5,Math.round((b.basePrice||40)*S.mult));if(me.coins<M)return toast(`Need ${fmtNum(M)} coins`);me.coins=clampCoins(me.coins-M);const A=`frame:${b.value}`;me.tempUnlocks[A]=Math.max(Date.now(),Number(me.tempUnlocks[A]||0))+S.ms,typeof syncEquippedFrameEverywhere=="function"?syncEquippedFrameEverywhere(b.value,`\u2728 Unlocked & Equipped ${b.name} (${S.label})`):(me.frame=b.value,persistProfileChanges(`\u2728 Unlocked & Equipped ${b.name}`)),bumpStat("store_buy"),typeof playSfx=="function"&&playSfx("taskClaim"),v.close(),typeof s.onUpdated=="function"&&s.onUpdated(b.value)}}),v}window.openFramePreviewModal=openFramePreviewModal;function openFramePicker(i){let c="unlocked";const s=modal("Animated Avatar Frames",`
    <div class="pf-frame-tabs" role="tablist">
      <button type="button" class="chipbtn on" data-frtab="unlocked" data-testid="pf-frames-tab-unlocked">Unlocked</button>
      <button type="button" class="chipbtn" data-frtab="all" data-testid="pf-frames-tab-all">All Animated (${i.length})</button>
    </div>
    <div class="pf-frame-grid" id="pfFrameGrid" data-testid="pf-frame-grid"></div>
  `),o=()=>{$$("[data-frtab]",s).forEach(n=>n.classList.toggle("on",n.dataset.frtab===c));const t=i.filter(n=>isUnlocked("frame:"+n[0])),l=c==="unlocked"?t:i,a=$("#pfFrameGrid",s);a&&(a.innerHTML=l.map(n=>{const r=n[0],m=n[1],w=r===me.frame,y=isUnlocked("frame:"+r),k=typeof getFrameMotionProfile=="function"?getFrameMotionProfile(r):{icon:"\u2726",label:"Animated"},d=w?"Active":y?"Use":"Preview";return`<button type="button" class="pf-frame-card ${w?"on":""} ${y?"":"locked"}" data-pickfr="${esc(r)}" data-testid="pf-frame-${esc(r)}">
        <span class="pf-frame-status">${d}</span>
        ${av({avatar:me.avatar||"av_b1",frame:r},48)}
        <b>${esc(m)}</b>
        <small>${esc(k.icon)} ${esc(k.label.split(" ")[0])}</small>
      </button>`}).join(""))};o(),s.onclick=t=>{const l=t.target.closest("[data-frtab]");if(l){c=l.dataset.frtab,o();return}const a=t.target.closest("[data-pickfr]");if(!a)return;const n=a.dataset.pickfr;openFramePreviewModal(n,{onUpdated:()=>{o()}})}}function openStylePicker(i,c,s,o,t,l){const a=c.filter(r=>isUnlocked(o+r[0])),n=modal(i,`
    <div class="list">
      ${a.map(r=>{const m=r[0]===s;let w="";return l==="text"?w=`<span class="${esc(r[0])}" style="font-weight:800">${esc(me.name)}</span>`:l==="msg"?w=`<span class="bub ${esc(r[0])}" style="padding:5px 10px;font-size:12px">Sample chat message</span>`:w=`<span class="${esc(r[0])}" style="font-size:12.5px">Your glowing bio style</span>`,`<button type="button" class="pf-pick-row ${m?"on":""}" style="${m?"border-color:var(--gold)":""}" data-pickst="${esc(r[0])}">
          <div class="pf-pick-meta"><b>${esc(r[1])}</b><div style="margin-top:3px">${w}</div></div>
          <span class="dur-pill">${m?"Equipped":"Use"}</span>
        </button>`}).join("")}
    </div>
  `);n.onclick=r=>{const m=r.target.closest("[data-pickst]");m&&(me[t]=m.dataset.pickst,n.close(),persistProfileChanges(i+" updated"))}}function openTagPicker(){const i=(typeof storeItems<"u"?storeItems:[]).filter(a=>a.kind==="tag").map(a=>a.value),c=devMode?["Developer","LVL 99"]:[],s=[...new Set([...c,...FREE_TAGS,...i,...me.tags||[]])].filter(a=>isUnlocked("tag:"+a));let o=[...me.tags||[]];const t=modal("Profile Tags (Max 3)",`
    <div class="row wrap" id="tgPickBox" style="gap:8px"></div>
    <button class="btn full" id="tgPickSave">Apply Tags</button>
  `),l=()=>{$("#tgPickBox",t).innerHTML=s.map(a=>{const n=o.includes(a);return`<button type="button" class="p-tag ${tagClassFor(a)}" data-ptg="${esc(a)}" style="cursor:pointer;padding:6px 12px;font-size:12px;outline:${n?"2px solid var(--gold)":"none"};opacity:${n?"1":".65"}">${n?"\u2713 ":""}${esc(a)}</button>`}).join("")};l(),$("#tgPickBox",t).onclick=a=>{const n=a.target.closest("[data-ptg]");if(!n)return;const r=n.dataset.ptg;o.includes(r)?o=o.filter(m=>m!==r):o=[...o,r].slice(-3),l()},$("#tgPickSave",t).onclick=()=>{o.length||(o=devMode?["Developer","LVL 99"]:[me.accountType==="account"?"Newbie":"Guest Pass"]),me.tags=o.slice(0,3),t.close(),persistProfileChanges("Tags updated")}}function openFieldEditorModal(i,c,s){const o=modal(i,`${c}<button type="button" class="btn gold full" id="feSave" style="margin-top:12px">Save</button>`,"wp-mini-edit");return $("#feSave",o).onclick=()=>{s(o)!==!1&&(o.close(),bumpStat("profile_save"),persistProfileChanges(i+" updated"))},o}function openEditProfileModal(i,c){typeof evaluateAchievementTitles=="function"&&evaluateAchievementTitles();const s=typeof ACHIEVEMENT_TITLES<"u"?ACHIEVEMENT_TITLES:[],o=Array.isArray(me.unlockedTitles)?me.unlockedTitles:[],t=labelForPair(c,me.frame,"Plain"),l=labelForPair(i,me.banner,"Aurora"),a=typeof GLOSSY_SVG<"u"?GLOSSY_SVG:null,n=String(me.gender||"").toLowerCase(),r=n==="male"?"Male":n==="female"?"Female":"Set",m=typeof getRegionFlag=="function"?getRegionFlag(me.region||"India"):"\u{1F1EE}\u{1F1F3}",w=me.region||"India",y=String(uid||"").slice(-8),k=a?`${a.badge("gold_star")}${a.badge("mic_pro")}${a.badge("crown_vip")}`:"\u2605\u2605\u2605",d=modal("Edit Profile",`
    <div class="wp-edit-group">
      <button type="button" class="wp-edit-row" id="erAvatar">
        <span class="wp-er-lbl">Avatar</span>
        <span class="wp-er-val">${av(me,36)}<i class="wp-chev">\u203A</i></span>
      </button>
      <button type="button" class="wp-edit-row" id="erName">
        <span class="wp-er-lbl">Nickname</span>
        <span class="wp-er-val"><em>${esc(me.name)}</em><i class="wp-chev">\u203A</i></span>
      </button>
      <button type="button" class="wp-edit-row" id="erUid">
        <span class="wp-er-lbl">User ID</span>
        <span class="wp-er-val"><em>${esc(y)}</em><i class="wp-chev">\u29C9</i></span>
      </button>
      <button type="button" class="wp-edit-row" id="erFrame">
        <span class="wp-er-lbl">Frame</span>
        <span class="wp-er-val"><em>${esc(t)}</em><i class="wp-chev">\u203A</i></span>
      </button>
      <button type="button" class="wp-edit-row" id="erBanner">
        <span class="wp-er-lbl">Cover</span>
        <span class="wp-er-val"><em>${esc(l)}</em><i class="wp-chev">\u203A</i></span>
      </button>
    </div>

    <div class="wp-edit-group">
      <button type="button" class="wp-edit-row" id="erGender">
        <span class="wp-er-lbl">Gender</span>
        <span class="wp-er-val"><em>${esc(r)}</em><i class="wp-chev">\u203A</i></span>
      </button>
      <button type="button" class="wp-edit-row" id="erBday">
        <span class="wp-er-lbl">Birthday</span>
        <span class="wp-er-val"><em>${esc(me.birthday||"Set")}</em><i class="wp-chev">\u203A</i></span>
      </button>
      <button type="button" class="wp-edit-row" id="erRegion">
        <span class="wp-er-lbl">Region</span>
        <span class="wp-er-val"><em>${m} ${esc(w)}</em><i class="wp-chev">\u203A</i></span>
      </button>
      <button type="button" class="wp-edit-row" id="erBio">
        <span class="wp-er-lbl">Signature</span>
        <span class="wp-er-val"><em class="wp-er-trunc">${esc(me.bio||"Add")}</em><i class="wp-chev">\u203A</i></span>
      </button>
    </div>

    <div class="wp-edit-group">
      <button type="button" class="wp-edit-row" id="erTitle">
        <span class="wp-er-lbl">Title</span>
        <span class="wp-er-val"><em>${esc(me.title||"None")}</em><i class="wp-chev">\u203A</i></span>
      </button>
      <button type="button" class="wp-edit-row" id="erBadge">
        <span class="wp-er-lbl">Badge</span>
        <span class="wp-er-val"><span class="wp-er-badges">${k}</span><i class="wp-chev">\u203A</i></span>
      </button>
      <div class="wp-edit-row static">
        <span class="wp-er-lbl">Level</span>
        <span class="wp-er-val"><em>Lv.${fmtNum(calcLevel(me.exp),MAX_LEVEL)}</em></span>
      </div>
    </div>
  `,"wp-edit-sheet"),v=()=>{d.close(),openEditProfileModal(i,c)};$("#erAvatar",d).onclick=()=>{d.close(),openAvatarPicker()},$("#erFrame",d).onclick=()=>{d.close(),openFramePicker(c)},$("#erBanner",d).onclick=()=>{d.close(),openBannerPicker(i)},$("#erUid",d).onclick=()=>{typeof copyTextClean=="function"&&copyTextClean(uid,"UID")},$("#erBadge",d).onclick=()=>{d.close(),openTagPicker()},$("#erName",d).onclick=()=>{openFieldEditorModal("Nickname",`<input id="feIn" maxlength="24" value="${esc(me.name)}" placeholder="Nickname">`,f=>{me.name=$("#feIn",f).value.trim()||"Player "+uid.slice(-4),setTimeout(v,40)})},$("#erGender",d).onclick=()=>{openFieldEditorModal("Gender",`
      <select id="feGen">
        <option value="" ${me.gender?"":"selected"}>Hidden</option>
        <option value="male" ${me.gender==="male"?"selected":""}>\u2642 Male</option>
        <option value="female" ${me.gender==="female"?"selected":""}>\u2640 Female</option>
      </select>
    `,f=>{me.gender=$("#feGen",f).value||"",setTimeout(v,40)})},$("#erBday",d).onclick=()=>{openFieldEditorModal("Birthday",`<input id="feBd" type="date" value="${esc((me.birthday||"").replace(/\//g,"-"))}">`,f=>{const u=$("#feBd",f).value||"";me.birthday=u?u.replace(/-/g,"/"):"",setTimeout(v,40)})},$("#erRegion",d).onclick=()=>{openFieldEditorModal("Region",`
      <select id="feReg">${(typeof REGION_OPTIONS<"u"?REGION_OPTIONS:[{code:"India",flag:"\u{1F1EE}\u{1F1F3}"},{code:"Global",flag:"\u{1F310}"}]).map(u=>`<option value="${esc(u.code)}" ${(me.region||"India")===u.code?"selected":""}>${u.flag} ${esc(u.code)}</option>`).join("")}</select>
    `,u=>{me.region=$("#feReg",u).value||"India",setTimeout(v,40)})},$("#erBio",d).onclick=()=>{openFieldEditorModal("Signature",`<textarea id="feBio" maxlength="120" placeholder="Short signature...">${esc(me.bio||"")}</textarea>`,f=>{me.bio=$("#feBio",f).value.trim(),setTimeout(v,40)})},$("#erTitle",d).onclick=()=>{openFieldEditorModal("Title",`
      <select id="feTit">
        <option value="">None</option>
        ${s.map(f=>{const u=f.name||f.id,b=devMode||o.includes(f.id);return`<option value="${esc(u)}" ${me.title===u?"selected":""} ${b?"":"disabled"}>${esc(u)}${b?"":" (Locked)"}</option>`}).join("")}
      </select>
    `,f=>{me.title=$("#feTit",f).value||"",setTimeout(v,40)})}}function openPostMomentModal(){const i=typeof ProfileLayoutRules<"u"&&Array.isArray(ProfileLayoutRules.MOMENT_MOODS)?ProfileLayoutRules.MOMENT_MOODS:[{id:"vibe",icon:"\u2728",label:"Daily Vibe"},{id:"win",icon:"\u{1F3C6}",label:"Big Win"},{id:"party",icon:"\u{1F3A4}",label:"Voice Room"},{id:"music",icon:"\u{1F3B5}",label:"Music"},{id:"love",icon:"\u{1F496}",label:"Duo Mood"}];let c=i[0].id;const s=modal("Post a Moment",`
    <div class="pf-moment-composer" data-testid="pf-moment-modal">
      <div class="pf-mood-row" role="group" aria-label="Moment Mood">
        ${i.map((l,a)=>`<button type="button" class="pf-mood-btn ${a===0?"on":""}" data-pick-mood="${esc(l.id)}">${esc(l.icon)} ${esc(l.label)}</button>`).join("")}
      </div>
      <label for="pfMomentInput" style="display:block;margin:10px 0 6px;font-size:12px;font-weight:700;color:var(--mu)">Share a status, win, or daily highlight (max 160 chars)</label>
      <textarea id="pfMomentInput" data-testid="pf-moment-input" maxlength="160" rows="3" placeholder="Just won a close match or vibing in Voice Room..."></textarea>
      <div class="pf-moment-comp-foot">
        <small id="pfMomentCharCount">0 / 160</small>
        <button type="button" class="btn gold sm" id="pfMomentSubmitBtn" data-testid="pf-moment-submit">Post Moment</button>
      </div>
    </div>
  `),o=$("#pfMomentInput",s),t=$("#pfMomentCharCount",s);o&&t&&(o.oninput=()=>{t.textContent=`${o.value.trim().length} / 160`}),$$("[data-pick-mood]",s).forEach(l=>{l.onclick=()=>{c=l.dataset.pickMood||"vibe",$$("[data-pick-mood]",s).forEach(a=>a.classList.toggle("on",a===l))}}),$("#pfMomentSubmitBtn",s).onclick=()=>{const l=(o?.value||"").trim();if(!l)return toast("Write a short moment before posting.");if(typeof ProfileLayoutRules<"u"&&typeof ProfileLayoutRules.addProfileMoment=="function"){const a=ProfileLayoutRules.addProfileMoment(me.moments,{text:l,mood:c,now:Date.now()});if(!a.ok)return toast(a.error||"Write a short moment first");me.moments=a.moments}else{const a=Array.isArray(me.moments)?me.moments:[];me.moments=[{id:"mom_"+Date.now().toString(36),text:l.slice(0,160),mood:c,moodIcon:"\u2728",moodLabel:"Daily Vibe",ts:Date.now(),likedBy:[],likes:0},...a].slice(0,12)}s.close(),persistProfileChanges("Moment posted!")}}function buildProfile(){cleanExpiredUnlocks(),refreshDevMode(),typeof evaluateAchievementTitles=="function"&&evaluateAchievementTitles();const i=getInviteCode(),c=new Set(me.activeDays||[]).size,s=typeof FX_USER_LISTS<"u"?FX_USER_LISTS:{},o=mergePairs(typeof USER_FRAMES<"u"?USER_FRAMES:[],s.frame),t=mergePairs(typeof BANNERS<"u"?BANNERS:[],s.banner),l=mergePairs(typeof TEXTS<"u"?TEXTS:[],s.text),a=mergePairs(typeof MSGS<"u"?MSGS:[],s.msg),n=labelForPair(o,me.frame,"Plain"),r=labelForPair(t,me.banner,"Aurora"),m=labelForPair(l,me.textStyle,"Normal"),w=labelForPair(a,me.msgStyle,"Normal"),y=labelForPair(BIOS,me.bioStyle,"Normal"),k=typeof getActiveVipTier=="function"?getActiveVipTier(me):null,d=typeof reportsList<"u"&&Array.isArray(reportsList)?reportsList.filter(e=>e.status==="open").length:0,v=typeof GLOSSY_SVG<"u"?GLOSSY_SVG:{},f=calcLevel(me.exp),u=Number(me.exp||0)%100,b=typeof getRegionFlag=="function"?getRegionFlag(me.region||"India"):"\u{1F1EE}\u{1F1F3}",S=me.gender==="male"?'<span class="wp-gender m" title="Male">\u2642</span>':me.gender==="female"?'<span class="wp-gender f" title="Female">\u2640</span>':"",M=String(uid||"").slice(-8),A=typeof getGiftWallStatsForUser=="function"?getGiftWallStatsForUser(me):{totalReceivedCount:0,totalCharm:Number(me.charm||0)},x=calcStreak(me.activeDays),I=typeof getActiveRankBadge=="function"?getActiveRankBadge(me):null,_=typeof renderBondsGridHtml=="function"?renderBondsGridHtml(me,!0):"",T=typeof ProfileLayoutRules<"u"&&typeof ProfileLayoutRules.normalizeMoments=="function"?ProfileLayoutRules.normalizeMoments(me.moments):Array.isArray(me.moments)?me.moments:[],N=`
    <section class="wp-section-card pf-card-v2 pf-moments-card" data-testid="pf-moments-card" aria-label="Moments">
      <div class="pf-sec-head">
        <div class="pf-sec-title">
          <b>Moments</b>
          <span class="pf-sec-meta">${T.length}</span>
        </div>
        <button type="button" class="pf-sec-action" id="pfAddMomentBtn" data-testid="pf-add-moment-btn">+ Post</button>
      </div>
      ${T.length?`
        <div class="pf-moments-list">
          ${T.slice(0,3).map(e=>{const p=Array.isArray(e.likedBy)&&e.likedBy.includes(uid),g=typeof ProfileLayoutRules<"u"?ProfileLayoutRules.formatRelativeMomentTime(e.ts):"Just now";return`
              <article class="pf-moment-item" data-moment-id="${esc(e.id)}">
                <div class="pf-moment-top">
                  <span class="pf-moment-mood">${esc(e.moodIcon||"\u2728")} ${esc(e.moodLabel||"Daily Vibe")}</span>
                  <div class="pf-moment-tools">
                    <span class="pf-moment-time">${esc(g)}</span>
                    <button type="button" class="pf-moment-btn ${p?"liked":""}" data-like-moment="${esc(e.id)}" aria-label="Like moment">${p?"\u2764\uFE0F":"\u{1F90D}"} ${fmtNum(e.likes||0)}</button>
                    <button type="button" class="pf-moment-btn del" data-del-moment="${esc(e.id)}" aria-label="Delete moment">\u2715</button>
                  </div>
                </div>
                <p class="pf-moment-text">${esc(e.text)}</p>
              </article>
            `}).join("")}
        </div>
      `:`
        <div class="pf-empty-row">
          <div class="pf-empty-copy">
            <b>Share your first moment</b>
            <small>Post match highlights, daily moods, or voice room memories.</small>
          </div>
          <button type="button" class="btn ghost sm" id="pfEmptyMomentBtn">Write</button>
        </div>
      `}
    </section>
  `,D=`
    <section class="wp-section-card pf-card-v2 pf-sig-card" data-testid="pf-signature-card" aria-label="Signature">
      <div class="pf-sec-head">
        <div class="pf-sec-title"><b>Signature</b></div>
        <button type="button" class="pf-sec-action" id="pfEditSigBtn" data-testid="pf-edit-sig-btn">Edit \u203A</button>
      </div>
      ${me.bio?`<p class="pf-sig-copy ${esc(me.bioStyle||"")}">${esc(me.bio)}</p>`:'<p class="pf-sig-copy is-empty">Add a short bio or signature so friends recognize your vibe.</p>'}
    </section>
  `,R=typeof ProfileLayoutRules<"u"?ProfileLayoutRules.resolveProfileGuardSummary(me,typeof partyRooms<"u"?partyRooms:[]):{hasOwnedRoom:!!(me.ownedRoom&&me.ownedRoom.unlocked),ownedRoomTitle:me.ownedRoom?.title||"",myRoomGuards:[],guardingRooms:[],totalCount:0},V=`
    <section class="wp-section-card pf-card-v2 pf-guard-card" data-testid="pf-guard-card" aria-label="Room Guard">
      <div class="pf-sec-head">
        <div class="pf-sec-title">
          <b>Guard</b>
          <span class="pf-sec-meta">${R.myRoomGuards.length} Guardians${R.guardingRooms.length?` \xB7 Guarding ${R.guardingRooms.length}`:""}</span>
        </div>
        <button type="button" class="pf-sec-action" id="pfGuardActionBtn">${R.hasOwnedRoom?"Manage \u203A":"Rooms \u203A"}</button>
      </div>
      ${R.myRoomGuards.length?`
        <div class="pf-guard-avatars">
          ${R.myRoomGuards.slice(0,6).map(e=>`
            <button type="button" class="pf-guard-chip" data-prof-link="${esc(e.uid)}">
              ${av({avatar:e.avatar||"av_b1",frame:e.frame||"none"},34)}
              <small>${esc(e.name)}</small>
            </button>
          `).join("")}
        </div>
      `:`
        <div class="pf-empty-row compact">
          <div class="pf-empty-copy">
            <b>${R.hasOwnedRoom?"No room guards yet":"Become a Room Guard"}</b>
            <small>${R.hasOwnedRoom?"Loyal room supporters appear here with their shield badge.":"Support a host\u2019s Voice Room to earn a Guardian shield badge."}</small>
          </div>
        </div>
      `}
    </section>
  `,P=typeof ProfileLayoutRules<"u"?ProfileLayoutRules.resolveProfileFamilySummary(me,typeof clansList<"u"?clansList:[]):{hasClan:!!me.clanTag,tag:me.clanTag||"",name:me.clanTag?`${me.clanTag} Family`:"",emblem:"\u{1F6E1}\uFE0F",weeklyGlory:0,memberCount:1,isLeader:!1},O=`
    <section class="wp-section-card pf-card-v2 pf-family-card" data-testid="pf-family-card" aria-label="Family and Clan">
      <div class="pf-sec-head">
        <div class="pf-sec-title">
          <b>Family / Clan</b>
          ${P.hasClan?`<span class="pf-sec-meta">[${esc(P.tag)}]</span>`:""}
        </div>
        <button type="button" class="pf-sec-action" id="pfFamilyActionBtn">${P.hasClan?"View Clan \u203A":"Join / Create \u203A"}</button>
      </div>
      ${P.hasClan?`
        <div class="pf-fam-row">
          <div class="pf-fam-emblem" aria-hidden="true">${esc(P.emblem)}</div>
          <div class="pf-fam-copy">
            <b>${esc(P.name)}${P.isLeader?" \xB7 Leader":""}</b>
            <small>${fmtNum(P.memberCount)} Members \xB7 ${fmtNum(P.weeklyGlory)} Weekly Glory</small>
          </div>
        </div>
      `:`
        <div class="pf-empty-row compact">
          <div class="pf-empty-copy">
            <b>No Family / Clan joined yet</b>
            <small>Team up with friends to climb the Weekly Clan Wars leaderboard.</small>
          </div>
        </div>
      `}
    </section>
  `,E=(Array.isArray(me.visitors)?me.visitors:[]).slice(0,10),H=`
    <section class="wp-section-card pf-card-v2 pf-visitors-card" data-testid="pf-visitors-card" aria-label="Profile Visitors">
      <div class="pf-sec-head">
        <div class="pf-sec-title"><b>Visitors</b><span class="pf-sec-meta">${E.length}</span></div>
        <span class="pf-sec-stat">\u2764\uFE0F ${fmtNum(me.likesCount||0)} Likes</span>
      </div>
      ${E.length?`<div class="visitors-row" style="margin-top:10px">
        ${E.map(e=>`<button type="button" class="visitor-chip" data-prof-link="${esc(e.uid)}">
          ${av({avatar:e.avatar||"av_b1",frame:e.frame||"none"},34)}
          <small>${esc(e.name||"Player")}</small>
        </button>`).join("")}
      </div>`:'<div class="pf-empty-note">No profile visitors yet.</div>'}
    </section>
  `,W=(typeof isDevSession=="function"?isDevSession():devMode)?`
    <div class="card pf-dev-wallet">
      <div class="row" style="justify-content:space-between">
        <b style="color:var(--gold)">Developer Control Center</b>
        <span class="p-tag p-tag-dev-sig" style="font-size:10px;padding:2px 8px">DEV ONLY</span>
      </div>
      <button type="button" class="btn crimson full" id="devOpenModCenterBtn" style="margin-top:8px">
        \u{1F6E1}\uFE0F Reports &amp; Moderation <span id="devReportBadge" class="mod-badge">${d}</span>
      </button>
      <button type="button" class="btn gold full" id="devAdminCleanupBtn" data-testid="dev-admin-cleanup-btn" style="margin-top:8px">
        \u{1F6E0}\uFE0F Admin Cleanup (Useless IDs &amp; Rooms)
      </button>
      <button type="button" class="btn red full" id="devClearFakeVoiceBtn" style="margin-top:8px">
        \u{1F9F9} Quick Clear Stale Voice Rooms
      </button>
      <div class="row" style="margin-top:8px">
        <input id="devSelfCoin" type="number" placeholder="\xB1 my coins" style="flex:1">
        <button type="button" class="btn sm gold" id="devSelfApply">Apply</button>
      </div>
      <button type="button" class="btn ghost full" id="devSelfReset" style="margin-top:8px">${UI_SVG.reset} Reset Coins / EXP</button>
      <div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--bd)">
        <input id="devPmSearch" type="text" placeholder="Search player name or UID..." autocomplete="off">
        <div class="dev-pm-list" id="devPmList"></div>
      </div>
    </div>
  `:"",X=typeof renderProfileOwnedRoomSection=="function"?renderProfileOwnedRoomSection(me):"",j=typeof renderGiftWallCompactStripHtml=="function"?renderGiftWallCompactStripHtml(me,!0):typeof renderGiftWallHtml=="function"?renderGiftWallHtml(me,!0):"",G=!!me.posterUrl,q=G?`style="background-image:linear-gradient(180deg,rgba(8,14,32,.14) 0%,rgba(8,14,32,.66) 100%),url('${esc(me.posterUrl)}');background-size:cover;background-position:center"`:"",U=typeof renderInlineCpPartnerPillHtml=="function"?renderInlineCpPartnerPillHtml(me,!0):typeof renderCornerCpPartnerBadgeHtml=="function"?renderCornerCpPartnerBadgeHtml(me,!0):"",z=typeof renderUserCharmBadge=="function"?renderUserCharmBadge(me,22,{interactive:!0}):"",B=typeof getCharmStatusForUser=="function"?getCharmStatusForUser(me):{level:0,currentTier:null,neededForNext:1e3},Q=B.currentTier?`Lv.${B.level} \xB7 ${B.currentTier.title}`:`Lv.0 \xB7 Need ${fmtNum(B.neededForNext)} for Star 1`;if($("#v-profile").innerHTML=`
    <div class="pf-page-shell" data-testid="profile-page-v2">
      <div class="wp-prof-cover bn-box pf-banner-tap v13-prof-hero pf-hero-v2 ${G?"has-custom-poster":""} ${esc(me.banner||"bn-aurora")}" id="pBanner" ${q} data-testid="pf-hero-card">
        <div class="pf-hero-top-row pf-hero-top-clean">
          <div class="wp-prof-cover-acts pf-hero-acts">
            <button type="button" class="wp-cover-pill" id="editProfileBtn">Edit</button>
            <button type="button" class="wp-cover-pill" id="accBtn">${me.accountType==="account"?"Google \u2713":"Sign In"}</button>
            <button type="button" class="wp-cover-pill" id="tapBannerBtn" data-testid="pf-poster-btn">Poster</button>
          </div>
        </div>

        <div class="wp-prof-top pf-hero-main">
          <button type="button" class="pf-av-btn pf-hero-av-slot" id="tapAvatarBtn" aria-label="Change Avatar">
            ${av(me,82)}
            <span class="pf-live-dot" title="Online"></span>
            <span class="pf-av-edit-dot" aria-hidden="true">${UI_SVG.edit}</span>
          </button>
          <div class="wp-prof-id pf-hero-id">
            <div class="wp-prof-name-row">
              <b id="pnamePrev" class="${esc(me.textStyle||"")}">${esc(me.name)}</b>
              ${z}
              <span class="pf-flag">${b}</span>
              ${S}
            </div>
            <div class="wp-prof-sub pf-hero-meta-line">
              <button type="button" class="wp-id-copy" id="pfCopyMyId" data-testid="pf-copy-id">ID ${esc(M)} \u29C9</button>
              <span class="pf-meta-sep" aria-hidden="true">\xB7</span>
              <span>\u2764\uFE0F ${fmtNum(me.likesCount||0)}</span>
              ${me.title?`<span class="pf-meta-sep" aria-hidden="true">\xB7</span><span class="pf-title-inline">${esc(me.title)}</span>`:""}
            </div>
            ${U?`<div class="pf-inline-cp-row" data-testid="pf-inline-cp-row">${U}</div>`:""}
            <div class="wp-prof-pills pf-hero-badges">
              ${k?`<span class="wp-pill vip">\u{1F451} ${esc(k.toUpperCase())}</span>`:`<span class="wp-pill rank">Lv.${fmtNum(f,MAX_LEVEL)}</span>`}
              ${I?`<span class="wp-pill gold">${esc(I.badge)}</span>`:""}
              ${me.clanTag?`<span class="wp-pill clan">[${esc(me.clanTag)}]</span>`:""}
            </div>
            <div class="wp-lv-bar pf-lv-bar-v2">
              <span class="pf-lv-lbl">Lv.${fmtNum(f,MAX_LEVEL)}</span>
              <div class="wp-lv-track"><i style="width:${Math.max(8,u)}%"></i></div>
              <small>${u}/100</small>
            </div>
          </div>
        </div>

        <div class="pf-hero-tags-wrap">${renderTags(me.tags,me)}</div>

        <div class="v13-stats-strip pf-stats-v2 cols-5" data-testid="pf-stats-strip" aria-label="Profile Quick Stats">
          <button type="button" class="v13-st-cell is-interactive" id="pfStatLevelBtn" data-testid="pf-stat-level-btn" aria-label="Open Active Levels"><b>Lv.${fmtNum(f,MAX_LEVEL)}</b><small>Level \u203A</small></button>
          <div class="v13-st-cell gold"><b class="coinval">${fmtNum(me.coins)}</b><small>Coins</small></div>
          <button type="button" class="v13-st-cell charm is-interactive" id="pfStatCharmBtn" data-testid="pf-stat-charm-btn" aria-label="Open Charm Levels"><b>${fmtNum(A.totalCharm||me.charm||0)}</b><small>Charm \u203A</small></button>
          <div class="v13-st-cell"><b>${fmtNum(A.totalReceivedCount||0)}</b><small>Gifts</small></div>
          <div class="v13-st-cell streak"><b>${x}d</b><small>Streak</small></div>
        </div>
      </div>

      <div class="wp-me-shortcuts pf-shortcuts-v2" aria-label="Quick Shortcuts">
        <button type="button" class="wp-sc-btn" id="scVipBtn">
          <span>${v.vip||"\u{1F48E}"}</span>
          <b>VIP</b>
        </button>
        <button type="button" class="wp-sc-btn" id="scShopBtn">
          <span>${v.shop||"\u{1F6CD}\uFE0F"}</span>
          <b>Store</b>
        </button>
        <button type="button" class="wp-sc-btn" id="pfSpinBtn">
          <span>${v.spin||"\u{1F3A1}"}</span>
          <b>Spin</b>
        </button>
        <button type="button" class="wp-sc-btn" id="pfClanBtn">
          <span>${v.clans||"\u{1F6E1}\uFE0F"}</span>
          <b>Clans</b>
        </button>
      </div>

      <div class="pf-sections-grid">
        <div class="pf-col-main">
          ${N}
          ${j}
          ${D}
          ${_}
        </div>
        <div class="pf-col-side">
          ${V}
          ${X}
          ${O}
          ${H}
          ${W}

          <div class="wp-edit-group pf-settings-group" aria-label="Profile Settings">
            <div class="pf-settings-head">Customization &amp; Settings</div>
            <button type="button" class="wp-edit-row" id="pfCharmLevelsRow" data-testid="pf-charm-levels-row">
              <span class="wp-er-lbl">Charm &amp; Active Levels</span>
              <span class="wp-er-val"><em>${esc(Q)}</em><i class="wp-chev">\u203A</i></span>
            </button>
            <button type="button" class="wp-edit-row" id="pickEditRow">
              <span class="wp-er-lbl">Edit Profile</span>
              <span class="wp-er-val"><em>Name, Gender, Region</em><i class="wp-chev">\u203A</i></span>
            </button>
            <button type="button" class="wp-edit-row" id="pickAvatarRow">
              <span class="wp-er-lbl">Avatar &amp; Photo</span>
              <span class="wp-er-val"><em>Upload / Presets</em><i class="wp-chev">\u203A</i></span>
            </button>
            <button type="button" class="wp-edit-row" id="pickFrameRow">
              <span class="wp-er-lbl">Avatar Frame</span>
              <span class="wp-er-val"><em>${esc(n)}</em><i class="wp-chev">\u203A</i></span>
            </button>
            <button type="button" class="wp-edit-row" id="pickBannerRow">
              <span class="wp-er-lbl">Profile Poster &amp; Cover</span>
              <span class="wp-er-val"><em>${me.posterUrl?"Custom Poster":esc(r)}</em><i class="wp-chev">\u203A</i></span>
            </button>
            <button type="button" class="wp-edit-row" id="pickTextRow">
              <span class="wp-er-lbl">Name Glow</span>
              <span class="wp-er-val"><em>${esc(m)}</em><i class="wp-chev">\u203A</i></span>
            </button>
            <button type="button" class="wp-edit-row" id="pickMsgRow">
              <span class="wp-er-lbl">Chat Glow</span>
              <span class="wp-er-val"><em>${esc(w)}</em><i class="wp-chev">\u203A</i></span>
            </button>
            <button type="button" class="wp-edit-row" id="pickBioRow">
              <span class="wp-er-lbl">Signature Glow</span>
              <span class="wp-er-val"><em>${esc(y)}</em><i class="wp-chev">\u203A</i></span>
            </button>
            <button type="button" class="wp-edit-row" id="pickTagsRow">
              <span class="wp-er-lbl">Badges &amp; Tags</span>
              <span class="wp-er-val"><em>${esc((me.tags||[]).slice(0,2).join(" \xB7 "))}</em><i class="wp-chev">\u203A</i></span>
            </button>
            <button type="button" class="wp-edit-row" id="pfInviteRow">
              <span class="wp-er-lbl">Share / Invite &amp; QR</span>
              <span class="wp-er-val"><em style="color:var(--gold)">QR \xB7 +50 \u{1FA99}</em><i class="wp-chev">\u203A</i></span>
            </button>
            <button type="button" class="wp-edit-row" id="pfSfxRow" data-sfx-toggle="1" aria-pressed="${typeof SFX<"u"&&SFX.isMuted()?"true":"false"}">
              <span class="wp-er-lbl">Sound FX</span>
              <span class="wp-er-val"><em data-sfx-label>${typeof SFX<"u"&&SFX.isMuted()?"Off":"On"}</em><i class="wp-chev">\u203A</i></span>
            </button>
            <button type="button" class="wp-edit-row" id="pfVoiceToneRow" aria-label="Switch AI Voice Chat Tone">
              <span class="wp-er-lbl">AI Quick Voice Tone</span>
              <span class="wp-er-val"><em data-voice-tone-label>${typeof QuickVoice<"u"&&QuickVoice.getTone()==="male"?"Male":"Female"}</em><i class="wp-chev">\u203A</i></span>
            </button>
            <button type="button" class="wp-edit-row" id="pfInstallRow" ${typeof PWA<"u"&&PWA.isStandalone()?"hidden":""}>
              <span class="wp-er-lbl">Install App</span>
              <span class="wp-er-val"><em data-pwa-sub>PWA</em><i class="wp-chev">\u203A</i></span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `,updateHud(),typeof SFX<"u"&&SFX.syncButtons(),typeof PWA<"u"&&PWA.syncUI(),typeof bindGiftWallCompactStrip=="function"?bindGiftWallCompactStrip($("#v-profile"),me,!0,()=>buildProfile()):typeof bindGiftWallEvents=="function"&&bindGiftWallEvents($("#v-profile"),me,!0),$("#accBtn").onclick=e=>{e.stopPropagation(),openAuthModal()},$("#editProfileBtn")&&($("#editProfileBtn").onclick=e=>{e.stopPropagation(),openEditProfileModal(t,o)}),$("#pickEditRow")&&($("#pickEditRow").onclick=()=>openEditProfileModal(t,o)),$("#pfCopyMyId")&&($("#pfCopyMyId").onclick=e=>{e.stopPropagation(),typeof copyTextClean=="function"&&copyTextClean(uid,"UID")}),$("#scVipBtn")&&($("#scVipBtn").onclick=()=>showTab("store")),$("#scShopBtn")&&($("#scShopBtn").onclick=()=>showTab("store")),$("#pfClanBtn")&&($("#pfClanBtn").onclick=()=>{typeof openClansModal=="function"&&openClansModal()}),$("#pfFamilyActionBtn")&&($("#pfFamilyActionBtn").onclick=()=>{typeof openClansModal=="function"&&openClansModal()}),$("#pfSpinBtn")&&($("#pfSpinBtn").onclick=()=>{typeof openLuckySpinModal=="function"&&openLuckySpinModal()}),$("#pfOwnedEnterBtn")&&($("#pfOwnedEnterBtn").onclick=()=>{typeof openMyOwnedPartyRoom=="function"&&openMyOwnedPartyRoom()}),$("#pfOwnedManageBtn")&&($("#pfOwnedManageBtn").onclick=()=>{typeof openMyOwnedRoomSettings=="function"&&openMyOwnedRoomSettings()}),$("#pfOwnedUnlockBtn")&&($("#pfOwnedUnlockBtn").onclick=()=>{typeof openAdvancedRoomUnlockModal=="function"&&openAdvancedRoomUnlockModal()}),$("#pfGuardActionBtn")&&($("#pfGuardActionBtn").onclick=()=>{R.hasOwnedRoom&&typeof openMyOwnedPartyRoom=="function"?openMyOwnedPartyRoom():showTab("tools")}),$("#pfAddMomentBtn")&&($("#pfAddMomentBtn").onclick=()=>openPostMomentModal()),$("#pfEmptyMomentBtn")&&($("#pfEmptyMomentBtn").onclick=()=>openPostMomentModal()),$("#pfEditSigBtn")&&($("#pfEditSigBtn").onclick=()=>{openFieldEditorModal("Signature",`<textarea id="feBio" maxlength="120" placeholder="Short signature...">${esc(me.bio||"")}</textarea>`,e=>{me.bio=$("#feBio",e).value.trim()})}),$$("[data-like-moment]",$("#v-profile")).forEach(e=>{e.onclick=p=>{p.stopPropagation();const g=e.dataset.likeMoment;if(typeof ProfileLayoutRules<"u"&&typeof ProfileLayoutRules.toggleMomentLike=="function"){const C=ProfileLayoutRules.toggleMomentLike(me.moments,g,uid);C.changed&&(me.moments=C.moments,persistProfileChanges())}}}),$$("[data-del-moment]",$("#v-profile")).forEach(e=>{e.onclick=p=>{p.stopPropagation();const g=e.dataset.delMoment;typeof ProfileLayoutRules<"u"&&typeof ProfileLayoutRules.removeProfileMoment=="function"?me.moments=ProfileLayoutRules.removeProfileMoment(me.moments,g):me.moments=(me.moments||[]).filter(C=>C.id!==g),persistProfileChanges("Moment removed")}}),$("#pfInviteRow")&&($("#pfInviteRow").onclick=()=>{typeof openReferShareModal=="function"&&openReferShareModal()}),$("#pfStatCharmBtn")&&($("#pfStatCharmBtn").onclick=e=>{e.stopPropagation(),typeof openCharmLevelsModal=="function"&&openCharmLevelsModal(me,"charm")}),$("#pfStatLevelBtn")&&($("#pfStatLevelBtn").onclick=e=>{e.stopPropagation(),typeof openCharmLevelsModal=="function"&&openCharmLevelsModal(me,"active")}),$("#pfCharmLevelsRow")&&($("#pfCharmLevelsRow").onclick=()=>{typeof openCharmLevelsModal=="function"&&openCharmLevelsModal(me,"charm")}),$$("[data-open-charm-levels]",$("#v-profile")).forEach(e=>{e.onclick=p=>{p.stopPropagation(),typeof openCharmLevelsModal=="function"&&openCharmLevelsModal(me,"charm")}}),$("#pfStatCharmBtn")&&($("#pfStatCharmBtn").onclick=e=>{e.stopPropagation(),typeof openCharmLevelsModal=="function"&&openCharmLevelsModal(me,"charm")}),$("#pfStatLevelBtn")&&($("#pfStatLevelBtn").onclick=e=>{e.stopPropagation(),typeof openCharmLevelsModal=="function"&&openCharmLevelsModal(me,"active")}),$("#pfCharmLevelsRow")&&($("#pfCharmLevelsRow").onclick=()=>{typeof openCharmLevelsModal=="function"&&openCharmLevelsModal(me,"charm")}),$$("[data-open-charm-levels]",$("#v-profile")).forEach(e=>{e.onclick=p=>{p.stopPropagation(),typeof openCharmLevelsModal=="function"&&openCharmLevelsModal(me,"charm")}}),$$("[data-open-couple-home]",$("#v-profile")).forEach(e=>{e.onclick=p=>{p.stopPropagation(),typeof openCoupleHomeModal=="function"&&openCoupleHomeModal(me)}}),$$("[data-open-bonds]",$("#v-profile")).forEach(e=>{e.onclick=p=>{p.stopPropagation(),typeof openBondsShowcaseModal=="function"&&openBondsShowcaseModal(me)}}),$$("[data-open-ring-bag]",$("#v-profile")).forEach(e=>{e.onclick=p=>{p.stopPropagation(),typeof openRingInventoryModal=="function"&&openRingInventoryModal()}}),$$("[data-open-wedding-store]",$("#v-profile")).forEach(e=>{e.onclick=p=>{p.stopPropagation(),typeof openWeddingRingsStore=="function"?openWeddingRingsStore():showTab("store")}}),$$("[data-unlock-bond]",$("#v-profile")).forEach(e=>{e.onclick=p=>{p.stopPropagation();const g=e.dataset.bondGift||"g_ring_royal";typeof openGiftSendModal=="function"&&openGiftSendModal("",{allowPickPlayer:!0,preselectFilter:"rings",preselectGiftId:g})}}),$$("[data-unbind-slot]",$("#v-profile")).forEach(e=>{e.onclick=p=>{p.stopPropagation();const g=e.dataset.unbindSlot;typeof unbindMyBondSlot=="function"&&unbindMyBondSlot(g)}}),$$("[data-accept-bond]",$("#v-profile")).forEach(e=>{e.onclick=p=>{p.stopPropagation(),typeof acceptPendingBondProposal=="function"&&acceptPendingBondProposal(e.dataset.acceptBond)}}),$$("[data-decline-bond]",$("#v-profile")).forEach(e=>{e.onclick=p=>{p.stopPropagation(),typeof declinePendingBondProposal=="function"&&declinePendingBondProposal(e.dataset.declineBond)}}),$$("[data-prof-link]",$("#v-profile")).forEach(e=>{e.onclick=p=>{p.stopPropagation(),openPublicProfile(e.dataset.profLink)}}),$("#pfSfxRow")&&($("#pfSfxRow").onclick=()=>{if(typeof SFX<"u"){const e=SFX.toggle();toast(e?"Sound FX muted":"Sound FX enabled")}}),$("#pfVoiceToneRow")&&($("#pfVoiceToneRow").onclick=()=>{if(typeof QuickVoice<"u"){const e=QuickVoice.toggleTone();toast(`AI Voice Tone set to ${e==="male"?"Male":"Female"}`)}}),$("#pfInstallRow")&&($("#pfInstallRow").onclick=()=>{typeof PWA<"u"&&PWA.triggerInstall()}),$("#pBanner").onclick=e=>{e.target.closest("button")||openBannerPicker(t)},$("#tapBannerBtn").onclick=e=>{e.stopPropagation(),openBannerPicker(t)},$("#tapAvatarBtn").onclick=e=>{e.stopPropagation(),openAvatarPicker()},$("#pickBannerRow").onclick=()=>openBannerPicker(t),$("#pickAvatarRow").onclick=()=>openAvatarPicker(),$("#pickFrameRow").onclick=()=>openFramePicker(o),$("#pickTextRow").onclick=()=>openStylePicker("Name Glow",l,me.textStyle,"text:","textStyle","text"),$("#pickMsgRow").onclick=()=>openStylePicker("Chat Glow",a,me.msgStyle,"msg:","msgStyle","msg"),$("#pickBioRow").onclick=()=>openStylePicker("Signature Glow",BIOS,me.bioStyle,"bio:","bioStyle","bio"),$("#pickTagsRow").onclick=()=>openTagPicker(),(typeof isDevSession=="function"?isDevSession():devMode)&&$("#devSelfApply")){$("#devOpenModCenterBtn")&&($("#devOpenModCenterBtn").onclick=()=>{typeof openDevModerationCenter=="function"&&openDevModerationCenter()}),$("#devAdminCleanupBtn")&&($("#devAdminCleanupBtn").onclick=()=>{typeof openDevAdminCleanupModal=="function"&&openDevAdminCleanupModal()}),$("#devClearFakeVoiceBtn")&&($("#devClearFakeVoiceBtn").onclick=()=>{typeof clearFakeVoiceRooms=="function"&&clearFakeVoiceRooms()}),$("#devSelfApply").onclick=()=>{const p=Math.trunc(+$("#devSelfCoin").value);if(!p)return toast("Enter a valid coin amount");devAdjustUserCoins(uid,p)},$("#devSelfReset").onclick=()=>devResetUserProgress(uid);const e=(p="")=>{const g=$("#devPmList");if(!g)return;const C=String(p||"").trim().toLowerCase(),Y=allUsers().filter(h=>h&&h.uid&&h.uid!==uid).filter(h=>!C||String(h.name||"").toLowerCase().includes(C)||String(h.uid||"").toLowerCase().includes(C)).sort((h,L)=>clampCoins(L.coins)-clampCoins(h.coins)).slice(0,25);g.innerHTML=Y.map(h=>{const L=typeof getGiftWallStatsForUser=="function"?getGiftWallStatsForUser(h):{totalCharm:Number(h.charm||0),totalReceivedCount:0},J=h.banned?'<span style="color:var(--bad);font-weight:800"> \xB7 BANNED</span>':Number(h.mutedUntil||0)>Date.now()?'<span style="color:var(--gold);font-weight:800"> \xB7 MUTED</span>':"";return`<div class="dev-pm-row">
          ${av(h,34)}
          <div class="mid">
            <b>${styledName(h)}${J}</b>
            <div class="dev-pm-stats">
              <span class="dev-pm-coin">\u{1FA99} ${fmtNum(h.coins)}</span>
              <span>\xB7</span>
              <span style="color:#f9a8d4">\u2728 ${fmtNum(L.totalCharm)}</span>
              <span>\xB7</span>
              <span>\u{1F381} ${fmtNum(L.totalReceivedCount)}</span>
            </div>
          </div>
          <button type="button" class="btn sm gold" data-devpm="${esc(h.uid)}">Manage</button>
        </div>`}).join("")||'<div class="mp-empty">No other players found.</div>'};e(),$("#devPmSearch")&&($("#devPmSearch").oninput=p=>e(p.target.value)),$("#devPmList")&&($("#devPmList").onclick=p=>{const g=p.target.closest("[data-devpm]");g&&g.dataset.devpm&&openPublicProfile(g.dataset.devpm)})}}function checkReferralPayout(){!online||me.accountType!=="account"||!me.referredBy||me.referralRewardClaimed||new Set(me.activeDays).size>=3&&(me.referralRewardClaimed=!0,saveMe(),dbOp(()=>F.setDoc(F.doc(db,"referrals",uid),{uid,code:me.referredBy,paid:!1,ts:Date.now()})))}$("#banLogin").onclick=openAuthModal;