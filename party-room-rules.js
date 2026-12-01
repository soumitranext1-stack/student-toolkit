"use strict";
(function (global) {
  const DEFAULT_STALE_MS = 28000;
  const BOT_UID_RE = /^(bot_|demo_|fake_)/i;
  const ADVANCED_ROOM_COST = 2000;
  const MAX_ROOM_ADMINS = 3;
  const LOBBY_CATEGORIES = ['All', 'Friends', 'Music', 'Video', 'Game', 'Chats'];
  const ROOM_TAGS = ['Friends', 'Music', 'Game', 'Chats'];

  const DEFAULT_ROOM_RULES = 'Be respectful on mic · Keep chat friendly & spam-free · Follow Room Owner & Admin guidelines.';

  const ROOM_THEMES = [
    {
      id: 'default',
      name: 'Default',
      desc: 'Balanced twilight indigo studio with crisp tinted cards.',
      swatch: 'linear-gradient(145deg, #1b2540 0%, #26355c 52%, #192238 100%)',
      accent: '#60a5fa'
    },
    {
      id: 'dark',
      name: 'Dark',
      desc: 'Sleek midnight slate surface for focused night sessions.',
      swatch: 'linear-gradient(145deg, #0b101b 0%, #131c2e 52%, #090d16 100%)',
      accent: '#818cf8'
    },
    {
      id: 'light',
      name: 'Light',
      desc: 'Soft sky-lavender daylight tint with crisp ink contrast.',
      swatch: 'linear-gradient(145deg, #d7e7fb 0%, #e6edfc 52%, #dbe5f8 100%)',
      accent: '#2563eb'
    },
    {
      id: 'gradient',
      name: 'Gradient',
      desc: 'Luminous violet-aurora gradient with rich atmospheric depth.',
      swatch: 'linear-gradient(145deg, #312e81 0%, #5b21b6 48%, #0f4c81 100%)',
      accent: '#c084fc'
    }
  ];

  function normalizeRoomTheme(raw) {
    const k = String(raw || '').trim().toLowerCase();
    if (k === 'dark' || k === 'light' || k === 'gradient' || k === 'default') return k;
    return 'default';
  }

  const ROOM_BACKGROUNDS = [
    {
      id: 'club',
      name: 'Club',
      minLevel: 1,
      ownedUnlock: true,
      category: 'Featured',
      accent: '#60a5fa',
      desc: 'Refined twilight lounge with sapphire & indigo ambient depth.',
      css: 'radial-gradient(ellipse 90% 48% at 50% -6%, rgba(59, 130, 246, .28), transparent 62%), radial-gradient(circle at 88% 82%, rgba(99, 102, 241, .22), transparent 52%), linear-gradient(172deg, #151e34 0%, #1d2946 48%, #141c2f 100%)',
      lightCss: 'radial-gradient(ellipse 90% 48% at 50% -6%, rgba(56, 189, 248, .32), transparent 62%), radial-gradient(circle at 88% 82%, rgba(99, 102, 241, .2), transparent 50%), linear-gradient(172deg, #d8e9fc 0%, #e5effd 48%, #dce6f8 100%)'
    },
    {
      id: 'diamonden_party',
      name: 'Diamonden Party',
      minLevel: 2,
      ownedUnlock: true,
      category: 'Featured',
      accent: '#f59e0b',
      desc: 'Champagne-gold & crystal gala lounge with warm radiance.',
      css: 'radial-gradient(ellipse 86% 46% at 50% -4%, rgba(245, 158, 11, .24), transparent 60%), radial-gradient(circle at 16% 36%, rgba(56, 189, 248, .18), transparent 46%), radial-gradient(circle at 86% 68%, rgba(251, 191, 36, .16), transparent 48%), linear-gradient(170deg, #1b1c2d 0%, #24223a 50%, #161827 100%)',
      lightCss: 'radial-gradient(ellipse 86% 46% at 50% -4%, rgba(251, 191, 36, .34), transparent 60%), radial-gradient(circle at 16% 36%, rgba(125, 211, 252, .26), transparent 46%), linear-gradient(170deg, #f9eed4 0%, #f4ebd8 50%, #e6edf9 100%)'
    },
    {
      id: 'stars_world',
      name: 'Stars of a different world',
      minLevel: 3,
      ownedUnlock: true,
      category: 'Featured',
      accent: '#a78bfa',
      desc: 'Cosmic indigo starfield with delicate aurora shimmer.',
      css: 'radial-gradient(2px 2px at 18% 22%, rgba(224, 231, 255, .72), transparent 60%), radial-gradient(2px 2px at 78% 16%, rgba(196, 181, 253, .76), transparent 60%), radial-gradient(1.8px 1.8px at 62% 38%, rgba(125, 211, 252, .68), transparent 60%), radial-gradient(ellipse 92% 48% at 50% 0%, rgba(129, 140, 248, .3), transparent 62%), radial-gradient(circle at 82% 76%, rgba(192, 132, 252, .22), transparent 50%), linear-gradient(172deg, #151738 0%, #201f4d 52%, #131630 100%)',
      lightCss: 'radial-gradient(2px 2px at 18% 22%, rgba(99, 102, 241, .5), transparent 60%), radial-gradient(2px 2px at 78% 16%, rgba(139, 92, 246, .52), transparent 60%), radial-gradient(ellipse 92% 48% at 50% 0%, rgba(129, 140, 248, .32), transparent 62%), linear-gradient(172deg, #dfe4fd 0%, #eae5fe 52%, #dce5fa 100%)'
    },
    {
      id: 'future_city',
      name: 'Future City',
      minLevel: 4,
      ownedUnlock: true,
      category: 'Featured',
      accent: '#38bdf8',
      desc: 'Sleek architectural skyline with crisp cyan-emerald horizons.',
      css: 'radial-gradient(ellipse 88% 44% at 50% -4%, rgba(14, 165, 233, .28), transparent 60%), radial-gradient(circle at 18% 78%, rgba(45, 212, 191, .2), transparent 48%), linear-gradient(180deg, rgba(148, 163, 184, .06) 1px, transparent 1px) 0 0 / 100% 34px, linear-gradient(172deg, #102033 0%, #152b42 52%, #0f1c2e 100%)',
      lightCss: 'radial-gradient(ellipse 88% 44% at 50% -4%, rgba(14, 165, 233, .32), transparent 60%), radial-gradient(circle at 18% 78%, rgba(45, 212, 191, .24), transparent 48%), linear-gradient(172deg, #d4f0fa 0%, #dfeefc 52%, #d9e9f7 100%)'
    },
    {
      id: 'custom',
      name: 'Custom background',
      minLevel: 5,
      ownedUnlock: true,
      category: 'Custom',
      accent: '#94a3b8',
      desc: 'Upload an image or paste an HTTPS backdrop URL with auto readability veil.',
      css: 'radial-gradient(ellipse 85% 44% at 50% 0%, rgba(100, 116, 139, .26), transparent 60%), linear-gradient(172deg, #161f33 0%, #1d2840 54%, #131b2c 100%)',
      lightCss: 'radial-gradient(ellipse 85% 44% at 50% 0%, rgba(100, 116, 139, .24), transparent 60%), linear-gradient(172deg, #dde6f4 0%, #e5ecf7 54%, #d8e2f2 100%)'
    },
    {
      id: 'stage',
      name: 'Sunlit Stage',
      minLevel: 1,
      ownedUnlock: true,
      category: 'Classic',
      accent: '#f59e0b',
      desc: 'Warm amber spotlight lounge with balanced depth.',
      css: 'radial-gradient(ellipse 84% 44% at 50% 0%, rgba(245, 158, 11, .24), transparent 60%), linear-gradient(172deg, #211d2b 0%, #292438 52%, #181726 100%)',
      lightCss: 'radial-gradient(ellipse 84% 44% at 50% 0%, rgba(245, 158, 11, .28), transparent 60%), linear-gradient(172deg, #faeed7 0%, #f4eadc 52%, #e6eaf6 100%)'
    },
    {
      id: 'grid',
      name: 'Sky Studio',
      minLevel: 1,
      ownedUnlock: true,
      category: 'Classic',
      accent: '#38bdf8',
      desc: 'Crisp glacier-blue studio with serene atmospheric sheen.',
      css: 'radial-gradient(ellipse 84% 44% at 50% 0%, rgba(56, 189, 248, .26), transparent 60%), linear-gradient(172deg, #142238 0%, #1b2e4a 54%, #121e32 100%)',
      lightCss: 'radial-gradient(ellipse 84% 44% at 50% 0%, rgba(56, 189, 248, .3), transparent 60%), linear-gradient(172deg, #d7ecfc 0%, #e3effc 54%, #dce7f7 100%)'
    },
    {
      id: 'neon',
      name: 'Lilac Breeze',
      minLevel: 1,
      ownedUnlock: true,
      category: 'Classic',
      accent: '#a855f7',
      desc: 'Velvet lavender twilight atmosphere for relaxed voice chats.',
      css: 'radial-gradient(ellipse 84% 44% at 24% 4%, rgba(168, 85, 247, .28), transparent 60%), linear-gradient(170deg, #1d1838 0%, #271f4a 52%, #16152e 100%)',
      lightCss: 'radial-gradient(ellipse 84% 44% at 24% 4%, rgba(167, 139, 250, .32), transparent 60%), linear-gradient(170deg, #e7dffd 0%, #eee7fe 52%, #e0e5f9 100%)'
    },
    {
      id: 'royal',
      name: 'Mint Blossom',
      minLevel: 1,
      ownedUnlock: true,
      category: 'Classic',
      accent: '#34d399',
      desc: 'Deep emerald-jade lounge with crisp botanical highlights.',
      css: 'radial-gradient(ellipse 84% 44% at 50% 4%, rgba(52, 211, 153, .24), transparent 60%), linear-gradient(170deg, #11262c 0%, #16333a 52%, #102029 100%)',
      lightCss: 'radial-gradient(ellipse 84% 44% at 50% 4%, rgba(52, 211, 153, .3), transparent 60%), linear-gradient(170deg, #d6f5e8 0%, #e2f6ee 52%, #dcebf2 100%)'
    }
  ];

  const SEVEN_DAY_ROOM_WALLPAPERS = [
    {
      id: 'anim_crimson_butterflies',
      name: '🦋 Crimson Butterfly Glow',
      minLevel: 1,
      coinPrice: 750,
      durationDays: 7,
      animated: true,
      ownedUnlock: true,
      category: '7d Pass',
      accent: '#fb7185',
      desc: 'Floating crimson butterflies & soft petal glow · 7-day pass.',
      css: 'radial-gradient(ellipse at 50% 22%, rgba(251, 113, 133, .36), rgba(225, 29, 72, .22) 45%, transparent 72%), linear-gradient(170deg, #2a0916 0%, #3d1122 50%, #0d060b 100%)',
      lightCss: 'radial-gradient(ellipse at 50% 22%, rgba(251, 113, 133, .34), transparent 65%), linear-gradient(170deg, #ffe4e6 0%, #fecdd3 52%, #fce7f3 100%)'
    },
    {
      id: 'anim_gojo_void',
      name: '🌌 Gojo Void Vortex',
      minLevel: 1,
      coinPrice: 850,
      durationDays: 7,
      animated: true,
      ownedUnlock: true,
      category: '7d Pass',
      accent: '#818cf8',
      desc: 'Infinite void aura ring & star sparks · 7-day pass.',
      css: 'radial-gradient(circle at 50% 34%, rgba(129, 140, 248, .38), rgba(30, 27, 75, .28) 46%, transparent 74%), linear-gradient(175deg, #1e1b4b 0%, #0f172a 52%, #050711 100%)',
      lightCss: 'radial-gradient(circle at 50% 34%, rgba(129, 140, 248, .32), transparent 65%), linear-gradient(175deg, #e0e7ff 0%, #c7d2fe 52%, #dbeafe 100%)'
    },
    {
      id: 'anim_anime_blade_flame',
      name: '⚔️ Anime Blade & Flame',
      minLevel: 1,
      coinPrice: 1000,
      durationDays: 7,
      animated: true,
      ownedUnlock: true,
      category: '7d Pass',
      accent: '#f59e0b',
      desc: 'Blazing flame core & ember sparks · 7-day pass.',
      css: 'radial-gradient(circle at 50% 28%, rgba(245, 158, 11, .4), rgba(220, 38, 38, .24) 48%, transparent 74%), linear-gradient(175deg, #291108 0%, #171226 52%, #06070d 100%)',
      lightCss: 'radial-gradient(circle at 50% 28%, rgba(245, 158, 11, .34), transparent 65%), linear-gradient(175deg, #fef3c7 0%, #fde68a 52%, #fed7aa 100%)'
    }
  ];

  const ALL_ROOM_BACKGROUNDS = [...SEVEN_DAY_ROOM_WALLPAPERS, ...ROOM_BACKGROUNDS];

  function getSevenDayPassRemainingMs(passMap, bgId, nowMs) {
    const wp = SEVEN_DAY_ROOM_WALLPAPERS.find((w) => w.id === bgId);
    if (!wp) return Infinity;
    const map = passMap && typeof passMap === 'object' ? passMap : {};
    return Math.max(0, Number(map[bgId] || 0) - Number(nowMs || Date.now()));
  }

  function isSevenDayPassActive(passMap, bgId, nowMs) {
    const wp = SEVEN_DAY_ROOM_WALLPAPERS.find((w) => w.id === bgId);
    if (!wp) return true;
    return getSevenDayPassRemainingMs(passMap, bgId, nowMs) > 0;
  }

  function grantSevenDayPass(passMap, bgId, nowMs) {
    const wp = SEVEN_DAY_ROOM_WALLPAPERS.find((w) => w.id === bgId) || { durationDays: 7 };
    const days = Number(wp.durationDays || 7);
    const map = passMap && typeof passMap === 'object' ? passMap : {};
    return { ...map, [bgId]: Number(nowMs || Date.now()) + days * 24 * 60 * 60 * 1000 };
  }
