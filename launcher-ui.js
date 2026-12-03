"use strict";(function(){let h="all",c=0,m=0,y=!1;const b=[{id:"budget_clash",theme:"hero-budget",kicker:"LIVE TV GAME SHOW",title:"Budget Clash",highlight:"\u20B910 vs \u20B91 Cr",pills:["\u{1F3AD} Curtain Reveal","\u{1F50A} EN / HI / BN","\u{1F451} Vault Frame"],ctaText:"Play Now",subMode:"ten_vs_cr",players:342},{id:"couple_arena",theme:"hero-couple",kicker:"DUO & BESTIE PARTY HUB",title:"Couple & Bestie Arena",highlight:"Mind Sync \xB7 3D Wheel",pills:["\u{1F497} Love Meter","\u{1F3A1} Truth / Dare","\u{1F496} Neon Heart Frame"],ctaText:"Play Now",subMode:"mind_sync",players:298}];function x(e,t,o){const l="l3d_"+String(e||"x").replace(/[^a-z0-9]/gi,"")+"_"+Math.random().toString(36).slice(2,6),n=t||"#6366f1",i=o||"#1e1b4b",a={budget_clash:`
        <g>
          <rect x="0" y="0" width="320" height="146" fill="url(#${l})"/>
          <path d="M0 0h44c-5 48-7 94-15 146H0V0z" fill="#7f1d1d" opacity=".92"/>
          <path d="M320 0h-44c5 48 7 94 15 146h29V0z" fill="#7f1d1d" opacity=".92"/>
          <path d="M0 0c44 18 82 18 120 0h80c38 18 76 18 120 0v13H0V0z" fill="#991b1b"/>
          <ellipse cx="160" cy="130" rx="88" ry="11" fill="#fbbf24" fill-opacity=".22"/>
          <rect x="108" y="42" width="104" height="68" rx="14" fill="#1e1b4b" stroke="#fde047" stroke-width="3.2"/>
          <rect x="114" y="48" width="92" height="20" rx="7" fill="#fbbf24" fill-opacity=".18"/>
          <path d="M142 42v-7a18 18 0 0 1 36 0v7" fill="none" stroke="#fde047" stroke-width="3.4" stroke-linecap="round"/>
          <text x="160" y="86" text-anchor="middle" font-size="24" font-weight="900" fill="#fef08a">\u20B91 Cr</text>
          <rect x="40" y="92" width="54" height="26" rx="9" fill="#0f172a" fill-opacity=".9" stroke="#34d399" stroke-width="2"/>
          <text x="67" y="110" text-anchor="middle" font-size="13" font-weight="900" fill="#6ee7b7">\u20B910</text>
          <rect x="220" y="92" width="66" height="26" rx="9" fill="#f59e0b" stroke="#fffbeb" stroke-width="1.8"/>
          <text x="253" y="109" text-anchor="middle" font-size="11" font-weight="900" fill="#2b1200">JACKPOT</text>
        </g>`,couple_arena:`
        <g>
          <rect x="0" y="0" width="320" height="146" fill="url(#${l})"/>
          <circle cx="160" cy="70" r="56" fill="#ec4899" fill-opacity=".22"/>
          <path d="M160 112s-40-23-40-52c0-16 12-27 26-27 9 0 14 5 14 10 0-5 5-10 14-10 14 0 26 11 26 27 0 29-40 52-40 52z" fill="#f43f5e" stroke="#fde047" stroke-width="3.2" stroke-linejoin="round"/>
          <circle cx="96" cy="56" r="18" fill="#1e1b4b" stroke="#f472b6" stroke-width="2.6"/>
          <path d="M96 64s-9-5.5-9-11.5c0-3.4 2.6-5.8 5.6-5.8 1.9 0 3.4 1.1 3.4 2.5 0-1.4 1.5-2.5 3.4-2.5 3 0 5.6 2.4 5.6 5.8 0 6-9 11.5-9 11.5z" fill="#f472b6"/>
          <circle cx="224" cy="56" r="18" fill="#1e1b4b" stroke="#fbbf24" stroke-width="2.6"/>
          <path d="M224 44l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#fde047"/>
          <rect x="112" y="96" width="96" height="24" rx="12" fill="#0f172a" fill-opacity=".88" stroke="#fde047" stroke-width="1.8"/>
          <text x="160" y="112" text-anchor="middle" font-size="11.5" font-weight="900" fill="#fde047">100% SYNC</text>
        </g>`,couple_mind_sync:`
        <g>
          <rect x="0" y="0" width="320" height="146" fill="url(#${l})"/>
          <circle cx="114" cy="72" r="34" fill="#be185d" stroke="#fbcfe8" stroke-width="3"/>
          <circle cx="206" cy="72" r="34" fill="#7c3aed" stroke="#fde047" stroke-width="3"/>
          <path d="M148 72h24" stroke="#fde047" stroke-width="4" stroke-dasharray="4 4" stroke-linecap="round"/>
          <path d="M160 54l4 12 12 4-12 4-4 12-4-12-12-4 12-4z" fill="#fef08a"/>
          <path d="M114 84s-14-8.5-14-18c0-5.4 4-9 8.8-9 3 0 5.2 1.8 5.2 4 0-2.2 2.2-4 5.2-4 4.8 0 8.8 3.6 8.8 9 0 9.5-14 18-14 18z" fill="#fbcfe8"/>
          <path d="M206 84s-14-8.5-14-18c0-5.4 4-9 8.8-9 3 0 5.2 1.8 5.2 4 0-2.2 2.2-4 5.2-4 4.8 0 8.8 3.6 8.8 9 0 9.5-14 18-14 18z" fill="#fde047"/>
        </g>`,couple_truth_dare:`
        <g>
          <rect x="0" y="0" width="320" height="146" fill="url(#${l})"/>
          <circle cx="160" cy="74" r="48" fill="#1e1b4b" stroke="#fde047" stroke-width="4"/>
          <path d="M160 74L160 28A46 46 0 0 1 206 74Z" fill="#ec4899"/>
          <path d="M160 74L206 74A46 46 0 0 1 160 120Z" fill="#f59e0b"/>
          <path d="M160 74L160 120A46 46 0 0 1 114 74Z" fill="#8b5cf6"/>
          <path d="M160 74L114 74A46 46 0 0 1 160 28Z" fill="#fb7185"/>
          <circle cx="160" cy="74" r="14" fill="#0f172a" stroke="#fde047" stroke-width="2.5"/>
          <polygon points="160,14 152,30 168,30" fill="#fde047" stroke="#78350f" stroke-width="1.5"/>
        </g>`,couple_most_likely:`
        <g>
          <rect x="0" y="0" width="320" height="146" fill="url(#${l})"/>
          <rect x="66" y="28" width="76" height="90" rx="16" fill="#0f172a" fill-opacity=".82" stroke="#f472b6" stroke-width="2.8"/>
          <rect x="178" y="28" width="76" height="90" rx="16" fill="#0f172a" fill-opacity=".82" stroke="#fbbf24" stroke-width="2.8"/>
          <path d="M86 84l4-24 14 11 14-11 4 24H86z" fill="#f472b6" stroke="#fbcfe8" stroke-width="2" stroke-linejoin="round"/>
          <path d="M216 54l5 14 14 5-14 5-5 14-5-14-14-5 14-5z" fill="#fde047"/>
          <circle cx="160" cy="72" r="17" fill="#f43f5e" stroke="#fff" stroke-width="2.2"/>
          <text x="160" y="77" text-anchor="middle" font-size="12" font-weight="900" fill="#fff">VS</text>
        </g>`,couple_love_meter:`
        <g>
          <rect x="0" y="0" width="320" height="146" fill="url(#${l})"/>
          <rect x="52" y="48" width="216" height="50" rx="25" fill="#0f172a" fill-opacity=".78" stroke="#f472b6" stroke-width="3"/>
          <rect x="58" y="54" width="176" height="38" rx="19" fill="url(#${l}_bar)"/>
          <text x="160" y="80" text-anchor="middle" font-size="19" font-weight="900" fill="#fff">94% VIBE SYNC</text>
        </g>`}[e];if(a)return`<svg class="gl-card-svg" viewBox="0 0 320 146" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="${l}" x1="0" y1="0" x2="320" y2="146" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="${n}"/>
            <stop offset="56%" stop-color="${i}"/>
            <stop offset="100%" stop-color="#090d1a"/>
          </linearGradient>
          <linearGradient id="${l}_bar" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#ec4899"/>
            <stop offset="55%" stop-color="#f43f5e"/>
            <stop offset="100%" stop-color="#fbbf24"/>
          </linearGradient>
        </defs>
        ${a}
      </svg>`;if(typeof ARENA_GAMES<"u"&&typeof renderArenaBannerArt=="function"){const f=ARENA_GAMES.find(s=>s.id===e);if(f)return renderArenaBannerArt(f)}const d={speed_math:"math",speedmath:"math",brain_puzzle:"puzzle",word_duel:"word",trivia_rush:"trivia",mcq_duel:"duel"},p=typeof GAME_SVG<"u"&&GAME_SVG[d[e]]?GAME_SVG[d[e]]:"";return`
      <div class="gl-mini-stage" style="--g1:${n};--g2:${i}">
        <div class="gl-mini-orb"></div>
        <div class="gl-mini-svg">${p}</div>
      </div>
    `}function _(e){return e==="budget_clash"?`
        <svg class="hero-3d-svg" viewBox="0 0 210 146" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="hcGold" x1="20" y1="18" x2="180" y2="132" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#fffbeb"/>
              <stop offset="45%" stop-color="#facc15"/>
              <stop offset="100%" stop-color="#b45309"/>
            </linearGradient>
            <linearGradient id="hcVault" x1="40" y1="30" x2="170" y2="122" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#312e81"/>
              <stop offset="100%" stop-color="#0f172a"/>
            </linearGradient>
          </defs>
          <ellipse cx="105" cy="128" rx="74" ry="12" fill="#facc15" fill-opacity=".28"/>
          <path d="M12 10h34c-4 40-5 82-12 118H12V10z" fill="#991b1b" opacity=".88"/>
          <path d="M198 10h-34c4 40 5 82 12 118h22V10z" fill="#991b1b" opacity=".88"/>
          <rect x="44" y="34" width="122" height="82" rx="18" fill="url(#hcVault)" stroke="url(#hcGold)" stroke-width="3.6"/>
          <path d="M84 34V22a21 21 0 0 1 42 0v12" fill="none" stroke="url(#hcGold)" stroke-width="4" stroke-linecap="round"/>
          <rect x="54" y="44" width="102" height="24" rx="8" fill="#fbbf24" fill-opacity=".15"/>
          <text x="105" y="84" text-anchor="middle" font-size="28" font-weight="900" fill="#fef08a">\u20B91 Cr</text>
          <rect x="20" y="92" width="54" height="26" rx="9" fill="#064e3b" stroke="#34d399" stroke-width="2"/>
          <text x="47" y="110" text-anchor="middle" font-size="13" font-weight="900" fill="#a7f3d0">\u20B910</text>
          <circle cx="174" cy="30" r="14" fill="#f59e0b" stroke="#fffbeb" stroke-width="2"/>
          <path d="M167 35l2-9 5 4 5-4 2 9h-14z" fill="#2b1200"/>
        </svg>`:`
      <svg class="hero-3d-svg" viewBox="0 0 210 146" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="hcPink" x1="30" y1="16" x2="176" y2="128" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#f472b6"/>
            <stop offset="52%" stop-color="#ec4899"/>
            <stop offset="100%" stop-color="#f59e0b"/>
          </linearGradient>
        </defs>
        <ellipse cx="105" cy="128" rx="70" ry="12" fill="#f472b6" fill-opacity=".3"/>
        <circle cx="105" cy="70" r="52" fill="#ec4899" fill-opacity=".2"/>
        <path d="M105 118s-48-28-48-62c0-19 14-32 31-32 10 0 17 6 17 13 0-7 7-13 17-13 17 0 31 13 31 32 0 34-48 62-48 62z" fill="url(#hcPink)" stroke="#fef08a" stroke-width="3.4" stroke-linejoin="round"/>
        <circle cx="44" cy="48" r="19" fill="#1e1b4b" stroke="#f472b6" stroke-width="2.6"/>
        <path d="M44 57s-10-6-10-12.5c0-3.8 2.8-6.3 6.2-6.3 2.1 0 3.8 1.2 3.8 2.7 0-1.5 1.7-2.7 3.8-2.7 3.4 0 6.2 2.5 6.2 6.3 0 6.5-10 12.5-10 12.5z" fill="#f472b6"/>
        <circle cx="166" cy="48" r="19" fill="#1e1b4b" stroke="#fde047" stroke-width="2.6"/>
        <path d="M166 36l3.2 8.8 8.8 3.2-8.8 3.2-3.2 8.8-3.2-8.8-8.8-3.2 8.8-3.2z" fill="#fde047"/>
        <rect x="56" y="96" width="98" height="24" rx="12" fill="#0f172a" fill-opacity=".88" stroke="#fde047" stroke-width="2"/>
        <text x="105" y="112" text-anchor="middle" font-size="11.5" font-weight="900" fill="#fde047">SOULMATE 100%</text>
      </svg>`}function w(e){return`
      <div class="gl-hero-wrap" id="${e}HeroWrap" data-testid="hero-carousel">
        <div class="gl-hero-track" id="${e}HeroTrack">
          ${b.map((t,o)=>`
            <article class="gl-hero-slide ${t.theme} ${o===c?"is-active":""}" data-heroslide="${o}" data-herogame="${t.id}">
              <div class="gl-hero-particles" aria-hidden="true">
                <i></i><i></i><i></i><i></i><i></i><i></i>
              </div>
              <div class="gl-hero-copy">
                <div class="gl-hero-toprow">
                  <span class="gl-hero-kicker">${esc(t.kicker)}</span>
                  <span class="gl-live-badge"><i class="gl-live-dot"></i> ${t.players} Playing</span>
                </div>
                <h2 class="gl-hero-title">${esc(t.title)}</h2>
                <div class="gl-hero-sub">${esc(t.highlight)}</div>
                <div class="gl-hero-pills">
                  ${t.pills.map(l=>`<span>${esc(l)}</span>`).join("")}
                </div>
                <div class="gl-hero-actions">
                  <button type="button" class="gl-hero-cta" data-heroplay="${t.id}" data-herosub="${t.subMode}" data-testid="hero-play-${t.id}">
                    \u25B6 ${esc(t.ctaText)}
                  </button>
                  <button type="button" class="gl-hero-modes-btn" data-heromodes="${t.id}">
                    Modes &amp; Rewards
                  </button>
                </div>
              </div>
              <div class="gl-hero-art">
                ${_(t.id)}
              </div>
            </article>
          `).join("")}
        </div>
        <div class="gl-hero-controls">
          <button type="button" class="gl-hero-arrow" data-heronav="-1" aria-label="Previous featured game">\u2039</button>
          <div class="gl-hero-dots" role="tablist" aria-label="Featured Games">
            ${b.map((t,o)=>`<button type="button" class="gl-hero-dot ${o===c?"on":""}" data-herodot="${o}" aria-label="${esc(t.title)}"></button>`).join("")}
          </div>
          <button type="button" class="gl-hero-arrow" data-heronav="1" aria-label="Next featured game">\u203A</button>
        </div>
      </div>
    `}function k(e,t){const o=$("#"+t+"HeroWrap",e);if(!o)return;const l=i=>{c=(i+b.length)%b.length,$$(".gl-hero-slide",o).forEach((r,a)=>r.classList.toggle("is-active",a===c)),$$(".gl-hero-dot",o).forEach((r,a)=>r.classList.toggle("on",a===c))};o.onclick=async i=>{const r=i.target.closest("[data-heroplay]");if(r){i.stopPropagation(),typeof playSfx=="function"&&playSfx("turnStart");const s=r.dataset.heroplay,u=r.dataset.herosub||"";typeof launchStandardizedGame=="function"?await launchStandardizedGame(s,{subMode:u||(s==="couple_arena"?"mind_sync":"ten_vs_cr"),stake:0,modeType:"bot"}):(typeof ensureGameModule=="function"&&await ensureGameModule(s),s==="budget_clash"&&typeof launchBudgetClash=="function"?launchBudgetClash({subMode:u||"ten_vs_cr",stake:0,modeType:"bot"}):s==="couple_arena"&&typeof launchCoupleArena=="function"&&launchCoupleArena({subMode:u||"mind_sync",stake:0,modeType:"bot"}));return}const a=i.target.closest("[data-heromodes]");if(a){i.stopPropagation(),typeof playSfx=="function"&&playSfx("tap"),typeof openVisualModeSelect=="function"&&openVisualModeSelect(a.dataset.heromodes);return}const d=i.target.closest("[data-herodot]");if(d){typeof playSfx=="function"&&playSfx("tap"),l(Number(d.dataset.herodot));return}const p=i.target.closest("[data-heronav]");if(p){typeof playSfx=="function"&&playSfx("tap"),l(c+Number(p.dataset.heronav));return}const f=i.target.closest("[data-herogame]");f&&typeof openVisualModeSelect=="function"&&(typeof playSfx=="function"&&playSfx("tap"),openVisualModeSelect(f.dataset.herogame))};let n=0;o.addEventListener("touchstart",i=>{n=i.touches[0]?.clientX||0},{passive:!0}),o.addEventListener("touchend",i=>{const r=(i.changedTouches[0]?.clientX||0)-n;Math.abs(r)>42&&l(c+(r<0?1:-1))},{passive:!0}),clearInterval(m),m=setInterval(()=>{document.hidden||!document.body.contains(o)||!o.offsetParent||l(c+1)},6500)}window.pauseLauncherHeroTimer=()=>{clearInterval(m),m=0};const A={bot:"\u{1F916} Bot",coin:"\u{1FA99} Coin Bet",invite:"\u{1F465} Invite",duo:"\u2764\uFE0F Duo"};function S(e){const t=window.ShowGamesRules,o=t?t.getLivePlayerCount(e):e.onlineBase||110,n=(Array.isArray(e.badges)&&e.badges.length?e.badges:["bot"]).slice(0,3).map(r=>`<span class="gl-mode-chip">${esc(A[r]||String(r))}</span>`).join(""),i=e.featured?'<span class="gl-card-tag">HOT</span>':e.exclusiveKey?'<span class="gl-card-tag">REWARD</span>':"";return`
      <button type="button" class="gl-game-card ${e.featured?"is-featured":""}" data-launchgame="${esc(e.id)}" data-testid="launcher-card-${esc(e.id)}" style="--gc1:${e.accent};--gc2:${e.accent2}">
        <div class="gl-card-art">
          ${x(e.id,e.accent,e.accent2)}
          <div class="gl-card-gloss" aria-hidden="true"></div>
          <div class="gl-card-top-badges">
            <span class="gl-live-badge"><i class="gl-live-dot"></i> ${o} Playing</span>
            ${i}
          </div>
        </div>
        <div class="gl-card-body">
          <b class="gl-card-title">${esc(e.name)}</b>
          <div class="gl-card-modes">${n}</div>
        </div>
      </button>
    `}function M(e){const t=window.ShowGamesRules,o=t?t.LAUNCHER_GAMES.find(l=>l.id===e):null;if(typeof playSfx=="function"&&playSfx("tap"),!o){typeof openVisualModeSelect=="function"&&openVisualModeSelect(e);return}if(o.launcher==="page"&&o.href){typeof openPage=="function"?openPage(o.href,"games"):location.assign(o.href);return}if(o.launcher==="duel"){typeof showTab=="function"&&showTab("chat"),typeof toast=="function"&&toast("Open a friend chat & tap Duel");return}if(o.launcher==="couple_sub"){typeof openVisualModeSelect=="function"?openVisualModeSelect(o.parentGameId||"couple_arena",null,{mode:o.initialSubMode||"mind_sync"}):typeof launchStandardizedGame=="function"&&launchStandardizedGame(o.parentGameId||"couple_arena",{subMode:o.initialSubMode||"mind_sync",stake:0,modeType:"bot"});return}typeof openVisualModeSelect=="function"?openVisualModeSelect(o.id):typeof openArenaGame=="function"&&openArenaGame(o.id)}function C(){const e=typeof mpRooms<"u"&&Array.isArray(mpRooms)?mpRooms.filter(t=>t&&t.id&&t.status!=="closed").slice(0,6):[];return`
      <div class="gl-mp-bar" id="glMpBar" data-testid="compact-mp-bar">
        <div class="gl-mp-row">
          <div class="gl-mp-brand">
            <span class="gl-live-dot"></span>
            <b>LIVE MULTIPLAYER ARENA</b>
          </div>
          <div class="gl-mp-controls">
            <input id="glMpCodeIn" maxlength="10" placeholder="SG-XXXX" aria-label="Room Code">
            <button type="button" class="btn sm ok" id="glMpJoinBtn">Join</button>
            <button type="button" class="btn sm" id="glMpCreateBtn">+ Room</button>
            <button type="button" class="btn sm ghost" id="glMpToggleBtn">${e.length} Live ${y?"\u25B4":"\u25BE"}</button>
          </div>
        </div>
        <div class="gl-mp-drawer" id="glMpDrawer" ${y?"":"hidden"}>
          ${e.length?e.map(t=>{const o=Object.values(t.players||{}),l=typeof mpModeById=="function"?mpModeById(t.mode):{name:t.mode||"Arena",icon:"duel"},n=o.some(i=>i.uid===uid);return`
              <div class="mp-room-row">
                <div class="mp-room-ico">${typeof GAME_SVG<"u"&&GAME_SVG[l.icon]||""}</div>
                <div class="mid">
                  <b>${esc(l.name)} <span class="mp-code-pill">${esc(t.code)}</span></b>
                  <small>${esc(t.hostName||"Host")} \xB7 ${o.length}/${t.maxPlayers||4} \xB7 ${t.entryCoins>0?`${t.entryCoins} \u{1FA99}`:"Free"}</small>
                </div>
                <button type="button" class="btn sm ${n?"gold":"ok"}" data-gljoinroom="${esc(t.id)}">${n?"Open":"Join"}</button>
              </div>
            `}).join(""):'<div class="mp-empty">No open rooms yet \u2014 tap <b>+ Room</b> to host and invite friends!</div>'}
        </div>
      </div>
    `}function g(){const e=$("#gamesLauncherRoot");if(!e)return!1;const t=window.ShowGamesRules;if(!t)return!1;const o=t.LAUNCHER_CATEGORIES,l=t.filterLauncherGames(h),n=typeof customGameSlots<"u"&&Array.isArray(customGameSlots)?customGameSlots:[];e.innerHTML=`
      ${w("games")}
      ${C()}

      <button type="button" class="gl-chronicles-strip" id="glOpenChroniclesBtn" data-testid="games-hub-chronicles-btn">
        <span class="gl-ch-thumb" style="background:linear-gradient(135deg,#0f172a 0%,#1e293b 48%,#4a1632 52%,#7c2d48 100%);display:inline-flex;align-items:center;justify-content:center;overflow:hidden;position:relative" aria-hidden="true">
          <svg viewBox="0 0 88 88" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="glVrRain" x1="0" y1="0" x2="44" y2="88" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#0d1b2a"/>
                <stop offset="100%" stop-color="#1b3552"/>
              </linearGradient>
              <linearGradient id="glVrVelvet" x1="44" y1="0" x2="88" y2="88" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#3b122b"/>
                <stop offset="100%" stop-color="#6e2342"/>
              </linearGradient>
            </defs>
            <rect x="0" y="0" width="44" height="88" fill="url(#glVrRain)"/>
            <rect x="44" y="0" width="44" height="88" fill="url(#glVrVelvet)"/>
            <line x1="12" y1="10" x2="6" y2="30" stroke="#7dd3fc" stroke-opacity="0.45" stroke-width="1.5" stroke-linecap="round"/>
            <line x1="26" y1="16" x2="20" y2="38" stroke="#7dd3fc" stroke-opacity="0.35" stroke-width="1.4" stroke-linecap="round"/>
            <line x1="34" y1="44" x2="28" y2="66" stroke="#bae6fd" stroke-opacity="0.32" stroke-width="1.3" stroke-linecap="round"/>
            <circle cx="24" cy="56" r="9" fill="#38bdf8" fill-opacity="0.22"/>
            <circle cx="24" cy="56" r="4" fill="#fde68a"/>
            <path d="M52 24h26v40H52z" fill="#230b1a" stroke="#f6c453" stroke-opacity="0.6" stroke-width="1.4"/>
            <path d="M56 38c0-6 18-6 18 0v18H56V38z" fill="#f59e0b" fill-opacity="0.24" stroke="#fde68a" stroke-opacity="0.7" stroke-width="1.2"/>
            <line x1="44" y1="6" x2="44" y2="82" stroke="#f6c453" stroke-opacity="0.7" stroke-width="1.5" stroke-dasharray="3 3"/>
            <path d="M44 48c-3.5-3.4-9-2-9 2.6 0 3.7 4.4 6.5 9 10.2 4.6-3.7 9-6.5 9-10.2 0-4.6-5.5-6-9-2.6z" fill="#fb7185" stroke="#fef08a" stroke-width="1.2"/>
          </svg>
        </span>
        <span class="gl-ch-copy">
          <span class="gl-ch-kicker">COUPLE CHRONICLES \xB7 RICH GIRL, POOR BOY</span>
          <b class="gl-ch-title">Velvet &amp; Rain: A Love Divided</b>
          <span class="gl-ch-sub">Split worlds \xB7 Reunion scenes \xB7 HI / EN / BN Voice \xB7 Story Book PDF</span>
        </span>
        <span class="gl-ch-cta">Open \u203A</span>
      </button>

      <div class="gl-cat-sticky" role="tablist" aria-label="Game Categories" data-testid="category-tabs">
        <div class="gl-cat-scroll">
          ${o.map(a=>`
            <button type="button" role="tab" aria-selected="${a.id===h?"true":"false"}" class="gl-cat-pill ${a.id===h?"on":""}" data-glcat="${esc(a.id)}" data-testid="cat-tab-${esc(a.id)}">
              <span>${a.icon}</span>
              <b>${esc(a.label)}</b>
            </button>
          `).join("")}
        </div>
      </div>

      <div class="gl-games-grid" id="glGamesGrid" data-testid="launcher-games-grid">
        ${l.map(S).join("")}
        ${h==="all"?n.map((a,d)=>`
          <div class="gl-game-card" data-customgame="${d}" role="button" tabindex="0" style="--gc1:#10b981;--gc2:#064e3b">
            <div class="gl-card-art">
              <div class="gl-mini-stage" style="--g1:#10b981;--g2:#064e3b">
                <div class="gl-mini-svg">${typeof GAME_SVG<"u"?GAME_SVG.custom:""}</div>
              </div>
              <div class="gl-card-gloss"></div>
            </div>
            <div class="gl-card-body">
              <b class="gl-card-title">${esc(a.name||"Custom Game")}</b>
              <div class="gl-card-modes"><span class="gl-mode-chip">\u{1F3AE} Custom</span></div>
            </div>
            ${typeof devMode<"u"&&devMode?`<button type="button" class="btn red sm mg-del-btn" data-delgameslot="${d}">\u2715</button>`:""}
          </div>
        `).join(""):""}
        ${typeof devMode<"u"&&devMode&&h==="all"?`
          <button type="button" class="gl-game-card" data-addgameslot="1" style="--gc1:#f59e0b;--gc2:#78350f">
            <div class="gl-card-art">
              <div class="gl-mini-stage" style="--g1:#f59e0b;--g2:#78350f">
                <div class="gl-mini-svg">${typeof GAME_SVG<"u"?GAME_SVG.plus:""}</div>
              </div>
            </div>
            <div class="gl-card-body">
              <b class="gl-card-title">+ New Slot</b>
              <div class="gl-card-modes"><span class="gl-mode-chip">DEV</span></div>
            </div>
          </button>
        `:""}
      </div>
    `,k(e,"games");const i=$("#glOpenChroniclesBtn",e);i&&(i.onclick=()=>{typeof playSfx=="function"&&playSfx("tap"),typeof showTab=="function"&&showTab("stories")}),$$("[data-glcat]",e).forEach(a=>{a.onclick=()=>{h=a.dataset.glcat||"all",typeof playSfx=="function"&&playSfx("tap"),g()}}),$("#glMpJoinBtn",e)&&($("#glMpJoinBtn",e).onclick=()=>{const a=($("#glMpCodeIn",e)?.value||"").trim().toUpperCase();if(!a)return typeof toast=="function"&&toast("Enter room code (e.g. SG-4K9P)");typeof joinMultiplayerRoomByCode=="function"&&joinMultiplayerRoomByCode(a)}),$("#glMpCreateBtn",e)&&($("#glMpCreateBtn",e).onclick=()=>{typeof openCreateRoomModal=="function"&&openCreateRoomModal()}),$("#glMpToggleBtn",e)&&($("#glMpToggleBtn",e).onclick=()=>{y=!y,typeof playSfx=="function"&&playSfx("tap"),g()}),$$("[data-gljoinroom]",e).forEach(a=>{a.onclick=()=>{typeof joinMultiplayerRoom=="function"&&joinMultiplayerRoom(a.dataset.gljoinroom)}});const r=$("#glGamesGrid",e);return r&&(r.onclick=a=>{const d=a.target.closest("[data-delgameslot]");if(d){if(a.stopPropagation(),!devMode)return;const s=Number(d.dataset.delgameslot);customGameSlots=customGameSlots.filter((u,v)=>v!==s),ls.set("sg_game_slots",customGameSlots),dbOp(()=>F.setDoc(F.doc(db,"config","game_slots"),{slots:customGameSlots,ts:Date.now()})),g(),toast("Game slot removed");return}if(a.target.closest("[data-addgameslot]")){if(!devMode)return;const s=modal("Add Game Slot",`
            <label>Game Title</label><input id="gsN" maxlength="40" placeholder="e.g. Science Sprint">
            <label>Short Description</label><input id="gsD" maxlength="80" placeholder="Quick practice challenge">
            <label>HTML File or URL</label><input id="gsH" maxlength="140" placeholder="science-sprint.html">
            <button class="btn full" id="gsSave">Add Slot</button>
          `);$("#gsSave",s).onclick=()=>{const u=$("#gsN",s).value.trim(),v=$("#gsD",s).value.trim(),G=$("#gsH",s).value.trim();if(!u||!G)return toast("Enter game title and file/URL");customGameSlots=[...customGameSlots||[],{name:u,desc:v||"Study mini-game",href:G}],ls.set("sg_game_slots",customGameSlots),dbOp(()=>F.setDoc(F.doc(db,"config","game_slots"),{slots:customGameSlots,ts:Date.now()})),s.close(),g(),toast("Game slot added")};return}const p=a.target.closest("[data-customgame]");if(p){const s=customGameSlots[Number(p.dataset.customgame)];s&&s.href&&openPage(s.href,"games");return}const f=a.target.closest("[data-launchgame]");f&&M(f.dataset.launchgame)}),!0}function R(e){if(!e)return!1;const t=window.ShowGamesRules;if(!t)return!1;const l=["ludo","uno","chess_blitz","pool_8ball","word_duel","trivia_rush","mind_clash"].map(n=>t.LAUNCHER_GAMES.find(i=>i.id===n)).filter(Boolean);return e.className="gl-home-launcher",e.innerHTML=`
      ${w("home")}
      <div class="gl-games-grid gl-home-grid">
        ${l.map(S).join("")}
      </div>
    `,k(e,"home"),e.onclick=n=>{const i=n.target.closest("[data-launchgame]");i&&M(i.dataset.launchgame)},!0}window.renderGamesLauncher=g,window.renderHomeFeaturedLauncher=R,window.renderShowGameArtSvg=x})();