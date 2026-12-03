"use strict";const NM_TILE_PALETTE={1:{top:"#60a5fa",bot:"#1d4ed8",glow:"rgba(59,130,246,.45)"},2:{top:"#34d399",bot:"#047857",glow:"rgba(16,185,129,.45)"},3:{top:"#fbbf24",bot:"#b45309",glow:"rgba(245,158,11,.45)"},4:{top:"#f87171",bot:"#b91c1c",glow:"rgba(239,68,68,.45)"},5:{top:"#c084fc",bot:"#6d28d9",glow:"rgba(168,85,247,.45)"},6:{top:"#22d3ee",bot:"#0e7490",glow:"rgba(6,182,212,.45)"},7:{top:"#fb923c",bot:"#c2410c",glow:"rgba(249,115,22,.45)"},8:{top:"#f472b6",bot:"#be185d",glow:"rgba(236,72,153,.45)"},9:{top:"#a3e635",bot:"#4d7c0f",glow:"rgba(132,204,22,.45)"}};function nmAvatarHtml(j){return typeof renderAvatarGlyph=="function"?renderAvatarGlyph(j||"av_b1"):`<span>${esc(j||"\u{1F522}")}</span>`}function openNumberMatchRulesModal(){return modal("\u{1F4D6} Number Match Rules",`
    <div class="jkr-shell">
      <div class="jkr-list">
        <div class="jkr-row"><span class="jkr-mini red"><b>7=7</b><i>PAIR</i></span><p>Tap any two <b>identical numbers</b> (e.g. 4 &amp; 4) or any two numbers that <b>add up to 10</b> (e.g. 3 &amp; 7, 2 &amp; 8) to clear them!</p></div>
        <div class="jkr-row"><span class="jkr-mini blk"><b>\u2194\u2195\u2197</b><i>PATH</i></span><p>Pairs must be adjacent <b>horizontally, vertically, diagonally</b>, or at the <b>end of one row &amp; start of the next</b> \u2014 with only empty tiles between them.</p></div>
        <div class="jkr-row"><span class="jkr-mini red"><b>\u2605</b><i>ROW</i></span><p>Clearing every number in a row collapses the row and awards a <b>+50 Row Clear Bonus</b> + combo multiplier!</p></div>
        <div class="jkr-row"><span class="jkr-mini blk"><b>+</b><i>ROWS</i></span><p>Stuck with no pairs? Tap <b>+ Add Rows</b> to duplicate remaining digits to the bottom and unlock fresh combos, or tap <b>\u{1F4A1} Hint</b> anytime.</p></div>
        <div class="jkr-row"><span class="jkr-mini blk"><b>\u{1F3C6}</b><i>WIN</i></span><p>In <b>Classic Stage</b>, clear the entire board to win. In <b>1v1 Duel</b>, outscore your rival before the 60s timer ends!</p></div>
      </div>
    </div>
  `,"jkr-modal")}window.openNumberMatchRulesModal=openNumberMatchRulesModal;function openNumberMatchInviteModal(j){const l=j||{},a=l.mode==="duel"?"duel":"classic",c=Math.max(0,Number(l.stake||0)),d=String(l.roomCode||"NM"+Math.floor(1e3+Math.random()*9e3)).toUpperCase(),U=a==="duel"?"1v1 Score Duel":"Classic Puzzle",_=new Set(typeof me<"u"&&Array.isArray(me?.friends)?me.friends:[]),h=(typeof getRealOnlineUsers=="function"?getRealOnlineUsers():(typeof allUsers=="function"?allUsers():[]).filter(e=>e&&e.uid&&e.uid!==(typeof uid<"u"?uid:"")&&e.accountType!=="guest")).map(e=>{const i=typeof getUserLiveActivity=="function"?getUserLiveActivity(e):{isOnline:!0,label:"Online"};return{uid:String(e.uid),name:String(e.name||"Player"),avatar:e.avatar||"av_b1",level:Number(e.level||(typeof calcLevel=="function"?calcLevel(e.exp||0):1)),isFriend:_.has(e.uid),actLabel:i.label||"Online"}}),C=new Set,x=typeof buildRoomInviteUrl=="function"?buildRoomInviteUrl({gameId:"number_match",roomCode:d,mode:a}):`?room=${encodeURIComponent(d)}&game=number_match&mode=${encodeURIComponent(a)}`,H=`\u{1F522} Join my Number Match (${U}${c>0?" \xB7 "+c+" \u{1FA99}":" \xB7 Free"}) room! Room Code: ${d} ${x}`,r=modal("\u{1F522} Invite Friends \xB7 Number Match",`
    <div class="jki-shell" data-testid="nm-invite-sheet">
      <div class="jki-code-card">
        <div class="jki-code-meta">
          <small class="jki-lbl">NUMBER MATCH CODE \xB7 ${esc(U)}</small>
          <b class="jki-code">${esc(d)}</b>
        </div>
        <div class="jki-code-actions">
          <button type="button" class="btn sm gold" id="nmInvCopy">Copy</button>
          <button type="button" class="btn sm ok" id="nmInvWorld">World Chat</button>
        </div>
      </div>

      <div class="jki-search-wrap">
        <span class="jki-search-ico" aria-hidden="true">\u{1F50D}</span>
        <input type="search" id="nmInvSearch" placeholder="Search online friends..." maxlength="40" autocomplete="off">
      </div>

      <div class="jki-sec-row">
        <span class="jki-sec-title">Online Friends &amp; Players</span>
        <small class="jki-sec-cnt" id="nmInvCnt">${h.length} online</small>
      </div>
      <div class="jki-friend-list" id="nmInvList"></div>
    </div>
  `,"jki-modal"),R=e=>{const i=$("#nmInvList",r),v=$("#nmInvCnt",r);if(!i)return;const m=String(e||"").trim().toLowerCase(),L=m?h.filter(p=>p.name.toLowerCase().includes(m)||p.uid.toLowerCase().includes(m)):h;if(v&&(v.textContent=`${L.length} online`),!L.length){i.innerHTML=`<div class="jki-empty">No online players found. Share Room Code <b>${esc(d)}</b> to World Chat!</div>`;return}i.innerHTML=L.slice(0,16).map(p=>{const F=C.has(p.uid);return`
        <div class="jki-friend-row">
          <div class="jki-f-left">
            <span class="jki-f-av sg-av-presence-wrap">${nmAvatarHtml(p.avatar)}<span class="sg-online-dot sm"></span></span>
            <div class="jki-f-info">
              <b>${esc(p.name)}${p.isFriend?' <span class="jki-fr-tag">Friend</span>':""}</b>
              <small>Lv.${p.level} \xB7 ${esc(p.actLabel)}</small>
            </div>
          </div>
          <button type="button" class="btn sm ${F?"ghost":"ok"}" data-nm-inv-uid="${esc(p.uid)}" ${F?"disabled":""}>${F?"Invited \u2713":"Invite"}</button>
        </div>
      `}).join("")};R("");const S=$("#nmInvList",r);S&&(S.onclick=e=>{const i=e.target.closest("[data-nm-inv-uid]");if(!i||i.disabled)return;const v=h.find(m=>m.uid===i.dataset.nmInvUid);v&&(C.add(v.uid),i.textContent="Invited \u2713",i.disabled=!0,i.classList.remove("ok"),i.classList.add("ghost"),typeof sendUniversalRoomInviteToDm=="function"&&sendUniversalRoomInviteToDm(v,{gameId:"number_match",gameName:"Number Match",roomCode:d,mode:a,stake:c,text:H}),typeof playSfx=="function"&&playSfx("turnStart"),typeof toast=="function"&&toast(`Clickable Number Match invite sent to ${v.name}!`),typeof l.onInviteFriend=="function"&&l.onInviteFriend(v))});const E=$("#nmInvSearch",r);E&&(E.oninput=()=>R(E.value));const W=$("#nmInvCopy",r);W&&(W.onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText&&navigator.clipboard.writeText(H).catch(()=>{}),typeof playSfx=="function"&&playSfx("tap"),typeof toast=="function"&&toast(`Copied Number Match Invite (${d})!`)});const M=$("#nmInvWorld",r);return M&&(M.onclick=()=>{typeof sendWorldMsg=="function"&&sendWorldMsg(H,{type:"game_invite",gameId:"number_match",gameName:"Number Match",roomCode:d,mode:a,stake:c,url:x}),typeof playSfx=="function"&&playSfx("chatSend"),typeof toast=="function"&&toast(`Shared Number Match Room ${d} to World Chat!`)}),r}window.openNumberMatchInviteModal=openNumberMatchInviteModal;function openNumberMatchLobby(j){const l=j||{};let a=l.mode==="duel"?"duel":"classic",c=Math.max(0,Number(l.stake||0)),d=String(l.roomCode||"NM"+Math.floor(1e3+Math.random()*9e3)).toUpperCase(),U=l.rival||null;const _=[0,25,50,100,250],g=modal("\u{1F522} Number Match \xB7 Puzzle Arena",'<div id="nmLobbyBody" data-testid="nm-lobby"></div>',"ludo-lobby-modal"),h=()=>{const C=$("#nmLobbyBody",g);if(!C)return;const x=typeof calcArenaStakePayout=="function"?calcArenaStakePayout(c):{winnerPayout:c*2,feePercent:10},H=x.winnerPayout||c*2,r=typeof me<"u"?clampCoins(me.coins):0,R=c>0&&r<c;C.innerHTML=`
      <div class="ld-lob-hero nm-lob-hero">
        <div class="ld-lob-crest nm-lob-crest" aria-hidden="true">\u{1F522}</div>
        <div class="ld-lob-title">
          <b>Number Match 3D</b>
          <small>Match Same or Sum-10 \xB7 Clear Rows \xB7 Combos</small>
        </div>
        <span class="ld-lob-code-pill">Room ${esc(d)}</span>
      </div>

      <div class="ld-lob-sec">
        <label>Game Mode</label>
        <div class="ld-seg-row">
          <button type="button" class="ld-seg-btn ${a==="classic"?"on":""}" data-nm-mode="classic">\u2728 Classic Stage Clear</button>
          <button type="button" class="ld-seg-btn ${a==="duel"?"on":""}" data-nm-mode="duel">\u2694\uFE0F 1v1 60s Score Duel</button>
        </div>
      </div>

      <div class="ld-lob-sec">
        <label>Entry Stake ${c>0?`(Win +${fmtNum(H)} \u{1FA99} \xB7 ${x.feePercent||10}% fee)`:"(Free Play \xB7 Earn Coins & EXP)"}</label>
        <div class="ld-stake-row">
          ${_.map(S=>`
            <button type="button" class="ld-stake-btn ${c===S?"on":""}" data-nm-stake="${S}">
              ${S===0?"FREE":`\u{1FA99} ${S}`}
            </button>
          `).join("")}
        </div>
      </div>

      <div class="ld-lob-join-row">
        <input type="text" id="nmJoinCodeIn" placeholder="Enter Room Code (e.g. NM4821)\u2026" maxlength="10" value="${l.joinedFromInvite?esc(d):""}">
        <button type="button" class="btn sm ghost" id="nmApplyCodeBtn">Set Room</button>
      </div>

      <div class="ld-lob-actions">
        <button type="button" class="btn ok full" id="nmStartBtn" ${R?"disabled":""}>
          ${R?`Need ${c} \u{1FA99} to Play`:`\u{1F522} Play Number Match (${a==="duel"?"1v1 Duel":"Classic"} \xB7 ${c>0?c+" \u{1FA99}":"Free"})`}
        </button>
        <div class="row" style="gap:8px;margin-top:8px">
          <button type="button" class="btn gold sm" id="nmLobInviteBtn" style="flex:1">\u{1F465} Invite Friends</button>
          <button type="button" class="btn ghost sm" id="nmLobWorldBtn" style="flex:1">\u{1F30D} Share to World Chat</button>
          <button type="button" class="btn ghost sm" id="nmLobRulesBtn">\u{1F4D6}</button>
        </div>
      </div>
    `,C.onclick=S=>{const E=S.target.closest("[data-nm-mode]");if(E){a=E.dataset.nmMode,typeof playSfx=="function"&&playSfx("tap"),h();return}const W=S.target.closest("[data-nm-stake]");if(W){c=Number(W.dataset.nmStake)||0,typeof playSfx=="function"&&playSfx("tap"),h();return}if(S.target.closest("#nmApplyCodeBtn")){const M=String($("#nmJoinCodeIn",C)?.value||"").trim().toUpperCase();M.length>=4?(d=M,typeof playSfx=="function"&&playSfx("tap"),toast(`Joined Room Code ${d}`),h()):(typeof playSfx=="function"&&playSfx("duelWrong"),toast("Enter a valid Room Code"));return}if(S.target.closest("#nmLobRulesBtn")){typeof playSfx=="function"&&playSfx("tap"),openNumberMatchRulesModal();return}if(S.target.closest("#nmLobInviteBtn")){typeof playSfx=="function"&&playSfx("tap"),openNumberMatchInviteModal({mode:a,stake:c,roomCode:d,onInviteFriend:M=>{M&&(U=M)}});return}if(S.target.closest("#nmLobWorldBtn")){const M=typeof buildRoomInviteUrl=="function"?buildRoomInviteUrl({gameId:"number_match",roomCode:d,mode:a}):`?room=${d}&game=number_match&mode=${a}`,e=`\u{1F522} Join my Number Match (${a==="duel"?"1v1 Score Duel":"Classic Puzzle"}${c>0?" \xB7 "+c+" \u{1FA99}":" \xB7 Free"})! Room Code: ${d} ${M}`;typeof sendWorldMsg=="function"&&sendWorldMsg(e,{type:"game_invite",gameId:"number_match",gameName:"Number Match",roomCode:d,mode:a,stake:c,url:M}),typeof playSfx=="function"&&playSfx("chatSend"),toast(`Posted Number Match Room ${d} to World Chat!`);return}if(S.target.closest("#nmStartBtn")){if(c>0){if(me.coins<c)return toast(`Need ${c} coins for this stake`);addReward(-c,0,null,!0,{silentSfx:!0,skipLevelUp:!0}),typeof playSfx=="function"&&playSfx("stakeLock")}else typeof playSfx=="function"&&playSfx("turnStart");g.close(),launchNumberMatch({mode:a,stake:c,stage:1,roomCode:d,rival:U})}}};return h(),g}window.openNumberMatchLobby=openNumberMatchLobby;function launchNumberMatch(j){const l=window.NumberMatchRules;if(!l){typeof toast=="function"&&toast("Number Match rules failed to load");return}const a=j||{},c=window.PvpSyncRules,d=typeof uid<"u"&&uid?uid:"local_me",U=typeof me<"u"&&me?{uid:d,name:me.name,avatar:me.avatar}:{uid:d,name:"You",avatar:"av_b1"},_=c?c.resolve2PControl(a,d,U):{isLiveOnline:!!(a.roomId&&(a.modeType==="invite"||a.modeType==="pvp")),botAllowed:!a.roomId&&(a.modeType||"bot")==="bot",oppUid:a.rival?.uid||"",oppName:a.rival?.name||(a.stake>0?"Pro Solver Bot":"Nova Bot")},g=a.mode==="duel"?"duel":"classic",h=Math.max(0,Math.floor(Number(a.stake||0))),C=Math.max(1,Math.floor(Number(a.stage||1))),x=String(a.roomCode||"NM"+Math.floor(1e3+Math.random()*9e3)).toUpperCase(),H=String(a.roomId||"").trim(),r=!!a.spectate,R=!!(!r&&_.isLiveOnline&&H),S=!!(!r&&_.botAllowed&&!R),E=a.spectateHost||a.rival||null,W=_.oppName||a.rival?.name||(h>0?"Pro Solver Bot":"Nova Bot"),M=typeof calcArenaStakePayout=="function"?calcArenaStakePayout(h):{grossPot:h*2,winnerPayout:h*2};!r&&typeof setMyLiveActivity=="function"&&setMyLiveActivity({type:"playing",gameId:"number_match",gameName:"Number Match",roomCode:x,mode:g});let e=l.createBoard(C),i=null,v=null,m=0,L=0,p=0,F=0,A=0,O=0,B=l.MAX_ADD_USES,V=[],k=!1,K=g==="duel"?60:0,tt=0,et=0,nt=0,Z=0,D=null,Q=null,ot=-1,q=0;try{q=Number(localStorage.getItem("sg_nm_best")||0)}catch{}const P=typeof openFullScreenGameView=="function"?openFullScreenGameView({gameId:"number_match",title:"Number Match",subMeta:g==="duel"?`1v1 Duel \xB7 Room ${x}`:`Stage ${C} \xB7 Room ${x}`,statusText:r?"Spectating":g==="duel"?"60s Duel":`Stage ${C}`,statusTone:"turn",themeClass:"gfs-theme-number-match",html:`
          <div class="nm-stage" id="nmStage" data-testid="number-match-stage">
            ${r?`
              <div class="sg-spectate-banner" data-testid="nm-spectate-banner">
                <span>\u{1F441}\uFE0F Spectating <b>${esc(E?.name||"Player")}</b> \xB7 Room ${esc(x)}</span>
                <button type="button" class="btn sm ghost" id="nmSpecExit">Exit View</button>
              </div>
            `:""}

            <div class="ld-top-bar nm-top-bar">
              <div class="ld-tl">
                <div class="ld-id-block">
                  <small>${h>0?`\u{1FA99} ${fmtNum(M.winnerPayout||M.grossPot)} Pot \xB7 Room ${esc(x)}`:`Room ${esc(x)} \xB7 Same or Sum 10`}</small>
                </div>
              </div>
              <div class="ld-tr">
                <button type="button" class="jk-mini-pill" id="nmRulesBtn" title="Rules" aria-label="Number Match Rules">\u{1F4D6}</button>
                <button type="button" class="jk-invite-pill" id="nmInviteBtn" aria-label="Invite Friends">+ Invite</button>
                <button type="button" class="jk-mini-pill" id="nmQvBtn" title="Quick Voice" aria-label="Quick Voice">\u{1F5E3}\uFE0F</button>
              </div>
            </div>

            <div class="nm-hud-bar">
              <div class="nm-stat-pill score">
                <small>SCORE</small>
                <b id="nmScoreVal" data-testid="nm-score">0</b>
              </div>
              ${g==="duel"?`
                <div class="nm-stat-pill timer">
                  <small>TIME</small>
                  <b id="nmTimeVal">60s</b>
                </div>
                <div class="nm-stat-pill rival">
                  <small>${esc(W.slice(0,10).toUpperCase())}</small>
                  <b id="nmRivalVal">0</b>
                </div>
              `:`
                <div class="nm-stat-pill combo">
                  <small>COMBO</small>
                  <b id="nmComboVal">\xD71</b>
                </div>
                <div class="nm-stat-pill rem">
                  <small>LEFT</small>
                  <b id="nmRemVal">${l.countRemaining(e)}</b>
                </div>
              `}
            </div>

            <div class="nm-board-frame" id="nmBoardFrame">
              <div class="nm-board-head">
                <span class="nm-rule-chip">Match <b>Same (7=7)</b> or <b>Sum 10 (3+7)</b></span>
                <span class="nm-best-chip" id="nmPairsChip">Pairs: 0</span>
              </div>
              <div class="nm-grid-viewport" id="nmGridViewport">
                <div class="nm-grid" id="nmGrid" data-testid="nm-grid" role="grid" aria-label="Number Match Puzzle Board"></div>
                <svg class="nm-beam-svg" id="nmBeamSvg" aria-hidden="true"></svg>
                <div class="nm-float-layer" id="nmFloatLayer" aria-hidden="true"></div>
              </div>
            </div>

            <div class="nm-dock" id="nmDock">
              <button type="button" class="nm-act-btn" id="nmUndoBtn" data-testid="nm-undo-btn" ${r?"disabled":""}>
                <span class="nm-act-ico">\u21A9\uFE0F</span>
                <b>Undo</b>
              </button>
              <button type="button" class="nm-act-btn primary" id="nmAddRowsBtn" data-testid="nm-add-rows-btn" ${r?"disabled":""}>
                <span class="nm-act-ico">\u2795</span>
                <b>Add Rows <i id="nmAddBadge">${B}</i></b>
              </button>
              <button type="button" class="nm-act-btn gold" id="nmHintBtn" data-testid="nm-hint-btn" ${r?"disabled":""}>
                <span class="nm-act-ico">\u{1F4A1}</span>
                <b>Hint</b>
              </button>
            </div>

            <div class="ld-chat-host" id="nmChatHost"></div>
          </div>
        `}):modal("\u{1F522} Number Match",'<div id="nmStage"></div>'),n=P.root||P,at=()=>{clearInterval(tt),clearInterval(et),clearInterval(nt),clearTimeout(Z)},G=(t,o="gold")=>{const u=$("#nmFloatLayer",n);if(!u)return;const s=document.createElement("div");s.className=`nm-floater ${o}`,s.textContent=t,u.appendChild(s),setTimeout(()=>{s.parentNode&&s.remove()},1050)},vt=(t,o,u,s,w="#fde047")=>{const y=$("#nmBeamSvg",n),b=$("#nmGridViewport",n);if(!y||!b)return;const f=b.querySelector(`[data-nm-cell="${t},${o}"]`),T=b.querySelector(`[data-nm-cell="${u},${s}"]`);if(!f||!T)return;const N=b.getBoundingClientRect(),X=f.getBoundingClientRect(),Y=T.getBoundingClientRect(),ut=X.left-N.left+X.width/2+b.scrollLeft,ft=X.top-N.top+X.height/2+b.scrollTop,pt=Y.left-N.left+Y.width/2+b.scrollLeft,bt=Y.top-N.top+Y.height/2+b.scrollTop;y.setAttribute("width",String(b.scrollWidth)),y.setAttribute("height",String(b.scrollHeight)),y.innerHTML=`
      <line x1="${ut}" y1="${ft}" x2="${pt}" y2="${bt}" stroke="${w}" stroke-width="5" stroke-linecap="round" opacity="0.92"/>
      <circle cx="${ut}" cy="${ft}" r="8" fill="#ffffff" stroke="${w}" stroke-width="3"/>
      <circle cx="${pt}" cy="${bt}" r="8" fill="#ffffff" stroke="${w}" stroke-width="3"/>
    `,clearTimeout(Z),Z=setTimeout(()=>{y&&(y.innerHTML="")},340)},z=()=>{const t=$("#nmScoreVal",n);t&&(t.textContent=String(m));const o=$("#nmComboVal",n);o&&(o.textContent=`\xD7${Math.max(1,p)}`);const u=$("#nmRemVal",n);u&&(u.textContent=String(l.countRemaining(e)));const s=$("#nmRivalVal",n);s&&(s.textContent=String(L));const w=$("#nmTimeVal",n);w&&(w.textContent=`${Math.max(0,K)}s`);const y=$("#nmPairsChip",n);y&&(y.textContent=`Pairs: ${A}${O>0?` \xB7 Rows: ${O}`:""}`);const b=$("#nmAddBadge",n);b&&(b.textContent=String(B));const f=$("#nmAddRowsBtn",n);f&&(f.disabled=r||k||B<=0||l.countRemaining(e)===0);const T=$("#nmUndoBtn",n);T&&(T.disabled=r||k||V.length===0);const N=$("#nmHintBtn",n);N&&(N.disabled=r||k)},I=()=>{const t=$("#nmGrid",n);if(!t)return;const o=new Set;v&&(o.add(`${v[0]},${v[1]}`),o.add(`${v[2]},${v[3]}`));let u="";for(let s=0;s<e.length;s++)for(let w=0;w<l.COLS;w++){const y=Number(e[s]?.[w])||0,b=`${s},${w}`;if(y<=0){u+=`<div class="nm-cell empty" data-nm-cell="${b}" aria-hidden="true"></div>`;continue}const f=NM_TILE_PALETTE[y]||NM_TILE_PALETTE[1],T=i&&i.r===s&&i.c===w,N=o.has(b);u+=`<button type="button" class="nm-cell filled ${T?"is-selected":""} ${N?"is-hint":""}" data-nm-cell="${b}" data-val="${y}" style="--nm-top:${f.top};--nm-bot:${f.bot};--nm-glow:${f.glow}" aria-label="Row ${s+1} Column ${w+1} number ${y}" aria-pressed="${T?"true":"false"}"><span>${y}</span></button>`}t.innerHTML=u,z()},J=(t,o)=>{if(k)return;if(k=!0,at(),m>q){q=m;try{localStorage.setItem("sg_nm_best",String(q))}catch{}}let u={headline:t==="win"?"\u{1F3C6} STAGE CLEARED!":t==="tie"?"\u{1F91D} CLOSE DRAW!":"\u23F1\uFE0F MATCH COMPLETE",detail:o||`Score ${m}`};r?t==="win"&&typeof playSfx=="function"&&playSfx("duelWin"):typeof settleArenaMatchOutcome=="function"?u=settleArenaMatchOutcome(t,h,g==="duel"?46:38,36,12):typeof playSfx=="function"&&playSfx(t==="win"?"duelWin":"matchLose"),t==="win"&&typeof spawnArenaSparks=="function"&&(spawnArenaSparks($("#nmStage",n),"#fde047",18),setTimeout(()=>{n&&n.isConnected&&spawnArenaSparks($("#nmStage",n),"#38bdf8",14)},220)),typeof P.setStatus=="function"&&P.setStatus(t==="win"?"Victory!":"Finished",t==="win"?"ok":"bot");const s=document.createElement("div");s.className="uno-go-overlay",s.setAttribute("data-testid","nm-gameover-overlay"),s.innerHTML=`
      <div class="uno-go-card nm-go-card">
        <div class="nm-go-trophy" aria-hidden="true">${t==="win"?"\u{1F3C6}":t==="tie"?"\u{1F91D}":"\u{1F522}"}</div>
        <h3 class="uno-go-h">${esc(u.headline)}</h3>
        <p class="uno-go-sub">${esc(o||u.detail)}</p>
        <div class="nm-go-stats">
          <div><small>Score</small><b>${m}</b></div>
          <div><small>Pairs</small><b>${A}</b></div>
          <div><small>Best Combo</small><b>\xD7${Math.max(1,F)}</b></div>
        </div>
        <div class="uno-go-actions" style="margin-top:14px">
          <button type="button" class="uno-go-exit" id="nmGoExit">Exit</button>
          <button type="button" class="uno-go-again" id="nmGoAgain">${t==="win"&&g==="classic"?`Stage ${C+1} \u2192`:"Play Again"}</button>
        </div>
      </div>
    `,n.appendChild(s),$("#nmGoExit",s).onclick=()=>P.close(),$("#nmGoAgain",s).onclick=()=>{P.close(),launchNumberMatch({mode:g,stake:0,stage:t==="win"&&g==="classic"?C+1:C,roomCode:x,rival:a.rival})}},yt=()=>{if(k)return;if(l.countRemaining(e)===0){g==="classic"?J("win",`Cleared Stage ${C} with ${m} pts!`):(m+=120,G("BOARD CLEAR! +120 \u2728","ok"),typeof playSfx=="function"&&playSfx("rowClear"),typeof spawnArenaSparks=="function"&&spawnArenaSparks($("#nmStage",n),"#34d399",14),e=l.createBoard(C+1),B=l.MAX_ADD_USES,i=null,v=null,I());return}l.findHintPair(e)||(B>0?G("No pairs left \u2014 tap + Add Rows!","info"):g==="classic"&&J(A>=12?"win":"lose",A>=12?`Great run! Cleared ${A} pairs (${m} pts)`:`No moves left \xB7 Score ${m}`))},it=(t,o,u,s)=>{const w=e[t]?.[o],y=e[u]?.[s],b={grid:l.cloneGrid(e),score:m,combo:p,pairsCleared:A,rowsCleared:O},f=l.applyMatch(e,t,o,u,s,p+1);if(!f.ok)return!1;const T=f.matchType==="sum10"?"#34d399":"#fde047";if(vt(t,o,u,s,T),V.push(b),V.length>15&&V.shift(),e=f.grid,p++,p>F&&(F=p),A++,O+=f.clearedRows,m+=f.points,i=null,v=null,f.clearedRows>0)typeof playSfx=="function"&&playSfx("rowClear"),G(`ROW CLEAR! +${f.points} \u2728`,"ok"),typeof spawnArenaSparks=="function"&&spawnArenaSparks($("#nmBoardFrame",n),"#34d399",14);else{typeof playSfx=="function"&&playSfx("pairMatch",{combo:p});const N=f.matchType==="sum10"?`${w}+${y}=10!`:`${w}=${y}!`;G(`${N} +${f.points}${p>=3?` \xB7 \xD7${p}\u{1F525}`:""}`,f.matchType==="sum10"?"ok":"gold")}return I(),setTimeout(yt,160),!0},ht=(t,o)=>{if(k||r||(Number(e[t]?.[o])||0)<=0)return;if(!i){i={r:t,c:o},typeof playSfx=="function"&&playSfx("tap"),I();return}if(i.r===t&&i.c===o){i=null,typeof playSfx=="function"&&playSfx("tap"),I();return}if(l.canMatchPair(e,i.r,i.c,t,o)){it(i.r,i.c,t,o);return}const s=i.r,w=i.c;p=0,i=null,typeof playSfx=="function"&&playSfx("duelWrong"),I();const y=n.querySelector(`[data-nm-cell="${s},${w}"]`),b=n.querySelector(`[data-nm-cell="${t},${o}"]`);[y,b].forEach(f=>{f&&(f.classList.add("is-wrong"),setTimeout(()=>f.classList.remove("is-wrong"),340))})},st=$("#nmGrid",n);st&&(st.onclick=t=>{const o=t.target.closest("[data-nm-cell]");if(!o||o.classList.contains("empty"))return;const[u,s]=o.dataset.nmCell.split(",").map(Number);ht(u,s)});const lt=$("#nmHintBtn",n);lt&&(lt.onclick=()=>{if(k||r)return;const t=l.findHintPair(e);if(t){v=t,i=null,typeof playSfx=="function"&&playSfx("turnStart"),I();const o=n.querySelector(`[data-nm-cell="${t[0]},${t[1]}"]`);o&&typeof o.scrollIntoView=="function"&&o.scrollIntoView({block:"nearest",behavior:"smooth"})}else typeof playSfx=="function"&&playSfx("duelWrong"),G(B>0?"Tap + Add Rows!":"No valid pairs left","warn")});const rt=$("#nmAddRowsBtn",n);rt&&(rt.onclick=()=>{if(k||r||B<=0)return;const t=l.appendRemainingRows(e);if(!t.ok)return;V.push({grid:l.cloneGrid(e),score:m,combo:p,pairsCleared:A,rowsCleared:O,addUsesLeft:B}),e=t.grid,B--,i=null,v=null,typeof playSfx=="function"&&playSfx("addRows"),G(`+${t.addedCount} Tiles Added!`,"info"),I();const o=$("#nmGridViewport",n);o&&(o.scrollTop=o.scrollHeight)});const ct=$("#nmUndoBtn",n);ct&&(ct.onclick=()=>{if(k||r||!V.length)return;const t=V.pop();e=t.grid,m=t.score,p=t.combo,A=t.pairsCleared,O=t.rowsCleared,typeof t.addUsesLeft=="number"&&(B=t.addUsesLeft),i=null,v=null,typeof playSfx=="function"&&playSfx("tap"),I()}),$("#nmExitBtn",n)&&($("#nmExitBtn",n).onclick=()=>P.close()),$("#nmSpecExit",n)&&($("#nmSpecExit",n).onclick=()=>P.close()),$("#nmRulesBtn",n)&&($("#nmRulesBtn",n).onclick=()=>{typeof playSfx=="function"&&playSfx("tap"),openNumberMatchRulesModal()}),$("#nmInviteBtn",n)&&($("#nmInviteBtn",n).onclick=()=>{typeof playSfx=="function"&&playSfx("tap"),openNumberMatchInviteModal({mode:g,stake:h,roomCode:x})}),$("#nmQvBtn",n)&&($("#nmQvBtn",n).onclick=t=>{t.stopPropagation(),typeof QuickVoice<"u"&&QuickVoice.openPanel($("#nmQvBtn",n),"squad_arena",(o,u)=>{G(`${u} ${o}`,"info"),D&&D.pushMessage(me?.name||"You",`${u} ${o}`,{spectate:r})})});const gt=()=>{!R||!Q||m===ot||(ot=m,Q.pushState({uid:d,score:m,pairsCleared:A,over:k}))};R&&typeof window.createLiveMatchSync=="function"&&(Q=window.createLiveMatchSync({roomId:H,roomCode:x,gameId:"number_match",myUid:d,myName:U.name,oppUids:[_.oppUid],onLeaveRequest:()=>P.close(),onState:t=>{k||!t||typeof t!="object"||t.uid&&t.uid!==d&&Number.isFinite(Number(t.score))&&(L=Math.max(0,Math.floor(Number(t.score))),z())}}),Q.mountConnectionBanner($("#nmStage",n))),g==="duel"&&!r&&(tt=setInterval(()=>{if(!k&&(K--,R&&gt(),z(),K<=0)){const t=m>L?"win":m===L?"tie":"lose";J(t,`Final Score: You ${m} vs ${W} ${L}`)}},1e3),S&&!R&&(et=setInterval(()=>{if(k||!S||R)return;const t=h>0?15+Math.floor(Math.random()*18):10+Math.floor(Math.random()*14);L+=t,z()},h>0?3200:4100))),r&&(nt=setInterval(()=>{if(k)return;const t=l.findHintPair(e);if(t)it(t[0],t[1],t[2],t[3]);else if(B>0){const o=l.appendRemainingRows(e);o.ok&&(e=o.grid,B--,typeof playSfx=="function"&&playSfx("addRows"),I())}else J("win",`${E?.name||"Host"} finished with ${m} pts!`)},1400));const dt=$("#nmChatHost",n);dt&&typeof createInGameChatWidget=="function"&&(D=createInGameChatWidget({roomCode:x,gameId:"number_match",spectate:r,quickLines:["Sum 10! \u{1F525}","Row cleared! \u2728","Nice combo! \u26A1","Good game! \u{1F44F}","So close! \u{1F60E}"]}),D.mount(dt));const mt=$("#nmStage",n);mt&&(mt.__nmTestClearBoard=()=>{k||(e=[[5,5,0,0,0,0,0,0,0]],i=null,v=null,I())}),P.onclose=()=>{k=!0,at(),Q&&Q.destroy(),D&&D.destroy(),!r&&typeof setMyLiveActivity=="function"&&setMyLiveActivity({type:"online"}),typeof QuickVoice<"u"&&QuickVoice.closePanel()},I()}window.launchNumberMatch=launchNumberMatch;