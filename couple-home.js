"use strict";(function(){const x=()=>typeof window<"u"&&window.CoupleHomeRules?window.CoupleHomeRules:null;function I(n){const s=Number(n||0);if(!s)return"";const e=Math.max(0,Date.now()-s);return e<6e4?"Just now":e<36e5?`${Math.floor(e/6e4)}m ago`:e<864e5?`${Math.floor(e/36e5)}h ago`:`${Math.floor(e/864e5)}d ago`}function b(n,s,e){const a=Math.max(14,Number(s||46)),o=n||"diamond";return typeof RingArt<"u"&&typeof RingArt.renderRingSvg=="function"?RingArt.renderRingSvg(o,a,{plate:e===!0}):`<span style="font-size:${Math.round(a*.65)}px;line-height:1">\u{1F48D}</span>`}function C(){return typeof RingRules<"u"&&typeof RingRules.getAllWeddingRings=="function"?RingRules.getAllWeddingRings():[]}function N(n){return!n||n.uid===uid?me:(typeof allUsers=="function"?allUsers().find(e=>e&&e.uid===n.uid):null)||n}function h(n){const s=N(n),e=x(),a=typeof allUsers=="function"?allUsers():[],o=typeof giftEvents<"u"&&Array.isArray(giftEvents)?giftEvents:[],c=C();return e&&typeof e.resolveCoupleHomeSummary=="function"?{user:s,...e.resolveCoupleHomeSummary(s,a,o,c,Date.now())}:{user:s,hasPartner:!1,bond:null,partner:null,daysTogether:0,loveScore:0,loveLevel:1,blessings:Number(s.coupleBlessings||0),ringsOwnedCount:Array.isArray(s.ownedRings)?s.ownedRings.length:0,totalRingsCollected:Array.isArray(s.ownedRings)?s.ownedRings.length:0,ringItems:[],recentGifts:[]}}function M(n,s){const e=h(n),a=String(e.user&&e.user.uid||uid);if(e.hasPartner&&e.partner){const o=e.user.equippedRing&&typeof RingRules<"u"&&RingRules.getRingById(e.user.equippedRing)||e.ringItems[0]||null,c=b(o||"diamond",15);return`
        <button type="button"
          class="pf-corner-cp-badge pf-inline-cp-badge has-partner"
          data-open-couple-home="${esc(a)}"
          data-testid="pf-corner-cp-badge"
          title="Open My Home &amp; Ring Box with ${esc(e.partner.name||"Partner")}"
          aria-label="Open Couple Home and Ring Box with ${esc(e.partner.name||"Partner")}">
          <span class="pf-cp-av-wrap">
            ${av(e.partner,22)}
            <span class="pf-cp-ring-crest" aria-hidden="true">${c}</span>
          </span>
          <span class="pf-cp-inline-txt">
            <span class="pf-cp-heart" aria-hidden="true">\u{1F49E}</span>
            <b>${esc(e.partner.name||"Partner")}</b>
            <span class="pf-cp-dot" aria-hidden="true">\xB7</span>
            <small class="tabular-nums">${e.daysTogether}d${e.ringsOwnedCount>0?` \xB7 \u{1F48D} ${e.ringsOwnedCount}`:""}</small>
          </span>
          <span class="pf-cp-chev" aria-hidden="true">\u203A</span>
        </button>
      `}return s?`
        <button type="button"
          class="pf-corner-cp-badge pf-inline-cp-badge solo"
          data-open-couple-home="${esc(a)}"
          data-testid="pf-corner-cp-badge"
          title="Open My Home &amp; Ring Box"
          aria-label="Open My Home and Ring Box">
          <span class="pf-cp-solo-ring" aria-hidden="true">${b(e.user.equippedRing||"diamond",17)}</span>
          <span class="pf-cp-inline-txt">
            <b>My Home</b>
            <span class="pf-cp-dot" aria-hidden="true">\xB7</span>
            <small class="tabular-nums">Ring Box ${e.ringsOwnedCount>0?`(${e.ringsOwnedCount})`:""}</small>
          </span>
          <span class="pf-cp-chev" aria-hidden="true">\u203A</span>
        </button>
      `:""}function O(n,s){const e=h(n),a=String(e.user&&e.user.uid||uid);if(e.hasPartner&&e.partner){const o=e.user.equippedRing&&typeof RingRules<"u"&&RingRules.getRingById(e.user.equippedRing)||e.ringItems[0]||null,c=b(o||"diamond",16);return`
        <div class="pf-cp-inline-row">
          <button type="button"
            class="pf-cp-inline-pill has-partner"
            data-open-couple-home="${esc(a)}"
            data-testid="pf-cp-partner-pill"
            title="Open Couple Home &amp; Ring Box with ${esc(e.partner.name||"Partner")}"
            aria-label="Couple partner ${esc(e.partner.name||"Partner")}, ${e.daysTogether} days together, open Couple Home">
            <span class="pf-cp-inline-av" aria-hidden="true">${av(e.partner,20)}</span>
            <span class="pf-cp-inline-heart" aria-hidden="true">\u{1F49E}</span>
            <b class="pf-cp-inline-name">${esc(e.partner.name||"Partner")}</b>
            <span class="pf-cp-inline-sep" aria-hidden="true">\xB7</span>
            <span class="pf-cp-inline-days tabular-nums">${e.daysTogether}d</span>
            <span class="pf-cp-inline-sep" aria-hidden="true">\xB7</span>
            <span class="pf-cp-inline-ring" aria-hidden="true">${c}</span>
            <span class="pf-cp-inline-cnt tabular-nums">${e.ringsOwnedCount}</span>
            <span class="pf-cp-inline-chev" aria-hidden="true">\u203A</span>
          </button>
        </div>
      `}return s?`
        <div class="pf-cp-inline-row">
          <button type="button"
            class="pf-cp-inline-pill solo"
            data-open-couple-home="${esc(a)}"
            data-testid="pf-cp-partner-pill"
            title="Open My Home &amp; Ring Box"
            aria-label="Open My Home and Ring Box">
            <span class="pf-cp-inline-ring" aria-hidden="true">${b(e.user.equippedRing||"diamond",16)}</span>
            <b class="pf-cp-inline-name">My Home</b>
            <span class="pf-cp-inline-sep" aria-hidden="true">\xB7</span>
            <span class="pf-cp-inline-days tabular-nums">Ring Box (${e.ringsOwnedCount})</span>
            <span class="pf-cp-inline-chev" aria-hidden="true">\u203A</span>
          </button>
        </div>
      `:""}function H(n,s,e){if(!n)return!1;const a=typeof GIFT_BY_ID<"u"?GIFT_BY_ID[n]:null,o=typeof RingRules<"u"?RingRules.getRingById(n):null;if(!a&&!o)return toast("Ring not found"),!1;const c=s&&s.uid?String(s.uid):"",t=s&&s.name||"Partner";if(c&&typeof sendLuxuryGift=="function"&&a)return sendLuxuryGift(c,a.id,1,{targetName:t,fromCoupleHome:!0,onSent:()=>{typeof buildProfile=="function"&&buildProfile(),typeof e=="function"&&e()}})?(typeof buildProfile=="function"&&buildProfile(),typeof e=="function"&&e(),!0):!1;const d=Number(o&&o.price||a&&a.price||0);if(d>0&&me.coins<d)return toast(`Need ${fmtNum(d)} coins (You have ${fmtNum(me.coins)})`),!1;if(d>0&&(me.coins=clampCoins(me.coins-d)),me.ownedRings=[...new Set([...Array.isArray(me.ownedRings)?me.ownedRings:[],n])],me.equippedRing=n,typeof BffRules<"u"&&typeof BffRules.addCoupleRingWithPartner=="function"){const l=BffRules.addCoupleRingWithPartner(me.bffState,{ringId:n,partnerUid:c||"solo",partnerName:t,equip:!0,now:Date.now()});l&&l.ok&&(me.bffState=l.state)}return saveMe(),patchUser(uid,base()),updateHud(),online&&db&&F&&dbOp(()=>F.setDoc(userRef(uid),base(),{merge:!0})),typeof buildProfile=="function"&&buildProfile(),toast(`\u{1F48D} Added ${o&&o.name||a&&a.name||"Ring"} to your Ring Box!`),typeof e=="function"&&e(),!0}function S(n,s){const e=s||{},a=C(),o=typeof RingRules<"u"&&RingRules.getRingById(n)||a.find(r=>r&&r.id===n)||typeof GIFT_BY_ID<"u"&&GIFT_BY_ID[n]||null;if(!o)return toast("Ring details unavailable");const c=x(),t=c?c.getRingDetailStats(o):{id:o.id,name:o.name||"Couple Ring",art:o.art||"diamond",rarity:o.rarity||"rare",tier:o.tier||4,price:Number(o.price||0),charm:Number(o.charm||100),protection:120,loveBonus:200,weddingDays:Number(o.weddingDays||7),sourceLabel:"Wedding Boutique",lore:o.note||"A luminous ring kept in your Couple Ring Box."},d=N(e.targetUser||me),l=d.uid===uid,i=h(d),u=i.ringItems.find(r=>r.id===t.id)||null,p=!!u,f=l&&me.equippedRing===t.id,m=l?i.partner:null,R=t.rarity.toUpperCase(),y=`rd-rar-${t.rarity}`,g=modal(t.name,`
      <div class="rd-shell" data-testid="ring-detail-modal" data-ring-id="${esc(t.id)}">
        <div class="rd-stage ${y}">
          <span class="rd-rarity-tag ${y}">${esc(R)}</span>
          ${u?`<span class="rd-owned-pill tabular-nums">Owned \xD7${u.count}</span>`:`<span class="rd-owned-pill locked">${t.price>0?`${fmtNum(t.price)} \u{1FA99}`:esc(t.sourceLabel)}</span>`}
          <div class="rd-art-halo">
            <div class="rd-art-orb">${b(t.art,98)}</div>
          </div>
          <h3 class="rd-name">${esc(t.name)}</h3>
          <div class="rd-source-line">${esc(t.sourceLabel)} \xB7 ${t.weddingDays}d Oath Glow</div>
        </div>

        <div class="rd-stats-grid" data-testid="ring-detail-stats">
          <div class="rd-stat-box charm">
            <small>CHARM</small>
            <b class="tabular-nums">+${fmtNum(t.charm)}</b>
          </div>
          <div class="rd-stat-box shield">
            <small>PROTECTION</small>
            <b class="tabular-nums">+${fmtNum(t.protection)}</b>
          </div>
          <div class="rd-stat-box love">
            <small>LOVE POWER</small>
            <b class="tabular-nums">+${fmtNum(t.loveBonus)}</b>
          </div>
        </div>

        <div class="rd-story-card">
          <small class="rd-story-lbl">RING LORE &amp; OATH</small>
          <p class="rd-story-txt">${esc(t.lore)}</p>
        </div>

        <div class="rd-actions">
          ${l&&p?`<button type="button" class="btn ${f?"ghost":"gold"} full" id="rdEquipBtn" ${f?"disabled":""} data-testid="rd-equip-btn">${f?"\u2713 Equipped on Profile":"\u2728 Equip Ring"}</button>`:""}
          ${l&&m?`<button type="button" class="btn ok full" id="rdGiftPartnerBtn" data-testid="rd-gift-partner-btn">\u{1F48D} ${p?"Buy Another":"Buy &amp; Gift"} to ${esc(m.name)} ${t.price>0?`(${fmtNum(t.price)} \u{1FA99})`:""}</button>`:l?'<button type="button" class="btn ok full" id="rdProposeBtn" data-testid="rd-propose-btn">\u{1F48D} Gift / Pair with Partner</button>':""}
        </div>
      </div>
    `,"rd-detail-sheet"),B=$("#rdEquipBtn",g);B&&(B.onclick=()=>{me.equippedRing=t.id,saveMe(),patchUser(uid,base()),online&&db&&F&&dbOp(()=>F.setDoc(userRef(uid),{equippedRing:me.equippedRing},{merge:!0})),typeof buildProfile=="function"&&buildProfile(),toast(`\u{1F48D} Equipped ${t.name}`),g.close(),typeof e.onUpdated=="function"&&e.onUpdated()});const w=$("#rdGiftPartnerBtn",g);w&&m&&(w.onclick=()=>{H(t.id,m,()=>{typeof e.onUpdated=="function"&&e.onUpdated()})&&g.close()});const v=$("#rdProposeBtn",g);v&&(v.onclick=()=>{g.close(),typeof openGiftSendModal=="function"&&openGiftSendModal("",{allowPickPlayer:!0,preselectFilter:"rings",preselectGiftId:t.id,onSent:()=>{typeof e.onUpdated=="function"&&e.onUpdated()}})})}function G(n,s){const e=C().filter(t=>t&&Number(t.price||0)>0),a=new Set(typeof RingRules<"u"?RingRules.getUserOwnedRingIds(me):me.ownedRings||[]),o=n&&n.name?n.name:"Your Partner",c=modal(`\u{1F48D} Add CP Ring for ${o}`,`
      <div class="ch-picker-shell" data-testid="cp-ring-picker-modal">
        <div class="ch-picker-head">
          <small>Buy &amp; send unlimited CP rings to <b>${esc(o)}</b>. Every ring is saved to your Ring Box &amp; boosts Love score.</small>
          <span class="ch-coin-pill tabular-nums">\u{1FA99} ${fmtNum(me.coins)}</span>
        </div>
        <div class="ch-picker-grid">
          ${e.map(t=>{const d=a.has(t.id);return`
              <div class="ch-pick-card ${d?"owned":""}" data-pick-ring="${esc(t.id)}" data-testid="cp-pick-ring-${esc(t.id)}">
                <button type="button" class="ch-pick-info-btn" data-inspect-ring="${esc(t.id)}" title="Ring Details">
                  <div class="ch-pick-art">${b(t.art,42)}</div>
                  <b class="ch-pick-name">${esc(t.name)}</b>
                  <small class="ch-pick-charm tabular-nums">+${fmtNum(t.charm)} Charm</small>
                </button>
                <button type="button" class="btn sm ${d?"ghost":"gold"} full ch-pick-buy-btn" data-buy-cp-ring="${esc(t.id)}" data-testid="cp-buy-ring-${esc(t.id)}">
                  ${d?"Add +1":"Gift"} \xB7 ${fmtNum(t.price)} \u{1FA99}
                </button>
              </div>
            `}).join("")}
        </div>
      </div>
    `,"ch-picker-sheet");c.onclick=t=>{const d=t.target.closest("[data-inspect-ring]");if(d){S(d.dataset.inspectRing,{targetUser:me,onUpdated:()=>{typeof s=="function"&&s()}});return}const l=t.target.closest("[data-buy-cp-ring]");if(l){const i=l.dataset.buyCpRing;if(!n||!n.uid){c.close(),typeof openGiftSendModal=="function"&&openGiftSendModal("",{allowPickPlayer:!0,preselectFilter:"rings",preselectGiftId:i,onSent:s});return}H(i,n,()=>{typeof s=="function"&&s()})&&c.close()}}}function q(n,s){let a=(s||{}).initialTab==="gifts"?"gifts":"ringbox";const c=h(n||me).user.uid===uid,t=modal("My Home",'<div id="coupleHomeBody" class="ch-root" data-testid="couple-home-modal"></div>',"ch-home-sheet"),d=()=>{const l=$("#coupleHomeBody",t);if(!l)return;const i=h(n||me),u=i.user,p=i.partner,f=String(u.posterUrl||"").trim(),m=f?`style="background-image:linear-gradient(180deg,rgba(10,16,38,.32) 0%,rgba(10,16,38,.86) 100%),url('${esc(f)}');background-size:cover;background-position:center"`:"",R=typeof today=="function"?today():new Date().toISOString().slice(0,10),y=`ch_bless_${u.uid}_${R}`,g=!!(me.done&&me.done[y]),B=`
        <div class="ch-hero bn-box ${f?"has-poster":esc(u.banner||"bn-royal")}" ${m}>
          <div class="ch-hero-top">
            <span class="ch-space-badge">\u{1F48D} COUPLE RING SPACE</span>
            ${i.hasPartner?`<span class="ch-days-pill tabular-nums" data-testid="ch-days-pill">\u2665 ${i.daysTogether} ${i.daysTogether===1?"day":"days"}</span>`:'<span class="ch-days-pill" data-testid="ch-days-pill">Ring Vault</span>'}
          </div>

          <div class="ch-couple-row">
            <button type="button" class="ch-av-card" data-ch-prof="${esc(u.uid)}" title="View ${esc(u.name||"Profile")}">
              ${av(u,60)}
              <b>${esc(u.name||"Player")}</b>
            </button>

            <div class="ch-crest-mid" aria-hidden="true">
              <div class="ch-crest-ring">${b(u.equippedRing&&typeof RingRules<"u"&&RingRules.getRingById(u.equippedRing)||i.ringItems[0]||"diamond",44)}</div>
              <span class="ch-love-lv-pill tabular-nums" data-testid="ch-love-level">Lv.${i.loveLevel}</span>
            </div>

            ${i.hasPartner&&p?`<button type="button" class="ch-av-card" data-ch-prof="${esc(p.uid)}" title="View ${esc(p.name||"Partner")}">
                  ${av(p,60)}
                  <b>${esc(p.name||"Partner")}</b>
                </button>`:`<button type="button" class="ch-av-card empty" id="chInvitePartnerBtn" title="Pair with a CP Partner">
                  <span class="ch-empty-av">+</span>
                  <b>Pair CP</b>
                </button>`}
          </div>

          <div class="ch-stats-bar" data-testid="ch-stats-bar">
            <div class="ch-stat-cell">
              <small>Love</small>
              <b class="tabular-nums" data-testid="ch-love-score">${fmtNum(i.loveScore)}</b>
            </div>
            <div class="ch-stat-cell">
              <small>Blessing</small>
              <b class="tabular-nums" data-testid="ch-blessing-count">${fmtNum(i.blessings)}</b>
            </div>
            <div class="ch-stat-cell">
              <small>Duration</small>
              <b class="tabular-nums" data-testid="ch-duration-days">${i.hasPartner?`${i.daysTogether}d`:"\u2014"}</b>
            </div>
            <div class="ch-stat-cell act">
              <button type="button" class="ch-bless-btn ${g?"done":""}" id="chBlessBtn" data-testid="ch-bless-btn">
                ${g?"\u2728 Blessed":"\u2728 Bless"}
              </button>
            </div>
          </div>
        </div>
      `,w=`
        <div class="ch-tabs" role="tablist" aria-label="My Home sections">
          <button type="button" role="tab" aria-selected="${a==="ringbox"}" class="ch-tab ${a==="ringbox"?"active":""}" data-ch-tab="ringbox" data-testid="ch-tab-ringbox">
            Ring Box <span class="ch-tab-cnt tabular-nums">${i.ringsOwnedCount}</span>
          </button>
          <button type="button" role="tab" aria-selected="${a==="gifts"}" class="ch-tab ${a==="gifts"?"active":""}" data-ch-tab="gifts" data-testid="ch-tab-gifts">
            Recent gifts <span class="ch-tab-cnt tabular-nums">${i.recentGifts.length}</span>
          </button>
        </div>
      `;let v="";a==="ringbox"?v=`
          <div class="ch-panel" data-testid="ch-ringbox-panel">
            <div class="ch-panel-head">
              <div>
                <b class="tabular-nums" data-testid="ch-rings-owned-count">Rings Owned: ${i.ringsOwnedCount}${i.totalRingsCollected>i.ringsOwnedCount?` (${i.totalRingsCollected} total)`:""}</b>
                <small>Tap any ring to inspect stats &amp; lore</small>
              </div>
              ${c?'<button type="button" class="btn sm gold" id="chBuyRingBtn" data-testid="ch-buy-ring-btn">+ Buy CP Ring</button>':""}
            </div>
            ${i.ringItems.length?`<div class="ch-ring-grid" data-testid="ch-ring-grid">
                  ${i.ringItems.map(r=>`
                    <button type="button" class="ch-ring-tile ${r.equipped?"equipped":""}" data-ch-ring="${esc(r.id)}" data-testid="ch-ring-tile-${esc(r.id)}">
                      ${r.equipped?'<span class="ch-ring-eq">ON</span>':""}
                      ${r.count>1?`<span class="ch-ring-qty tabular-nums">\xD7${r.count}</span>`:""}
                      <div class="ch-ring-svg">${b(r.art,52)}</div>
                      <b class="ch-ring-nm">${esc(r.name)}</b>
                      <small class="ch-ring-meta tabular-nums">\u2728 ${fmtNum(r.charm)}</small>
                    </button>
                  `).join("")}
                </div>`:`<div class="ch-empty">
                  <b>No rings in Ring Box yet</b>
                  <small>Send any Couple Ring to your partner to unlock your shared Ring Box.</small>
                  ${c?'<button type="button" class="btn gold sm" id="chEmptyBuyBtn" style="margin-top:10px">Browse CP Rings</button>':""}
                </div>`}
          </div>
        `:v=`
          <div class="ch-panel" data-testid="ch-gifts-panel">
            <div class="ch-panel-head">
              <div>
                <b>Recent gifts</b>
                <small>${i.hasPartner?`Exchanged with ${esc(p.name)}`:"Your recent received gifts &amp; rings"}</small>
              </div>
              ${c&&p?'<button type="button" class="btn sm ok" id="chSendGiftBtn" data-testid="ch-send-gift-btn">\u{1F381} Send Gift</button>':""}
            </div>
            ${i.recentGifts.length?`<div class="ch-gift-list" data-testid="ch-gift-list">
                  ${i.recentGifts.map(r=>{const P=typeof GIFT_BY_ID<"u"?GIFT_BY_ID[r.giftId]:null,k=typeof RingRules<"u"&&RingRules.isWeddingRing(r.giftId),D=k?b(r.giftId,34):typeof renderGiftIconHtml=="function"&&P?renderGiftIconHtml(P,34):'<span style="font-size:24px">\u{1F381}</span>',T=r.fromUid===u.uid?`${esc(u.name||"You")} \u2192 ${esc(r.toName||p&&p.name||"Partner")}`:`${esc(r.fromName||"Friend")} \u2192 ${esc(u.name||"You")}`;return`
                      <div class="ch-gift-row" ${k?`data-ch-ring="${esc(r.giftId)}"`:""}>
                        <div class="ch-gift-ico">${D}</div>
                        <div class="ch-gift-mid">
                          <b>${esc(r.giftName||P&&P.name||"Gift")}${Number(r.qty||1)>1?` \xD7${Number(r.qty)}`:""}</b>
                          <small>${T}</small>
                        </div>
                        <div class="ch-gift-right">
                          <b class="tabular-nums">+${fmtNum(r.charm||0)} \u2728</b>
                          <small>${esc(I(r.ts))}</small>
                        </div>
                      </div>
                    `}).join("")}
                </div>`:`<div class="ch-empty">
                  <b>No recent gifts yet</b>
                  <small>Send a CP ring or luxury gift to record your couple milestones here.</small>
                </div>`}
          </div>
        `,l.innerHTML=B+w+v};d(),t.onclick=l=>{const i=l.target.closest("[data-ch-tab]");if(i){a=i.dataset.chTab,typeof playSfx=="function"&&playSfx("tap"),d();return}const u=l.target.closest("[data-ch-ring]");if(u&&u.dataset.chRing){S(u.dataset.chRing,{targetUser:n||me,onUpdated:()=>d()});return}const p=l.target.closest("[data-ch-prof]");if(p&&p.dataset.chProf){const f=p.dataset.chProf;t.close(),typeof openPublicProfile=="function"&&openPublicProfile(f);return}if(l.target.closest("#chBlessBtn")){const m=h(n||me).user,R=typeof today=="function"?today():new Date().toISOString().slice(0,10),y=`ch_bless_${m.uid}_${R}`;if(me.done=me.done&&typeof me.done=="object"?me.done:{},me.done[y]){toast("\u2728 Already sent Blessing today!");return}if(me.done[y]=1,m.uid===uid)me.coupleBlessings=Math.max(0,Number(me.coupleBlessings||0))+1,saveMe(),patchUser(uid,{coupleBlessings:me.coupleBlessings}),online&&db&&F&&dbOp(()=>F.setDoc(userRef(uid),{coupleBlessings:me.coupleBlessings},{merge:!0}));else{const g=Math.max(0,Number(m.coupleBlessings||0))+1;patchUser(m.uid,{coupleBlessings:g}),saveMe(),online&&db&&F&&dbOp(()=>F.setDoc(userRef(m.uid),{coupleBlessings:g},{merge:!0}))}typeof playSfx=="function"&&playSfx("coin"),toast("\u2728 Blessing sent! Love score +25"),d();return}if(l.target.closest("#chBuyRingBtn")||l.target.closest("#chEmptyBuyBtn")){const f=h(n||me);G(f.partner,()=>d());return}if(l.target.closest("#chInvitePartnerBtn")){if(!c)return;typeof openGiftSendModal=="function"&&openGiftSendModal("",{allowPickPlayer:!0,preselectFilter:"rings",preselectGiftId:"g_wring_diamond",onSent:()=>d()});return}if(l.target.closest("#chSendGiftBtn")){const f=h(n||me);f.partner&&typeof openGiftSendModal=="function"&&openGiftSendModal(f.partner.uid,{targetName:f.partner.name,onSent:()=>d()})}}}window.renderCornerCpPartnerBadgeHtml=M,window.renderInlineCpPartnerPillHtml=O,window.openCoupleHomeModal=q,window.openRingDetailModal=S,window.openBuyCoupleRingPicker=G})();