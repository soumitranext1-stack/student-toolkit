  const SEVEN_DAY_WALLPAPERS = [
    {
      id: 'anim_crimson_butterflies',
      name: '🦋 Crimson Butterfly Glow',
      coinPrice: 750,
      durationDays: 7,
      animated: true,
      accent: '#fb7185'
    },
    {
      id: 'anim_gojo_void',
      name: '🌌 Gojo Void Vortex',
      coinPrice: 850,
      durationDays: 7,
      animated: true,
      accent: '#818cf8'
    },
    {
      id: 'anim_anime_blade_flame',
      name: '⚔️ Anime Blade & Flame',
      coinPrice: 1000,
      durationDays: 7,
      animated: true,
      accent: '#f59e0b'
    }
  ];

  function getWallpaperPassRemainingMs(passExpiresMap, wpId, nowMs) {
    const wp = SEVEN_DAY_WALLPAPERS.find((w) => w.id === wpId);
    if (!wp) return Infinity;
    const map = passExpiresMap && typeof passExpiresMap === 'object' ? passExpiresMap : {};
    const exp = Number(map[wpId] || 0);
    return Math.max(0, exp - Number(nowMs || Date.now()));
  }

  function isSevenDayWallpaperActive(passExpiresMap, wpId, nowMs) {
    const wp = SEVEN_DAY_WALLPAPERS.find((w) => w.id === wpId);
    if (!wp) return true;
    return getWallpaperPassRemainingMs(passExpiresMap, wpId, nowMs) > 0;
  }

  function grantSevenDayWallpaperExpiry(passExpiresMap, wpId, nowMs) {
    const wp = SEVEN_DAY_WALLPAPERS.find((w) => w.id === wpId) || { durationDays: 7 };
    const days = Number(wp.durationDays || 7);
    const baseNow = Number(nowMs || Date.now());
    const map = passExpiresMap && typeof passExpiresMap === 'object' ? passExpiresMap : {};
    return { ...map, [wpId]: baseNow + days * 24 * 60 * 60 * 1000 };
  }
