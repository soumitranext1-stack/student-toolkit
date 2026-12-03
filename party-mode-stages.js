"use strict";(function(){const g=()=>typeof window<"u"&&window.PartyModeStagesRules?window.PartyModeStagesRules:null;let P="",y="",S=[];function A(t){typeof t=="function"&&S.push(t)}function h(t,e){for(;S.length;){const s=S.pop();try{s()}catch{}}if(t==="video"&&e!=="video"){if(typeof PartyVideoSync<"u"&&typeof PartyVideoSync.destroy=="function")try{PartyVideoSync.destroy()}catch{}const s=document.getElementById("pfsVideoSlot");s&&(s.innerHTML="")}}function I(t,e){h(t,e),y=e||"";const s=document.getElementById("pfsStageSlot");s&&(s.dataset.modeSig="")}function M(t){return`pfs-mode-${g()?g().sanitizeMode(t):String(t||"normal")}`}function q(t,e,s){const a=g()?g().sanitizeMode(t&&t.mode):String(t&&t.mode||"normal"),i=String(s||t&&t.roomTheme||"default").toLowerCase();return i==="gradient"?e:a==="acquaint"?i==="light"?"radial-gradient(circle at 50% 10%, rgba(244, 114, 182, .28), transparent 56%), radial-gradient(circle at 84% 72%, rgba(167, 139, 250, .24), transparent 54%), linear-gradient(180deg, #fae2ec 0%, #f1e6fb 55%, #e2e8fa 100%)":i==="dark"?"radial-gradient(circle at 50% 10%, rgba(244, 114, 182, .22), transparent 54%), radial-gradient(circle at 84% 72%, rgba(167, 139, 250, .16), transparent 52%), linear-gradient(180deg, #160e1d 0%, #191224 55%, #0d0c18 100%)":"radial-gradient(circle at 50% 10%, rgba(244, 114, 182, .26), transparent 56%), radial-gradient(circle at 84% 72%, rgba(167, 139, 250, .22), transparent 54%), linear-gradient(180deg, #241934 0%, #2a1e42 55%, #1a1830 100%)":a==="auction"?i==="light"?"radial-gradient(circle at 50% 8%, rgba(251, 191, 36, .34), transparent 54%), radial-gradient(circle at 18% 44%, rgba(251, 146, 60, .2), transparent 48%), linear-gradient(180deg, #faefd2 0%, #f5e8cc 55%, #e8e6df 100%)":i==="dark"?"radial-gradient(circle at 50% 8%, rgba(245, 158, 11, .22), transparent 52%), linear-gradient(180deg, #171310 0%, #1d1714 55%, #0e0e14 100%)":"radial-gradient(circle at 50% 8%, rgba(245, 158, 11, .26), transparent 54%), radial-gradient(circle at 18% 44%, rgba(251, 146, 60, .18), transparent 48%), linear-gradient(180deg, #251e22 0%, #2c2430 55%, #191926 100%)":a==="games"?i==="light"?"radial-gradient(circle at 50% 10%, rgba(56, 189, 248, .3), transparent 56%), radial-gradient(circle at 86% 68%, rgba(52, 211, 153, .22), transparent 52%), linear-gradient(180deg, #d7ecfc 0%, #e1edfb 55%, #d9f2ea 100%)":i==="dark"?"radial-gradient(circle at 50% 10%, rgba(56, 189, 248, .22), transparent 54%), radial-gradient(circle at 86% 68%, rgba(52, 211, 153, .16), transparent 50%), linear-gradient(180deg, #0c1724 0%, #101e2f 55%, #0b1620 100%)":"radial-gradient(circle at 50% 10%, rgba(56, 189, 248, .28), transparent 56%), radial-gradient(circle at 86% 68%, rgba(52, 211, 153, .2), transparent 52%), linear-gradient(180deg, #13233a 0%, #192f4a 55%, #122634 100%)":e}function O(t){const e=g()?g().sanitizeMode(t.mode):String(t.mode||"normal"),s=typeof window<"u"&&window.PartyRoomRules?window.PartyRoomRules:null,a=typeof window<"u"&&typeof window.resolvePartyUserProfile=="function"?window.resolvePartyUserProfile:null,i=s&&typeof s.getRoomOwnerDisplayInfo=="function"?s.getRoomOwnerDisplayInfo(t,Date.now(),s.DEFAULT_STALE_MS):{uid:t.ownerUid||t.hostUid||"",name:t.ownerName||t.hostName||"",avatar:t.ownerAvatar||"",frame:t.ownerFrame||"none",online:!!(t.seats&&t.seats[0])},d=a?a({uid:i.uid,name:i.name,avatar:i.avatar,frame:i.frame}):i,n=t.seats||{},o=Object.keys(n).sort().map(v=>{const m=n[v],f=a&&m?a(m):m,b=f&&Array.isArray(f.badges)?f.badges.map(w=>w.label).join(","):"";return`${v}:${m?.uid||""}:${m?.muted?1:0}:${m?.speaking?1:0}:${f?.name||m?.name||""}:${f?.avatar||m?.avatar||""}:${f?.frame||m?.frame||"none"}:${b}`}).join("|"),c=(t.lockedSeats||[]).join(","),r=(t.admins||[]).join(",");let p="";e==="acquaint"?p=JSON.stringify(t.acquaintState||{}):e==="auction"?p=JSON.stringify(t.auctionState||{}):e==="games"?p=JSON.stringify(t.gamesStageState||{}):e==="video"&&(p=`${t.mediaPlayMode||""}:${t.youtubeId||""}:${(t.queue||[]).length}`);const u=d&&Array.isArray(d.badges)?d.badges.map(v=>v.label).join(","):"";return`${t.id}::${e}::${t.partnerSeat?1:0}::${t.ownerSideSeat?1:0}::${i.uid}:${d.name}:${d.avatar}:${d.frame||"none"}:${u}:${i.online?1:0}::${o}::${c}::${r}::${p}`}function C(t,e){return`
      <div class="pms-normal-stage" data-testid="vr-stage-normal">
        ${t.ownerSideSeat?`<div class="pfs-owner-pair" data-testid="vr-owner-pair">${e(t,0)}${e(t,9)}</div>`:`<div class="pfs-owner-solo">${e(t,0)}</div>`}
        <div class="pfs-seats-4col">
          ${[1,2,3,4,5,6,7,8].map(a=>e(t,a)).join("")}
        </div>
      </div>
    `}function N(t,e){const s=g(),a=s?s.normalizeAcquaintState(t.acquaintState):{status:"waiting",phase:"waiting",hearts:0},i=s?s.ACQUAINT_ACTIONS:[],d=t.seats&&t.seats[0],n=t.seats&&t.seats[1],o=typeof canModerateRoom=="function"?canModerateRoom(t):!0,c=a.status==="waiting"?"Waiting for guests...":a.lastNotice||a.prompt||"Couple stage is live!";return`
      <div class="pms-acquaint-stage" data-testid="vr-stage-acquaint">
        <div class="pms-acq-hero">
          <div class="pms-acq-top-row">
            <span class="pms-acq-badge">\u{1F49E} ACQUAINT COUPLE STAGE</span>
            <span class="pms-acq-hearts" data-testid="acq-hearts-count">\u2764\uFE0F ${a.hearts}</span>
          </div>

          <div class="pms-acq-couple-deck">
            <div class="pms-acq-slot host">
              ${e(t,0)}
            </div>
            <div class="pms-acq-bridge" aria-hidden="true">
              <span class="pms-acq-heart-orb ${a.status==="active"?"live":""}">\u{1F497}</span>
              <small>${a.status==="active"?a.phase.toUpperCase():"PAIR"}</small>
            </div>
            <div class="pms-acq-slot guest">
              ${e(t,1)}
            </div>
          </div>

          <div class="pms-acq-status-bar">
            <div class="pms-acq-status-txt" data-testid="acq-status-text">${esc(c)}</div>
            ${o?a.status==="waiting"?'<button type="button" class="btn sm gold pms-acq-start-btn" data-pfs-act="mode-acq-start" data-testid="acq-start-btn">\u25B6 Start</button>':'<button type="button" class="btn sm ghost pms-acq-start-btn" data-pfs-act="mode-acq-reset" data-testid="acq-reset-btn">\u21BA Reset</button>':""}
          </div>

          <div class="pms-acq-pills" role="group" aria-label="Acquaint stage actions">
            ${i.map(r=>`
              <button type="button" class="pms-acq-pill ${a.phase===r.id?"active":""}" data-pfs-act="mode-acq-${esc(r.id)}" data-testid="acq-act-${esc(r.id)}" title="${esc(r.desc)}">
                <span aria-hidden="true">${r.icon}</span>
                <span>${esc(r.label)}</span>
              </button>
            `).join("")}
          </div>
        </div>

        <div class="pms-acq-seats-hdr">
          <span>Numbered Guest Seats (2\u20138)</span>
          <small>${d&&n?"Couple paired \xB7 Tap any seat":"Tap Seat 1 or any seat to join"}</small>
        </div>
        <div class="pfs-seats-4col pms-acq-grid">
          ${[2,3,4,5,6,7,8].map(r=>e(t,r)).join("")}
        </div>
      </div>
    `}function k(t,e){const s=g(),a=s?s.normalizeAuctionState(t.auctionState):{tab:"bidding",bidType:"ordinary",relationship:"",startingPrice:0,currentBid:0,status:"idle"},i=typeof canModerateRoom=="function"?canModerateRoom(t):!0,d=a.relationship?`${a.bidType==="bff"?"\u{1F48E} BFF \xB7 ":""}${a.relationship}`:"No relationship set",n=a.currentBid>0?`${a.currentBid} \u{1FA99} (${a.highestBidderName})`:a.startingPrice>0?`Start: ${a.startingPrice} \u{1FA99}`:"No price set";return`
      <div class="pms-auction-stage" data-testid="vr-stage-auction">
        <div class="pms-auc-spotlight" aria-hidden="true"></div>

        <div class="pms-auc-tabs" role="tablist" aria-label="Auction sub-mode">
          <button type="button" role="tab" aria-selected="${a.tab==="bidding"?"true":"false"}" class="pms-auc-tab ${a.tab==="bidding"?"active":""}" data-pfs-act="mode-auc-tab-bidding" data-testid="auc-tab-bidding">\u{1F528} Bidding</button>
          <button type="button" role="tab" aria-selected="${a.tab==="relationship"?"true":"false"}" class="pms-auc-tab ${a.tab==="relationship"?"active":""}" data-pfs-act="mode-auc-tab-relationship" data-testid="auc-tab-relationship">\u{1F49E} Relationship Advancement</button>
        </div>

        <div class="pms-auc-slots-row">
          <div class="pms-auc-info-slot ${a.relationship?"filled":""}" data-testid="auc-rel-slot">
            <small>RELATIONSHIP</small>
            <b>${esc(d)}</b>
          </div>
          <div class="pms-auc-info-slot ${a.startingPrice>0||a.currentBid>0?"filled":""}" data-testid="auc-price-slot">
            <small>${a.currentBid>0?"HIGHEST BID":"STARTING PRICE"}</small>
            <b>${esc(n)}</b>
          </div>
        </div>

        <div class="pms-auc-center-stage">
          <div class="pms-auc-host-col">
            <span class="pms-auc-col-tag">AUCTIONEER</span>
            ${e(t,0)}
            <button type="button" class="btn sm ghost pms-auc-set-btn" data-pfs-act="mode-auc-settings" data-testid="auc-settings-btn">\u2699\uFE0F Settings</button>
          </div>
          <div class="pms-auc-vip-col" data-testid="auc-vip-frame">
            <span class="pms-auc-vip-crown">\u{1F451} VIP SEAT</span>
            <div class="pms-auc-vip-ring">
              ${e(t,1)}
            </div>
            <small class="pms-auc-vip-sub">${a.status==="sold"&&a.vipName?`\u{1F3C6} Sold to ${esc(a.vipName)}`:"Golden VIP Throne"}</small>
          </div>
        </div>

        <div class="pms-auc-bid-bar">
          <button type="button" class="btn sm gold" data-pfs-act="mode-auc-bid-50" data-testid="auc-bid-50">\u{1F528} +50 Bid</button>
          <button type="button" class="btn sm ok" data-pfs-act="mode-auc-bid-200" data-testid="auc-bid-200">\u{1F48E} +200 Bid</button>
          ${i?'<button type="button" class="btn sm ghost" data-pfs-act="mode-auc-sold" data-testid="auc-sold-btn">\u26A1 Hammer Sold</button>':""}
        </div>

        <div class="pfs-seats-4col pms-auc-guests">
          ${[2,3,4,5,6,7,8].map(o=>e(t,o)).join("")}
        </div>
      </div>
    `}function _(t,e){const s=t.ownerSideSeat?[0,9,1,2,3]:[0,1,2,3],a=s.filter(d=>t.seats&&t.seats[String(d)]).length,i=s.length;return`
      <div class="pms-video-stage" data-testid="vr-stage-video">
        <div class="pms-vid-quick-row">
          <span class="pms-vid-lbl">Cinema Stage \xB7 Mic 1\u2013${i}</span>
          <span class="pms-vid-count tabular-nums">${a}/${i} on mic</span>
        </div>
        ${t.ownerSideSeat?`<div class="pfs-owner-pair" data-testid="vr-owner-pair">${e(t,0)}${e(t,9)}</div>`:""}
        <div class="pfs-seats-4col pms-vid-mics">
          ${(t.ownerSideSeat?[1,2,3,4]:[0,1,2,3]).map(d=>e(t,d)).join("")}
        </div>
        <div class="pfs-seats-4col pms-vid-listeners">
          ${(t.ownerSideSeat?[5,6,7,8]:[4,5,6,7]).map(d=>e(t,d)).join("")}
        </div>
      </div>
    `}function T(t,e){const s=g(),a=s?s.normalizeGamesStageState(t.gamesStageState):{gameId:"uno",tierId:"classic_free",lobbyStatus:"idle",players:[]},i=s?s.ROOM_GAMES_CATALOG:[],d=s?s.ROOM_GAME_TIERS:[],n=i.find(l=>l.id===a.gameId)||i[0]||{id:"uno",name:"Oh My Card",icon:"\u{1F0CF}",accent:"#f59e0b",players:"2-4P",desc:""},o=d.find(l=>l.id===a.tierId)||d[0]||{id:"classic_free",label:"Classic Free",fee:0,badge:"Free"},c=typeof window<"u"&&window.PartyRoomRules?window.PartyRoomRules:null,r=typeof window<"u"&&typeof window.resolvePartyUserProfile=="function"?window.resolvePartyUserProfile:null,p=typeof window<"u"&&typeof window.renderPartyUserBadgesHtml=="function"?window.renderPartyUserBadgesHtml:null,u=c&&typeof c.getRoomOwnerDisplayInfo=="function"?c.getRoomOwnerDisplayInfo(t,Date.now(),c.DEFAULT_STALE_MS):{uid:t.ownerUid||t.hostUid,name:t.ownerName||t.hostName||"Owner",avatar:t.ownerAvatar||"av_b1",frame:t.ownerFrame||"none",online:!1},v=t.seats&&t.seats[0]||{uid:u.uid,name:u.name||"Owner",avatar:u.avatar||"av_b1",frame:u.frame||"none"},m=r?r(v,{fallbackName:u.name||"Host",fallbackAvatar:u.avatar||"av_b1",fallbackFrame:u.frame||"none"}):{...v,badges:[],userForAvatar:v},f=Object.keys(t.seats||{}).filter(l=>t.seats[l]&&t.seats[l].uid!==v.uid).map(l=>t.seats[l])[0]||null,b=f&&r?r(f):f?{...f,badges:[],userForAvatar:f}:null,w=a.lobbyStatus==="waiting"||a.lobbyStatus==="ready";return`
      <div class="pms-games-stage" data-testid="vr-stage-games">
        <div class="pms-gm-head">
          <span class="pms-gm-badge">\u{1F3AE} ROOM GAMES ARENA</span>
          <small>${esc(n.players)} \xB7 Voice Mic Active</small>
        </div>

        <div class="pms-gm-grid" role="group" aria-label="Select room game">
          ${i.map(l=>`
            <button type="button" class="pms-gm-card ${l.id===n.id?"active":""}" data-pfs-act="mode-gm-pick" data-gm-id="${esc(l.id)}" data-testid="gm-pick-${esc(l.id)}" style="--gm-accent:${l.accent}">
              <span class="pms-gm-ico" aria-hidden="true">${l.icon}</span>
              <span class="pms-gm-name">${esc(l.name)}</span>
            </button>
          `).join("")}
        </div>

        <div class="pms-gm-tiers" role="tablist" aria-label="Game sub-mode tier">
          ${d.map(l=>`
            <button type="button" role="tab" aria-selected="${l.id===o.id?"true":"false"}" class="pms-gm-tier ${l.id===o.id?"active":""}" data-pfs-act="mode-gm-tier" data-tier-id="${esc(l.id)}" data-testid="gm-tier-${esc(l.id)}">
              <b>${esc(l.label)}</b>
              <small>${esc(l.badge)}</small>
            </button>
          `).join("")}
        </div>

        <div class="pms-gm-vs-card" data-testid="gm-vs-lobby">
          <div class="pms-gm-vs-top">
            <span>${n.icon} <b>${esc(n.name)}</b></span>
            <span class="pms-gm-tier-pill">${esc(o.label)} \xB7 ${esc(o.badge)}</span>
          </div>
          <div class="pms-gm-vs-arena">
            <div class="pms-gm-player" data-user-frame="${esc(m.frame||"none")}">
              <div class="pms-gm-av">${typeof av=="function"?av(m.userForAvatar,46):"<span>\u{1F3AE}</span>"}</div>
              <b>${esc(m.name||"Host")}</b>
              <small>Host Ready</small>
              ${p?p(m.badges):""}
            </div>
            <div class="pms-gm-vs-badge" aria-hidden="true">VS</div>
            <div class="pms-gm-player ${b?"joined":"waiting"}" data-user-frame="${esc(b&&b.frame||"none")}">
              <div class="pms-gm-av">${b&&typeof av=="function"?av(b.userForAvatar,46):'<span class="pms-gm-wait-ico">?</span>'}</div>
              <b>${b?esc(b.name):w?"Waiting...":"Open Slot"}</b>
              <small>${b?"Ready":"Invite or Bot"}</small>
              ${b&&p?p(b.badges):""}
            </div>
          </div>
          <div class="pms-gm-vs-acts">
            <button type="button" class="btn sm ok" data-pfs-act="mode-gm-invite" data-testid="gm-invite-btn">\u{1F465} Invite Friends</button>
            <button type="button" class="btn sm gold" data-pfs-act="mode-gm-launch" data-testid="gm-launch-btn">\u25B6 Play Now</button>
            <button type="button" class="btn sm ghost" data-pfs-act="mode-gm-cancel" data-testid="gm-cancel-btn">\u2715 Cancel</button>
          </div>
        </div>

        <div class="pfs-seats-4col pms-gm-mics">
          ${[0,1,2,3].map(l=>e(t,l)).join("")}
        </div>
      </div>
    `}function B(t,e,s){if(!t||!e||typeof s!="function")return;const a=g()?g().sanitizeMode(t.mode):String(t.mode||"normal");(P!==t.id||y!==a)&&(h(y,a),P=t.id,y=a,e.dataset.modeSig="");const i=O(t);e.dataset.modeSig!==i&&(e.dataset.modeSig=i,e.dataset.activeMode=a,a==="acquaint"?e.innerHTML=N(t,s):a==="auction"?e.innerHTML=k(t,s):a==="video"?e.innerHTML=_(t,s):a==="games"?e.innerHTML=T(t,s):e.innerHTML=C(t,s))}function R(t){if(!t||!assertRoomPerm(t,"edit_settings"))return;const e=g(),s=e?e.normalizeAuctionState(t.auctionState):{tab:"bidding",bidType:"ordinary",relationship:"",startingPrice:0};let a=s.bidType||"ordinary",i=s.relationship||"",d=s.startingPrice||0;const n=modal("\u{1F528} Auction Settings",`
      <div class="auc-set-shell" data-testid="vr-auction-settings-modal">
        <div class="auc-set-sec">
          <div class="rmd-sec-title">Auction Type</div>
          <div class="auc-type-row">
            ${(e?e.AUCTION_BID_TYPES:[]).map(o=>`
              <button type="button" class="auc-type-btn ${a===o.id?"active":""}" data-auc-type="${esc(o.id)}" data-testid="auc-type-${esc(o.id)}">
                <b>${esc(o.label)}</b>
                <small>${esc(o.desc)}</small>
              </button>
            `).join("")}
          </div>
        </div>

        <div class="auc-set-sec">
          <div class="rmd-sec-title">Relationship Tag</div>
          <div class="auc-rel-chips">
            ${(e?e.AUCTION_RELATION_TAGS:[]).map(o=>`
              <button type="button" class="auc-rel-chip ${i===o?"active":""}" data-auc-rel="${esc(o)}" data-testid="auc-rel-${esc(o.toLowerCase().replace(/[^a-z0-9]+/g,"-"))}">${esc(o)}</button>
            `).join("")}
          </div>
        </div>

        <div class="auc-set-sec">
          <label class="rmd-sec-title" for="aucStartPriceIn">Starting Price (Coins)</label>
          <input type="number" id="aucStartPriceIn" min="0" max="1000000" step="50" value="${d}" placeholder="e.g. 500" data-testid="auc-price-input">
          <div class="auc-price-presets">
            ${[100,250,500,1e3,2500].map(o=>`<button type="button" class="btn sm ghost" data-auc-preset="${o}">${o} \u{1FA99}</button>`).join("")}
          </div>
        </div>

        <div class="rmc-acts" style="margin-top:12px">
          <button type="button" class="btn ghost full" id="aucSetCancel">Cancel</button>
          <button type="button" class="btn gold full" id="aucSetConfirm" data-testid="auc-settings-confirm">Confirm</button>
        </div>
      </div>
    `,"auc-set-modal");n.addEventListener("click",o=>{const c=o.target.closest("[data-auc-type]");if(c){a=c.dataset.aucType,$$("[data-auc-type]",n).forEach(u=>u.classList.toggle("active",u===c)),a==="bff"&&!i&&(i="BFF",$$("[data-auc-rel]",n).forEach(u=>u.classList.toggle("active",u.dataset.aucRel===i)));return}const r=o.target.closest("[data-auc-rel]");if(r){i=i===r.dataset.aucRel?"":r.dataset.aucRel,$$("[data-auc-rel]",n).forEach(u=>u.classList.toggle("active",u.dataset.aucRel===i));return}const p=o.target.closest("[data-auc-preset]");if(p){d=Number(p.dataset.aucPreset||0);const u=$("#aucStartPriceIn",n);u&&(u.value=String(d))}}),$("#aucSetCancel",n).onclick=()=>n.close(),$("#aucSetConfirm",n).onclick=()=>{if(!assertRoomPerm(t,"edit_settings"))return;const o=Number($("#aucStartPriceIn",n)?.value||0),c=e?e.applyAuctionSettings(t.auctionState,{bidType:a,relationship:i,startingPrice:o},Date.now()):null;if(c&&c.ok){t.auctionState=c.state;const r=Date.now();t.chat=[...t.chat||[],{id:"auc_"+r.toString(36),type:"sys",text:`\u{1F528} Auction configured: ${a==="bff"?"BFF":"Ordinary bidding"}${i?` \xB7 ${i}`:""}${c.state.startingPrice?` \xB7 Starting ${c.state.startingPrice} \u{1FA99}`:""}`,ts:r}].slice(-45),window.PartyRoomExtras&&typeof window.PartyRoomExtras.logRoomOperation=="function"&&window.PartyRoomExtras.logRoomOperation(t,"Updated Auction Settings",`${i||"Open"} \xB7 ${c.state.startingPrice} \u{1FA99}`),persistPartyRoom(t),toast("\u{1F528} Auction settings updated!")}n.close()}}async function G(t){const e=g(),s=e?e.normalizeGamesStageState(t.gamesStageState):{gameId:"uno",tierId:"classic_free"},a=(e?e.ROOM_GAME_TIERS:[]).find(c=>c.id===s.tierId)||{fee:0,label:"Classic Free"},i=(e?e.ROOM_GAMES_CATALOG:[]).find(c=>c.id===s.gameId)||{id:"uno",name:"Oh My Card"};if(a.fee>0&&typeof me<"u"&&Number(me.coins||0)<a.fee){toast(`Need ${a.fee} \u{1FA99} for ${a.label} mode!`);return}const d=Object.values(t.seats||{}).find(c=>c&&c.uid!==uid)||null,n=d?{uid:d.uid,name:d.name,avatar:d.avatar||"av_b1"}:null;typeof minimizePartyRoom=="function"&&minimizePartyRoom({silent:!0});const o={uno:"uno",jackaroo:"jackaroo",ludo:"ludo",pool8:"pool8",budget:"budget",couple:"couple"};if(typeof ensureGameModule=="function"&&o[s.gameId])try{await ensureGameModule(o[s.gameId])}catch{}s.gameId==="uno"&&typeof launchUnoGame=="function"?launchUnoGame(a.fee,n,"1v1","standard",t.shortId):s.gameId==="jackaroo"&&typeof launchJackaroo=="function"?launchJackaroo(a.fee,n,"1v1","standard",t.shortId):s.gameId==="ludo"&&typeof launchLudoGame=="function"?launchLudoGame({stake:a.fee,mode:"1v1",roomCode:t.shortId}):s.gameId==="pool8"&&typeof launchPool8BallPro=="function"?launchPool8BallPro({stake:a.fee,rival:n}):s.gameId==="pool8"&&typeof launchPool8Ball=="function"?launchPool8Ball(a.fee,n):s.gameId==="budget"&&typeof launchBudgetClash=="function"?launchBudgetClash({stake:a.fee,rival:n}):s.gameId==="couple"&&typeof launchCoupleArena=="function"?launchCoupleArena({stake:a.fee,rival:n}):toast(`\u{1F3AE} Ready to play ${i.name} (${a.label})!`)}function L(t,e,s){if(!t||!e)return!1;const a=g();if(!a)return!1;const i=Date.now(),d=typeof me<"u"&&me&&me.name||"Host";if(e.startsWith("mode-acq-")){const n=e.replace("mode-acq-","");if((n==="start"||n==="reset")&&!assertRoomPerm(t,"change_mode"))return!0;const o=Object.keys(t.seats||{}).find(p=>t.seats[p]&&t.seats[p].uid!==uid),c=o!=null?t.seats[o]:null,r=a.applyAcquaintAction(t.acquaintState,n,{actorName:d,targetSeat:o!=null?Number(o):1,targetName:c?c.name:"Seat 1"},i);return r.ok&&(t.acquaintState=r.state,r.chatText&&(t.chat=[...t.chat||[],{id:"acq_"+i.toString(36),type:"sys",text:r.chatText,ts:i}].slice(-45)),persistPartyRoom(t),toast(r.state.lastNotice||"\u{1F49E} Acquaint updated")),!0}if(e==="mode-auc-settings")return R(t),!0;if(e==="mode-auc-tab-bidding"||e==="mode-auc-tab-relationship"){if(!assertRoomPerm(t,"edit_settings"))return!0;const n=e==="mode-auc-tab-relationship"?"relationship":"bidding",o=a.applyAuctionSettings(t.auctionState,{tab:n},i);return t.auctionState=o.state,persistPartyRoom(t),toast(n==="relationship"?"\u{1F49E} Switched to Relationship Advancement":"\u{1F528} Switched to Bidding"),!0}if(e==="mode-auc-bid-50"||e==="mode-auc-bid-200"){const n=e==="mode-auc-bid-200"?200:50,o=a.placeAuctionBid(t.auctionState,uid,d,n,i);return o.ok&&(t.auctionState=o.state,t.chat=[...t.chat||[],{id:"bid_"+i.toString(36),type:"sys",text:o.chatText,ts:i}].slice(-45),persistPartyRoom(t),toast(`\u{1F528} Bid placed: ${o.bidAmount} \u{1FA99}`)),!0}if(e==="mode-auc-sold"){if(!assertRoomPerm(t,"edit_settings"))return!0;const n=a.concludeAuction(t.auctionState,i);return n.ok?(t.auctionState=n.state,t.chat=[...t.chat||[],{id:"sld_"+i.toString(36),type:"sys",text:n.chatText,ts:i}].slice(-45),persistPartyRoom(t),toast(`\u{1F451} Sold to ${n.state.vipName}!`),!0):(toast(`\u{1F528} ${n.reason||"Place a bid first!"}`),!0)}if(e==="mode-gm-pick"){const n=s&&s.dataset?s.dataset.gmId:"",o=a.selectRoomGame(t.gamesStageState,n,i);return o.ok&&(t.gamesStageState=o.state,persistPartyRoom(t)),!0}if(e==="mode-gm-tier"){const n=s&&s.dataset?s.dataset.tierId:"",o=a.selectRoomGameTier(t.gamesStageState,n,i);return o.ok&&(t.gamesStageState=o.state,persistPartyRoom(t)),!0}if(e==="mode-gm-invite"){const n=a.openRoomGameLobby(t.gamesStageState,{uid,name:d,avatar:me&&me.avatar||"av_b1"},i);return t.gamesStageState=n.state,persistPartyRoom(t),typeof openPartyInviteModal=="function"&&openPartyInviteModal(t),!0}if(e==="mode-gm-launch"){const n=a.openRoomGameLobby(t.gamesStageState,{uid,name:d,avatar:me&&me.avatar||"av_b1"},i);return t.gamesStageState=n.state,persistPartyRoom(t),G(t),!0}if(e==="mode-gm-cancel"){const n=a.cancelRoomGameLobby(t.gamesStageState,i);return t.gamesStageState=n.state,persistPartyRoom(t),toast("\u{1F3AE} Game lobby cancelled"),!0}return!1}window.PartyModeStages={registerCleanup:A,onModeWillChange:I,runModeCleanup:h,getModeThemeClass:M,getModeBackdropOverride:q,renderActiveModeStage:B,openAuctionSettingsModal:R,handleAction:L}})();