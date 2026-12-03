"use strict";function launchTileRace(E){const w=window.ArcadeRules;if(!w)return;const r=E||{},g=typeof uid<"u"&&uid?String(uid):"local_me",H={uid:g,name:typeof me<"u"&&me?.name||"You",avatar:typeof me<"u"&&me?.avatar||"av_b1"},t=window.PvpSyncRules?window.PvpSyncRules.resolve2PControl(r,g,H):null,S=!!(t&&t.isLiveOnline),C=t?t.botAllowed:r.modeType!=="pvp"&&r.modeType!=="invite",V=t?t.modeType:r.modeType||"bot",q=r.botTier||(r.stake>0?"pro":"standard"),P=Math.max(0,Math.floor(Number(r.stake||0))),B=String(r.roomId||t&&t.roomId||"").trim(),A=String(r.roomCode||t&&t.roomCode||"TR"+Math.floor(1e3+Math.random()*9e3)).toUpperCase(),G=t&&t.oppName||r.rival?.name||(q==="pro"?"Turbo Pro Bot":"Speed Bot"),_=w.calcMatchPayout(P);typeof setMyLiveActivity=="function"&&setMyLiveActivity({type:"playing",gameId:"tile_race",gameName:"60-Second Tile Race",roomCode:A,mode:V});const c={...w.createTileRaceBoard(1),score:0,rivalScore:0,streak:0,bestStreak:0,taps:0,misses:0,timeLeft:60,over:!1};let W=0,R=0,M=null,i=null;const n=openFullScreenGameView({gameId:"tile_race",title:"60-Second Tile Race",subMeta:P>0?`${P} \u{1FA99} \xB7 Pot ${fmtNum(_.winnerPayout)}`:`Room ${A}`,statusText:"60s",statusTone:"turn",themeClass:"gfs-theme-number-match",html:`
      <div class="arc-stage" id="trStage" data-testid="tile-race-stage">
        <div class="arc-hud-row">
          <div class="arc-stat me"><small>YOU</small><b id="trScore" data-testid="tr-score">0</b></div>
          <div class="arc-stat target"><small>TAP NEXT</small><b id="trNext" data-testid="tr-next">1</b></div>
          <div class="arc-stat timer"><small>TIME</small><b id="trTime">60s</b></div>
          <div class="arc-stat rival"><small>${esc(G.slice(0,10).toUpperCase())}</small><b id="trRival">0</b></div>
        </div>

        <div class="arc-streak-strip">
          <span id="trStreakLbl">Streak \xD71</span>
          <span id="trWaveLbl">Wave 1</span>
        </div>

        <div class="tr-grid" id="trGrid" data-testid="tr-grid" role="grid" aria-label="60-Second Tile Race Grid"></div>
        <div id="trResultHost"></div>
        <div id="trChatHost"></div>
      </div>
    `});typeof createInGameChatWidget=="function"&&$("#trChatHost",n)&&(M=createInGameChatWidget({gameId:"tile_race",roomCode:A,quickLines:["So fast! \u26A1","Combo fire \u{1F525}","Watch this!","GG! \u{1F44F}"]}),M.mount($("#trChatHost",n)));const k=()=>{const y=$("#trGrid",n);if(!y)return;y.innerHTML=c.cells.map((o,d)=>{const p=!o.cleared&&o.val===c.nextTarget;return`<button type="button" class="tr-cell ${o.cleared?"cleared":""} ${o.bonus?"bonus":""} ${p?"is-target":""}" data-tridx="${d}" ${o.cleared||c.over?"disabled":""} aria-label="Tile ${o.val}">
        <span>${o.cleared?"":o.val}</span>
      </button>`}).join(""),$("#trScore",n)&&($("#trScore",n).textContent=String(c.score)),$("#trNext",n)&&($("#trNext",n).textContent=String(c.nextTarget)),$("#trRival",n)&&($("#trRival",n).textContent=String(c.rivalScore));const f=Math.min(5,1+Math.floor(Math.max(0,c.streak-1)/4));$("#trStreakLbl",n)&&($("#trStreakLbl",n).textContent=`Streak ${c.streak} \xB7 \xD7${f}`),$("#trWaveLbl",n)&&($("#trWaveLbl",n).textContent=`Wave ${c.wave}`)},a=()=>{if(c.over)return;c.over=!0,clearInterval(W),clearInterval(R);const y=c.score>c.rivalScore?"win":c.score===c.rivalScore?"tie":"lose",f=settleArenaMatchOutcome(y,P,45,32,12);y==="win"&&spawnArenaSparks($("#trStage",n),"#fde047",16),n.setStatus("Finished",y==="win"?"ok":y==="tie"?"neutral":"bot"),k();const o=$("#trResultHost",n);o&&(o.innerHTML=`
        <div class="arena-result-card" data-testid="tr-result-card">
          <b>${esc(f.headline)}</b>
          <small>You ${c.score} vs ${esc(G)} ${c.rivalScore} \xB7 Best Streak ${c.bestStreak} \xB7 ${esc(f.detail)}</small>
          <div class="row" style="gap:8px;margin-top:10px;justify-content:center">
            <button type="button" class="btn ghost sm" id="trExitBtn">Exit</button>
            <button type="button" class="btn gold sm" id="trRematchBtn">Rematch</button>
          </div>
        </div>
      `,$("#trExitBtn",o).onclick=()=>n.close(),$("#trRematchBtn",o).onclick=()=>{typeof openVisualModeSelect=="function"?openVisualModeSelect("tile_race",r.rival?.uid):launchTileRace(r)})},v=()=>{S&&i&&i.pushState({senderUid:g,score:c.score,wave:c.wave,over:c.over})};return S&&B&&typeof window.createLiveMatchSync=="function"&&(i=window.createLiveMatchSync({roomId:B,roomCode:A,gameId:"tile_race",myUid:g,myName:H.name,oppUids:t&&t.oppUid?[t.oppUid]:[],onLeaveRequest:()=>n.close(),onState:y=>{!y||y.senderUid===g||typeof y.score=="number"&&(c.rivalScore=Math.max(c.rivalScore,y.score),$("#trRival",n)&&($("#trRival",n).textContent=String(c.rivalScore)))}}),i.mountConnectionBanner($("#trStage",n))),$("#trGrid",n).onclick=y=>{if(c.over)return;const f=y.target.closest("[data-tridx]");if(!f)return;const o=w.tapTileRaceCell(c,Number(f.dataset.tridx));o.ignored||(o.ok?(typeof playSfx=="function"&&playSfx(o.waveCleared?"rowClear":"pairMatch",{combo:c.streak}),o.waveCleared&&spawnArenaSparks($("#trGrid",n),"#38bdf8",14),k(),v()):o.wrong&&(typeof playSfx=="function"&&playSfx("duelWrong"),f.classList.add("shake"),setTimeout(()=>f.classList.remove("shake"),260),$("#trStreakLbl",n)&&($("#trStreakLbl",n).textContent="Streak 0 \xB7 \xD71")))},W=setInterval(()=>{c.over||(c.timeLeft--,$("#trTime",n)&&($("#trTime",n).textContent=`${c.timeLeft}s`),n.setStatus(`${c.timeLeft}s`,c.timeLeft<=10?"bot":"turn"),c.timeLeft<=0&&(v(),a()))},1e3),C&&!S&&(R=setInterval(()=>{if(c.over)return;const y=q==="pro"?18+Math.floor(Math.random()*24):10+Math.floor(Math.random()*14);c.rivalScore+=y,$("#trRival",n)&&($("#trRival",n).textContent=String(c.rivalScore))},q==="pro"?1900:2600)),n.onclose=()=>{c.over=!0,clearInterval(W),clearInterval(R),i&&i.destroy(),M&&M.destroy(),typeof clearMyLiveActivity=="function"&&clearMyLiveActivity()},k(),n}window.launchTileRace=launchTileRace;function launchTrapDoorDuel(E){const w=window.ArcadeRules;if(!w)return;const r=E||{},g=typeof uid<"u"&&uid?String(uid):"local_me",H={uid:g,name:typeof me<"u"&&me?.name||"You",avatar:typeof me<"u"&&me?.avatar||"av_b1"},t=window.PvpSyncRules?window.PvpSyncRules.resolve2PControl(r,g,H):null,S=!!(t&&t.isLiveOnline),C=t?t.isLocalPassAndPlay:r.modeType==="pvp"&&!r.rivalBot,V=t?t.mySide:"p1",q=t?t.modeType:r.modeType||"bot",P=r.botTier||(r.stake>0?"pro":"standard"),B=Math.max(0,Math.floor(Number(r.stake||0))),A=String(r.roomId||t&&t.roomId||"").trim(),G=String(r.roomCode||t&&t.roomCode||"TD"+Math.floor(1e3+Math.random()*9e3)).toUpperCase(),_=t&&t.p1Name||H.name,c=t&&t.p2Name||r.rival?.name||(C?"Player 2":P==="pro"?"Shadow Pro Bot":"Vault Bot"),W=w.calcMatchPayout(B),R=()=>a?!1:window.PvpSyncRules&&t?window.PvpSyncRules.canActOn2PTurn(i.turn,t):i.turn==="p1"||C,M=()=>a?!1:window.PvpSyncRules&&t?window.PvpSyncRules.shouldRun2PBot(i.turn,t):!C&&!S&&i.turn==="p2";typeof setMyLiveActivity=="function"&&setMyLiveActivity({type:"playing",gameId:"trap_door",gameName:"Trap Door Duel",roomCode:G,mode:q});const i=w.createTrapDoorState();let n=!1,k=0,a=!1,v=S&&V!=="p1"?`Waiting for ${_} to pick Row 1\u2026`:"Pick a door on Row 1 to reach the Golden Vault",y=null,f=null;const o=openFullScreenGameView({gameId:"trap_door",title:"Trap Door Duel",subMeta:B>0?`${B} \u{1FA99} \xB7 Pot ${fmtNum(W.winnerPayout)}`:`Room ${G}`,statusText:S&&V!=="p1"?`${_}\u2026`:"Your Step",statusTone:"turn",themeClass:"gfs-theme-spy",html:`
      <div class="arc-stage" id="tdStage" data-testid="trap-door-stage">
        <div class="td-hud-pair">
          <div class="td-pcard active" id="tdP1Card">
            <b>${esc(_.slice(0,12))}</b>
            <div class="td-hearts" id="tdP1Hp">\u2764\uFE0F\u2764\uFE0F\u2764\uFE0F</div>
            <small id="tdP1Meta">Row 1/5</small>
          </div>
          <div class="td-vault-ico" aria-hidden="true">\u{1F3C6}<span>VAULT</span></div>
          <div class="td-pcard" id="tdP2Card">
            <b>${esc(c.slice(0,12))}</b>
            <div class="td-hearts" id="tdP2Hp">\u2764\uFE0F\u2764\uFE0F\u2764\uFE0F</div>
            <small id="tdP2Meta">Row 1/5</small>
          </div>
        </div>

        <div class="td-banner" id="tdBanner">${esc(v)}</div>
        <div class="td-chamber" id="tdChamber" data-testid="td-chamber"></div>

        <div class="td-actions">
          <button type="button" class="btn ghost sm" id="tdSabotageBtn">\u26A1 Plant Trap (1)</button>
        </div>

        <div id="tdResultHost"></div>
        <div id="tdChatHost"></div>
      </div>
    `});typeof createInGameChatWidget=="function"&&$("#tdChatHost",o)&&(y=createInGameChatWidget({gameId:"trap_door",roomCode:G,quickLines:["Watch your step! \u{1F573}\uFE0F","Shield saved me \u{1F6E1}\uFE0F","Vault is mine! \u{1F3C6}","GG!"]}),y.mount($("#tdChatHost",o)));const d=(l,e,s)=>"\u2764\uFE0F".repeat(l)+"\u{1F5A4}".repeat(Math.max(0,e-l))+(s?" \u{1F6E1}\uFE0F":""),p=()=>{if(a)return;a=!0,clearTimeout(k);const l=i.winner===V,e=C||l?"win":"lose",s=settleArenaMatchOutcome(e,B,48,34,12);l&&spawnArenaSparks($("#tdStage",o),"#fde047",16),o.setStatus("Finished",l?"ok":"bot");const m=$("#tdResultHost",o);m&&(m.innerHTML=`
        <div class="arena-result-card" data-testid="td-result-card">
          <b>${C?`\u{1F3C6} ${esc(i.winner==="p1"?_:c)} Wins!`:esc(s.headline)}</b>
          <small>${esc(i.reason)} \xB7 ${esc(s.detail)}</small>
          <div class="row" style="gap:8px;margin-top:10px;justify-content:center">
            <button type="button" class="btn ghost sm" id="tdExitBtn">Exit</button>
            <button type="button" class="btn gold sm" id="tdRematchBtn">Rematch</button>
          </div>
        </div>
      `,$("#tdExitBtn",m).onclick=()=>o.close(),$("#tdRematchBtn",m).onclick=()=>{typeof openVisualModeSelect=="function"?openVisualModeSelect("trap_door",r.rival?.uid):launchTrapDoorDuel(r)})},U=()=>{const l=i.players.p1,e=i.players.p2;$("#tdP1Hp",o)&&($("#tdP1Hp",o).textContent=d(l.hp,l.maxHp,l.shield)),$("#tdP2Hp",o)&&($("#tdP2Hp",o).textContent=d(e.hp,e.maxHp,e.shield)),$("#tdP1Meta",o)&&($("#tdP1Meta",o).textContent=`Row ${Math.min(5,l.row+1)}/5`),$("#tdP2Meta",o)&&($("#tdP2Meta",o).textContent=`Row ${Math.min(5,e.row+1)}/5`),$("#tdP1Card",o)&&$("#tdP1Card",o).classList.toggle("active",!a&&i.turn==="p1"),$("#tdP2Card",o)&&$("#tdP2Card",o).classList.toggle("active",!a&&i.turn==="p2"),$("#tdBanner",o)&&($("#tdBanner",o).textContent=v);const s=$("#tdSabotageBtn",o),m=i.players[i.turn],h=R();s&&(s.textContent=n?"Cancel Trap":`\u26A1 Plant Trap (${m.sabotages})`,s.disabled=!h||!n&&m.sabotages<=0,s.classList.toggle("gold",n));const u=$("#tdChamber",o);if(!u)return;let L="";for(let I=i.rows.length-1;I>=0;I--){const K=i.rows[I],D=!a&&m.row===I;L+=`<div class="td-row ${D?"active-row":""}">
        <span class="td-row-idx">R${I+1}</span>
        <div class="td-doors">
          ${K.map((T,x)=>{const Y=!!T.revealedBy,O=n&&!Y&&h,z=!n&&D&&h||O;let F="\u{1F6AA}",j="closed";Y?T.type==="trap"||T.sabotagedBy?(F="\u{1F573}\uFE0F",j="trap"):T.type==="shield"?(F="\u{1F6E1}\uFE0F",j="shield"):(F="\u{1F48E}",j="safe"):(T.sabotagedBy===V||!S&&T.sabotagedBy===i.turn)&&(F="\u26A1",j="armed");const X=l.row===I&&!a,J=e.row===I&&!a;return`<button type="button" class="td-door ${j} ${z?"clickable":""} ${O?"sab-tgt":""}" data-tdr="${I}" data-tdc="${x}" ${z?"":"disabled"} aria-label="Row ${I+1} Door ${x+1}">
              <span class="td-glyph">${F}</span>
              ${x===0&&X?'<i class="td-mark p1">1</i>':""}
              ${x===3&&J?'<i class="td-mark p2">2</i>':""}
            </button>`}).join("")}
        </div>
      </div>`}if(u.innerHTML=L,!a){const I=i.turn==="p1"?_:c;o.setStatus(h?C?`${I} Step`:"Your Step":`${I}\u2026`,h?"turn":"bot")}},b=()=>{S&&f&&f.pushState({rows:i.rows,players:i.players,turn:i.turn,winner:i.winner,reason:i.reason,banner:v})};S&&A&&typeof window.createLiveMatchSync=="function"&&(f=window.createLiveMatchSync({roomId:A,roomCode:G,gameId:"trap_door",myUid:g,myName:H.name,oppUids:t&&t.oppUid?[t.oppUid]:[],onLeaveRequest:()=>o.close(),onState:l=>{a||!l||(Array.isArray(l.rows)&&(i.rows=l.rows),l.players&&(i.players=l.players),l.turn&&(i.turn=l.turn),i.winner=l.winner||null,i.reason=l.reason||"",l.banner&&(v=l.banner),n=!1,typeof playSfx=="function"&&playSfx("pawnStep"),U(),i.winner&&p())}}),f.mountConnectionBanner($("#tdStage",o)),t&&t.isHost&&b());const N=()=>{M()&&(k=setTimeout(()=>{if(!M())return;const l=i.players.p2,e=i.rows[l.row];if(!e)return;let s=e.filter(u=>u.revealedBy&&u.type!=="trap"&&u.sabotagedBy!=="p1");s.length||(s=e.filter(u=>!u.revealedBy)),s.length||(s=e);let m=s[Math.floor(Math.random()*s.length)];if(P==="pro"&&Math.random()<.45){const u=s.filter(L=>L.type!=="trap"&&L.sabotagedBy!=="p1");u.length&&(m=u[Math.floor(Math.random()*u.length)])}const h=w.stepTrapDoor(i,"p2",m.c);h.ok&&(v=h.outcome==="trap"?`${c} fell into a Trap Door! \u{1F573}\uFE0F`:`${c} cleared Row ${l.row}!`,typeof playSfx=="function"&&playSfx(h.outcome==="trap"?"duelWrong":"pawnStep"),U(),h.winner&&p())},P==="pro"?620:800))};return $("#tdChamber",o).onclick=l=>{if(!R())return;const e=l.target.closest("[data-tdr]");if(!e)return;const s=Number(e.dataset.tdr),m=Number(e.dataset.tdc);if(n){const L=w.plantTrapSabotage(i,i.turn,s,m);n=!1,L.ok&&(v=`\u26A1 Secret trap armed on Row ${s+1}! Now pick your door.`,typeof playSfx=="function"&&playSfx("capture"),b()),U();return}const h=i.turn,u=w.stepTrapDoor(i,h,m);u.ok&&(u.outcome==="trap"?(v="\u{1F573}\uFE0F Trap Door! Lost 1 Heart!",typeof playSfx=="function"&&playSfx("duelWrong")):u.outcome==="shield_block"?(v="\u{1F6E1}\uFE0F Shield absorbed the Trap Door & advanced!",typeof playSfx=="function"&&playSfx("rowClear")):u.outcome==="shield_gain"?(v="\u{1F6E1}\uFE0F Found a Shield + Safe Passage!",typeof playSfx=="function"&&playSfx("duelCorrect")):(v="\u{1F48E} Safe door! Stepped forward!",typeof playSfx=="function"&&playSfx("duelCorrect")),U(),b(),u.winner?p():M()&&N())},$("#tdSabotageBtn",o)&&($("#tdSabotageBtn",o).onclick=()=>{R()&&(n=!n,v=n?"Tap any closed door to plant a hidden trap!":"Pick a door on your active row",typeof playSfx=="function"&&playSfx("tap"),U())}),o.onclose=()=>{a=!0,clearTimeout(k),f&&f.destroy(),y&&y.destroy(),typeof clearMyLiveActivity=="function"&&clearMyLiveActivity()},U(),o}window.launchTrapDoorDuel=launchTrapDoorDuel;function launchMindClash(E){const w=window.ArcadeRules;if(!w)return;const r=E||{},g=typeof uid<"u"&&uid?String(uid):"local_me",H={uid:g,name:typeof me<"u"&&me?.name||"You",avatar:typeof me<"u"&&me?.avatar||"av_b1"},t=window.PvpSyncRules?window.PvpSyncRules.resolve2PControl(r,g,H):null,S=!!(t&&t.isLiveOnline),C=t?t.botAllowed:r.modeType!=="pvp"&&r.modeType!=="invite",V=t?t.modeType:r.modeType||"bot",q=r.botTier||(r.stake>0?"pro":"standard"),P=Math.max(0,Math.floor(Number(r.stake||0))),B=String(r.roomId||t&&t.roomId||"").trim(),A=String(r.roomCode||t&&t.roomCode||"MC"+Math.floor(1e3+Math.random()*9e3)).toUpperCase(),G=H.name,_=t&&t.oppName||r.rival?.name||(q==="pro"?"Apex Mind Bot":"Logic Bot"),c=w.calcMatchPayout(P);typeof setMyLiveActivity=="function"&&setMyLiveActivity({type:"playing",gameId:"mind_clash",gameName:"Mind Clash 1v1",roomCode:A,mode:V});const W=w.createMindClashDeck(7);let R=0,M=0,i=0,n=10,k=!1,a=!1,v=0,y=0,f=null,o=null;const d=openFullScreenGameView({gameId:"mind_clash",title:"Mind Clash 1v1",subMeta:P>0?`${P} \u{1FA99} \xB7 Pot ${fmtNum(c.winnerPayout)}`:`Room ${A}`,statusText:"R 1/7",statusTone:"turn",themeClass:"gfs-theme-trivia",html:`
      <div class="arc-stage" id="mcStage" data-testid="mind-clash-stage">
        <div class="mc-track-card">
          <div class="mc-racer">
            <span>${esc(G.slice(0,10))}</span>
            <div class="mc-bar"><i id="mcMyBar" style="width:0%"></i></div>
            <b id="mcMyPts" data-testid="mc-score">0</b>
          </div>
          <div class="mc-racer rival">
            <span>${esc(_.slice(0,10))}</span>
            <div class="mc-bar"><i id="mcOppBar" style="width:0%"></i></div>
            <b id="mcOppPts">0</b>
          </div>
        </div>

        <div id="mcVoiceHost">${window.VoiceNarrator?window.VoiceNarrator.renderBar("mc"):""}</div>
        <div id="mcBody"></div>
        <div id="mcChatHost"></div>
      </div>
    `});window.VoiceNarrator&&window.VoiceNarrator.bindBar($("#mcVoiceHost",d),"mc"),typeof createInGameChatWidget=="function"&&$("#mcChatHost",d)&&(f=createInGameChatWidget({gameId:"mind_clash",roomCode:A,quickLines:["Big brain! \u{1F9E0}","Too fast \u26A1","Close round!","GG!"]}),f.mount($("#mcChatHost",d)));const p=()=>{const b=W.length*18;$("#mcMyPts",d)&&($("#mcMyPts",d).textContent=String(M)),$("#mcOppPts",d)&&($("#mcOppPts",d).textContent=String(i)),$("#mcMyBar",d)&&($("#mcMyBar",d).style.width=`${Math.min(100,Math.round(M/b*100))}%`),$("#mcOppBar",d)&&($("#mcOppBar",d).style.width=`${Math.min(100,Math.round(i/b*100))}%`)},U=()=>{clearInterval(v);const b=$("#mcBody",d);if(!b)return;if(p(),R>=W.length){a=!0;const e=M>i?"win":M===i?"tie":"lose",s=settleArenaMatchOutcome(e,P,48,34,12);e==="win"&&spawnArenaSparks($("#mcStage",d),"#fde047",16),d.setStatus("Finished",e==="win"?"ok":e==="tie"?"neutral":"bot"),b.innerHTML=`
        <div class="arena-result-card" data-testid="mc-result-card">
          <b>${esc(s.headline)}</b>
          <small>Score ${M} \u2013 ${i} \xB7 ${esc(s.detail)}</small>
          <div class="row" style="gap:8px;margin-top:10px;justify-content:center">
            <button type="button" class="btn ghost sm" id="mcExitBtn">Exit</button>
            <button type="button" class="btn gold sm" id="mcRematchBtn">Rematch</button>
          </div>
        </div>
      `,$("#mcExitBtn",b).onclick=()=>d.close(),$("#mcRematchBtn",b).onclick=()=>{typeof openVisualModeSelect=="function"?openVisualModeSelect("mind_clash",r.rival?.uid):launchMindClash(r)};return}const N=W[R];n=10,k=!1,d.setStatus(`R ${R+1}/${W.length}`,"turn"),b.innerHTML=`
      <div class="mc-q-meta">
        <span class="mc-kind">${esc(N.kind)}</span>
        <span class="mc-timer" id="mcTimer">\u23F1 10s</span>
      </div>
      <div class="sq-question-glass"><b>${esc(N.q)}</b></div>
      <div class="sq-opts-grid">
        ${N.o.map((e,s)=>`<button type="button" class="sq-opt-btn" data-mca="${s}"><span class="sq-opt-ltr">${String.fromCharCode(65+s)}</span><span>${esc(e)}</span></button>`).join("")}
      </div>
    `,window.VoiceNarrator&&window.VoiceNarrator.speak({enText:N.q,hiSpoken:N.hiSpoken||N.q,bnSpoken:N.bnSpoken||N.q});const l=e=>{if(a||k)return;k=!0,clearInterval(v);const s=e===N.a,m=w.scoreMindClashAnswer(s,n);if(M+=m,C&&!S){const u=q==="pro"?.84:.62;Math.random()<u&&(i+=w.scoreMindClashAnswer(!0,q==="pro"?6+Math.random()*3:3+Math.random()*4))}if(S&&o&&o.pushState({senderUid:g,score:M,round:R+1}),e>=0){const u=b.querySelector(`[data-mca="${e}"]`);u&&u.classList.add(s?"correct":"wrong")}const h=b.querySelector(`[data-mca="${N.a}"]`);h&&h.classList.add("correct"),typeof playSfx=="function"&&playSfx(s?"duelCorrect":"duelWrong"),s&&spawnArenaSparks($("#mcStage",d),"#34d399",10),p(),y=setTimeout(()=>{R++,U()},520)};$$("[data-mca]",b).forEach(e=>{e.onclick=()=>l(Number(e.dataset.mca))}),v=setInterval(()=>{a||k||(n--,$("#mcTimer",d)&&($("#mcTimer",d).textContent=`\u23F1 ${Math.max(0,n)}s`),n<=0&&l(-1))},1e3)};return S&&B&&typeof window.createLiveMatchSync=="function"&&(o=window.createLiveMatchSync({roomId:B,roomCode:A,gameId:"mind_clash",myUid:g,myName:H.name,oppUids:t&&t.oppUid?[t.oppUid]:[],onLeaveRequest:()=>d.close(),onState:b=>{!b||b.senderUid===g||typeof b.score=="number"&&(i=Math.max(i,b.score),p())}}),o.mountConnectionBanner($("#mcStage",d))),d.onclose=()=>{a=!0,clearInterval(v),clearTimeout(y),o&&o.destroy(),window.VoiceNarrator&&window.VoiceNarrator.stop(),f&&f.destroy(),typeof clearMyLiveActivity=="function"&&clearMyLiveActivity()},U(),d}window.launchMindClash=launchMindClash;function launchPocketTerritory(E){const w=window.ArcadeRules;if(!w)return;const r=E||{},g=typeof uid<"u"&&uid?String(uid):"local_me",H={uid:g,name:typeof me<"u"&&me?.name||"You",avatar:typeof me<"u"&&me?.avatar||"av_b1"},t=window.PvpSyncRules?window.PvpSyncRules.resolve2PControl(r,g,H):null,S=!!(t&&t.isLiveOnline),C=t?t.isLocalPassAndPlay:r.modeType==="pvp"&&!r.rivalBot,V=t?t.mySide:"p1",q=t?t.modeType:r.modeType||"bot",P=r.botTier||(r.stake>0?"pro":"standard"),B=Math.max(0,Math.floor(Number(r.stake||0))),A=String(r.roomId||t&&t.roomId||"").trim(),G=String(r.roomCode||t&&t.roomCode||"PT"+Math.floor(1e3+Math.random()*9e3)).toUpperCase(),_=t&&t.p1Name||H.name,c=t&&t.p2Name||r.rival?.name||(C?"Player 2":P==="pro"?"Pro Bot":"AI Bot"),W=e=>{const s=String(e||"").trim();return s.length>12?s.slice(0,11)+"\u2026":s},R=W(_),M=W(c),i=w.calcMatchPayout(B),n=()=>f?!1:window.PvpSyncRules&&t?window.PvpSyncRules.canActOn2PTurn(a.turn,t):a.turn==="p1"||C,k=()=>f?!1:window.PvpSyncRules&&t?window.PvpSyncRules.shouldRun2PBot(a.turn,t):!C&&!S&&a.turn==="p2";typeof setMyLiveActivity=="function"&&setMyLiveActivity({type:"playing",gameId:"pocket_territory",gameName:"Pocket Territory",roomCode:G,mode:q});const a=w.createTerritoryState();let v="claim",y=0,f=!1,o=null,d=null;const p=openFullScreenGameView({gameId:"pocket_territory",title:"Pocket Territory",subMeta:B>0?`${B} \u{1FA99} \xB7 Pot ${fmtNum(i.winnerPayout)}`:`Room ${G}`,statusText:S&&V!=="p1"?`${_}\u2026`:"Your Turn",statusTone:"turn",themeClass:"gfs-theme-wood",html:`
      <div class="arc-stage" id="ptStage" data-testid="territory-stage">
        <div class="pt-dom-card">
          <div class="pt-dom-nums">
            <b class="p1" id="ptP1Cnt">\u{1F535} ${esc(R)}: 1</b>
            <span id="ptTurnsLbl">${a.turnsLeft} left</span>
            <b class="p2" id="ptP2Cnt">${esc(M)}: 1 \u{1F534}</b>
          </div>
          <div class="pt-dom-bar"><i id="ptBarP1" style="width:50%"></i></div>
        </div>

        <div class="pt-grid" id="ptGrid" data-testid="pt-grid" role="grid" aria-label="Pocket Territory 6x6 Board"></div>

        <div class="pt-power-dock" id="ptPowerDock">
          <button type="button" class="pt-pow-btn" data-ptpow="shield" id="ptPowShield">\u{1F6E1}\uFE0F Shield <b>1</b></button>
          <button type="button" class="pt-pow-btn" data-ptpow="bomb" id="ptPowBomb">\u{1F4A5} Bomb <b>1</b></button>
          <button type="button" class="pt-pow-btn" data-ptpow="double" id="ptPowDouble">\u26A1 2\xD7 Move <b>1</b></button>
        </div>

        <div id="ptResultHost"></div>
        <div id="ptChatHost"></div>
      </div>
    `});typeof createInGameChatWidget=="function"&&$("#ptChatHost",p)&&(o=createInGameChatWidget({gameId:"pocket_territory",roomCode:G,quickLines:["Territory stolen! \u{1F4A5}","Shielded! \u{1F6E1}\uFE0F","Double claim \u26A1","GG! \u{1F44F}"]}),o.mount($("#ptChatHost",p)));const U=()=>{if(f)return;f=!0,clearTimeout(y);const e=w.countTerritory(a),s=a.winner===V,m=a.winner==="tie"?"tie":C||s?"win":"lose",h=settleArenaMatchOutcome(m,B,52,36,14);s&&spawnArenaSparks($("#ptStage",p),"#38bdf8",18),p.setStatus("Finished",m==="win"?"ok":m==="tie"?"neutral":"bot");const u=$("#ptResultHost",p);u&&(u.innerHTML=`
        <div class="arena-result-card" data-testid="pt-result-card">
          <b>${a.winner==="tie"?"\u{1F91D} Territory Draw":C?`\u{1F3C6} ${esc(a.winner==="p1"?_:c)} Wins!`:esc(h.headline)}</b>
          <small>Tiles ${e.p1} vs ${e.p2} \xB7 ${esc(h.detail)}</small>
          <div class="row" style="gap:8px;margin-top:10px;justify-content:center">
            <button type="button" class="btn ghost sm" id="ptExitBtn">Exit</button>
            <button type="button" class="btn gold sm" id="ptRematchBtn">Rematch</button>
          </div>
        </div>
      `,$("#ptExitBtn",u).onclick=()=>p.close(),$("#ptRematchBtn",u).onclick=()=>{typeof openVisualModeSelect=="function"?openVisualModeSelect("pocket_territory",r.rival?.uid):launchPocketTerritory(r)})},b=()=>{const e=w.countTerritory(a),s=Math.round(e.p1/Math.max(1,e.p1+e.p2)*100);$("#ptP1Cnt",p)&&($("#ptP1Cnt",p).textContent=`\u{1F535} ${R}: ${e.p1}`),$("#ptP2Cnt",p)&&($("#ptP2Cnt",p).textContent=`${M}: ${e.p2} \u{1F534}`),$("#ptTurnsLbl",p)&&($("#ptTurnsLbl",p).textContent=`${a.turnsLeft} left`),$("#ptBarP1",p)&&($("#ptBarP1",p).style.width=`${s}%`);const m=a.turn,h=n(),u=a.powers[S?V:m],L=(D,T)=>{const x=$(D,p);if(!x)return;const Y=x.querySelector("b");Y&&(Y.textContent=String(u[T])),x.disabled=!h||u[T]<=0,x.classList.toggle("on",v===T)};L("#ptPowShield","shield"),L("#ptPowBomb","bomb"),L("#ptPowDouble","double");const I=$("#ptGrid",p);if(!I)return;let K="";for(let D=0;D<a.size;D++)for(let T=0;T<a.size;T++){const x=a.grid[D][T],Y=m==="p1"?"p2":"p1";let O=!1;h&&(v==="shield"?O=x.owner===m&&!x.shield:v==="bomb"?O=x.owner===Y:O=x.owner===null),K+=`<button type="button" class="pt-cell ${x.owner||"empty"} ${x.shield?"shielded":""} ${O?"valid":""}" data-ptr="${D}" data-ptc="${T}" ${O?"":"disabled"} aria-label="Tile ${D+1},${T+1}">
          ${x.shield?"\u{1F6E1}\uFE0F":x.owner==="p1"?"\u25C6":x.owner==="p2"?"\u25CF":""}
        </button>`}if(I.innerHTML=K,!f){const D=a.extraMoves>0?" (2\xD7!)":"",T=m==="p1"?_:c;p.setStatus((h?C?`${T} Turn`:"Your Turn":`${T}\u2026`)+D,h?"turn":"bot")}},N=()=>{S&&d&&d.pushState({grid:a.grid,powers:a.powers,turn:a.turn,turnsLeft:a.turnsLeft,extraMoves:a.extraMoves,winner:a.winner})};S&&A&&typeof window.createLiveMatchSync=="function"&&(d=window.createLiveMatchSync({roomId:A,roomCode:G,gameId:"pocket_territory",myUid:g,myName:H.name,oppUids:t&&t.oppUid?[t.oppUid]:[],onLeaveRequest:()=>p.close(),onState:e=>{f||!e||(Array.isArray(e.grid)&&(a.grid=e.grid),e.powers&&(a.powers=e.powers),e.turn&&(a.turn=e.turn),e.turnsLeft!==void 0&&(a.turnsLeft=Number(e.turnsLeft)),e.extraMoves!==void 0&&(a.extraMoves=Number(e.extraMoves)),a.winner=e.winner||null,v="claim",typeof playSfx=="function"&&playSfx("pawnStep"),b(),a.winner&&U())}}),d.mountConnectionBanner($("#ptStage",p)));const l=()=>{k()&&(y=setTimeout(()=>{if(!k())return;const e=w.chooseTerritoryBotMove(a,P);if(!e)return;const s=w.applyTerritoryMove(a,"p2",e.r,e.c,e.powerMode);s.ok&&(typeof playSfx=="function"&&playSfx(s.flipped>0?"capture":"tap"),b(),s.winner?U():k()&&l())},P==="pro"?520:680))};return $("#ptPowerDock",p).onclick=e=>{if(!n())return;const s=e.target.closest("[data-ptpow]");if(!s||s.disabled)return;const m=s.dataset.ptpow;v=v===m?"claim":m,typeof playSfx=="function"&&playSfx("tap"),b()},$("#ptGrid",p).onclick=e=>{if(!n())return;const s=a.turn,m=e.target.closest("[data-ptr]");if(!m)return;const h=Number(m.dataset.ptr),u=Number(m.dataset.ptc),L=w.applyTerritoryMove(a,s,h,u,v);if(L.ok){if(v="claim",L.action==="shield"){typeof playSfx=="function"&&playSfx("rowClear"),b(),N();return}typeof playSfx=="function"&&playSfx(L.flipped>0?"capture":"pawnStep"),L.flipped>=2&&spawnArenaSparks($("#ptGrid",p),s==="p1"?"#38bdf8":"#f43f5e",12),b(),N(),L.winner?U():k()&&l()}},p.onclose=()=>{f=!0,clearTimeout(y),d&&d.destroy(),o&&o.destroy(),typeof clearMyLiveActivity=="function"&&clearMyLiveActivity()},b(),p}window.launchPocketTerritory=launchPocketTerritory;