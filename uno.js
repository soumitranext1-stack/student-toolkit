"use strict";const UNO_COLOR_META={red:{label:"Pink",hex:"#e6397b",dark:"#b51d5b",light:"#ff6ba3",glow:"rgba(230,57,123,.45)"},blue:{label:"Blue",hex:"#1575e8",dark:"#0c52ad",light:"#4ea0ff",glow:"rgba(21,117,232,.45)"},yellow:{label:"Yellow",hex:"#f5a623",dark:"#c97b06",light:"#ffd166",glow:"rgba(245,166,35,.45)"},green:{label:"Green",hex:"#78b824",dark:"#50840f",light:"#a3df46",glow:"rgba(120,184,36,.45)"},wild:{label:"Wild",hex:"#f59e0b",dark:"#b45309",light:"#fde047",glow:"rgba(251,191,36,.5)"}},UNO_BOT_ROSTER=[{uid:"uno_b1",name:"AyAd...",avatar:"av_b1",gender:"\u2642"},{uid:"uno_b2",name:"Minni",avatar:"av_g2",gender:"\u2640"},{uid:"uno_b3",name:"Bittu",avatar:"av_b3",gender:"\u2642"},{uid:"uno_b4",name:"Zoya",avatar:"av_g1",gender:"\u2640"},{uid:"uno_b5",name:"Kabir",avatar:"av_b2",gender:"\u2642"}],UNO_QUICK_CHATS=["Nice card! \u{1F525}","Hold on! \u{1F605}","Stack it! +2/+4 \u26A1","ONE!! \u{1F389}","Good game! \u{1F44F}","No mercy! \u{1F608}"],UNO_EMOTES=["\u{1F602}","\u{1F525}","\u{1F631}","\u{1F973}","\u{1F60E}","\u{1F4A5}","\u{1F44F}","\u2764\uFE0F"];function unoAvatarHtml(u){return typeof renderAvatarGlyph=="function"?renderAvatarGlyph(u||"av_b1"):"<span>\u{1F3AE}</span>"}function unoShortName(u,r){const o=String(u||"Player").trim(),k=r||8;return o.length>k?o.slice(0,k-1)+"\u2026":o}function unoFormatClock(u){const r=Math.max(0,Math.floor(Number(u)||0)),o=Math.floor(r/60),k=r%60;return`${String(o).padStart(2,"0")}:${String(k).padStart(2,"0")}`}function unoMascotSvg(u){const r=u||26;return`<svg class="uno-mascot-svg" width="${r}" height="${r}" viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <rect x="6" y="7" width="24" height="22" rx="10" fill="#ffffff" stroke="#0284c7" stroke-width="2"/>
    <rect x="10" y="12" width="16" height="9" rx="4.5" fill="#0f172a"/>
    <circle cx="15" cy="16.5" r="2" fill="#38bdf8"/>
    <circle cx="21" cy="16.5" r="2" fill="#38bdf8"/>
    <path d="M15 24c1.6 1.5 4.4 1.5 6 0" stroke="#0284c7" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="18" cy="4.5" r="2.2" fill="#38bdf8"/>
  </svg>`}function unoCardCornerGlyph(u){return u?u.value==="skip"?"\xD7":u.value==="draw2"?"+2":u.value==="reverse"?"\u21C4":u.value==="discardAll"?`<svg viewBox="0 0 18 18" width="13" height="13" fill="none" aria-hidden="true">
      <rect x="2" y="5" width="9" height="11" rx="2" fill="currentColor" opacity=".45"/>
      <rect x="5" y="3" width="9" height="11" rx="2" fill="currentColor" opacity=".75"/>
      <rect x="8" y="1.5" width="8.5" height="10.5" rx="2" fill="currentColor"/>
    </svg>`:u.value==="wild"?`<svg viewBox="0 0 18 18" width="13" height="13" aria-hidden="true">
      <path d="M9 1a8 8 0 0 1 8 8H9V1z" fill="#1575e8"/>
      <path d="M17 9a8 8 0 0 1-8 8V9h8z" fill="#78b824"/>
      <path d="M9 17a8 8 0 0 1-8-8h8v8z" fill="#f5a623"/>
      <path d="M1 9a8 8 0 0 1 8-8v8H1z" fill="#e6397b"/>
      <circle cx="9" cy="9" r="3" fill="#fff"/>
    </svg>`:u.value==="wild4"?"+4":esc(String(u.value)):""}function unoCardCenterArt(u,r){const o=r?28:19;return u.value==="skip"?`<div class="uc-center-icon uc-skip-ico">
      ${unoMascotSvg(o)}
      <svg viewBox="0 0 48 48" width="${r?48:34}" height="${r?48:34}" fill="none" aria-hidden="true">
        <path d="M12 12l24 24M36 12L12 36" stroke="#fff" stroke-width="8.5" stroke-linecap="round"/>
      </svg>
    </div>`:u.value==="draw2"?`<div class="uc-center-icon uc-d2-ico">
      ${unoMascotSvg(o)}
      <svg viewBox="0 0 54 48" width="${r?52:36}" height="${r?46:32}" fill="none" aria-hidden="true">
        <rect x="7" y="12" width="22" height="30" rx="5" transform="rotate(-12 18 27)" fill="#fff" stroke="rgba(0,0,0,.14)" stroke-width="1.5"/>
        <rect x="24" y="9" width="22" height="30" rx="5" transform="rotate(10 35 24)" fill="#fff" stroke="rgba(0,0,0,.14)" stroke-width="1.5"/>
      </svg>
    </div>`:u.value==="reverse"?`<div class="uc-center-icon uc-rev-ico">
      ${unoMascotSvg(o-2)}
      <svg viewBox="0 0 52 52" width="${r?48:34}" height="${r?48:34}" fill="none" aria-hidden="true">
        <path d="M13 22a14 14 0 0 1 22-8l3-3v11H27l4-4a9 9 0 0 0-13 5" stroke="#fff" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M39 30a14 14 0 0 1-22 8l-3 3V30h11l-4 4a9 9 0 0 0 13-5" stroke="#fff" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    </div>`:u.value==="discardAll"?`<div class="uc-center-icon uc-dall-ico">
      ${unoMascotSvg(o-2)}
      <svg viewBox="0 0 54 48" width="${r?50:35}" height="${r?44:31}" fill="none" aria-hidden="true">
        <rect x="8" y="24" width="34" height="16" rx="4" fill="#fff" opacity=".55"/>
        <rect x="11" y="17" width="34" height="16" rx="4" fill="#fff" opacity=".8"/>
        <rect x="14" y="10" width="34" height="16" rx="4" fill="#fff"/>
        <path d="M23 18h16" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
      </svg>
    </div>`:u.value==="wild"?`<div class="uc-center-icon uc-wild-ico">
      <svg viewBox="0 0 56 56" width="${r?56:40}" height="${r?56:40}" aria-hidden="true">
        <circle cx="28" cy="28" r="24" fill="#fff"/>
        <path d="M28 6a22 22 0 0 1 22 22H28V6z" fill="#1575e8"/>
        <path d="M50 28a22 22 0 0 1-22 22V28h22z" fill="#78b824"/>
        <path d="M28 50A22 22 0 0 1 6 28h22v22z" fill="#f5a623"/>
        <path d="M6 28A22 22 0 0 1 28 6v22H6z" fill="#e6397b"/>
        <circle cx="28" cy="28" r="11" fill="#fff"/>
      </svg>
      <span class="uc-wild-mascot">${unoMascotSvg(r?22:16)}</span>
    </div>`:u.value==="wild4"?`<div class="uc-center-icon uc-w4-ico">
      ${unoMascotSvg(o-2)}
      <svg viewBox="0 0 60 48" width="${r?56:40}" height="${r?44:32}" fill="none" aria-hidden="true">
        <rect x="5" y="15" width="16" height="24" rx="4" transform="rotate(-18 13 27)" fill="#e6397b" stroke="#fff" stroke-width="2"/>
        <rect x="16" y="11" width="16" height="24" rx="4" transform="rotate(-6 24 23)" fill="#1575e8" stroke="#fff" stroke-width="2"/>
        <rect x="27" y="11" width="16" height="24" rx="4" transform="rotate(7 35 23)" fill="#f5a623" stroke="#fff" stroke-width="2"/>
        <rect x="37" y="15" width="16" height="24" rx="4" transform="rotate(18 45 27)" fill="#78b824" stroke="#fff" stroke-width="2"/>
      </svg>
    </div>`:`<div class="uc-center-num">
    <span class="uc-num-mascot">${unoMascotSvg(o)}</span>
    <b>${esc(String(u.value))}</b>
  </div>`}function renderUnoCardHtml(u,r){const o=r||{},U=["uno-wp-card",`col-${u.color==="wild"?"wild":UNO_COLOR_META[u.color]?u.color:"blue"}`,o.large?"is-large":"",o.mini?"is-mini":"",o.playable?"is-playable":"",o.dimmed?"is-dimmed":"",o.pop?"is-pop":""].filter(Boolean).join(" "),R=o.style?` style="${o.style}"`:"",p=o.index!==void 0?` data-card-idx="${o.index}"`:"",T=o.interactive?"button":"div",M=o.interactive?' type="button"':"",c=o.interactive&&o.dimmed?' aria-disabled="true"':"";return`<${T}${M} class="${U}"${p}${R}${c}>
    <span class="uc-inner">
      <span class="uc-corner-tab">${unoCardCornerGlyph(u)}</span>
      <span class="uc-art">${unoCardCenterArt(u,!!o.large)}</span>
    </span>
  </${T}>`}function renderUnoCardBackFan(u){const r=Math.max(1,Math.min(7,Number(u)||0)),o=(r-1)/2;let k="";for(let U=0;U<r;U++){const R=U-o,p=(R*6).toFixed(1),T=(R*7).toFixed(1),M=(Math.abs(R)*1.4).toFixed(1);k+=`<i class="uno-back-mini" style="transform:translate(${T}px,${M}px) rotate(${p}deg)"></i>`}return`<div class="uno-rival-fan" aria-hidden="true">${k}</div>`}function renderGardenScenerySvg(){return`
  <div class="uno-garden-scenery" aria-hidden="true">
    <!-- Top-left woven straw hat + cute snail -->
    <svg class="uno-prop-hat" viewBox="0 0 150 130" fill="none">
      <ellipse cx="74" cy="70" rx="58" ry="48" fill="#d9a557" stroke="#b98338" stroke-width="3" stroke-dasharray="5 3"/>
      <ellipse cx="74" cy="64" rx="34" ry="27" fill="#e8bc6e" stroke="#c38d40" stroke-width="2.5"/>
      <path d="M40 76c14 10 52 10 68 0" stroke="#c96b7e" stroke-width="7" stroke-linecap="round"/>
      <circle cx="48" cy="84" r="10" fill="#d8758a"/>
      <path d="M36 92l12-8 10 12-16 4z" fill="#c76278"/>
      <!-- Cute purple snail peeking under brim -->
      <ellipse cx="89" cy="108" rx="18" ry="10" fill="#e9d5ff" stroke="#a855f7" stroke-width="2"/>
      <circle cx="80" cy="104" r="11" fill="#a855f7" stroke="#7e22ce" stroke-width="2"/>
      <path d="M80 104c3 0 4-3 2-5-3-2-7 1-6 5" stroke="#f3e8ff" stroke-width="2" stroke-linecap="round"/>
      <circle cx="96" cy="95" r="4.5" fill="#fff" stroke="#4c1d95" stroke-width="1.5"/>
      <circle cx="96.5" cy="95" r="2" fill="#1e1b4b"/>
      <circle cx="104" cy="97" r="4.5" fill="#fff" stroke="#4c1d95" stroke-width="1.5"/>
      <circle cx="104.5" cy="97" r="2" fill="#1e1b4b"/>
    </svg>

    <!-- Top-right wooden picnic stump with taiyaki snack plate -->
    <svg class="uno-prop-stump" viewBox="0 0 150 140" fill="none">
      <path d="M12 72l88 52 44-42-88-54z" fill="#60a5fa" opacity=".55"/>
      <ellipse cx="96" cy="48" rx="56" ry="48" fill="#7c4a2d" stroke="#532d18" stroke-width="5"/>
      <ellipse cx="96" cy="44" rx="46" ry="38" fill="#9c6441"/>
      <circle cx="94" cy="44" r="30" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="3"/>
      <!-- Two golden taiyaki fish cakes -->
      <ellipse cx="86" cy="39" rx="14" ry="8" transform="rotate(-24 86 39)" fill="#b47b4e" stroke="#784421" stroke-width="1.8"/>
      <ellipse cx="102" cy="51" rx="14" ry="8" transform="rotate(14 102 51)" fill="#c28554" stroke="#784421" stroke-width="1.8"/>
    </svg>

    <!-- Bottom-left peeking cat -->
    <svg class="uno-prop-cat" viewBox="0 0 130 110" fill="none">
      <path d="M26 70c-12-22-2-48 16-44 10 2 14 14 8 24" stroke="#6b4423" stroke-width="15" stroke-linecap="round"/>
      <ellipse cx="66" cy="86" rx="42" ry="32" fill="#c99e75" stroke="#8a623c" stroke-width="3"/>
      <ellipse cx="48" cy="96" rx="15" ry="12" fill="#fef3c7"/>
    </svg>

    <!-- Decorative garden butterflies & leaves -->
    <span class="uno-leaf-dec l1"></span>
    <span class="uno-leaf-dec l2"></span>
    <span class="uno-leaf-dec l3"></span>
    <span class="uno-butterfly b1">\u{1F98B}</span>
    <span class="uno-butterfly b2">\u2726</span>
  </div>`}function renderScallopedMatSvg(u,r){const o=UNO_COLOR_META[u]||UNO_COLOR_META.blue,k=r===-1?" is-ccw":"";let U="";for(let R=0;R<36;R++){const p=R/36*Math.PI*2,T=(180+Math.cos(p)*158).toFixed(1),M=(180+Math.sin(p)*158).toFixed(1);U+=`<circle cx="${T}" cy="${M}" r="14" fill="#f7f4dc"/>`}return`<svg class="uno-mat-svg" viewBox="0 0 360 360" fill="none" aria-hidden="true">
    <defs>
      <radialGradient id="unoMatGrad" cx="50%" cy="46%" r="54%">
        <stop offset="0%" stop-color="#6dbb51"/>
        <stop offset="78%" stop-color="#569e3f"/>
        <stop offset="100%" stop-color="#488a34"/>
      </radialGradient>
    </defs>
    <g opacity=".97" filter="drop-shadow(0 8px 18px rgba(24,58,12,.28))">${U}</g>
    <circle cx="180" cy="180" r="153" fill="url(#unoMatGrad)" stroke="#f7f4dc" stroke-width="6"/>
    <circle cx="180" cy="180" r="142" stroke="rgba(255,255,255,.18)" stroke-width="2" stroke-dasharray="6 6"/>
    <!-- Subtle center watermark -->
    <text x="180" y="196" text-anchor="middle" font-size="68" font-weight="900" fill="rgba(255,255,255,.09)" letter-spacing="3">UNO</text>
    <!-- 4 Color-Reactive Curved Directional Arrows (flips on Reverse) -->
    <g class="uno-dir-arrows${k}" style="--arr-c:${o.hex};--arr-l:${o.light}">
      <!-- Top-Left to Left -->
      <path d="M168 62 A118 118 0 0 0 74 134" stroke="#ffffff" stroke-width="18" stroke-linecap="round"/>
      <path d="M168 62 A118 118 0 0 0 74 134" stroke="${o.hex}" stroke-width="11" stroke-linecap="round"/>
      <path d="M68 112 L72 140 L98 130" stroke="#ffffff" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M68 112 L72 140 L98 130" stroke="${o.hex}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>

      <!-- Left to Bottom -->
      <path d="M64 192 A118 118 0 0 0 138 286" stroke="#ffffff" stroke-width="18" stroke-linecap="round"/>
      <path d="M64 192 A118 118 0 0 0 138 286" stroke="${o.hex}" stroke-width="11" stroke-linecap="round"/>
      <path d="M116 292 L144 288 L134 262" stroke="#ffffff" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M116 292 L144 288 L134 262" stroke="${o.hex}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>

      <!-- Bottom to Right -->
      <path d="M192 298 A118 118 0 0 0 286 226" stroke="#ffffff" stroke-width="18" stroke-linecap="round"/>
      <path d="M192 298 A118 118 0 0 0 286 226" stroke="${o.hex}" stroke-width="11" stroke-linecap="round"/>
      <path d="M292 248 L288 220 L262 230" stroke="#ffffff" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M292 248 L288 220 L262 230" stroke="${o.hex}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>

      <!-- Right to Top -->
      <path d="M296 168 A118 118 0 0 0 222 74" stroke="#ffffff" stroke-width="18" stroke-linecap="round"/>
      <path d="M296 168 A118 118 0 0 0 222 74" stroke="${o.hex}" stroke-width="11" stroke-linecap="round"/>
      <path d="M244 68 L216 72 L226 98" stroke="#ffffff" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M244 68 L216 72 L226 98" stroke="${o.hex}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
  </svg>`}function openUnoRulesModal(u){let r=Math.max(0,Math.min(3,Number(u)||0));const o=(T,M)=>renderUnoCardHtml({color:T,value:M},{mini:!0}),k=[{title:"Card Type",body:`
        <h4 class="ur-sec-h">1. Number Cards</h4>
        <div class="ur-num-fan">
          ${o("red","0")}${o("blue","1")}${o("yellow","2")}${o("green","3")}${o("red","4")}
          ${o("blue","5")}${o("yellow","6")}${o("green","7")}${o("red","8")}${o("blue","9")}
        </div>
        <p class="ur-p">There are 4 colors of number cards (0\u20139), each with 2 cards. The score equals the card value.</p>
        <h4 class="ur-sec-h">2. Function Cards</h4>
        <div class="ur-fn-row">${o("red","skip")}<p>You can skip your next player's turn compulsively by using this card.</p></div>
        <div class="ur-fn-row">${o("yellow","draw2")}<p>If you use this card, the player next to you will skip their turn and draw 2 cards.</p></div>
        <div class="ur-fn-row">${o("green","reverse")}<p>The order of turn will be reversed when it is used (acts as Skip in 1v1).</p></div>
        <div class="ur-fn-row">${o("blue","discardAll")}<p>It allows you to discard all your cards of the same color in one turn.</p></div>
        <p class="ur-p ur-foot-note">These 4 types of cards (2 for each color) and their score will be <b>\u221220</b>.</p>
      `},{title:"Card Type",body:`
        <h4 class="ur-sec-h">3. Special Cards</h4>
        <div class="ur-fn-row">${o("wild","wild")}<p>It can match with any card and it can change the current color of the card.</p></div>
        <div class="ur-fn-row">${o("wild","wild4")}<p>It can change the current color and let next player draw 4 cards.</p></div>
        <p class="ur-p">There are 2 types of special cards and each type has 4 cards; their score will be <b>\u221250</b>.</p>
        <p class="ur-p">Players can play Wild +4 at any time, but it will trigger a <b>Challenge</b> from the next player. If the player held a card of the previous color, it's a successful challenge and the player must draw 4 cards; otherwise, the challenger draws 6 cards. The next player can also refuse the challenge and draw 4.</p>
        <h4 class="ur-sec-h">4. Fun Play Card Types</h4>
        <p class="ur-p">There are <b>two decks</b> in Fun Play mode \u2014 all types of cards are doubled (240 cards total)!</p>
      `},{title:"Game Rules",body:`
        <h4 class="ur-sec-h">1. Rules of Playing</h4>
        <p class="ur-p">Each player starts with 7 cards. Play a card matching the active <b>Color</b> or <b>Number / Symbol</b>, or play a Wild card.</p>
        <div class="ur-match-demo">
          <div class="ur-demo-pair">${o("yellow","1")}<b>=</b>${o("yellow","5")}</div>
          <div class="ur-demo-pair">${o("red","8")}<b>=</b>${o("blue","8")}</div>
        </div>
        <h4 class="ur-sec-h">2. Rules for ONE</h4>
        <p class="ur-p">Tap the golden <b>ONE</b> button when you are down to 1\u20132 cards! If you forget to call ONE before another player catches you, you draw <b>+2 penalty cards</b>.</p>
        <h4 class="ur-sec-h">3. Victory Rules</h4>
        <p class="ur-p">First player to empty their hand wins immediately! If the <b>05:00</b> match timer reaches 00:00, the player with the highest score (lowest card penalty) wins.</p>
      `},{title:"Game Rules",body:`
        <h4 class="ur-sec-h">Classic &amp; Stake Payouts</h4>
        <p class="ur-p">In 4-Player tables, 1st place claims <b>70%</b> glory and 2nd place takes <b>30%</b>. In Stake matches, the winner takes 90% of the pot!</p>
        <h4 class="ur-sec-h">4. Stacking Rules (Fun Play)</h4>
        <div class="ur-match-demo">
          <div class="ur-demo-pair">${o("red","draw2")}<b>+</b>${o("blue","draw2")}<b>= +4!</b></div>
          <div class="ur-demo-pair">${o("wild","wild4")}<b>\u2192 +8!</b></div>
        </div>
        <p class="ur-p">In <b>Fun Play</b> mode, when hit with a <b>+2</b> or <b>+4</b>, you can stack another <b>+2</b> (on +2) or <b>+4</b> (on +2 or +4) to pass the combined draw penalty to the next player!</p>
        <p class="ur-p">If you cannot stack, tap the robot card shooter to draw the stacked penalty.</p>
      `}],U=modal("",'<div class="uno-rules-wrap" id="unoRulesWrap"></div>',"uno-rules-modal"),R=U.querySelector(".mh");R&&(R.style.display="none");const p=()=>{const T=k[r],M=U.querySelector("#unoRulesWrap");if(!M)return;M.innerHTML=`
      <div class="uno-leaf-board">
        <div class="uno-leaf-crown" aria-hidden="true"></div>
        <div class="uno-leaf-head">
          <span class="ur-leaf-dots">\u2022\u2022\u2022 \u{1F343}</span>
          <h3>${esc(T.title)}</h3>
          <span class="ur-leaf-dots">\u{1F343} \u2022\u2022\u2022</span>
          <button type="button" class="ur-close-x" id="urCloseBtn" aria-label="Close rules">\u2715</button>
        </div>
        <div class="uno-leaf-paper">${T.body}</div>
      </div>
      <div class="uno-rules-pager">
        <button type="button" class="ur-nav-btn" id="urPrevBtn" ${r===0?"disabled":""}>\u2039</button>
        <div class="ur-dots">
          ${k.map((Z,w)=>`<button type="button" class="ur-dot ${w===r?"on":""}" data-ur-pg="${w}" aria-label="Page ${w+1}"></button>`).join("")}
        </div>
        <button type="button" class="ur-nav-btn" id="urNextBtn" ${r===k.length-1?"disabled":""}>\u203A</button>
      </div>
    `;const c=M.querySelector("#urCloseBtn");c&&(c.onclick=()=>U.close());const E=M.querySelector("#urPrevBtn");E&&(E.onclick=()=>{r>0&&(r--,p())});const z=M.querySelector("#urNextBtn");z&&(z.onclick=()=>{r<k.length-1&&(r++,p())}),M.querySelectorAll("[data-ur-pg]").forEach(Z=>{Z.onclick=()=>{r=Number(Z.dataset.urPg)||0,p()}})};return p(),U}window.openUnoRulesModal=openUnoRulesModal;function openUnoInviteModal(u){const r=u||{},o=r.roomCode||"UN"+Math.floor(1e3+Math.random()*9e3),k=r.mode||"classic",U=Number(r.stake)||0,R=typeof getRealOnlineUsers=="function"?getRealOnlineUsers().slice(0,12):(typeof allUsers=="function"?allUsers():[]).filter(w=>w&&w.uid!==(typeof me<"u"?me.uid:"")&&!(typeof isGuestUser=="function"&&isGuestUser(w))).slice(0,12),p=R.length?R:[],T=k==="fun"?"Fun Play (2 Decks + Stack)":k==="1v1"?"1v1 Duel":"Classic (4 Players)",M=typeof buildRoomInviteUrl=="function"?buildRoomInviteUrl({type:"game",gameId:"uno",roomCode:o,mode:k,stake:U}):`?room=${encodeURIComponent(o)}&game=uno&mode=${encodeURIComponent(k)}`,c=`\u{1F0CF} Join my UNO Garden (${T}) table! Room Code: ${o} ${M}`,E=modal("\u{1F465} Invite Friends \xB7 UNO Garden",`
    <div class="uno-inv-shell">
      <div class="uno-inv-code-card">
        <div>
          <small>TABLE ROOM CODE</small>
          <b class="uno-inv-code">${esc(o)}</b>
          <span>${esc(T)} \xB7 ${U>0?`${U} \u{1FA99} Stake`:"Free Table"}</span>
        </div>
        <div class="uno-inv-code-btns">
          <button type="button" class="btn sm" id="unoCopyCodeBtn">Copy</button>
          <button type="button" class="btn gold sm" id="unoShareChatBtn">World Chat</button>
        </div>
      </div>

      ${typeof r.onSwitchMode=="function"?`
        <div class="uno-inv-modes">
          <button type="button" class="uno-inv-mbtn ${k==="classic"?"on":""}" data-umode="classic">Classic 4P</button>
          <button type="button" class="uno-inv-mbtn ${k==="fun"?"on":""}" data-umode="fun">Fun Play +Stack</button>
          <button type="button" class="uno-inv-mbtn ${k==="1v1"?"on":""}" data-umode="1v1">1v1 Duel</button>
        </div>
      `:""}

      <div class="uno-inv-lbl">Online Players (${p.length}) \u2014 Tap to Invite</div>
      <div class="uno-inv-list">
        ${p.length?p.map(w=>{const S=typeof getUserLiveActivity=="function"?getUserLiveActivity(w):{label:"Online"};return`
          <div class="uno-inv-row">
            <div class="uno-inv-av"><span class="sg-av-presence-wrap">${unoAvatarHtml(w.avatar||"av_b1")}<span class="sg-online-dot sm"></span></span></div>
            <div class="uno-inv-info">
              <b>${esc(w.name||"Friend")}</b>
              <small>${esc(S.label||"Online \xB7 Ready for UNO")}</small>
            </div>
            <button type="button" class="btn sm uno-inv-seat-btn" data-inv-uid="${esc(w.uid)}">Invite</button>
          </div>`}).join(""):'<div class="jki-empty">No active online friends right now. Post clickable invite to World Chat!</div>'}
      </div>
    </div>
  `,"uno-invite-modal"),z=$("#unoCopyCodeBtn",E);z&&(z.onclick=()=>{navigator.clipboard&&navigator.clipboard.writeText&&navigator.clipboard.writeText(c).catch(()=>{}),toast(`UNO invite (${o}) copied!`)});const Z=$("#unoShareChatBtn",E);return Z&&(Z.onclick=()=>{if(typeof sendWorldMsg=="function")try{sendWorldMsg(c,{type:"game_invite",gameId:"uno",gameName:"UNO Garden",roomCode:o,mode:k,stake:U,url:M})}catch{}toast(`Posted clickable UNO invite (${o}) to World Chat!`)}),$$("[data-umode]",E).forEach(w=>{w.onclick=()=>{const S=w.dataset.umode;E.close(),typeof r.onSwitchMode=="function"&&r.onSwitchMode(S)}}),$$("[data-inv-uid]",E).forEach(w=>{w.onclick=()=>{const S=w.dataset.invUid,Y=p.find(_e=>_e.uid===S);Y&&(w.textContent="Invited \u2713",w.disabled=!0,typeof sendUniversalRoomInviteToDm=="function"&&sendUniversalRoomInviteToDm(Y,{type:"game",gameId:"uno",gameName:"UNO Garden",roomCode:o,mode:k,stake:U,text:c}),toast(`Sent clickable UNO invite to ${Y.name}!`),typeof r.onInviteFriend=="function"&&r.onInviteFriend(Y))}}),E}window.openUnoInviteModal=openUnoInviteModal;function launchUnoGame(u,r,o,k,U,R){const p=window.UnoRules;if(!p){toast("UNO rules module failed to load");return}const T=R||{},M=typeof uid<"u"&&uid?String(uid):"local_me",c=!!T.spectate,E=T.spectatedUser||(c?r:null),z=c?E&&E.name||"Player":typeof me<"u"&&me&&me.name?me.name:"You",Z=c?E&&E.avatar||"av_b1":typeof me<"u"&&me&&me.avatar?me.avatar:"av_b1",w=c?0:Math.max(0,Math.floor(Number(u)||0)),S=o==="fun"||o==="1v1"?o:"classic",Y=S==="fun",je=Array.from({length:S==="1v1"?2:4},(e,t)=>t),Ee=k==="pro"?"pro":"standard",xe=S==="fun"?"Fun Play":S==="1v1"?"1v1 Duel":"Classic Free",_=window.PvpSyncRules?window.PvpSyncRules.resolveMultiSeatRoster({...T,rival:r},je,M,{uid:M,name:z,avatar:Z},UNO_BOT_ROSTER):null,q=!!(_&&_.isLiveOnline),Ve=String(T.roomId||_&&_.roomId||"").trim(),oe=String(U||_&&_.roomCode||"UN"+Math.floor(1e3+Math.random()*9e3)).toUpperCase();let fe=_&&_.seats.length?_.seats.slice():je.map((e,t)=>{if(t===0)return{seat:0,uid:c?E?.uid||"spec_0":M,name:z,avatar:Z,gender:"\u2642",kind:"host",isBot:c,isRealHuman:!c};const a=UNO_BOT_ROSTER[(t-1)%UNO_BOT_ROSTER.length];return{seat:e,uid:a.uid,name:a.name,avatar:a.avatar,gender:a.gender,kind:"bot",isBot:!0,isRealHuman:!1}});const ze=fe[0]?fe[0].uid:M;if(!c){const e=fe.findIndex(t=>t.uid===M);e>0&&(fe=fe.slice(e).concat(fe.slice(0,e)))}const n=fe.map((e,t)=>({id:c&&t===0?E?.uid||"spec_0":e.uid,uid:c&&t===0?E?.uid||"spec_0":e.uid,name:c&&t===0?z:e.name,avatar:c&&t===0?Z:e.avatar,gender:e.gender||"\u2642",kind:c?"bot":e.kind||(e.isBot?"bot":"joined"),isBot:c?!0:!!e.isBot,isRealHuman:c?!1:!!e.isRealHuman,hand:[],saidUno:!1,micOn:!1})),Ye=n.length,Me=e=>!e||y?!1:c?!0:_?_.shouldRunBotForSeat(e):!!e.isBot;let G=null,se=p.buildDeck(S);const j=[],P=()=>{if(!se.length)if(j.length>1){const e=j.pop(),t=j.splice(0,j.length);for(let a=t.length-1;a>0;a--){const i=Math.floor(Math.random()*(a+1));[t[a],t[i]]=[t[i],t[a]]}se=t,j.push(e)}else se=p.buildDeck(S);return se.pop()};for(let e=0;e<7;e++)for(const t of n)t.hand.push(P());let re=P(),Qe=0;for(;(re.color==="wild"||re.kind!=="number")&&Qe<40;)se.unshift(re),re=P(),Qe++;j.push(re);let C=re.color==="wild"?"blue":re.color,ee=1,f=0,B=0,y=!1,Xe=!1,Se=300,x="matching",le=null,O=null,Q=null,m="Your turn! Match color or number.",Ke=re.id,b={live:!1,mode:"open",noiseGate:!0,tone:"Natural",stream:null},N=null,pe={};const Pe=[],Ie=(e,t)=>{const a=setTimeout(e,t);return Pe.push(a),a};let ye=null,Ce=null,ae=null,he=0,te=!1;const Je=p.TURN_CONFIG&&p.TURN_CONFIG.TURN_SECONDS||15,Be=Je*1e3,De=176,ce=()=>{Ce&&(clearInterval(Ce),Ce=null),ae&&(clearTimeout(ae),ae=null)},Le=()=>{for(ce();Pe.length;)clearTimeout(Pe.pop());ye&&(clearInterval(ye),ye=null)},Fe=()=>{if(b.stream){try{b.stream.getTracks().forEach(e=>e.stop())}catch{}b.stream=null}b.live=!1,n[0].micOn=!1},de=openFullScreenGameView({gameId:"uno",title:c?`Spectating ${z} \xB7 UNO`:"Oh My Card \xB7 UNO",subMeta:xe,statusText:c?"Spectating":xe,statusTone:"turn",themeClass:"gfs-theme-uno",html:`<div class="uno-garden-root" id="unoGardenRoot" data-testid="uno-garden-root"></div>${c?'<div id="unoTableChatHost" class="uno-tchat-host"></div>':""}`});!c&&typeof setMyLiveActivity=="function"&&setMyLiveActivity({type:"game",gameId:"uno",gameName:"UNO Garden",roomCode:oe,mode:S});let W=null;if(c&&typeof createInGameChatWidget=="function"){W=createInGameChatWidget({roomCode:oe,gameName:"UNO Garden",spectate:!0,quickMessages:["Nice play! \u{1F0CF}","Watch out +4! \u{1F525}","ONE! \u{1F514}","Good game! \u{1F91D}"],onSend:t=>{v(0,t)}});const e=$("#unoTableChatHost",de);e&&W.mount(e)}de.onclose=()=>{y=!0,Le(),Fe(),G&&G.destroy(),W&&typeof W.destroy=="function"&&W.destroy(),!c&&typeof setMyLiveActivity=="function"&&setMyLiveActivity({type:"online"})};const l=$("#unoGardenRoot",de),be=e=>({deck:se.map(t=>({...t})),discard:j.map(t=>({...t})),handsByUid:n.reduce((t,a)=>(t[a.id]=a.hand.map(i=>({...i})),t),{}),saidUnoByUid:n.reduce((t,a)=>(t[a.id]=!!a.saidUno,t),{}),activeUid:n[f]?n[f].id:ze,activeColor:C,direction:ee,pendingDraw:B,statusBanner:m,pendingWild4:O?{targetUid:n[0]?.id,offenderUid:n[O.offenderIdx]?.id,prevHand:O.prevHand,prevActiveColor:O.prevActiveColor,newColor:O.newColor}:null,finishedReason:e||null}),ot=e=>{if(!(!e||typeof e!="object")){if(Array.isArray(e.deck)&&(se=e.deck.map(t=>({...t}))),Array.isArray(e.discard)&&e.discard.length&&(j.length=0,e.discard.forEach(t=>j.push({...t}))),e.handsByUid&&typeof e.handsByUid=="object"&&n.forEach(t=>{Array.isArray(e.handsByUid[t.id])&&(t.hand=e.handsByUid[t.id].map(a=>({...a})))}),e.saidUnoByUid&&typeof e.saidUnoByUid=="object"&&n.forEach(t=>{e.saidUnoByUid[t.id]!==void 0&&(t.saidUno=!!e.saidUnoByUid[t.id])}),e.activeColor&&(C=e.activeColor),(e.direction===1||e.direction===-1)&&(ee=e.direction),e.pendingDraw!==void 0&&(B=Number(e.pendingDraw||0)),e.activeUid){const t=n.findIndex(a=>a.id===e.activeUid);t>=0&&(f=t)}e.statusBanner&&(m=String(e.statusBanner)),e.pendingWild4&&e.pendingWild4.targetUid===n[0].id?O={offenderIdx:Math.max(0,n.findIndex(a=>a.id===e.pendingWild4.offenderUid)),prevHand:e.pendingWild4.prevHand||[],prevActiveColor:e.pendingWild4.prevActiveColor||C,newColor:e.pendingWild4.newColor||C}:O=null}},v=(e,t)=>{pe[e]=t,g(),Ie(()=>{pe[e]===t&&(delete pe[e],g())},2200)},at=e=>e===0?"slot-me":Ye===2?"slot-top-center":e===1?"slot-left":e===2?"slot-top":"slot-right",ge=()=>j[j.length-1],qe=(e,t)=>{if(y)return;y=!0,x="gameover",Le(),q&&G&&!t&&G.pushState(be(e||"Match Complete"));const a=p.rankPlayers(n),s=a.findIndex(F=>F.id===n[0].id)===0;let A={headline:c?`\u{1F3C6} ${a[0].name} Won!`:s?"\u{1F3C6} Victory!":"Match Complete",detail:e||""};!Xe&&!c?(Xe=!0,typeof settleArenaMatchOutcome=="function"?A=settleArenaMatchOutcome(s?"win":"lose",w,38,65,22):typeof playSfx=="function"&&playSfx(s?"duelWin":"matchLose")):typeof playSfx=="function"&&playSfx("duelWin"),s&&typeof spawnArenaSparks=="function"&&spawnArenaSparks(l,"#fde047",16),m=e||A.headline,ct(a,A)},it=e=>{if(n[e].hand.length===0){const t=n[e];return qe(`${t.name} emptied their hand!`),!0}return!1},Ze=()=>{if(!l||y||x!=="playing")return;const e=Math.max(0,he-Date.now()),t=Math.ceil(e/1e3),a=Math.max(0,Math.min(1,e/Be)),i=l.querySelector(".uno-seat.is-turn .uno-turn-ring-fg"),s=l.querySelector(".uno-seat.is-turn .uno-turn-pill");i&&(i.style.strokeDashoffset=String((De*(1-a)).toFixed(1)),i.classList.toggle("warn",t<=7&&t>4),i.classList.toggle("danger",t<=4)),s&&(s.textContent=`${t}s`,s.classList.toggle("warn",t<=7&&t>4),s.classList.toggle("danger",t<=4))},Ge=()=>{if(y||x!=="playing"||f!==0)return;if(ce(),O){We(!1);return}if(le!==null){const i=le;if(le=null,n[0].hand[i]){const A=n[0].hand.filter((V,h)=>h!==i),F=p.pickDominantColor(A,C);ke(0,i,F);return}}const e=n[0].hand,t=p.chooseNoobMove(e,ge(),C,B,Y);if(t.action==="draw"||!t.card){v(0,"\u{1F916} Auto Draw"),we(0);return}const a=e.findIndex(i=>i.id===t.card.id);if(a<0){we(0);return}e.length===2&&(n[0].saidUno=!0),v(0,"\u{1F916} Auto-Play"),ke(0,a,t.chosenColor)},et=()=>{if(!te||y)return;te=!1;const e=l&&l.querySelector("#unoAfkBanner");e&&e.remove();const t=l&&l.querySelector(".uno-afk-dot");if(t&&t.remove(),toast("\u{1F44B} Manual control resumed!"),x==="playing"&&f===0){ae&&clearTimeout(ae);const a=Math.max(1200,he-Date.now());ae=setTimeout(()=>{y||x!=="playing"||f!==0||(te=!0,toast("\u23F1\uFE0F 15s time up! Auto-Play Bot took over \u2014 tap screen to resume"),Ge())},a)}},ve=()=>{if(ce(),y||x!=="playing")return;const e=n[f];if(e){if(he=Date.now()+Be,Ze(),Ce=setInterval(Ze,100),Me(e)&&!O){const t=p.getTurnActionDelayMs(!0,!1);ae=setTimeout(()=>st(),t)}else if(f===0&&!c){if(q)return;if(te){const t=p.getTurnActionDelayMs(!1,!0);ae=setTimeout(()=>{y||x!=="playing"||f!==0||!te||q||Ge()},t)}else ae=setTimeout(()=>{y||x!=="playing"||f!==0||q||(te=!0,toast("\u23F1\uFE0F 15s time up! Auto-Play Bot took over \u2014 tap screen to resume"),Ge())},Be)}}},I=(e,t)=>{y||(ce(),f=p.getNextSeat(f,n.length,ee,e??1),f===0&&te&&!q?m="\u{1F916} Auto-Play ON (3s) \u2014 tap screen to take control":n[f]&&Me(n[f])?m=`${n[f].name} is thinking\u2026`:n[f]&&f!==0&&q&&(m=`Waiting for ${n[f].name}'s card\u2026`),q&&G&&!t&&G.pushState(be(null)),g(),ve())},ke=(e,t,a)=>{if(y)return;const i=n[e],s=i.hand[t];if(!s||!p.canPlayCard(s,ge(),C,B,Y))return;ce();const A=i.hand.slice(),F=C;let V=1;if(s.value==="discardAll"){const h=p.applyDiscardAll(i.hand,s);i.hand=h.remainingHand;for(const ne of h.discardedCards)j.push(ne);V=h.discardedCards.length,C=s.color}else i.hand.splice(t,1),j.push(s),C=s.color==="wild"?a||"blue":s.color;if(Ke=s.id,typeof playSfx=="function"){const h=["reverse","skip","draw2","wild","wild4","discardAll"].includes(s.value);playSfx(h?"capture":"cardPlay")}if(i.hand.length>1&&(i.saidUno=!1),i.hand.length===1?i.isBot?Math.random()<.72?(i.saidUno=!0,v(e,"ONE! \u{1F514}")):(i.saidUno=!1,Q=e):i.saidUno||(m="Quick! Tap ONE! before getting caught!"):Q===e&&(Q=null),!it(e)){if(s.value==="discardAll"){m=`${i.name} cleared ${V} ${UNO_COLOR_META[C].label} card${V>1?"s":""}!`,v(e,`Clear \xD7${V}! \u2728`),I(1);return}if(s.value==="reverse"){n.length===2?(m=`${i.name} played Reverse (acts as Skip in 1v1)!`,v(e,"Reverse! \u21C4"),I(2)):(ee=ee===1?-1:1,m=`${i.name} reversed turn order!`,v(e,"Reverse! \u21C4"),I(1));return}if(s.value==="skip"){const h=n[p.getNextSeat(e,n.length,ee,1)];m=`${i.name} skipped ${h.name}!`,v(e,"Skip! \xD7"),I(2);return}if(s.value==="draw2"){if(Y)B+=2,m=`${i.name} stacked +2 (Total +${B})!`,v(e,`Stack +${B}! \u26A1`),I(1);else{const h=p.getNextSeat(e,n.length,ee,1);n[h].hand.push(P(),P()),n[h].saidUno=!1,m=`${i.name} hit ${n[h].name} with +2!`,v(e,"+2! \u{1F4A5}"),v(h,"+2 cards \u{1F635}"),I(2)}return}if(s.value==="wild"){m=`${i.name} switched color to ${UNO_COLOR_META[C].label}!`,v(e,`${UNO_COLOR_META[C].label}! \u{1F3A8}`),I(1);return}if(s.value==="wild4"){const h=p.getNextSeat(e,n.length,ee,1);if(Y){B+=4,m=`${i.name} dropped Wild +4 (Stack +${B}) \u2192 ${UNO_COLOR_META[C].label}!`,v(e,`+${B}! \u{1F308}`),I(1);return}if(v(e,`Wild +4 \u2192 ${UNO_COLOR_META[C].label}!`),h===0){f=0,O={offenderIdx:e,prevHand:A,prevActiveColor:F,newColor:C},m=`${i.name} played Wild +4! Challenge or Draw 4?`,g(),ve();return}else if(q&&!Me(n[h])){if(f=h,m=`${i.name} played Wild +4! Waiting for ${n[h].name} to Challenge or Draw 4\u2026`,G){const ne=be(null);ne.pendingWild4={targetUid:n[h].id,offenderUid:i.id,prevHand:A,prevActiveColor:F,newColor:C},G.pushState(ne)}g(),ve();return}else{if(Math.random()<.38){const X=p.evaluateWild4Challenge(A,F);if(X.challengeSucceeded){for(let K=0;K<X.offenderDraw;K++)n[e].hand.push(P());n[e].saidUno=!1,m=`${n[h].name} challenged & CAUGHT ${i.name}! ${i.name} draws 4!`,v(h,"Caught bluff! \u2696\uFE0F"),v(e,"Busted +4 \u{1F605}"),I(1)}else{for(let K=0;K<X.challengerDraw;K++)n[h].hand.push(P());n[h].saidUno=!1,m=`${n[h].name} challenged & FAILED! Draws 6 cards!`,v(h,"Failed +6! \u{1F631}"),I(2)}}else{for(let X=0;X<4;X++)n[h].hand.push(P());n[h].saidUno=!1,m=`${n[h].name} accepted +4 cards!`,v(h,"+4 cards \u{1F635}"),I(2)}return}}m=`${i.name} played ${UNO_COLOR_META[C].label} ${s.value}`,I(1)}},We=e=>{if(!O||y)return;ce();const t=O;O=null;const a=n[t.offenderIdx];if(!e){for(let s=0;s<4;s++)n[0].hand.push(P());n[0].saidUno=!1,m=`You accepted +4 from ${a.name}. Turn skipped.`,v(0,"+4 cards \u{1F605}"),I(1);return}const i=p.evaluateWild4Challenge(t.prevHand,t.prevActiveColor);if(i.challengeSucceeded){for(let s=0;s<i.offenderDraw;s++)a.hand.push(P());a.saidUno=!1,m=`Challenge WON! ${a.name} bluffed and draws 4! Your turn!`,v(0,"Caught bluff! \u2696\uFE0F"),v(t.offenderIdx,"Busted +4 \u{1F635}"),typeof playSfx=="function"&&playSfx("coin"),f=0,q&&G&&G.pushState(be(null)),g(),ve()}else{for(let s=0;s<i.challengerDraw;s++)n[0].hand.push(P());n[0].saidUno=!1,m=`Challenge failed \u2014 ${a.name} had no ${UNO_COLOR_META[t.prevActiveColor].label}! You draw 6.`,v(0,"Ouch +6! \u{1F631}"),typeof playSfx=="function"&&playSfx("duelWrong"),I(1)}},we=e=>{if(y||e!==f)return;ce();const t=n[e];if(B>0){const i=B;B=0;for(let s=0;s<i;s++)t.hand.push(P());t.saidUno=!1,m=`${t.name} drew stacked +${i} cards!`,v(e,`Drew +${i} \u{1F635}`),typeof playSfx=="function"&&playSfx("duelWrong"),I(1);return}const a=P();t.hand.push(a),t.saidUno=!1,typeof playSfx=="function"&&playSfx("cardDraw"),m=`${t.name} drew a card from the visor shooter.`,v(e,"Draw \u{1F0CF}"),I(1)},st=()=>{if(y||x!=="playing"||!Me(n[f]))return;const e=n[f],t=p.getNextSeat(f,n.length,ee,1);n[0].hand.length===1&&!n[0].saidUno&&Math.random()<.45&&(n[0].hand.push(P(),P()),m=`${e.name} caught you forgetting ONE! +2 cards!`,v(f,"Caught! +2! \u{1F608}"),toast("Forgot to shout ONE! Drew +2 penalty cards."));const a=p.chooseBotMove(e.hand,ge(),C,B,Y,n[t].hand.length,Ee);if(a.action==="draw"||!a.card){we(f);return}const i=e.hand.findIndex(s=>s.id===a.card.id);if(i<0){we(f);return}ke(f,i,a.chosenColor)},$e=()=>{if(!(x==="playing"||y)){if(x="playing",q){const e=n.findIndex(t=>t.id===ze);e>=0&&(f=e),f!==0&&n[f]&&(m=`Waiting for ${n[f].name}'s opening card\u2026`)}ye||(ye=setInterval(()=>{if(y||x!=="playing")return;Se--;const e=l&&l.querySelector("#unoClockVal");e&&(e.textContent=unoFormatClock(Se)),Se<=0&&qe("Time up! Ranked by highest card score.")},1e3)),q&&G&&_&&_.isHost&&G.pushState(be(null)),g(),ve()}},tt=async()=>{if(b.live){Fe(),toast("Mic muted"),g();return}try{if(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia){const e=typeof window<"u"&&window.PartyRoomRules?window.PartyRoomRules:null,t=e&&typeof e.buildVoiceAudioConstraints=="function"?e.buildVoiceAudioConstraints({hqAudio:!0}):{primary:{audio:{echoCancellation:!0,noiseSuppression:!0,autoGainControl:!0,channelCount:1},video:!1},safe:{audio:{echoCancellation:!0,noiseSuppression:!0,autoGainControl:!0},video:!1},basic:{audio:!0,video:!1}};for(const a of[t.primary,t.safe,t.basic])try{if(b.stream=await navigator.mediaDevices.getUserMedia(a),b.stream)break}catch{}b.stream&&b.stream.getAudioTracks().forEach(a=>{try{"contentHint"in a&&(a.contentHint="speech")}catch{}})}b.live=!0,n[0].micOn=!0,toast(`Live Mic ON (${b.mode==="ptt"?"Push-to-Talk":"Open Mic"} \xB7 ${b.tone})`)}catch{b.live=!0,n[0].micOn=!0,toast(`Voice Room Mic ON (${b.tone})`)}g()},He=e=>{e!==S&&(Le(),Fe(),launchUnoGame(w,r,e,Ee,oe))},nt=e=>{if(!e||!e.name)return;const t=n.length>1?1:0;t>0&&(n[t].name=e.name,n[t].avatar=e.avatar||"av_b1",n[t].id=e.uid||n[t].id,v(t,"Joined! \u{1F44B}"),g())},rt=()=>{if(!N)return"";if(N==="mic"){const e=["Natural","Deep","Crisp","Studio"];return`<div class="uno-pop-card uno-mic-pop" data-testid="uno-mic-popover">
        <div class="uno-pop-head">
          <b>\u{1F399}\uFE0F Mic &amp; Voice Options</b>
          <button type="button" class="uno-pop-x" data-close-pop="1">\u2715</button>
        </div>
        <div class="uno-pop-row">
          <span>Live Microphone</span>
          <button type="button" class="uno-tog-btn ${b.live?"on":""}" id="unoPopMicLive">${b.live?"ON \xB7 Live":"OFF \xB7 Muted"}</button>
        </div>
        <div class="uno-pop-row">
          <span>Input Mode</span>
          <div class="uno-seg">
            <button type="button" class="${b.mode==="open"?"on":""}" data-mic-mode="open">Open Mic</button>
            <button type="button" class="${b.mode==="ptt"?"on":""}" data-mic-mode="ptt">Push-to-Talk</button>
          </div>
        </div>
        <div class="uno-pop-row">
          <span>Noise Gate</span>
          <button type="button" class="uno-tog-btn ${b.noiseGate?"on":""}" id="unoPopNoiseGate">${b.noiseGate?"Enabled":"Off"}</button>
        </div>
        <div class="uno-pop-row col">
          <span>AI Voice Tone</span>
          <div class="uno-tone-pills">
            ${e.map(t=>`<button type="button" class="${b.tone===t?"on":""}" data-mic-tone="${t}">${t}</button>`).join("")}
          </div>
        </div>
      </div>`}return N==="chat"?`<div class="uno-pop-card uno-chat-pop" data-testid="uno-chat-popover">
        <div class="uno-pop-head">
          <b>\u{1F4AC} Quick Voice &amp; Emotes</b>
          <button type="button" class="uno-pop-x" data-close-pop="1">\u2715</button>
        </div>
        <div class="uno-emote-grid">
          ${UNO_EMOTES.map(e=>`<button type="button" class="uno-em-btn" data-uno-em="${e}">${e}</button>`).join("")}
        </div>
        <div class="uno-qc-list">
          ${UNO_QUICK_CHATS.map(e=>`<button type="button" class="uno-qc-btn" data-uno-qc="${esc(e)}">${esc(e)}</button>`).join("")}
        </div>
      </div>`:N==="menu"?`<div class="uno-pop-card uno-menu-pop" data-testid="uno-menu-popover">
        <div class="uno-pop-head">
          <b>\u2630 Table Menu \xB7 ${esc(xe)}</b>
          <button type="button" class="uno-pop-x" data-close-pop="1">\u2715</button>
        </div>
        <div class="uno-menu-list">
          <button type="button" id="unoMenuRules">\u{1F4D6} Card Types &amp; Rules</button>
          <button type="button" id="unoMenuInvite">\u{1F465} Invite Friend (Code ${esc(oe)})</button>
          <button type="button" data-menu-mode="classic" class="${S==="classic"?"on":""}">\u{1F33F} Classic 4P</button>
          <button type="button" data-menu-mode="fun" class="${S==="fun"?"on":""}">\u26A1 Fun Play (2 Decks + Stack)</button>
          <button type="button" data-menu-mode="1v1" class="${S==="1v1"?"on":""}">\u2694\uFE0F 1v1 Duel</button>
          <button type="button" id="unoMenuExit" class="danger">\u{1F6AA} Exit Table</button>
        </div>
      </div>`:""},lt=()=>{if(x!=="matching"&&x!=="matched")return"";const e=x==="matched",t=[];for(let a=0;a<Ye;a++){const i=n[a],s=a===0||e;t.push(`
        <div class="uno-vs-slot s${a} ${s?"filled":"empty"}">
          <div class="uno-vs-av">${s?unoAvatarHtml(i.avatar):"<span>Empty</span>"}</div>
          ${s?`<span class="uno-vs-name">${esc(unoShortName(i.name,9))}</span>`:""}
        </div>
      `)}return`<div class="uno-match-overlay" id="unoMatchOverlay" data-testid="uno-match-overlay">
      <div class="uno-match-top">
        <button type="button" class="uno-m-pill" id="unoMatchExitBtn">\u2715 Exit</button>
        <span class="uno-m-title">${esc(xe)}</span>
        <button type="button" class="uno-m-pill" id="unoMatchSkipBtn">Start \u203A</button>
      </div>
      <div class="uno-match-radar">
        <div class="uno-radar-ring"></div>
        <div class="uno-vs-badge">VS</div>
        ${t.join("")}
      </div>
      <div class="uno-match-status">
        <b>${e?"Match succeeded!":"Matching..."}</b>
        <small>${e?"Dealing 7 cards \xB7 Tap anywhere to play":"Finding table players \xB7 Tap to start immediately"}</small>
      </div>
    </div>`},ct=(e,t)=>{if(!l)return;g();const a=document.createElement("div");a.className="uno-go-overlay",a.dataset.testid="uno-gameover-overlay",a.innerHTML=`
      <div class="uno-go-card">
        <div class="uno-leaf-crown" aria-hidden="true"></div>
        <h3 class="uno-go-h">${e[0].id==="me"?"\u{1F3C6} VICTORY!":"\u{1F33F} MATCH OVER"}</h3>
        <p class="uno-go-sub">${esc(t.headline)} ${t.detail?"\xB7 "+esc(t.detail):""}</p>
        <div class="uno-go-ranks">
          ${e.map((A,F)=>{const V=n[A.idx];return`<div class="uno-go-row ${A.id==="me"?"is-me":""} ${F===0?"is-win":""}">
              <span class="uno-go-pos">#${F+1}</span>
              <div class="uno-go-av">${unoAvatarHtml(V.avatar)}</div>
              <div class="uno-go-meta">
                <b>${esc(V.name)}</b>
                <small>${A.cardCount===0?"Cleared hand!":`${A.cardCount} cards left`}</small>
              </div>
              <span class="uno-go-score">${A.score===0?"WIN":A.score}</span>
            </div>`}).join("")}
        </div>
        <div class="uno-go-actions">
          <button type="button" class="uno-go-exit" id="unoGoExitBtn">Exit</button>
          <button type="button" class="uno-go-again" id="unoGoAgainBtn">Play Again</button>
        </div>
      </div>
    `,l.appendChild(a);const i=a.querySelector("#unoGoExitBtn");i&&(i.onclick=()=>de.close());const s=a.querySelector("#unoGoAgainBtn");s&&(s.onclick=()=>launchUnoGame(w,r,S,Ee,oe))},g=()=>{if(!l)return;const e=ge(),t=!c&&x==="playing"&&f===0&&!y&&!O,a=typeof SFX<"u"&&typeof SFX.isMuted=="function"?SFX.isMuted():!1,i=n[0].hand,s=i.length,A=(s-1)/2,F=s>9?-22:s>6?-14:s>4?-8:-2,V=i.map((H,ie)=>{const J=t&&p.canPlayCard(H,e,C,B,Y),ue=ie-A,d=(ue*(s>8?1.6:2.1)).toFixed(1),D=(Math.abs(ue)*(s>8?1.1:1.5)).toFixed(1);return renderUnoCardHtml(H,{interactive:!c,index:ie,playable:J,dimmed:!c&&!J,style:`margin-left:${ie===0?0:F}px;transform:translateY(${D}px) rotate(${d}deg);z-index:${ie+1}`})}).join(""),h=he>0?Math.max(0,Math.ceil((he-Date.now())/1e3)):Je,ne=he>0?Math.max(0,Math.min(1,(he-Date.now())/Be)):1,X=(De*(1-ne)).toFixed(1),K=H=>H?`<svg class="uno-turn-ring-svg" viewBox="0 0 64 64" aria-hidden="true">
           <circle class="uno-turn-ring-bg" cx="32" cy="32" r="28"/>
           <circle class="uno-turn-ring-fg ${h<=4?"danger":h<=7?"warn":""}" cx="32" cy="32" r="28" stroke-dasharray="${De}" stroke-dashoffset="${X}"/>
         </svg>
         <span class="uno-turn-pill ${h<=4?"danger":h<=7?"warn":""}" data-testid="uno-turn-timer">${h}s</span>`:"",Ue=n.slice(1).map((H,ie)=>{const J=ie+1,ue=x==="playing"&&f===J&&!y,d=pe[J]?`<div class="uno-seat-bubble">${esc(pe[J])}</div>`:"",D=H.hand.length===1&&H.saidUno?'<span class="uno-said-badge">ONE!</span>':"";return`<div class="uno-seat ${at(J)} ${ue?"is-turn":""}" data-seat="${J}">
        ${renderUnoCardBackFan(H.hand.length)}
        <div class="uno-av-ring">
          ${K(ue)}
          <div class="uno-av-clip">${unoAvatarHtml(H.avatar)}</div>
          <span class="uno-cnt-badge">${H.hand.length}</span>
          ${D}
        </div>
        <span class="uno-seat-name">${esc(unoShortName(H.name,9))}</span>
        ${d}
      </div>`}).join(""),Ae=!c&&n[0].hand.length<=2&&!n[0].saidUno,Te=pe[0]?`<div class="uno-seat-bubble me">${esc(pe[0])}</div>`:"",Oe=le!==null?`
      <div class="uno-center-dialog" data-testid="uno-wild-picker">
        <div class="uno-dialog-box">
          <b>Choose Active Color</b>
          <div class="uno-color-wheel-grid">
            <button type="button" class="uno-cw-btn c-red" data-pick-color="red">Pink</button>
            <button type="button" class="uno-cw-btn c-blue" data-pick-color="blue">Blue</button>
            <button type="button" class="uno-cw-btn c-yellow" data-pick-color="yellow">Yellow</button>
            <button type="button" class="uno-cw-btn c-green" data-pick-color="green">Green</button>
          </div>
          <button type="button" class="uno-dlg-cancel" id="unoCancelWildBtn">Cancel</button>
        </div>
      </div>
    `:"",Ne=O?`
      <div class="uno-center-dialog" data-testid="uno-challenge-dialog">
        <div class="uno-dialog-box">
          <b>\u26A1 Wild +4 Challenge!</b>
          <p>${esc(n[O.offenderIdx].name)} played Wild +4! Did they bluff while holding <b>${esc(UNO_COLOR_META[O.prevActiveColor].label)}</b>?</p>
          <div class="uno-ch-btns">
            <button type="button" class="uno-ch-btn challenge" id="unoDoChallengeBtn">\u2694\uFE0F Challenge</button>
            <button type="button" class="uno-ch-btn accept" id="unoAccept4Btn">Draw 4</button>
          </div>
        </div>
      </div>
    `:"",Re=!c&&Q!==null&&n[Q]&&n[Q].hand.length===1&&!n[Q].saidUno?`<button type="button" class="uno-catch-pill" id="unoCatchBtn">\u{1F514} Catch ${esc(unoShortName(n[Q].name,7))} +2!</button>`:"";l.innerHTML=`
      ${renderGardenScenerySvg()}
      ${c?`<div class="sg-spectate-banner">\u{1F441}\uFE0F Spectating <b>${esc(z)}</b>'s UNO match \xB7 Room ${esc(oe)}</div>`:""}

      <!-- Top Garden HUD Bar -->
      <div class="uno-top-hud">
        <div class="uno-top-left">
          <button type="button" class="uno-blue-menu-btn" id="unoMenuBtn" aria-label="Open UNO Menu" data-testid="uno-menu-btn">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
          </button>
          <span class="uno-mode-chip ${S==="fun"?"is-fun":""}">${c?"\u{1F441}\uFE0F Live View":S==="fun"?"\u26A1 Fun +Stack":S==="1v1"?"\u2694\uFE0F 1v1":"\u{1F33F} Classic"}</span>
        </div>

        <div class="uno-clock-pill" aria-label="Match countdown timer">
          <span id="unoClockVal">${unoFormatClock(Se)}</span>
          <span class="uno-alarm-ico" aria-hidden="true">
            <svg viewBox="0 0 36 36" width="32" height="32" fill="none">
              <circle cx="9" cy="9" r="5" fill="#ef4444"/>
              <circle cx="27" cy="9" r="5" fill="#ef4444"/>
              <circle cx="18" cy="19" r="13" fill="#f43f5e" stroke="#be123c" stroke-width="2"/>
              <circle cx="18" cy="19" r="9.5" fill="#fff5f5"/>
              <path d="M18 13v6l4 3" stroke="#be123c" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </span>
        </div>

        <div class="uno-top-right">
          <button type="button" class="uno-top-pill" id="unoRulesBtn" title="Card Types & Rules" data-testid="uno-rules-btn">?</button>
          <button type="button" class="uno-top-pill invite" id="unoInviteBtn" title="Invite Friend" data-testid="uno-invite-btn">\u{1F465}</button>
          <button type="button" class="uno-top-pill exit" id="unoExitTopBtn" title="Exit Table">\u2715</button>
        </div>
      </div>

      <!-- Center Picnic Table Stage -->
      <div class="uno-table-stage">
        <div class="uno-mat-wrap">
          ${renderScallopedMatSvg(C,ee)}

          <!-- Center Active Card -->
          <div class="uno-center-pile">
            ${renderUnoCardHtml(e,{large:!0,pop:e.id===Ke})}
            ${B>0?`<span class="uno-stack-pill">STACK +${B}!</span>`:""}
          </div>

          <!-- Robot Visor Draw Deck Dispenser (Left Edge) -->
          <button type="button" class="uno-visor-deck ${t?"is-ready":""}" id="unoDrawBtn" data-testid="uno-draw-btn" title="${B>0?`Take +${B} stack`:"Tap to draw a card"}">
            <span class="uno-visor-card-peek"></span>
            <span class="uno-visor-body">
              <span class="uno-visor-ant"></span>
              <span class="uno-visor-screen">
                <i>&gt;</i><i>&lt;</i>
              </span>
            </span>
            <span class="uno-visor-lbl">${B>0?`TAKE +${B}`:`DRAW (${se.length})`}</span>
          </button>

          <!-- Opponent Seats -->
          ${Ue}

          <!-- User Avatar (Bottom-Left of Mat) -->
          <div class="uno-seat slot-me ${x==="playing"&&f===0&&!y?"is-turn":""}" data-seat="0">
            <div class="uno-av-ring me">
              ${K(x==="playing"&&f===0&&!y)}
              <div class="uno-av-clip">${unoAvatarHtml(n[0].avatar)}</div>
              ${n[0].micOn?'<span class="uno-mic-dot live" title="Mic Live">\u{1F399}</span>':""}
              ${te?'<span class="uno-afk-dot" title="Auto-Play Active">\u{1F916}</span>':""}
              ${n[0].saidUno?'<span class="uno-said-badge">ONE!</span>':""}
            </div>
            <span class="uno-seat-name">${esc(unoShortName(n[0].name,9))}</span>
            ${Te}
          </div>

          <!-- Tactile Golden ONE Button (Bottom-Right of Mat) -->
          <button type="button" class="uno-one-btn ${Ae?"is-hot":""} ${n[0].saidUno?"is-called":""}" id="unoOneBtn" data-testid="uno-one-btn" aria-label="Shout ONE">
            <span class="uno-one-face">
              <i class="uno-one-dot"></i>
              <b>ONE</b>
            </span>
          </button>

          ${Re}
        </div>

        ${te&&!y?'<button type="button" class="turn-afk-banner uno-afk" id="unoAfkBanner" data-testid="uno-afk-banner">\u{1F916} Auto-Play Active (3s) \xB7 Tap anywhere to resume</button>':""}

        <div class="uno-status-strip">
          <span class="uno-col-dot" style="background:${(UNO_COLOR_META[C]||UNO_COLOR_META.blue).hex}"></span>
          <span class="uno-status-txt">${esc(m)}</span>
        </div>
      </div>

      <!-- Bottom Fanned Player Hand -->
      <div class="uno-hand-zone">
        <div class="uno-hand-fan" id="unoHandFan" data-testid="uno-hand-fan">
          ${V}
        </div>
      </div>

      <!-- Popover Host cleanly ABOVE the bottom dock -->
      <div class="uno-popover-host" id="unoPopoverHost">${rt()}</div>

      <!-- Bottom Garden Voice / Mic / Chat Dock -->
      <div class="uno-voice-dock" data-testid="uno-voice-dock">
        <div class="uno-dock-left">
          <button type="button" class="uno-g-btn spk ${a?"muted":""}" id="unoSpkBtn" aria-label="Toggle Sound" title="Sound FX">
            <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <path d="M11 5L6 9H3v6h3l5 4V5z"/>
              ${a?'<path d="M22 9l-6 6M16 9l6 6"/>':'<path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5.5a9.5 9.5 0 0 1 0 13"/>'}
            </svg>
          </button>
          <button type="button" class="uno-g-btn mic ${b.live?"live":"muted"}" id="unoMicBtn" aria-label="Toggle Live Mic" title="Toggle Live Mic" data-testid="uno-mic-btn">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <rect x="9" y="2.5" width="6" height="11" rx="3"/>
              <path d="M5 10.5a7 7 0 0 0 14 0M12 17.5V21"/>
              ${b.live?"":'<path d="M3 3l18 18"/>'}
            </svg>
          </button>
          <button type="button" class="uno-g-btn gear ${N==="mic"?"on":""}" id="unoMicOptsBtn" aria-label="Mic Options" title="Mic & Voice Options" data-testid="uno-mic-opts-btn">\u2699\uFE0F</button>
        </div>

        <form class="uno-dock-chat-form" id="unoChatForm">
          <input type="text" id="unoChatInput" placeholder="Say hi..." maxlength="60" autocomplete="off">
        </form>

        <button type="button" class="uno-g-btn chat ${N==="chat"?"on":""}" id="unoChatPopBtn" aria-label="Quick Voice & Emotes" title="Quick Voice & Emotes" data-testid="uno-chat-btn">
          <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5z"/>
            <circle cx="9" cy="11.5" r="1" fill="#fff"/><circle cx="12.5" cy="11.5" r="1" fill="#fff"/><circle cx="16" cy="11.5" r="1" fill="#fff"/>
          </svg>
        </button>
      </div>

      ${Oe}
      ${Ne}
      ${lt()}
    `,dt()},dt=()=>{if(!l)return;const e=l.querySelector("#unoMatchOverlay");if(e){const d=l.querySelector("#unoMatchExitBtn");d&&(d.onclick=L=>{L.stopPropagation(),de.close()});const D=l.querySelector("#unoMatchSkipBtn");D&&(D.onclick=L=>{L.stopPropagation(),$e()}),e.onclick=()=>$e()}const t=l.querySelector("#unoMenuBtn");t&&(t.onclick=()=>{N=N==="menu"?null:"menu",g()});const a=l.querySelector("#unoRulesBtn");a&&(a.onclick=()=>{N=null,openUnoRulesModal(0)});const i=l.querySelector("#unoInviteBtn");i&&(i.onclick=()=>{N=null,openUnoInviteModal({roomCode:oe,mode:S,stake:w,onSwitchMode:He,onInviteFriend:nt})});const s=l.querySelector("#unoExitTopBtn");s&&(s.onclick=()=>de.close());const A=l.querySelector("#unoDrawBtn");A&&(A.onclick=()=>{if(x!=="playing"||f!==0||y||O){toast("Wait for your turn!");return}we(0)});const F=l.querySelector("#unoOneBtn");F&&(F.onclick=()=>{n[0].hand.length<=2?(n[0].saidUno=!0,v(0,"ONE!! \u{1F514}"),typeof playSfx=="function"&&playSfx("coin"),toast("ONE! You are protected!"),g()):(v(0,"ONE soon! \u2728"),toast("Shout ONE when you have 1\u20132 cards left!"))});const V=l.querySelector("#unoCatchBtn");V&&Q!==null&&(V.onclick=()=>{const d=n[Q];d&&d.hand.length===1&&!d.saidUno&&(d.hand.push(P(),P()),m=`Caught ${d.name} forgetting ONE! +2 penalty cards!`,v(0,"Caught +2! \u{1F514}"),v(Q,"Busted +2 \u{1F605}"),typeof playSfx=="function"&&playSfx("coin"),Q=null,g())}),l.querySelectorAll("#unoHandFan [data-card-idx]").forEach(d=>{d.onclick=()=>{if(x!=="playing"||f!==0||y||O)return;const D=Number(d.dataset.cardIdx),L=n[0].hand[D];if(L){if(!p.canPlayCard(L,ge(),C,B,Y)){typeof playSfx=="function"&&playSfx("duelWrong"),toast(B>0?"Stack a +2/+4 or tap the visor shooter to draw!":"Match active color or symbol, or draw!");return}if(L.color==="wild"){le=D,g();return}ke(0,D,L.color)}}}),l.querySelectorAll("[data-pick-color]").forEach(d=>{d.onclick=()=>{const D=d.dataset.pickColor,L=le;le=null,L!==null&&ke(0,L,D)}});const h=l.querySelector("#unoCancelWildBtn");h&&(h.onclick=()=>{le=null,g()});const ne=l.querySelector("#unoDoChallengeBtn");ne&&(ne.onclick=()=>We(!0));const X=l.querySelector("#unoAccept4Btn");X&&(X.onclick=()=>We(!1));const K=l.querySelector("#unoSpkBtn");K&&(K.onclick=()=>{if(typeof SFX<"u"&&typeof SFX.toggle=="function"){const d=SFX.toggle();toast(d?"Table sound muted":"Table sound on"),g()}});const Ue=l.querySelector("#unoMicBtn");Ue&&(Ue.onclick=()=>tt());const Ae=l.querySelector("#unoMicOptsBtn");Ae&&(Ae.onclick=()=>{N=N==="mic"?null:"mic",g()});const Te=l.querySelector("#unoChatPopBtn");Te&&(Te.onclick=()=>{N=N==="chat"?null:"chat",g()});const Oe=l.querySelector("#unoChatForm");Oe&&(Oe.onsubmit=d=>{d.preventDefault();const D=l.querySelector("#unoChatInput"),L=D?D.value.trim():"";L&&(D.value="",c||v(0,L),W&&typeof W.pushMessage=="function"&&W.pushMessage(c?`${me&&me.name||"Spectator"} \u{1F441}\uFE0F`:me&&me.name||"You",L,!0))}),l.querySelectorAll("[data-close-pop]").forEach(d=>{d.onclick=()=>{N=null,g()}});const Ne=l.querySelector("#unoPopMicLive");Ne&&(Ne.onclick=()=>tt()),l.querySelectorAll("[data-mic-mode]").forEach(d=>{d.onclick=()=>{b.mode=d.dataset.micMode,toast(`Mic Mode: ${b.mode==="ptt"?"Push-to-Talk":"Open Mic"}`),g()}});const Re=l.querySelector("#unoPopNoiseGate");Re&&(Re.onclick=()=>{b.noiseGate=!b.noiseGate,g()}),l.querySelectorAll("[data-mic-tone]").forEach(d=>{d.onclick=()=>{b.tone=d.dataset.micTone,toast(`Voice Tone: ${b.tone}`),g()}}),l.querySelectorAll("[data-uno-em]").forEach(d=>{d.onclick=()=>{N=null,c||v(0,d.dataset.unoEm),W&&typeof W.pushMessage=="function"&&W.pushMessage(me&&me.name||"You",d.dataset.unoEm,!0)}}),l.querySelectorAll("[data-uno-qc]").forEach(d=>{d.onclick=()=>{N=null,c||v(0,d.dataset.unoQc),W&&typeof W.pushMessage=="function"&&W.pushMessage(me&&me.name||"You",d.dataset.unoQc,!0)}});const H=l.querySelector("#unoMenuRules");H&&(H.onclick=()=>{N=null,g(),openUnoRulesModal(0)});const ie=l.querySelector("#unoMenuInvite");ie&&(ie.onclick=()=>{N=null,g(),openUnoInviteModal({roomCode:oe,mode:S,stake:w,onSwitchMode:He,onInviteFriend:nt})}),l.querySelectorAll("[data-menu-mode]").forEach(d=>{d.onclick=()=>He(d.dataset.menuMode)});const J=l.querySelector("#unoMenuExit");J&&(J.onclick=()=>de.close());const ue=l.querySelector("#unoAfkBanner");ue&&(ue.onclick=()=>et())};if(q&&Ve&&typeof window.createLiveMatchSync=="function"){const e=n.filter(t=>!t.isBot&&t.id!==n[0].id).map(t=>t.id);G=window.createLiveMatchSync({roomId:Ve,roomCode:oe,gameId:"uno",myUid:M,myName:z,oppUids:e,onLeaveRequest:()=>de.close(),onState:t=>{if(!(y||!t)){if(ce(),ot(t),typeof playSfx=="function"&&playSfx("cardPlay"),t.finishedReason){qe(t.finishedReason,!0);return}if(x!=="playing"){$e();return}g(),ve()}}}),l&&G.mountConnectionBanner(l)}l&&l.addEventListener("pointerdown",()=>{!q&&te&&!y&&et()},!0),c||q?$e():(g(),Ie(()=>{x==="matching"&&!y&&(x="matched",g())},550),Ie(()=>{(x==="matching"||x==="matched")&&!y&&$e()},1150))}window.launchUnoGame=launchUnoGame;