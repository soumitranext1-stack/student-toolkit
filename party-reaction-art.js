/* Party Room animated sticker reactions (original art, pure SVG + CSS, zero downloads).
   Exposes window.PartyReactionArt = { IDS, LABELS, svg(id) } */
(function (root) {
  'use strict';
  const INK = '#7C2D12';
  const DARK = '#1F2937';
  const HEART = 'M0 3L-5-2A3 3 0 0 1 0-4A3 3 0 0 1 5-2Z';
  const STAR = 'M0-5L1.5-1.5 5-1.2 2.3 1 3.1 4.6 0 2.6-3.1 4.6-2.3 1-5-1.2-1.5-1.5Z';
  const SKINS = {
    yellow: ['#FFEB99', '#F2B84B'],
    cyan: ['#B5EBFF', '#4CB7D9'],
    red: ['#FFC2C2', '#E56B6B'],
    green: ['#D9F7B0', '#8CCB4E'],
    pink: ['#FFD6EA', '#F287B7'],
    peach: ['#FFE0CC', '#F2A27A'],
    brown: ['#E8C9A5', '#B98756'],
    lilac: ['#E6D9FF', '#A78BDA']
  };

  const EYES = {
    dot: () => `<circle cx="17" cy="22" r="2.6" fill="${DARK}"/><circle cx="31" cy="22" r="2.6" fill="${DARK}"/><circle cx="17.8" cy="21.2" r=".8" fill="#fff"/><circle cx="31.8" cy="21.2" r=".8" fill="#fff"/>`,
    happy: () => `<path d="M12.5 24q4.5-7 9 0M26.5 24q4.5-7 9 0" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`,
    sad: () => `${EYES.dot()}<path d="M11 17l9 3M37 17l-9 3" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`,
    heart: () => `<path d="${HEART}" transform="translate(17 22) scale(1.1)" fill="#EF4444"/><path d="${HEART}" transform="translate(31 22) scale(1.1)" fill="#EF4444"/>`,
    star: () => `<path d="${STAR}" transform="translate(17 22) scale(1.15)" fill="#F97316"/><path d="${STAR}" transform="translate(31 22) scale(1.15)" fill="#F97316"/>`,
    wide: () => `<circle cx="17" cy="21" r="5.4" fill="#fff" stroke="${INK}" stroke-width="1.4"/><circle cx="31" cy="21" r="5.4" fill="#fff" stroke="${INK}" stroke-width="1.4"/><circle cx="17" cy="21" r="2.2" fill="${DARK}"/><circle cx="31" cy="21" r="2.2" fill="${DARK}"/><path d="M10 12q3-4 8-3M38 12q-3-4-8-3" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`,
    wink: () => `<path d="M12.5 24q4.5-7 9 0" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/><circle cx="31" cy="22" r="2.8" fill="${DARK}"/><circle cx="31.9" cy="21.1" r=".9" fill="#fff"/>`,
    closed: () => `<path d="M12.5 22q4.5 3.5 9 0M26.5 22q4.5 3.5 9 0" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`,
    x: () => `<path d="M13 18l8 8M21 18l-8 8M27 18l8 8M35 18l-8 8" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`,
    shades: () => `<rect x="9" y="17" width="13" height="9" rx="3.5" fill="#111827"/><rect x="26" y="17" width="13" height="9" rx="3.5" fill="#111827"/><path d="M22 20.5h4" stroke="#111827" stroke-width="2"/><path class="rxa-glint" d="M12 19.5h3.5" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>`,
    angry: () => `<circle cx="17" cy="23" r="2.4" fill="${DARK}"/><circle cx="31" cy="23" r="2.4" fill="${DARK}"/><path d="M10 16l10 5M38 16l-10 5" stroke="#7F1D1D" stroke-width="2.6" stroke-linecap="round"/>`,
    half: () => `${EYES.dot()}<path d="M12 19h10M26 19h10" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`,
    puppy: () => `<circle cx="17" cy="22" r="5.2" fill="${DARK}"/><circle cx="31" cy="22" r="5.2" fill="${DARK}"/><circle cx="15.2" cy="20" r="1.8" fill="#fff"/><circle cx="29.2" cy="20" r="1.8" fill="#fff"/><circle cx="18.6" cy="24" r=".9" fill="#fff"/><circle cx="32.6" cy="24" r=".9" fill="#fff"/>`
  };

  const MOUTHS = {
    smile: () => `<path d="M16 31q8 8 16 0" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`,
    grin: () => `<path d="M14 28q10 15 20 0z" fill="${INK}"/><path d="M19 35q5 4.5 10 0" fill="#F87171"/>`,
    O: () => `<ellipse cx="24" cy="34" rx="3.6" ry="4.6" fill="${INK}"/>`,
    smallO: () => `<ellipse cx="24" cy="34" rx="2.2" ry="2.8" fill="${INK}"/>`,
    frown: () => `<path d="M16 37q8-8 16 0" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`,
    wavy: () => `<path d="M14 35q2.5-3 5 0t5 0t5 0t5 0" fill="none" stroke="${INK}" stroke-width="2.3" stroke-linecap="round"/>`,
    tongue: () => `<path d="M16 30q8 7 16 0" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/><path d="M20.5 33.5v5q3.5 3.5 7 0v-5z" fill="#F87171" stroke="${INK}" stroke-width="1"/>`,
    flat: () => `<path d="M17 34h14" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`,
    smirk: () => `<path d="M17 35q8 3 14-4" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`,
    cat: () => `<path d="M17.5 32q3.2 4 6.5 0q3.3 4 6.5 0" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`,
    smallSmile: () => `<path d="M19 33q5 4 10 0" fill="none" stroke="${INK}" stroke-width="2.3" stroke-linecap="round"/>`
  };

  const EXTRAS = {
    tears: () => `<path class="rxa-fall f1" d="M16 27q-3.2 6 0 8.2q3.2-2.2 0-8.2z" fill="#38BDF8"/><path class="rxa-fall f2" d="M32 27q-3.2 6 0 8.2q3.2-2.2 0-8.2z" fill="#38BDF8"/>`,
    streams: () => `<path class="rxa-stream s1" d="M15 26q-2 5-1 11" fill="none" stroke="#38BDF8" stroke-width="3" stroke-linecap="round"/><path class="rxa-stream s2" d="M33 26q2 5 1 11" fill="none" stroke="#38BDF8" stroke-width="3" stroke-linecap="round"/>`,
    joytears: () => `<path class="rxa-spray f1" d="M8 25q-3.2 5 0 7.5q3.2-2.5 0-7.5z" fill="#38BDF8"/><path class="rxa-spray f2" d="M40 25q3.2 5 0 7.5q-3.2-2.5 0-7.5z" fill="#38BDF8"/>`,
    hearts: () => `<path class="rxa-rise r1" d="${HEART}" transform="translate(39 12) scale(.9)" fill="#F43F5E"/><path class="rxa-rise r2" d="${HEART}" transform="translate(9 12) scale(.65)" fill="#FB7185"/>`,
    sweat: () => `<path class="rxa-fall f1" d="M38 9q-3.5 6 0 8.5q3.5-2.5 0-8.5z" fill="#7DD3FC" stroke="#0284C7" stroke-width=".8"/>`,
    flames: () => `<path class="rxa-flick" d="M13 12q-4-7 1-11q0 5 4 6q-1-5 3-8q1 6 5 6q-1-4 2-6q4 5 1 13z" fill="#F97316"/><path class="rxa-flick f2" d="M20 11q-2-4 1-6q0 3 3 3q0-3 3-4q1 4-1 7z" fill="#FACC15"/>`,
    zzz: () => `<text class="rxa-rise r1" x="34" y="14" font-size="11" font-weight="900" fill="#64748B">Z</text><text class="rxa-rise r2" x="40" y="8" font-size="8" font-weight="900" fill="#94A3B8">z</text>`,
    stars: () => `<g class="rxa-orbit"><path d="${STAR}" transform="translate(24 3) scale(.8)" fill="#FACC15"/><path d="${STAR}" transform="translate(43 28) scale(.8)" fill="#F472B6"/><path d="${STAR}" transform="translate(6 30) scale(.8)" fill="#38BDF8"/></g>`,
    notes: () => `<text class="rxa-rise r1" x="36" y="14" font-size="12" font-weight="900" fill="#EC4899">♪</text><text class="rxa-rise r2" x="5" y="14" font-size="10" font-weight="900" fill="#8B5CF6">♫</text>`,
    question: () => `<text class="rxa-wob" x="33" y="12" font-size="13" font-weight="900" fill="#F59E0B">?</text><text class="rxa-wob w2" x="8" y="10" font-size="10" font-weight="900" fill="#FB923C">?</text>`,
    blush: () => `<ellipse cx="10.5" cy="29.5" rx="3.4" ry="2.2" fill="#FB7185" opacity=".65"/><ellipse cx="37.5" cy="29.5" rx="3.4" ry="2.2" fill="#FB7185" opacity=".65"/>`,
    exclaim: () => `<text class="rxa-pop" x="21" y="9" font-size="14" font-weight="900" fill="#EF4444">!</text>`,
    steam: () => `<path class="rxa-rise r1" d="M12 8q-3-3 0-6" fill="none" stroke="#FCA5A5" stroke-width="2" stroke-linecap="round"/><path class="rxa-rise r2" d="M36 8q3-3 0-6" fill="none" stroke="#FCA5A5" stroke-width="2" stroke-linecap="round"/>`,
    confetti: () => `<g class="rxa-conf"><rect x="6" y="4" width="3" height="5" fill="#F43F5E" transform="rotate(25 7 6)"/><rect x="40" y="6" width="3" height="5" fill="#38BDF8" transform="rotate(-25 41 8)"/><circle cx="14" cy="3" r="1.8" fill="#FACC15"/><circle cx="34" cy="3" r="1.8" fill="#A78BFA"/><rect x="24" y="1" width="3" height="5" fill="#34D399"/></g>`,
    sparkle: () => `<path class="rxa-twinkle" d="${STAR}" transform="translate(40 8) scale(.9)" fill="#FACC15"/><path class="rxa-twinkle t2" d="${STAR}" transform="translate(8 9) scale(.65)" fill="#FDE68A"/>`,
    earsCat: () => `<path d="M9 14L8 3l10 6z" fill="#FFD6EA" stroke="#F287B7" stroke-width="1.6" stroke-linejoin="round"/><path d="M39 14l1-11-10 6z" fill="#FFD6EA" stroke="#F287B7" stroke-width="1.6" stroke-linejoin="round"/><path d="M11 10l-.5-4 4 2.4zM37 10l.5-4-4 2.4z" fill="#F9A8D4"/>`,
    earsBear: () => `<circle cx="9" cy="10" r="5" fill="#E8C9A5" stroke="#B98756" stroke-width="1.6"/><circle cx="39" cy="10" r="5" fill="#E8C9A5" stroke="#B98756" stroke-width="1.6"/><circle cx="9" cy="10" r="2.2" fill="#F5DFC4"/><circle cx="39" cy="10" r="2.2" fill="#F5DFC4"/>`,
    bow: () => `<g class="rxa-pop"><path d="M24 7L17 3v8zM24 7l7-4v8z" fill="#FB7185" stroke="#E11D48" stroke-width="1.2" stroke-linejoin="round"/><circle cx="24" cy="7" r="2" fill="#FDA4AF" stroke="#E11D48" stroke-width="1"/></g>`,
    nose: () => `<path d="M22.5 28.5h3l-1.5 1.8z" fill="#8B5E3C"/>`,
    whiskers: () => `<path d="M5 25l7 1.2M5 30l7-1M43 25l-7 1.2M43 30l-7-1" stroke="#F287B7" stroke-width="1.2" stroke-linecap="round" fill="none"/>`,
    heartOne: () => `<path class="rxa-rise r1" d="${HEART}" transform="translate(37 20) scale(.8)" fill="#F43F5E"/>`
  };

  /* id, label, skin, eyes, mouth, extras[], body animation */
  const SPECS = [
    ['rx_laugh', 'Haha', 'yellow', 'happy', 'grin', ['joytears'], 'bounce'],
    ['rx_tearjoy', 'Tears of Joy', 'yellow', 'happy', 'smile', ['joytears', 'sparkle'], 'shake'],
    ['rx_sob', 'Sob', 'cyan', 'sad', 'frown', ['tears'], 'tremble'],
    ['rx_tearsrun', 'Tears run', 'cyan', 'sad', 'wavy', ['streams'], 'sway'],
    ['rx_love', 'Like you', 'yellow', 'heart', 'smile', ['hearts', 'blush'], 'pulse'],
    ['rx_kiss', 'Kiss', 'pink', 'wink', 'smallO', ['heartOne', 'blush'], 'nod'],
    ['rx_cool', 'Cool', 'yellow', 'shades', 'smirk', [], 'bounce'],
    ['rx_shock', 'Shocked', 'yellow', 'wide', 'O', ['exclaim'], 'jump'],
    ['rx_angry', 'Pout', 'red', 'angry', 'frown', ['steam', 'blush'], 'tremble'],
    ['rx_confuse', 'Confused', 'cyan', 'dot', 'wavy', ['question'], 'sway'],
    ['rx_sleepy', 'Sleepy', 'cyan', 'closed', 'smallO', ['zzz'], 'float'],
    ['rx_dizzy', 'Dizzy', 'yellow', 'x', 'wavy', ['stars'], 'sway'],
    ['rx_wink', 'Wink', 'yellow', 'wink', 'smile', ['sparkle'], 'nod'],
    ['rx_tongue', 'Tongue', 'yellow', 'happy', 'tongue', [], 'shake'],
    ['rx_shy', 'Shy', 'pink', 'dot', 'smallSmile', ['blush'], 'pulse'],
    ['rx_cheer', 'Cheer Up', 'yellow', 'happy', 'grin', ['confetti'], 'jump'],
    ['rx_dance', 'Dance', 'yellow', 'dance', null, ['notes'], 'dance'],
    ['rx_music', 'Music', 'cyan', 'happy', 'smile', ['notes'], 'bounce'],
    ['rx_awkward', 'Awkward', 'yellow', 'dot', 'flat', ['sweat'], 'tremble'],
    ['rx_smirk', 'Smirk', 'yellow', 'half', 'smirk', [], 'sway'],
    ['rx_thanks', 'Thanks', 'yellow', 'happy', 'smile', ['sparkle', 'blush'], 'nod'],
    ['rx_sick', 'Unwell', 'green', 'x', 'wavy', ['sweat'], 'sway'],
    ['rx_starry', 'Star struck', 'yellow', 'star', 'grin', ['sparkle'], 'pulse'],
    ['rx_please', 'Please', 'cyan', 'puppy', 'smallSmile', ['sparkle'], 'pulse'],
    ['rx_kitty', 'Kitty', 'pink', 'puppy', 'cat', ['earsCat', 'whiskers', 'sparkle', 'blush'], 'bounce'],
    ['rx_bear', 'Teddy', 'brown', 'dot', 'smallSmile', ['earsBear', 'nose', 'hearts', 'blush'], 'sway'],
    ['rx_cutie', 'Cutie', 'peach', 'puppy', 'smallSmile', ['bow', 'sparkle', 'blush'], 'pulse'],
    ['rx_hug', 'Hugs', 'lilac', 'happy', 'smile', ['hearts', 'blush'], 'pulse'],
    ['rx_lovestruck', 'Blushing', 'pink', 'heart', 'smallSmile', ['hearts', 'blush'], 'bounce']
  ];

  const DANCER = (skin) => `<g class="rxa-body"><circle cx="24" cy="11" r="7.5" fill="${skin[0]}" stroke="${skin[1]}" stroke-width="1.6"/><circle cx="21.5" cy="10.5" r="1.1" fill="${DARK}"/><circle cx="26.5" cy="10.5" r="1.1" fill="${DARK}"/><path d="M21 13.5q3 3 6 0" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/><path d="M24 19v13" stroke="#8B5CF6" stroke-width="5" stroke-linecap="round"/><g class="rxa-armL"><path d="M24 22l-9 7" stroke="#8B5CF6" stroke-width="3.6" stroke-linecap="round"/></g><g class="rxa-armR"><path d="M24 22l9-7" stroke="#8B5CF6" stroke-width="3.6" stroke-linecap="round"/></g><g class="rxa-legL"><path d="M24 32l-6 11" stroke="#5B21B6" stroke-width="3.8" stroke-linecap="round"/></g><g class="rxa-legR"><path d="M24 32l6 11" stroke="#5B21B6" stroke-width="3.8" stroke-linecap="round"/></g></g>`;

  const cache = {};
  const IDS = SPECS.map((s) => s[0]);
  const LABELS = {};
  SPECS.forEach((s) => { LABELS[s[0]] = s[1]; });

  function build(spec) {
    const [id, , skinKey, eyes, mouth, extras, anim] = spec;
    const skin = SKINS[skinKey] || SKINS.yellow;
    let inner;
    if (anim === 'dance') {
      inner = DANCER(SKINS.yellow);
    } else {
      inner = `<g class="rxa-body"><circle cx="24" cy="24" r="17" fill="${skin[0]}" stroke="${skin[1]}" stroke-width="2"/><g class="rxa-eyes">${EYES[eyes]()}</g><g class="rxa-mouth">${MOUTHS[mouth]()}</g>${(extras.includes('blush') || !['shades', 'x', 'sad'].includes(eyes)) ? `<g class="rxa-cheek">${EXTRAS.blush()}</g>` : ''}</g>`;
    }
    const ex = extras.filter((x) => x !== 'blush').map((x) => EXTRAS[x]()).join('');
    return `<svg class="rxa rxa-${anim} rxa-m-${id.slice(3)}" viewBox="0 0 48 48" aria-hidden="true">${inner}${ex}</svg>`;
  }


  const CSS = `
.rxa-eyes,.rxa-mouth,.rxa-cheek{transform-box:fill-box;transform-origin:center}
@keyframes rxaBlink{0%,90%,100%{transform:scaleY(1)}95%{transform:scaleY(.08)}}
@keyframes rxaHa{0%,100%{transform:scale(1,.7)}50%{transform:scale(1.08,1.25)}}
@keyframes rxaQuiver{0%,100%{transform:translateY(0) scaleX(1)}25%{transform:translateY(1px) scaleX(.92)}75%{transform:translateY(-.8px) scaleX(1.06)}}
@keyframes rxaBeat{0%,100%{transform:scale(1)}20%{transform:scale(1.32)}40%{transform:scale(1)}60%{transform:scale(1.2)}}
@keyframes rxaPucker{0%,55%,100%{transform:scale(1)}70%{transform:scale(1.6)}85%{transform:scale(.9)}}
@keyframes rxaEyePop{0%,100%{transform:scale(1)}30%{transform:scale(1.28)}60%{transform:scale(.95)}}
@keyframes rxaGasp{0%,100%{transform:scale(1)}30%{transform:scale(1.35,1.2)}}
@keyframes rxaLook{0%,100%{transform:translateX(0)}25%{transform:translateX(-2px)}75%{transform:translateX(2px)}}
@keyframes rxaLookAway{0%,35%,100%{transform:translate(0,0)}50%,80%{transform:translate(-2.2px,1.8px)}}
@keyframes rxaBreath{0%,100%{transform:scale(.7)}50%{transform:scale(1.7)}}
@keyframes rxaSpinEyes{to{transform:rotate(360deg)}}
@keyframes rxaLick{0%,100%{transform:rotate(-9deg)}50%{transform:rotate(9deg)}}
@keyframes rxaGrit{0%,100%{transform:translateX(-.8px)}50%{transform:translateX(.8px)}}
@keyframes rxaCheek{0%,100%{opacity:.35;transform:scale(.9)}50%{opacity:1;transform:scale(1.25)}}
@keyframes rxaSmirk{0%,100%{transform:rotate(0)}50%{transform:rotate(-7deg)}}
@keyframes rxaStarEyes{0%,100%{transform:scale(1) rotate(0)}50%{transform:scale(1.25) rotate(18deg)}}
@keyframes rxaPuppy{0%,100%{transform:scale(1)}50%{transform:scale(1.14)}}
@keyframes rxaWide{0%,100%{transform:scaleX(1)}50%{transform:scaleX(1.18)}}
.rxa-m-laugh .rxa-mouth,.rxa-m-cheer .rxa-mouth{animation:rxaHa .28s ease-in-out infinite}
.rxa-m-tearjoy .rxa-mouth{animation:rxaHa .4s ease-in-out infinite}
.rxa-m-laugh .rxa-eyes,.rxa-m-tearjoy .rxa-eyes,.rxa-m-cheer .rxa-eyes{animation:rxaHa .28s ease-in-out infinite reverse}
.rxa-m-sob .rxa-mouth,.rxa-m-tearsrun .rxa-mouth{animation:rxaQuiver .18s linear infinite}
.rxa-m-sob .rxa-eyes,.rxa-m-confuse .rxa-eyes,.rxa-m-awkward .rxa-eyes,.rxa-m-smirk .rxa-eyes,.rxa-m-please .rxa-eyes{animation:rxaBlink 2.4s ease-in-out infinite}
.rxa-m-love .rxa-eyes{animation:rxaBeat .9s ease-in-out infinite}
.rxa-m-starry .rxa-eyes{animation:rxaStarEyes .8s ease-in-out infinite}
.rxa-m-kiss .rxa-mouth{animation:rxaPucker 1.3s ease-in-out infinite}
.rxa-m-shock .rxa-eyes{animation:rxaEyePop .7s ease-in-out infinite}
.rxa-m-shock .rxa-mouth{animation:rxaGasp .7s ease-in-out infinite}
.rxa-m-angry .rxa-mouth{animation:rxaGrit .1s linear infinite}
.rxa-m-angry .rxa-eyes{animation:rxaEyePop .5s ease-in-out infinite}
.rxa-m-confuse .rxa-eyes{animation:rxaLook 1.8s ease-in-out infinite}
.rxa-m-awkward .rxa-eyes{animation:rxaLook .9s ease-in-out infinite}
.rxa-m-sleepy .rxa-mouth{animation:rxaBreath 2s ease-in-out infinite}
.rxa-m-dizzy .rxa-eyes,.rxa-m-sick .rxa-eyes{animation:rxaSpinEyes 1.1s linear infinite}
.rxa-m-sick .rxa-mouth{animation:rxaQuiver .25s linear infinite}
.rxa-m-tongue .rxa-mouth{animation:rxaLick .45s ease-in-out infinite}
.rxa-m-shy .rxa-eyes{animation:rxaLookAway 2.6s ease-in-out infinite}
.rxa-m-shy .rxa-cheek,.rxa-m-love .rxa-cheek,.rxa-m-thanks .rxa-cheek,.rxa-m-kiss .rxa-cheek{animation:rxaCheek 1.2s ease-in-out infinite}
.rxa-m-smirk .rxa-mouth{animation:rxaSmirk 1.4s ease-in-out infinite}
.rxa-m-please .rxa-eyes{animation:rxaPuppy .8s ease-in-out infinite}
.rxa-m-music .rxa-mouth,.rxa-m-thanks .rxa-mouth,.rxa-m-wink .rxa-mouth,.rxa-m-cool .rxa-mouth{animation:rxaWide .6s ease-in-out infinite}
.rxa-m-kitty .rxa-eyes,.rxa-m-cutie .rxa-eyes,.rxa-m-bear .rxa-eyes{animation:rxaPuppy 1s ease-in-out infinite}
.rxa-m-kitty .rxa-mouth,.rxa-m-hug .rxa-mouth{animation:rxaWide .7s ease-in-out infinite}
.rxa-m-lovestruck .rxa-eyes{animation:rxaBeat .9s ease-in-out infinite}
.rxa-m-kitty .rxa-cheek,.rxa-m-bear .rxa-cheek,.rxa-m-cutie .rxa-cheek,.rxa-m-hug .rxa-cheek,.rxa-m-lovestruck .rxa-cheek,.rxa-m-angry .rxa-cheek{animation:rxaCheek 1.4s ease-in-out infinite}
@media (prefers-reduced-motion:reduce){.rxa *{animation-duration:2s !important}}
`;
  function injectCss() {
    if (typeof document === 'undefined' || document.getElementById('rxaPlusCss')) return;
    const st = document.createElement('style');
    st.id = 'rxaPlusCss';
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }
  injectCss();

  root.PartyReactionArt = {
    IDS,
    LABELS,
    svg(id) {
      const spec = SPECS.find((s) => s[0] === id);
      if (!spec) return '';
      if (!cache[id]) cache[id] = build(spec);
      return cache[id];
    }
  };
})(typeof window !== 'undefined' ? window : this);
