"use strict";function grantGameExclusiveReward(h){if(!h||typeof me>"u")return!1;const o=`${h.kind}:${h.value}`,S=Date.now()+365*24*60*60*1e3;me.tempUnlocks=me.tempUnlocks&&typeof me.tempUnlocks=="object"?me.tempUnlocks:{};const B=Number(me.tempUnlocks[o]||0)<=Date.now();return me.tempUnlocks[o]=Math.max(Number(me.tempUnlocks[o]||0),S),typeof saveMe=="function"&&saveMe(),typeof patchUser=="function"&&typeof base=="function"&&patchUser(uid,base()),typeof dbOp=="function"&&typeof F<"u"&&F&&typeof userRef=="function"&&dbOp(()=>F.setDoc(userRef(uid),{tempUnlocks:me.tempUnlocks},{merge:!0})),B}window.grantGameExclusiveReward=grantGameExclusiveReward;function equipGameExclusiveReward(h){if(!h||typeof me>"u")return;if(grantGameExclusiveReward(h),h.kind==="frame")me.frame=h.value;else if(h.kind==="tag"){const S=Array.isArray(me.tags)?me.tags.filter(B=>B!==h.value&&B!=="Guest Pass"&&B!=="Newbie"):[];me.tags=[...S,h.value].slice(-3)}const o=h.label||h.name||h.value;typeof persistProfileChanges=="function"?persistProfileChanges(`Equipped ${o}!`):(typeof saveMe=="function"&&saveMe(),typeof toast=="function"&&toast(`Equipped ${o}!`))}window.equipGameExclusiveReward=equipGameExclusiveReward;function budgetItemArtSvg(h){const o={chai:`<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <defs><linearGradient id="bcChai" x1="20" y1="24" x2="76" y2="82" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#fde68a"/><stop offset="55%" stop-color="#d97706"/><stop offset="100%" stop-color="#78350f"/></linearGradient></defs>
      <path d="M36 18c0-6 6-6 6-11M49 20c0-6 6-6 6-11M61 18c0-5 5-5 5-9" stroke="#fef3c7" stroke-width="2.6" stroke-linecap="round" opacity=".75"/>
      <path d="M26 28h44l-6 52a8 8 0 0 1-8 7H40a8 8 0 0 1-8-7l-6-52z" fill="url(#bcChai)" stroke="#fff7ed" stroke-width="2.5"/>
      <ellipse cx="48" cy="30" rx="20" ry="5" fill="#fef3c7" opacity=".85"/>
      <path d="M34 42l3 34M48 42v35M62 42l-3 34" stroke="#fff" stroke-opacity=".28" stroke-width="2" stroke-linecap="round"/>
    </svg>`,samosa:`<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <defs><linearGradient id="bcSam" x1="18" y1="22" x2="78" y2="78" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#fde047"/><stop offset="60%" stop-color="#ea580c"/><stop offset="100%" stop-color="#9a3412"/></linearGradient></defs>
      <ellipse cx="48" cy="78" rx="30" ry="7" fill="#000" opacity=".32"/>
      <path d="M48 18L80 70c2 4-1 9-6 9H22c-5 0-8-5-6-9L48 18z" fill="url(#bcSam)" stroke="#fef08a" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="42" cy="52" r="3" fill="#fff7ed" opacity=".45"/><circle cx="56" cy="60" r="3.5" fill="#fff7ed" opacity=".35"/>
      <circle cx="72" cy="72" r="10" fill="#22c55e" stroke="#dcfce7" stroke-width="2"/>
    </svg>`,notebook:`<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <rect x="22" y="14" width="54" height="68" rx="9" fill="#3b82f6" stroke="#dbeafe" stroke-width="2.5"/>
      <rect x="28" y="20" width="42" height="18" rx="5" fill="#fef08a"/>
      <path d="M18 26h8M18 38h8M18 50h8M18 62h8M18 72h8" stroke="#e2e8f0" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M34 48h30M34 58h24M34 68h18" stroke="#eff6ff" stroke-width="2.6" stroke-linecap="round"/>
    </svg>`,pizza:`<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <path d="M48 16L82 76c-22 10-46 10-68 0L48 16z" fill="#fbbf24" stroke="#fef3c7" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M16 72c21 10 43 10 64 0" stroke="#b45309" stroke-width="7" stroke-linecap="round"/>
      <circle cx="48" cy="40" r="6" fill="#dc2626"/><circle cx="37" cy="57" r="5.5" fill="#dc2626"/><circle cx="59" cy="58" r="6" fill="#dc2626"/>
      <circle cx="48" cy="64" r="3" fill="#22c55e"/>
    </svg>`,earbuds:`<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <rect x="18" y="24" width="60" height="52" rx="18" fill="#1e293b" stroke="#38bdf8" stroke-width="2.6"/>
      <path d="M18 46h60" stroke="#38bdf8" stroke-width="2"/>
      <circle cx="36" cy="36" r="8" fill="#f8fafc"/><circle cx="60" cy="36" r="8" fill="#f8fafc"/>
      <circle cx="48" cy="58" r="3.5" fill="#22c55e"/>
    </svg>`,sneakers:`<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <path d="M16 58l14-26 16 10 14-8 18 16c4 4 4 14-2 16H18c-5 0-6-4-2-8z" fill="#f43f5e" stroke="#ffe4e6" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M14 66h68v8a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4v-8z" fill="#f8fafc"/>
      <path d="M40 46l8 6M48 42l8 6" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>
    </svg>`,console:`<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <rect x="14" y="28" width="68" height="40" rx="16" fill="#0f172a" stroke="#a855f7" stroke-width="2.6"/>
      <path d="M29 48h12M35 42v12" stroke="#38bdf8" stroke-width="3.4" stroke-linecap="round"/>
      <circle cx="63" cy="43" r="3.6" fill="#f43f5e"/><circle cx="71" cy="51" r="3.6" fill="#22c55e"/><circle cx="55" cy="51" r="3.6" fill="#fde047"/>
    </svg>`,phone:`<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <rect x="26" y="10" width="44" height="76" rx="11" fill="#1e293b" stroke="#fbbf24" stroke-width="2.6"/>
      <rect x="31" y="16" width="34" height="62" rx="7" fill="url(#bcPhGrad)"/>
      <defs><linearGradient id="bcPhGrad" x1="31" y1="16" x2="65" y2="78" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#6366f1"/></linearGradient></defs>
      <circle cx="40" cy="26" r="4" fill="#0f172a"/><circle cx="50" cy="26" r="4" fill="#0f172a"/><circle cx="45" cy="35" r="4" fill="#0f172a"/>
    </svg>`,bike:`<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <circle cx="24" cy="64" r="14" fill="#0f172a" stroke="#f59e0b" stroke-width="4"/>
      <circle cx="72" cy="64" r="14" fill="#0f172a" stroke="#f59e0b" stroke-width="4"/>
      <path d="M24 64l18-24h22l12 12-4 12H36" fill="#ef4444" stroke="#fef08a" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M56 32h14l6 10" stroke="#38bdf8" stroke-width="3.2" stroke-linecap="round"/>
    </svg>`,goldbar:`<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <defs><linearGradient id="bcGold" x1="14" y1="24" x2="82" y2="74" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#fef9c3"/><stop offset="45%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#b45309"/></linearGradient></defs>
      <polygon points="22,36 74,36 86,68 10,68" fill="url(#bcGold)" stroke="#fffbeb" stroke-width="2.5" stroke-linejoin="round"/>
      <polygon points="28,40 68,40 76,62 20,62" fill="#fde047" opacity=".4"/>
      <text x="48" y="56" text-anchor="middle" font-size="13" font-weight="900" fill="#78350f">999.9</text>
      <path d="M48 14v8M26 20l5 5M70 20l-5 5" stroke="#fef08a" stroke-width="3" stroke-linecap="round"/>
    </svg>`,watch:`<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <rect x="36" y="8" width="24" height="80" rx="8" fill="#1e293b" stroke="#fbbf24" stroke-width="2.2"/>
      <circle cx="48" cy="48" r="24" fill="#0f172a" stroke="#fde047" stroke-width="4"/>
      <circle cx="48" cy="48" r="17" fill="#1e1b4b" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="3 3"/>
      <path d="M48 48V35M48 48l10 5" stroke="#fef08a" stroke-width="3" stroke-linecap="round"/>
      <circle cx="48" cy="48" r="3" fill="#fff"/>
    </svg>`,supercar:`<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <defs><linearGradient id="bcCar" x1="12" y1="30" x2="84" y2="70" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#ff4d6a"/><stop offset="60%" stop-color="#dc2626"/><stop offset="100%" stop-color="#7f1d1d"/></linearGradient></defs>
      <path d="M12 58l14-14 18-12h22l18 14 4 12H12z" fill="url(#bcCar)" stroke="#fef08a" stroke-width="2.4" stroke-linejoin="round"/>
      <polygon points="36,36 60,36 70,46 28,46" fill="#38bdf8" opacity=".85"/>
      <circle cx="28" cy="62" r="9.5" fill="#0f172a" stroke="#fde047" stroke-width="3"/>
      <circle cx="70" cy="62" r="9.5" fill="#0f172a" stroke="#fde047" stroke-width="3"/>
    </svg>`,necklace:`<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <path d="M20 24c4 30 52 30 56 0" stroke="#fde047" stroke-width="4" stroke-linecap="round"/>
      <polygon points="48,46 60,62 48,80 36,62" fill="#10b981" stroke="#fef08a" stroke-width="2.6" stroke-linejoin="round"/>
      <polygon points="48,51 54,62 48,74 42,62" fill="#6ee7b7" opacity=".7"/>
      <circle cx="32" cy="44" r="4" fill="#fff"/><circle cx="64" cy="44" r="4" fill="#fff"/>
    </svg>`,rarecoin:`<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <circle cx="48" cy="48" r="32" fill="#f59e0b" stroke="#fef08a" stroke-width="4"/>
      <circle cx="48" cy="48" r="24" fill="#b45309" stroke="#fde68a" stroke-width="2" stroke-dasharray="4 3"/>
      <path d="M48 30l4.5 10 10.5 1.2-8 7.2 2.2 10.6L48 53.8 38.8 59l2.2-10.6-8-7.2 10.5-1.2L48 30z" fill="#fef08a"/>
    </svg>`,pen:`<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <path d="M22 74l8-20 38-38 12 12-38 38-20 8z" fill="#38bdf8" stroke="#e0f2fe" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M62 22l12 12" stroke="#fde047" stroke-width="3"/>
      <circle cx="23" cy="73" r="3" fill="#0f172a"/>
    </svg>`,kulfi:`<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <path d="M48 72v14" stroke="#d97706" stroke-width="6" stroke-linecap="round"/>
      <path d="M34 72L42 20c1-6 11-6 12 0l8 52H34z" fill="#fef3c7" stroke="#fbbf24" stroke-width="2.5" stroke-linejoin="round"/>
      <circle cx="45" cy="36" r="2.8" fill="#16a34a"/><circle cx="52" cy="48" r="2.8" fill="#16a34a"/><circle cx="44" cy="56" r="2.5" fill="#ea580c"/>
    </svg>`,laptop:`<svg viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <rect x="18" y="20" width="60" height="40" rx="6" fill="#0f172a" stroke="#38bdf8" stroke-width="2.6"/>
      <rect x="23" y="25" width="50" height="30" rx="3" fill="#1e1b4b"/>
      <path d="M30 46l10-10 8 7 16-14" stroke="#fde047" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M10 64h76l-6 10H16l-6-10z" fill="#334155" stroke="#94a3b8" stroke-width="2" stroke-linejoin="round"/>
    </svg>`};return o[h]||o.goldbar}window.budgetItemArtSvg=budgetItemArtSvg;function launchBudgetClash(h){const o=window.ShowGamesRules;if(!o)return;const S=h||{},B=S.subMode||"ten_vs_cr",Q=Math.max(0,Math.floor(Number(S.stake||0))),O=!!(S.stakeDeducted&&Q>0),ye=String(S.roomCode||"BC"+Math.floor(1e3+Math.random()*9e3)).toUpperCase(),$e=S.modeType||"bot";typeof setMyLiveActivity=="function"&&setMyLiveActivity({type:"playing",gameId:"budget_clash",gameName:"Budget Clash",roomCode:ye,mode:B});let v=B,m=1;const A=4;let M=0,_=0,b=0,w=0,j=0,I=0,X=!0,J=!0,g=!1,k=!1,D=0,ce=0,Z=0,ee=0,ne=null;const de=t=>new Set(typeof o.loadSeenQuestionIds=="function"?o.loadSeenQuestionIds("bc_"+t):[]),se=(t,c,i)=>{if(!c)return;H.add(c);const n=Array.from(H),p=n.length>=i?[c]:n;H=new Set(p),typeof o.saveSeenQuestionIds=="function"&&o.saveSeenQuestionIds("bc_"+t,p)};let H=de(v),x=null,fe=!1;const G=typeof uid<"u"&&uid?String(uid):"local_me",te=typeof me<"u"&&me?.name?me.name:"You",T=window.PvpSyncRules?window.PvpSyncRules.resolveMatchAuthority(S,G):null,ue=!!(T&&T.isLiveOnline),be=String(S.roomId||T&&T.roomId||"").trim(),ke=String(S.roomCode||T&&T.roomCode||"").toUpperCase(),re=T&&Array.isArray(T.remoteHumans)?T.remoteHumans:[];let V=null,P={},Y=null;const a=openFullScreenGameView({gameId:"budget_clash",title:"Budget Clash",subMeta:O?`Stake \u{1FA99} ${fmtNum(Q)} \xB7 Wallet \u{1FA99} ${fmtNum(me.coins)}`:`Free Practice \xB7 \u{1FA99} ${fmtNum(me.coins)}`,statusText:O?"STAKE SHOW":"LIVE SHOW",statusTone:"gold",themeClass:"gfs-theme-budget",html:`
      <div class="bc-arena" id="bcArena" data-testid="budget-clash-arena">
        <div class="bc-stage-lights" aria-hidden="true"><i></i><i></i><i></i></div>

        <div class="bc-top-bar">
          <div class="bc-mode-pills" role="tablist" aria-label="Budget Clash Modes">
            ${o.BUDGET_MODES.map(t=>`<button type="button" class="bc-mode-pill ${t.id===v?"on":""}" data-bcmode="${esc(t.id)}">${esc(t.name)}</button>`).join("")}
          </div>
          ${typeof VoiceNarrator<"u"?VoiceNarrator.renderBar("bc"):""}
        </div>

        <div class="bc-hud-strip">
          <div class="bc-stat"><small>SCORE</small><b id="bcScore" data-testid="bc-score">0</b></div>
          <div class="bc-stat"><small>STREAK</small><b id="bcStreak">0 \u{1F525}</b></div>
          <div class="bc-stat"><small>ROUND</small><b id="bcRound">1/${A}</b></div>
          <div class="bc-stat gold"><small>WALLET</small><b id="bcWallet">\u{1FA99} ${fmtNum(me.coins)}</b></div>
        </div>

        <div class="bc-bet-lifeline-bar">
          <div class="bc-bet-row" aria-label="Round Coin Bet">
            ${O?`<span class="bc-stake-pill">\u{1FA99} Match Stake: ${fmtNum(Q)} \u{1FA99}</span>`:`<span class="bc-mini-lbl">BET</span>
                 ${[0,25,50,100].map(t=>`<button type="button" class="bc-bet-chip ${I===t?"on":""}" data-bcbet="${t}">${t===0?"Free (0 \u{1FA99})":`\u{1FA99} ${t}`}</button>`).join("")}`}
          </div>
          <div class="bc-life-row">
            <button type="button" class="bc-life-btn" id="bcLife5050" data-testid="bc-life-5050">\u2702\uFE0F 50-50</button>
            <button type="button" class="bc-life-btn" id="bcLifeHint" data-testid="bc-life-hint">\u{1F4A1} Hint</button>
          </div>
        </div>

        <div class="bc-timer-wrap" id="bcTimerWrap" data-testid="bc-round-timer">
          <span class="bc-timer-lbl">\u23F1\uFE0F ROUND CLOCK</span>
          <div class="bc-timer-track"><div class="bc-timer-fill" id="bcTimerFill" style="width:100%"></div></div>
          <b class="bc-timer-sec" id="bcTimerSec">${o.BUDGET_ROUND_TIMER_SEC||7}s</b>
        </div>

        <div class="bc-counter-banner" id="bcCounterBox" data-testid="bc-price-counter">
          <small id="bcCounterLbl">PRIZE VAULT</small>
          <div class="bc-digital-num" id="bcCounterVal">\u20B910 \u2192 \u20B91 Cr</div>
        </div>

        <div class="bc-hint-toast" id="bcHintBox" hidden></div>

        <div class="bc-stage-host" id="bcStageHost"></div>
        <div class="bc-confetti-layer" id="bcConfetti" aria-hidden="true"></div>
      </div>
    `});typeof VoiceNarrator<"u"&&VoiceNarrator.bindBar(a);const C=()=>{clearInterval(ce),ce=0},ie=(t,c)=>{C();const i=Math.max(4,Number(t)||o.BUDGET_ROUND_TIMER_SEC||7);let n=i*1e3;const p=$("#bcTimerFill",a),s=$("#bcTimerSec",a),E=$("#bcTimerWrap",a);let L=i;const N=()=>{const e=Math.max(0,Math.min(100,n/(i*1e3)*100)),l=Math.max(0,Math.ceil(n/1e3));p&&(p.style.width=e.toFixed(1)+"%"),s&&(s.textContent=l+"s"),E&&E.classList.toggle("urgent",l<=3),l<L&&l>0&&l<=3&&typeof playSfx=="function"&&playSfx("timerTick"),L=l};N(),ce=setInterval(()=>{if(k||g){C();return}n-=100,N(),n<=0&&(C(),typeof c=="function"&&c())},100)},R=()=>{$("#bcScore",a)&&($("#bcScore",a).textContent=String(M)),$("#bcStreak",a)&&($("#bcStreak",a).textContent=`${b} \u{1F525}`),$("#bcRound",a)&&($("#bcRound",a).textContent=v==="sasta_mehnga"?`Streak ${b}`:`${Math.min(m,A)}/${A}`),$("#bcWallet",a)&&($("#bcWallet",a).textContent=`\u{1FA99} ${fmtNum(me.coins)}`),a.setSubMeta(`\u{1FA99} ${fmtNum(me.coins)} \xB7 ${o.BUDGET_MODES.find(t=>t.id===v)?.name||""}`),$$("[data-bcmode]",a).forEach(t=>t.classList.toggle("on",t.dataset.bcmode===v)),$$("[data-bcbet]",a).forEach(t=>{const c=Number(t.dataset.bcbet);t.classList.toggle("on",c===I),t.disabled=c>Number(me.coins||0)}),$("#bcLife5050",a)&&($("#bcLife5050",a).disabled=!X||k||g),$("#bcLifeHint",a)&&($("#bcLifeHint",a).disabled=!J||k||g)},le=t=>{const c=$("#bcConfetti",a);if(!c)return;const i=t?36:16,n=["#fde047","#f59e0b","#ec4899","#38bdf8","#22c55e","#ffffff"];let p="";for(let s=0;s<i;s++){const E=10+Math.random()*80,L=(Math.random()*.25).toFixed(2),N=(.9+Math.random()*.7).toFixed(2),e=n[s%n.length];p+=`<span class="bc-conf-bit" style="left:${E}%;background:${e};animation-delay:${L}s;animation-duration:${N}s"></span>`}clearTimeout(ee),c.innerHTML=p,ee=setTimeout(()=>{c&&(c.innerHTML="")},1800)},W=(t,c,i,n)=>{cancelAnimationFrame(D);const p=$("#bcCounterVal",a),s=$("#bcCounterLbl",a),E=$("#bcCounterBox",a);if(!p)return;s&&(s.textContent=i||"REVEALED VALUE"),E&&E.classList.toggle("jackpot",!!n);const L=performance.now(),N=n?950:650,e=l=>{const u=Math.min(1,(l-L)/N),r=1-Math.pow(1-u,3),d=Math.round(t+(c-t)*r);p.textContent=o.formatINR(d),u<1?D=requestAnimationFrame(e):(p.textContent=o.formatINR(c),n&&(typeof playSfx=="function"&&playSfx("fanfare"),le(!0)))};typeof playSfx=="function"&&playSfx("jackpotRoll"),D=requestAnimationFrame(e)},ae=t=>{typeof VoiceNarrator<"u"&&t&&VoiceNarrator.speak(t)},oe=(t,c)=>{if(O||I<=0){const n=t?c?18:14:5;return typeof addReward=="function"&&addReward(0,n,null,!1,{silentSfx:!0}),O?t?`+${n} EXP \xB7 Round Won`:`+${n} EXP`:`+${n} EXP (Free \xB7 0 \u{1FA99})`}const i=o.validateShowBet(I,me.coins);if(!i.ok)return I=0,R(),"Free Round (0 \u{1FA99})";if(t){const n=Math.max(1,i.winPayout-I);return typeof addReward=="function"&&addReward(n,20,null,!1,{silentSfx:!0}),typeof playSfx=="function"&&playSfx("coin",{amount:n}),`+${n} \u{1FA99} Won!`}else return typeof addReward=="function"&&addReward(-I,6,null,!0,{silentSfx:!0}),`\u2212${I} \u{1FA99}`},pe=()=>{C(),g=!0,k=!0,typeof bumpStat=="function"&&bumpStat("games_played");let t="";if(O&&!fe){fe=!0;const n=v==="sasta_mehnga"?w>=3:_>=3,p=v!=="sasta_mehnga"&&_===2,s=o.settleStrictGameReward({stake:Q,won:n,tie:p,expWin:35,expLose:12});typeof addReward=="function"&&addReward(s.coinsDelta,s.expDelta,null,!1,{silentSfx:!0}),s.coinsDelta>0&&typeof playSfx=="function"&&playSfx("coin",{amount:s.coinsDelta}),t=`<div class="bc-fb-pill ${n?"ok":p?"":"bad"}" style="margin:6px auto 10px">${esc(s.label)}</div>`}R();const c=o.checkBudgetExclusiveUnlocks({streak:w,jackpots:j,score:M});c.forEach(n=>grantGameExclusiveReward(n)),M>=120&&(typeof playSfx=="function"&&playSfx("fanfare"),le(!0));const i=$("#bcStageHost",a);i&&(i.innerHTML=`
      <div class="bc-summary-card" data-testid="bc-summary-card">
        <div class="bc-sum-badge">${j>0?"\u{1F3C6} JACKPOT TYCOON":"\u{1F3AC} SHOW COMPLETE"}</div>
        <h3>${M>=160?"Crowd Goes Wild!":"Great Price Instinct!"}</h3>
        ${t}
        <div class="bc-sum-stats">
          <div><small>Score</small><b>${M}</b></div>
          <div><small>Best Streak</small><b>${w} \u{1F525}</b></div>
          <div><small>\u20B91 Cr Hits</small><b>${j} \u{1F48E}</b></div>
        </div>
        ${c.length?`
          <div class="bc-unlock-strip">
            <div class="bc-unlock-hdr">\u2728 Exclusive Budget Clash Rewards Unlocked!</div>
            ${c.map((n,p)=>`
              <div class="bc-unlock-row">
                <span>${n.icon} <b>${esc(n.label||n.name||n.value)}</b></span>
                <button type="button" class="btn gold sm" data-bcequip="${p}">Equip Now</button>
              </div>
            `).join("")}
          </div>
        `:'<div class="bc-unlock-hint">Hit a \u20B91 Cr Jackpot or 3+ Streak to unlock <b>\u{1F451} Tycoon Crown</b> &amp; <b>\u{1F3C6} Golden Vault Frame</b>!</div>'}
        <div class="row" style="gap:8px;justify-content:center;margin-top:12px">
          <button type="button" class="btn ghost sm" id="bcExitFinal">Exit Arena</button>
          <button type="button" class="btn gold sm" id="bcRematchBtn">Play Again</button>
        </div>
      </div>
    `,$$("[data-bcequip]",i).forEach(n=>{n.onclick=()=>{const p=c[Number(n.dataset.bcequip)];p&&(equipGameExclusiveReward(p),n.textContent="Equipped \u2713",n.disabled=!0)}}),$("#bcExitFinal",i).onclick=()=>a.close(),$("#bcRematchBtn",i).onclick=()=>he(v))},q=()=>{k=!1;const t=$("#bcHintBox",a);t&&(t.hidden=!0,t.textContent="");const c=$("#bcCounterBox",a);c&&c.classList.remove("jackpot"),R();const i=$("#bcStageHost",a);if(!i)return;if(v!=="sasta_mehnga"&&m>A){pe();return}if(v==="ten_vs_cr"){const e=o.createTenVsCrRound(H);e.pairId&&se("ten_vs_cr",e.pairId,(o.TRICKY_TEN_VS_CR_PAIRS||[]).length);const l=e.jackpot||e.pair[e.jackpotIndex];x={...e,targetItem:l,correctIdx:e.jackpotIndex},$("#bcCounterLbl",a)&&($("#bcCounterLbl",a).textContent="TAP THE REAL FORTUNE BEHIND THE CURTAIN"),$("#bcCounterVal",a)&&($("#bcCounterVal",a).textContent="\u20B910 vs \u20B91 Cr"),typeof playSfx=="function"&&playSfx("curtainWhoosh"),ae(e.prompt||{enText:`Round ${m}. ${e.pair[0].name} versus ${e.pair[1].name}. Which one is the real fortune?`,hiSpoken:`\u0930\u093E\u0909\u0902\u0921 ${m}! ${e.pair[0].name} \u092F\u093E ${e.pair[1].name} \u2014 \u0905\u0938\u0932\u0940 \u0915\u0930\u094B\u0921\u093C\u094B\u0902 \u0915\u093E \u0916\u091C\u093C\u093E\u0928\u093E \u0915\u094C\u0928 \u0938\u093E \u0939\u0948?`,bnSpoken:`\u09B0\u09BE\u0989\u09A8\u09CD\u09A1 ${m}! ${e.pair[0].name} \u09A8\u09BE\u0995\u09BF ${e.pair[1].name} \u2014 \u0986\u09B8\u09B2 \u0995\u09CB\u099F\u09BF \u099F\u09BE\u0995\u09BE\u09B0 \u099C\u09BF\u09A8\u09BF\u09B8 \u0995\u09CB\u09A8\u099F\u09BE?`}),i.innerHTML=`
        <div class="bc-curtain-stage" id="bcCurtainStage">
          <div class="bc-curtain-left"></div>
          <div class="bc-curtain-right"></div>
          <div class="bc-showcase-grid">
            ${e.pair.map((r,d)=>`
              <button type="button" class="bc-product-card" data-bcpick="${d}" data-testid="bc-card-${d}">
                <span class="bc-cat-lbl">${esc(r.category)}</span>
                <div class="bc-art-box">${budgetItemArtSvg(r.icon)}</div>
                <b class="bc-item-name">${esc(r.name)}</b>
                <span class="bc-price-reveal" id="bcPrice_${d}">???</span>
              </button>
            `).join("")}
          </div>
        </div>
        <div class="bc-feedback-bar" id="bcFeedback"></div>
      `,clearTimeout(Z),Z=setTimeout(()=>{const r=$("#bcCurtainStage",i);r&&(r.offsetWidth,r.classList.add("open"))},28);const u=(r,d)=>{if(k||g)return;k=!0,C();const f=!d&&r===e.jackpotIndex;if(e.pair.forEach((U,z)=>{const K=$(`#bcPrice_${z}`,i);K&&(K.textContent=o.formatINR(U.price));const ve=i.querySelector(`[data-bcpick="${z}"]`);ve&&ve.classList.add(z===e.jackpotIndex?"is-jackpot":"is-cheap")}),f)_++,b++,w=Math.max(w,b),j++,M+=100+b*15,W(10,l.price,"JACKPOT REVEAL!",!0);else{b=0,typeof playSfx=="function"&&playSfx("funnyBuzzer");const U=d?l.price:e.pair[r].price;W(10,U,d?"TIME UP!":"OOPS! DECOY PICK",!1)}const y=oe(f,f);R(),$("#bcFeedback",i).innerHTML=`
          <div class="bc-fb-pill ${f?"ok":"bad"}">${d?`\u23F1\uFE0F Time Up! Fortune was ${o.formatINR(l.price)} \xB7 ${y}`:f?`\u{1F389} JACKPOT! ${y}`:`\u{1F605} Decoy was ${o.formatINR(e.pair[r].price)} \xB7 ${y}`}</div>
          <button type="button" class="btn gold sm" id="bcNextBtn">${m>=A?"See Results \u203A":"Next Curtain \u203A"}</button>
        `,$("#bcNextBtn",i).onclick=()=>{m++,q()}};ie(e.timerSec||o.BUDGET_ROUND_TIMER_SEC,()=>u(-1,!0)),$$("[data-bcpick]",i).forEach(r=>{r.onclick=()=>u(Number(r.dataset.bcpick),!1)});return}if(v==="asli_nakli"){const e=o.createAsliNakliRound(H);se("asli_nakli",e.item.id,(o.BUDGET_ITEMS||[]).length),x={...e,targetItem:e.item},$("#bcCounterLbl",a)&&($("#bcCounterLbl",a).textContent="ASLI VS NAKLI \xB7 PICK REAL PRICE"),$("#bcCounterVal",a)&&($("#bcCounterVal",a).textContent="???"),typeof playSfx=="function"&&playSfx("curtainWhoosh"),ae({enText:`${e.item.enText} Is the real price ${o.formatINR(e.options[0].price)} or ${o.formatINR(e.options[1].price)}?`,hiSpoken:`${e.item.hiSpoken} \u0907\u0938\u0915\u0940 \u0905\u0938\u0932\u0940 \u0915\u0940\u092E\u0924 \u0915\u094D\u092F\u093E \u0939\u0948? \u092A\u0939\u0932\u093E \u0911\u092A\u094D\u0936\u0928 \u092F\u093E \u0926\u0942\u0938\u0930\u093E \u0911\u092A\u094D\u0936\u0928 \u091A\u0941\u0928\u093F\u090F!`,bnSpoken:`${e.item.bnSpoken} \u098F\u099F\u09BE\u09B0 \u0986\u09B8\u09B2 \u09AC\u09BE\u099C\u09BE\u09B0\u09A6\u09B0 \u0995\u09CB\u09A8\u099F\u09BE? \u09AA\u09CD\u09B0\u09A5\u09AE \u09A8\u09BE \u09A6\u09CD\u09AC\u09BF\u09A4\u09C0\u09AF\u09BC \u0985\u09AA\u09B6\u09A8?`}),i.innerHTML=`
        <div class="bc-single-showcase">
          <div class="bc-art-box lg">${budgetItemArtSvg(e.item.icon)}</div>
          <span class="bc-cat-lbl">${esc(e.item.category)}</span>
          <b class="bc-item-name lg">${esc(e.item.name)}</b>
        </div>
        <div class="bc-price-opts">
          ${e.options.map((u,r)=>`
            <button type="button" class="bc-price-btn" data-bcopt="${r}" data-testid="bc-opt-${r}">
              <small>OPTION ${r===0?"A":"B"}</small>
              <b>${o.formatINR(u.price)}</b>
            </button>
          `).join("")}
        </div>
        <div class="bc-feedback-bar" id="bcFeedback"></div>
      `;const l=(u,r)=>{if(k||g)return;k=!0,C();const d=!r&&u===e.correctIdx;$$("[data-bcopt]",i).forEach((y,U)=>{y.classList.add(U===e.correctIdx?"correct":U===u?"wrong":"dim")}),d?(_++,b++,w=Math.max(w,b),M+=80+b*10,e.item.price>=75e5&&j++,W(10,e.item.price,"ASLI PRICE CONFIRMED!",e.item.price>=75e5),typeof playSfx=="function"&&playSfx("duelCorrect")):(b=0,typeof playSfx=="function"&&playSfx("funnyBuzzer"),W(10,e.item.price,r?"TIME UP!":"REAL MARKET PRICE",!1));const f=oe(d,!1);R(),$("#bcFeedback",i).innerHTML=`
          <div class="bc-fb-pill ${d?"ok":"bad"}">${r?`\u23F1\uFE0F Time Up! Real: ${o.formatINR(e.item.price)} \xB7 ${f}`:d?`\u2705 Asli! ${f}`:`\u274C Real price: ${o.formatINR(e.item.price)} \xB7 ${f}`}</div>
          <button type="button" class="btn gold sm" id="bcNextBtn">${m>=A?"See Results \u203A":"Next Item \u203A"}</button>
        `,$("#bcNextBtn",i).onclick=()=>{m++,q()}};ie(e.timerSec||o.BUDGET_ROUND_TIMER_SEC,()=>l(-1,!0)),$$("[data-bcopt]",i).forEach(u=>{u.onclick=()=>l(Number(u.dataset.bcopt),!1)});return}if(v==="sasta_mehnga"){const e=o.createSastaMehngaPair(ne,H);se("sasta_mehnga",e.challenger.id,Math.max(8,(o.BUDGET_ITEMS||[]).length-1)),ne=e.challenger,x={...e,targetItem:e.challenger,correctIdx:e.answer==="higher"?1:0},$("#bcCounterLbl",a)&&($("#bcCounterLbl",a).textContent="SASTA YA MEHNGA \xB7 STREAK RUN"),$("#bcCounterVal",a)&&($("#bcCounterVal",a).textContent=o.formatINR(e.anchor.price)),ae({enText:`${e.anchor.name} costs ${o.formatINR(e.anchor.price)}. Is ${e.challenger.name} cheaper or more expensive?`,hiSpoken:`${e.anchor.hiSpoken} \u0905\u092C \u092C\u0924\u093E\u0907\u090F, ${e.challenger.hiSpoken} \u0907\u0938\u0938\u0947 \u0938\u0938\u094D\u0924\u093E \u0939\u0948 \u092F\u093E \u092E\u0939\u0902\u0917\u093E?`,bnSpoken:`${e.anchor.bnSpoken} \u098F\u09AC\u09BE\u09B0 \u09AC\u09B2\u09C1\u09A8, ${e.challenger.bnSpoken} \u0986\u0997\u09C7\u09B0\u099F\u09BE\u09B0 \u099A\u09C7\u09AF\u09BC\u09C7 \u09B8\u09B8\u09CD\u09A4\u09BE \u09A8\u09BE \u09A6\u09BE\u09AE\u09BF?`}),i.innerHTML=`
        <div class="bc-vs-pair">
          <div class="bc-product-card static">
            <span class="bc-cat-lbl">KNOWN PRICE</span>
            <div class="bc-art-box">${budgetItemArtSvg(e.anchor.icon)}</div>
            <b class="bc-item-name">${esc(e.anchor.name)}</b>
            <span class="bc-price-reveal known">${o.formatINR(e.anchor.price)}</span>
          </div>
          <div class="bc-vs-orb" aria-hidden="true">VS</div>
          <div class="bc-product-card static mystery">
            <span class="bc-cat-lbl">CHALLENGER</span>
            <div class="bc-art-box">${budgetItemArtSvg(e.challenger.icon)}</div>
            <b class="bc-item-name">${esc(e.challenger.name)}</b>
            <span class="bc-price-reveal" id="bcSmPrice">???</span>
          </div>
        </div>
        <div class="bc-sm-actions">
          <button type="button" class="bc-sm-btn lower" data-bcsm="lower">\u2B07\uFE0F Sasta (Lower)</button>
          <button type="button" class="bc-sm-btn higher" data-bcsm="higher">\u2B06\uFE0F Mehnga (Higher)</button>
        </div>
        <div class="bc-feedback-bar" id="bcFeedback"></div>
      `;const l=(u,r)=>{if(k||g)return;k=!0,C();const d=!r&&u===e.answer;$("#bcSmPrice",i)&&($("#bcSmPrice",i).textContent=o.formatINR(e.challenger.price)),W(e.anchor.price,e.challenger.price,e.challenger.name.toUpperCase(),d&&e.challenger.price>=75e5),d?(_++,b++,w=Math.max(w,b),M+=70+b*15,typeof playSfx=="function"&&playSfx("duelCorrect")):typeof playSfx=="function"&&playSfx("funnyBuzzer");const f=oe(d,!1);R(),$("#bcFeedback",i).innerHTML=`
          <div class="bc-fb-pill ${d?"ok":"bad"}">${r?`\u23F1\uFE0F Time Up! Streak ended at ${b}`:d?`\u{1F525} Streak ${b}! ${f}`:`\u{1F4A5} Streak Ended at ${b}! ${f}`}</div>
          <button type="button" class="btn gold sm" id="bcNextBtn">${d?"Keep Streak \u203A":"Finish Run \u203A"}</button>
        `,$("#bcNextBtn",i).onclick=()=>{d?(m++,q()):pe()}};ie(e.timerSec||o.BUDGET_ROUND_TIMER_SEC,()=>l("",!0)),$$("[data-bcsm]",i).forEach(u=>{u.onclick=()=>l(u.dataset.bcsm,!1)});return}const n=o.BUDGET_ITEMS.filter(e=>e.price>=80&&e.price<=225e4),s=(typeof o.drawPersistentQuestions=="function"?o.drawPersistentQuestions("bc_closest_guess",n,1,e=>e.id):[n[Math.floor(Math.random()*n.length)]])[0]||n[0];x={item:s,targetItem:s},$("#bcCounterLbl",a)&&($("#bcCounterLbl",a).textContent="CLOSEST GUESS WINS \xB7 LOCK YOUR PRICE"),$("#bcCounterVal",a)&&($("#bcCounterVal",a).textContent="\u20B9 ???"),ae({enText:`Closest Guess! How much does ${s.name} cost in Rupees? Lock your guess!`,hiSpoken:`\u0915\u094D\u0932\u094B\u091C\u093C\u0947\u0938\u094D\u091F \u0917\u0947\u0938 \u0930\u093E\u0909\u0902\u0921! ${s.hiSpoken} \u0907\u0938\u0915\u0940 \u0915\u0940\u092E\u0924 \u0930\u0941\u092A\u092F\u0947 \u092E\u0947\u0902 \u0915\u093F\u0924\u0928\u0940 \u0939\u0948? \u0905\u092A\u0928\u093E \u0905\u0902\u0926\u093E\u091C\u093C\u093E \u0932\u0949\u0915 \u0915\u0940\u091C\u093F\u090F!`,bnSpoken:`\u0995\u09CD\u09B2\u09CB\u099C\u09C7\u09B8\u09CD\u099F \u0997\u09C7\u09B8! ${s.bnSpoken} \u098F\u099F\u09BE\u09B0 \u09A6\u09BE\u09AE \u0995\u09A4 \u099F\u09BE\u0995\u09BE? \u0986\u09AA\u09A8\u09BE\u09B0 \u0985\u09A8\u09C1\u09AE\u09BE\u09A8 \u09B2\u0995 \u0995\u09B0\u09C1\u09A8!`});const E=[Math.max(10,Math.round(s.price*.5)),Math.max(10,Math.round(s.price*.9)),Math.max(10,Math.round(s.price*1.15)),Math.max(10,Math.round(s.price*1.8))].sort((e,l)=>e-l);i.innerHTML=`
      <div class="bc-single-showcase">
        <div class="bc-art-box lg">${budgetItemArtSvg(s.icon)}</div>
        <span class="bc-cat-lbl">${esc(s.category)}</span>
        <b class="bc-item-name lg">${esc(s.name)}</b>
      </div>
      <div class="bc-guess-form" id="bcGuessForm">
        <div class="bc-guess-in-row">
          <span class="bc-rs-pre">\u20B9</span>
          <input type="number" id="bcGuessInput" min="1" max="50000000" placeholder="Enter exact price in \u20B9" value="${E[1]}" aria-label="Your price guess in Rupees">
          <button type="button" class="btn gold" id="bcLockGuessBtn" data-testid="bc-lock-guess">Lock Guess</button>
        </div>
        <div class="bc-quick-chips">
          ${E.map(e=>`<button type="button" class="bc-qchip" data-bcqval="${e}">${o.formatINR(e)}</button>`).join("")}
        </div>
      </div>
      <div id="bcRevealBoard"></div>
    `,$$("[data-bcqval]",i).forEach(e=>{e.onclick=()=>{const l=$("#bcGuessInput",i);l&&(l.value=e.dataset.bcqval),typeof playSfx=="function"&&playSfx("tap")}});const L=e=>{const l=o.evaluateClosestGuesses(s.price,e),u=l.winnerId===G||l.winnerId==="me";W(10,s.price,"ACTUAL MARKET PRICE",u),u?(_++,b++,w=Math.max(w,b),M+=110+b*10,typeof playSfx=="function"&&playSfx("fanfare"),le(!1)):(b=0,typeof playSfx=="function"&&playSfx("funnyBuzzer"));const r=oe(u,!1);R(),$("#bcGuessForm",i)&&($("#bcGuessForm",i).hidden=!0);const d=$("#bcRevealBoard",i);d&&(d.innerHTML=`
        <div class="bc-reveal-list" data-testid="bc-simultaneous-reveal">
          ${l.ranked.map((f,y)=>`
            <div class="bc-rev-row ${y===0?"winner":""} ${f.id===G||f.id==="me"?"me":""}">
              <span>${y===0?"\u{1F451}":`#${y+1}`} <b>${esc(f.name)}</b></span>
              <span class="bc-rev-num">${o.formatINR(f.guess)} <small>(\xB1${o.formatINR(f.diff)})</small></span>
            </div>
          `).join("")}
        </div>
        <div class="bc-reaction-bar" aria-label="Multiplayer Banter Stickers">
          <small>React:</small>
          ${["\u{1F602}","\u{1F631}","\u{1F525}","\u{1F480}"].map(f=>`<button type="button" class="bc-react-btn" data-bcreact="${f}" aria-label="Send reaction ${f}">${f}</button>`).join("")}
        </div>
        <div class="bc-feedback-bar">
          <div class="bc-fb-pill ${u?"ok":"bad"}">${u?`\u{1F3C6} Closest Guess! ${r}`:`\u{1F605} ${esc(l.ranked[0].name)} was closer \xB7 ${r}`}</div>
          <button type="button" class="btn gold sm" id="bcNextBtn">${m>=A?"See Results \u203A":"Next Round \u203A"}</button>
        </div>
      `,$$("[data-bcreact]",d).forEach(f=>{f.onclick=()=>{typeof playSfx=="function"&&playSfx("reactionPop");const y=document.createElement("span");y.className="bc-float-sticker",y.textContent=f.dataset.bcreact,y.style.left=25+Math.random()*50+"%",$("#bcArena",a).appendChild(y),setTimeout(()=>y.remove(),1100)}}),$("#bcNextBtn",d).onclick=()=>{Y=null,m++,q()})},N=()=>{if(k||g)return;const e=Math.max(1,Math.round(Number($("#bcGuessInput",i)?.value||0)));if(k=!0,C(),ue){P[m]=P[m]||{},P[m][G]={id:G,name:te,guess:e},V&&V.pushState({type:"closest_guess",roundNo:m,itemId:s.id,entry:{id:G,name:te,guess:e}});const r=Math.max(2,1+re.length),d=()=>{const f=P[m]||{},y=Object.values(f);if(y.length>=r)Y=null,L(y);else{$("#bcGuessForm",i)&&($("#bcGuessForm",i).hidden=!0);const U=re.filter(K=>!f[K.uid]).map(K=>K.name).join(", ")||"Friend",z=$("#bcRevealBoard",i);z&&(z.innerHTML=`
                <div class="bc-feedback-bar" data-testid="bc-waiting-friend">
                  <div class="bc-fb-pill ok">\u{1F512} Your guess (${o.formatINR(e)}) locked! Waiting for ${esc(U)}\u2026</div>
                </div>
              `)}};Y=d,d();return}const l=Math.max(10,Math.round(s.price*(.78+Math.random()*.44))),u=Math.max(10,Math.round(s.price*(.68+Math.random()*.64)));L([{id:G,name:te,guess:e},{id:"aria",name:"Aria Nova",guess:l},{id:"leo",name:"Leo Blaze",guess:u}])};$("#bcLockGuessBtn",i).onclick=N,ie(12,N)},he=t=>{C(),cancelAnimationFrame(D),D=0,clearTimeout(Z),clearTimeout(ee);const c=$("#bcConfetti",a);c&&(c.innerHTML="");const i=$("#bcCounterBox",a);i&&i.classList.remove("jackpot"),v=t||v,m=1,M=0,_=0,b=0,w=0,j=0,X=!0,J=!0,g=!1,k=!1,ne=null,H=de(v),q()};return $$("[data-bcmode]",a).forEach(t=>{t.onclick=()=>{typeof playSfx=="function"&&playSfx("tap"),he(t.dataset.bcmode)}}),$$("[data-bcbet]",a).forEach(t=>{t.onclick=()=>{const c=Number(t.dataset.bcbet)||0,i=o.validateShowBet(c,me.coins);if(!i.ok)return toast(i.reason);I=c,typeof playSfx=="function"&&playSfx("tap"),R()}}),$("#bcLife5050",a).onclick=()=>{if(!X||k||g||!x)return;X=!1,typeof playSfx=="function"&&playSfx("chestOpen");const t=o.applyBudgetLifeline("fifty_fifty",x),c=$("#bcHintBox",a);if(c&&(c.hidden=!1,c.textContent=`\u2702\uFE0F 50-50 Lifeline: ${t.message}`),v==="ten_vs_cr"&&typeof x.jackpotIndex=="number"){const i=a.querySelector(`[data-bcpick="${x.jackpotIndex}"]`);i&&i.classList.add("lifeline-glow")}else if(v==="asli_nakli"&&typeof x.correctIdx=="number"){const i=a.querySelector(`[data-bcopt="${x.correctIdx}"]`);i&&i.classList.add("lifeline-glow")}else if(v==="sasta_mehnga"&&x.answer){const i=a.querySelector(`[data-bcsm="${x.answer}"]`);i&&i.classList.add("lifeline-glow")}R()},$("#bcLifeHint",a).onclick=()=>{if(!J||k||g||!x)return;J=!1,typeof playSfx=="function"&&playSfx("chestOpen");const t=o.applyBudgetLifeline("hint",x),c=$("#bcHintBox",a);c&&(c.hidden=!1,c.textContent=t.message),R()},ue&&be&&typeof window.createLiveMatchSync=="function"&&(V=window.createLiveMatchSync({roomId:be,roomCode:ke,gameId:"budget_clash",myUid:G,myName:te,oppUids:re.map(t=>t.uid),onLeaveRequest:()=>a.close(),onState:t=>{if(!(g||!t)&&t.type==="closest_guess"&&t.entry&&t.entry.id){const c=Number(t.roundNo||m);P[c]=P[c]||{},P[c][t.entry.id]=t.entry,c===m&&typeof Y=="function"&&Y()}}}),V.mountConnectionBanner($("#bcArena",a))),a.onclose=()=>{g=!0,C(),cancelAnimationFrame(D),clearTimeout(Z),clearTimeout(ee),V&&V.destroy(),typeof VoiceNarrator<"u"&&VoiceNarrator.stop(),typeof clearMyLiveActivity=="function"&&clearMyLiveActivity()},q(),a}window.launchBudgetClash=launchBudgetClash;