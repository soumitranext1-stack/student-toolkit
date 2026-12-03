"use strict";(function(P){const A="velvet_and_rain_love_divided";function R(o){return JSON.parse(JSON.stringify(o))}function x(o,e){return String(o||"").trim().slice(0,28)||e}function N(o,e,r){const i=x(e,"Aarav"),t=x(r,"Meera");return String(o||"").replace(/\{A\}/g,i).replace(/\{B\}/g,t)}function h(o,e,r,i){if(!o)return"";if(typeof o=="string")return N(o,r,i);const n=o[e==="hi"||e==="bn"?e:"en"]||o.en||o.hi||o.bn||"";return N(n,r,i)}function H(o){return String(o||"").slice(0,48).replace(/&/g,"&amp;").replace(/[<>"']/g,"")}function $(o,e){const r=String(o||"cover_divided"),i=H(e||"");return r==="rain_lane"?`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="rlSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0b1326"/>
            <stop offset="55%" stop-color="#141e36"/>
            <stop offset="100%" stop-color="#090c17"/>
          </linearGradient>
          <radialGradient id="rlLamp" cx="30%" cy="46%" r="36%">
            <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.52"/>
            <stop offset="48%" stop-color="#f59e0b" stop-opacity="0.18"/>
            <stop offset="100%" stop-color="#090c17" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="rlWin" cx="72%" cy="54%" r="28%">
            <stop offset="0%" stop-color="#fdba74" stop-opacity="0.48"/>
            <stop offset="100%" stop-color="#0b1326" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="rlWet" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#131c31"/>
            <stop offset="100%" stop-color="#070a13"/>
          </linearGradient>
        </defs>
        <rect width="1200" height="720" fill="url(#rlSky)"/>
        <circle cx="960" cy="128" r="46" fill="#e0e7ff" opacity="0.16"/>
        <circle cx="960" cy="128" r="30" fill="#f8fafc" opacity="0.5"/>
        <!-- Distant tenements & monsoon roofline -->
        <path d="M0 490 L0 210 L170 210 L170 250 L290 250 L290 175 L460 175 L460 320 L740 320 L740 160 L960 160 L960 215 L1200 215 L1200 490 Z" fill="#0d1424"/>
        <!-- Slanted corrugated tin awning -->
        <polygon points="560,340 1120,300 1140,330 545,368" fill="#1e293b" stroke="#475569" stroke-width="2" opacity="0.9"/>
        <!-- Small room glowing window & study desk silhouette -->
        <rect x="755" y="380" width="175" height="120" rx="6" fill="#2c1d14" stroke="#f59e0b" stroke-opacity="0.55" stroke-width="3"/>
        <rect x="768" y="392" width="68" height="96" rx="3" fill="#fbbf24" opacity="0.72"/>
        <rect x="849" y="392" width="68" height="96" rx="3" fill="#f59e0b" opacity="0.56"/>
        <line x1="768" y1="440" x2="917" y2="440" stroke="#2c1d14" stroke-width="5"/>
        <!-- Streetlamp post -->
        <rect x="352" y="210" width="8" height="315" fill="#1e293b"/>
        <path d="M356 214 Q388 202 406 232" fill="none" stroke="#334155" stroke-width="5"/>
        <ellipse cx="406" cy="240" rx="16" ry="8" fill="#fef08a"/>
        <rect width="1200" height="720" fill="url(#rlLamp)"/>
        <rect width="1200" height="720" fill="url(#rlWin)"/>
        <!-- Wet cobbled lane with warm golden puddle reflections -->
        <rect x="0" y="510" width="1200" height="210" fill="url(#rlWet)"/>
        <ellipse cx="406" cy="566" rx="120" ry="18" fill="#fbbf24" opacity="0.22"/>
        <ellipse cx="406" cy="608" rx="82" ry="11" fill="#f59e0b" opacity="0.16"/>
        <ellipse cx="842" cy="574" rx="115" ry="16" fill="#fb923c" opacity="0.19"/>
        <!-- Lone dreamer silhouette holding phone near glowing alley -->
        <g fill="#070a12" opacity="0.94">
          <circle cx="540" cy="442" r="18"/>
          <path d="M518 468 Q540 458 564 468 L572 562 L512 562 Z"/>
        </g>
        <circle cx="556" cy="488" r="6" fill="#93c5fd" opacity="0.7"/>
        <!-- Diagonal monsoon rain streaks -->
        <g stroke="#cbd5e1" stroke-opacity="0.24" stroke-width="1.4">
          <line x1="120" y1="40" x2="80" y2="210"/><line x1="250" y1="80" x2="210" y2="270"/>
          <line x1="470" y1="30" x2="425" y2="240"/><line x1="640" y1="70" x2="595" y2="280"/>
          <line x1="820" y1="50" x2="775" y2="250"/><line x1="1030" y1="90" x2="985" y2="300"/>
          <line x1="185" y1="290" x2="145" y2="490"/><line x1="690" y1="270" x2="650" y2="465"/>
        </g>
        ${i?`<text x="600" y="684" text-anchor="middle" font-family="Georgia,serif" font-size="18" letter-spacing="3.5" fill="#fde68a" opacity="0.5">${i}</text>`:""}
      </svg>`:r==="kothi_balcony"?`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="kbSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1c0d24"/>
            <stop offset="52%" stop-color="#2b1331"/>
            <stop offset="100%" stop-color="#0f0a18"/>
          </linearGradient>
          <radialGradient id="kbChandelier" cx="50%" cy="32%" r="42%">
            <stop offset="0%" stop-color="#fde68a" stop-opacity="0.58"/>
            <stop offset="50%" stop-color="#f43f5e" stop-opacity="0.16"/>
            <stop offset="100%" stop-color="#0f0a18" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="1200" height="720" fill="url(#kbSky)"/>
        <rect width="1200" height="720" fill="url(#kbChandelier)"/>
        <!-- Stars & Crescent Moon -->
        <g fill="#fef3c7" opacity="0.65">
          <circle cx="148" cy="112" r="2.2"/><circle cx="230" cy="86" r="1.6"/>
          <circle cx="962" cy="94" r="2.2"/><circle cx="1048" cy="148" r="1.8"/>
          <circle cx="888" cy="158" r="1.4"/><circle cx="192" cy="176" r="1.5"/>
        </g>
        <circle cx="1010" cy="120" r="34" fill="#fef08a" opacity="0.82"/>
        <circle cx="1024" cy="112" r="30" fill="#1e0e26"/>
        <!-- Ornate Mansion Pillars & Arches -->
        <path d="M0 0 L1200 0 L1200 720 L1035 720 L1035 230 Q1035 120 910 120 Q785 120 785 230 L785 720 L415 720 L415 230 Q415 120 290 120 Q165 120 165 230 L165 720 L0 720 Z" fill="#140b1d" opacity="0.72"/>
        <path d="M360 720 L360 220 Q600 68 840 220 L840 720 Z" fill="none" stroke="#eab308" stroke-opacity="0.45" stroke-width="4"/>
        <!-- Warm Illuminated Chandelier in Grand Hall -->
        <line x1="600" y1="0" x2="600" y2="165" stroke="#d8a35d" stroke-width="3"/>
        <path d="M510 210 Q600 250 690 210" fill="none" stroke="#f5d08a" stroke-width="3"/>
        <path d="M535 182 Q600 214 665 182" fill="none" stroke="#f5d08a" stroke-width="2.2"/>
        <g fill="#fef08a">
          <circle cx="520" cy="204" r="7"/><circle cx="560" cy="222" r="7"/>
          <circle cx="600" cy="228" r="9"/><circle cx="640" cy="222" r="7"/>
          <circle cx="680" cy="204" r="7"/>
        </g>
        <!-- Balcony Silhouette Looking Out at the Rainy City -->
        <g fill="#0c0714" opacity="0.92">
          <circle cx="600" cy="398" r="19"/>
          <path d="M572 426 Q600 416 628 426 L644 548 L556 548 Z"/>
        </g>
        <!-- Wrought Iron Balustrade -->
        <rect x="0" y="510" width="1200" height="12" fill="#2a1930" stroke="#d8a35d" stroke-opacity="0.45"/>
        <rect x="0" y="618" width="1200" height="102" fill="#0d0815"/>
        <g stroke="#d8a35d" stroke-opacity="0.38" stroke-width="4">
          <line x1="120" y1="522" x2="120" y2="618"/><line x1="240" y1="522" x2="240" y2="618"/>
          <line x1="360" y1="522" x2="360" y2="618"/><line x1="480" y1="522" x2="480" y2="618"/>
          <line x1="600" y1="522" x2="600" y2="618"/><line x1="720" y1="522" x2="720" y2="618"/>
          <line x1="840" y1="522" x2="840" y2="618"/><line x1="960" y1="522" x2="960" y2="618"/>
          <line x1="1080" y1="522" x2="1080" y2="618"/>
        </g>
        ${i?`<text x="600" y="684" text-anchor="middle" font-family="Georgia,serif" font-size="18" letter-spacing="3.5" fill="#f6d598" opacity="0.52">${i}</text>`:""}
      </svg>`:r==="midnight_call"?`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="mcLeft" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#0c192c"/>
            <stop offset="100%" stop-color="#13223b"/>
          </linearGradient>
          <linearGradient id="mcRight" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#2b122b"/>
            <stop offset="100%" stop-color="#170c22"/>
          </linearGradient>
          <radialGradient id="mcGlowA" cx="24%" cy="54%" r="30%">
            <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="#0c192c" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="mcGlowB" cx="76%" cy="54%" r="30%">
            <stop offset="0%" stop-color="#fb7185" stop-opacity="0.36"/>
            <stop offset="100%" stop-color="#170c22" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect x="0" y="0" width="600" height="720" fill="url(#mcLeft)"/>
        <rect x="600" y="0" width="600" height="720" fill="url(#mcRight)"/>
        <rect width="1200" height="720" fill="url(#mcGlowA)"/>
        <rect width="1200" height="720" fill="url(#mcGlowB)"/>
        <!-- City skyline across both halves -->
        <path d="M0 530 L90 530 L90 430 L170 430 L170 470 L280 470 L280 390 L380 390 L380 490 L520 490 L520 440 L600 440 L600 720 L0 720 Z" fill="#08101e" opacity="0.88"/>
        <path d="M600 450 L720 450 L720 350 L840 350 L840 290 L980 290 L980 390 L1080 390 L1080 460 L1200 460 L1200 720 L600 720 Z" fill="#10081a" opacity="0.88"/>
        <!-- Subtle center divider -->
        <line x1="600" y1="40" x2="600" y2="680" stroke="#f6d598" stroke-opacity="0.28" stroke-width="2" stroke-dasharray="6 8"/>
        <!-- Glowing phone connection arc linking the two worlds -->
        <path d="M292 412 Q600 185 908 412" fill="none" stroke="#fde68a" stroke-width="3" stroke-opacity="0.65" stroke-dasharray="10 8"/>
        <path d="M292 412 Q600 225 908 412" fill="none" stroke="#fda4af" stroke-width="1.8" stroke-opacity="0.45"/>
        <!-- Partner A by rainy rooftop window -->
        <rect x="210" y="340" width="160" height="190" rx="8" fill="#172844" stroke="#60a5fa" stroke-opacity="0.45" stroke-width="2"/>
        <circle cx="290" cy="410" r="19" fill="#070d18"/>
        <path d="M262 440 Q290 430 318 440 L325 530 L255 530 Z" fill="#070d18"/>
        <circle cx="308" cy="422" r="5" fill="#7dd3fc"/>
        <!-- Partner B by arched palace window -->
        <path d="M828 530 L828 402 Q908 320 988 402 L988 530 Z" fill="#3b1634" stroke="#f5d08a" stroke-opacity="0.55" stroke-width="2"/>
        <circle cx="908" cy="410" r="19" fill="#120718"/>
        <path d="M880 440 Q908 430 936 440 L946 530 L870 530 Z" fill="#120718"/>
        <circle cx="890" cy="422" r="5" fill="#fda4af"/>
        <!-- Glowing heart pulse at midpoint of call arc -->
        <circle cx="600" cy="296" r="26" fill="#f43f5e" opacity="0.22"/>
        <circle cx="600" cy="296" r="11" fill="#fde68a" opacity="0.88"/>
        ${i?`<text x="600" y="684" text-anchor="middle" font-family="Georgia,serif" font-size="18" letter-spacing="3.5" fill="#f6d598" opacity="0.52">${i}</text>`:""}
      </svg>`:r==="reunion_bridge"?`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="rbSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#17122b"/>
            <stop offset="54%" stop-color="#2c1732"/>
            <stop offset="100%" stop-color="#0b0914"/>
          </linearGradient>
          <radialGradient id="rbLamp" cx="50%" cy="38%" r="42%">
            <stop offset="0%" stop-color="#fde68a" stop-opacity="0.62"/>
            <stop offset="46%" stop-color="#fb7185" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="#0b0914" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="1200" height="720" fill="url(#rbSky)"/>
        <rect width="1200" height="720" fill="url(#rbLamp)"/>
        <!-- Distant glowing city bokeh below the bridge -->
        <g opacity="0.45">
          <circle cx="140" cy="495" r="9" fill="#fbbf24"/><circle cx="240" cy="512" r="6" fill="#fda4af"/>
          <circle cx="345" cy="488" r="11" fill="#f59e0b"/><circle cx="855" cy="492" r="10" fill="#fbbf24"/>
          <circle cx="968" cy="510" r="7" fill="#93c5fd"/><circle cx="1065" cy="485" r="9" fill="#fda4af"/>
        </g>
        <!-- Steel Footbridge Arches & Railings -->
        <path d="M0 440 Q600 355 1200 440" fill="none" stroke="#475569" stroke-width="7" opacity="0.72"/>
        <rect x="0" y="535" width="1200" height="185" fill="#0d0b18"/>
        <line x1="0" y1="455" x2="1200" y2="455" stroke="#64748b" stroke-opacity="0.5" stroke-width="4"/>
        <g stroke="#475569" stroke-opacity="0.4" stroke-width="3">
          <line x1="120" y1="455" x2="120" y2="535"/><line x1="260" y1="455" x2="260" y2="535"/>
          <line x1="400" y1="455" x2="400" y2="535"/><line x1="800" y1="455" x2="800" y2="535"/>
          <line x1="940" y1="455" x2="940" y2="535"/><line x1="1080" y1="455" x2="1080" y2="535"/>
        </g>
        <!-- Center Warm Streetlamp -->
        <rect x="596" y="185" width="8" height="350" fill="#1e293b"/>
        <ellipse cx="600" cy="194" rx="26" ry="12" fill="#fef08a"/>
        <!-- Two Lovers Reunited Under One Umbrella -->
        <path d="M510 385 Q600 320 690 385 Z" fill="#9f1239" stroke="#fda4af" stroke-opacity="0.55" stroke-width="2"/>
        <line x1="600" y1="354" x2="600" y2="462" stroke="#e2e8f0" stroke-width="3"/>
        <g fill="#090712">
          <!-- Partner A -->
          <circle cx="568" cy="420" r="17"/>
          <path d="M544 446 Q568 436 592 446 L595 548 L540 548 Z"/>
          <!-- Partner B -->
          <circle cx="630" cy="426" r="16"/>
          <path d="M608 450 Q630 442 652 450 L662 548 L602 548 Z"/>
        </g>
        <!-- Wet bridge reflection -->
        <ellipse cx="600" cy="594" rx="190" ry="22" fill="#fbbf24" opacity="0.22"/>
        ${i?`<text x="600" y="684" text-anchor="middle" font-family="Georgia,serif" font-size="18" letter-spacing="3.5" fill="#fef08a" opacity="0.52">${i}</text>`:""}
      </svg>`:r==="courtyard_climax"?`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="ccDawn" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1e1535"/>
            <stop offset="45%" stop-color="#5c213d"/>
            <stop offset="78%" stop-color="#b45309"/>
            <stop offset="100%" stop-color="#140c1a"/>
          </linearGradient>
          <radialGradient id="ccSun" cx="50%" cy="62%" r="44%">
            <stop offset="0%" stop-color="#fef08a" stop-opacity="0.72"/>
            <stop offset="45%" stop-color="#fb7185" stop-opacity="0.28"/>
            <stop offset="100%" stop-color="#140c1a" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="1200" height="720" fill="url(#ccDawn)"/>
        <rect width="1200" height="720" fill="url(#ccSun)"/>
        <!-- Rising Dawn Sun Behind Open Mansion Gates -->
        <circle cx="600" cy="435" r="88" fill="#fef3c7" opacity="0.74"/>
        <!-- Mansion Courtyard Pillars & Open Iron Gate Wings -->
        <rect x="110" y="185" width="94" height="390" fill="#180e24" stroke="#d8a35d" stroke-opacity="0.45" stroke-width="2"/>
        <rect x="996" y="185" width="94" height="390" fill="#180e24" stroke="#d8a35d" stroke-opacity="0.45" stroke-width="2"/>
        <circle cx="157" cy="172" r="22" fill="#fde68a" opacity="0.88"/>
        <circle cx="1043" cy="172" r="22" fill="#fde68a" opacity="0.88"/>
        <!-- Left & Right Swung-Open Gate Panels -->
        <path d="M204 260 L405 290 L405 565 L204 565 Z" fill="#120a1c" fill-opacity="0.75" stroke="#d8a35d" stroke-opacity="0.52" stroke-width="3"/>
        <path d="M996 260 L795 290 L795 565 L996 565 Z" fill="#120a1c" fill-opacity="0.75" stroke="#d8a35d" stroke-opacity="0.52" stroke-width="3"/>
        <!-- Festive Lantern Garland Arc -->
        <path d="M157 185 Q600 265 1043 185" fill="none" stroke="#f6d598" stroke-opacity="0.55" stroke-width="2.5"/>
        <g fill="#fef08a">
          <circle cx="310" cy="214" r="6"/><circle cx="455" cy="232" r="6"/>
          <circle cx="600" cy="239" r="7"/><circle cx="745" cy="232" r="6"/>
          <circle cx="890" cy="214" r="6"/>
        </g>
        <!-- Courtyard Stone Ground & Converging Path -->
        <rect x="0" y="540" width="1200" height="180" fill="#110a19"/>
        <polygon points="480,540 720,540 870,720 330,720" fill="#231630" opacity="0.85"/>
        <!-- Two Silhouettes Standing Hand-in-Hand at the Threshold -->
        <g fill="#09050f">
          <circle cx="566" cy="442" r="16"/>
          <path d="M544 466 Q566 456 588 466 L592 560 L540 560 Z"/>
          <circle cx="634" cy="446" r="15"/>
          <path d="M614 470 Q634 460 654 470 L664 560 L606 560 Z"/>
        </g>
        ${i?`<text x="600" y="684" text-anchor="middle" font-family="Georgia,serif" font-size="18" letter-spacing="3.5" fill="#fef08a" opacity="0.58">${i}</text>`:""}
      </svg>`:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id="cvLeft" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0b152a"/>
          <stop offset="60%" stop-color="#17243f"/>
          <stop offset="100%" stop-color="#090c17"/>
        </linearGradient>
        <linearGradient id="cvRight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#290f24"/>
          <stop offset="58%" stop-color="#431530"/>
          <stop offset="100%" stop-color="#110918"/>
        </linearGradient>
        <radialGradient id="cvMoon" cx="50%" cy="24%" r="36%">
          <stop offset="0%" stop-color="#fef08a" stop-opacity="0.45"/>
          <stop offset="55%" stop-color="#fb7185" stop-opacity="0.16"/>
          <stop offset="100%" stop-color="#090c17" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <!-- Left World: Monsoon Rain & Humble Lane -->
      <rect x="0" y="0" width="600" height="720" fill="url(#cvLeft)"/>
      <!-- Right World: Velvet Kothi & Chandelier Glow -->
      <rect x="600" y="0" width="600" height="720" fill="url(#cvRight)"/>
      <rect width="1200" height="720" fill="url(#cvMoon)"/>
      <!-- Shared Full Monsoon Moon at Center Horizon -->
      <circle cx="600" cy="176" r="64" fill="#fef3c7" opacity="0.22"/>
      <circle cx="600" cy="176" r="44" fill="#fef08a" opacity="0.82"/>
      <!-- Left Silhouette: Small Slanted Roof, Glowing Study Window, Streetlamp -->
      <path d="M0 540 L0 300 L140 270 L280 300 L280 370 L450 370 L450 540 Z" fill="#0b1222"/>
      <rect x="82" y="346" width="84" height="62" rx="4" fill="#fbbf24" opacity="0.72"/>
      <line x1="124" y1="346" x2="124" y2="408" stroke="#0b1222" stroke-width="4"/>
      <rect x="358" y="255" width="7" height="285" fill="#1e293b"/>
      <ellipse cx="362" cy="256" rx="16" ry="7" fill="#fef08a"/>
      <!-- Right Silhouette: Ornate Kothi Domes & Lit Arched Windows -->
      <path d="M720 540 L720 315 L810 315 L810 245 Q900 185 990 245 L990 315 L1200 315 L1200 540 Z" fill="#17091d"/>
      <path d="M858 345 Q900 305 942 345 L942 425 L858 425 Z" fill="#fde68a" opacity="0.76"/>
      <path d="M1040 365 Q1072 335 1104 365 L1104 432 L1040 432 Z" fill="#fbbf24" opacity="0.62"/>
      <path d="M750 365 Q782 335 814 365 L814 432 L750 432 Z" fill="#fbbf24" opacity="0.56"/>
      <!-- Ground & Wet Monsoon Reflection -->
      <rect x="0" y="538" width="1200" height="182" fill="#090812"/>
      <ellipse cx="362" cy="594" rx="110" ry="16" fill="#fbbf24" opacity="0.18"/>
      <ellipse cx="900" cy="594" rx="130" ry="18" fill="#fb7185" opacity="0.18"/>
      <!-- Center Split-World Bridge: Two Silhouettes Reaching Across the Rain -->
      <g fill="#06050b">
        <circle cx="534" cy="434" r="18"/>
        <path d="M508 462 Q534 452 560 462 L566 566 L502 566 Z"/>
        <circle cx="666" cy="438" r="17"/>
        <path d="M642 466 Q666 456 690 466 L700 566 L634 566 Z"/>
      </g>
      <!-- Subtle Golden Thread Connecting Their Hands -->
      <path d="M558 492 Q600 472 642 492" fill="none" stroke="#fde68a" stroke-width="2.6" stroke-opacity="0.8"/>
      <!-- Rain Lines -->
      <g stroke="#e2e8f0" stroke-opacity="0.2" stroke-width="1.3">
        <line x1="160" y1="50" x2="120" y2="230"/><line x1="310" y1="30" x2="270" y2="210"/>
        <line x1="480" y1="60" x2="440" y2="240"/><line x1="740" y1="45" x2="700" y2="225"/>
        <line x1="940" y1="70" x2="900" y2="250"/><line x1="1110" y1="40" x2="1070" y2="220"/>
      </g>
      ${i?`<text x="600" y="684" text-anchor="middle" font-family="Georgia,serif" font-size="18" letter-spacing="3.5" fill="#f6d598" opacity="0.55">${i}</text>`:""}
    </svg>`}function D(o,e){return"data:image/svg+xml;charset=UTF-8,"+encodeURIComponent($(o,e))}function z(o,e){return D(o,e)}function F(){return"CC"+String(Math.floor(1e3+Math.random()*9e3))}function k(){return{uid:"",name:"",avatar:"",frame:"none",kind:"empty",role:"B",ready:!1,isBot:!1}}function E(o,e,r){const i=r||{},t=Date.now(),n=String(i.roomCode||F()).trim().toUpperCase(),l=String(e&&e.uid||"local_host"),c=x(e&&e.name,"Aarav"),y=String(i.roomId||"room_"+n.toLowerCase()+"_"+Math.random().toString(36).slice(2,8)),s={uid:l,name:c,avatar:String(e&&e.avatar||"av_b1"),frame:String(e&&e.frame||"none"),kind:"host",role:"A",ready:!0,isBot:!1,joinedAt:t},d=k();return{id:y,code:n,mode:"couple_chronicles",subMode:String(o&&o.id||A),storyId:String(o&&o.id||A),tierLabel:String(o&&o.title||"Velvet & Rain: A Love Divided"),entryCoins:0,maxPlayers:2,hostUid:l,hostName:c,status:"waiting",seats:[s,d],players:[{uid:l,name:c,avatar:s.avatar,frame:s.frame,score:0}],storyState:null,chat:[{id:"sys_"+t,type:"sys",text:`${c} opened "${o&&o.title||"Couple Chronicles"}" (${n})`,ts:t}],createdAt:t,updatedAt:t}}function L(o){if(!o||typeof o!="object")return null;const e=R(o);if(e.mode="couple_chronicles",e.maxPlayers=2,e.entryCoins=0,!Array.isArray(e.seats)||e.seats.length!==2){const r=Array.isArray(e.seats)?e.seats:[],i=r[0]&&r[0].uid?{...r[0],role:"A",kind:"host",ready:!0,isBot:!1}:k(),t=r[1]&&r[1].uid?{...r[1],role:"B",isBot:!1}:k();e.seats=[i,t]}else e.seats[0]=e.seats[0]&&e.seats[0].uid?{...e.seats[0],role:"A",kind:"host",ready:!0,isBot:!1}:k(),e.seats[1]=e.seats[1]&&e.seats[1].uid?{...e.seats[1],role:"B",kind:"guest",isBot:!1}:k();return Array.isArray(e.chat)||(e.chat=[]),e}function Y(o,e){const r=L(o);if(!r)return{ok:!1,reason:"not_found",message:"Story room not found."};if(r.status==="closed"||r.status==="finished")return{ok:!1,reason:"closed",message:"This story room has ended."};const i=String(e&&e.uid||"").trim();if(!i)return{ok:!1,reason:"invalid",message:"Player profile not ready."};const t=r.seats.findIndex(c=>c&&c.uid===i);if(t>=0)return{ok:!0,alreadySeated:!0,seatIndex:t,role:t===0?"A":"B",room:r};if(r.status!=="waiting")return{ok:!1,reason:"started",message:"This story has already started."};if(r.seats[1]&&r.seats[1].kind!=="empty"&&r.seats[1].uid)return{ok:!1,reason:"full",message:"Both partner seats are already full."};const n=Date.now(),l=x(e&&e.name,"Meera");return r.seats[1]={uid:i,name:l,avatar:String(e&&e.avatar||"av_g2"),frame:String(e&&e.frame||"none"),kind:"guest",role:"B",ready:!1,isBot:!1,joinedAt:n},r.players=r.seats.filter(c=>c&&c.uid).map(c=>({uid:c.uid,name:c.name,avatar:c.avatar,frame:c.frame,score:0})),r.chat.push({id:"sys_j_"+n,type:"sys",text:`${l} joined as Partner B`,ts:n}),r.updatedAt=n,{ok:!0,alreadySeated:!1,seatIndex:1,role:"B",room:r}}function K(o,e){const r=L(o);if(!r||r.status!=="waiting")return{ok:!1,reason:"invalid"};const i=r.seats[1];return!i||i.kind==="empty"||i.uid!==String(e||"")?{ok:!1,reason:"not_partner_b"}:(i.ready=!i.ready,r.updatedAt=Date.now(),{ok:!0,ready:i.ready,room:r})}function J(o,e){const r=L(o);if(!r)return{ok:!1};const i=String(e||"");if(r.seats[1]&&r.seats[1].uid===i){const t=r.seats[1].name||"Partner B";return r.seats[1]=k(),r.players=r.seats.filter(n=>n&&n.uid).map(n=>({uid:n.uid,name:n.name,avatar:n.avatar,frame:n.frame,score:0})),r.chat.push({id:"sys_l_"+Date.now(),type:"sys",text:`${t} left the room`,ts:Date.now()}),r.updatedAt=Date.now(),{ok:!0,room:r}}return{ok:!1}}function T(o){const e=L(o);if(!e)return{ok:!1,reason:"not_found",message:"Room not found"};if(e.status!=="waiting")return{ok:!1,reason:"not_waiting",message:"Story already started"};const r=e.seats[0],i=e.seats[1];return!r||!r.uid?{ok:!1,reason:"no_host",message:"Host missing"}:!i||i.kind==="empty"||!i.uid?{ok:!1,reason:"waiting_partner",message:"Invite Partner B to Seat 2 to begin"}:i.ready?{ok:!0,reason:"ready",message:"Both partners ready \u2014 Start Story!"}:{ok:!1,reason:"not_ready",message:`Waiting for ${i.name||"Partner B"} to tap Ready\u2026`}}function j(o,e){const r=e||{},i=x(r.partnerAName,"Aarav"),t=x(r.partnerBName,"Meera"),n=o&&(o.startSceneIdA||o.startSceneId)||"s1a_rain_lane",l=o&&(o.startSceneIdB||o.startSceneId)||n;return{storyId:o?o.id:A,playMode:r.playMode==="solo_duo"?"solo_duo":"coop",partnerAName:i,partnerBName:t,sceneIdA:n,sceneIdB:l,stepIndex:0,trustScore:3,courageScore:2,sacrificeScore:1,statusScore:1,memoriesFound:[],cluesFound:[],pendingChoices:{A:null,B:null},lastOutcome:null,history:[],completed:!1,endingId:null,startedAt:Date.now(),completedAt:null}}function q(o,e,r){const i=L(o);if(!i)return{ok:!1,message:"Room not found"};if(i.hostUid!==String(r||""))return{ok:!1,message:"Only Partner A (Host) can start the story"};const t=T(i);if(!t.ok)return{ok:!1,message:t.message};const n=Date.now();return i.status="playing",i.startedAt=n,i.updatedAt=n,i.storyState=j(e,{playMode:"coop",partnerAName:i.seats[0].name,partnerBName:i.seats[1].name}),{ok:!0,room:i}}function Q(o,e,r){if(!o||!o.scenes||!e)return null;const i=r==="B"?e.sceneIdB:e.sceneIdA;return o.scenes[i]||null}function M(o,e){return o?o.isSplit?Array.isArray(o.choices)?o.choices:[]:e==="B"?Array.isArray(o.choicesB)?o.choicesB:[]:Array.isArray(o.choicesA)?o.choicesA:[]:[]}function Z(o,e){const r=o&&o.endings||{},i=Number(e.trustScore||0),t=Number(e.courageScore||0),n=Number(e.sacrificeScore||0),l=Number(e.statusScore||0),c=Array.isArray(e.history)?e.history:[],y=c.length?c[c.length-1]:null,s=y?y.choiceAId:"",d=y?y.choiceBId:"";return r.bold_new_dawn&&(s==="a_run_new_city"&&d==="b_break_chains"||(s==="a_run_new_city"||d==="b_break_chains")&&t>=9&&i>=7||t>=11&&l<=4&&s!=="a_silent_step_back"&&d!=="b_family_compromise")?"bold_new_dawn":r.bittersweet_rain&&(s==="a_silent_step_back"||n>=9&&t<=6&&d!=="b_family_compromise"||i<=5&&d!=="b_family_compromise")?"bittersweet_rain":r.dramatic_compromise&&(d==="b_family_compromise"||l>=7&&n>=6&&t<10)?"dramatic_compromise":r.together_horizon?"together_horizon":Object.keys(r)[0]||"together_horizon"}function V(o,e,r,i){if(!o||!e)return{ok:!1,reason:"invalid"};const t=R(e);if(t.completed)return{ok:!1,reason:"completed",state:t};const n=r==="B"?"B":"A",l=Q(o,t,n);if(!l)return{ok:!1,reason:"missing_scene",state:t};if(!M(l,n).find(p=>p.id===i))return{ok:!1,reason:"invalid_choice",state:t};if(t.pendingChoices=t.pendingChoices||{A:null,B:null},t.pendingChoices[n]=i,!t.pendingChoices.A||!t.pendingChoices.B)return{ok:!0,resolved:!1,waitingFor:n==="A"?"B":"A",state:t};const s=o.scenes[t.sceneIdA],d=o.scenes[t.sceneIdB],f=M(s,"A").find(p=>p.id===t.pendingChoices.A),u=M(d,"B").find(p=>p.id===t.pendingChoices.B);if(!f||!u)return t.pendingChoices={A:null,B:null},{ok:!1,reason:"mismatch",state:t};const B=`${f.id}+${u.id}`,_=s&&s.outcomes||{},a=_[B]||_.default||null,m=Number(f.trust||0)+Number(u.trust||0)+Number(a&&a.trust||0),v=Number(f.courage||0)+Number(u.courage||0)+Number(a&&a.courage||0),C=Number(f.sacrifice||0)+Number(u.sacrifice||0)+Number(a&&a.sacrifice||0),G=Number(f.status||0)+Number(u.status||0)+Number(a&&a.status||0);t.trustScore=Math.max(0,Math.min(16,Number(t.trustScore||0)+m)),t.courageScore=Math.max(0,Math.min(16,Number(t.courageScore||0)+v)),t.sacrificeScore=Math.max(0,Math.min(16,Number(t.sacrificeScore||0)+C)),t.statusScore=Math.max(0,Math.min(16,Number(t.statusScore||0)+G)),Array.isArray(t.memoriesFound)||(t.memoriesFound=[]),Array.isArray(t.cluesFound)||(t.cluesFound=[]);const w=[];[f.memory||f.clue,u.memory||u.clue,a&&(a.memory||a.clue)].filter(Boolean).forEach(p=>{t.memoriesFound.includes(p)||(t.memoriesFound.push(p),w.push(p)),t.cluesFound.includes(p)||t.cluesFound.push(p)});const S=a&&a.text||{en:"{A} and {B} carry the weight of their choices across the monsoon night.",hi:"{A} \u0914\u0930 {B} \u0915\u0947 \u092B\u0948\u0938\u0932\u0947 \u092C\u093E\u0930\u093F\u0936 \u092D\u0930\u0940 \u0930\u093E\u0924 \u092E\u0947\u0902 \u0926\u094B\u0928\u094B\u0902 \u0915\u0940 \u0915\u0939\u093E\u0928\u0940 \u0915\u094B \u0928\u090F \u092E\u094B\u0921\u093C \u092A\u0930 \u0932\u0947 \u0906\u0924\u0947 \u0939\u0948\u0902\u0964",bn:"{A} \u098F\u09AC\u0982 {B}-\u098F\u09B0 \u09B8\u09BF\u09A6\u09CD\u09A7\u09BE\u09A8\u09CD\u09A4 \u09AC\u09C3\u09B7\u09CD\u099F\u09BF\u09B0 \u09B0\u09BE\u09A4\u09C7 \u09A4\u09BE\u09A6\u09C7\u09B0 \u0997\u09B2\u09CD\u09AA\u0995\u09C7 \u09A8\u09A4\u09C1\u09A8 \u09AE\u09CB\u09A1\u09BC\u09C7 \u09A8\u09BF\u09AF\u09BC\u09C7 \u09AF\u09BE\u09AF\u09BC\u0964"};t.history=Array.isArray(t.history)?t.history:[],t.history.push({step:t.stepIndex+1,sceneIdA:t.sceneIdA,sceneIdB:t.sceneIdB,isSplit:!!(s&&s.isSplit),chapterTitleA:s?s.title:null,chapterTitleB:d?d.title:null,choiceAId:f.id,choiceBId:u.id,choiceALabel:f.label,choiceBLabel:u.label,outcomeText:S,newMemories:w,trustAfter:t.trustScore,courageAfter:t.courageScore,sacrificeAfter:t.sacrificeScore,statusAfter:t.statusScore,ts:Date.now()}),t.lastOutcome={comboKey:B,text:S,sfx:a&&a.sfx||(w.length?"clueFound":"choiceLock"),deltaTrust:m,deltaCourage:v,deltaSacrifice:C,deltaStatus:G,newMemories:w,ts:Date.now()},t.pendingChoices={A:null,B:null},t.stepIndex=Number(t.stepIndex||0)+1;const g=a&&a.next||s&&s.next||"ENDING";if(g==="ENDING"){const p=Z(o,t);return t.completed=!0,t.endingId=p,t.completedAt=Date.now(),{ok:!0,resolved:!0,finished:!0,endingId:p,state:t}}return typeof g=="object"&&g.A&&g.B?(t.sceneIdA=g.A,t.sceneIdB=g.B):typeof g=="string"&&(t.sceneIdA=g,t.sceneIdB=g),{ok:!0,resolved:!0,finished:!1,state:t}}function X(o,e,r){const i=r==="hi"||r==="bn"?r:"en",t=x(e&&e.partnerAName,"Aarav"),n=x(e&&e.partnerBName,"Meera"),l=o&&o.endings&&e&&e.endingId&&o.endings[e.endingId]||null,c=new Date(e&&e.completedAt||Date.now()).toLocaleDateString("en-IN",{day:"2-digit",month:"long",year:"numeric"}),y=(e&&e.history||[]).map((s,d)=>({index:d+1,title:h(s.chapterTitleA,i,t,n)||`Chapter ${d+1}`,splitPartnerBTitle:s.isSplit?h(s.chapterTitleB,i,t,n):"",choiceA:h(s.choiceALabel,i,t,n),choiceB:h(s.choiceBLabel,i,t,n),outcome:h(s.outcomeText,i,t,n),memories:Array.isArray(s.newMemories)?s.newMemories:[]}));return{storyId:o?o.id:A,storyTitle:h(o&&o.titleLocalized?o.titleLocalized:o&&o.title,i,t,n),tagline:h(o&&o.taglineLocalized?o.taglineLocalized:o&&o.tagline,i,t,n),genre:o&&o.genre||"Romantic Drama",artTheme:o&&o.artTheme||"cover_divided",endingArtTheme:l&&l.artTheme||"courtyard_climax",partnerAName:t,partnerBName:n,completedDate:c,trustScore:Number(e&&e.trustScore||0),courageScore:Number(e&&e.courageScore||0),sacrificeScore:Number(e&&e.sacrificeScore||0),statusScore:Number(e&&e.statusScore||0),memoriesFound:Array.isArray(e&&e.memoriesFound)?e.memoriesFound.slice():[],endingId:e&&e.endingId||"",endingBadge:l?h(l.badge,i,t,n):"Story Complete",endingTitle:l?h(l.title,i,t,n):"The Final Chapter",endingSummary:l?h(l.epilogue,i,t,n):"",chapters:y}}function O(o){let e=0;for(let t=0;t<o.length;t++)e+=o[t].length;const r=new Uint8Array(e);let i=0;for(let t=0;t<o.length;t++)r.set(o[t],i),i+=o[t].length;return r}function b(o){const e=new Uint8Array(o.length);for(let r=0;r<o.length;r++)e[r]=o.charCodeAt(r)&255;return e}function ee(o){const e=String(o||"").replace(/^data:image\/jpeg;base64,/i,"");if(typeof Buffer<"u"&&typeof Buffer.from=="function")return new Uint8Array(Buffer.from(e,"base64"));const r=atob(e),i=new Uint8Array(r.length);for(let t=0;t<r.length;t++)i[t]=r.charCodeAt(t)&255;return i}function te(o){if(!Array.isArray(o)||!o.length)throw new Error("At least one page is required to build a PDF");const e=595.28,r=841.89,i=[],t=[];for(let a=0;a<o.length;a++){const m=o[a],v=m.jpegBytes instanceof Uint8Array?m.jpegBytes:ee(m.dataUrl),C=Math.max(1,Math.round(Number(m.width)||1240)),G=Math.max(1,Math.round(Number(m.height)||1754)),w=3+a*3,I=4+a*3,S=5+a*3;t.push(S);const g=`${w} 0 obj
<< /Type /XObject /Subtype /Image /Width ${C} /Height ${G} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${v.length} >>
stream
`;i.push({id:w,bytes:O([b(g),v,b(`
endstream
endobj
`)])});const U=`q
${e.toFixed(2)} 0 0 ${r.toFixed(2)} 0 0 cm
/Im${a} Do
Q
`,oe=`${I} 0 obj
<< /Length ${U.length} >>
stream
${U}endstream
endobj
`;i.push({id:I,bytes:b(oe)});const re=`${S} 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${e.toFixed(2)} ${r.toFixed(2)}] /Resources << /XObject << /Im${a} ${w} 0 R >> >> /Contents ${I} 0 R >>
endobj
`;i.push({id:S,bytes:b(re)})}const n=b(`1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
`),l=b(`2 0 obj
<< /Type /Pages /Kids [${t.map(a=>`${a} 0 R`).join(" ")}] /Count ${t.length} >>
endobj
`),c=[{id:1,bytes:n},{id:2,bytes:l},...i.sort((a,m)=>a.id-m.id)],y=b(`%PDF-1.4
%\xE2\xE3\xCF\xD3
`),s=[y],d=[0];let f=y.length;for(let a=0;a<c.length;a++)d.push(f),s.push(c[a].bytes),f+=c[a].bytes.length;const u=f;let B=`xref
0 ${c.length+1}
0000000000 65535 f 
`;for(let a=1;a<d.length;a++)B+=String(d[a]).padStart(10,"0")+` 00000 n 
`;const _=`trailer
<< /Size ${c.length+1} /Root 1 0 R >>
startxref
${u}
%%EOF
`;return s.push(b(B+_)),O(s)}const W={DEFAULT_STORY_ID:A,interpolateNames:N,pickLangText:h,buildChronicleSceneSvg:$,buildChronicleSceneDataUri:D,buildFallbackArtworkDataUri:z,generateStoryRoomCode:F,createCoupleWaitingRoom:E,normalizeCoupleRoom:L,joinCoupleRoom:Y,togglePartnerReady:K,leaveCoupleSeat:J,canStartCoupleStory:T,createStorySessionState:j,startCoupleStoryRoom:q,getSceneForRole:Q,getChoicesForRole:M,evaluateStoryEnding:Z,lockPartnerChoice:V,buildStoryBookData:X,buildPdfFromJpegPages:te};P.StoryRules=W,typeof module<"u"&&module.exports&&(module.exports=W)})(typeof window<"u"?window:globalThis);