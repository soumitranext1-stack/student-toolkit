"use strict";function launchCoupleArena(dt){const f=window.ShowGamesRules;if(!f)return;const E=dt||{};let L=E.subMode||"mind_sync";const U=typeof uid<"u"&&uid?String(uid):"local_me",K={uid:U,name:typeof me<"u"&&me.name?me.name:"You",avatar:typeof me<"u"&&me.avatar?me.avatar:"av_b1"},h=window.PvpSyncRules?window.PvpSyncRules.resolve2PControl(E,U,K):null,b=!!(h&&h.isLiveOnline),w=h?h.mySide:"p1",ut=w==="p1"?"p2":"p1",tt=String(E.roomId||h&&h.roomId||"").trim(),z=String(E.roomCode||h&&h.roomCode||"CP"+Math.floor(1e3+Math.random()*9e3)).toUpperCase(),k=h&&h.p1Name||K.name,S=h&&h.p2Name||E.rival?.name||"Aria Nova",et=h&&h.p1?{name:h.p1Name,avatar:h.p1Avatar||"av_b1",frame:w==="p1"?me?.frame||"none":"fx_rose"}:typeof me<"u"?me:{name:k,avatar:"av_b1",frame:"none"},nt=h&&h.p2?{name:h.p2Name,avatar:h.p2Avatar||"av_g2",frame:w==="p2"?me?.frame||"none":"fx_rose"}:E.rival||{name:S,avatar:"av_g2",frame:"fx_rose"},st=Math.max(0,Math.floor(Number(E.stake||0))),ft=!!(E.stakeDeducted&&st>0);let at=!1,P=b?"live":E.modeType==="invite"||E.modeType==="pvp"?"pass":"bot",x=null,C=null;const W=(t,e,r)=>{const c=ft&&!at?st:0;c>0&&(at=!0);const i=f.settleStrictGameReward({stake:c,won:t,tie:e,expWin:r||25,expLose:12});return typeof addReward=="function"&&addReward(i.coinsDelta,i.expDelta,null,!1,{silentSfx:!0}),i.coinsDelta>0&&typeof playSfx=="function"&&playSfx("coin",{amount:i.coinsDelta}),i};typeof setMyLiveActivity=="function"&&setMyLiveActivity({type:"playing",gameId:"couple_arena",gameName:"Couple & Bestie Arena",roomCode:z,mode:L});let R=!1,A=0,B=!1,N=0,_=0,F=0;const q=()=>{clearInterval(N),N=0,clearInterval(_),_=0,clearTimeout(F),F=0,B=!1},mt=[{id:"mind_sync",label:"\u{1F493} Mind Sync"},{id:"truth_dare",label:"\u{1F3A1} Truth / Dare"},{id:"most_likely",label:"\u{1F449} Most Likely"},{id:"love_meter",label:"\u2764\uFE0F Love Meter"}],g=openFullScreenGameView({gameId:"couple_arena",title:"Couple & Bestie Arena",subMeta:`${k} \xD7 ${S}`,statusText:"DUO LIVE",statusTone:"turn",themeClass:"gfs-theme-couple",html:`
      <div class="cp-arena" id="cpArena" data-testid="couple-arena-stage">
        <div class="cp-spotlights" aria-hidden="true"><i></i><i></i></div>
        <div class="cp-hearts-bg" aria-hidden="true">
          <span>\u{1F496}</span><span>\u2728</span><span>\u{1F49D}</span><span>\u2728</span><span>\u{1F497}</span><span>\u2B50</span>
        </div>

        <div class="cp-top-controls">
          <div class="cp-mode-tabs" role="tablist" aria-label="Couple Arena Modes">
            ${mt.map(t=>`<button type="button" class="cp-mode-tab ${t.id===L?"on":""}" data-cpmode="${t.id}">${t.label}</button>`).join("")}
          </div>
          <div class="cp-sub-toolbar">
            <div class="cp-duo-toggle" role="group" aria-label="Partner Mode">
              ${b?`<span class="cp-dt-btn on" data-testid="cp-live-partner-badge">\u{1F49E} Live Partner \xB7 ${esc(z)}</span>`:`<button type="button" class="cp-dt-btn ${P==="bot"?"on":""}" data-cpduo="bot">\u{1F916} AI Partner</button>
                   <button type="button" class="cp-dt-btn ${P==="pass"?"on":""}" data-cpduo="pass">\u{1F465} 2P Secret Lock</button>`}
            </div>
            ${typeof VoiceNarrator<"u"?VoiceNarrator.renderBar("cp"):""}
          </div>
        </div>

        <div class="cp-duo-header">
          <div class="cp-duo-pill">${typeof av=="function"?av(et,36):"\u{1F9D1}"}<b>${esc(k.slice(0,12))}</b></div>
          <div class="cp-duo-heart" aria-hidden="true">\u{1F496}</div>
          <div class="cp-duo-pill">${typeof av=="function"?av(nt,36):"\u{1F469}"}<b>${esc(S.slice(0,12))}</b></div>
        </div>

        <div class="cp-stage-host" id="cpStageHost"></div>
        <div class="cp-burst-layer" id="cpBurstLayer" aria-hidden="true"></div>
      </div>
    `});typeof VoiceNarrator<"u"&&VoiceNarrator.bindBar(g);const D=t=>{typeof VoiceNarrator<"u"&&t&&VoiceNarrator.speak(t)},O=t=>{const e=$("#cpBurstLayer",g);if(!e)return;const r=t||["\u{1F496}","\u2728","\u{1F49D}","\u{1F525}","\u{1F451}"];let c="";for(let i=0;i<24;i++){const y=12+Math.random()*76,u=(Math.random()*.25).toFixed(2);c+=`<span class="cp-burst-ico" style="left:${y}%;animation-delay:${u}s">${r[i%r.length]}</span>`}e.innerHTML=c,setTimeout(()=>{e&&(e.innerHTML="")},1700)},X=t=>t.length?(t.forEach(e=>{typeof grantGameExclusiveReward=="function"&&grantGameExclusiveReward(e)}),`
      <div class="cp-unlock-box">
        <div class="cp-unlock-hdr">\u2728 Exclusive Couple Arena Rewards Unlocked!</div>
        ${t.map((e,r)=>`
          <div class="cp-unlock-row">
            <span>${e.icon} <b>${esc(e.label||e.name||e.value)}</b></span>
            <button type="button" class="btn gold sm" data-cpequip="${r}">Equip</button>
          </div>
        `).join("")}
      </div>
    `):"",Z=(t,e)=>{$$("[data-cpequip]",t).forEach(r=>{r.onclick=()=>{const c=e[Number(r.dataset.cpequip)];c&&typeof equipGameExclusiveReward=="function"&&(equipGameExclusiveReward(c),r.textContent="Equipped \u2713",r.disabled=!0)}})},vt=()=>{$$("[data-cpmode]",g).forEach(t=>t.classList.toggle("on",t.dataset.cpmode===L)),$$("[data-cpduo]",g).forEach(t=>t.classList.toggle("on",t.dataset.cpduo===P))},it=()=>{const t=b?f.MIND_SYNC_PROMPTS.slice(0,5):typeof f.drawPersistentQuestions=="function"?f.drawPersistentQuestions("couple_mind_sync",f.MIND_SYNC_PROMPTS,5,d=>d.id||d.question):f.MIND_SYNC_PROMPTS.slice(0,5);let e=0,r=0,c=null,i=null,y=!1;const u=$("#cpStageHost",g),m=(d,s,n)=>{const l=f.evaluateMindSync(s,n);y||(y=!0,l.matched?(r++,typeof playSfx=="function"&&playSfx("fanfare"),O(["\u{1F496}","\u2728","\u{1F525}","\u{1F49D}"])):typeof playSfx=="function"&&playSfx("funnyBuzzer")),$$("[data-msopt]",u).forEach((o,v)=>{o.disabled=!0,v===s&&v===n?o.classList.add("sync-hit"):(v===s||v===n)&&o.classList.add("sync-miss")});const a=$("#cpMsReveal",u);a&&(a.innerHTML=`
          <div class="cp-sync-banner ${l.matched?"hit":"miss"}" data-testid="cp-sync-reveal">
            <b>${esc(l.headline)}</b>
            <small>${esc(k)}: ${esc(d.options[s])} \xB7 ${esc(S)}: ${esc(d.options[n])}</small>
            <button type="button" class="btn gold sm" id="cpMsNext" style="margin-top:8px">${e+1>=t.length?"Final Score \u203A":"Next Round \u203A"}</button>
          </div>
        `,$("#cpMsNext",u).onclick=()=>{c=null,i=null,y=!1,e++,b&&x&&x.pushState({mode:"mind_sync",action:"next",idx:e,matches:r}),p()})},p=()=>{if(e>=t.length){const a=Math.round(r/t.length*100),o=W(a>=50,a===25,25);typeof bumpStat=="function"&&bumpStat("games_played");const v=f.checkCoupleExclusiveUnlocks({syncRate:a,lovePercent:a,completed:!0});a>=75&&(typeof playSfx=="function"&&playSfx("fanfare"),O(["\u{1F496}","\u{1F451}","\u2728","\u{1F49D}"])),u.innerHTML=`
          <div class="cp-card cp-result" data-testid="cp-mind-sync-result">
            <div class="cp-kicker">MIND SYNC COMPLETE</div>
            <div class="cp-big-pct">${a}%</div>
            <h3>${a===100?"100% Soulmate Sync! \u{1F48D}":a>=75?"Telepathic Duo! \u{1F496}":"Opposites Attract! \u{1F602}"}</h3>
            <p class="cp-sub-txt">${r}/${t.length} matched \xB7 ${esc(o.label)}</p>
            ${X(v)}
            <div class="row" style="gap:8px;justify-content:center;margin-top:12px">
              <button type="button" class="btn ghost sm" id="cpExitBtn">Exit</button>
              <button type="button" class="btn gold sm" id="cpAgainBtn">Rematch</button>
            </div>
          </div>
        `,Z(u,v),$("#cpExitBtn",u).onclick=()=>g.close(),$("#cpAgainBtn",u).onclick=()=>it();return}const d=t[e],s=w==="p1"?c!==null:i!==null,n=w==="p1"?S:k,l=b?s?`\u{1F512} Locked! Waiting for ${n} (${e+1}/${t.length})`:`Lock Your Secret Answer (${e+1}/${t.length})`:c===null?`${k}: Lock Secret Answer (${e+1}/${t.length})`:`${S}: Lock Secret Answer (${e+1}/${t.length})`;if(c===null&&i===null&&D(d),u.innerHTML=`
        <div class="cp-card">
          <div class="cp-kicker">${esc(l)}</div>
          <h3 class="cp-q-title">${esc(d.question||d.prompt||"")}</h3>
          <div class="cp-opts-grid">
            ${d.options.map((a,o)=>`<button type="button" class="cp-opt-btn" data-msopt="${o}" data-testid="cp-ms-opt-${o}" ${b&&s?"disabled":""}>${esc(a)}</button>`).join("")}
          </div>
          <div id="cpMsReveal"></div>
        </div>
      `,b&&c!==null&&i!==null){m(d,c,i);return}else if(b&&s){$("#cpMsReveal",u).innerHTML=`<div class="cp-sync-banner" data-testid="cp-waiting-partner"><b>\u{1F512} Secret Answer Locked!</b><small>Waiting for ${esc(n)} to lock their answer\u2026</small></div>`;return}$$("[data-msopt]",u).forEach(a=>{a.onclick=()=>{const o=Number(a.dataset.msopt);if(typeof playSfx=="function"&&playSfx("heartPop"),b){w==="p1"?c=o:i=o,x&&x.pushState({mode:"mind_sync",action:"pick",idx:e,side:w,pick:o}),p();return}if(P==="pass"&&c===null){c=o,toast(`${k} locked! Pass to ${S}`),p();return}const v=P==="pass"?c:o,T=P==="pass"?o:Math.random()<.68?v:(v+1+Math.floor(Math.random()*3))%d.options.length;m(d,v,T)}})};C=d=>{!d||d.mode!=="mind_sync"||(d.action==="pick"&&Number(d.idx)===e?(d.side==="p1"&&(c=Number(d.pick)),d.side==="p2"&&(i=Number(d.pick)),p()):d.action==="next"&&Number(d.idx)>e&&(e=Number(d.idx),c=null,i=null,y=!1,p()))},p()};let M="both",ot="";const ht=()=>{q();const t=f.TRUTH_DARE_WEDGES,e=360/t.length,r=$("#cpStageHost",g);let c="";const i=s=>s==="truth"?"\u{1F4AC} Spin Truth Wheel":s==="dare"?"\u{1F525} Spin Dare Wheel":"\u{1F3A1} Spin 3D Party Wheel",y=()=>{const a=t.map((o,v)=>{const T=(v*e-90)*Math.PI/180,Q=((v+1)*e-90)*Math.PI/180,J=130+116*Math.cos(T),I=130+116*Math.sin(T),V=130+116*Math.cos(Q),G=130+116*Math.sin(Q),H=((v+.5)*e-90)*Math.PI/180,rt=130+116*.65*Math.cos(H),pt=130+116*.65*Math.sin(H),j=(v+.5)*e,bt=j>90&&j<270?j+180:j;return`
          <path d="M130,130 L${J.toFixed(1)},${I.toFixed(1)} A116,116 0 0,1 ${V.toFixed(1)},${G.toFixed(1)} Z" fill="${o.color}" stroke="#fef08a" stroke-width="2"/>
          <text x="${rt.toFixed(1)}" y="${pt.toFixed(1)}" fill="#fff" font-size="9.5" font-weight="800" text-anchor="middle" dominant-baseline="middle" transform="rotate(${bt.toFixed(1)} ${rt.toFixed(1)} ${pt.toFixed(1)})">${esc(o.kind||"SPIN")}</text>
        `}).join("");return`<svg viewBox="0 0 260 260" class="cp-wheel-svg" id="cpWheelSvg" style="transform:rotate(${A}deg)">
        <circle cx="130" cy="130" r="124" fill="#1e1030" stroke="#fde047" stroke-width="5"/>
        ${a}
        <circle cx="130" cy="130" r="24" fill="#0f172a" stroke="#fde047" stroke-width="4"/>
        <text x="130" y="135" text-anchor="middle" font-size="14" font-weight="900" fill="#fde047">SPIN</text>
      </svg>`};r.innerHTML=`
      <div class="cp-card cp-wheel-card">
        <div class="cp-kicker">TRUTH, DARE YA SWEET PENALTY</div>
        <div class="cp-td-filter-bar" role="group" aria-label="Truth or Dare Mode">
          <button type="button" class="cp-td-filter-btn ${M==="both"?"on":""}" data-tdf="both" data-testid="cp-td-filter-both" aria-pressed="${M==="both"}">\u{1F3A1} Both</button>
          <button type="button" class="cp-td-filter-btn ${M==="truth"?"on":""}" data-tdf="truth" data-testid="cp-td-filter-truth" aria-pressed="${M==="truth"}">\u{1F4AC} Truth</button>
          <button type="button" class="cp-td-filter-btn ${M==="dare"?"on":""}" data-tdf="dare" data-testid="cp-td-filter-dare" aria-pressed="${M==="dare"}">\u{1F525} Dare</button>
        </div>
        <div class="cp-wheel-wrap">
          <div class="cp-wheel-pointer" aria-hidden="true">\u25BC</div>
          ${y()}
        </div>
        <button type="button" class="btn gold full" id="cpSpinBtn" data-testid="cp-spin-wheel">${i(M)}</button>
        <div id="cpWheelResult"></div>
      </div>
    `;const u=()=>{$$("[data-tdf]",r).forEach(n=>{const l=n.dataset.tdf===M;n.classList.toggle("on",l),n.setAttribute("aria-pressed",String(l))});const s=$("#cpSpinBtn",r);s&&!B&&(s.textContent=i(M))},m=s=>{const n=$("#cpWheelResult",r);if(!n||!s)return;const l=String(s.kind||"TRUTH").toUpperCase(),a=l==="TRUTH",o=String(s.subKind||"").toUpperCase()==="PENALTY",v=a?"\u{1F4AC}":o?"\u{1F3A4}":"\u{1F525}",T=s.label||(a?"Truth":"Dare"),Q=s.task||s.text||"",J=s.color||(a?"#6366f1":"#ec4899");n.innerHTML=`
        <div class="cp-dare-result ${a?"kind-truth":"kind-dare"}" data-testid="cp-wheel-outcome" data-kind="${esc(l)}">
          <span class="cp-dare-badge" data-testid="cp-wheel-badge" style="background:${esc(J)}">${v} ${esc(l)} \xB7 ${esc(T)}</span>
          <p data-testid="cp-wheel-prompt">${esc(Q)}</p>
          <div class="row" style="gap:8px;justify-content:center;margin-top:8px;flex-wrap:wrap">
            <button type="button" class="btn ghost sm" id="cpDareTimerBtn">\u23F1 2-Min Timer</button>
            <button type="button" class="btn ghost sm" id="cpDareVoiceBtn">\u{1F50A} Replay</button>
            <button type="button" class="btn ok sm" id="cpDareDoneBtn">Done! +15 EXP</button>
          </div>
        </div>
      `;let I=120;$("#cpDareTimerBtn",n).onclick=()=>{clearInterval(N);const V=$("#cpDareTimerBtn",n);N=setInterval(()=>{if(R){clearInterval(N),N=0;return}I--;const G=Math.floor(I/60),H=I%60;V&&(V.textContent=`\u23F1 ${G}:${String(H).padStart(2,"0")}`),typeof playSfx=="function"&&I<=5&&I>0&&playSfx("timerTick"),I<=0&&(clearInterval(N),N=0,toast("Time up! Challenge complete!"))},1e3)},$("#cpDareVoiceBtn",n).onclick=()=>{D(s)},$("#cpDareDoneBtn",n).onclick=()=>{clearInterval(N),N=0;const V=W(!0,!1,15);f.checkCoupleExclusiveUnlocks({syncRate:0,lovePercent:0,completed:!0}).forEach(H=>grantGameExclusiveReward(H)),toast(`${V.label} \xB7 Partner in Crime tag unlocked!`),$("#cpDareDoneBtn",n).disabled=!0,$("#cpDareDoneBtn",n).textContent="Claimed \u2713"}},p=(s,n,l)=>{q(),B=!0;const a=$("#cpSpinBtn",r);a&&(a.disabled=!0),A=s;const o=$("#cpWheelSvg",r);o&&(o.style.transform=`rotate(${A}deg)`);let v=0;_=setInterval(()=>{if(R){clearInterval(_),_=0;return}v++,typeof playSfx=="function"&&playSfx("wheelTick"),v>=14&&(clearInterval(_),_=0)},150),F=setTimeout(()=>{clearInterval(_),_=0,F=0,B=!1,!R&&(a&&(a.disabled=!1,a.textContent=i(M)),Array.isArray(l)&&typeof f.saveSeenQuestionIds=="function"&&f.saveSeenQuestionIds("couple_truth_dare",l),n&&n.kind&&(ot=String(n.kind).toUpperCase()),typeof playSfx=="function"&&playSfx("wheelStop"),O(n&&String(n.kind).toUpperCase()==="TRUTH"?["\u{1F4AC}","\u2728","\u{1F49C}"]:["\u{1F525}","\u{1F3A4}","\u{1F496}"]),D(n),m(n))},2400)},d=()=>{if(B||R)return;const s=typeof f.loadSeenQuestionIds=="function"?f.loadSeenQuestionIds("couple_truth_dare"):[];let n=A+1440+Math.floor(Math.random()*720),l=null,a=s;if(typeof f.selectTruthDareSpin=="function"){const o=f.selectTruthDareSpin({mode:M,currentAngle:A,seenIds:s,lastKind:ot,wedges:t});n=o.targetAngle,l=o.challenge,a=o.seenIds}else{const o=f.resolveWheelWedge(n,t.length),v=t[o]||t[0],T=typeof f.pickTruthDareChallenge=="function"?f.pickTruthDareChallenge(v,s):{challenge:v,seenIds:s};l=T&&T.challenge?T.challenge:v,a=T&&Array.isArray(T.seenIds)?T.seenIds:s}if(b&&x&&l){const o=`${U}_${Date.now()}`;c=o,x.pushState({tdSpin:{spinId:o,mode:M,targetAngle:n,challenge:l}})}p(n,l,a)};$$("[data-tdf]",r).forEach(s=>{s.onclick=()=>{B||(M=s.dataset.tdf||"both",typeof playSfx=="function"&&playSfx("tap"),u())}}),$("#cpSpinBtn",r).onclick=d,b&&(C=s=>{if(!s||!s.tdSpin||R)return;const{spinId:n,mode:l,targetAngle:a,challenge:o}=s.tdSpin;if(!n||n===c||!o)return;c=n,l&&(M=l,u());const v=Number.isFinite(Number(a))&&Number(a)>A?Number(a):A+1440;p(v,o,null)})},ct=()=>{const t=b?f.MOST_LIKELY_PROMPTS.slice(0,5):typeof f.drawPersistentQuestions=="function"?f.drawPersistentQuestions("couple_most_likely",f.MOST_LIKELY_PROMPTS,5,p=>p.id||p.prompt):f.MOST_LIKELY_PROMPTS.slice(0,5);let e=0,r=0,c=0,i={p1:null,p2:null},y=!1;const u=$("#cpStageHost",g),m=()=>{if(e>=t.length){const n=W(!0,!1,20);typeof bumpStat=="function"&&bumpStat("games_played");const l=f.checkCoupleExclusiveUnlocks({syncRate:80,lovePercent:85,completed:!0});O(["\u{1F451}","\u{1F602}","\u{1F496}"]),typeof playSfx=="function"&&playSfx("fanfare"),u.innerHTML=`
          <div class="cp-card cp-result" data-testid="cp-most-likely-result">
            <div class="cp-kicker">SPOTLIGHT VERDICT</div>
            <h3>${r>=c?`${esc(k)} Owns the Spotlight! \u{1F31F}`:`${esc(S)} Stole the Show! \u2728`}</h3>
            <p class="cp-sub-txt">${esc(k)}: ${r} \xB7 ${esc(S)}: ${c} \xB7 ${esc(n.label)}</p>
            ${X(l)}
            <div class="row" style="gap:8px;justify-content:center;margin-top:12px">
              <button type="button" class="btn ghost sm" id="cpExitBtn">Exit</button>
              <button type="button" class="btn gold sm" id="cpAgainBtn">Play Again</button>
            </div>
          </div>
        `,Z(u,l),$("#cpExitBtn",u).onclick=()=>g.close(),$("#cpAgainBtn",u).onclick=()=>ct();return}const p=t[e];!i.p1&&!i.p2&&D(p);const d=!!i[w],s=w==="p1"?S:k;if(u.innerHTML=`
        <div class="cp-card">
          <div class="cp-kicker">WHO'S MOST LIKELY TO? \xB7 ${e+1}/${t.length}</div>
          <h3 class="cp-q-title">${esc(p.prompt)}</h3>
          <div class="cp-vote-pair">
            <button type="button" class="cp-av-vote" data-cpvote="p1" data-testid="cp-vote-p1" ${b&&d?"disabled":""}>
              ${typeof av=="function"?av(et,62):"\u{1F9D1}"}
              <b>${esc(k)}</b>
            </button>
            <button type="button" class="cp-av-vote" data-cpvote="p2" data-testid="cp-vote-p2" ${b&&d?"disabled":""}>
              ${typeof av=="function"?av(nt,62):"\u{1F469}"}
              <b>${esc(S)}</b>
            </button>
          </div>
          <div id="cpVoteSpot"></div>
        </div>
      `,b&&i.p1&&i.p2){y||(y=!0,i.p1==="p1"?r++:c++,i.p2==="p1"?r++:c++);const n=i.p1===i.p2,l=i[w]==="p1"?k:S,a=i[ut]==="p1"?k:S;$("#cpVoteSpot",u).innerHTML=`
          <div class="cp-sync-banner ${n?"hit":"miss"}" data-testid="cp-ml-live-reveal">
            <b>${n?`\u{1F526} Both pointed at ${esc(l)}!`:"\u{1F602} Split Vote!"}</b>
            <small>You picked ${esc(l)} \xB7 ${esc(s)} picked ${esc(a)}</small>
            <button type="button" class="btn gold sm" id="cpMlNext" style="margin-top:8px">Next Prompt \u203A</button>
          </div>
        `,$("#cpMlNext",u).onclick=()=>{e++,i={p1:null,p2:null},y=!1,x&&x.pushState({mode:"most_likely",action:"next",idx:e}),m()};return}else if(b&&d){$("#cpVoteSpot",u).innerHTML=`<div class="cp-sync-banner" data-testid="cp-waiting-partner"><b>\u{1F512} Vote Locked!</b><small>Waiting for ${esc(s)} to vote\u2026</small></div>`;return}$$("[data-cpvote]",u).forEach(n=>{n.onclick=()=>{const l=n.dataset.cpvote;if(typeof playSfx=="function"&&playSfx("heartPop"),O(["\u{1F449}","\u{1F602}","\u2728"]),b){i[w]=l,x&&x.pushState({mode:"most_likely",action:"vote",idx:e,side:w,vote:l}),m();return}l==="p1"?r++:c++,$$("[data-cpvote]",u).forEach(o=>{o.disabled=!0,o.classList.toggle("spotlight-win",o.dataset.cpvote===l)});const a=Math.random()<.72;$("#cpVoteSpot",u).innerHTML=`
            <div class="cp-sync-banner ${a?"hit":"miss"}">
              <b>\u{1F526} Spotlight on ${esc(l==="p1"?k:S)}!</b>
              <small>${a?`${esc(S)} totally agrees! \u{1F602}`:`${esc(S)} pointed right back at you! \u{1F631}`}</small>
              <button type="button" class="btn gold sm" id="cpMlNext" style="margin-top:8px">Next Prompt \u203A</button>
            </div>
          `,$("#cpMlNext",u).onclick=()=>{e++,m()}}})};C=p=>{!p||p.mode!=="most_likely"||(p.action==="vote"&&Number(p.idx)===e?(i[p.side]=p.vote,m()):p.action==="next"&&Number(p.idx)>e&&(e=Number(p.idx),i={p1:null,p2:null},y=!1,m()))},m()},lt=()=>{const t=typeof f.drawPersistentQuestions=="function"?f.drawPersistentQuestions("couple_love_meter",f.LOVE_METER_QUESTIONS,5,y=>y.id||y.q):f.LOVE_METER_QUESTIONS.slice(0,5);let e=0;const r=[],c=$("#cpStageHost",g),i=()=>{const y=e===0?12:Math.min(100,Math.round(r.reduce((m,p)=>m+p,0)/(t.length*20)*100));if(e>=t.length){const m=f.calculateLoveVibeResult(r),p=W(m.percent>=74,!1,30);typeof bumpStat=="function"&&bumpStat("games_played");const d=f.checkCoupleExclusiveUnlocks({syncRate:m.percent,lovePercent:m.percent,completed:!0});typeof playSfx=="function"&&playSfx("fanfare"),O(["\u2764\uFE0F","\u{1F496}","\u{1F451}","\u2728"]),D({enText:`Your Love and Vibe Meter hit ${m.percent} percent! Official duo title: ${m.title}!`,hiSpoken:`\u0906\u092A\u0915\u093E \u0932\u0935 \u0914\u0930 \u0935\u093E\u0907\u092C \u092E\u0940\u091F\u0930 ${m.percent} \u092A\u094D\u0930\u0924\u093F\u0936\u0924 \u092A\u0930 \u092A\u0939\u0941\u0901\u091A\u093E! \u0906\u092A\u0915\u0940 \u091C\u094B\u0921\u093C\u0940 \u0915\u093E \u091F\u093E\u0907\u091F\u0932 \u0939\u0948 ${m.title}!`,bnSpoken:`\u09A4\u09CB\u09AE\u09BE\u09A6\u09C7\u09B0 \u09B2\u09BE\u09AD \u0986\u09B0 \u09AD\u09BE\u0987\u09AC \u09AE\u09BF\u099F\u09BE\u09B0 ${m.percent} \u09B6\u09A4\u09BE\u0982\u09B6\u09C7 \u09AA\u09CC\u0981\u099B\u09C7\u099B\u09C7! \u09A4\u09CB\u09AE\u09BE\u09A6\u09C7\u09B0 \u099C\u09C1\u099F\u09BF\u09B0 \u099F\u09BE\u0987\u099F\u09C7\u09B2 \u09B9\u09B2\u09CB ${m.title}!`}),c.innerHTML=`
          <div class="cp-card cp-result" data-testid="cp-love-meter-result">
            <div class="cp-kicker">OFFICIAL DUO VIBE SCORE</div>
            <div class="cp-big-pct">\u2764\uFE0F ${m.percent}%</div>
            <div class="cp-heart-gauge" style="max-width:300px;margin:0 auto 12px">
              <div class="cp-meter-track"><div class="cp-heart-fill" style="width:${m.percent}%"></div></div>
            </div>
            <div class="cp-duo-title-badge">${m.badge} ${esc(m.title)}</div>
            <p class="cp-sub-txt">${esc(k)} &amp; ${esc(S)} \xB7 ${esc(p.label)}</p>
            ${X(d)}
            <div class="row" style="gap:8px;justify-content:center;margin-top:12px">
              <button type="button" class="btn ghost sm" id="cpExitBtn">Exit</button>
              <button type="button" class="btn gold sm" id="cpAgainBtn">Test Again</button>
            </div>
          </div>
        `,Z(c,d),$("#cpExitBtn",c).onclick=()=>g.close(),$("#cpAgainBtn",c).onclick=()=>lt();return}const u=t[e];D(u),c.innerHTML=`
        <div class="cp-card">
          <div class="cp-meter-top">
            <span class="cp-kicker">LOVE &amp; VIBE METER \xB7 ${e+1}/${t.length}</span>
            <span class="cp-meter-val">\u2764\uFE0F ${y}%</span>
          </div>
          <div class="cp-meter-track"><i style="width:${y}%"></i></div>
          <h3 class="cp-q-title">${esc(u.q)}</h3>
          <div class="cp-opts-grid">
            ${u.opts.map((m,p)=>`<button type="button" class="cp-opt-btn" data-lmopt="${p}" data-testid="cp-lm-opt-${p}">${esc(m.label)}</button>`).join("")}
          </div>
        </div>
      `,$$("[data-lmopt]",c).forEach(m=>{m.onclick=()=>{const p=u.opts[Number(m.dataset.lmopt)];r.push(p?p.pts:16),typeof playSfx=="function"&&playSfx("heartPop"),e++,i()}})};i()},Y=()=>{q(),C=null,vt(),L==="truth_dare"?ht():L==="most_likely"?ct():L==="love_meter"?lt():it()};return b&&tt&&typeof window.createLiveMatchSync=="function"&&(x=window.createLiveMatchSync({roomId:tt,roomCode:z,gameId:"couple_arena",myUid:U,myName:K.name,oppUids:h&&h.oppUid?[h.oppUid]:[],onLeaveRequest:()=>g.close(),onState:t=>{if(!(R||!t)){if(t.switchMode&&t.switchMode!==L){L=t.switchMode,Y();return}typeof C=="function"&&C(t)}}}),x.mountConnectionBanner($("#cpArena",g))),$$("[data-cpmode]",g).forEach(t=>{t.onclick=()=>{L=t.dataset.cpmode,typeof playSfx=="function"&&playSfx("tap"),b&&x&&x.pushState({switchMode:L}),Y()}}),$$("[data-cpduo]",g).forEach(t=>{t.onclick=()=>{b||(P=t.dataset.cpduo,typeof playSfx=="function"&&playSfx("tap"),Y())}}),g.onclose=()=>{R=!0,q(),x&&x.destroy(),typeof VoiceNarrator<"u"&&VoiceNarrator.stop(),typeof clearMyLiveActivity=="function"&&clearMyLiveActivity()},Y(),g}window.launchCoupleArena=launchCoupleArena;