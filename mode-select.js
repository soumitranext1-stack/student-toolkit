"use strict";const MODE_CODE_PREFIX={budget_clash:"BC",couple_arena:"CP",pool_8ball:"PL",jackaroo:"JK",uno:"UN",chess_blitz:"CH",tile_race:"TR",trap_door:"TD",mind_clash:"MC",pocket_territory:"PT",ludo:"LU",number_match:"NM"};function genGameRoomCode(f){return(MODE_CODE_PREFIX[f]||"SG")+Math.floor(1e3+Math.random()*9e3)}function recordMatchHistory(f,b,a,t){try{if(typeof online<"u"&&online&&typeof db<"u"&&db&&typeof F<"u"&&F&&typeof uid<"u"){const e="m_"+Date.now().toString(36)+Math.random().toString(36).slice(2,5);dbOp(()=>F.setDoc(F.doc(db,"match_history",e),{id:e,uid,name:typeof me<"u"&&me.name||"Player",gameId:f,outcome:b,stake:Number(a||0),modeType:t||"bot",ts:Date.now()}))}}catch{}}window.recordMatchHistory=recordMatchHistory;const _MS_FALLBACK_BUNDLES={ludo:["ludo-rules.js?v=30","ludo.js?v=30"],number_match:["number-match-rules.js?v=30","number-match.js?v=30"],jackaroo:["jackaroo-rules.js?v=30","jackaroo.js?v=30"],uno:["uno-rules.js?v=30","uno.js?v=30"],pool_8ball:["pool-8ball.js?v=30"],chess_blitz:["chess-arena.js?v=30"],tile_race:["voice-narrator.js?v=30","arcade-games.js?v=30"],trap_door:["voice-narrator.js?v=30","arcade-games.js?v=30"],mind_clash:["voice-narrator.js?v=30","arcade-games.js?v=30"],pocket_territory:["voice-narrator.js?v=30","arcade-games.js?v=30"],budget_clash:["voice-narrator.js?v=30","budget-clash.js?v=30"],couple_arena:["voice-narrator.js?v=30","budget-clash.js?v=30","couple-arena.js?v=30"]};function _msLoadScriptDirect(f){return new Promise((b,a)=>{const t=f.split("?")[0];if([...document.scripts].some(r=>(r.getAttribute("src")||"").split("?")[0]===t))return b(!0);const e=document.createElement("script");e.src=f,e.async=!1,e.onload=()=>b(!0),e.onerror=()=>a(new Error("Failed to load "+t)),document.head.appendChild(e)})}async function _msEnsureGameReady(f){if(typeof ensureGameModule=="function"&&await ensureGameModule(f))return!0;const b=_MS_FALLBACK_BUNDLES[f];if(!b||!b.length)return!0;try{for(const a of b)await _msLoadScriptDirect(a);return!0}catch(a){return console.warn("Fallback game loader error:",a),!1}}async function launchStandardizedGame(f,b){const a=b||{};if(typeof window.guardVrBeforeGameLaunch=="function"){const A=typeof ARENA_GAMES<"u"?ARENA_GAMES.find(g=>g.id===String(f||"").trim().toLowerCase()):null,j=a.gameName||A&&A.name||String(f||"Game");if(window.guardVrBeforeGameLaunch(j,()=>{launchStandardizedGame(f,{...a,bypassVrGuard:!0})},a))return!1}let t=String(f||"").trim().toLowerCase(),e=a.subMode||a.mode||"";t==="couple_mind_sync"?(t="couple_arena",e=e||"mind_sync"):t==="couple_truth_dare"?(t="couple_arena",e=e||"truth_dare"):t==="couple_most_likely"?(t="couple_arena",e=e||"most_likely"):t==="couple_love_meter"&&(t="couple_arena",e=e||"love_meter");const r=Math.max(0,Math.floor(Number(a.stake||0))),x=a.botTier||(r>0?"pro":"standard"),w=a.roomCode||genGameRoomCode(t),v=String(a.roomId||"").trim(),S=typeof a.isHost=="boolean"?a.isHost:!0,k=a.rival||null,p=Array.isArray(a.invitedFriends)?a.invitedFriends:[],l=Array.isArray(a.seatRoster)?a.seatRoster:[],d=a.modeType||"bot",c=!!a.stakeDeducted,y={modeType:d,botTier:x,stake:r,stakeDeducted:c,roomCode:w,roomId:v,isHost:S,rival:k,invitedFriends:p,seatRoster:l};if(!await _msEnsureGameReady(t))return typeof toast=="function"&&toast("Could not load game. Please refresh & try again."),!1;let m=null,u=!1;return t==="budget_clash"&&typeof launchBudgetClash=="function"?(u=!0,m=launchBudgetClash({...y,subMode:e||"ten_vs_cr"})):t==="couple_arena"&&typeof launchCoupleArena=="function"?(u=!0,m=launchCoupleArena({...y,subMode:e||"mind_sync"})):t==="pool_8ball"&&typeof launchPool8BallPro=="function"?(u=!0,m=launchPool8BallPro(y)):t==="jackaroo"&&typeof launchJackaroo=="function"?(u=!0,m=launchJackaroo(r,k,e==="2v2"?"2v2":"1v1",x,w,{modeType:d,roomId:v,isHost:S,seatRoster:l,invitedFriends:p})):t==="uno"&&typeof launchUnoGame=="function"?(u=!0,m=launchUnoGame(r,k,e||(d==="pvp"?"1v1":"classic"),x,w,{modeType:d,roomId:v,isHost:S,seatRoster:l,invitedFriends:p})):t==="chess_blitz"&&typeof launchChessBlitzArena=="function"?(u=!0,m=launchChessBlitzArena(y)):t==="tile_race"&&typeof launchTileRace=="function"?(u=!0,m=launchTileRace(y)):t==="trap_door"&&typeof launchTrapDoorDuel=="function"?(u=!0,m=launchTrapDoorDuel(y)):t==="mind_clash"&&typeof launchMindClash=="function"?(u=!0,m=launchMindClash(y)):t==="pocket_territory"&&typeof launchPocketTerritory=="function"?(u=!0,m=launchPocketTerritory(y)):t==="ludo"&&typeof launchLudoGame=="function"?(u=!0,m=launchLudoGame({...y,mode:e==="1v1"?"1v1":"4p"})):t==="number_match"&&typeof launchNumberMatch=="function"?(u=!0,m=launchNumberMatch({...y,mode:e==="duel"?"duel":"classic"})):t==="blitz_dots"&&typeof launchBlitzDots=="function"?(u=!0,m=launchBlitzDots(r,k,x,y)):t==="squad_arena"&&typeof launchSquadTrivia=="function"?(u=!0,m=launchSquadTrivia(r,k,x,y)):t==="undercover"&&typeof launchUndercoverSpy=="function"?(u=!0,m=launchUndercoverSpy(r,x,y)):(t==="ludo_snakes"||t==="ludo_express")&&typeof launchLudoExpress=="function"&&(u=!0,m=launchLudoExpress(r,k,x,y)),u?m||!0:(typeof toast=="function"&&toast("Could not start "+(t||"game")+". Please refresh once."),!1)}window.launchStandardizedGame=launchStandardizedGame;function openVisualModeSelect(f,b,a){const t=window.ArcadeRules,e=(typeof ARENA_GAMES<"u"?ARENA_GAMES.find(o=>o.id===f):null)||ARENA_GAMES[0],r=a||{};if(typeof window.guardVrBeforeGameLaunch=="function"&&window.guardVrBeforeGameLaunch(e&&e.name||String(f||"Game"),()=>{openVisualModeSelect(f,b,{...r,bypassVrGuard:!0})},r))return null;const x=r.rival||(b&&typeof allUsers=="function"?allUsers().find(o=>o.uid===b):null);let w=r.initialTab||(x?"pvp":"bot"),v="normal";const S=t?t.PLAYER_VS_BETS:[25,50,100,250],k=t?t.MODE_HARD_BOT_COST:50;let p=r.stake>0?Number(r.stake):S[0],l=r.stake>0?Number(r.stake):0,d=r.mode||(e.modes&&e.modes[0]?e.modes[0].id:""),c=String(r.roomCode||genGameRoomCode(e.id)).toUpperCase();if(w==="invite"){if(r.roomCode&&r.joinExisting&&typeof window.joinAndOpenWaitingLobby=="function")return window.joinAndOpenWaitingLobby({roomCode:r.roomCode,roomId:r.roomId||"",gameId:e.id,mode:d,stake:l}),null;if(typeof window.createAndOpenWaitingLobby=="function")return window.createAndOpenWaitingLobby({gameId:e.id,gameName:e.name,subMode:d,stake:l}),null}const y='<svg viewBox="0 0 36 36" width="32" height="32" fill="none" aria-hidden="true"><rect x="6" y="10" width="24" height="19" rx="6" fill="#1e293b" stroke="#38bdf8" stroke-width="2.2"/><circle cx="14" cy="19" r="2.6" fill="#38bdf8"/><circle cx="22" cy="19" r="2.6" fill="#38bdf8"/><path d="M14 24.5h8" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/><path d="M18 10V6" stroke="#38bdf8" stroke-width="2.2" stroke-linecap="round"/><circle cx="18" cy="5" r="2.2" fill="#fde047"/></svg>',U='<svg viewBox="0 0 36 36" width="32" height="32" fill="none" aria-hidden="true"><path d="M8 28l18-18M22 8h6v6" stroke="#fbbf24" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M28 28L10 10M14 8H8v6" stroke="#f43f5e" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="18" cy="18" r="4.2" fill="#fde047" stroke="#78350f" stroke-width="1.5"/></svg>',m='<svg viewBox="0 0 36 36" width="32" height="32" fill="none" aria-hidden="true"><circle cx="14" cy="13" r="4.8" fill="#34d399" stroke="#ecfdf5" stroke-width="1.6"/><path d="M6.5 27c1-4.8 4.4-7.2 7.5-7.2s6.5 2.4 7.5 7.2" fill="#059669" stroke="#a7f3d0" stroke-width="1.6" stroke-linecap="round"/><path d="M27 12v8M23 16h8" stroke="#fde047" stroke-width="2.6" stroke-linecap="round"/></svg>',u=window.ShowGamesRules&&(window.ShowGamesRules.EXCLUSIVE_REWARDS||window.ShowGamesRules.GAME_EXCLUSIVE_REWARDS),A=u&&u[e.id]||[],j=A.length?`
    <div class="ms-excl-strip" data-testid="ms-exclusive-rewards">
      <div class="ms-excl-head">
        <span>\u2728 EXCLUSIVE GAME REWARDS</span>
        <small>Only obtainable here</small>
      </div>
      <div class="ms-excl-list">
        ${A.map(o=>{const s=typeof isUnlocked=="function"&&isUnlocked(`${o.kind}:${o.value}`);return`<div class="ms-excl-item ${s?"is-owned":""}">
            <span class="ms-excl-ico">${o.icon}</span>
            <div class="ms-excl-meta">
              <b>${esc(o.label||o.name||"")}</b>
              <small>${esc(o.unlockRule||o.desc||"")}</small>
            </div>
            <span class="ms-excl-pill">${s?"Owned \u2713":"Exclusive"}</span>
          </div>`}).join("")}
      </div>
    </div>
  `:"",B=e.id==="budget_clash"||e.id==="couple_arena",g=openFullScreenGameView({gameId:e.id+"_mode_select",title:e.name,subMeta:`\u{1FA99} ${fmtNum(me.coins)}`,statusText:"Select Mode",statusTone:"neutral",themeClass:"gfs-theme-lobby",html:`
      <div class="ms-shell" id="msShell" data-testid="mode-select-screen">
        <div class="ms-hero-banner">
          ${typeof renderArenaBannerArt=="function"?renderArenaBannerArt(e):""}
          <div class="ms-hero-scrim" style="justify-content:flex-end">
            <span class="ms-wallet-badge" id="msWalletBadge">\u{1FA99} ${fmtNum(me.coins)}</span>
          </div>
        </div>

        ${j}

        <div class="ms-mode-grid" role="tablist" aria-label="Game Mode">
          <button type="button" class="ms-mode-card ${w==="bot"?"on":""}" data-mstype="bot" data-testid="mode-btn-bot">
            <span class="ms-mode-ico">${y}</span>
            <b>Practice vs Bot</b>
          </button>
          <button type="button" class="ms-mode-card ${w==="pvp"?"on":""}" data-mstype="pvp" data-testid="mode-btn-pvp">
            <span class="ms-mode-ico">${U}</span>
            <b>Coin Match</b>
          </button>
          <button type="button" class="ms-mode-card ${w==="invite"?"on":""}" data-mstype="invite" data-testid="mode-btn-invite">
            <span class="ms-mode-ico">${m}</span>
            <b>Invite Friend</b>
          </button>
        </div>

        ${e.modes&&e.modes.length?`
          <div class="ms-format-row" id="msFormatRow">
            ${e.modes.map(o=>`<button type="button" class="ms-fmt-btn ${o.id===d?"on":""}" data-msfmt="${esc(o.id)}">${esc(o.label)}</button>`).join("")}
          </div>
        `:""}

        <div class="ms-panel" id="msPanel"></div>

        <div class="ms-join-row" style="margin-top:10px">
          <input id="msQuickJoinIn" maxlength="12" placeholder="Have a Friend's Room Code? (e.g. LU6717)" aria-label="Friend room code">
          <button type="button" class="btn sm ok" id="msQuickJoinBtn">Join</button>
        </div>
      </div>
    `}),G=()=>typeof buildRoomInviteUrl=="function"?buildRoomInviteUrl({gameId:e.id,roomCode:c,mode:d}):`?room=${encodeURIComponent(c)}&game=${encodeURIComponent(e.id)}`,T=()=>{if(typeof persistMpRoom!="function")return;const o=typeof mpRooms<"u"&&Array.isArray(mpRooms)?mpRooms.find(E=>String(E.code||"").toUpperCase()===c):null;if(o)return o;const s=Date.now(),_={id:"room_"+c.toLowerCase()+"_"+s.toString(36),code:c,mode:e.id,subMode:d,tierLabel:e.name,entryCoins:l,maxPlayers:d==="2v2"||d==="4p"?4:2,hostUid:uid,hostName:me.name||"Player",status:"waiting",seed:c+"_"+s,roundNo:1,createdAt:s,updatedAt:s,players:{[uid]:{uid,name:me.name||"Player",avatar:me.avatar||"\u{1F98A}",frame:me.frame||"none",score:0,finished:!1,joinedAt:s}},chat:[{id:"sys_"+s,type:"sys",text:`${me.name||"Player"} created ${e.name} room ${c}`,ts:s}]};return persistMpRoom(_),_},R=()=>{const o=$("#msPanel",g);if(!o)return;const s=Math.max(0,Math.floor(Number(me.coins||0)));if($("#msWalletBadge",g)&&($("#msWalletBadge",g).textContent=`\u{1FA99} ${fmtNum(s)}`),g.setSubMeta(`\u{1FA99} ${fmtNum(s)}`),$$("[data-mstype]",g).forEach(n=>n.classList.toggle("on",n.dataset.mstype===w)),$$("[data-msfmt]",g).forEach(n=>n.classList.toggle("on",n.dataset.msfmt===d)),w==="bot"){const n=s>=k,C=t?t.validateModeEntry({modeType:"bot",difficulty:v,userCoins:s}):{ok:v==="normal"||n,cost:v==="hard"?k:0},L=t?t.calcMatchPayout(k):{winnerPayout:90};o.innerHTML=`
        <div class="ms-diff-grid">
          <button type="button" class="ms-opt-card ${v==="normal"?"on":""}" data-msdiff="normal" data-testid="bot-normal-btn">
            <span class="ms-opt-ico">\u{1F7E2}</span>
            <b>Free Practice</b>
            <small class="ms-free-txt">XP ONLY \xB7 0 \u{1FA99}</small>
          </button>
          <button type="button" class="ms-opt-card ${v==="hard"?"on":""} ${n?"":"locked"}" data-msdiff="hard" data-testid="bot-hard-btn">
            <span class="ms-opt-ico">\u{1F525}</span>
            <b>Hard Stake</b>
            <small class="ms-coin-txt">\u{1FA99} ${k} \xB7 Win ${L.winnerPayout}</small>
          </button>
        </div>
        ${C.ok?"":`<div class="ms-warn-line" data-testid="ms-coin-warn">Not enough coins for Hard Mode (Need ${k} \u{1FA99})</div>`}
        <button type="button" class="btn gold full ms-play-cta" id="msLaunchBtn" data-testid="ms-play-btn" ${C.ok?"":"disabled"}>
          ${v==="hard"?`Play Hard \xB7 ${k} \u{1FA99}`:"Play Free (XP Only)"}
        </button>
      `,$$("[data-msdiff]",o).forEach(i=>{i.onclick=()=>{v=i.dataset.msdiff==="hard"?"hard":"normal",typeof playSfx=="function"&&playSfx("tap"),R()}});const h=$("#msLaunchBtn",o);h.onclick=async()=>{if(h.disabled)return;const i=t?t.validateModeEntry({modeType:"bot",difficulty:v,userCoins:me.coins}):{ok:!0,cost:v==="hard"?k:0,botTier:v==="hard"?"pro":"standard"};if(!i.ok)return toast(i.reason);const P=h.textContent;h.disabled=!0,h.textContent="Loading\u2026",i.cost>0?(addReward(-i.cost,0,null,!0,{silentSfx:!0,skipLevelUp:!0}),typeof playSfx=="function"&&playSfx("stakeLock")):typeof playSfx=="function"&&playSfx("turnStart"),await launchStandardizedGame(e.id,{modeType:"bot",botTier:i.botTier,stake:i.cost,stakeDeducted:i.cost>0,subMode:d,roomCode:c})||(i.cost>0&&addReward(i.cost,0,null,!0,{silentSfx:!0,skipLevelUp:!0}),h.disabled=!1,h.textContent=P)};return}if(w==="pvp"){const n=t?t.validateModeEntry({modeType:"pvp",betAmount:p,userCoins:s}):{ok:s>=p,cost:p},C=t?t.calcMatchPayout(p):{grossPot:p*2,winnerPayout:Math.round(p*1.8),platformFee:Math.round(p*.2)},L=["Low","Mid","High","Pro"];o.innerHTML=`
        <div class="ms-bet-grid">
          ${S.map((i,P)=>{const N=s>=i;return`<button type="button" class="ms-bet-card ${p===i?"on":""} ${N?"":"locked"}" data-msbet="${i}" data-testid="pvp-bet-${i}">
              <small>${L[P]||"Bet"}</small>
              <b>\u{1FA99} ${i}</b>
            </button>`}).join("")}
        </div>
        <div class="ms-payout-bar">
          <span>Win Prize: <b style="color:var(--ok)">+${fmtNum(C.winnerPayout)} \u{1FA99}</b></span>
          <span>Pot ${fmtNum(C.grossPot)} \xB7 10% Fee</span>
        </div>
        ${n.ok?"":`<div class="ms-warn-line" data-testid="ms-coin-warn">Insufficient coins (Need ${p} \u{1FA99})</div>`}
        <button type="button" class="btn gold full ms-play-cta" id="msLaunchBtn" data-testid="ms-play-btn" ${n.ok?"":"disabled"}>
          Play ${p} \u{1FA99} Match
        </button>
      `,$$("[data-msbet]",o).forEach(i=>{i.onclick=()=>{p=Number(i.dataset.msbet)||S[0],typeof playSfx=="function"&&playSfx("tap"),R()}});const h=$("#msLaunchBtn",o);h.onclick=async()=>{if(h.disabled)return;const i=t?t.validateModeEntry({modeType:"pvp",betAmount:p,userCoins:me.coins}):{ok:me.coins>=p,cost:p};if(!i.ok)return toast(i.reason);const P=h.textContent;h.disabled=!0,h.textContent="Loading\u2026",addReward(-i.cost,0,null,!0,{silentSfx:!0,skipLevelUp:!0}),typeof playSfx=="function"&&playSfx("stakeLock"),await launchStandardizedGame(e.id,{modeType:"pvp",botTier:"pro",stake:i.cost,stakeDeducted:!0,subMode:d,roomCode:c,rival:x})||(addReward(i.cost,0,null,!0,{silentSfx:!0,skipLevelUp:!0}),h.disabled=!1,h.textContent=P)};return}const _=G(),E=typeof getRealOnlinePlayers=="function"?getRealOnlinePlayers({excludeSelf:!0}).slice(0,6):[],O=[0,25,50,100];o.innerHTML=`
      <div class="ms-inv-code-box">
        <div>
          <small>ROOM CODE</small>
          <b id="msRoomCodeTxt" data-testid="ms-room-code">${esc(c)}</b>
        </div>
        <div class="row" style="gap:6px">
          <button type="button" class="btn ghost sm" id="msCopyCodeBtn">Copy Code</button>
          <button type="button" class="btn ok sm" id="msCopyLinkBtn">Copy Link</button>
        </div>
      </div>

      <div class="ms-inv-bet-row">
        ${O.map(n=>`<button type="button" class="ms-fmt-btn ${l===n?"on":""}" data-msibet="${n}" ${n>s?"disabled":""}>${n===0?"Free":`\u{1FA99} ${n}`}</button>`).join("")}
      </div>

      <div class="ms-inv-actions">
        <button type="button" class="btn ghost sm" id="msPostWorldBtn">\u{1F30D} World Chat</button>
        <button type="button" class="btn gold sm" id="msStartRoomBtn" data-testid="ms-start-room-btn">Start Room \u203A</button>
      </div>

      <div class="ms-join-row">
        <input id="msJoinCodeIn" maxlength="12" placeholder="Enter Friend Room Code" aria-label="Friend room code">
        <button type="button" class="btn sm ok" id="msJoinCodeBtn">Join</button>
      </div>

      ${E.length?`
        <div class="ms-friends-list">
          ${E.map(n=>`
            <div class="ms-fr-row">
              <div class="row" style="gap:8px;min-width:0">
                ${av(n,32)}
                <b class="ms-fr-name">${esc(n.name||"Player")}</b>
              </div>
              <button type="button" class="btn sm ok" data-msinvuid="${esc(n.uid)}">Invite</button>
            </div>
          `).join("")}
        </div>
      `:""}
    `,$$("[data-msibet]",o).forEach(n=>{n.onclick=()=>{l=Number(n.dataset.msibet)||0,typeof playSfx=="function"&&playSfx("tap"),R()}}),$("#msCopyCodeBtn",o).onclick=()=>{if(T(),typeof copyTextClean=="function")copyTextClean(c,"Room Code");else{try{navigator.clipboard?.writeText(c)}catch{}toast(`Copied ${c}`)}typeof playSfx=="function"&&playSfx("tap")},$("#msCopyLinkBtn",o).onclick=()=>{if(T(),typeof copyTextClean=="function")copyTextClean(_,"Invite Link");else{try{navigator.clipboard?.writeText(_)}catch{}toast("Invite link copied!")}typeof playSfx=="function"&&playSfx("tap")},$("#msPostWorldBtn",o).onclick=()=>{T();const n=`\u{1F3AE} Join ${e.name}${l>0?` (${l} \u{1FA99})`:" (Free)"}! Room Code: ${c} ${_}`;typeof sendWorldMsg=="function"&&sendWorldMsg(n,{type:"game_invite",gameId:e.id,gameName:e.name,roomCode:c,mode:d,stake:l,url:_}),typeof playSfx=="function"&&playSfx("chatSend"),toast(`Posted ${c} to World Chat!`)},$("#msJoinCodeBtn",o).onclick=()=>{const n=($("#msJoinCodeIn",o)?.value||"").trim().toUpperCase();if(!n)return toast("Enter a room code");typeof joinFromInvitePayload=="function"?joinFromInvitePayload({kind:"game",gameId:e.id,gameName:e.name,roomCode:n,mode:d,stake:l}):launchStandardizedGame(e.id,{modeType:"invite",botTier:"standard",stake:l,subMode:d,roomCode:n})},$$("[data-msinvuid]",o).forEach(n=>{n.onclick=()=>{T();const C=E.find(L=>L.uid===n.dataset.msinvuid);C&&(typeof sendUniversalRoomInviteToDm=="function"&&sendUniversalRoomInviteToDm(C,{gameId:e.id,gameName:e.name,roomCode:c,mode:d,stake:l}),n.textContent="Sent \u2713",n.disabled=!0,typeof playSfx=="function"&&playSfx("chatSend"),toast(`Invite sent to ${C.name}`))}});const M=$("#msStartRoomBtn",o);M.onclick=async()=>{if(M.disabled)return;const n=t?t.validateModeEntry({modeType:"invite",betAmount:l,userCoins:me.coins}):{ok:me.coins>=l,cost:l};if(!n.ok)return toast(n.reason);const C=M.textContent;M.disabled=!0,M.textContent="Loading\u2026",T(),n.cost>0&&!B?(addReward(-n.cost,0,null,!0,{silentSfx:!0,skipLevelUp:!0}),typeof playSfx=="function"&&playSfx("stakeLock")):typeof playSfx=="function"&&playSfx("turnStart"),await launchStandardizedGame(e.id,{modeType:"invite",botTier:n.cost>0?"pro":"standard",stake:n.cost,stakeDeducted:n.cost>0&&!B,subMode:d,roomCode:c,rival:x})||(n.cost>0&&!B&&addReward(n.cost,0,null,!0,{silentSfx:!0,skipLevelUp:!0}),M.disabled=!1,M.textContent=C)}};$$("[data-mstype]",g).forEach(o=>{o.onclick=()=>{const s=o.dataset.mstype;if(typeof playSfx=="function"&&playSfx("tap"),s==="invite"&&typeof window.createAndOpenWaitingLobby=="function"){window.createAndOpenWaitingLobby({gameId:e.id,gameName:e.name,subMode:d,stake:l});return}w=s,R()}}),$$("[data-msfmt]",g).forEach(o=>{o.onclick=()=>{d=o.dataset.msfmt,typeof playSfx=="function"&&playSfx("tap"),R()}});const D=$("#msQuickJoinBtn",g),I=$("#msQuickJoinIn",g);if(D&&I){const o=()=>{const s=(I.value||"").trim().toUpperCase();if(!s)return toast("Enter a friend room code");typeof window.joinAndOpenWaitingLobby=="function"?window.joinAndOpenWaitingLobby({roomCode:s,gameId:e.id}):typeof joinFromInvitePayload=="function"&&joinFromInvitePayload({kind:"game",gameId:e.id,gameName:e.name,roomCode:s,mode:d,stake:l})};D.onclick=o,I.onkeydown=s=>{s.key==="Enter"&&o()}}return R(),g}window.openVisualModeSelect=openVisualModeSelect;