"use strict";
/* =====================================================================
   PARTY WALLPAPER ART (v1 · Task C)
   Six polished animated room wallpapers, drawn as ONE lightweight SVG layer each.
   - Only transform / opacity are animated (GPU friendly, no filters, no canvas, no libs).
   - Same ids as before, so every existing 7-day pass keeps working.
   - A room shows exactly one art layer (renderRoyalBackgroundSvg picks one id).
   - Pauses while the tab is hidden, and stops fully for prefers-reduced-motion (CSS).
   Pure string builders -> unit-testable in Node.
   ===================================================================== */
(function (global) {
  const IDS = ['anim_solar_eclipse', 'anim_aurora_peacock', 'anim_emperor_dragon',
    'anim_crimson_butterflies', 'anim_gojo_void', 'anim_anime_blade_flame'];

  const f1 = (n) => (Math.round(n * 10) / 10).toString();
  const wrap = (cls, inner, defs) =>
    `<div class="pwa-art ${cls}" aria-hidden="true"><svg viewBox="0 0 360 640" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" focusable="false">${defs ? `<defs>${defs}</defs>` : ''}${inner}</svg></div>`;
  /** deterministic 0..1 pseudo-random so the art never changes between renders */
  const rnd = (i, k) => { const x = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
  const motes = (n, color, k, yMin, yMax) => {
    let o = '';
    for (let i = 0; i < n; i++) {
      const x = 14 + rnd(i, k) * 332, y = yMin + rnd(i, k + 1) * (yMax - yMin), r = 1 + rnd(i, k + 2) * 2;
      o += `<circle class="pwa-mote" cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${color}" style="animation-duration:${f1(6 + rnd(i, k + 3) * 6)}s;animation-delay:-${f1(rnd(i, k + 4) * 9)}s"/>`;
    }
    return o;
  };

  function solar() {
    let rays = '';
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2, long = i % 2 ? 128 : 100;
      const x1 = 180 + Math.cos(a - 0.05) * 78, y1 = 200 + Math.sin(a - 0.05) * 78;
      const x2 = 180 + Math.cos(a + 0.05) * 78, y2 = 200 + Math.sin(a + 0.05) * 78;
      const x3 = 180 + Math.cos(a) * long, y3 = 200 + Math.sin(a) * long;
      rays += `<path d="M${f1(x1)} ${f1(y1)}L${f1(x3)} ${f1(y3)}L${f1(x2)} ${f1(y2)}Z"/>`;
    }
    const defs = '<radialGradient id="pwaSolG" cx="50%" cy="50%" r="50%"><stop offset="55%" stop-color="#facc15" stop-opacity=".9"/><stop offset="78%" stop-color="#f97316" stop-opacity=".35"/><stop offset="100%" stop-color="#ea580c" stop-opacity="0"/></radialGradient>';
    return wrap('pwa-solar',
      `<rect width="360" height="640" fill="#1a0803" opacity=".0"/>
       <circle class="pwa-corona" cx="180" cy="200" r="150" fill="url(#pwaSolG)"/>
       <g class="pwa-spin-slow" fill="#fde68a" opacity=".55">${rays}</g>
       <circle cx="180" cy="200" r="74" fill="#0b0405" stroke="#fbbf24" stroke-width="2.5"/>
       <circle class="pwa-ring" cx="180" cy="200" r="86" fill="none" stroke="#fde047" stroke-width="1.2" stroke-dasharray="3 9"/>
       ${motes(14, '#fde68a', 3, 60, 620)}`, defs);
  }

  function peacock() {
    const eye = (x, y, s, d) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="pwa-eye" style="animation-delay:-${d}s"><ellipse rx="26" ry="38" fill="#0f766e" opacity=".85"/><ellipse rx="19" ry="29" fill="#2dd4bf"/><ellipse rx="12" ry="19" fill="#4f46e5"/><ellipse rx="6" ry="10" fill="#fbbf24"/><ellipse rx="2.4" ry="4" fill="#0b1020"/></g></g>`;
    const defs = '<linearGradient id="pwaAurA" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2dd4bf" stop-opacity="0"/><stop offset=".5" stop-color="#2dd4bf" stop-opacity=".55"/><stop offset="1" stop-color="#6366f1" stop-opacity="0"/></linearGradient><linearGradient id="pwaAurB" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#818cf8" stop-opacity="0"/><stop offset=".5" stop-color="#a78bfa" stop-opacity=".5"/><stop offset="1" stop-color="#2dd4bf" stop-opacity="0"/></linearGradient>';
    return wrap('pwa-peacock',
      `<path class="pwa-ribbon r1" d="M-40 120 C 80 40, 200 200, 400 90 L400 190 C 220 300, 90 140, -40 230Z" fill="url(#pwaAurA)"/>
       <path class="pwa-ribbon r2" d="M-40 250 C 100 170, 230 330, 400 220 L400 300 C 230 410, 100 260, -40 340Z" fill="url(#pwaAurB)"/>
       <path class="pwa-ribbon r3" d="M-40 60 C 120 0, 240 90, 400 30 L400 80 C 240 150, 120 60, -40 120Z" fill="url(#pwaAurA)" opacity=".7"/>
       ${eye(70, 150, 1.0, 0)}${eye(290, 190, 0.9, 2)}${eye(180, 110, 1.15, 4)}${eye(40, 330, 0.7, 1)}${eye(320, 380, 0.75, 3)}
       ${motes(12, '#99f6e4', 7, 40, 600)}`, defs);
  }

  function dragon() {
    const body = 'M-20 520 C 60 420, 160 560, 200 440 S 330 300, 260 220 S 120 170, 170 110';
    const defs = '<linearGradient id="pwaDrG" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#b45309"/><stop offset=".5" stop-color="#fbbf24"/><stop offset="1" stop-color="#fde68a"/></linearGradient><radialGradient id="pwaDrSun" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#dc2626" stop-opacity=".55"/><stop offset="100%" stop-color="#dc2626" stop-opacity="0"/></radialGradient>';
    return wrap('pwa-dragon',
      `<circle class="pwa-corona" cx="200" cy="170" r="140" fill="url(#pwaDrSun)"/>
       <g class="pwa-float">
         <path class="pwa-drbody" d="${body}" fill="none" stroke="url(#pwaDrG)" stroke-width="16" stroke-linecap="round"/>
         <path class="pwa-drscale" d="${body}" fill="none" stroke="#7c2d12" stroke-width="16" stroke-linecap="butt" stroke-dasharray="2 13" opacity=".55"/>
         <path class="pwa-drflow" d="${body}" fill="none" stroke="#fff7d6" stroke-width="3" stroke-linecap="round" pathLength="412" stroke-dasharray="26 180"/>
         <g transform="translate(170 108) rotate(-28)">
           <path d="M0 0 L-6 -22 L8 -12 L26 -26 L22 -4 L44 4 L22 14 L10 24 L-4 14Z" fill="#fbbf24" stroke="#92400e" stroke-width="1.6" stroke-linejoin="round"/>
           <circle cx="14" cy="-2" r="3" fill="#7f1d1d"/><path d="M44 4 Q58 0 64 10 M44 4 Q56 12 62 24" fill="none" stroke="#fde68a" stroke-width="2" stroke-linecap="round"/>
         </g>
       </g>
       <path class="pwa-cloud c1" d="M20 300 q18 -22 40 -6 q20 -20 44 0 q24 -2 24 14 h-110z" fill="#fde68a" opacity=".16"/>
       <path class="pwa-cloud c2" d="M230 520 q18 -22 40 -6 q20 -20 44 0 q24 -2 24 14 h-110z" fill="#fde68a" opacity=".13"/>
       ${motes(16, '#fbbf24', 11, 80, 620)}`, defs);
  }

  function butterfly(x, y, s, i) {
    return `<g class="pwa-bfly" style="--bx:${x}px;--by:${y}px;--bs:${s};animation-duration:${f1(14 + i * 2.2)}s;animation-delay:-${f1(i * 3.1)}s">
      <g class="pwa-wing"><path d="M0 0 C -10 -22, -34 -20, -30 -2 C -28 10, -12 10, 0 2Z" fill="#fb7185"/><path d="M0 2 C -8 10, -22 22, -14 28 C -6 30, 0 14, 0 2Z" fill="#be123c"/><circle cx="-18" cy="-8" r="3.2" fill="#fecdd3" opacity=".8"/></g>
      <g class="pwa-wing r"><path d="M0 0 C 10 -22, 34 -20, 30 -2 C 28 10, 12 10, 0 2Z" fill="#fb7185"/><path d="M0 2 C 8 10, 22 22, 14 28 C 6 30, 0 14, 0 2Z" fill="#be123c"/><circle cx="18" cy="-8" r="3.2" fill="#fecdd3" opacity=".8"/></g>
      <rect x="-1.2" y="-6" width="2.4" height="22" rx="1.2" fill="#4c0519"/></g>`;
  }
  function butterflies() {
    const defs = '<radialGradient id="pwaBfG" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fb7185" stop-opacity=".4"/><stop offset="100%" stop-color="#e11d48" stop-opacity="0"/></radialGradient>';
    let petals = '';
    for (let i = 0; i < 9; i++) {
      petals += `<ellipse class="pwa-petal" cx="${f1(10 + rnd(i, 21) * 340)}" cy="-10" rx="3.2" ry="5.5" fill="#fda4af" style="animation-duration:${f1(9 + rnd(i, 22) * 7)}s;animation-delay:-${f1(rnd(i, 23) * 12)}s"/>`;
    }
    return wrap('pwa-bflies',
      `<ellipse class="pwa-corona" cx="180" cy="190" rx="170" ry="190" fill="url(#pwaBfG)"/>
       ${butterfly(70, 160, 1.15, 0)}${butterfly(280, 240, 0.9, 1)}${butterfly(120, 380, 1.0, 2)}${butterfly(250, 90, 0.7, 3)}${butterfly(200, 470, 0.8, 4)}
       ${petals}`, defs);
  }

  function gojo() {
    const defs = '<radialGradient id="pwaVoG" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#000" stop-opacity=".95"/><stop offset="45%" stop-color="#1e1b4b" stop-opacity=".8"/><stop offset="100%" stop-color="#4338ca" stop-opacity="0"/></radialGradient>';
    let stars = '';
    for (let i = 0; i < 22; i++) {
      stars += `<circle class="pwa-twinkle" cx="${f1(rnd(i, 31) * 360)}" cy="${f1(rnd(i, 32) * 560)}" r="${f1(0.8 + rnd(i, 33) * 1.6)}" fill="#c7d2fe" style="animation-delay:-${f1(rnd(i, 34) * 4)}s;animation-duration:${f1(2.5 + rnd(i, 35) * 3)}s"/>`;
    }
    return wrap('pwa-void',
      `${stars}
       <circle class="pwa-corona" cx="180" cy="220" r="170" fill="url(#pwaVoG)"/>
       <g class="pwa-spin-slow"><ellipse cx="180" cy="220" rx="140" ry="44" fill="none" stroke="#818cf8" stroke-width="3" stroke-dasharray="14 10" opacity=".8" transform="rotate(-18 180 220)"/></g>
       <g class="pwa-spin-rev"><ellipse cx="180" cy="220" rx="116" ry="34" fill="none" stroke="#38bdf8" stroke-width="2.2" stroke-dasharray="6 10" opacity=".8" transform="rotate(28 180 220)"/></g>
       <path class="pwa-inf" pathLength="400" d="M180 220 C 205 170, 266 170, 266 220 C 266 270, 205 270, 180 220 C 155 170, 94 170, 94 220 C 94 270, 155 270, 180 220Z" fill="none" stroke="#c7d2fe" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="90 110" opacity=".85"/>
       <circle cx="180" cy="220" r="46" fill="#000"/>
       <circle class="pwa-ring" cx="180" cy="220" r="48" fill="none" stroke="#e0e7ff" stroke-width="2" stroke-dasharray="60 20" opacity=".9"/>`, defs);
  }

  function blade() {
    const defs = '<linearGradient id="pwaBlG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#94a3b8"/><stop offset=".5" stop-color="#f8fafc"/><stop offset="1" stop-color="#64748b"/></linearGradient><radialGradient id="pwaFlG" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fbbf24" stop-opacity=".5"/><stop offset="60%" stop-color="#dc2626" stop-opacity=".2"/><stop offset="100%" stop-color="#dc2626" stop-opacity="0"/></radialGradient><linearGradient id="pwaSlG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>';
    const fp = 'M0 0 C -26 -30, -14 -62, -4 -96 C 6 -64, 28 -50, 18 -16 C 14 -4, 6 0, 0 0Z';
    const flame = (x, s, d) => `<g transform="translate(${x} 330) scale(${s})"><path class="pwa-flame" style="animation-delay:-${d}s" d="${fp}" fill="#f97316"/><g transform="scale(.55)"><path class="pwa-flame" style="animation-delay:-${f1(d + 0.4)}s" d="${fp}" fill="#fde047"/></g></g>`;
    return wrap('pwa-blade',
      `<circle class="pwa-corona" cx="180" cy="250" r="170" fill="url(#pwaFlG)"/>
       <g class="pwa-float"><g transform="translate(180 250) rotate(38)">
         <path d="M-7 -150 L7 -150 L11 40 L-11 40Z" fill="url(#pwaBlG)"/><path d="M-7 -150 L0 -166 L7 -150Z" fill="#f1f5f9"/>
         <rect x="-26" y="40" width="52" height="7" rx="3" fill="#fbbf24"/><rect x="-6" y="47" width="12" height="56" rx="4" fill="#7f1d1d"/><rect x="-7" y="100" width="14" height="6" rx="3" fill="#fbbf24"/>
       </g></g>
       ${flame(120, 1.1, 0)}${flame(180, 1.45, 0.7)}${flame(245, 1.0, 1.3)}
       <g transform="rotate(-24 0 150)"><rect class="pwa-slash" x="-120" y="150" width="120" height="3" fill="url(#pwaSlG)"/></g>
       ${motes(14, '#fdba74', 41, 120, 620)}`, defs);
  }

  const BUILDERS = {
    anim_solar_eclipse: solar,
    anim_aurora_peacock: peacock,
    anim_emperor_dragon: dragon,
    anim_crimson_butterflies: butterflies,
    anim_gojo_void: gojo,
    anim_anime_blade_flame: blade
  };

  function has(id) { return Object.prototype.hasOwnProperty.call(BUILDERS, id); }
  /** Returns the SVG layer html for a wallpaper id, or '' when the id has no art. */
  function render(id) { return has(id) ? BUILDERS[id]() : ''; }

  /* Pause every art animation while the tab is hidden (battery + no background CPU). */
  function bindVisibility() {
    if (typeof document === 'undefined' || global.__pwaVisBound) return;
    global.__pwaVisBound = true;
    const sync = () => document.documentElement.classList.toggle('pwa-tab-hidden', document.hidden);
    document.addEventListener('visibilitychange', sync);
    sync();
  }
  bindVisibility();

  global.PartyWallpaperArt = { IDS, has, render };
})(typeof window !== 'undefined' ? window : globalThis);
