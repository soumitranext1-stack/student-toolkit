"use strict";const LUDO_BOT_NAMES={1:{name:"Aria Nova",avatar:"av_g1"},2:{name:"Leo Blaze",avatar:"av_b3"},3:{name:"Zara Star",avatar:"av_g3"}};function ludoAvatarHtml(W){return typeof renderAvatarGlyph=="function"?renderAvatarGlyph(W||"av_b1"):`<span>${esc(W||"\u{1F3B2}")}</span>`}function ludoDiceFaceSvg(W){const l=Math.max(1,Math.min(6,Number(W)||1)),p={1:[[24,24]],2:[[14,14],[34,34]],3:[[14,14],[24,24],[34,34]],4:[[14,14],[34,14],[14,34],[34,34]],5:[[14,14],[34,14],[24,24],[14,34],[34,34]],6:[[14,12],[34,12],[14,24],[34,24],[14,36],[34,36]]}[l],i=l===1||l===6?"#dc2626":"#0f172a";return`<svg viewBox="0 0 48 48" width="46" height="46" aria-hidden="true">
    <defs>
      <linearGradient id="ldDieBg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="70%" stop-color="#f1f5f9"/>
        <stop offset="100%" stop-color="#cbd5e1"/>
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="44" height="44" rx="11" fill="url(#ldDieBg)" stroke="#f59e0b" stroke-width="2.2"/>
    <rect x="5" y="5" width="38" height="38" rx="8.5" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="1.2"/>
    ${p.map(([x,S])=>`<circle cx="${x}" cy="${S}" r="${l===1?5.6:4.2}" fill="${i}"/>`).join("")}
  </svg>`}function openLudoRulesModal(){return modal("\u{1F4D6} Ludo Royal Rules",`
    <div class="jkr-shell">
      <div class="jkr-list">
        <div class="jkr-row"><span class="jkr-mini red"><b>6</b><i>\u{1F3B2}</i></span><p>Roll a <b>6</b> to unlock a pawn from your Royal Yard onto your colored Start Star, and earn a <b>Bonus Roll</b>!</p></div>
        <div class="jkr-row"><span class="jkr-mini blk"><b>\u2605</b><i>SAFE</i></span><p>The <b>8 Golden Star &amp; Start squares</b> are Safe Zones \u2014 no pawn can be captured while standing on them.</p></div>
        <div class="jkr-row"><span class="jkr-mini red"><b>\u{1F4A5}</b><i>HIT</i></span><p>Land on a rival pawn on a normal tile to send it back to its yard and claim an immediate <b>Bonus Roll</b>!</p></div>
        <div class="jkr-row"><span class="jkr-mini blk"><b>\u{1F451}</b><i>WIN</i></span><p>Race clockwise into your colored Home Lane and roll the <b>exact number</b> to enter the Center Crown. First player with all 4 pawns Home wins!</p></div>
        <div class="jkr-row"><span class="jkr-mini blk"><b>6\xD73</b><i>!</i></span><p>Rolling <b>three 6s in a row</b> forfeits the 3rd roll and passes the turn to the next player.</p></div>
      </div>
    </div>
  `,"jkr-modal")}window.openLudoRulesModal=openLudoRulesModal;function openLudoInviteModal(W){const l=W||{},p=l.mode==="1v1"?"1v1":"4p",i=Math.max(0,Number(l.stake||0)),x=String(l.roomCode||"LU"+Math.floor(1e3+Math.random()*9e3)).toUpperCase(),S=p==="1v1"?"1v1 Duel":"4P Royal",J=new Set(typeof me<"u"&&Array.isArray(me?.friends)?me.friends:[]),F=(typeof getRealOnlineUsers=="function"?getRealOnlineUsers():(typeof allUsers=="function"?allUsers():[]).filter(y=>y&&y.uid&&y.uid!==(typeof uid<"u"?uid:"")&&y.accountType!=="guest")).map(y=>{const M=typeof getUserLiveActivity=="function"?getUserLiveActivity(y):{isOnline:!0,label:"Online"};return{uid:String(y.uid),name:String(y.name||"Player"),avatar:y.avatar||"av_b1",level:Number(y.level||(typeof calcLevel=="function"?calcLevel(y.exp||0):1)),isFriend:J.has(y.uid),actLabel:M.label||"Online"}}),P=new Set,N=typeof buildRoomInviteUrl=="function"?buildRoomInviteUrl({gameId:"ludo",roomCode:x,mode:p}):`?room=${encodeURIComponent(x)}&game=ludo&mode=${encodeURIComponent(p)}`,C=`\u{1F3B2} Join my Ludo Royal (${S}${i>0?" \xB7 "+i+" \u{1FA99}":" \xB7 Free"}) table! Room Code: ${x} ${N}`,k=modal("\u{1F3B2} Invite Friends \xB7 Ludo Royal",`
    <div class="jki-shell" data-testid="ludo-invite-sheet">
      <div class="jki-code-card">
        <div class="jki-code-meta">
          <small class="jki-lbl">LUDO ROOM CODE \xB7 ${esc(S)}</small>
          <b class="jki-code">${esc(x)}</b>
        </div>
        <div class="jki-code-actions">
          <button type="button" class="btn sm gold" id="ldInvCopy">Copy</button>
          <button type="button" class="btn sm ok" id="ldInvWorld">World Chat</button>
        </div>
      </div>

      <div class="jki-search-wrap">
        <span class="jki-search-ico" aria-hidden="true">\u{1F50D}</span>
        <input type="search" id="ldInvSearch" placeholder="Search online friends..." maxlength="40" autocomplete="off">
      </div>

      <div class="jki-sec-row">
        <span class="jki-sec-title">Online Friends &amp; Players</span>
        <small class="jki-sec-cnt" id="ldInvCnt">${F.length} online</small>
      </div>
      <div class="jki-friend-list" id="ldInvList"></div>
    </div>
  `,"jki-modal"),c=y=>{const M=$("#ldInvList",k),g=$("#ldInvCnt",k);if(!M)return;const O=String(y||"").trim().toLowerCase(),Q=O?F.filter(o=>o.name.toLowerCase().includes(O)||o.uid.toLowerCase().includes(O)):F;if(g&&(g.textContent=`${Q.length} online`),!Q.length){M.innerHTML=`<div class="jki-empty">No online players found. Post Room Code <b>${esc(x)}</b> to World Chat!</div>`;return}M.innerHTML=Q.slice(0,16).map(o=>{const le=P.has(o.uid);return`
        <div class="jki-friend-row">
          <div class="jki-f-left">
            <span class="jki-f-av sg-av-presence-wrap">${ludoAvatarHtml(o.avatar)}<span class="sg-online-dot sm"></span></span>
            <div class="jki-f-info">
              <b>${esc(o.name)}${o.isFriend?' <span class="jki-fr-tag">Friend</span>':""}</b>
              <small>Lv.${o.level} \xB7 ${esc(o.actLabel)}</small>
            </div>
          </div>
          <button type="button" class="btn sm ${le?"ghost":"ok"}" data-ld-inv-uid="${esc(o.uid)}" ${le?"disabled":""}>${le?"Invited \u2713":"Invite"}</button>
        </div>
      `}).join("")};c("");const U=$("#ldInvList",k);U&&(U.onclick=y=>{const M=y.target.closest("[data-ld-inv-uid]");if(!M||M.disabled)return;const g=F.find(O=>O.uid===M.dataset.ldInvUid);g&&(P.add(g.uid),M.textContent="Invited \u2713",M.disabled=!0,M.classList.remove("ok"),M.classList.add("ghost"),typeof sendUniversalRoomInviteToDm=="function"&&sendUniversalRoomInviteToDm(g,{gameId:"ludo",gameName:"Ludo Royal",roomCode:x,mode:p,stake:i,text:C}),typeof playSfx=="function"&&playSfx("turnStart"),typeof toast=="function"&&toast(`Clickable Ludo invite sent to ${g.name}!`),typeof l.onInviteFriend=="function"&&l.onInviteFriend(g))});const E=$("#ldInvSearch",k);E&&(E.oninput=()=>c(E.value));const T=$("#ldInvCopy",k);T&&(T.onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText&&navigator.clipboard.writeText(C).catch(()=>{}),typeof toast=="function"&&toast(`Copied Ludo Invite (${x})!`)});const Z=$("#ldInvWorld",k);return Z&&(Z.onclick=()=>{typeof sendWorldMsg=="function"&&sendWorldMsg(C,{type:"game_invite",gameId:"ludo",gameName:"Ludo Royal",roomCode:x,mode:p,stake:i,url:N}),typeof playSfx=="function"&&playSfx("chatSend"),typeof toast=="function"&&toast(`Shared Ludo Room ${x} to World Chat!`)}),k}window.openLudoInviteModal=openLudoInviteModal;function openLudoLobby(W){const l=W||{};let p=l.mode==="1v1"?"1v1":"4p",i=Math.max(0,Number(l.stake||0)),x=i>0?"pro":"standard",S=String(l.roomCode||"LU"+Math.floor(1e3+Math.random()*9e3)).toUpperCase();const J=[],re=[0,50,100,250,500],F=modal("\u{1F3B2} Ludo Royal \xB7 Table Lobby",'<div id="ldLobbyBody" data-testid="ludo-lobby"></div>',"ludo-lobby-modal"),P=()=>{const N=$("#ldLobbyBody",F);if(!N)return;const k=(typeof calcArenaStakePayout=="function"?calcArenaStakePayout(i):{winnerPayout:i*2}).winnerPayout||i*2,c=p==="1v1"?2:4,U=typeof me<"u"?clampCoins(me.coins):0,E=i>0&&U<i;N.innerHTML=`
      <div class="ld-lob-hero">
        <div class="ld-lob-crest" aria-hidden="true">\u{1F451}</div>
        <div class="ld-lob-title">
          <b>Ludo Royal 3D</b>
          <small>Mahogany Board \xB7 Safe Stars \xB7 Voice &amp; Live Chat</small>
        </div>
        <span class="ld-lob-code-pill">Room ${esc(S)}</span>
      </div>

      <div class="ld-lob-sec">
        <label>Match Mode</label>
        <div class="ld-seg-row">
          <button type="button" class="ld-seg-btn ${p==="4p"?"on":""}" data-ld-mode="4p">\u{1F451} 4 Players Royal</button>
          <button type="button" class="ld-seg-btn ${p==="1v1"?"on":""}" data-ld-mode="1v1">\u2694\uFE0F 1v1 Quick Duel</button>
        </div>
      </div>

      <div class="ld-lob-sec">
        <label>Table Entry Stake ${i>0?`(Win +${fmtNum(k)} \u{1FA99})`:"(Free Practice vs Bots / Friends)"}</label>
        <div class="ld-stake-row">
          ${re.map(T=>`
            <button type="button" class="ld-stake-btn ${i===T?"on":""}" data-ld-stake="${T}">
              ${T===0?"FREE":`\u{1FA99} ${T}`}
            </button>
          `).join("")}
        </div>
      </div>

      <div class="ld-lob-sec">
        <label>Bot Difficulty</label>
        <div class="ld-seg-row">
          <button type="button" class="ld-seg-btn ${x==="standard"?"on":""}" data-ld-tier="standard">\u{1F3AF} Standard</button>
          <button type="button" class="ld-seg-btn ${x==="pro"?"on":""}" data-ld-tier="pro">\u{1F525} Pro Tactical</button>
        </div>
      </div>

      <div class="ld-lob-join-row">
        <input type="text" id="ldJoinCodeIn" placeholder="Enter Room Code (e.g. LU4821)\u2026" maxlength="10" value="${l.joinedFromInvite?esc(S):""}">
        <button type="button" class="btn sm ghost" id="ldApplyCodeBtn">Set Room</button>
      </div>

      <div class="ld-lob-actions">
        <button type="button" class="btn ok full" id="ldStartBtn" ${E?"disabled":""}>
          ${E?`Need ${i} \u{1FA99} to Play`:`\u{1F3B2} Play Ludo Royal (${c}P \xB7 ${i>0?i+" \u{1FA99}":"Free"})`}
        </button>
        <div class="row" style="gap:8px;margin-top:8px">
          <button type="button" class="btn gold sm" id="ldLobInviteBtn" style="flex:1">\u{1F465} Invite Friends</button>
          <button type="button" class="btn ghost sm" id="ldLobWorldBtn" style="flex:1">\u{1F30D} Share to World Chat</button>
          <button type="button" class="btn ghost sm" id="ldLobRulesBtn">\u{1F4D6}</button>
        </div>
      </div>
    `,N.onclick=T=>{const Z=T.target.closest("[data-ld-mode]");if(Z){p=Z.dataset.ldMode,typeof playSfx=="function"&&playSfx("tap"),P();return}const y=T.target.closest("[data-ld-stake]");if(y){i=Number(y.dataset.ldStake)||0,i>0&&(x="pro"),typeof playSfx=="function"&&playSfx("tap"),P();return}const M=T.target.closest("[data-ld-tier]");if(M){x=M.dataset.ldTier,typeof playSfx=="function"&&playSfx("tap"),P();return}if(T.target.closest("#ldApplyCodeBtn")){const g=String($("#ldJoinCodeIn",N)?.value||"").trim().toUpperCase();g.length>=4?(S=g,typeof playSfx=="function"&&playSfx("tap"),toast(`Joined Room Code ${S}`),P()):(typeof playSfx=="function"&&playSfx("duelWrong"),toast("Enter a valid Room Code"));return}if(T.target.closest("#ldLobRulesBtn")){typeof playSfx=="function"&&playSfx("tap"),openLudoRulesModal();return}if(T.target.closest("#ldLobInviteBtn")){typeof playSfx=="function"&&playSfx("tap"),openLudoInviteModal({mode:p,stake:i,roomCode:S,onInviteFriend:g=>{g&&!J.some(O=>O.uid===g.uid)&&J.push(g)}});return}if(T.target.closest("#ldLobWorldBtn")){const g=typeof buildRoomInviteUrl=="function"?buildRoomInviteUrl({gameId:"ludo",roomCode:S,mode:p}):`?room=${S}&game=ludo&mode=${p}`,O=`\u{1F3B2} Join my Ludo Royal (${p==="1v1"?"1v1 Duel":"4P Royal"}${i>0?" \xB7 "+i+" \u{1FA99}":" \xB7 Free"})! Room Code: ${S} ${g}`;typeof sendWorldMsg=="function"&&sendWorldMsg(O,{type:"game_invite",gameId:"ludo",gameName:"Ludo Royal",roomCode:S,mode:p,stake:i,url:g}),typeof playSfx=="function"&&playSfx("chatSend"),toast(`Posted Ludo Room ${S} to World Chat!`);return}if(T.target.closest("#ldStartBtn")){if(i>0){if(me.coins<i)return toast(`Need ${i} coins for this stake`);addReward(-i,0,null,!0,{silentSfx:!0,skipLevelUp:!0}),typeof playSfx=="function"&&playSfx("stakeLock")}else typeof playSfx=="function"&&playSfx("turnStart");F.close(),launchLudoGame({mode:p,stake:i,botTier:x,roomCode:S,rival:J[0]||l.rival||null,invitedFriends:J})}}};return P(),F}window.openLudoLobby=openLudoLobby;function launchLudoGame(W){const l=window.LudoRules;if(!l){typeof toast=="function"&&toast("Ludo rules failed to load");return}const p=W||{},i=typeof uid<"u"&&uid?String(uid):"local_me",x={uid:i,name:typeof me<"u"&&me?.name||"You",avatar:typeof me<"u"&&me?.avatar||"av_b1"},S=p.mode==="1v1"?"1v1":"4p",J=l.getActiveSeats(S),re=[1,2,3].map(e=>({uid:`ludo_bot_${e}`,name:LUDO_BOT_NAMES[e]&&LUDO_BOT_NAMES[e].name||`Bot ${e}`,avatar:LUDO_BOT_NAMES[e]&&LUDO_BOT_NAMES[e].avatar||"av_g2"})),F=window.PvpSyncRules?window.PvpSyncRules.resolveMultiSeatRoster(p,J,i,x,re):null,P=F&&F.isLiveOnline&&F.seats.length<=2?"1v1":S,N=l.getActiveSeats(P),C=window.PvpSyncRules&&P!==S?window.PvpSyncRules.resolveMultiSeatRoster(p,N,i,x,re):F,k=!!(C&&C.isLiveOnline),c=!!p.spectate,U=p.spectateHost||p.rival||null,E=Math.max(0,Math.floor(Number(p.stake||0))),T=p.botTier==="pro"?"pro":"standard",Z=String(p.roomId||C&&C.roomId||"").trim(),y=String(p.roomCode||C&&C.roomCode||"LU"+Math.floor(1e3+Math.random()*9e3)).toUpperCase(),g=(typeof calcArenaStakePayout=="function"?calcArenaStakePayout(E):{winnerPayout:E*2}).winnerPayout||E*2,O={},Q=new Set;C&&C.seats.length?C.seats.forEach(e=>{Q.add(e.seat),O[e.seat]={uid:e.uid,name:e.name,avatar:e.avatar,isBot:c?!0:!!e.isBot,kind:e.kind,isRealHuman:c?!1:!!e.isRealHuman}}):N.forEach(e=>{if(Q.add(e),e===0)O[0]=c&&U?{uid:U.uid||"host_0",name:U.name||"Host",avatar:U.avatar||"av_g1",isBot:!0,isRealHuman:!1}:{uid:i,name:x.name,avatar:x.avatar,isBot:!1,isRealHuman:!0};else{const t=LUDO_BOT_NAMES[e]||{name:`Player ${e+1}`,avatar:"av_b2"};O[e]={uid:`ludo_bot_${e}`,name:t.name,avatar:t.avatar,isBot:!0,kind:"bot",isRealHuman:!1}}});const o=l.createInitialState({mode:P,playersMeta:O});k&&Q.size>0&&(o.players=o.players.filter(e=>Q.has(e.seat)),o.tokens=o.tokens.filter(e=>Q.has(e.owner))),o.players.forEach(e=>{const t=O[e.seat];t&&(e.kind=t.kind||(t.isBot?"bot":"joined"),e.isRealHuman=!!t.isRealHuman,e.isBot=!!t.isBot)});const le=o.players.find(e=>e.uid===i)||o.players[0],ve=le?le.seat:0,H=e=>!e||c||h?!1:C?C.canLocalActForSeat(e):!e.isBot&&e.seat===ve,xe=e=>!e||h?!1:c?!0:C?C.shouldRunBotForSeat(e):!!e.isBot;!c&&typeof setMyLiveActivity=="function"&&setMyLiveActivity({type:"playing",gameId:"ludo",gameName:"Ludo Royal",roomCode:y,mode:P});let h=!1,R="roll",m=6,d=null,V=[],I=c?`Watching ${o.players[0]?.name||"Host"}'s live match\u2026`:H(o.players[o.turnIdx])?"Tap Dice to Roll!":`Waiting for ${o.players[o.turnIdx]?.name||"Opponent"}\u2026`,Ie=0,ge=0,de=0,oe=0,Ce=0,ce=0,K=0,G=null,se=null,X=null,A=null;const $e=15e3,ie=()=>({turnIdx:o.turnIdx,consecutiveSixes:o.consecutiveSixes,winnerSeat:o.winnerSeat,tokens:o.tokens.map(e=>({id:e.id,owner:e.owner,idx:e.idx,zone:e.zone,pos:e.pos,homeIdx:e.homeIdx,stepsFromStart:e.stepsFromStart}))}),Se=e=>{!e||!Array.isArray(e.tokens)||(o.turnIdx=Math.max(0,Math.min(o.players.length-1,Number(e.turnIdx||0))),o.consecutiveSixes=Number(e.consecutiveSixes||0),o.winnerSeat=e.winnerSeat!==void 0?e.winnerSeat:null,e.tokens.forEach(t=>{const n=o.tokens.find(u=>u.id===t.id);n&&(n.zone=t.zone,n.pos=t.pos,n.homeIdx=t.homeIdx,n.stepsFromStart=t.stepsFromStart)}))},w=30,ne=([e,t])=>({x:e*w+w/2,y:t*w+w/2}),Ae=()=>{const e=new Set(l.SAFE_POSITIONS),t={0:0,13:1,26:2,39:3},n=l.SEAT_PALETTE,u=l.OUTER_TRACK_COORDS.map(([v,b],j)=>{const B=t[j],_=B!==void 0,z=e.has(j),te=_?n[B].hex:"#fbf6e9",ae=_?"rgba(255,255,255,.5)":"#c7b28a",Y=v*w,he=b*w,Re=z?`<text x="${Y+15}" y="${he+20}" text-anchor="middle" font-size="14" fill="${_?"#ffffff":"#d97706"}" font-weight="900">\u2605</text>`:"";return`<rect x="${Y+1}" y="${he+1}" width="${w-2}" height="${w-2}" rx="4" fill="${te}" stroke="${ae}" stroke-width="1.2"/>${Re}`}).join("");let s="";[0,1,2,3].forEach(v=>{const b=n[v];l.HOME_LANE_COORDS[v].forEach(([j,B])=>{const _=j*w,z=B*w;s+=`<rect x="${_+1}" y="${z+1}" width="${w-2}" height="${w-2}" rx="4" fill="${b.hex}" fill-opacity="0.88" stroke="rgba(255,255,255,.45)" stroke-width="1.2"/>`})});const r=[{seat:0,x:0,y:9*w},{seat:1,x:0,y:0},{seat:2,x:9*w,y:0},{seat:3,x:9*w,y:9*w}].map(({seat:v,x:b,y:j})=>{const B=n[v],_=l.YARD_SLOTS[v].map(([te,ae])=>{const Y=ne([te,ae]);return`<circle cx="${Y.x}" cy="${Y.y}" r="18" fill="${B.dark}" fill-opacity=".22" stroke="${B.hex}" stroke-width="2.2"/>
                <circle cx="${Y.x}" cy="${Y.y}" r="13.5" fill="#ffffff" stroke="rgba(0,0,0,.08)" stroke-width="1"/>`}).join("");return`
        <g opacity="${!N.includes(v)?"0.45":"1"}">
          <rect x="${b+2}" y="${j+2}" width="${6*w-4}" height="${6*w-4}" rx="16" fill="url(#ldGrad_${v})" stroke="#f5d07a" stroke-width="2.4"/>
          <rect x="${b+20}" y="${j+20}" width="${6*w-40}" height="${6*w-40}" rx="14" fill="#fffdf7" stroke="rgba(255,255,255,.7)" stroke-width="2"/>
          ${_}
        </g>
      `}).join(""),L=`
      <g>
        <polygon points="180,270 270,270 225,225" fill="${n[0].hex}" stroke="#fef08a" stroke-width="1.8"/>
        <polygon points="180,180 180,270 225,225" fill="${n[1].hex}" stroke="#fef08a" stroke-width="1.8"/>
        <polygon points="180,180 270,180 225,225" fill="${n[2].hex}" stroke="#fef08a" stroke-width="1.8"/>
        <polygon points="270,180 270,270 225,225" fill="${n[3].hex}" stroke="#fef08a" stroke-width="1.8"/>
        <circle cx="225" cy="225" r="19" fill="url(#ldCrownGold)" stroke="#ffffff" stroke-width="2.2"/>
        <text x="225" y="231" text-anchor="middle" font-size="18" fill="#78350f">\u{1F451}</text>
      </g>
    `;return`
      <defs>
        <linearGradient id="ldGrad_0" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f87171"/><stop offset="100%" stop-color="#b91c1c"/></linearGradient>
        <linearGradient id="ldGrad_1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#34d399"/><stop offset="100%" stop-color="#047857"/></linearGradient>
        <linearGradient id="ldGrad_2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#b45309"/></linearGradient>
        <linearGradient id="ldGrad_3" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#60a5fa"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient>
        <radialGradient id="ldCrownGold" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#fef9c3"/><stop offset="65%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#b45309"/></radialGradient>
        <filter id="ldPawnShadow" x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow dx="0" dy="3.5" stdDeviation="2.4" flood-color="rgba(0,0,0,0.52)"/>
        </filter>
      </defs>
      <rect x="0" y="0" width="450" height="450" rx="18" fill="#efe3c8"/>
      ${u}
      ${s}
      ${r}
      ${L}
    `},q=typeof openFullScreenGameView=="function"?openFullScreenGameView({gameId:"ludo",title:"Ludo Royal",subMeta:`Room ${y}`,statusText:c?"Spectating":"Your Turn",statusTone:"turn",themeClass:"gfs-theme-ludo",html:`
          <div class="ld-stage" id="ldStage" data-testid="ludo-stage">
            ${c?`
              <div class="sg-spectate-banner" data-testid="ludo-spectate-banner">
                <span>\u{1F441}\uFE0F Spectating <b>${esc(O[0].name)}</b> \xB7 Room ${esc(y)}</span>
                <button type="button" class="btn sm ghost" id="ldSpecExit">Exit View</button>
              </div>
            `:""}

            <div class="ld-top-bar">
              <div class="ld-tl">
                <button type="button" class="jk-ghost-icon" id="ldExitBtn" aria-label="Leave Ludo Royal">\u2039</button>
                <div class="ld-id-block">
                  <b>Ludo Royal ${P==="1v1"?"1v1":"4P"}</b>
                  <small>Room ${esc(y)} ${E>0?`\xB7 \u{1FA99} ${fmtNum(g)} Pot`:"\xB7 Free Table"}</small>
                </div>
              </div>
              <div class="ld-tr">
                <button type="button" class="jk-mini-pill" id="ldRulesBtn" title="Ludo Rules" aria-label="Ludo Rules">\u{1F4D6}</button>
                <button type="button" class="jk-invite-pill" id="ldInviteBtn" aria-label="Invite Friends">+ Invite</button>
                <button type="button" class="jk-mini-pill" id="ldQvBtn" title="Quick Voice" aria-label="Quick Voice">\u{1F5E3}\uFE0F</button>
              </div>
            </div>

            <div class="ld-status-strip" id="ldStatusStrip">
              <span class="ld-turn-dot" id="ldTurnDot"></span>
              <span class="ld-status-txt" id="ldStatusTxt">${esc(I)}</span>
              <span class="ld-timer-pill" id="ldTimerPill">15s</span>
            </div>

            <div class="ld-arena-wrap">
              <div class="ld-players-top" id="ldPlayersTop"></div>

              <div class="ld-wood-frame">
                <span class="ld-rivet tl"></span><span class="ld-rivet tr"></span>
                <span class="ld-rivet bl"></span><span class="ld-rivet br"></span>
                <div class="ld-roll-callout" id="ldRollCallout" data-testid="ludo-roll-callout" hidden aria-live="polite"></div>
                <svg class="ld-board-svg" id="ldBoardSvg" viewBox="0 0 450 450" role="img" aria-label="Ludo Royal 3D Board">
                  <g id="ldStaticLayer">${Ae()}</g>
                  <g id="ldTokensLayer"></g>
                  <g id="ldFxLayer"></g>
                </svg>
              </div>

              <div class="ld-players-bot" id="ldPlayersBot"></div>
            </div>

            <div class="ld-control-dock">
              <button type="button" class="ld-dice-pad" id="ldDiceBtn" data-testid="ludo-dice-btn" aria-label="Roll Dice">
                <div class="ld-dice-cube" id="ldDiceCube">${ludoDiceFaceSvg(6)}</div>
                <div class="ld-dice-meta">
                  <b id="ldDiceLbl">${c?"LIVE VIEW":"ROLL DICE"}</b>
                  <small id="ldDiceSub">${c?"Watching live turns":"Tap to roll"}</small>
                </div>
              </button>
              <button type="button" class="ld-mic-btn" id="ldMicBtn" aria-pressed="false" aria-label="Toggle Microphone">
                <span>\u{1F507}</span><small>Mic</small>
              </button>
            </div>

            <div class="ld-chat-host" id="ldChatHost"></div>
          </div>
        `}):modal("\u{1F3B2} Ludo Royal",'<div id="ldStage"></div>'),f=q.root||q,ke=()=>{clearInterval(ge),clearTimeout(de),clearTimeout(oe),clearTimeout(Ce),clearTimeout(ce),K&&(cancelAnimationFrame(K),K=0)},we=()=>{const e=$("#ldRollCallout",f);if(e){if(!d||h){e.hidden=!0;return}e.hidden=!1,e.style.setProperty("--rc",d.colorHex||"#fbbf24"),e.classList.toggle("is-rolling",!!d.rolling),e.innerHTML=`
      <span class="ld-rc-die ${d.rolling?"spin":""}">${ludoDiceFaceSvg(d.value)}</span>
      <span class="ld-rc-txt">
        <b>${esc(d.name)}</b>
        <em>${d.rolling?"Rolling dice\u2026":`Rolled ${d.value}!`}</em>
      </span>
      <span class="ld-rc-num" data-testid="ludo-roll-value">${d.rolling?"\u2026":d.value}</span>
    `}},fe=(e,t)=>{const n=f.querySelector(`[data-ld-seat-card="${e}"]`);if(!n)return;const u=n.querySelector(".ld-seat-bubble");u&&u.remove();const s=document.createElement("div");s.className="ld-seat-bubble",s.textContent=t,n.appendChild(s),setTimeout(()=>{s.parentNode&&s.remove()},2500)},ye=()=>{const e=o.players[o.turnIdx],t=s=>{const a=o.players.find(b=>b.seat===s);if(!a)return'<div class="ld-seat-spacer"></div>';const r=e&&e.seat===a.seat&&!h,L=o.tokens.filter(b=>b.owner===a.seat&&b.zone==="home").length,v=d&&d.seat===a.seat&&!h;return`
        <div class="ld-seat-card ${r?"active":""}" data-ld-seat-card="${a.seat}" style="--sc:${a.color.hex}">
          <div class="ld-sc-av">${ludoAvatarHtml(a.avatar)}</div>
          <div class="ld-sc-info">
            <b>${esc(a.name)}</b>
            <small>\u{1F451} ${L}/4</small>
          </div>
          ${v?`<span class="ld-seat-dice-badge ${d.rolling?"is-rolling":""}" data-testid="ludo-seat-dice-${a.seat}" aria-label="${esc(a.name)} rolled ${d.value}">\u{1F3B2} ${d.rolling?"\u2026":d.value}</span>`:r?'<span class="ld-sc-turn">TURN</span>':""}
        </div>
      `},n=$("#ldPlayersTop",f),u=$("#ldPlayersBot",f);n&&(n.innerHTML=t(1)+t(2)),u&&(u.innerHTML=t(0)+t(3))},Le=()=>{const e=$("#ldTokensLayer",f),t=$("#ldFxLayer",f);if(!e)return;const n=new Set(R==="pick"?V.map(r=>r.tokenId):[]),u=new Map;o.tokens.forEach(r=>{if(G&&G.tokenId===r.id)return;const L=l.getTokenCoord(r),v=`${L[0].toFixed(1)},${L[1].toFixed(1)}`;u.has(v)||u.set(v,[]),u.get(v).push(r)});const s=[[0,0],[-6,-5],[6,-5],[-6,5],[6,5]],a=o.tokens.slice().sort((r,L)=>{const v=n.has(r.id)?2:G?.tokenId===r.id?3:0,b=n.has(L.id)?2:G?.tokenId===L.id?3:0;return v-b});e.innerHTML=a.map(r=>{const L=l.SEAT_PALETTE[r.owner];let v,b,j=0;if(G&&G.tokenId===r.id)v=G.x,b=G.y,j=G.lift||0;else{const z=l.getTokenCoord(r),te=ne(z),ae=`${z[0].toFixed(1)},${z[1].toFixed(1)}`,Y=u.get(ae)||[r],he=Y.indexOf(r),[Re,De]=Y.length>1?s[he%s.length]||[0,0]:[0,0];v=te.x+Re,b=te.y+De}const B=n.has(r.id)&&!c,_=r.zone==="home"?.78:B?1.12:.96;return`
        <g class="ld-pawn ${B?"is-movable":""}" data-ld-token="${r.id}" transform="translate(${v.toFixed(1)},${(b-j).toFixed(1)}) scale(${_})" filter="url(#ldPawnShadow)" style="cursor:${B?"pointer":"default"}">
          ${B?'<circle cx="0" cy="1" r="16" fill="none" stroke="#fef08a" stroke-width="2.6" class="ld-pawn-halo"/>':""}
          <ellipse cx="0" cy="9" rx="10.5" ry="4.5" fill="${L.dark}"/>
          <path d="M-9.5 7 C-9 -3, -5 -9, 0 -13 C5 -9, 9 -3, 9.5 7 Z" fill="${L.hex}" stroke="#ffffff" stroke-width="1.6"/>
          <circle cx="0" cy="-9.5" r="5.6" fill="${L.hex}" stroke="#ffffff" stroke-width="1.6"/>
          <ellipse cx="-2.2" cy="-11" rx="2.1" ry="1.3" fill="rgba(255,255,255,.78)"/>
        </g>
      `}).join(""),t&&(t.innerHTML=se?`<g transform="translate(${se.x.toFixed(1)},${se.y.toFixed(1)})">
            <circle r="22" fill="none" stroke="${se.color}" stroke-width="3.5" opacity=".9"/>
            <text y="6" text-anchor="middle" font-size="18">\u{1F4A5}</text>
          </g>`:"")},Me=()=>{const e=o.players[o.turnIdx],t=$("#ldTurnDot",f),n=$("#ldStatusTxt",f),u=$("#ldDiceBtn",f),s=$("#ldDiceCube",f),a=$("#ldDiceLbl",f),r=$("#ldDiceSub",f);t&&e&&(t.style.background=e.color.hex),n&&(n.textContent=I),s&&(s.innerHTML=ludoDiceFaceSvg(m),s.classList.toggle("is-rolling",R==="rolling"));const L=!c&&!h&&e&&H(e)&&R==="roll",v=!!(e&&!H(e)),b=!!(d&&e&&d.seat===e.seat&&(v||c));u&&(u.disabled=!L,u.classList.toggle("ready",L),u.classList.toggle("opp-rolling",R==="rolling"&&v)),a&&(R==="rolling"&&e?a.textContent=`${e.name} ROLLING\u2026`:b&&!d.rolling?a.textContent=`${d.name} ROLLED ${d.value}!`:c?a.textContent=`LIVE \xB7 ${m}`:L?a.textContent="TAP TO ROLL":R==="pick"&&H(e)?a.textContent=`YOU ROLLED ${m}!`:a.textContent=e?`${e.name} \xB7 \u{1F3B2} ${m}`:"LUDO"),r&&(R==="rolling"&&e?r.textContent=v?"Opponent rolling dice\u2026":"Rolling dice\u2026":b&&!d.rolling?r.textContent=`Landed on ${d.value} \xB7 Moving pawn\u2026`:c?r.textContent="Spectator View Active":L?r.textContent="Your Turn \xB7 Tap Dice":R==="pick"&&H(e)?r.textContent="Tap a glowing pawn to move":k&&e&&!e.isBot?r.textContent=`Live PvP \xB7 Waiting for ${e.name}\u2026`:r.textContent="Wait for turn\u2026"),we()},D=()=>{ye(),Le(),Me()},je=(e,t,n)=>{if(!t||!t.length){n();return}const s=[ne(l.getTokenCoord(e)),...t.map(b=>b.zone==="track"?ne(l.OUTER_TRACK_COORDS[b.pos]):b.zone==="homeLane"?ne(l.HOME_LANE_COORDS[e.owner][b.homeIdx]):ne(l.HOME_FINISH_COORDS[e.owner]))];let a=0,r=performance.now();const L=125,v=b=>{if(h){K=0;return}const j=Math.min(1,(b-r)/L),B=s[a],_=s[a+1],z=B.x+(_.x-B.x)*j,te=B.y+(_.y-B.y)*j,ae=Math.sin(j*Math.PI)*14;G={tokenId:e.id,x:z,y:te,lift:ae},Le(),j<1?K=requestAnimationFrame(v):(typeof playSfx=="function"&&playSfx("pawnStep"),a++,a<s.length-1?(r=b,K=requestAnimationFrame(v)):(G=null,K=0,n()))};K=requestAnimationFrame(v)},Be=e=>{h=!0,R="over",ke();const t=o.players.find(a=>a.seat===e)||o.players[0],n=!c&&t.seat===ve;let u={headline:n?"\u{1F451} ROYAL VICTORY!":`\u{1F3C6} ${t.name} WINS!`,detail:c?"Spectated match complete!":n?E>0?`Won +${fmtNum(g)} \u{1FA99}!`:"All 4 pawns reached the Royal Crown!":"Better luck next match!"};c?typeof playSfx=="function"&&playSfx("duelWin"):typeof settleArenaMatchOutcome=="function"?u=settleArenaMatchOutcome(n?"win":"lose",E,48,40,14):(n&&E>0&&typeof addCoins=="function"?addCoins(g,"Ludo Royal Win",!0):n&&typeof addExp=="function"&&addExp(40),typeof playSfx=="function"&&playSfx(n?"duelWin":"matchLose")),n&&typeof spawnArenaSparks=="function"&&spawnArenaSparks($("#ldStage",f),"#fde047",18);const s=document.createElement("div");s.className="uno-go-overlay",s.innerHTML=`
      <div class="uno-go-card">
        <h3 class="uno-go-h">${n?"\u{1F451} ROYAL VICTORY!":`\u{1F3C6} ${esc(t.name)} WINS!`}</h3>
        <p class="uno-go-sub">${esc(u.headline)} \xB7 ${esc(u.detail)}</p>
        <div class="uno-go-actions" style="margin-top:14px">
          <button type="button" class="uno-go-exit" id="ldGoExit">Exit</button>
          <button type="button" class="uno-go-again" id="ldGoAgain">${c?"Watch Another":"Play Again"}</button>
        </div>
      </div>
    `,f.appendChild(s),$("#ldGoExit",s).onclick=()=>q.close(),$("#ldGoAgain",s).onclick=()=>{q.close(),launchLudoGame({...p,mode:P,stake:c?0:E,botTier:T,roomCode:y,spectate:c,spectateHost:U})}},be=(e,t)=>{if(h||R!=="pick"&&!t)return;const n=o.players[o.turnIdx],u=V.find(a=>a.tokenId===e)||(t?l.getLegalMoves(o,n.seat,m).find(a=>a.tokenId===e):null);if(!n||!u)return;const s=o.tokens.find(a=>a.id===e);s&&(R="animating",clearTimeout(de),V=[],D(),je(s,u.path,()=>{if(h)return;const a=l.applyMove(o,n.seat,e,m);if(!a.ok){l.advanceTurn(o,!1),k&&A&&!t&&A.pushState({event:"turn",state:ie(),statusText:I}),ee();return}if(a.capturedTokens.length){const r=ne(l.getTokenCoord(s));se={x:r.x,y:r.y,color:n.color.hex},typeof playSfx=="function"&&playSfx("capture"),fe(n.seat,"\u{1F4A5} Captured! Bonus Roll!"),X&&X.pushMessage("Table",`\u{1F4A5} ${n.name} captured a rival pawn!`,{system:!0}),setTimeout(()=>{se=null,Le()},520)}else a.enteredHome&&(typeof playSfx=="function"&&playSfx("rowClear"),fe(n.seat,"\u{1F451} Home Crown! +1 Roll!"));if(a.winnerSeat!==null){k&&A&&!t&&A.pushState({event:"move",actorSeat:n.seat,tokenId:e,dice:m,captured:a.capturedTokens.length>0,enteredHome:a.enteredHome,winnerSeat:a.winnerSeat,state:ie(),statusText:`\u{1F3C6} ${n.name} won!`}),D(),Be(a.winnerSeat);return}I=a.bonusTurn?`${n.color.emoji} ${n.name} earned a Bonus Roll!`:`${o.players[o.turnIdx].color.emoji} ${o.players[o.turnIdx].name}'s turn`,k&&A&&!t&&A.pushState({event:"move",actorSeat:n.seat,tokenId:e,dice:m,captured:a.capturedTokens.length>0,enteredHome:a.enteredHome,bonusTurn:a.bonusTurn,winnerSeat:null,state:ie(),statusText:I}),ee()}))},Te=()=>{if(h||R!=="roll")return;const e=o.players[o.turnIdx];if(!e||!H(e)&&!xe(e))return;R="rolling",clearTimeout(de),clearTimeout(ce),typeof playSfx=="function"&&playSfx("diceRoll"),d={seat:e.seat,name:e.name,colorHex:e.color.hex,value:m,rolling:!0,ts:Date.now()},I=`${e.color.emoji} ${e.name} rolling dice\u2026`,D();let t=0;const n=()=>{if(!h)if(t++,m=1+Math.floor(Math.random()*6),d={seat:e.seat,name:e.name,colorHex:e.color.hex,value:m,rolling:t<6,ts:Date.now()},ye(),Me(),t<6)Ce=setTimeout(n,75);else{if(o.tokens.filter(s=>s.owner===e.seat&&s.zone==="base").length===4&&Math.random()<.28&&(m=6),d={seat:e.seat,name:e.name,colorHex:e.color.hex,value:m,rolling:!1,ts:Date.now()},ce=setTimeout(()=>{d&&Date.now()-d.ts>=2100&&(d=null,ye(),we())},2200),l.checkThreeSixesForfeit(o,m)){I=`\u26A0\uFE0F ${e.name} rolled three 6s! Turn passed.`,fe(e.seat,"Three 6s! \u{1F605}"),typeof playSfx=="function"&&playSfx("duelWrong"),k&&A&&A.pushState({event:"roll",actorSeat:e.seat,dice:m,lastRollInfo:d,noMove:!0,state:ie(),statusText:I}),D(),oe=setTimeout(()=>{h||ee()},950);return}if(V=l.getLegalMoves(o,e.seat,m),!V.length){I=`${e.color.emoji} ${e.name} rolled \u{1F3B2} ${m} \u2014 no legal move`,l.advanceTurn(o,!1),k&&A&&A.pushState({event:"roll",actorSeat:e.seat,dice:m,lastRollInfo:d,noMove:!0,state:ie(),statusText:I}),D(),oe=setTimeout(()=>{h||ee()},950);return}if(R="pick",k&&A&&A.pushState({event:"roll",actorSeat:e.seat,dice:m,lastRollInfo:d,noMove:!1,state:ie(),statusText:`${e.color.emoji} ${e.name} rolled \u{1F3B2} ${m}!`}),xe(e)){I=`${e.color.emoji} ${e.name} rolled \u{1F3B2} ${m}!`,D();const s=l.chooseBotMove(o,e.seat,m,T);oe=setTimeout(()=>{!h&&s&&be(s.tokenId)},680)}else H(e)&&(V.length===1?(I=`You rolled \u{1F3B2} ${m} \xB7 Moving pawn\u2026`,D(),oe=setTimeout(()=>{h||be(V[0].tokenId)},300)):(I=`You rolled \u{1F3B2} ${m}! Tap a glowing pawn`,D(),de=setTimeout(()=>{if(!h&&R==="pick"&&V.length&&H(e)){const s=l.chooseBotMove(o,e.seat,m,"standard");s&&be(s.tokenId)}},$e)))}};n()},ee=()=>{if(h)return;ke(),R="roll",V=[];const e=o.players[o.turnIdx];Ie=Date.now()+$e;const t=$("#ldTimerPill",f);ge=setInterval(()=>{if(h){clearInterval(ge);return}const n=Math.max(0,Math.ceil((Ie-Date.now())/1e3));t&&(t.textContent=`${n}s`)},250),xe(e)?(I=`${e.color.emoji} ${e.name}'s turn\u2026`,D(),oe=setTimeout(()=>{h||Te()},620)):H(e)?(typeof playSfx=="function"&&playSfx("turnStart"),I="Your Turn \u2014 Tap Dice to Roll!",D(),k||(de=setTimeout(()=>{!h&&R==="roll"&&H(e)&&Te()},$e))):(I=`${e.color.emoji} Waiting for ${e.name} to roll\u2026`,D())};if(k&&Z&&typeof window.createLiveMatchSync=="function"){const e=o.players.filter(t=>!t.isBot&&t.uid!==i).map(t=>t.uid);A=window.createLiveMatchSync({roomId:Z,roomCode:y,gameId:"ludo",myUid:i,myName:x.name,oppUids:e,onLeaveRequest:()=>q.close(),onState:t=>{h||!t||(t.event==="roll"?(m=Number(t.dice||m),t.lastRollInfo&&(d={...t.lastRollInfo,ts:Date.now()},clearTimeout(ce),ce=setTimeout(()=>{d&&Date.now()-d.ts>=2100&&(d=null,ye(),we())},2200)),typeof playSfx=="function"&&playSfx("diceRoll"),t.statusText&&(I=t.statusText),t.noMove&&t.state?(Se(t.state),D(),oe=setTimeout(()=>{h||ee()},750)):D()):t.event==="move"?(m=Number(t.dice||m),t.statusText&&(I=t.statusText),t.state&&Se(t.state),t.captured&&typeof playSfx=="function"?playSfx("capture"):t.enteredHome&&typeof playSfx=="function"?playSfx("rowClear"):typeof playSfx=="function"&&playSfx("pawnStep"),t.winnerSeat!==null&&t.winnerSeat!==void 0?(D(),Be(t.winnerSeat)):ee()):t.state&&(Se(t.state),t.statusText&&(I=t.statusText),ee()))}}),A.mountConnectionBanner($("#ldStage",f)||f)}const Pe=$("#ldBoardSvg",f);Pe&&(Pe.onclick=e=>{const t=o.players[o.turnIdx];if(c||R!=="pick"||!H(t))return;const n=e.target.closest("[data-ld-token]");if(!n)return;const u=n.dataset.ldToken;if(!V.some(s=>s.tokenId===u)){typeof playSfx=="function"&&playSfx("duelWrong");return}be(u)});const Ee=$("#ldDiceBtn",f);Ee&&(Ee.onclick=()=>{const e=o.players[o.turnIdx];!c&&R==="roll"&&H(e)&&Te()}),$("#ldExitBtn",f)&&($("#ldExitBtn",f).onclick=()=>q.close()),$("#ldSpecExit",f)&&($("#ldSpecExit",f).onclick=()=>q.close()),$("#ldRulesBtn",f)&&($("#ldRulesBtn",f).onclick=()=>openLudoRulesModal()),$("#ldInviteBtn",f)&&($("#ldInviteBtn",f).onclick=()=>openLudoInviteModal({mode:P,stake:E,roomCode:y})),$("#ldQvBtn",f)&&($("#ldQvBtn",f).onclick=e=>{e.stopPropagation(),typeof QuickVoice<"u"&&QuickVoice.openPanel($("#ldQvBtn",f),"ludo_snakes",(t,n)=>{fe(ve,`${n} ${t}`),X&&X.pushMessage(me?.name||"You",`${n} ${t}`,{spectate:c})})});let ue=!1;const pe=$("#ldMicBtn",f);pe&&(pe.onclick=()=>{ue=!ue,pe.classList.toggle("on",ue),pe.setAttribute("aria-pressed",ue?"true":"false"),pe.innerHTML=ue?"<span>\u{1F399}\uFE0F</span><small>Live</small>":"<span>\u{1F507}</span><small>Mic</small>",typeof playSfx=="function"&&playSfx("tap")});const Oe=$("#ldChatHost",f);return Oe&&typeof createInGameChatWidget=="function"&&(X=createInGameChatWidget({roomCode:y,gameId:"ludo",spectate:c,quickLines:["Roll a 6! \u{1F3B2}","Nice capture! \u{1F4A5}","Safe star! \u2605","Good game! \u{1F44F}","Watch out! \u{1F60E}"],onMessage:e=>{e.system||fe(ve,e.text)}}),X.mount(Oe)),q.onclose=()=>{h=!0,ke(),A&&A.destroy(),X&&X.destroy(),!c&&typeof setMyLiveActivity=="function"&&setMyLiveActivity({type:"online"}),typeof QuickVoice<"u"&&QuickVoice.closePanel()},ee(),q}window.launchLudoGame=launchLudoGame;