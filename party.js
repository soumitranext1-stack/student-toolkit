"use strict";
/* =====================================================================
   FULL-SCREEN VOICE / PARTY ROOMS (v36)
   - Seat-Order Auto Host Transfer when current Owner disconnects/leaves
   - Auto Room Leave on exit/tab-close/timeout + Empty Room Auto-Close
   - Floating VR Icon Mode on Back + Clear Game Launch Guard Modal
   - YouTube Watch-Together Play/Pause/Seek + Ad Delay Auto-Snap & Status
   - Race-Free VR Chat & Floating Emoji Reactions Live Sync
   ===================================================================== */

const PARTY_MODES_META = {
  normal: { id: 'normal', name: 'Normal', badge: 'Voice', desc: 'Owner stage + mic seats & listener slots.' },
  acquaint: { id: 'acquaint', name: 'Acquaint', badge: 'Acquaint', desc: 'Spotlight pair + quick icebreaker prompts.' },
  auction: { id: 'auction', name: 'Auction', badge: 'Auction', desc: 'Spotlight stage, bidding tiers & TOP gifter.' },
  video: { id: 'video', name: 'Video', badge: 'Watch', desc: 'Synced YouTube watch-together stage + seats.' },
  games: { id: 'games', name: 'Games', badge: 'Games', desc: 'In-room party mini-games & Arena launches.' }
};

/* ===== Developer-added Room Background Assets (no coding needed) =====
   Developer adds name + price + image from the shop modal. Stored in Firestore
   collection "party_bg_assets" (shared with everyone) + localStorage cache. */
const PARTY_DEV_BG_STORAGE_KEY = 'sg_party_dev_bg_assets_v1';
const PARTY_DEV_BG_COLLECTION = 'party_bg_assets';
const PARTY_PASS_DAYS = 7;

function partyIsDev() {
  try {
    return typeof isDevSession === 'function' ? !!isDevSession() : (typeof devMode !== 'undefined' && !!devMode);
  } catch { return false; }
}

window.partyIsDev = partyIsDev;

function sanitizeDevBgImage(raw) {
  const s = String(raw || '').trim();
  if (!s || s.length > 260000) return '';
  if (/[\r\n"<>()\\]/.test(s)) return '';
  if (/^https:\/\/[^\s]+$/i.test(s)) return s;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(s)) return s;
  return '';
}

const PARTY_DEV_FX = ['none', 'snow', 'sakura', 'sparkle', 'hearts', 'stars', 'bubbles'];
const PARTY_DEV_FX_LABEL = { none: 'No effect', snow: '❄️ Snow', sakura: '🌸 Sakura petals', sparkle: '✨ Sparkles', hearts: '💗 Floating hearts', stars: '⭐ Twinkle stars', bubbles: '🫧 Bubbles' };
const PARTY_DEV_MAX_DAYS = 7;
const PARTY_DAY_MS = 86400000;

/* Every developer-added item (wallpaper or room DP) lives at most 7 days.
   Dev can re-add / patch again whenever more time is wanted. */
function devAssetExpiresAt(a) {
  const created = Number(a && a.createdAt) || 0;
  if (!created) return 0;
  const days = Math.max(1, Math.min(PARTY_DEV_MAX_DAYS, Math.round(Number(a && a.days) || PARTY_DEV_MAX_DAYS)));
  return created + days * PARTY_DAY_MS;
}
function isDevAssetExpired(a, nowMs) {
  const exp = devAssetExpiresAt(a);
  return exp > 0 && exp <= Number(nowMs || Date.now());
}
function devAssetDaysLeft(a, nowMs) {
  const exp = devAssetExpiresAt(a);
  if (!exp) return PARTY_DEV_MAX_DAYS;
  return Math.max(0, Math.ceil((exp - Number(nowMs || Date.now())) / PARTY_DAY_MS));
}
function devDpAssetToCover(a) {
  if (!a || a.kind !== 'dp' || isDevAssetExpired(a)) return null;
  const img = sanitizeDevBgImage(a.imageUrl);
  const id = String(a.id || '').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 40);
  if (!id || !img) return null;
  return { id, cover: { name: String(a.name || 'New DP').slice(0, 24), bg: `url("${img}") center / cover no-repeat`, glyph: '', devAsset: true, imageUrl: img, daysLeft: devAssetDaysLeft(a) } };
}

function devBgAssetToMeta(a) {
  if (a && (a.kind === 'dp' || a.kind === 'vbg')) return null;
  if (isDevAssetExpired(a)) return null;
  const fx = PARTY_DEV_FX.includes(a && a.fx) ? a.fx : 'none';
  const img = sanitizeDevBgImage(a && a.imageUrl);
  const id = String((a && a.id) || '').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 40);
  if (!id || !img) return null;
  const price = Math.max(0, Math.min(1000000, Math.round(Number(a.coinPrice || 0))));
  return {
    id,
    name: String(a.name || 'New Background').slice(0, 28),
    minLevel: 1,
    coinPrice: price,
    durationDays: price > 0 ? PARTY_PASS_DAYS : 0,
    animated: fx !== 'none',
    fx,
    daysLeft: devAssetDaysLeft(a),
    specialShop: true,
    devAsset: true,
    imageUrl: img,
    ownedUnlock: false,
    category: 'Coin Shop',
    accent: String(a.accent || '#fbbf24'),
    css: `linear-gradient(180deg, rgba(8, 10, 20, .28) 0%, rgba(8, 10, 20, .5) 100%), url("${img}") center / cover no-repeat`
  };
}

/* ===== Developer-added LIVE VIDEO wallpapers (max 7 days, Developer only) =====
   Stored in the same shared collection as other dev assets (kind: 'vbg') and registered
   into PartyRoomRules.ROOM_BACKGROUNDS so buy / apply / 7-day pass all work unchanged. */
function sanitizeDevVideoUrl(raw) {
  const s = String(raw || '').trim();
  if (!s || s.length > 1200) return '';
  if (/[\r\n"'<>()\\\s]/.test(s)) return '';
  return /^https:\/\/[^\s]+\.(mp4|webm|m4v)(\?[^\s]*)?$/i.test(s) ? s : '';
}

function devVideoAssetToBackground(a) {
  if (!a || a.kind !== 'vbg' || isDevAssetExpired(a)) return null;
  const video = sanitizeDevVideoUrl(a.videoUrl);
  const poster = sanitizeDevBgImage(a.imageUrl);
  const id = String(a.id || '').replace(/[^a-zA-Z0-9_]/g, '').slice(0, 40);
  if (!id || !video || !poster) return null;
  const price = Math.max(0, Math.min(1000000, Math.round(Number(a.coinPrice || 0))));
  const scrim = 'linear-gradient(180deg, rgba(8, 10, 20, .28) 0%, rgba(8, 10, 20, .5) 100%)';
  const css = `${scrim}, url("${poster}") center / cover no-repeat`;
  return {
    id,
    name: String(a.name || 'Live Wallpaper').slice(0, 28),
    type: 'video',
    price,
    minLevel: 1,
    ownedUnlock: false,
    category: 'Live Video',
    accent: String(a.accent || '#fbbf24'),
    desc: `Dev drop · ${devAssetDaysLeft(a)}d left in shop`,
    videoSrc: video,
    poster,
    css,
    lightCss: css,
    devAsset: true
  };
}

function registerDevVideoWallpaper(a) {
  const rules = window.PartyRoomRules;
  const list = rules && Array.isArray(rules.ROOM_BACKGROUNDS) ? rules.ROOM_BACKGROUNDS : null;
  const bg = devVideoAssetToBackground(a);
  if (!list || !bg) return false;
  const i = list.findIndex((b) => b && b.id === bg.id);
  if (i >= 0) list[i] = bg; else list.push(bg);
  return true;
}

function unregisterDevVideoWallpaper(id) {
  const rules = window.PartyRoomRules;
  const list = rules && Array.isArray(rules.ROOM_BACKGROUNDS) ? rules.ROOM_BACKGROUNDS : null;
  if (!list) return false;
  const i = list.findIndex((b) => b && b.id === id && b.devAsset);
  if (i < 0) return false;
  list.splice(i, 1);
  return true;
}

function pruneExpiredDevVideoWallpapers() {
  const rules = window.PartyRoomRules;
  const list = rules && Array.isArray(rules.ROOM_BACKGROUNDS) ? rules.ROOM_BACKGROUNDS : [];
  const live = new Map(readLocalDevBgAssets().filter((a) => a && a.kind === 'vbg').map((a) => [String(a.id), a]));
  list.slice().forEach((b) => {
    if (b && b.devAsset && (!live.has(b.id) || isDevAssetExpired(live.get(b.id)))) unregisterDevVideoWallpaper(b.id);
  });
}

function deleteDevVideoWallpaper(id) {
  if (!partyIsDev()) return false;
  unregisterDevVideoWallpaper(id);
  writeLocalDevBgAssets(readLocalDevBgAssets().filter((a) => a.id !== id));
  if (typeof F !== 'undefined' && F && typeof db !== 'undefined') {
    Promise.resolve(F.deleteDoc(F.doc(db, PARTY_DEV_BG_COLLECTION, id))).catch(() => toast('Cloud delete blocked (check Firestore rules)'));
  }
  return true;
}
window.partyDeleteDevVideoWallpaper = deleteDevVideoWallpaper;

function readLocalDevBgAssets() {
  try {
    const raw = JSON.parse(localStorage.getItem(PARTY_DEV_BG_STORAGE_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch { return []; }
}

function writeLocalDevBgAssets(list) {
  try { localStorage.setItem(PARTY_DEV_BG_STORAGE_KEY, JSON.stringify(list)); } catch {}
}

readLocalDevBgAssets().forEach((a) => { if (a && a.kind === 'vbg') registerDevVideoWallpaper(a); });

const PARTY_BG_META = (() => {
  const baseList = (typeof window !== 'undefined' && window.PartyRoomRules && Array.isArray(window.PartyRoomRules.ROOM_BACKGROUNDS))
    ? window.PartyRoomRules.ROOM_BACKGROUNDS
    : [];
  const shopWallpapers = [
    {
      id: 'anim_solar_eclipse',
      name: '✦ Solar Crown Eclipse',
      minLevel: 1,
      coinPrice: 500,
      animated: true,
      specialShop: true,
      ownedUnlock: false,
      category: 'Coin Shop',
      accent: '#facc15',
      css: 'radial-gradient(circle at 50% 24%, rgba(250, 204, 21, .38), rgba(234, 88, 12, .2) 44%, transparent 72%), linear-gradient(170deg, #290e06 0%, #3d150a 48%, #0d0708 100%)'
    },
    {
      id: 'anim_aurora_peacock',
      name: '✦ Aurora Peacock Royale',
      minLevel: 1,
      coinPrice: 900,
      animated: true,
      specialShop: true,
      ownedUnlock: false,
      category: 'Coin Shop',
      accent: '#2dd4bf',
      css: 'radial-gradient(circle at 50% 22%, rgba(45, 212, 191, .34), rgba(99, 102, 241, .24) 46%, transparent 72%), linear-gradient(170deg, #07222b 0%, #111c42 50%, #060a14 100%)'
    },
    {
      id: 'anim_emperor_dragon',
      name: '✦ Emperor Gold Dragon',
      minLevel: 1,
      coinPrice: 1500,
      animated: true,
      specialShop: true,
      ownedUnlock: false,
      category: 'Coin Shop',
      accent: '#fbbf24',
      css: 'radial-gradient(circle at 50% 22%, rgba(251, 191, 36, .42), rgba(220, 38, 38, .22) 46%, transparent 72%), linear-gradient(170deg, #2b0a12 0%, #3d1609 50%, #09060c 100%)'
    },
    {
      id: 'anim_crimson_butterflies',
      name: '🦋 Crimson Butterfly Glow',
      minLevel: 1,
      coinPrice: 750,
      durationDays: 7,
      animated: true,
      specialShop: true,
      artType: 'crimson_butterflies',
      ownedUnlock: false,
      category: 'Coin Shop',
      accent: '#fb7185',
      css: 'radial-gradient(ellipse at 50% 22%, rgba(251, 113, 133, .34), rgba(225, 29, 72, .2) 45%, transparent 72%), linear-gradient(170deg, #2a0916 0%, #3d1122 50%, #0d060b 100%)'
    },
    {
      id: 'anim_gojo_void',
      name: '🌌 Gojo Void Vortex',
      minLevel: 1,
      coinPrice: 850,
      durationDays: 7,
      animated: true,
      specialShop: true,
      artType: 'gojo_void',
      ownedUnlock: false,
      category: 'Coin Shop',
      accent: '#818cf8',
      css: 'radial-gradient(circle at 50% 34%, rgba(129, 140, 248, .36), rgba(30, 27, 75, .28) 46%, transparent 74%), linear-gradient(175deg, #1e1b4b 0%, #0f172a 52%, #050711 100%)'
    },
    {
      id: 'anim_anime_blade_flame',
      name: '⚔️ Anime Blade & Flame',
      minLevel: 1,
      coinPrice: 1000,
      durationDays: 7,
      animated: true,
      specialShop: true,
      artType: 'anime_blade_flame',
      ownedUnlock: false,
      category: 'Coin Shop',
      accent: '#f59e0b',
      css: 'radial-gradient(circle at 50% 28%, rgba(245, 158, 11, .38), rgba(220, 38, 38, .22) 48%, transparent 74%), linear-gradient(175deg, #291108 0%, #171226 52%, #06070d 100%)'
    }
  ];

  const map = {};
  baseList.forEach((b) => {
    if (b && b.id) map[b.id] = { ...b, coinPrice: Number(b.coinPrice || 0), durationDays: Number(b.durationDays || 0) };
  });
  shopWallpapers.forEach((sw) => {
    map[sw.id] = { ...(map[sw.id] || {}), ...sw };
  });
  readLocalDevBgAssets().forEach((a) => {
    const meta = devBgAssetToMeta(a);
    if (meta) map[meta.id] = meta;
  });
  // RULE: nothing paid is permanent — every priced background is a 7-day pass only.
  Object.values(map).forEach((m) => {
    if (m && Number(m.coinPrice || 0) > 0) m.durationDays = PARTY_PASS_DAYS;
  });
  return map;
})();

let _devBgCloudSyncing = false;
async function syncDevBgAssetsFromCloud(force) {
  if (_devBgCloudSyncing) return false;
  if (typeof F === 'undefined' || !F || typeof db === 'undefined' || !db) return false;
  _devBgCloudSyncing = true;
  let changed = false;
  try {
    const snap = await F.getDocs(F.collection(db, PARTY_DEV_BG_COLLECTION));
    const cloudAll = [];
    snap.forEach((d) => { const v = d.data(); if (v && v.id) cloudAll.push(v); });
    // expired (older than 7 days) items vanish for everyone; developer session also cleans the cloud docs
    const cloud = cloudAll.filter((a) => !isDevAssetExpired(a));
    if (partyIsDev()) {
      cloudAll.filter((a) => isDevAssetExpired(a)).forEach((a) => {
        try { Promise.resolve(F.deleteDoc(F.doc(db, PARTY_DEV_BG_COLLECTION, a.id))).catch(() => {}); } catch {}
      });
    }
    const cloudIds = new Set(cloud.map((a) => a.id));
    Object.keys(PARTY_BG_META).forEach((k) => {
      if (PARTY_BG_META[k] && PARTY_BG_META[k].devAsset && !cloudIds.has(k)) { delete PARTY_BG_META[k]; changed = true; }
    });
    if (typeof PARTY_COVERS !== 'undefined') {
      Object.keys(PARTY_COVERS).forEach((k) => {
        if (PARTY_COVERS[k] && PARTY_COVERS[k].devAsset && !cloudIds.has(k)) { delete PARTY_COVERS[k]; changed = true; }
      });
    }
    // Live video wallpapers: add new, drop deleted/expired
    const cloudVbgIds = new Set(cloud.filter((a) => a.kind === 'vbg').map((a) => a.id));
    const rulesList = (window.PartyRoomRules && Array.isArray(window.PartyRoomRules.ROOM_BACKGROUNDS)) ? window.PartyRoomRules.ROOM_BACKGROUNDS : [];
    rulesList.slice().forEach((b) => {
      if (b && b.devAsset && !cloudVbgIds.has(b.id)) { unregisterDevVideoWallpaper(b.id); changed = true; }
    });
    cloud.forEach((a) => {
      if (a.kind === 'vbg') {
        const had = rulesList.some((b) => b && b.id === a.id);
        if (registerDevVideoWallpaper(a) && !had) changed = true;
        return;
      }
      if (a.kind === 'dp') {
        const dp = devDpAssetToCover(a);
        if (dp && typeof PARTY_COVERS !== 'undefined') {
          if (!PARTY_COVERS[dp.id]) changed = true;
          PARTY_COVERS[dp.id] = dp.cover;
        }
        return;
      }
      const meta = devBgAssetToMeta(a);
      if (!meta) return;
      if (!PARTY_BG_META[meta.id]) changed = true;
      PARTY_BG_META[meta.id] = meta;
    });
    writeLocalDevBgAssets(cloud);
  } catch (err) {
    /* Firestore rules may block read — local cache still works */
  }
  _devBgCloudSyncing = false;
  if (changed) {
    const root = document.getElementById('partyFsRoot');
    if (root) { root.dataset.lastBackdrop = ''; root.dataset.lastBgArtId = ''; }
    if (typeof renderFullScreenPartyRoom === 'function' && typeof activePartyRoomId !== 'undefined' && activePartyRoomId) {
      try { renderFullScreenPartyRoom(); } catch {}
    }
  }
  return changed;
}
setTimeout(() => { syncDevBgAssetsFromCloud(); }, 2500);
setInterval(() => { try { pruneExpiredDevVideoWallpapers(); } catch {} }, 600000);

function getRoomEffectiveBgId(rm) {
  const id = rm && rm.background;
  const meta = id && PARTY_BG_META[id];
  if (!meta) return 'club';
  if (meta.durationDays && Number(rm.backgroundExpiresAt || 0) > 0 && Number(rm.backgroundExpiresAt) <= Date.now()) return 'club';
  return id;
}

const ROYAL_BG_SHOP_STORAGE_KEY = 'sg_vr_owned_royal_bgs_v1';
const WALLPAPER_PASS_STORAGE_KEY = 'sg_vr_wallpaper_passes_v1';

function getWallpaperPassExpiryMap() {
  let stored = {};
  try {
    const raw = JSON.parse(localStorage.getItem(WALLPAPER_PASS_STORAGE_KEY) || '{}');
    if (raw && typeof raw === 'object') stored = raw;
  } catch {}
  const fromMe = (typeof me !== 'undefined' && me && me.wallpaperPassExpires && typeof me.wallpaperPassExpires === 'object')
    ? me.wallpaperPassExpires
    : {};
  return { ...stored, ...fromMe };
}

function getWallpaperPassRemainingMs(bgId, nowMs = Date.now()) {
  const meta = PARTY_BG_META[bgId];
  if (!meta || !meta.durationDays) return Infinity;
  const map = getWallpaperPassExpiryMap();
  return Math.max(0, Number(map[bgId] || 0) - nowMs);
}

function isWallpaperPassActive(bgId, nowMs = Date.now()) {
  const meta = PARTY_BG_META[bgId];
  if (!meta || !meta.durationDays) return true;
  return getWallpaperPassRemainingMs(bgId, nowMs) > 0;
}

function formatWallpaperPassLeft(bgId, nowMs = Date.now()) {
  const meta = PARTY_BG_META[bgId];
  if (!meta || !meta.durationDays) return 'Permanent';
  const rem = getWallpaperPassRemainingMs(bgId, nowMs);
  if (rem <= 0) return '7d pass expired';
  const days = Math.floor(rem / (24 * 60 * 60 * 1000));
  const hours = Math.floor((rem % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  if (days >= 1) return `${days}d ${hours}h left`;
  const mins = Math.max(1, Math.floor((rem % (60 * 60 * 1000)) / (60 * 1000)));
  return `${hours}h ${mins}m left`;
}

function grantSevenDayWallpaperPass(bgId) {
  const meta = PARTY_BG_META[bgId];
  const days = Number((meta && meta.durationDays) || 7);
  const expiry = Date.now() + days * 24 * 60 * 60 * 1000;
  const nextMap = { ...getWallpaperPassExpiryMap(), [bgId]: expiry };
  try {
    localStorage.setItem(WALLPAPER_PASS_STORAGE_KEY, JSON.stringify(nextMap));
  } catch {}
  if (typeof me !== 'undefined' && me) {
    me.wallpaperPassExpires = nextMap;
    if (typeof saveMe === 'function') saveMe();
    if (typeof dbOp === 'function' && typeof F !== 'undefined' && F && typeof userRef === 'function') {
      dbOp(() => F.setDoc(userRef(uid), { wallpaperPassExpires: me.wallpaperPassExpires }, { merge: true }));
    }
  }
  return expiry;
}

function getOwnedRoyalBackgroundIds() {
  const now = Date.now();
  const owned = new Set(['club', 'stage', 'grid', 'royal']);
  try {
    const raw = JSON.parse(localStorage.getItem(ROYAL_BG_SHOP_STORAGE_KEY) || '[]');
    if (Array.isArray(raw)) {
      raw.forEach(id => {
        if (!id) return;
        const key = String(id);
        if (PARTY_BG_META[key] && PARTY_BG_META[key].durationDays) {
          if (isWallpaperPassActive(key, now)) owned.add(key);
        } else {
          owned.add(key);
        }
      });
    }
  } catch {}
  if (typeof me !== 'undefined' && me && Array.isArray(me.unlockedVrBackgrounds)) {
    me.unlockedVrBackgrounds.forEach(id => {
      if (!id) return;
      const key = String(id);
      if (PARTY_BG_META[key] && PARTY_BG_META[key].durationDays) {
        if (isWallpaperPassActive(key, now)) owned.add(key);
      } else {
        owned.add(key);
      }
    });
  }
  return owned;
}

function saveOwnedRoyalBackgroundId(bgId) {
  const key = String(bgId);
  if (PARTY_BG_META[key] && PARTY_BG_META[key].durationDays) {
    grantSevenDayWallpaperPass(key);
  }
  const owned = getOwnedRoyalBackgroundIds();
  owned.add(key);
  try {
    localStorage.setItem(ROYAL_BG_SHOP_STORAGE_KEY, JSON.stringify([...owned]));
  } catch {}
  if (typeof me !== 'undefined' && me) {
    const prev = Array.isArray(me.unlockedVrBackgrounds) ? me.unlockedVrBackgrounds : [];
    me.unlockedVrBackgrounds = [...new Set([...prev, key])];
    if (typeof saveMe === 'function') saveMe();
    if (typeof dbOp === 'function' && typeof F !== 'undefined' && F && typeof userRef === 'function') {
      dbOp(() => F.setDoc(userRef(uid), { unlockedVrBackgrounds: me.unlockedVrBackgrounds }, { merge: true }));
    }
  }
}

function renderDevFxLayer(fx) {
  const glyphs = { snow: ['❄', '❅', '•'], sakura: ['🌸', '🌸', '✿'], sparkle: ['✦', '✧', '✨'], hearts: ['💗', '💖', '♥'], stars: ['★', '✦', '☆'], bubbles: ['○', '◌', '◯'] }[fx];
  if (!glyphs) return '';
  let out = '';
  for (let i = 0; i < 16; i++) {
    const left = (i * 37 + 7) % 100;
    const size = 10 + ((i * 13) % 16);
    const dur = 7 + ((i * 5) % 8);
    const delay = -((i * 3) % 10);
    out += `<i style="left:${left}%;font-size:${size}px;animation-duration:${dur}s;animation-delay:${delay}s">${glyphs[i % glyphs.length]}</i>`;
  }
  return `<div class="vr-dev-fx vr-dev-fx-${esc(fx)}" aria-hidden="true">${out}</div>`;
}

function renderRoyalBackgroundSvg(bgId) {
  const meta = PARTY_BG_META[bgId] || PARTY_BG_META.club;
  const accent = meta.accent || '#fbbf24';
  if (meta.devAsset && meta.fx && meta.fx !== 'none') return renderDevFxLayer(meta.fx);
  // Polished SVG art (party-wallpaper-art.js). Old emoji layers below stay as a fallback only.
  if (window.PartyWallpaperArt && window.PartyWallpaperArt.has(bgId)) return window.PartyWallpaperArt.render(bgId);
  if (bgId === 'anim_crimson_butterflies') {
    return `
      <div class="vr-bg-ambient" style="--vr-bg-accent:${esc(accent)}"></div>
      <div class="vr-crimson-butterflies-layer" aria-hidden="true">
        <span class="vr-bfly b1">🦋</span>
        <span class="vr-bfly b2">🦋</span>
        <span class="vr-bfly b3">🦋</span>
        <span class="vr-bfly b4">✦</span>
        <span class="vr-bfly b5">✦</span>
      </div>
    `;
  }
  if (bgId === 'anim_gojo_void') {
    return `
      <div class="vr-bg-ambient" style="--vr-bg-accent:${esc(accent)}"></div>
      <div class="vr-gojo-void-layer" aria-hidden="true">
        <div class="vr-void-ring"></div>
        <span class="vr-void-spark s1">✦</span>
        <span class="vr-void-spark s2">✧</span>
        <span class="vr-void-spark s3">✦</span>
        <span class="vr-void-spark s4">✧</span>
      </div>
    `;
  }
  if (bgId === 'anim_anime_blade_flame') {
    return `
      <div class="vr-bg-ambient" style="--vr-bg-accent:${esc(accent)}"></div>
      <div class="vr-blade-flame-layer" aria-hidden="true">
        <div class="vr-flame-aura"></div>
        <span class="vr-flame-ember e1">🔥</span>
        <span class="vr-flame-ember e2">⚡</span>
        <span class="vr-flame-ember e3">🔥</span>
        <span class="vr-flame-ember e4">✦</span>
      </div>
    `;
  }
  return `<div class="vr-bg-ambient" style="--vr-bg-accent:${esc(accent)}"></div>`;
}
window.renderRoyalBackgroundSvg = renderRoyalBackgroundSvg;

/* ===== Wallpaper Store helpers (used by party-wallpaper-store.js; same rules as the old coin shop) ===== */
function partyLiveRoom(rm) {
  if (!rm) return null;
  return (typeof partyRooms !== 'undefined' && partyRooms.find(r => r && r.id === rm.id)) || rm;
}

function partyResetRoomBackdropCache() {
  const root = document.getElementById('partyFsRoot');
  if (root) {
    root.dataset.lastBackdrop = '';
    delete root.dataset.lastBgArtId;
  }
}

/** Buy a 7-day coin wallpaper pass and equip it on the room. Returns { ok, error, name, days }. */
function partyBuyCoinWallpaper(rm, bgId) {
  const live = partyLiveRoom(rm);
  const meta = PARTY_BG_META[bgId];
  if (!live || !meta || meta.type === 'video') return { ok: false, error: 'This wallpaper is not in the Coin Shop' };
  if (!assertRoomPerm(live, 'edit_settings')) return { ok: false, silent: true, error: 'Only Room Owner or Admins can change the wallpaper' };
  const cost = Number(meta.coinPrice || 0);
  const curCoins = Number((typeof me !== 'undefined' && me && me.coins) || 0);
  if (cost <= 0) return { ok: false, error: 'This wallpaper is free — just apply it' };
  if (curCoins < cost) return { ok: false, error: `Need ${cost.toLocaleString()} coins to buy ${meta.name}` };
  if (typeof addReward === 'function') {
    addReward(-cost, 0, null, true, { silentSfx: true });
  } else if (typeof me !== 'undefined' && me) {
    me.coins = curCoins - cost;
  }
  saveOwnedRoyalBackgroundId(bgId);
  live.background = bgId;
  live.backgroundExpiresAt = meta.durationDays ? Number(getWallpaperPassExpiryMap()[bgId] || 0) : 0;
  live.updatedAt = Date.now();
  partyResetRoomBackdropCache();
  if (live.isOwnedRoom && typeof syncOwnedRoomProfileSnapshot === 'function') syncOwnedRoomProfileSnapshot(live);
  persistPartyRoom(live);
  if (typeof updateHud === 'function') updateHud();
  if (typeof playSfx === 'function') playSfx('levelUp');
  return { ok: true, name: meta.name, days: Number(meta.durationDays || 0), cost };
}

/** Equip an already-owned coin wallpaper (or a free dev wallpaper). Returns { ok, error, name }. */
function partyApplyCoinWallpaper(rm, bgId) {
  const live = partyLiveRoom(rm);
  const meta = PARTY_BG_META[bgId];
  if (!live || !meta || meta.type === 'video') return { ok: false, error: 'Wallpaper not available' };
  if (!assertRoomPerm(live, 'edit_settings')) return { ok: false, silent: true, error: 'Only Room Owner or Admins can change the wallpaper' };
  const price = Number(meta.coinPrice || 0);
  if (price > 0 && !getOwnedRoyalBackgroundIds().has(bgId)) {
    return { ok: false, error: '7-day wallpaper pass expired — renew it in the Coin Shop' };
  }
  if (meta.durationDays && !isWallpaperPassActive(bgId)) {
    return { ok: false, error: '7-day wallpaper pass expired — renew it in the Coin Shop' };
  }
  live.background = bgId;
  live.backgroundExpiresAt = meta.durationDays ? Number(getWallpaperPassExpiryMap()[bgId] || 0) : 0;
  live.updatedAt = Date.now();
  partyResetRoomBackdropCache();
  if (live.isOwnedRoom && typeof syncOwnedRoomProfileSnapshot === 'function') syncOwnedRoomProfileSnapshot(live);
  persistPartyRoom(live);
  return { ok: true, name: meta.name };
}

/** Change the Room DP / cover. Returns { ok, error, name }. */
function partySetRoomDp(rm, coverId) {
  const live = partyLiveRoom(rm);
  if (!live || !PARTY_COVERS[coverId]) return { ok: false, error: 'DP not available' };
  if (!assertRoomPerm(live, 'edit_settings')) return { ok: false, silent: true, error: 'Only Room Owner or Admins can change the DP' };
  live.cover = coverId;
  live.updatedAt = Date.now();
  if (live.isOwnedRoom && typeof syncOwnedRoomProfileSnapshot === 'function') syncOwnedRoomProfileSnapshot(live);
  persistPartyRoom(live);
  return { ok: true, name: PARTY_COVERS[coverId].name };
}

/** Developer-only delete of a published asset ('bg' | 'dp' | 'vbg'). Removes it locally and from Firestore. */
function partyDeleteDevAsset(id, kind) {
  if (!partyIsDev()) return false;
  if (kind === 'vbg') return deleteDevVideoWallpaper(id);
  if (kind === 'dp') delete PARTY_COVERS[id]; else delete PARTY_BG_META[id];
  writeLocalDevBgAssets(readLocalDevBgAssets().filter(a => a.id !== id));
  if (typeof F !== 'undefined' && F && typeof db !== 'undefined') {
    Promise.resolve(F.deleteDoc(F.doc(db, PARTY_DEV_BG_COLLECTION, id))).catch(() => toast('Cloud delete blocked (check Firestore rules)'));
  }
  return true;
}

/** LOCAL-ONLY preview data for a wallpaper id: { css, artHtml }. Never touches the real room or persists anything. */
function partyPreviewBackdrop(bgId, themeId) {
  const meta = PARTY_BG_META[bgId];
  if (!meta) return { css: PARTY_BG_META.club.css, artHtml: '' };
  let css = meta.css || '';
  try {
    const fake = { id: '__preview__', background: bgId, roomXp: 1e9, roomTheme: themeId || 'default' };
    const out = resolvePartyRoomBackdrop(fake, themeId || 'default');
    if (out) css = out;
  } catch { /* fall back to meta.css */ }
  let artHtml = '';
  try { artHtml = renderRoyalBackgroundSvg(bgId) || ''; } catch { artHtml = ''; }
  // plain scenes without their own art only get the soft ambient glow — skip it so the preview matches the room exactly
  return { css, artHtml };
}
window.partyPreviewBackdrop = partyPreviewBackdrop;

window.partyBuyCoinWallpaper = partyBuyCoinWallpaper;
window.partyApplyCoinWallpaper = partyApplyCoinWallpaper;
window.partySetRoomDp = partySetRoomDp;
window.partyDeleteDevAsset = partyDeleteDevAsset;
window.partyGetBgMeta = () => PARTY_BG_META;
window.partyGetCovers = () => PARTY_COVERS;
window.partySyncDevAssets = (force) => syncDevBgAssetsFromCloud(force);

/* Single entry point: Edit Room button, Theme button and Room Info → Backgrounds all open the same Wallpaper Store. */
function openVrBackgroundShopModal(rm) {
  if (!rm) return;
  const store = window.PartyWallpaperStore;
  if (store && typeof store.open === 'function') { store.open(rm); return; }
  openVrBackgroundShopModalLegacy(rm);
}

/* Old two-store coin modal — only used if party-wallpaper-store.js failed to load. */
function openVrBackgroundShopModalLegacy(rm) {
  if (!rm) return;
  const now = Date.now();
  const rules = PRR();
  const lvInfo = rules && typeof rules.computeRoomLevel === 'function'
    ? rules.computeRoomLevel(rm.roomXp || 0)
    : { level: 1 };
  const roomLv = Number(lvInfo.level || 1);
  const ownedSet = getOwnedRoyalBackgroundIds();
  const allBgs = Object.values(PARTY_BG_META).filter(b => b && b.type !== 'video');
  const curCover = rm.cover || 'cover_tensura';

  const m = modal('🎨 Room Backgrounds, DP & Coin Shop', `
    <div class="vr-bg-shop" data-testid="vr-bg-shop-modal">
      <div class="vr-bg-shop-top">
        <span>Room Level: <b>Lv.${roomLv}</b></span>
        <span>Coins: <b id="vrBgShopCoins">${Number((typeof me !== 'undefined' && me && me.coins) || 0).toLocaleString()} 🪙</b></span>
      </div>
      ${partyIsDev() ? `<button type="button" class="btn sm gold full" data-dev-add-bg="1" data-testid="dev-add-bg-btn" style="margin-bottom:8px">➕ Add Background (Developer only)</button>
      <button type="button" class="btn sm gold full" data-dev-add-vbg="1" data-testid="dev-add-vbg-btn" style="margin-bottom:8px">🎬 Add Live Video Wallpaper (Developer only · max 7 days)</button>` : ''}

      <div class="vr-bg-sec-label">Room DP &amp; Cover</div>
      ${partyIsDev() ? `<button type="button" class="btn sm gold full" data-dev-add-dp="1" data-testid="dev-add-dp-btn" style="margin-bottom:8px">➕ Add Room DP (Developer only · max 7 days)</button>` : ''}
      <div class="vr-dp-strip">
        ${Object.entries(PARTY_COVERS).map(([cid, cv]) => `
          <span class="vr-dp-wrap">
            <button type="button" class="vr-dp-chip ${cid === curCover ? 'on' : ''}" data-set-vr-dp="${esc(cid)}">
              <span class="vr-dp-chip-ico" style="background:${cv.bg}">${cv.glyph}</span>
              <span>${esc(cv.name)}${cv.devAsset ? ` <small class="vr-dp-days">${Number(cv.daysLeft || 0)}d</small>` : ''}</span>
            </button>
            ${partyIsDev() && cv.devAsset ? `<button type="button" class="vr-dp-del" data-dev-del-dp="${esc(cid)}" title="Delete this DP" aria-label="Delete DP">✕</button>` : ''}
          </span>
        `).join('')}
      </div>

      <div class="vr-bg-sec-label" style="margin-top:4px">Room Backgrounds &amp; Animated Coin Wallpapers</div>
      <div class="vr-bg-shop-grid">
        ${allBgs.map(bg => {
          const price = Number(bg.coinPrice || 0);
          const reqLv = Number(bg.minLevel || 1);
          const isPass = Boolean(bg.durationDays);
          const isBought = price <= 0 || ownedSet.has(bg.id);
          const lvLocked = roomLv < reqLv;
          const isSelected = (rm.background || 'club') === bg.id;
          const statusTxt = price > 0 && !isBought
            ? (isPass ? `${price.toLocaleString()} 🪙 · ${bg.durationDays}d` : `${price.toLocaleString()} 🪙`)
            : (lvLocked ? `Lv.${reqLv}+` : (isPass ? formatWallpaperPassLeft(bg.id, now) : (isSelected ? 'Active ✓' : 'Owned')));

          return `
            <div class="vr-bg-tile ${isSelected ? 'selected' : ''}" style="background:${bg.css}">
              <div class="vr-bg-tile-meta">
                <b>${esc(bg.name)}${bg.devAsset ? ` <small class="vr-dp-days">${Number(bg.daysLeft || 0)}d left</small>` : ''}</b>
                <span class="vr-bg-price-tag" ${isPass && isBought && !lvLocked ? `data-pass-left="${esc(bg.id)}"` : ''}>${isPass && isBought && !lvLocked ? '⏳ ' : ''}${esc(statusTxt)}</span>
              </div>
              <div class="vr-bg-tile-acts">
                ${partyIsDev() && bg.devAsset ? `<button type="button" class="btn sm red" data-dev-del-bg="${esc(bg.id)}" title="Delete this background">🗑</button>` : ''}
                ${price > 0 && !isBought
                  ? `<button type="button" class="btn sm gold full" data-buy-vrbg="${esc(bg.id)}" data-testid="buy-vrbg-${esc(bg.id)}">${isPass ? `7d Pass · ${price.toLocaleString()} 🪙` : `Buy ${price.toLocaleString()} 🪙`}</button>`
                  : `<button type="button" class="btn sm ${isSelected ? 'ok' : 'ghost'} full" data-use-vrbg="${esc(bg.id)}" data-testid="use-vrbg-${esc(bg.id)}" ${lvLocked ? 'disabled' : ''}>${isSelected ? 'Equipped ✓' : 'Apply'}</button>`
                }
              </div>
            </div>
          `;
        }).join('')}
      </div>
    </div>
  `, 'vr-bg-shop-sheet');

  const passTick = setInterval(() => {
    if (!document.body.contains(m)) { clearInterval(passTick); return; }
    m.querySelectorAll('[data-pass-left]').forEach((el) => {
      el.textContent = '⏳ ' + formatWallpaperPassLeft(el.dataset.passLeft);
    });
  }, 30000);
  syncDevBgAssetsFromCloud().then((changed) => {
    if (changed && document.body.contains(m)) {
      const live = partyRooms.find(r => r && r.id === rm.id) || rm;
      m.close();
      openVrBackgroundShopModal(live);
    }
  });

  m.addEventListener('click', (e) => {
    const devAdd = e.target.closest('[data-dev-add-bg]');
    if (devAdd) {
      if (!partyIsDev()) return toast('Developer only tool');
      openDevAddBackgroundModal(() => {
        const live = partyRooms.find(r => r && r.id === rm.id) || rm;
        m.close();
        openVrBackgroundShopModal(live);
      });
      return;
    }
    const devAddVbg = e.target.closest('[data-dev-add-vbg]');
    if (devAddVbg) {
      if (!partyIsDev()) return toast('Developer only tool');
      openDevAddBackgroundModal(() => {
        const live = partyRooms.find(r => r && r.id === rm.id) || rm;
        m.close();
        openVrBackgroundShopModal(live);
      }, { kind: 'vbg' });
      return;
    }
    const devAddDp = e.target.closest('[data-dev-add-dp]');
    if (devAddDp) {
      if (!partyIsDev()) return toast('Developer only tool');
      openDevAddBackgroundModal(() => {
        const live = partyRooms.find(r => r && r.id === rm.id) || rm;
        m.close();
        openVrBackgroundShopModal(live);
      }, { kind: 'dp' });
      return;
    }
    const devDelDp = e.target.closest('[data-dev-del-dp]');
    if (devDelDp && devDelDp.dataset.devDelDp) {
      if (!partyIsDev()) return toast('Developer only tool');
      const delId = devDelDp.dataset.devDelDp;
      if (!confirm('Delete this room DP for everyone?')) return;
      delete PARTY_COVERS[delId];
      writeLocalDevBgAssets(readLocalDevBgAssets().filter(a => a.id !== delId));
      if (typeof F !== 'undefined' && F && typeof db !== 'undefined') {
        Promise.resolve(F.deleteDoc(F.doc(db, PARTY_DEV_BG_COLLECTION, delId))).catch(() => toast('Cloud delete blocked (check Firestore rules)'));
      }
      toast('🗑 DP deleted');
      const live = partyRooms.find(r => r && r.id === rm.id) || rm;
      m.close();
      openVrBackgroundShopModal(live);
      return;
    }
    const devDel = e.target.closest('[data-dev-del-bg]');
    if (devDel && devDel.dataset.devDelBg) {
      if (!partyIsDev()) return toast('Developer only tool');
      const delId = devDel.dataset.devDelBg;
      if (!confirm('Delete this background for everyone?')) return;
      delete PARTY_BG_META[delId];
      writeLocalDevBgAssets(readLocalDevBgAssets().filter(a => a.id !== delId));
      if (typeof F !== 'undefined' && F && typeof db !== 'undefined') {
        Promise.resolve(F.deleteDoc(F.doc(db, PARTY_DEV_BG_COLLECTION, delId))).catch(() => toast('Cloud delete blocked (check Firestore rules)'));
      }
      toast('🗑 Background deleted');
      const live = partyRooms.find(r => r && r.id === rm.id) || rm;
      m.close();
      openVrBackgroundShopModal(live);
      return;
    }
    const dpBtn = e.target.closest('[data-set-vr-dp]');
    if (dpBtn && dpBtn.dataset.setVrDp) {
      const live = partyRooms.find(r => r && r.id === rm.id) || rm;
      if (!assertRoomPerm(live, 'edit_settings')) return;
      live.cover = dpBtn.dataset.setVrDp;
      live.updatedAt = Date.now();
      if (live.isOwnedRoom && typeof syncOwnedRoomProfileSnapshot === 'function') syncOwnedRoomProfileSnapshot(live);
      persistPartyRoom(live);
      toast('✓ Room DP updated');
      m.close();
      openVrBackgroundShopModal(live);
      return;
    }

    const buyBtn = e.target.closest('[data-buy-vrbg]');
    if (buyBtn && buyBtn.dataset.buyVrbg) {
      const bgId = buyBtn.dataset.buyVrbg;
      const meta = PARTY_BG_META[bgId];
      const cost = Number((meta && meta.coinPrice) || 0);
      const curCoins = Number((typeof me !== 'undefined' && me && me.coins) || 0);
      if (cost > 0 && curCoins < cost) {
        return toast(`Need ${cost.toLocaleString()} coins to buy ${meta ? meta.name : 'wallpaper'}`);
      }
      if (cost > 0) {
        if (typeof addReward === 'function') {
          addReward(-cost, 0, null, true, { silentSfx: true });
        } else if (typeof me !== 'undefined' && me) {
          me.coins = curCoins - cost;
        }
      }
      saveOwnedRoyalBackgroundId(bgId);
      const live = partyRooms.find(r => r && r.id === rm.id) || rm;
      live.background = bgId;
      live.backgroundExpiresAt = (meta && meta.durationDays) ? Number(getWallpaperPassExpiryMap()[bgId] || 0) : 0;
      live.updatedAt = Date.now();
      if (live.isOwnedRoom && typeof syncOwnedRoomProfileSnapshot === 'function') {
        syncOwnedRoomProfileSnapshot(live);
      }
      persistPartyRoom(live);
      if (typeof updateHud === 'function') updateHud();
      if (typeof playSfx === 'function') playSfx('levelUp');
      toast(meta && meta.durationDays
        ? `✨ Unlocked ${meta.name} for ${meta.durationDays} days!`
        : `✨ Unlocked & applied ${meta ? meta.name : bgId}!`);
      m.close();
      openVrBackgroundShopModal(live);
      return;
    }

    const useBtn = e.target.closest('[data-use-vrbg]');
    if (useBtn && useBtn.dataset.useVrbg && !useBtn.disabled) {
      const bgId = useBtn.dataset.useVrbg;
      const live = partyRooms.find(r => r && r.id === rm.id) || rm;
      if (!assertRoomPerm(live, 'edit_settings')) return;
      if (PARTY_BG_META[bgId] && PARTY_BG_META[bgId].durationDays && !isWallpaperPassActive(bgId)) {
        return toast('7-day wallpaper pass expired — unlock again in Coin Shop');
      }
      live.background = bgId;
      live.backgroundExpiresAt = (PARTY_BG_META[bgId] && PARTY_BG_META[bgId].durationDays) ? Number(getWallpaperPassExpiryMap()[bgId] || 0) : 0;
      live.updatedAt = Date.now();
      const root = document.getElementById('partyFsRoot');
      if (root) {
        root.dataset.lastBackdrop = '';
        delete root.dataset.lastBgArtId;
      }
      if (live.isOwnedRoom && typeof syncOwnedRoomProfileSnapshot === 'function') {
        syncOwnedRoomProfileSnapshot(live);
      }
      persistPartyRoom(live);
      toast(`🎨 Background applied: ${(PARTY_BG_META[bgId] && PARTY_BG_META[bgId].name) || bgId}`);
      m.close();
    }
  });
}
function compressImageFileToDataUrl(file, maxW, maxH, startQ) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error('read failed'));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('bad image'));
      img.onload = () => {
        const ratio = Math.min(1, maxW / img.width, maxH / img.height);
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        const cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        let q = startQ || 0.8;
        let out = cv.toDataURL('image/jpeg', q);
        while (out.length > 220000 && q > 0.35) { q -= 0.1; out = cv.toDataURL('image/jpeg', q); }
        resolve(out);
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

function openDevAddBackgroundModal(onDone, opts) {
  if (!partyIsDev()) return toast('Developer only tool');
  const kind = opts && (opts.kind === 'dp' || opts.kind === 'vbg') ? opts.kind : 'bg';
  let imageUrl = '';
  const m = modal(kind === 'dp' ? '➕ Add Room DP (Dev)' : (kind === 'vbg' ? '🎬 Add Live Video Wallpaper (Dev)' : '➕ Add Room Background (Dev)'), `
    <div class="vr-dev-bg-form" data-testid="dev-add-bg-modal">
      <label>Name<input id="devBgName" type="text" maxlength="28" placeholder="${kind === 'dp' ? 'e.g. Cute Panda DP' : (kind === 'vbg' ? 'e.g. Neon Rain Loop' : 'e.g. Neon Sakura Night')}"></label>
      ${kind === 'vbg' ? `<label>Price (coins) — buyers get 7 days, 0 = free<input id="devBgPrice" type="number" min="0" step="10" value="750"></label>
      <label>Video URL (https://…mp4 / webm, short seamless loop)<input id="devBgVideo" type="url" placeholder="https://.../loop.mp4"></label>` : ''}
      ${kind === 'bg' ? `<label>Price (coins) — paid = 7 days only, 0 = free<input id="devBgPrice" type="number" min="0" step="10" value="500"></label>
      <label>Animation effect<select id="devBgFx">${PARTY_DEV_FX.map(f => `<option value="${f}">${esc(PARTY_DEV_FX_LABEL[f])}</option>`).join('')}</select></label>` : ''}
      <label>Visible for (days, max ${PARTY_DEV_MAX_DAYS})<input id="devBgDays" type="number" min="1" max="${PARTY_DEV_MAX_DAYS}" step="1" value="${PARTY_DEV_MAX_DAYS}"></label>
      <label>${kind === 'vbg' ? 'Poster image URL (shown while video loads)' : 'Image / GIF / WebP URL (https://)'}<input id="devBgUrl" type="url" placeholder="https://... (animated GIF / WebP works)"></label>
      <div class="vr-dev-bg-or">or</div>
      <label class="btn sm ghost" for="devBgFile">📁 Upload image</label>
      <input id="devBgFile" type="file" accept="image/*" hidden>
      <div id="devBgPreview" class="vr-dev-bg-preview ${kind === 'dp' ? 'dp' : ''}">Thumbnail</div>
      <div class="vr-dev-bg-steps">
        <button type="button" class="btn sm ghost" id="devBgPvRoom" data-testid="dev-preview-room">👁 Preview in room</button>
        <button type="button" class="btn sm ghost" id="devBgPvMem" data-testid="dev-preview-members">👥 Preview as member</button>
      </div>
      <div class="vr-dev-bg-hint" id="devBgHint">Preview both views to unlock Publish. Auto-expires in max ${PARTY_DEV_MAX_DAYS} days.</div>
      <button type="button" class="btn gold full" id="devBgSave" data-testid="dev-publish" disabled>Publish ${kind === 'dp' ? 'DP' : (kind === 'vbg' ? 'Live Wallpaper' : 'Background')}</button>
    </div>
  `, 'vr-bg-shop-sheet');
  const prev = m.querySelector('#devBgPreview');
  const setPreview = (url) => {
    imageUrl = sanitizeDevBgImage(url);
    prev.style.background = imageUrl ? `url("${imageUrl}") center / cover no-repeat` : '';
    prev.textContent = imageUrl ? '' : 'Preview';
  };
  const viewed = { room: false, members: false };
  const pvRoomBtn = m.querySelector('#devBgPvRoom');
  const pvMemBtn = m.querySelector('#devBgPvMem');
  const saveBtn = m.querySelector('#devBgSave');
  const syncGate = () => {
    const ok = Boolean(window.PartyWallpaperPreview && window.PartyWallpaperPreview.canPublish(viewed));
    saveBtn.disabled = !ok;
    pvRoomBtn.classList.toggle('done', viewed.room);
    pvMemBtn.classList.toggle('done', viewed.members);
    pvRoomBtn.textContent = viewed.room ? '✓ Room previewed' : '👁 Preview in room';
    pvMemBtn.textContent = viewed.members ? '✓ Member view previewed' : '👥 Preview as member';
  };
  const resetViewed = () => { viewed.room = false; viewed.members = false; syncGate(); };
  ['#devBgName', '#devBgPrice', '#devBgFx', '#devBgVideo', '#devBgUrl'].forEach((sel) => {
    const el = m.querySelector(sel);
    if (el) { el.addEventListener('input', resetViewed); el.addEventListener('change', resetViewed); }
  });
  const daysEl = m.querySelector('#devBgDays');
  daysEl.addEventListener('change', () => {
    daysEl.value = String(Math.max(1, Math.min(PARTY_DEV_MAX_DAYS, Math.round(Number(daysEl.value) || PARTY_DEV_MAX_DAYS))));
  });
  const openDraftPreview = (mode) => {
    const P = window.PartyWallpaperPreview;
    if (!P) return toast('Preview not loaded');
    const name = m.querySelector('#devBgName').value.trim() || 'New item';
    if (!imageUrl) return toast(kind === 'vbg' ? 'Add a poster image first' : 'Add a valid image first');
    const scrim = 'linear-gradient(180deg, rgba(8, 10, 20, .28) 0%, rgba(8, 10, 20, .5) 100%)';
    const spec = { kind, name, roomName: 'My Party Room', me: { name: (typeof me !== 'undefined' && me && me.name) || 'You', avatar: (typeof me !== 'undefined' && me && me.avatar) || '' } };
    if (kind === 'dp') {
      spec.dpBg = `url("${imageUrl}") center / cover no-repeat`;
      spec.bgCss = PARTY_BG_META.club.css;
    } else if (kind === 'vbg') {
      const v = sanitizeDevVideoUrl((m.querySelector('#devBgVideo') || {}).value);
      if (!v) return toast('Enter a valid https video URL ending in .mp4 / .webm first');
      spec.videoSrc = v; spec.poster = imageUrl;
      spec.bgCss = `${scrim}, url("${imageUrl}") center / cover no-repeat`;
    } else {
      const fxEl2 = m.querySelector('#devBgFx');
      const fx2 = fxEl2 && PARTY_DEV_FX.includes(fxEl2.value) ? fxEl2.value : 'none';
      spec.bgCss = `${scrim}, url("${imageUrl}") center / cover no-repeat`;
      spec.artHtml = fx2 !== 'none' ? renderDevFxLayer(fx2) : '';
    }
    P.open(spec, {
      mode,
      cta: { type: 'none' },
      onMode: (md) => { viewed[md === 'members' ? 'members' : 'room'] = true; syncGate(); }
    });
  };
  pvRoomBtn.addEventListener('click', () => openDraftPreview('room'));
  pvMemBtn.addEventListener('click', () => openDraftPreview('members'));
  m.querySelector('#devBgUrl').addEventListener('input', (e) => { setPreview(e.target.value); resetViewed(); });
  m.querySelector('#devBgFile').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    try {
      const out = kind === 'dp'
        ? await compressImageFileToDataUrl(f, 512, 512, 0.85)
        : await compressImageFileToDataUrl(f, 1080, 1920, 0.8);
      m.querySelector('#devBgUrl').value = '';
      setPreview(out);
      resetViewed();
    } catch { toast('Could not read that image'); }
  });
  m.querySelector('#devBgSave').addEventListener('click', async () => {
    if (!partyIsDev()) return toast('Developer only tool');
    if (!(window.PartyWallpaperPreview && window.PartyWallpaperPreview.canPublish(viewed))) return toast('Preview in room AND as member first');
    const name = m.querySelector('#devBgName').value.trim();
    const priceEl = m.querySelector('#devBgPrice');
    const price = (kind === 'bg' || kind === 'vbg') ? Math.max(0, Math.round(Number(priceEl ? priceEl.value : 0) || 0)) : 0;
    const fxEl = m.querySelector('#devBgFx');
    const fx = fxEl && PARTY_DEV_FX.includes(fxEl.value) ? fxEl.value : 'none';
    const days = Math.max(1, Math.min(PARTY_DEV_MAX_DAYS, Math.round(Number(m.querySelector('#devBgDays').value) || PARTY_DEV_MAX_DAYS)));
    if (!name) return toast('Enter a name');
    if (!imageUrl) return toast(kind === 'vbg' ? 'Add a poster image (URL or upload)' : 'Add a valid https image URL or upload an image');
    const videoEl = m.querySelector('#devBgVideo');
    const videoUrl = kind === 'vbg' ? sanitizeDevVideoUrl(videoEl ? videoEl.value : '') : '';
    if (kind === 'vbg' && !videoUrl) return toast('Enter a valid https video URL ending in .mp4 / .webm');
    const id = (kind === 'dp' ? 'dpdev_' : (kind === 'vbg' ? 'vbgdev_' : 'dev_')) + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const asset = { id, kind, name, coinPrice: price, imageUrl, videoUrl, fx, days, accent: '#fbbf24', createdAt: Date.now(), createdBy: (typeof uid !== 'undefined' && uid) || '' };
    if (kind === 'vbg') {
      if (!registerDevVideoWallpaper(asset)) return toast('Invalid video or poster');
    } else if (kind === 'dp') {
      const dp = devDpAssetToCover(asset);
      if (!dp) return toast('Invalid image');
      PARTY_COVERS[dp.id] = dp.cover;
    } else {
      const meta = devBgAssetToMeta(asset);
      if (!meta) return toast('Invalid image');
      if (price > 0) meta.durationDays = PARTY_PASS_DAYS;
      PARTY_BG_META[id] = meta;
    }
    writeLocalDevBgAssets([...readLocalDevBgAssets(), asset]);
    let cloudOk = false;
    try {
      if (typeof F !== 'undefined' && F && typeof db !== 'undefined') {
        await F.setDoc(F.doc(db, PARTY_DEV_BG_COLLECTION, id), asset);
        cloudOk = true;
      }
    } catch {}
    toast(cloudOk ? `✨ "${name}" added for everyone (${days}d)` : `Saved on this device only — publish the updated firestore.rules (party_bg_assets)`);
    m.close();
    if (typeof onDone === 'function') onDone();
  });
}
window.openDevAddBackgroundModal = openDevAddBackgroundModal;

window.openVrBackgroundShopModal = openVrBackgroundShopModal;

const PARTY_COVERS = {
  cover_tensura: { name: 'Tensura Crest', bg: 'linear-gradient(135deg,#0ea5e9,#6366f1 55%,#a855f7)', glyph: '✦' },
  cover_crown: { name: 'Royal Crown', bg: 'linear-gradient(135deg,#f59e0b,#dc2626 60%,#7c2d12)', glyph: '👑' },
  cover_cyber: { name: 'Cyber Pulse', bg: 'linear-gradient(135deg,#06b6d4,#2563eb 55%,#1e1b4b)', glyph: '⚡' },
  cover_sakura: { name: 'Sakura Night', bg: 'linear-gradient(135deg,#f472b6,#db2777 55%,#581c87)', glyph: '🌸' },
  cover_emerald: { name: 'Emerald Club', bg: 'linear-gradient(135deg,#10b981,#0d9488 55%,#0f172a)', glyph: '💎' },
  cover_cinema: { name: 'Cinema Gold', bg: 'linear-gradient(135deg,#fbbf24,#7c3aed 60%,#0f172a)', glyph: '🎬' }
};

readLocalDevBgAssets().forEach((a) => {
  const dp = devDpAssetToCover(a);
  if (dp) PARTY_COVERS[dp.id] = dp.cover;
});

const PARTY_TAGS = ['Friends', 'Music', 'Game', 'Chats'];
const PARTY_LOBBY_CATEGORIES = ['All', 'Friends', 'Music', 'Video', 'Game', 'Chats'];
const MIC_SEAT_LIMIT = 4; // Seats 0..3 can speak live via WebRTC; others are listeners
let partyLobbyCategory = 'All';
const unlockedRoomPasswords = new Set();

const PARTY_MUSIC_TRACKS = (window.PartyMediaCatalog && Array.isArray(window.PartyMediaCatalog.SONGS_CATALOG))
  ? window.PartyMediaCatalog.SONGS_CATALOG
  : [];

/* ===== Cartoon character reactions (replace plain emoji) =====
   Tokens are stored in the normal reaction "emoji" field, so no database change is needed. */
const PARTY_RX_SHOW_MS = 4000;
const PARTY_REACTION_ART = (typeof window !== 'undefined' && window.PartyReactionArt) ? window.PartyReactionArt : null;
const PARTY_REACTIONS = PARTY_REACTION_ART ? PARTY_REACTION_ART.IDS.slice() : ['🔥', '❤️', '😂', '👏', '🎉', '💎', '👑', '😮'];
const PARTY_REACTION_LABELS = PARTY_REACTION_ART ? PARTY_REACTION_ART.LABELS : {};

function reactionGlyphHtml(token) {
  const t = String(token || '');
  const art = PARTY_REACTION_ART && PARTY_REACTION_ART.svg(t);
  if (art) return art;
  return esc(t);
}

function seatReactionHtml(rx) {
  if (!rx || !(rx.expiresAt > Date.now())) return '';
  const elapsed = Math.max(0, Math.min(PARTY_RX_SHOW_MS, PARTY_RX_SHOW_MS - (rx.expiresAt - Date.now())));
  return `<span class="pfs-seat-rx" data-testid="vr-seat-reaction" style="animation-delay:-${Math.round(elapsed)}ms">${reactionGlyphHtml(rx.emoji)}</span>`;
}

function PRR() {
  return window.PartyRoomRules || null;
}

function PMC() {
  return window.PartyMediaCatalog || null;
}

function getMusicFavoriteIds() {
  const raw = ls.get('sg_party_music_favs', []);
  return Array.isArray(raw) ? raw.map(String) : [];
}

function saveMusicFavoriteIds(ids) {
  ls.set('sg_party_music_favs', Array.isArray(ids) ? ids.map(String).slice(0, 50) : []);
}

function getMusicRecentItems() {
  const raw = ls.get('sg_party_music_recent', []);
  return Array.isArray(raw) ? raw : [];
}

function saveMusicRecentItems(items) {
  ls.set('sg_party_music_recent', Array.isArray(items) ? items.slice(0, 20) : []);
}

function isMicSeatIndex(idx, rm) {
  const n = Number(idx);
  if (!Number.isFinite(n)) return false;
  if (n >= 0 && n < MIC_SEAT_LIMIT) return true;
  if (n === 9) return !rm || Boolean(rm.ownerSideSeat);
  return false;
}

function getEffectiveOwnerUid(rm) {
  const rules = PRR();
  if (rules && typeof rules.getEffectiveOwnerUid === 'function') return rules.getEffectiveOwnerUid(rm);
  if (rm && (rm.isOwnedRoom || rm.isAdvanced)) {
    return String(rm.ownerUid || rm.creatorUid || rm.hostUid || '').trim();
  }
  return String((rm && (rm.activeHostUid || rm.hostUid)) || '').trim();
}

function getEffectiveOwnerName(rm) {
  const rules = PRR();
  if (rules && typeof rules.getRoomOwnerDisplayInfo === 'function') {
    return rules.getRoomOwnerDisplayInfo(rm, Date.now(), rules.DEFAULT_STALE_MS).name;
  }
  if (rm && (rm.isOwnedRoom || rm.isAdvanced)) {
    return String(rm.ownerName || rm.hostName || 'Owner').trim() || 'Owner';
  }
  return String((rm && (rm.activeHostName || rm.hostName)) || 'Owner').trim() || 'Owner';
}

function isSingleOwner(rm, targetUid = uid) {
  const rules = PRR();
  if (rules && typeof rules.isRoomOwner === 'function') return rules.isRoomOwner(rm, targetUid);
  const ownerUid = getEffectiveOwnerUid(rm);
  return Boolean(ownerUid && targetUid && ownerUid === targetUid);
}

function isRoomAdmin(rm, targetUid = uid) {
  if (!rm || !targetUid) return false;
  if (isSingleOwner(rm, targetUid)) return true;
  const rules = PRR();
  if (rules && typeof rules.isRoomAdminOnly === 'function') return rules.isRoomAdminOnly(rm, targetUid);
  return Array.isArray(rm.admins) && rm.admins.slice(0, 3).includes(targetUid);
}

function canModerateRoom(rm) {
  return isRoomAdmin(rm, uid);
}

function assertRoomPerm(rm, action, opts) {
  const rules = PRR();
  const res = rules && typeof rules.canPerformRoomAction === 'function'
    ? rules.canPerformRoomAction(rm, uid, action)
    : { allowed: canModerateRoom(rm), reason: 'Only Room Owner or Admins can perform this action' };
  if (!res.allowed) {
    if (!(opts && opts.silent) && typeof toast === 'function') {
      toast(`🔒 ${res.reason || 'Only Room Owner or Admins can perform this action'}`);
    }
    return false;
  }
  return true;
}

function normalizePartySeats(seats, rmOrOwnerUid) {
  const rules = PRR();
  const isObj = rmOrOwnerUid && typeof rmOrOwnerUid === 'object';
  const ownerUid = typeof rmOrOwnerUid === 'string'
    ? rmOrOwnerUid.trim()
    : (isObj ? getEffectiveOwnerUid(rmOrOwnerUid) : '');
  const seatOpts = isObj && Object.prototype.hasOwnProperty.call(rmOrOwnerUid, 'ownerSideSeat')
    ? { ownerSideSeat: Boolean(rmOrOwnerUid.ownerSideSeat) }
    : undefined;
  if (rules && typeof rules.sanitizeRoomSeats === 'function' && ownerUid) {
    return rules.sanitizeRoomSeats(seats, ownerUid, seatOpts);
  }
  if (rules && typeof rules.deduplicateSeats === 'function') {
    const deduped = rules.deduplicateSeats(seats);
    if (seatOpts && seatOpts.ownerSideSeat === false && deduped['9']) delete deduped['9'];
    return deduped;
  }
  if (!seats || typeof seats !== 'object') return {};
  const bestByUid = new Map();
  Object.keys(seats).sort((a, b) => Number(a) - Number(b)).forEach(k => {
    const occ = seats[k];
    if (!occ || !occ.uid) return;
    const joinedAt = Number(occ.joinedAt || 0);
    const prev = bestByUid.get(occ.uid);
    if (!prev || joinedAt >= prev.joinedAt) bestByUid.set(occ.uid, { key: k, joinedAt });
  });
  const clean = {};
  bestByUid.forEach((info, uId) => {
    const occ = seats[info.key];
    if (occ && occ.uid === uId) clean[info.key] = { ...occ };
  });
  return clean;
}

function findUserSeatKeyInRoom(room, userUid) {
  if (!room || !room.seats || !userUid) return null;
  const keys = Object.keys(room.seats).sort((a, b) => Number(a) - Number(b));
  for (const k of keys) {
    if (room.seats[k] && room.seats[k].uid === userUid) return k;
  }
  return null;
}

function makeRoomShortId(idStr) {
  let h = 2166136261;
  const s = String(idStr || 'room');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return String(100000 + (Math.abs(h) % 899999));
}

function normalizePartyRoom(rm) {
  if (!rm || typeof rm !== 'object') return null;
  const now = Date.now();
  const mode = PARTY_MODES_META[rm.mode] ? rm.mode : (rm.youtubeId ? 'video' : 'normal');
  const background = PARTY_BG_META[rm.background] ? rm.background : 'club';
  const cover = PARTY_COVERS[rm.cover] ? rm.cover : 'cover_tensura';
  const rules = PRR();
  const isOwnedRoom = Boolean(rm.isOwnedRoom || rm.isAdvanced);
  const rawSeat0Uid = rm.seats && rm.seats['0'] && rm.seats['0'].uid ? String(rm.seats['0'].uid).trim() : '';
  const creatorUid = String(rm.creatorUid || rm.ownerUid || rm.hostUid || rawSeat0Uid || uid);
  const ownerUid = isOwnedRoom ? String(rm.ownerUid || rm.creatorUid || rm.hostUid || uid).trim() : String(rm.ownerUid || '').trim();
  const effectiveHostUid = isOwnedRoom
    ? ownerUid
    : String(rm.activeHostUid || rm.hostUid || rawSeat0Uid || uid);
  const seats = normalizePartySeats(rm.seats, {
    ...rm,
    ownerUid,
    hostUid: effectiveHostUid,
    activeHostUid: effectiveHostUid,
    ownerSideSeat: Boolean(rm.ownerSideSeat)
  });
  const members = rules && typeof rules.normalizeMembersMap === 'function'
    ? rules.normalizeMembersMap({ ...rm, seats }, now)
    : (rm.members && typeof rm.members === 'object' ? { ...rm.members } : {});
  const ownerSeatMatch = ownerUid && seats['0'] && seats['0'].uid === ownerUid ? seats['0'] : null;
  const ownerMemberMatch = ownerUid && members[ownerUid] ? members[ownerUid] : null;
  const ownerName = isOwnedRoom
    ? (String(rm.ownerName || (ownerSeatMatch && ownerSeatMatch.name) || (ownerMemberMatch && ownerMemberMatch.name) || rm.hostName || 'Owner').trim() || 'Owner')
    : String(rm.ownerName || '');
  const effectiveHostName = isOwnedRoom
    ? ownerName
    : (rm.activeHostName || rm.hostName || (seats['0'] && seats['0'].name) || (members[effectiveHostUid] && members[effectiveHostUid].name) || 'Owner');
  const ownerAvatar = String(
    (ownerSeatMatch && ownerSeatMatch.avatar) ||
    (ownerMemberMatch && ownerMemberMatch.avatar) ||
    rm.ownerAvatar ||
    (effectiveHostUid === uid && typeof me !== 'undefined' && me && me.avatar) ||
    (seats['0'] && seats['0'].avatar) ||
    'av_b1'
  );
  const ownerFrame = String(
    (ownerSeatMatch && ownerSeatMatch.frame) ||
    (ownerMemberMatch && ownerMemberMatch.frame) ||
    rm.ownerFrame ||
    (effectiveHostUid === uid && typeof me !== 'undefined' && me && me.frame) ||
    'none'
  );
  const rawVs = rm.videoSync && typeof rm.videoSync === 'object' ? rm.videoSync : null;
  const baseVideoSync = (window.ShowGamesRules && typeof window.ShowGamesRules.normalizeVideoSyncState === 'function')
    ? window.ShowGamesRules.normalizeVideoSyncState(rm.videoSync, rm.youtubeId || '')
    : (rawVs ? {
        kind: rawVs.kind === 'direct' || (!rawVs.videoId && rawVs.videoUrl) ? 'direct' : 'youtube',
        videoId: String(rawVs.videoId || rm.youtubeId || ''),
        videoUrl: String(rawVs.videoUrl || ''),
        playing: Boolean(rawVs.playing),
        seekSec: Math.max(0, Number(rawVs.seekSec || 0)),
        durationSec: Math.max(0, Number(rawVs.durationSec || 0)),
        playbackRate: Math.min(2, Math.max(0.5, Number(rawVs.playbackRate || 1))),
        updatedAt: Number(rawVs.updatedAt || now),
        updatedBy: String(rawVs.updatedBy || ''),
        seq: Math.max(0, Math.floor(Number(rawVs.seq || 0)))
      } : {
        kind: 'youtube',
        videoId: String(rm.youtubeId || ''),
        videoUrl: '',
        playing: false,
        seekSec: 0,
        durationSec: 0,
        playbackRate: 1,
        updatedAt: Number(rm.updatedAt || now),
        updatedBy: '',
        seq: 0
      });
  const videoSync = {
    ...baseVideoSync,
    kind: rawVs && rawVs.kind === 'yt_search' ? 'yt_search' : baseVideoSync.kind,
    searchQuery: String((rawVs && rawVs.searchQuery) || '')
  };

  const videoViewerStates = rm.videoViewerStates && typeof rm.videoViewerStates === 'object'
    ? { ...rm.videoViewerStates }
    : {};

  const rawQueueSource = Array.isArray(rm.queue) && rm.queue.length
    ? rm.queue
    : (Array.isArray(rm.musicQueue) ? rm.musicQueue : []);
  const normQueue = (PMC() && typeof PMC().normalizeMusicQueue === 'function')
    ? PMC().normalizeMusicQueue(rawQueueSource)
    : rawQueueSource;
  const rawQIdx = rm.queueIndex != null ? rm.queueIndex : rm.musicQueueIndex;
  const normQueueIndex = Number.isFinite(Number(rawQIdx))
    ? Number(rawQIdx)
    : (normQueue.length ? 0 : -1);
  const mediaPlayMode = rm.mediaPlayMode === 'video'
    ? 'video'
    : (rm.mediaPlayMode === 'audio' ? 'audio' : (mode === 'video' ? 'video' : 'audio'));

  const fixedId = isOwnedRoom ? String(rm.fixedId || rm.shortId || makeRoomShortId(rm.id)) : String(rm.fixedId || '');
  const safeAdmins = Array.isArray(rm.admins)
    ? [...new Set(rm.admins.filter(x => x && x !== effectiveHostUid && x !== ownerUid))].slice(0, 3)
    : [];
  const safeStatus = rm.status === 'closed' ? 'closed' : (rm.status === 'idle' && isOwnedRoom ? 'idle' : 'active');

  const extrasCfg = (window.PartyRoomExtrasRules && typeof window.PartyRoomExtrasRules.normalizeRoomSettings === 'function')
    ? window.PartyRoomExtrasRules.normalizeRoomSettings(rm)
    : {
        partnerSeat: Boolean(rm.partnerSeat),
        ownerSideSeat: Boolean(rm.ownerSideSeat),
        banTextChat: Boolean(rm.banTextChat),
        banPhotoChat: Boolean(rm.banPhotoChat),
        banRedPacket: Boolean(rm.banRedPacket),
        giftSoundsOn: rm.giftSoundsOn !== false,
        rallyReceiveOn: rm.rallyReceiveOn !== false,
        region: rm.region || 'India',
        volume: Number.isFinite(Number(rm.volume)) ? Number(rm.volume) : 75,
        blocklist: Array.isArray(rm.blocklist) ? rm.blocklist : [],
        operationLog: Array.isArray(rm.operationLog) ? rm.operationLog : []
      };

  return {
    ...rm,
    id: rm.id || ('pr_' + now.toString(36)),
    shortId: fixedId || rm.shortId || makeRoomShortId(rm.id),
    fixedId,
    isOwnedRoom,
    isAdvanced: isOwnedRoom,
    ownerUid,
    ownerName,
    ownerAvatar,
    ownerFrame,
    status: safeStatus,
    title: rm.title || 'Voice Lounge',
    tag: rm.tag || (mode === 'video' ? 'Video' : (mode === 'games' ? 'Game' : 'Friends')),
    cover,
    mode,
    modeUpdatedAt: Number(rm.modeUpdatedAt || 0),
    background,
    backgroundExpiresAt: Number(rm.backgroundExpiresAt || 0),
    password: String(rm.password || '').trim().slice(0, 20),
    creatorUid,
    hostUid: effectiveHostUid,
    hostName: effectiveHostName,
    activeHostUid: effectiveHostUid,
    activeHostName: effectiveHostName,
    admins: safeAdmins,
    followers: Array.isArray(rm.followers) ? rm.followers.filter(f => f && f.uid).slice(-200) : [],
    guards: Array.isArray(rm.guards) ? rm.guards.filter(g => g && g.uid).slice(-50) : [],
    micOrder: Array.isArray(rm.micOrder) ? rm.micOrder.filter(x => x && x.uid).slice(-20) : [],
    roomXp: Math.max(0, Math.floor(Number(rm.roomXp || 0))),
    boostedUntil: Number(rm.boostedUntil || 0),
    hqAudio: Boolean(rm.hqAudio),
    lastRallyAt: Number(rm.lastRallyAt || 0),
    partnerSeat: extrasCfg.partnerSeat,
    ownerSideSeat: Boolean(extrasCfg.ownerSideSeat),
    banTextChat: extrasCfg.banTextChat,
    banPhotoChat: extrasCfg.banPhotoChat,
    banRedPacket: extrasCfg.banRedPacket,
    giftSoundsOn: extrasCfg.giftSoundsOn,
    rallyReceiveOn: extrasCfg.rallyReceiveOn,
    region: extrasCfg.region,
    volume: extrasCfg.volume,
    roomRules: extrasCfg.roomRules || (rules && typeof rules.normalizeRoomRulesText === 'function' ? rules.normalizeRoomRulesText(rm.roomRules) : 'Be respectful on mic · Keep chat friendly & spam-free · Follow Room Owner & Admin guidelines.'),
    customBackgroundUrl: extrasCfg.customBackgroundUrl || (rules && typeof rules.sanitizeCustomBackgroundUrl === 'function' ? rules.sanitizeCustomBackgroundUrl(rm.customBackgroundUrl) : ''),
    blocklist: extrasCfg.blocklist,
    operationLog: extrasCfg.operationLog,
    pkSession: rm.pkSession && typeof rm.pkSession === 'object' ? rm.pkSession : null,
    kickedUids: Array.isArray(rm.kickedUids) ? [...new Set(rm.kickedUids)] : [],
    announcement: typeof rm.announcement === 'string' && rm.announcement.trim()
      ? rm.announcement
      : 'Seats 0-3 = Mic Speakers (max 4) · Other seats = Listeners.',
    lockedSeats: Array.isArray(rm.lockedSeats) ? [...new Set(rm.lockedSeats.map(Number).filter(n => n >= 1 && n < 12))] : [],
    queue: normQueue,
    queueIndex: normQueueIndex,
    musicQueue: normQueue,
    musicQueueIndex: normQueueIndex,
    mediaPlayMode,
    musicTrackId: String(rm.musicTrackId || ''),
    musicUrl: String(rm.musicUrl || ''),
    musicTitle: String(rm.musicTitle || ''),
    musicArtist: String(rm.musicArtist || ''),
    musicLanguage: String(rm.musicLanguage || ''),
    musicThumb: String(rm.musicThumb || ''),
    musicIsFallback: Boolean(rm.musicIsFallback),
    musicError: String(rm.musicError || ''),
    musicPlaying: Boolean(rm.musicPlaying),
    musicSync: (rm.musicSync && typeof rm.musicSync === 'object' && Number(rm.musicSync.baseAt) > 0)
      ? {
          key: String(rm.musicSync.key || '').slice(0, 300),
          basePos: Math.max(0, Number(rm.musicSync.basePos) || 0),
          baseAt: Number(rm.musicSync.baseAt) || 0,
          playing: Boolean(rm.musicSync.playing),
          by: String(rm.musicSync.by || '').slice(0, 80)
        }
      : null,
    videoTitle: String(rm.videoTitle || ''),
    youtubeId: videoSync.videoId,
    videoSync,
    videoViewerStates,
    acquaintState: (window.PartyModeStagesRules && typeof window.PartyModeStagesRules.normalizeAcquaintState === 'function')
      ? window.PartyModeStagesRules.normalizeAcquaintState(rm.acquaintState)
      : (rm.acquaintState || null),
    auctionState: (window.PartyModeStagesRules && typeof window.PartyModeStagesRules.normalizeAuctionState === 'function')
      ? window.PartyModeStagesRules.normalizeAuctionState(rm.auctionState)
      : (rm.auctionState || null),
    gamesStageState: (window.PartyModeStagesRules && typeof window.PartyModeStagesRules.normalizeGamesStageState === 'function')
      ? window.PartyModeStagesRules.normalizeGamesStageState(rm.gamesStageState)
      : (rm.gamesStageState || null),
    seats,
    members,
    reactions: Array.isArray(rm.reactions) ? rm.reactions.slice(-24) : [],
    chat: Array.isArray(rm.chat) ? rm.chat.slice(-45) : []
  };
}

function buildSeedPartyRooms() {
  const now = Date.now();
  return [
    normalizePartyRoom({
      id: 'pr_seed_tensura',
      shortId: '882410',
      isSeed: true,
      title: 'Tensura Voice Lounge',
      tag: 'Friends',
      mode: 'normal',
      background: 'club',
      hostUid: 'bot_aria',
      hostName: 'Aria Nova',
      admins: [],
      seats: {
        '0': { uid: 'bot_aria', name: 'Aria Nova', avatar: 'av_g1', frame: 'fx_gold', muted: false, speaking: true, joinedAt: now - 40000, lastSeen: now }
      },
      members: {
        bot_aria: { uid: 'bot_aria', name: 'Aria Nova', avatar: 'av_g1', frame: 'fx_gold', seatIdx: 0, joinedAt: now - 40000, lastSeen: now, connected: true }
      },
      chat: [{ id: 's1', type: 'sys', text: 'Seats 0-3 are Mic Seats (max 4). Other seats are Listeners.', ts: now - 30000 }],
      createdAt: now - 50000,
      updatedAt: now
    })
  ];
}

let partyRooms = ls.get('sg_party_rooms', null);
const partySeedsCleared = () => ls.get('sg_party_seeds_cleared', '') === '1';
if (!Array.isArray(partyRooms)) {
  partyRooms = partySeedsCleared() ? [] : buildSeedPartyRooms();
  ls.set('sg_party_rooms', partyRooms);
} else {
  partyRooms = partyRooms
    .map(normalizePartyRoom)
    .filter(r => r && r.status !== 'closed');
  if (!partyRooms.length && !partySeedsCleared()) {
    partyRooms = buildSeedPartyRooms();
    ls.set('sg_party_rooms', partyRooms);
  }
}

function isFakeOrStalePartyRoom(rm) {
  if (!rm || !rm.id) return true;
  if (rm.status === 'closed') return true;
  const id = String(rm.id);
  const now = Date.now();
  if (id.startsWith('pr_seed_') || /^(seed_|fake_|test_)/i.test(id)) return true;
  if (rm.isSeed || rm.isFake || rm.isDemo) return true;
  if (rm.expiresAt && Number(rm.expiresAt) <= now) return true;
  const hostUid = String(rm.hostUid || '');
  const isBotHost = /^(bot_|demo_|fake_)/i.test(hostUid);
  const seats = Object.values(normalizePartySeats(rm.seats)).filter(Boolean);
  const rules = PRR();
  const activeMembers = rules ? rules.getOrderedActiveMembers(rm, now, rules.DEFAULT_STALE_MS) : seats;
  const realActive = activeMembers.filter(m => m && m.uid && !/^(bot_|demo_|fake_)/i.test(String(m.uid)));
  if (isBotHost && realActive.length === 0) return true;
  if (activeMembers.length === 0) return true;
  const ageMs = now - Number(rm.updatedAt || rm.createdAt || 0);
  if (ageMs > 2 * 60 * 60 * 1000 && realActive.length === 0) return true;
  return false;
}
window.isFakeOrStalePartyRoom = isFakeOrStalePartyRoom;

async function clearFakeVoiceRooms() {
  const isDev = typeof isDevSession === 'function' ? isDevSession() : (typeof devMode !== 'undefined' && devMode);
  if (!isDev) {
    if (typeof toast === 'function') toast('Developer only tool');
    return 0;
  }
  ls.set('sg_party_seeds_cleared', '1');
  const toDeleteIds = new Set();
  const kept = [];

  (partyRooms || []).forEach(rm => {
    if (isFakeOrStalePartyRoom(rm)) {
      if (rm && rm.id) toDeleteIds.add(String(rm.id));
    } else {
      kept.push(rm);
    }
  });

  if (typeof online !== 'undefined' && online && typeof db !== 'undefined' && db && typeof F !== 'undefined' && F && typeof F.getDocs === 'function') {
    try {
      const snap = await F.getDocs(F.collection(db, 'party_rooms'));
      snap.forEach(docSnap => {
        const data = { id: docSnap.id, ...(docSnap.data() || {}) };
        if (isFakeOrStalePartyRoom(data)) {
          toDeleteIds.add(String(docSnap.id));
        }
      });
    } catch (err) {
      console.warn('clearFakeVoiceRooms scan skipped:', err?.message || err);
    }
  }

  for (const rid of toDeleteIds) {
    if (activePartyRoomId === rid || minimizedPartyRoomId === rid) {
      if (typeof closePartyRoom === 'function') closePartyRoom({ skipLeavePersist: true });
    }
    if (typeof dbOp === 'function' && typeof db !== 'undefined' && db && typeof F !== 'undefined' && F) {
      dbOp(() => F.deleteDoc(F.doc(db, 'party_rooms', rid)));
    }
  }

  partyRooms = kept;
  savePartyRoomsLocal();
  renderPartyHub();
  if (typeof toast === 'function') {
    toast(toDeleteIds.size
      ? `🧹 Cleared ${toDeleteIds.size} fake/stale voice room${toDeleteIds.size > 1 ? 's' : ''}!`
      : '✓ No fake or stale voice rooms found');
  }
  return toDeleteIds.size;
}
window.clearFakeVoiceRooms = clearFakeVoiceRooms;

let activePartyRoomId = null;
let minimizedPartyRoomId = null;
let partySpeakerOn = true;

function getCurrentVrRoomId() {
  return activePartyRoomId || minimizedPartyRoomId || null;
}

function isVrSessionActive() {
  const rules = PRR();
  if (rules && typeof rules.shouldBlockGameLaunchForVr === 'function') {
    return rules.shouldBlockGameLaunchForVr({ activePartyRoomId, minimizedPartyRoomId, bypassVrGuard: false });
  }
  return Boolean(activePartyRoomId || minimizedPartyRoomId);
}
window.isVrSessionActive = isVrSessionActive;

/* ===== Shared room music timeline =====
   Everyone in the room (including people who join later) plays the same second of the song.
   The room stores { key, basePos, baseAt, playing }: "at server-time baseAt the track was at basePos".
   Listeners compute  now - baseAt + basePos  and jump there. PartyClock removes phone clock differences. */
const PartyClock = (() => {
  let offset = 0;
  function measure() {
    try {
      if (typeof fetch !== 'function') return;
      const t0 = Date.now();
      fetch(window.location.href.split('#')[0], { method: 'HEAD', cache: 'no-store' }).then((r) => {
        const t1 = Date.now();
        const d = r && r.headers && r.headers.get('date');
        const sv = d ? new Date(d).getTime() : NaN;
        if (Number.isFinite(sv)) {
          const est = (sv + 500) - (t0 + t1) / 2; // Date header is truncated to whole seconds
          if (Math.abs(est) < 6 * 3600 * 1000) offset = est;
        }
      }).catch(() => {});
    } catch {}
  }
  measure();
  setInterval(measure, 10 * 60 * 1000);
  return { now: () => Date.now() + offset, offset: () => offset };
})();

function partyMusicKey(rm) {
  return String((rm && (rm.musicTrackId || rm.musicUrl)) || '');
}

function getMusicSyncTarget(rm, durSec, loop) {
  const sy = rm && rm.musicSync;
  if (!sy || typeof sy !== 'object') return null;
  const key = partyMusicKey(rm);
  if (!key || String(sy.key || '') !== key) return null;
  const baseAt = Number(sy.baseAt || 0);
  if (!(baseAt > 0)) return null;
  const basePos = Math.max(0, Number(sy.basePos) || 0);
  let t = sy.playing ? basePos + Math.max(0, (PartyClock.now() - baseAt) / 1000) : basePos;
  const dur = Number(durSec) || 0;
  if (dur > 5 && t >= dur) t = loop ? (t % dur) : Math.max(0, dur - 1);
  return { targetSec: t, baseAt, playing: Boolean(sy.playing) };
}

function stampMusicSync(rm, posSec, playing) {
  if (!rm) return;
  rm.musicSync = {
    key: partyMusicKey(rm),
    basePos: Math.max(0, Math.round((Number(posSec) || 0) * 10) / 10),
    baseAt: PartyClock.now(),
    playing: Boolean(playing),
    by: (typeof uid !== 'undefined' && uid) || ''
  };
}

/* Position (sec) of the shared timeline right now, falling back to what this device is playing. */
function currentSharedMusicPos(rm) {
  const t = getMusicSyncTarget(rm, Number(rm && rm.musicDurationSec) || 0, false);
  if (t) return t.targetSec;
  try {
    const st = PartyAudioPlayer.getState();
    if (st && st.url && rm && st.url === rm.musicUrl) return Number(st.progress && st.progress.currentSec) || 0;
  } catch {}
  return 0;
}

/* ===== Cross-Tab & Multi-Window Live Room Sync Channel (Chat + Reactions + Lifecycle) ===== */
let partyRoomBc = null;
const partyBcMsgsByRoom = new Map();
const partyBcReactionsByRoom = new Map();
const seenPartyReactionIds = new Set();
const activeSeatReactions = new Map(); // uid -> { emoji, expiresAt }

function postPartyRoomBroadcast(payload) {
  if (!payload || !payload.roomId) return;
  const wrapped = { ...payload, fromUid: uid, ts: Date.now() };
  try {
    if (partyRoomBc) partyRoomBc.postMessage(wrapped);
    localStorage.setItem('sg_party_room_ping', JSON.stringify(wrapped));
  } catch {}
}

function initPartyRoomBroadcastChannel() {
  if (!partyRoomBc && typeof BroadcastChannel !== 'undefined') {
    try {
      partyRoomBc = new BroadcastChannel('sg_party_room_sync');
      partyRoomBc.onmessage = ev => handleIncomingPartyRoomBroadcast(ev?.data);
    } catch {}
  }
  if (!window.__sgPartyRoomStorageBound) {
    window.__sgPartyRoomStorageBound = true;
    window.addEventListener('storage', ev => {
      if (ev.key !== 'sg_party_room_ping' || !ev.newValue) return;
      try { handleIncomingPartyRoomBroadcast(JSON.parse(ev.newValue)); } catch {}
    });
  }
}

function handleIncomingPartyRoomBroadcast(payload) {
  if (!payload || !payload.roomId) return;
  const rid = String(payload.roomId);
  const kind = payload.kind || '';

  if (kind === 'room_closed') {
    partyRooms = partyRooms.filter(r => r && r.id !== rid);
    savePartyRoomsLocal();
    if (activePartyRoomId === rid || minimizedPartyRoomId === rid) {
      closePartyRoom({ skipLeavePersist: true });
      if (typeof toast === 'function') toast('Voice room closed (no active members)');
    }
    renderPartyHub();
    return;
  }

  let rm = partyRooms.find(r => r && r.id === rid);

  if (kind === 'chat' && payload.message && payload.message.id) {
    const list = partyBcMsgsByRoom.get(rid) || [];
    if (!list.some(m => m && m.id === payload.message.id)) {
      partyBcMsgsByRoom.set(rid, [...list, payload.message].slice(-60));
    }
    if (rm) {
      const rules = PRR();
      rm.chat = rules
        ? rules.mergeRoomChatMessages([rm.chat, [payload.message]], Array.from(partyDeletedMsgIds), 45)
        : [...(rm.chat || []).filter(m => m && m.id !== payload.message.id), payload.message].slice(-45);
      savePartyRoomsLocal();
      if (activePartyRoomId === rid) renderPartyChatFeedOnly(rm);
    }
    return;
  }

  if (kind === 'reaction' && payload.reaction && payload.reaction.id) {
    const rx = payload.reaction;
    const list = partyBcReactionsByRoom.get(rid) || [];
    if (!list.some(r => r && r.id === rx.id)) {
      partyBcReactionsByRoom.set(rid, [...list, rx].slice(-30));
    }
    if (rm) {
      const rules = PRR();
      rm.reactions = rules
        ? rules.mergeRoomReactions([rm.reactions, [rx]], 24)
        : [...(rm.reactions || []).filter(r => r && r.id !== rx.id), rx].slice(-24);
      // Isolated reaction overlay only: never serialize room or re-render stage/mode!
      if (activePartyRoomId === rid) {
        triggerPartyReactionFx(rm, rx);
      }
    }
    return;
  }

  if (kind === 'room_update' && payload.room) {
    const incoming = normalizePartyRoom(payload.room);
    if (!incoming) return;
    if (incoming.status === 'closed') {
      handleIncomingPartyRoomBroadcast({ kind: 'room_closed', roomId: rid });
      return;
    }
    const rules = PRR();
    if (rm && rules) {
      incoming.chat = rules.mergeRoomChatMessages([rm.chat, incoming.chat], Array.from(partyDeletedMsgIds), 45);
      incoming.reactions = rules.mergeRoomReactions([rm.reactions, incoming.reactions], 24);
      if (typeof rules.resolveSafeRoomMode === 'function') {
        const safeM = rules.resolveSafeRoomMode(rm, incoming, Date.now());
        incoming.mode = safeM.mode;
        incoming.mediaPlayMode = safeM.mediaPlayMode;
        incoming.modeUpdatedAt = safeM.modeUpdatedAt;
      }
    }
    const idx = partyRooms.findIndex(r => r && r.id === rid);
    if (idx >= 0) partyRooms[idx] = incoming;
    else partyRooms = [incoming, ...partyRooms].slice(0, 24);
    savePartyRoomsLocal();
    if (activePartyRoomId === rid) {
      PartyAudioPlayer.syncFromRoom(incoming);
      syncReactionsFromList(incoming, incoming.reactions);
      renderFullScreenPartyRoom();
    } else if (minimizedPartyRoomId === rid) {
      PartyAudioPlayer.syncFromRoom(incoming);
      renderFloatingVrPill();
    }
    renderPartyHub();
  }
}

/* ===== Real Full-Song Dual-Engine Background Audio Player (Persistent Global #bgAudioPlayer + Media Session API + Hidden 1x1 YouTube Audio Engine) ===== */
const PartyAudioPlayer = (() => {
  let el = null;
  let activeEngine = ''; // 'html5' | 'yt_audio' | ''
  let currentUrl = '';
  let currentTrackId = '';
  let currentMeta = { title: '', artist: '', album: '', artworkUrl: '' };
  let expectedDurationSec = 0;
  let wantPlaying = false;
  let wantLoop = true;
  let volume01 = 0.65;
  let voiceDuckFactor = 1;
  let targetDuckFactor = 1;
  let duckRampIv = 0;
  let onEndedCb = null;
  let onErrorCb = null;
  let mediaHandlers = { onPlay: null, onPause: null, onPrev: null, onNext: null, onSeek: null };
  let mediaSessionBound = false;
  let wakeLockEnabled = false;
  let wakeLockSentinel = null;
  let wakeLockVisBound = false;
  let bgVisGuardBound = false;
  let explicitUserPause = false;
  let bgResumeAttempts = 0;
  let bgResumeTimer = 0;
  let keepAliveEl = null;
  let silentKeepAliveUri = '';
  let lastPositionSyncAt = 0;
  let lastError = null;
  let isAudioScrubbing = false;
  let progressIv = 0;
  let pendingSeekSec = 0;
  let pendingSeekAt = 0;
  let gestureResyncArmed = false;
  let lastAppliedSyncAt = 0;

  function takePendingSeek() {
    if (!(pendingSeekSec > 0.5)) { pendingSeekSec = 0; return 0; }
    const t = pendingSeekSec + Math.max(0, (Date.now() - pendingSeekAt) / 1000);
    pendingSeekSec = 0;
    return t;
  }

  /* Browsers block autoplay without a tap. A late joiner would then sit silent forever,
     so we wait for the first tap anywhere and re-sync to the live room position. */
  function armGestureResync() {
    if (gestureResyncArmed || typeof document === 'undefined') return;
    gestureResyncArmed = true;
    try { if (typeof toast === 'function') toast('🎵 Tap anywhere to start the room music'); } catch {}
    const evs = ['pointerdown', 'touchend', 'click', 'keydown'];
    const go = () => {
      evs.forEach((e) => document.removeEventListener(e, go, true));
      gestureResyncArmed = false;
      try {
        const rm = (typeof partyRooms !== 'undefined' ? partyRooms : []).find(r => r && r.id === activePartyRoomId);
        if (!rm || !rm.musicPlaying) return;
        const t = getMusicSyncTarget(rm, expectedDurationSec, wantLoop);
        explicitUserPause = false;
        wantPlaying = true;
        if (activeEngine === 'html5' && el) {
          if (t && Math.abs((el.currentTime || 0) - t.targetSec) > 1.5) { try { el.currentTime = t.targetSec; } catch {} }
          el.play().catch(() => {});
        } else if (activeEngine === 'yt_audio' && ytPlayer && ytReady) {
          if (t) { try { ytPlayer.seekTo(t.targetSec, true); } catch {} }
          try { ytPlayer.playVideo(); } catch {}
        } else {
          syncFromRoom(rm);
        }
      } catch {}
    };
    evs.forEach((e) => document.addEventListener(e, go, true));
  }

  function syncMediaSessionMetadata(metaOverride) {
    if (metaOverride && typeof metaOverride === 'object') {
      currentMeta = {
        title: metaOverride.title != null ? String(metaOverride.title) : currentMeta.title,
        artist: metaOverride.artist != null ? String(metaOverride.artist) : currentMeta.artist,
        album: metaOverride.album != null ? String(metaOverride.album) : currentMeta.album,
        artworkUrl: metaOverride.artworkUrl != null
          ? String(metaOverride.artworkUrl)
          : (metaOverride.thumbnail != null ? String(metaOverride.thumbnail) : currentMeta.artworkUrl)
      };
    }
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || typeof MediaMetadata !== 'function') return;
    try {
      const rules = typeof window !== 'undefined' ? window.BgAudioRules : null;
      const built = rules && typeof rules.buildMediaSessionMetadata === 'function'
        ? rules.buildMediaSessionMetadata(currentMeta, { baseHref: window.location.href })
        : {
            title: currentMeta.title || 'Study Game Audio',
            artist: currentMeta.artist || 'Study Game Party',
            album: currentMeta.album || 'Study Game MP3 Player',
            artwork: currentMeta.artworkUrl
              ? [{ src: currentMeta.artworkUrl, sizes: '512x512', type: 'image/png' }]
              : [
                  { src: new URL('icon-192.png', window.location.href).href, sizes: '192x192', type: 'image/png' },
                  { src: new URL('icon-512.png', window.location.href).href, sizes: '512x512', type: 'image/png' }
                ]
          };
      navigator.mediaSession.metadata = new MediaMetadata(built);
    } catch {}
  }

  function syncMediaSessionState(state) {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.playbackState = state || 'none';
    } catch {}
  }

  function syncMediaSessionPosition(force) {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || typeof navigator.mediaSession.setPositionState !== 'function') return;
    const now = Date.now();
    if (!force && now - lastPositionSyncAt < 1800) return;
    try {
      const p = getProgress();
      const rate = (activeEngine === 'html5' && el && Number.isFinite(el.playbackRate) && el.playbackRate > 0) ? el.playbackRate : 1;
      const rules = typeof window !== 'undefined' ? window.BgAudioRules : null;
      const posObj = rules && typeof rules.computeMediaSessionPosition === 'function'
        ? rules.computeMediaSessionPosition(p.currentSec, p.durationSec, rate)
        : (Number.isFinite(p.durationSec) && p.durationSec > 0
            ? { duration: p.durationSec, playbackRate: rate, position: Math.max(0, Math.min(p.durationSec, p.currentSec || 0)) }
            : null);
      if (posObj) {
        navigator.mediaSession.setPositionState(posObj);
        lastPositionSyncAt = now;
      }
    } catch {}
  }

  function ensureKeepAliveAudio() {
    if (keepAliveEl && keepAliveEl.isConnected) return keepAliveEl;
    if (typeof document === 'undefined' || !document.body) return null;
    keepAliveEl = document.getElementById('bgAudioKeepAlive');
    if (!keepAliveEl) {
      keepAliveEl = document.createElement('audio');
      keepAliveEl.id = 'bgAudioKeepAlive';
      keepAliveEl.controls = true;
      keepAliveEl.setAttribute('aria-hidden', 'true');
      keepAliveEl.setAttribute('tabindex', '-1');
      keepAliveEl.setAttribute('playsinline', '');
      keepAliveEl.setAttribute('webkit-playsinline', '');
      keepAliveEl.style.cssText = 'display:block !important;position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0.001;pointer-events:none;';
      document.body.appendChild(keepAliveEl);
    }
    keepAliveEl.loop = true;
    keepAliveEl.preload = 'auto';
    keepAliveEl.volume = 0.01;
    if (!silentKeepAliveUri) {
      const rules = typeof window !== 'undefined' ? window.BgAudioRules : null;
      if (rules && typeof rules.buildSilentKeepAliveWavDataUri === 'function') {
        silentKeepAliveUri = rules.buildSilentKeepAliveWavDataUri(0.5);
      }
    }
    if (silentKeepAliveUri && keepAliveEl.getAttribute('src') !== silentKeepAliveUri) {
      keepAliveEl.src = silentKeepAliveUri;
    }
    return keepAliveEl;
  }

  function startKeepAliveAudio() {
    if (!wantPlaying || explicitUserPause || !partySpeakerOn) return;
    const ka = ensureKeepAliveAudio();
    if (!ka || !ka.getAttribute('src')) return;
    ka.muted = false;
    ka.volume = 0.01;
    if (ka.paused) {
      try {
        const p = ka.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch {}
    }
  }

  function stopKeepAliveAudio() {
    if (!keepAliveEl) return;
    try { keepAliveEl.pause(); } catch {}
  }

  function attemptBackgroundResume(reason) {
    const rules = typeof window !== 'undefined' ? window.BgAudioRules : null;
    const isEnded = Boolean(activeEngine === 'html5' && el && el.ended);
    const shouldResume = rules && typeof rules.shouldAttemptBackgroundResume === 'function'
      ? rules.shouldAttemptBackgroundResume({
          wantPlaying,
          explicitUserPause,
          speakerOn: partySpeakerOn,
          ended: isEnded,
          attempts: bgResumeAttempts,
          maxAttempts: 4
        })
      : (wantPlaying && !explicitUserPause && partySpeakerOn && !isEnded && bgResumeAttempts < 4);
    if (!shouldResume) return false;
    bgResumeAttempts += 1;

    if (activeEngine === 'html5' && el && el.getAttribute('src') && el.paused && !el.ended) {
      el.muted = !partySpeakerOn;
      try {
        const p = el.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            bgResumeAttempts = 0;
            syncMediaSessionMetadata();
            syncMediaSessionState('playing');
            syncMediaSessionPosition(true);
          }).catch(() => {});
        }
      } catch {}
      return true;
    }

    if (activeEngine === 'yt_audio') {
      startKeepAliveAudio();
      if (ytPlayer && ytReady && typeof ytPlayer.playVideo === 'function') {
        try {
          applyYtAudioVolumeAndMute();
          ytPlayer.playVideo();
          syncMediaSessionMetadata();
          syncMediaSessionState('playing');
          syncMediaSessionPosition(true);
        } catch {}
        return true;
      }
    }
    return false;
  }

  function bindBackgroundVisibilityGuard() {
    if (bgVisGuardBound || typeof document === 'undefined') return;
    bgVisGuardBound = true;
    // CRITICAL: NEVER pause audio on visibilitychange/hidden/blur!
    // Instead, re-assert Media Session metadata/state and gently recover if mobile OS interrupts audio on screen lock.
    document.addEventListener('visibilitychange', () => {
      if (!wantPlaying || explicitUserPause || !partySpeakerOn) return;
      if (document.visibilityState === 'hidden') {
        syncMediaSessionMetadata();
        syncMediaSessionState('playing');
        syncMediaSessionPosition(true);
        if (activeEngine === 'yt_audio') startKeepAliveAudio();
        if (bgResumeTimer) clearTimeout(bgResumeTimer);
        bgResumeTimer = setTimeout(() => {
          bgResumeTimer = 0;
          if (!wantPlaying || explicitUserPause || !partySpeakerOn) return;
          if (activeEngine === 'html5' && el && el.paused && !el.ended) {
            attemptBackgroundResume('hidden_guard');
          } else if (activeEngine === 'yt_audio' && ytPlayer && ytReady && typeof ytPlayer.getPlayerState === 'function') {
            try {
              const st = Number(ytPlayer.getPlayerState());
              if (st === 2 || st === -1) attemptBackgroundResume('hidden_yt_guard');
            } catch {}
          }
        }, 320);
      } else {
        bgResumeAttempts = 0;
        if (wakeLockEnabled) requestWakeLock();
        syncMediaSessionMetadata();
        syncMediaSessionState('playing');
        syncMediaSessionPosition(true);
        if (activeEngine === 'html5' && el && el.paused && !el.ended) {
          attemptBackgroundResume('visible_recover');
        } else if (activeEngine === 'yt_audio' && ytPlayer && ytReady && typeof ytPlayer.getPlayerState === 'function') {
          try {
            const st = Number(ytPlayer.getPlayerState());
            if (st === 2) attemptBackgroundResume('visible_yt_recover');
          } catch {}
        }
      }
    });
    if (typeof window !== 'undefined') {
      window.addEventListener('pageshow', () => {
        if (!wantPlaying || explicitUserPause || !partySpeakerOn) return;
        bgResumeAttempts = 0;
        syncMediaSessionMetadata();
        syncMediaSessionState('playing');
        syncMediaSessionPosition(true);
        if (activeEngine === 'html5' && el && el.paused && !el.ended) {
          attemptBackgroundResume('pageshow_recover');
        }
      });
    }
  }

  function bindMediaSessionHandlers() {
    bindBackgroundVisibilityGuard();
    if (mediaSessionBound) return;
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || typeof navigator.mediaSession.setActionHandler !== 'function') return;
    mediaSessionBound = true;
    const setHandler = (action, fn) => {
      try { navigator.mediaSession.setActionHandler(action, fn); } catch {}
    };
    setHandler('play', () => {
      explicitUserPause = false;
      bgResumeAttempts = 0;
      if (typeof mediaHandlers.onPlay === 'function') mediaHandlers.onPlay();
      else setPlaying(true);
    });
    setHandler('pause', () => {
      // Explicit pause from lock-screen / notification / headset button
      explicitUserPause = true;
      if (typeof mediaHandlers.onPause === 'function') mediaHandlers.onPause();
      else setPlaying(false);
    });
    setHandler('stop', () => {
      explicitUserPause = true;
      if (typeof mediaHandlers.onPause === 'function') mediaHandlers.onPause();
      else setPlaying(false);
    });
    setHandler('previoustrack', () => {
      if (typeof mediaHandlers.onPrev === 'function') mediaHandlers.onPrev();
    });
    setHandler('nexttrack', () => {
      if (typeof mediaHandlers.onNext === 'function') mediaHandlers.onNext();
      else if (typeof onEndedCb === 'function') onEndedCb();
    });
    setHandler('seekbackward', (details) => {
      const offset = Number(details && details.seekOffset) || 10;
      const cur = getProgress().currentSec || 0;
      seekTo(Math.max(0, cur - offset));
    });
    setHandler('seekforward', (details) => {
      const offset = Number(details && details.seekOffset) || 10;
      const p = getProgress();
      const target = p.durationSec > 0 ? Math.min(p.durationSec, (p.currentSec || 0) + offset) : (p.currentSec || 0) + offset;
      seekTo(target);
    });
    setHandler('seekto', (details) => {
      if (!details || !Number.isFinite(details.seekTime)) return;
      seekTo(details.seekTime);
      if (typeof mediaHandlers.onSeek === 'function') mediaHandlers.onSeek(details.seekTime);
    });
  }

  async function requestWakeLock() {
    if (!wakeLockEnabled || !wantPlaying) return;
    if (typeof navigator === 'undefined' || !('wakeLock' in navigator) || !navigator.wakeLock) return;
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
    if (wakeLockSentinel) return;
    try {
      const sentinel = await navigator.wakeLock.request('screen');
      wakeLockSentinel = sentinel;
      sentinel.addEventListener('release', () => {
        if (wakeLockSentinel === sentinel) wakeLockSentinel = null;
      });
    } catch {
      // Optional Wake Lock failure never blocks background audio playback
    }
  }

  function releaseWakeLock() {
    if (!wakeLockSentinel) return;
    const s = wakeLockSentinel;
    wakeLockSentinel = null;
    try { s.release().catch(() => {}); } catch {}
  }

  function setWakeLockEnabled(enabled) {
    wakeLockEnabled = Boolean(enabled);
    if (!wakeLockVisBound && typeof document !== 'undefined') {
      wakeLockVisBound = true;
      // Note: NEVER pauses audio when hidden; only re-acquires optional Wake Lock when returning visible.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && wantPlaying && wakeLockEnabled) {
          requestWakeLock();
        }
      });
    }
    if (wakeLockEnabled && wantPlaying) requestWakeLock();
    else releaseWakeLock();
  }

  function getEffectiveVolume01() {
    return Math.max(0, Math.min(1, volume01 * voiceDuckFactor));
  }

  function applyEffectiveAudioVolume() {
    const eff = getEffectiveVolume01();
    try {
      if (el) el.volume = eff;
    } catch {}
    if (ytPlayer && ytReady && typeof ytPlayer.setVolume === 'function') {
      try { ytPlayer.setVolume(Math.round(eff * 100)); } catch {}
    }
  }

  function setVoiceDucking(factor01) {
    const clamped = Math.max(0.12, Math.min(1, Number.isFinite(Number(factor01)) ? Number(factor01) : 1));
    targetDuckFactor = clamped;
    if (Math.abs(voiceDuckFactor - targetDuckFactor) < 0.015) {
      voiceDuckFactor = targetDuckFactor;
      if (duckRampIv) { clearInterval(duckRampIv); duckRampIv = 0; }
      applyEffectiveAudioVolume();
      return;
    }
    if (duckRampIv) return;
    duckRampIv = setInterval(() => {
      const diff = targetDuckFactor - voiceDuckFactor;
      if (Math.abs(diff) < 0.025) {
        voiceDuckFactor = targetDuckFactor;
        clearInterval(duckRampIv);
        duckRampIv = 0;
      } else {
        voiceDuckFactor += diff * 0.36;
      }
      applyEffectiveAudioVolume();
    }, 45);
  }

  // Hidden offscreen 1x1 audio-only YouTube player state (zero big video box, plays FULL 3-6 min songs)
  let ytApiPromise = null;
  let ytHostEl = null;
  let ytPlayer = null;
  let ytReady = false;
  let ytCurrentVideoId = '';
  let ytCurrentSearchQuery = '';
  let ytPendingTarget = null; // { type: 'video', videoId } | { type: 'search', query }
  let ytSearchPlaylistMode = false;

  function isFakeAudioUrl(u) {
    const s = String(u || '').trim();
    if (!s) return true;
    return s.startsWith('synth://') || /soundhelix\.com/i.test(s);
  }

  function isPreview30sUrl(u) {
    const s = String(u || '').trim();
    if (!s) return false;
    const cat = typeof PMC === 'function' ? PMC() : null;
    if (cat && typeof cat.isPreview30sAudioUrl === 'function') return cat.isPreview30sAudioUrl(s);
    return /(?:audio-ssl\.itunes\.apple\.com|audio\.itunes\.apple\.com|mzstatic\.com\/.*\/(?:music|audio|mzaf)[^/]*\.m4a)/i.test(s);
  }

  function extractYtAudioId(u) {
    const s = String(u || '').trim();
    const m = /^yt-audio:\/\/([A-Za-z0-9_-]{11})$/i.exec(s);
    return m ? m[1] : '';
  }

  function extractYtAudioSearchQuery(u) {
    const s = String(u || '').trim();
    const m = /^yt-audio-search:\/\/(.+)$/i.exec(s);
    if (!m) return '';
    try { return decodeURIComponent(m[1]).trim(); } catch { return m[1].trim(); }
  }

  function fmtAudioClock(sec) {
    const t = Math.max(0, Math.floor(Number(sec) || 0));
    return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  }

  function loadAudioYtApi() {
    if (window.YT && typeof window.YT.Player === 'function') return Promise.resolve(window.YT);
    if (ytApiPromise) return ytApiPromise;
    ytApiPromise = new Promise(resolve => {
      let done = false;
      const finish = (val) => {
        if (done) return;
        done = true;
        resolve(val || null);
      };
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        try { if (typeof prevReady === 'function') prevReady(); } catch {}
        finish(window.YT || null);
      };
      if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        tag.async = true;
        tag.onerror = () => finish(null);
        document.head.appendChild(tag);
      }
      setTimeout(() => finish(window.YT && typeof window.YT.Player === 'function' ? window.YT : null), 4500);
    });
    return ytApiPromise;
  }

  function ensureHtml5() {
    bindBackgroundVisibilityGuard();
    if (!el || !el.isConnected) {
      el = document.getElementById('bgAudioPlayer');
      if (!el) {
        el = document.createElement('audio');
        el.id = 'bgAudioPlayer';
        document.body.appendChild(el);
      }
      // Keep audio element visually offscreen (1x1) with controls attr so UA audio:not([controls]){display:none!important} never disables background playback on screen lock
      el.controls = true;
      el.setAttribute('aria-hidden', 'true');
      el.setAttribute('tabindex', '-1');
      el.style.cssText = 'display:block !important;position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0.001;pointer-events:none;';
      el.setAttribute('playsinline', '');
      el.setAttribute('webkit-playsinline', '');
      el.preload = 'auto';
      el.loop = wantLoop;
      el.volume = getEffectiveVolume01();
      if (el.dataset.bgAudioBound !== '1') {
        el.dataset.bgAudioBound = '1';
        el.addEventListener('play', () => {
          if (activeEngine !== 'html5') return;
          explicitUserPause = false;
          bgResumeAttempts = 0;
          bindMediaSessionHandlers();
          syncMediaSessionMetadata();
          syncMediaSessionState('playing');
          requestWakeLock();
        });
        el.addEventListener('playing', () => {
          if (activeEngine !== 'html5') return;
          lastError = null;
          explicitUserPause = false;
          bgResumeAttempts = 0;
          bindMediaSessionHandlers();
          syncMediaSessionMetadata();
          syncMediaSessionState('playing');
          syncMediaSessionPosition(true);
          startProgressTick();
          updateProgressDom();
        });
        el.addEventListener('pause', () => {
          if (activeEngine !== 'html5') return;
          if (!el.ended) {
            // If paused unexpectedly by OS/screen-lock while user still wants playback, keep session alive and attempt resume
            if (wantPlaying && !explicitUserPause && partySpeakerOn) {
              if (bgResumeTimer) clearTimeout(bgResumeTimer);
              bgResumeTimer = setTimeout(() => {
                bgResumeTimer = 0;
                if (activeEngine === 'html5' && wantPlaying && !explicitUserPause && partySpeakerOn && el && el.paused && !el.ended) {
                  attemptBackgroundResume('os_pause_event');
                }
              }, 180);
              return;
            }
            syncMediaSessionState('paused');
            releaseWakeLock();
          }
        });
        el.addEventListener('loadedmetadata', () => {
          if (activeEngine !== 'html5') return;
          syncMediaSessionMetadata();
          syncMediaSessionPosition(true);
          updateProgressDom();
        });
        el.addEventListener('error', () => {
          if (activeEngine !== 'html5' || !wantPlaying || !currentUrl) return;
          const code = (el && el.error && el.error.code) ? Number(el.error.code) : 0;
          lastError = {
            url: currentUrl,
            trackId: currentTrackId,
            code,
            isYtAudio: false,
            message: code === 4
              ? 'Audio source unsupported or blocked'
              : 'Audio stream failed to load (network/CORS)'
          };
          if (typeof onErrorCb === 'function') onErrorCb(lastError);
        });
        el.addEventListener('ended', () => {
          if (activeEngine !== 'html5') return;
          if (typeof onEndedCb === 'function') onEndedCb();
        });
      }
    }
    return el;
  }

  function stopHtml5Only() {
    if (!el) return;
    try { el.pause(); el.removeAttribute('src'); el.load(); } catch {}
  }

  function ensureHiddenYtHost() {
    if (ytHostEl && ytHostEl.isConnected) return ytHostEl;
    ytHostEl = document.getElementById('sgPartyHiddenYtHost');
    if (!ytHostEl) {
      ytHostEl = document.createElement('div');
      ytHostEl.id = 'sgPartyHiddenYtHost';
      ytHostEl.setAttribute('aria-hidden', 'true');
      ytHostEl.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0.01;pointer-events:none;overflow:hidden;z-index:-1;';
      document.body.appendChild(ytHostEl);
    }
    return ytHostEl;
  }

  function stopHiddenYtOnly() {
    ytPendingTarget = null;
    ytCurrentVideoId = '';
    ytCurrentSearchQuery = '';
    ytSearchPlaylistMode = false;
    if (ytPlayer) {
      try {
        if (typeof ytPlayer.stopVideo === 'function') ytPlayer.stopVideo();
        else if (typeof ytPlayer.pauseVideo === 'function') ytPlayer.pauseVideo();
      } catch {}
    }
  }

  function applyYtAudioVolumeAndMute() {
    if (!ytPlayer || !ytReady) return;
    try {
      if (typeof ytPlayer.setVolume === 'function') ytPlayer.setVolume(Math.round(getEffectiveVolume01() * 100));
      if (partySpeakerOn && typeof ytPlayer.unMute === 'function') ytPlayer.unMute();
      else if (!partySpeakerOn && typeof ytPlayer.mute === 'function') ytPlayer.mute();
    } catch {}
  }

  function applyTargetToReadyYtPlayer(target, forceReload) {
    if (!ytPlayer || !ytReady || !target) return;
    applyYtAudioVolumeAndMute();
    if (target.type === 'search') {
      const sameSearch = ytSearchPlaylistMode && ytCurrentSearchQuery === target.query;
      if (!sameSearch || forceReload) {
        ytSearchPlaylistMode = true;
        ytCurrentSearchQuery = target.query;
        ytCurrentVideoId = '';
        try {
          if (wantPlaying && partySpeakerOn && typeof ytPlayer.loadPlaylist === 'function') {
            ytPlayer.loadPlaylist({ listType: 'search', list: target.query, index: 0, startSeconds: 0 });
          } else if (typeof ytPlayer.cuePlaylist === 'function') {
            ytPlayer.cuePlaylist({ listType: 'search', list: target.query, index: 0, startSeconds: 0 });
          }
        } catch {}
      } else {
        try {
          if (wantPlaying && partySpeakerOn && typeof ytPlayer.playVideo === 'function') ytPlayer.playVideo();
          else if (typeof ytPlayer.pauseVideo === 'function') ytPlayer.pauseVideo();
        } catch {}
      }
    } else {
      const sameVid = !ytSearchPlaylistMode && ytCurrentVideoId === target.videoId;
      if (!sameVid || forceReload) {
        ytSearchPlaylistMode = false;
        ytCurrentSearchQuery = '';
        ytCurrentVideoId = target.videoId;
        try {
          if (wantPlaying && partySpeakerOn && typeof ytPlayer.loadVideoById === 'function') {
            ytPlayer.loadVideoById({ videoId: target.videoId, startSeconds: 0 });
          } else if (typeof ytPlayer.cueVideoById === 'function') {
            ytPlayer.cueVideoById({ videoId: target.videoId, startSeconds: 0 });
          }
        } catch {}
      } else {
        try {
          if (wantPlaying && partySpeakerOn && typeof ytPlayer.playVideo === 'function') ytPlayer.playVideo();
          else if (typeof ytPlayer.pauseVideo === 'function') ytPlayer.pauseVideo();
        } catch {}
      }
    }
    startProgressTick();
    updateProgressDom();
  }

  function playHiddenYtTarget(target, forceReload) {
    if (!target) return;
    ytPendingTarget = target;
    if (ytPlayer && ytReady) {
      applyTargetToReadyYtPlayer(target, forceReload);
      return;
    }

    const host = ensureHiddenYtHost();
    loadAudioYtApi().then((YT) => {
      if (!YT || typeof YT.Player !== 'function') return;
      if (activeEngine !== 'yt_audio' || !ytPendingTarget) return;
      if (ytPlayer && ytReady) {
        applyTargetToReadyYtPlayer(ytPendingTarget, true);
        return;
      }
      const initialTarget = ytPendingTarget;
      host.innerHTML = '';
      const slot = document.createElement('div');
      slot.id = 'sgPartyHiddenYtFrame';
      host.appendChild(slot);

      const playerVars = {
        autoplay: wantPlaying && partySpeakerOn ? 1 : 0,
        controls: 0,
        disablekb: 1,
        fs: 0,
        modestbranding: 1,
        playsinline: 1,
        rel: 0,
        origin: window.location.origin
      };
      const config = {
        width: '1',
        height: '1',
        playerVars,
        events: {
          onReady: (ev) => {
            ytReady = true;
            ytPlayer = ev.target || ytPlayer;
            try {
              const iframe = typeof ytPlayer.getIframe === 'function' ? ytPlayer.getIframe() : null;
              if (iframe) iframe.setAttribute('allow', 'autoplay; encrypted-media');
            } catch {}
            applyYtAudioVolumeAndMute();
            if (activeEngine !== 'yt_audio') {
              stopHiddenYtOnly();
              return;
            }
            const pendingChanged = ytPendingTarget && (
              (ytPendingTarget.type === 'video' && (ytSearchPlaylistMode || ytPendingTarget.videoId !== ytCurrentVideoId)) ||
              (ytPendingTarget.type === 'search' && (!ytSearchPlaylistMode || ytPendingTarget.query !== ytCurrentSearchQuery))
            );
            if (pendingChanged) {
              applyTargetToReadyYtPlayer(ytPendingTarget, true);
              return;
            }
            try {
              if (wantPlaying && partySpeakerOn) ytPlayer.playVideo();
              else ytPlayer.pauseVideo();
            } catch {}
            startProgressTick();
            updateProgressDom();
          },
          onStateChange: (ev) => {
            if (activeEngine !== 'yt_audio') return;
            const st = Number(ev && ev.data);
            if (st === 1) {
              lastError = null;
              explicitUserPause = false;
              bgResumeAttempts = 0;
              // If YouTube search playlist auto-jumped to search result #2 after song 0 finished, keep our Room Playlist in charge!
              if (ytSearchPlaylistMode && typeof ytPlayer.getPlaylistIndex === 'function') {
                const plIdx = Number(ytPlayer.getPlaylistIndex());
                if (Number.isFinite(plIdx) && plIdx > 0) {
                  if (wantLoop && typeof ytPlayer.playVideoAt === 'function') {
                    try { ytPlayer.playVideoAt(0); } catch {}
                  } else if (typeof onEndedCb === 'function') {
                    onEndedCb();
                  }
                  return;
                }
              }
              if (pendingSeekSec > 0.5) {
                const jumpTo = takePendingSeek();
                if (jumpTo > 0) { try { ytPlayer.seekTo(jumpTo, true); } catch {} }
              }
              bindMediaSessionHandlers();
              syncMediaSessionMetadata();
              syncMediaSessionState('playing');
              syncMediaSessionPosition(true);
              startKeepAliveAudio();
              startProgressTick();
              updateProgressDom();
            } else if (st === 2) {
              if (wantPlaying && !explicitUserPause && partySpeakerOn) {
                if (bgResumeTimer) clearTimeout(bgResumeTimer);
                bgResumeTimer = setTimeout(() => {
                  bgResumeTimer = 0;
                  if (activeEngine === 'yt_audio' && wantPlaying && !explicitUserPause && partySpeakerOn) {
                    attemptBackgroundResume('yt_os_pause');
                  }
                }, 220);
              } else {
                stopKeepAliveAudio();
                syncMediaSessionState('paused');
              }
            } else if (st === 0) {
              if (wantLoop) {
                try {
                  if (typeof ytPlayer.seekTo === 'function') ytPlayer.seekTo(0, true);
                  if (wantPlaying && partySpeakerOn && typeof ytPlayer.playVideo === 'function') ytPlayer.playVideo();
                } catch {}
              } else if (typeof onEndedCb === 'function') {
                onEndedCb();
              }
            }
          },
          onError: (ev) => {
            if (activeEngine !== 'yt_audio' || !wantPlaying) return;
            const code = Number((ev && ev.data) || 150);
            lastError = {
              url: currentUrl,
              trackId: currentTrackId,
              videoId: ytCurrentVideoId,
              code,
              isYtAudio: true,
              message: 'YouTube audio stream unavailable or restricted'
            };
            if (typeof onErrorCb === 'function') onErrorCb(lastError);
          }
        }
      };

      if (initialTarget.type === 'search') {
        ytSearchPlaylistMode = true;
        ytCurrentSearchQuery = initialTarget.query;
        ytCurrentVideoId = '';
        playerVars.listType = 'search';
        playerVars.list = initialTarget.query;
      } else {
        ytSearchPlaylistMode = false;
        ytCurrentSearchQuery = '';
        ytCurrentVideoId = initialTarget.videoId;
        config.videoId = initialTarget.videoId;
      }

      try {
        ytPlayer = new YT.Player(slot, config);
      } catch {}
    });
  }

  function getProgress() {
    let cur = 0;
    let dur = 0;
    try {
      if (activeEngine === 'html5' && el) {
        cur = Number.isFinite(el.currentTime) ? el.currentTime : 0;
        dur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 0;
      } else if (activeEngine === 'yt_audio' && ytPlayer && ytReady) {
        if (typeof ytPlayer.getCurrentTime === 'function') {
          const c = Number(ytPlayer.getCurrentTime());
          if (Number.isFinite(c) && c >= 0) cur = c;
        }
        if (typeof ytPlayer.getDuration === 'function') {
          const d = Number(ytPlayer.getDuration());
          if (Number.isFinite(d) && d > 0) dur = d;
        }
      }
    } catch {}
    // While full-song metadata is initializing, fall back to the track's true full duration (never 0:30 preview!)
    if (dur <= 0 && expectedDurationSec > 0) {
      dur = expectedDurationSec;
    }
    const pct = dur > 0 ? Math.max(0, Math.min(100, (cur / dur) * 100)) : 0;
    return { currentSec: cur, durationSec: dur, pct, engine: activeEngine };
  }

  function updateProgressDom() {
    if (isAudioScrubbing) return;
    const root = document.getElementById('partyFsRoot');
    if (!root || root.hidden) return;
    const scrub = root.querySelector('[data-audio-scrub]');
    const timeEl = root.querySelector('[data-audio-time]');
    if (!scrub && !timeEl) return;
    const p = getProgress();
    if (scrub && p.durationSec > 0) {
      const maxVal = Math.max(1, Math.round(p.durationSec));
      const curVal = Math.min(maxVal, Math.max(0, Math.round(p.currentSec)));
      scrub.max = String(maxVal);
      scrub.value = String(curVal);
    }
    if (timeEl) {
      if (p.durationSec > 0) {
        timeEl.textContent = `${fmtAudioClock(p.currentSec)} / ${fmtAudioClock(p.durationSec)}`;
      } else if (p.currentSec > 0) {
        const parts = String(timeEl.textContent || '').split('/');
        const rhs = (parts[1] || '0:00').trim();
        timeEl.textContent = `${fmtAudioClock(p.currentSec)} / ${rhs}`;
      }
    }
  }

  function startProgressTick() {
    if (progressIv) return;
    progressIv = setInterval(() => {
      if (!activeEngine || (!wantPlaying && !isAudioScrubbing)) {
        stopProgressTick();
        return;
      }
      updateProgressDom();
      if (wantPlaying) syncMediaSessionPosition(false);
    }, 500);
  }

  function stopProgressTick() {
    if (progressIv) {
      clearInterval(progressIv);
      progressIv = 0;
    }
  }

  function setScrubbing(flag) {
    isAudioScrubbing = Boolean(flag);
  }

  function seekTo(sec) {
    const target = Math.max(0, Number(sec) || 0);
    try {
      if (activeEngine === 'html5' && el && Number.isFinite(el.duration) && el.duration > 0) {
        el.currentTime = Math.min(el.duration, target);
      } else if (activeEngine === 'yt_audio' && ytPlayer && ytReady && typeof ytPlayer.seekTo === 'function') {
        ytPlayer.seekTo(target, true);
      }
    } catch {}
    syncMediaSessionPosition();
    updateProgressDom();
  }

  function setOnEnded(fn) {
    onEndedCb = typeof fn === 'function' ? fn : null;
  }

  function setOnError(fn) {
    onErrorCb = typeof fn === 'function' ? fn : null;
  }

  function setMediaHandlers(handlers) {
    const h = handlers || {};
    mediaHandlers = {
      onPlay: typeof h.onPlay === 'function' ? h.onPlay : null,
      onPause: typeof h.onPause === 'function' ? h.onPause : null,
      onPrev: typeof h.onPrev === 'function' ? h.onPrev : null,
      onNext: typeof h.onNext === 'function' ? h.onNext : null,
      onSeek: typeof h.onSeek === 'function' ? h.onSeek : null
    };
    bindMediaSessionHandlers();
  }

  function clearError() {
    lastError = null;
  }

  function playUrl(url, title, opts) {
    const clean = String(url || '').trim();
    const o = opts || {};
    currentTrackId = String(o.trackId || currentTrackId || '');
    expectedDurationSec = Math.max(0, Number(o.durationSec || 0));
    wantLoop = o.loop != null ? Boolean(o.loop) : true;
    lastError = null;

    if (!clean || isFakeAudioUrl(clean) || isPreview30sUrl(clean)) {
      stop();
      return false;
    }

    bindMediaSessionHandlers();
    syncMediaSessionMetadata({
      title: title || currentMeta.title || 'Study Game Audio',
      artist: o.artist != null ? o.artist : currentMeta.artist,
      album: o.album != null ? o.album : (currentMeta.album || 'Study Game Party'),
      artworkUrl: o.artworkUrl != null ? o.artworkUrl : (o.thumbnail != null ? o.thumbnail : currentMeta.artworkUrl)
    });

    const ytAudioId = extractYtAudioId(clean);
    const ytSearchQ = !ytAudioId ? extractYtAudioSearchQuery(clean) : '';
    if (ytAudioId || ytSearchQ) {
      stopHtml5Only();
      const changed = activeEngine !== 'yt_audio' || currentUrl !== clean || Boolean(o.forceReload);
      activeEngine = 'yt_audio';
      currentUrl = clean;
      wantPlaying = true;
      explicitUserPause = false;
      bgResumeAttempts = 0;
      const target = ytAudioId
        ? { type: 'video', videoId: ytAudioId }
        : { type: 'search', query: ytSearchQ };
      if (changed && Number(o.startAtSec) > 0.5) {
        pendingSeekSec = Number(o.startAtSec);
        pendingSeekAt = Date.now();
      }
      playHiddenYtTarget(target, changed);
      startKeepAliveAudio();
      syncMediaSessionState('playing');
      syncMediaSessionPosition(true);
      requestWakeLock();
      return Boolean(title || clean);
    }

    stopHiddenYtOnly();
    stopKeepAliveAudio();
    const audio = ensureHtml5();
    const sameSrc = activeEngine === 'html5' && currentUrl === clean && audio.getAttribute('src') === clean;
    activeEngine = 'html5';
    currentUrl = clean;
    wantPlaying = true;
    explicitUserPause = false;
    bgResumeAttempts = 0;
    audio.loop = wantLoop;
    audio.volume = getEffectiveVolume01();
    audio.muted = !partySpeakerOn;
    if (!sameSrc || o.forceReload) {
      audio.src = clean;
      try { audio.currentTime = 0; } catch {}
      const startAt = Number(o.startAtSec) || 0;
      if (startAt > 0.5) {
        pendingSeekSec = startAt;
        pendingSeekAt = Date.now();
        const applyStart = () => {
          const t = takePendingSeek();
          if (t > 0) {
            const d = Number(audio.duration);
            try { audio.currentTime = (Number.isFinite(d) && d > 1) ? Math.min(t, Math.max(0, d - 0.5)) : t; } catch {}
          }
        };
        audio.addEventListener('loadedmetadata', applyStart, { once: true });
      }
    }
    if (partySpeakerOn) {
      // Avoid disrupting already-playing HTML5 audio on routine room snapshots while backgrounded
      if (audio.paused || !sameSrc || o.forceReload) {
        const p = audio.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            syncMediaSessionState('playing');
            syncMediaSessionPosition(true);
          }).catch((err) => {
            if (err && (err.name === 'NotAllowedError' || err.name === 'AbortError')) armGestureResync();
          });
        }
      }
      syncMediaSessionState('playing');
      syncMediaSessionPosition(false);
      requestWakeLock();
    }
    startProgressTick();
    return Boolean(title || clean);
  }

  function setPlaying(play) {
    wantPlaying = Boolean(play);
    explicitUserPause = !wantPlaying;
    if (wantPlaying) bgResumeAttempts = 0;
    bindMediaSessionHandlers();
    if (activeEngine === 'yt_audio') {
      if (ytPlayer && ytReady) {
        applyYtAudioVolumeAndMute();
        try {
          if (wantPlaying && partySpeakerOn && typeof ytPlayer.playVideo === 'function') ytPlayer.playVideo();
          else if (typeof ytPlayer.pauseVideo === 'function') ytPlayer.pauseVideo();
        } catch {}
      } else if (wantPlaying && ytPendingTarget) {
        playHiddenYtTarget(ytPendingTarget, false);
      }
      if (wantPlaying) {
        startKeepAliveAudio();
        syncMediaSessionState('playing');
        syncMediaSessionPosition(true);
        requestWakeLock();
        startProgressTick();
      } else {
        stopKeepAliveAudio();
        syncMediaSessionState('paused');
        releaseWakeLock();
        stopProgressTick();
      }
      return;
    }
    const audio = ensureHtml5();
    if (!audio.getAttribute('src')) return;
    audio.muted = !partySpeakerOn;
    if (wantPlaying && partySpeakerOn) {
      if (audio.paused) {
        const p = audio.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            syncMediaSessionState('playing');
            syncMediaSessionPosition(true);
          }).catch(() => {});
        }
      }
      syncMediaSessionState('playing');
      requestWakeLock();
      startProgressTick();
    } else {
      audio.pause();
      syncMediaSessionState('paused');
      releaseWakeLock();
      stopProgressTick();
    }
  }

  function syncFromRoom(rm) {
    if (!rm || !rm.musicUrl || isFakeAudioUrl(rm.musicUrl) || (rm.mode === 'video' && rm.mediaPlayMode === 'video')) {
      stop();
      return;
    }
    const cat = typeof PMC === 'function' ? PMC() : null;
    // Automatically upgrade any legacy 30-second iTunes preview URL saved in localStorage to a FULL-LENGTH song!
    if (isPreview30sUrl(rm.musicUrl) && cat) {
      const qTitle = `${rm.musicTitle || ''} ${rm.musicArtist || ''} full song`.trim();
      if (qTitle) {
        rm.musicUrl = typeof cat.buildYtAudioSearchUrl === 'function'
          ? cat.buildYtAudioSearchUrl(qTitle)
          : `yt-audio-search://${encodeURIComponent(qTitle)}`;
        if (typeof upgradeRoomTrackToFullVideoId === 'function') {
          upgradeRoomTrackToFullVideoId(rm, rm.musicTrackId, { title: rm.musicTitle, artist: rm.musicArtist, searchQuery: qTitle });
        }
      }
    }
    const qList = Array.isArray(rm.queue) && rm.queue.length ? rm.queue : (Array.isArray(rm.musicQueue) ? rm.musicQueue : []);
    const activeIdx = Number.isFinite(Number(rm.queueIndex)) ? Number(rm.queueIndex) : Number(rm.musicQueueIndex ?? 0);
    const activeTrack = qList[activeIdx] || null;
    const durSec = Number(rm.musicDurationSec || (activeTrack && activeTrack.durationSec) || 0)
      || (cat && typeof cat.parseDurationLabelToSec === 'function'
        ? cat.parseDurationLabelToSec(rm.musicDuration || (activeTrack && activeTrack.duration) || '')
        : 0);
    const trackArtist = rm.musicArtist || (activeTrack && (activeTrack.artist || activeTrack.channel)) || 'Study Game Party';
    const trackArtwork = rm.musicThumb || (activeTrack && (activeTrack.thumbnail || activeTrack.artworkUrl)) || '';
    const trackAlbum = rm.title || 'Study Game Party';
    const shouldLoop = qList.length <= 1;
    wantLoop = shouldLoop;
    expectedDurationSec = Math.max(0, durSec);
    if (rm.musicPlaying) {
      const changed = currentUrl !== rm.musicUrl || currentTrackId !== String(rm.musicTrackId || '');
      const shared = getMusicSyncTarget(rm, durSec, shouldLoop);
      playUrl(rm.musicUrl, rm.musicTitle, {
        trackId: rm.musicTrackId || '',
        artist: trackArtist,
        album: trackAlbum,
        artworkUrl: trackArtwork,
        durationSec: durSec,
        loop: shouldLoop,
        forceReload: changed,
        startAtSec: changed && shared ? shared.targetSec : 0
      });
      // Someone seeked / resumed: follow the new shared position when we drifted away
      if (!changed && shared && shared.baseAt !== lastAppliedSyncAt) {
        const cur = getProgress().currentSec;
        if (Math.abs(cur - shared.targetSec) > 2.5) seekTo(shared.targetSec);
      }
      if (shared) lastAppliedSyncAt = shared.baseAt;
    } else {
      bindMediaSessionHandlers();
      syncMediaSessionMetadata({
        title: rm.musicTitle || (activeTrack && activeTrack.title) || 'Study Game Audio',
        artist: trackArtist,
        album: trackAlbum,
        artworkUrl: trackArtwork
      });
      const ytId = extractYtAudioId(rm.musicUrl);
      const ytSearchQ = !ytId ? extractYtAudioSearchQuery(rm.musicUrl) : '';
      if (ytId || ytSearchQ) {
        stopHtml5Only();
        activeEngine = 'yt_audio';
        currentUrl = rm.musicUrl;
        currentTrackId = String(rm.musicTrackId || '');
        wantPlaying = false;
        if (ytPlayer && ytReady) {
          try { ytPlayer.pauseVideo(); } catch {}
        }
        syncMediaSessionState('paused');
        releaseWakeLock();
        stopProgressTick();
      } else {
        stopHiddenYtOnly();
        const audio = ensureHtml5();
        audio.loop = shouldLoop;
        if (currentUrl !== rm.musicUrl) {
          activeEngine = 'html5';
          currentUrl = rm.musicUrl;
          currentTrackId = String(rm.musicTrackId || '');
          audio.src = rm.musicUrl;
        }
        setPlaying(false);
      }
    }
  }

  function syncSpeaker(on) {
    if (activeEngine === 'yt_audio') {
      if (ytPlayer && ytReady) {
        try {
          if (on && typeof ytPlayer.unMute === 'function') ytPlayer.unMute();
          else if (!on && typeof ytPlayer.mute === 'function') ytPlayer.mute();
          if (on && wantPlaying && typeof ytPlayer.playVideo === 'function') ytPlayer.playVideo();
        } catch {}
      }
      return;
    }
    if (!el) return;
    el.muted = !on;
    if (on && wantPlaying && el.getAttribute('src')) {
      const p = el.play();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    }
  }

  function stop() {
    wantPlaying = false;
    explicitUserPause = true;
    bgResumeAttempts = 0;
    if (bgResumeTimer) { clearTimeout(bgResumeTimer); bgResumeTimer = 0; }
    activeEngine = '';
    currentUrl = '';
    currentTrackId = '';
    expectedDurationSec = 0;
    stopProgressTick();
    stopHtml5Only();
    stopHiddenYtOnly();
    stopKeepAliveAudio();
    syncMediaSessionState('none');
    releaseWakeLock();
  }

  function setVolume(vol01) {
    const v = Math.max(0, Math.min(1, Number(vol01)));
    volume01 = v;
    ensureHtml5();
    applyEffectiveAudioVolume();
  }

  function getState() {
    return {
      url: currentUrl,
      trackId: currentTrackId,
      meta: { ...currentMeta },
      engine: activeEngine,
      playing: wantPlaying,
      explicitUserPause,
      loop: wantLoop,
      volume: volume01,
      effectiveVolume: getEffectiveVolume01(),
      duckFactor: voiceDuckFactor,
      expectedDurationSec,
      wakeLockEnabled,
      wakeLockActive: Boolean(wakeLockSentinel),
      keepAliveActive: Boolean(keepAliveEl && !keepAliveEl.paused),
      synthActive: false,
      lastError,
      progress: getProgress(),
      audioElementId: el ? el.id : '',
      srcAttr: el ? (el.getAttribute('src') || '') : ''
    };
  }

  return {
    playUrl,
    setPlaying,
    setVolume,
    setVoiceDucking,
    seekTo,
    setScrubbing,
    getProgress,
    syncFromRoom,
    syncSpeaker,
    setOnEnded,
    setOnError,
    setMediaHandlers,
    setWakeLockEnabled,
    isWakeLockActive: () => Boolean(wakeLockSentinel),
    getAudioElement: () => ensureHtml5(),
    clearError,
    stop,
    getState
  };
})();

/* ===== Live Watch-Together Video Sync Controller (YouTube IFrame API + Ad Delay Sync + HTML5 <video>) ===== */
const PartyVideoSync = (() => {
  let ytApiPromise = null;
  let activeRoomId = '';
  let mountedSourceKey = '';
  let mountedKind = '';
  let ytPlayer = null;
  let ytReady = false;
  let htmlVideoEl = null;
  let syncTickIv = 0;
  let theaterMode = false;
  let isScrubbing = false;
  let suppressUntil = 0;
  let lastAppliedSig = '';
  let lastExpectedYtSec = -1;
  let lastExpectedYtTs = 0;
  let currentSyncState = null;
  let slotElRef = null;
  let bc = null;

  // YouTube Ad & Buffering Recovery State
  let localViewerStatus = 'synced'; // 'synced' | 'ad' | 'buffering' | 'behind'
  let wasInAd = false;
  let lastSeekIssuedAt = 0;
  let lastSeekTargetSec = 0;
  let lastStatusReportAt = 0;
  let lastReportedStatus = 'synced';
  let forcedLocalAdSim = false;

  const failedVideoIds = new Set();
  let lastEmbedNotice = '';
  let baseVideoVolPct = 75;
  let videoDuckFactor = 1;
  let videoTargetDuckFactor = 1;
  let videoDuckIv = 0;

  const SGR = () => window.ShowGamesRules || null;

  function normSync(raw, fallbackYt) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const s = SGR();
    const base = (s && typeof s.normalizeVideoSyncState === 'function')
      ? s.normalizeVideoSyncState(raw, fallbackYt || '')
      : {
          kind: r.kind === 'direct' || (!r.videoId && r.videoUrl) ? 'direct' : 'youtube',
          videoId: String(r.videoId || fallbackYt || ''),
          videoUrl: String(r.videoUrl || ''),
          playing: Boolean(r.playing),
          seekSec: Math.max(0, Number(r.seekSec || 0)),
          durationSec: Math.max(0, Number(r.durationSec || 0)),
          playbackRate: Math.min(2, Math.max(0.5, Number(r.playbackRate || 1))),
          updatedAt: Number(r.updatedAt || Date.now()),
          updatedBy: String(r.updatedBy || ''),
          seq: Math.max(0, Math.floor(Number(r.seq || 0)))
        };
    return {
      ...base,
      kind: r.kind === 'yt_search' ? 'yt_search' : base.kind,
      searchQuery: String(r.searchQuery || '')
    };
  }

  function computeTarget(sync, nowMs = Date.now()) {
    const s = SGR();
    if (s && typeof s.computeTargetVideoTime === 'function') {
      return s.computeTargetVideoTime(sync, nowMs);
    }
    const vs = normSync(sync);
    let t = vs.seekSec;
    if (vs.playing) t += Math.max(0, (nowMs - vs.updatedAt) / 1000) * vs.playbackRate;
    if (vs.durationSec > 0) t = Math.min(vs.durationSec, t);
    return Math.max(0, Math.round(t * 100) / 100);
  }

  function needsResync(localSec, targetSec, threshold = 1.5) {
    const s = SGR();
    if (s && typeof s.shouldResyncVideoTime === 'function') {
      return s.shouldResyncVideoTime(localSec, targetSec, threshold);
    }
    return Math.abs(Number(localSec || 0) - Number(targetSec || 0)) > threshold;
  }

  function fmtClock(sec) {
    const s = SGR();
    if (s && typeof s.formatVideoClock === 'function') return s.formatVideoClock(sec);
    const total = Math.max(0, Math.floor(Number(sec) || 0));
    const m = Math.floor(total / 60);
    const r = total % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  }

  function loadYouTubeApi() {
    if (window.YT && typeof window.YT.Player === 'function') return Promise.resolve(window.YT);
    if (ytApiPromise) return ytApiPromise;
    ytApiPromise = new Promise(resolve => {
      let done = false;
      const finish = (val) => {
        if (done) return;
        done = true;
        resolve(val || null);
      };
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        try { if (typeof prevReady === 'function') prevReady(); } catch {}
        finish(window.YT || null);
      };
      if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        tag.async = true;
        tag.onerror = () => finish(null);
        document.head.appendChild(tag);
      }
      setTimeout(() => finish(window.YT && typeof window.YT.Player === 'function' ? window.YT : null), 4500);
    });
    return ytApiPromise;
  }

  function getLocalTime() {
    try {
      if (mountedKind === 'direct' && htmlVideoEl) {
        return Number.isFinite(htmlVideoEl.currentTime) ? htmlVideoEl.currentTime : 0;
      }
      if (mountedKind === 'youtube' && ytPlayer && ytReady && typeof ytPlayer.getCurrentTime === 'function') {
        const t = Number(ytPlayer.getCurrentTime());
        if (Number.isFinite(t)) return t;
      }
    } catch {}
    return currentSyncState ? computeTarget(currentSyncState, Date.now()) : 0;
  }

  function getDuration() {
    try {
      if (mountedKind === 'direct' && htmlVideoEl && Number.isFinite(htmlVideoEl.duration) && htmlVideoEl.duration > 0) {
        return htmlVideoEl.duration;
      }
      if (mountedKind === 'youtube' && ytPlayer && ytReady && typeof ytPlayer.getDuration === 'function') {
        const d = Number(ytPlayer.getDuration());
        if (Number.isFinite(d) && d > 0) return d;
      }
    } catch {}
    return currentSyncState && currentSyncState.durationSec > 0 ? currentSyncState.durationSec : 0;
  }

  function reportLocalViewerState(rm, status, driftSec = 0, force = false) {
    if (!rm || !rm.id || !uid) return;
    const now = Date.now();
    if (!force && status === lastReportedStatus && now - lastStatusReportAt < 5000) return;
    lastReportedStatus = status;
    lastStatusReportAt = now;
    const entry = {
      uid,
      name: (typeof me !== 'undefined' && me?.name) || 'Viewer',
      status,
      driftSec: Math.round(Number(driftSec || 0) * 10) / 10,
      ts: now
    };
    rm.videoViewerStates = { ...(rm.videoViewerStates || {}), [uid]: entry };
    try {
      if (bc) bc.postMessage({ roomId: rm.id, viewerState: entry, fromUid: uid });
      localStorage.setItem('sg_party_video_sync_ping', JSON.stringify({ roomId: rm.id, viewerState: entry, ts: now }));
    } catch {}
    if (!String(rm.id).startsWith('pr_seed_') && online && db && F && typeof F.updateDoc === 'function') {
      Promise.resolve(F.updateDoc(F.doc(db, 'party_rooms', rm.id), { [`videoViewerStates.${uid}`]: entry })).catch(() => {});
    }
    updateControlsUI();
  }

  function evaluateYouTubeAdState(rm) {
    const vs = currentSyncState;
    if (!vs) return { status: 'synced', inAd: false, isBuffering: false, needsSnapAfterAd: false, driftSec: 0 };
    const now = Date.now();
    const targetSec = computeTarget(vs, now);
    if (forcedLocalAdSim) {
      return { status: 'ad', inAd: true, isBuffering: false, needsSnapAfterAd: true, driftSec: targetSec };
    }
    if (mountedKind !== 'youtube' || !ytPlayer || !ytReady) {
      return { status: 'synced', inAd: false, isBuffering: false, needsSnapAfterAd: false, driftSec: 0 };
    }
    let playerState = -1;
    let currentVideoId = '';
    let localSec = targetSec;
    let localDur = 0;
    try {
      playerState = typeof ytPlayer.getPlayerState === 'function' ? ytPlayer.getPlayerState() : -1;
      currentVideoId = typeof ytPlayer.getVideoData === 'function' ? String(ytPlayer.getVideoData()?.video_id || '') : '';
      localSec = Number(ytPlayer.getCurrentTime?.() || 0);
      localDur = Number(ytPlayer.getDuration?.() || 0);
    } catch {}
    const seekFailedRecently = (now - lastSeekIssuedAt) < 4500 && lastSeekTargetSec > 15 && Math.abs(localSec - lastSeekTargetSec) > 6;
    const rules = PRR();
    if (rules && typeof rules.detectYouTubeAdOrBuffer === 'function') {
      return rules.detectYouTubeAdOrBuffer({
        playerState,
        currentVideoId,
        expectedVideoId: vs.videoId,
        localSec,
        localDur,
        expectedDur: vs.durationSec || 0,
        targetSec,
        seekFailedRecently
      });
    }
    const videoIdMismatch = Boolean(currentVideoId && vs.videoId && currentVideoId !== vs.videoId);
    if (videoIdMismatch) return { status: 'ad', inAd: true, isBuffering: false, needsSnapAfterAd: true, driftSec: targetSec - localSec };
    if (playerState === 3) return { status: 'buffering', inAd: false, isBuffering: true, needsSnapAfterAd: false, driftSec: targetSec - localSec };
    return { status: 'synced', inAd: false, isBuffering: false, needsSnapAfterAd: false, driftSec: targetSec - localSec };
  }

  function applyRemoteState(sync, forceSeek = false) {
    const vs = normSync(sync);
    currentSyncState = vs;
    const now = Date.now();
    const targetSec = computeTarget(vs, now);
    const sig = `${vs.kind}:${vs.videoId || vs.videoUrl}:${vs.seq}:${vs.playing ? 1 : 0}:${Math.round(vs.seekSec * 10)}:${vs.updatedAt}`;
    const isNewUpdate = forceSeek || sig !== lastAppliedSig;
    lastAppliedSig = sig;

    if (mountedKind === 'direct' && htmlVideoEl) {
      suppressUntil = now + 900;
      const cur = Number.isFinite(htmlVideoEl.currentTime) ? htmlVideoEl.currentTime : 0;
      if (isNewUpdate || needsResync(cur, targetSec, 1.5)) {
        try { htmlVideoEl.currentTime = targetSec; } catch {}
      }
      try {
        htmlVideoEl.muted = !partySpeakerOn;
        if (vs.playing) {
          if (htmlVideoEl.paused) htmlVideoEl.play().catch(() => {});
        } else if (!htmlVideoEl.paused) {
          htmlVideoEl.pause();
        }
      } catch {}
    } else if (mountedKind === 'youtube' && ytPlayer && ytReady) {
      suppressUntil = now + 1300;
      let cur = targetSec;
      try { cur = Number(ytPlayer.getCurrentTime()) || 0; } catch {}
      if (isNewUpdate || needsResync(cur, targetSec, 1.5)) {
        lastSeekIssuedAt = now;
        lastSeekTargetSec = targetSec;
        try { ytPlayer.seekTo(targetSec, true); } catch {}
        lastExpectedYtSec = targetSec;
        lastExpectedYtTs = now;
      }
      try {
        if (!partySpeakerOn && typeof ytPlayer.mute === 'function') ytPlayer.mute();
        else if (partySpeakerOn && typeof ytPlayer.unMute === 'function') ytPlayer.unMute();
        const st = typeof ytPlayer.getPlayerState === 'function' ? ytPlayer.getPlayerState() : -1;
        if (vs.playing) {
          if (st !== 1 && st !== 3 && typeof ytPlayer.playVideo === 'function') ytPlayer.playVideo();
        } else if (st === 1 || st === 3) {
          if (typeof ytPlayer.pauseVideo === 'function') ytPlayer.pauseVideo();
        }
      } catch {}
    }
    updateControlsUI();
  }

  function updateControlsUI() {
    const slot = slotElRef;
    if (!slot || !currentSyncState) return;
    const rm = partyRooms.find(r => r.id === activeRoomId);
    const vs = currentSyncState;
    const cur = getLocalTime();
    const dur = Math.max(getDuration(), vs.durationSec || 0, cur > 0 ? Math.ceil(cur + 30) : 600);
    const scrub = slot.querySelector('[data-vid-scrub]');
    if (scrub && !isScrubbing) {
      scrub.max = String(Math.max(10, Math.round(dur)));
      scrub.value = String(Math.min(Number(scrub.max), Math.max(0, Math.round(cur))));
    }
    const timeEl = slot.querySelector('[data-vid-time]');
    if (timeEl) {
      const realDur = getDuration() || vs.durationSec || 0;
      timeEl.textContent = realDur > 0 ? `${fmtClock(cur)} / ${fmtClock(realDur)}` : fmtClock(cur);
    }
    const stText = slot.querySelector('[data-vid-status-txt]');
    const stDot = slot.querySelector('[data-vid-status-dot]');
    if (stText) {
      if (localViewerStatus === 'ad') {
        stText.textContent = 'YouTube Ad · Auto-syncing after ad';
      } else if (localViewerStatus === 'buffering') {
        stText.textContent = 'Buffering · Holding live sync';
      } else {
        stText.textContent = vs.playing ? 'Live Sync · Playing' : 'Live Sync · Paused';
      }
    }
    if (stDot) {
      stDot.classList.toggle('live', Boolean(vs.playing) && localViewerStatus !== 'ad');
      stDot.classList.toggle('ad', localViewerStatus === 'ad' || localViewerStatus === 'buffering');
    }
    const toggleBtn = slot.querySelector('[data-vid-act="toggle"]');
    if (toggleBtn) {
      toggleBtn.textContent = vs.playing ? '⏸' : '▶';
      toggleBtn.title = vs.playing ? 'Pause All' : 'Play All';
      toggleBtn.setAttribute('aria-label', vs.playing ? 'Pause video for room' : 'Play video for room');
    }
    const card = slot.querySelector('.pfs-video-card');
    if (card) card.classList.toggle('theater', theaterMode);
    const thBtn = slot.querySelector('[data-vid-act="theater"]');
    if (thBtn) {
      thBtn.textContent = theaterMode ? '🗗' : '⛶';
      thBtn.title = theaterMode ? 'Fit screen' : 'Theater view';
    }

    // Keep stage header title and Playlist count synced live without remounting iframe
    if (rm) {
      const qList = Array.isArray(rm.queue) && rm.queue.length ? rm.queue : (Array.isArray(rm.musicQueue) ? rm.musicQueue : []);
      const titleEl = slot.querySelector('[data-vid-title]');
      if (titleEl && rm.videoTitle && titleEl.textContent !== rm.videoTitle) {
        titleEl.textContent = rm.videoTitle;
      }
      const plCountEl = slot.querySelector('[data-vid-pl-count]');
      if (plCountEl) {
        plCountEl.textContent = qList.length ? `Playlist (${qList.length})` : 'Playlist';
      }
    }

    // Live Ad / Buffering / Embed-Blocked notice strip visible to Host & viewers
    const adStrip = slot.querySelector('[data-vid-ad-strip]');
    if (adStrip) {
      const rules = PRR();
      const summary = rm && rules && typeof rules.summarizeViewerSyncIssues === 'function'
        ? rules.summarizeViewerSyncIssues(rm.videoViewerStates, uid, Date.now(), 20000)
        : { inAd: [], buffering: [], hasIssues: false };
      if (lastEmbedNotice) {
        adStrip.innerHTML = `<span class="pfs-vid-ad-txt">⚠️ ${esc(lastEmbedNotice)}</span>`;
        adStrip.hidden = false;
      } else if (summary.hasIssues) {
        const parts = [];
        if (summary.inAd.length) {
          parts.push(`📺 Ad playing: ${summary.inAd.map(x => esc(x.name)).join(', ')} (auto-syncs when ad ends)`);
        }
        if (summary.buffering.length) {
          parts.push(`⏳ Buffering: ${summary.buffering.map(x => esc(x.name)).join(', ')}`);
        }
        adStrip.innerHTML = `<span class="pfs-vid-ad-txt">${parts.join(' · ')}</span>`;
        adStrip.hidden = false;
      } else {
        adStrip.innerHTML = '';
        adStrip.hidden = true;
      }
    }
  }

  function handleVideoEmbedFailure(rm, code, failedVid) {
    if (!rm) return;
    const cat = PMC();
    const reason = cat && typeof cat.getYouTubeErrorMessage === 'function'
      ? cat.getYouTubeErrorMessage(code)
      : 'Video unavailable or embed-blocked';
    if (failedVid) failedVideoIds.add(failedVid);
    const q = cat ? cat.getRoomQueue(rm) : [];
    if (cat && q.length > 1 && typeof cat.advanceAfterUnplayableTrack === 'function') {
      const skipRes = cat.advanceAfterUnplayableTrack(rm, failedVid, failedVideoIds);
      if (skipRes && skipRes.ok && skipRes.track) {
        lastEmbedNotice = `${reason} — skipped to "${skipRes.track.title}"`;
        if (typeof toast === 'function') toast(`⚠️ ${reason} — auto-skipping to "${skipRes.track.title}"`);
        if (typeof applyQueueTrackSelection === 'function') {
          applyQueueTrackSelection(rm, skipRes.patch, `⚠️ Skipped unavailable video → "${skipRes.track.title}"`);
        }
        return;
      }
    }
    lastEmbedNotice = `${reason}. Tap + Add video to search or pick another track.`;
    if (typeof toast === 'function') toast(`⚠️ ${reason} — pick or search another video`);
    updateControlsUI();
  }

  function broadcastSyncUpdate(rm, patch, chatNote) {
    if (!rm) return;
    const prev = normSync(rm.videoSync, rm.youtubeId || '');
    const dur = Math.max(0, Math.round(getDuration() || prev.durationSec || 0));
    const next = normSync({
      ...prev,
      ...patch,
      durationSec: patch.durationSec != null ? patch.durationSec : dur,
      updatedAt: Date.now(),
      updatedBy: uid,
      seq: (prev.seq || 0) + 1
    });
    rm.videoSync = next;
    rm.youtubeId = next.kind === 'youtube' ? next.videoId : '';
    if (chatNote) {
      rm.chat = [...(rm.chat || []), { id: 'vs_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), type: 'sys', text: chatNote, ts: Date.now() }].slice(-45);
    }
    applyRemoteState(next, true);
    try {
      if (bc) bc.postMessage({ roomId: rm.id, videoSync: next, fromUid: uid });
      localStorage.setItem('sg_party_video_sync_ping', JSON.stringify({ roomId: rm.id, videoSync: next, ts: Date.now() }));
    } catch {}
    persistPartyRoom(rm);
  }

  function handleIncomingCrossTabSync(payload) {
    if (!payload || !payload.roomId) return;
    const rm = partyRooms.find(r => r.id === payload.roomId);
    if (!rm) return;

    if (payload.viewerState && payload.viewerState.uid) {
      rm.videoViewerStates = { ...(rm.videoViewerStates || {}), [payload.viewerState.uid]: payload.viewerState };
      if (activePartyRoomId === rm.id) updateControlsUI();
      return;
    }

    if (!payload.videoSync) return;
    const incoming = normSync(payload.videoSync, rm.youtubeId || '');
    const cur = normSync(rm.videoSync, rm.youtubeId || '');
    if (incoming.seq < cur.seq && incoming.updatedAt <= cur.updatedAt) return;
    rm.videoSync = incoming;
    rm.youtubeId = incoming.kind === 'youtube' ? incoming.videoId : '';
    if (activePartyRoomId === rm.id) {
      const root = document.getElementById('partyFsRoot');
      const slot = root ? root.querySelector('#pfsVideoSlot') : null;
      if (slot) syncRoom(rm, slot);
    }
  }

  function initCrossTabChannel() {
    if (!bc && typeof BroadcastChannel !== 'undefined') {
      try {
        bc = new BroadcastChannel('sg_party_video_sync');
        bc.onmessage = ev => handleIncomingCrossTabSync(ev?.data);
      } catch {}
    }
    if (!window.__sgPartyVideoStorageBound) {
      window.__sgPartyVideoStorageBound = true;
      window.addEventListener('storage', ev => {
        if (ev.key !== 'sg_party_video_sync_ping' || !ev.newValue) return;
        try { handleIncomingCrossTabSync(JSON.parse(ev.newValue)); } catch {}
      });
    }
  }

  function startSyncLoop() {
    clearInterval(syncTickIv);
    syncTickIv = setInterval(() => {
      if (document.hidden || !activeRoomId || !currentSyncState) return;
      const rm = partyRooms.find(r => r.id === activeRoomId);
      if (!rm || rm.mode !== 'video') {
        destroy();
        return;
      }
      const vs = currentSyncState;
      const now = Date.now();

      // 1) Detect YouTube Ad / Buffering before touching room broadcast
      const adCheck = evaluateYouTubeAdState(rm);
      localViewerStatus = adCheck.status;

      if (adCheck.inAd) {
        wasInAd = true;
        reportLocalViewerState(rm, 'ad', adCheck.driftSec);
        updateControlsUI();
        return; // Never broadcast ad timestamps or hijack host playback during an ad!
      }

      if (wasInAd && !adCheck.inAd) {
        wasInAd = false;
        reportLocalViewerState(rm, 'synced', 0, true);
        const liveSec = computeTarget(vs, now);
        applyRemoteState(vs, true);
        if (typeof toast === 'function') toast(`⏩ Ad finished — snapped to live ${fmtClock(liveSec)}`);
        return;
      }

      if (adCheck.isBuffering) {
        reportLocalViewerState(rm, 'buffering', adCheck.driftSec);
        updateControlsUI();
        return;
      }

      if (lastReportedStatus !== 'synced') {
        reportLocalViewerState(rm, 'synced', 0, true);
      }

      // 2) Detect direct native YouTube scrubber jumps by the local user (only when not in ad/buffering)
      if (mountedKind === 'youtube' && ytPlayer && ytReady && now > suppressUntil && typeof ytPlayer.getCurrentTime === 'function') {
        try {
          const cur = Number(ytPlayer.getCurrentTime());
          const st = typeof ytPlayer.getPlayerState === 'function' ? ytPlayer.getPlayerState() : -1;
          if (Number.isFinite(cur)) {
            if (lastExpectedYtSec >= 0 && lastExpectedYtTs > 0) {
              const dt = (now - lastExpectedYtTs) / 1000;
              const expected = vs.playing ? (lastExpectedYtSec + dt * vs.playbackRate) : lastExpectedYtSec;
              if (Math.abs(cur - expected) > 2.4 && (st === 1 || st === 2)) {
                lastExpectedYtSec = cur;
                lastExpectedYtTs = now;
                broadcastSyncUpdate(rm, { seekSec: Math.max(0, Math.round(cur * 10) / 10), playing: st === 1 });
                return;
              }
            }
            lastExpectedYtSec = cur;
            lastExpectedYtTs = now;
          }
        } catch {}
      }

      // 3) Periodic drift correction toward authoritative room clock
      if (now > suppressUntil && vs.playing) {
        const localSec = getLocalTime();
        const targetSec = computeTarget(vs, now);
        if (needsResync(localSec, targetSec, 1.8)) {
          applyRemoteState(vs, true);
          return;
        }
      }
      updateControlsUI();
    }, 1000);
  }

  function destroyPlayerOnly() {
    clearInterval(syncTickIv);
    syncTickIv = 0;
    ytReady = false;
    lastExpectedYtSec = -1;
    lastExpectedYtTs = 0;
    localViewerStatus = 'synced';
    wasInAd = false;
    forcedLocalAdSim = false;
    if (ytPlayer) {
      try { if (typeof ytPlayer.destroy === 'function') ytPlayer.destroy(); } catch {}
      ytPlayer = null;
    }
    if (htmlVideoEl) {
      try { htmlVideoEl.pause(); htmlVideoEl.removeAttribute('src'); htmlVideoEl.load(); } catch {}
      htmlVideoEl = null;
    }
    mountedSourceKey = '';
    mountedKind = '';
    lastAppliedSig = '';
  }

  function destroy() {
    destroyPlayerOnly();
    activeRoomId = '';
    currentSyncState = null;
    if (slotElRef) slotElRef.innerHTML = '';
    slotElRef = null;
    isScrubbing = false;
  }

  function mountVideoCard(rm, slot, vs) {
    destroyPlayerOnly();
    activeRoomId = rm.id;
    slotElRef = slot;
    currentSyncState = vs;
    const hasSrc = Boolean(vs.videoId || vs.videoUrl || (vs.kind === 'yt_search' && vs.searchQuery));
    if (!hasSrc) {
      const qList = Array.isArray(rm.queue) && rm.queue.length ? rm.queue : (Array.isArray(rm.musicQueue) ? rm.musicQueue : []);
      slot.innerHTML = `
        <div class="pfs-video-card pfs-video-empty-card" data-testid="pfs-video-card">
          <div class="pfs-vid-empty">
            <div class="pfs-vid-empty-screen" aria-hidden="true">
              <span class="pfs-vid-yt-badge">▶</span>
            </div>
            <b class="pfs-vid-empty-title">Watch Together Stage</b>
            <small class="pfs-vid-empty-sub">Search YouTube or add an audio track — everyone stays synced automatically.</small>
            <div class="pfs-vid-empty-acts">
              <button type="button" class="btn gold sm pfs-add-vid-cta" data-pfs-act="open-add-video" data-testid="vr-add-video-btn">+ Add Video</button>
              <button type="button" class="btn ok sm" data-pfs-act="open-music" data-testid="vr-empty-add-song-btn">♪ Add Song</button>
              ${qList.length ? `<button type="button" class="btn ghost sm" data-pfs-act="open-playlist" data-testid="vr-empty-playlist-btn">Playlist (${qList.length})</button>` : ''}
            </div>
          </div>
        </div>
      `;
      return;
    }

    const mountId = 'pfsYtMount_' + rm.id.replace(/[^a-z0-9_]/gi, '');
    const targetSec = computeTarget(vs, Date.now());
    const initDur = Math.max(60, Math.round(vs.durationSec || 600));
    const qList = Array.isArray(rm.queue) && rm.queue.length ? rm.queue : (Array.isArray(rm.musicQueue) ? rm.musicQueue : []);
    const activeVidTitle = rm.videoTitle || rm.musicTitle || 'Room Video';
    mountedKind = vs.kind;
    mountedSourceKey = `${vs.kind}:${vs.videoId || vs.videoUrl || vs.searchQuery}`;

    slot.innerHTML = `
      <div class="pfs-video-card ${theaterMode ? 'theater' : ''}" data-testid="pfs-video-card">
        <div class="pfs-vid-top-bar" data-testid="vr-stage-top-bar">
          <div class="pfs-vid-top-left">
            <i class="pfs-vid-status-dot ${vs.playing ? 'live' : ''}" data-vid-status-dot></i>
            <b class="pfs-vid-top-title" data-vid-title data-testid="vr-stage-video-title">${esc(activeVidTitle)}</b>
            <span class="pfs-vid-live-note" data-vid-status-txt>${vs.playing ? 'Synced' : 'Paused'}</span>
          </div>
          <div class="pfs-vid-top-acts">
            <button type="button" class="pfs-vid-top-btn playlist" data-pfs-act="open-playlist" data-testid="vr-stage-playlist-btn" aria-label="Open Room Playlist">
              <span data-vid-pl-count>${qList.length ? `Playlist (${qList.length})` : 'Playlist'}</span>
            </button>
            <button type="button" class="pfs-vid-top-btn add" data-pfs-act="open-add-video" data-testid="vr-stage-add-video-btn" aria-label="Add video from YouTube">+ Video</button>
          </div>
        </div>
        <div class="pfs-video-stage-wrap">
          <div class="pfs-yt-frame" data-testid="pfs-video-viewport">
            ${vs.kind === 'direct'
              ? `<video id="${mountId}" class="pfs-html-video" src="${esc(vs.videoUrl)}" controls playsinline preload="metadata"></video>`
              : (vs.kind === 'yt_search'
                  ? `<iframe id="${mountId}" src="https://www.youtube.com/embed?listType=search&list=${encodeURIComponent(vs.searchQuery || rm.videoTitle || '')}&autoplay=${vs.playing ? 1 : 0}&rel=0&playsinline=1&enablejsapi=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="YouTube Live Search Fallback"></iframe>`
                  : `<div id="${mountId}" class="pfs-yt-mount"></div>`)
            }
          </div>
        </div>
        <div class="pfs-vid-ad-strip" data-vid-ad-strip data-testid="vr-video-ad-strip" hidden></div>
        <div class="pfs-vid-controls pfs-vid-controls-compact">
          <div class="pfs-vid-scrub-row">
            <input type="range" class="pfs-vid-scrubber" data-vid-scrub min="0" max="${initDur}" value="${Math.min(initDur, Math.round(targetSec))}" step="1" aria-label="Video timestamp scrubber">
            <span class="pfs-vid-time tabular-nums" data-vid-time>${fmtClock(targetSec)}</span>
          </div>
          <div class="pfs-vid-single-bar" data-testid="vr-video-single-controls">
            <div class="pfs-vid-transport">
              <button type="button" class="pfs-vc-btn primary" data-vid-act="toggle" data-vid-sync="toggle" title="${vs.playing ? 'Pause All' : 'Play All'}" aria-label="${vs.playing ? 'Pause video for room' : 'Play video for room'}">${vs.playing ? '⏸' : '▶'}</button>
              <button type="button" class="pfs-vc-btn" data-vid-act="back10" title="Back 10 seconds" aria-label="Back 10 seconds">-10s</button>
              <button type="button" class="pfs-vc-btn" data-vid-act="fwd10" title="Forward 10 seconds" aria-label="Forward 10 seconds">+10s</button>
              ${qList.length > 1 ? `<button type="button" class="pfs-vc-btn" data-vid-act="next-queue" data-testid="vr-video-next-btn" title="Next track" aria-label="Next track">⏭</button>` : ''}
            </div>
            <div class="pfs-vid-utils">
              <button type="button" class="pfs-vc-btn" data-vid-act="resync" data-testid="vr-video-sync-now" title="Sync to room timestamp" aria-label="Sync video">⟳</button>
              <button type="button" class="pfs-vc-btn" data-vid-act="to-audio" data-testid="vr-switch-audio-mode" title="Switch to Audio Mini-Player" aria-label="Audio mode">🎧 Audio</button>
              <button type="button" class="pfs-vc-btn accent" data-pfs-act="open-music" data-testid="vr-stage-add-song-btn" title="Search &amp; add song to playlist">♪ Song</button>
              <button type="button" class="pfs-vc-btn" data-vid-act="theater" title="${theaterMode ? 'Fit screen' : 'Theater view'}" aria-label="Toggle Theater view">${theaterMode ? '🗗' : '⛶'}</button>
            </div>
          </div>
        </div>
      </div>
    `;

    const scrub = slot.querySelector('[data-vid-scrub]');
    if (scrub) {
      scrub.oninput = () => {
        isScrubbing = true;
        const tEl = slot.querySelector('[data-vid-time]');
        const realDur = getDuration() || vs.durationSec || 0;
        if (tEl) tEl.textContent = realDur > 0 ? `${fmtClock(scrub.value)} / ${fmtClock(realDur)}` : fmtClock(scrub.value);
      };
      scrub.onchange = () => {
        isScrubbing = false;
        const sec = Math.max(0, Number(scrub.value) || 0);
        const curRm = partyRooms.find(r => r.id === activeRoomId);
        if (curRm) {
          broadcastSyncUpdate(curRm, { seekSec: sec }, `${me.name} skipped video to ${fmtClock(sec)}`);
        }
      };
    }

    if (vs.kind === 'direct') {
      htmlVideoEl = document.getElementById(mountId);
      if (htmlVideoEl) {
        htmlVideoEl.muted = !partySpeakerOn;
        htmlVideoEl.addEventListener('loadedmetadata', () => {
          applyRemoteState(currentSyncState || vs, true);
        });
        htmlVideoEl.addEventListener('play', () => {
          if (Date.now() < suppressUntil) return;
          const curRm = partyRooms.find(r => r.id === activeRoomId);
          if (curRm && !curRm.videoSync?.playing) {
            broadcastSyncUpdate(curRm, { playing: true, seekSec: Math.round((htmlVideoEl.currentTime || 0) * 10) / 10 });
          }
        });
        htmlVideoEl.addEventListener('pause', () => {
          if (Date.now() < suppressUntil || htmlVideoEl.seeking) return;
          const curRm = partyRooms.find(r => r.id === activeRoomId);
          if (curRm && curRm.videoSync?.playing) {
            broadcastSyncUpdate(curRm, { playing: false, seekSec: Math.round((htmlVideoEl.currentTime || 0) * 10) / 10 });
          }
        });
        htmlVideoEl.addEventListener('seeked', () => {
          if (Date.now() < suppressUntil) return;
          const curRm = partyRooms.find(r => r.id === activeRoomId);
          if (curRm) {
            broadcastSyncUpdate(curRm, { seekSec: Math.round((htmlVideoEl.currentTime || 0) * 10) / 10, playing: !htmlVideoEl.paused });
          }
        });
        htmlVideoEl.addEventListener('ended', () => {
          const curRm = partyRooms.find(r => r.id === activeRoomId);
          if (curRm && typeof handleRoomTrackEnded === 'function') handleRoomTrackEnded(curRm, 'video');
        });
        htmlVideoEl.addEventListener('error', () => {
          const curRm = partyRooms.find(r => r.id === activeRoomId);
          if (curRm) handleVideoEmbedFailure(curRm, 5, vs.videoUrl);
        });
        applyRemoteState(vs, true);
      }
    } else if (vs.kind === 'youtube') {
      const mountNode = document.getElementById(mountId);
      const vidId = vs.videoId;
      loadYouTubeApi().then(YT => {
        if (!activeRoomId || activeRoomId !== rm.id || mountedSourceKey !== `youtube:${vidId}`) return;
        const targetNode = document.getElementById(mountId);
        if (!targetNode) return;
        if (YT && typeof YT.Player === 'function') {
          try {
            ytPlayer = new YT.Player(mountId, {
              videoId: vidId,
              playerVars: {
                autoplay: vs.playing ? 1 : 0,
                start: Math.floor(computeTarget(currentSyncState || vs, Date.now())),
                rel: 0,
                modestbranding: 1,
                playsinline: 1,
                enablejsapi: 1
              },
              events: {
                onReady: () => {
                  ytReady = true;
                  lastEmbedNotice = '';
                  applyRemoteState(currentSyncState || vs, true);
                },
                onError: ev => {
                  const curRm = partyRooms.find(r => r.id === activeRoomId);
                  if (curRm) handleVideoEmbedFailure(curRm, ev?.data, vidId);
                },
                onStateChange: ev => {
                  const curRm = partyRooms.find(r => r.id === activeRoomId);
                  if (!curRm) return;
                  if (ev.data === YT.PlayerState.ENDED) {
                    if (typeof handleRoomTrackEnded === 'function') handleRoomTrackEnded(curRm, 'video');
                    return;
                  }
                  if (Date.now() < suppressUntil) return;
                  const adCheck = evaluateYouTubeAdState(curRm);
                  localViewerStatus = adCheck.status;
                  if (adCheck.inAd) {
                    wasInAd = true;
                    reportLocalViewerState(curRm, 'ad', adCheck.driftSec, true);
                    return;
                  }
                  if (ev.data === YT.PlayerState.BUFFERING) {
                    reportLocalViewerState(curRm, 'buffering', adCheck.driftSec);
                    return;
                  }
                  if (wasInAd && ev.data === YT.PlayerState.PLAYING) {
                    wasInAd = false;
                    reportLocalViewerState(curRm, 'synced', 0, true);
                    applyRemoteState(currentSyncState || vs, true);
                    if (typeof toast === 'function') toast(`⏩ Ad finished — snapped to live ${fmtClock(computeTarget(currentSyncState || vs, Date.now()))}`);
                    return;
                  }
                  if (ev.data === YT.PlayerState.PLAYING && lastEmbedNotice) {
                    lastEmbedNotice = '';
                    updateControlsUI();
                  }
                  const curT = Math.max(0, Math.round((Number(ytPlayer?.getCurrentTime?.() || 0)) * 10) / 10);
                  if (ev.data === YT.PlayerState.PLAYING && !curRm.videoSync?.playing) {
                    lastExpectedYtSec = curT;
                    lastExpectedYtTs = Date.now();
                    broadcastSyncUpdate(curRm, { playing: true, seekSec: curT });
                  } else if (ev.data === YT.PlayerState.PAUSED && curRm.videoSync?.playing) {
                    lastExpectedYtSec = curT;
                    lastExpectedYtTs = Date.now();
                    broadcastSyncUpdate(curRm, { playing: false, seekSec: curT });
                  }
                }
              }
            });
            return;
          } catch {}
        }
        const startSec = Math.floor(computeTarget(currentSyncState || vs, Date.now()));
        targetNode.innerHTML = `<iframe src="https://www.youtube.com/embed/${esc(vidId)}?autoplay=${vs.playing ? 1 : 0}&start=${startSec}&rel=0&playsinline=1&enablejsapi=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="Synced Room Video"></iframe>`;
      });
      if (mountNode && !window.YT) {
        mountNode.style.background = '#000';
      }
    }

    startSyncLoop();
    updateControlsUI();
  }

  function syncRoom(rm, slotEl) {
    initCrossTabChannel();
    if (!rm || !slotEl) return;
    if (rm.mode !== 'video') {
      if (mountedSourceKey || slotEl.innerHTML) destroy();
      return;
    }
    slotElRef = slotEl;
    const vs = normSync(rm.videoSync, rm.youtubeId || '');
    const srcKey = (vs.videoId || vs.videoUrl || (vs.kind === 'yt_search' && vs.searchQuery))
      ? `${vs.kind}:${vs.videoId || vs.videoUrl || vs.searchQuery}`
      : '';
    const needsMount = activeRoomId !== rm.id || mountedSourceKey !== srcKey || !slotEl.querySelector('[data-testid="pfs-video-card"]');
    if (needsMount) {
      mountVideoCard(rm, slotEl, vs);
    } else {
      applyRemoteState(vs, false);
    }
  }

  function handleAction(rm, act) {
    if (!rm) return;
    const vs = normSync(rm.videoSync, rm.youtubeId || '');
    if (act === 'theater') {
      theaterMode = !theaterMode;
      updateControlsUI();
      return;
    }
    if (act === 'resync') {
      forcedLocalAdSim = false;
      wasInAd = false;
      lastEmbedNotice = '';
      localViewerStatus = 'synced';
      reportLocalViewerState(rm, 'synced', 0, true);
      applyRemoteState(vs, true);
      const liveSec = computeTarget(vs, Date.now());
      if (typeof toast === 'function') toast(`Synced to live ${fmtClock(liveSec)}`);
      return;
    }
    if (!assertRoomPerm(rm, 'control_video')) return;
    if (act === 'to-audio') {
      if (typeof setRoomMediaPlayMode === 'function') setRoomMediaPlayMode(rm, 'audio');
      return;
    }
    if (act === 'next-queue') {
      if (typeof advanceRoomQueue === 'function') advanceRoomQueue(rm);
      return;
    }
    if (!vs.videoId && !vs.videoUrl && !vs.searchQuery) return;
    const curSec = Math.max(0, Math.round(getLocalTime() * 10) / 10);
    if (act === 'toggle') {
      const nextPlaying = !vs.playing;
      broadcastSyncUpdate(rm, { playing: nextPlaying, seekSec: curSec }, `${me.name} ${nextPlaying ? 'played' : 'paused'} video at ${fmtClock(curSec)}`);
    } else if (act === 'back10') {
      const target = Math.max(0, Math.round((curSec - 10) * 10) / 10);
      broadcastSyncUpdate(rm, { seekSec: target }, `${me.name} jumped -10s (${fmtClock(target)})`);
    } else if (act === 'fwd10') {
      const dur = getDuration() || vs.durationSec || 0;
      const raw = curSec + 10;
      const target = dur > 0 ? Math.min(dur, raw) : raw;
      broadcastSyncUpdate(rm, { seekSec: Math.round(target * 10) / 10 }, `${me.name} skipped +10s (${fmtClock(target)})`);
    }
  }

  function syncSpeaker(on) {
    try {
      if (htmlVideoEl) htmlVideoEl.muted = !on;
      if (ytPlayer && ytReady) {
        if (on && typeof ytPlayer.unMute === 'function') ytPlayer.unMute();
        else if (!on && typeof ytPlayer.mute === 'function') ytPlayer.mute();
      }
    } catch {}
  }

  function setLocalAdStateForTest(inAd) {
    forcedLocalAdSim = Boolean(inAd);
    const rm = partyRooms.find(r => r.id === activeRoomId);
    if (!rm) return;
    if (forcedLocalAdSim) {
      wasInAd = true;
      localViewerStatus = 'ad';
      reportLocalViewerState(rm, 'ad', 15, true);
    } else {
      wasInAd = false;
      localViewerStatus = 'synced';
      reportLocalViewerState(rm, 'synced', 0, true);
      if (currentSyncState) applyRemoteState(currentSyncState, true);
    }
    updateControlsUI();
  }

  function handlePlayerErrorForTest(code) {
    const rm = partyRooms.find(r => r.id === activeRoomId);
    if (!rm) return false;
    const vid = (currentSyncState && (currentSyncState.videoId || currentSyncState.videoUrl)) || rm.youtubeId || '';
    handleVideoEmbedFailure(rm, Number(code || 150), vid);
    return true;
  }

  function applyEffectiveVideoVolume() {
    const effPct = Math.max(0, Math.min(100, Math.round(baseVideoVolPct * videoDuckFactor)));
    try {
      if (htmlVideoEl) htmlVideoEl.volume = effPct / 100;
      if (ytPlayer && ytReady && typeof ytPlayer.setVolume === 'function') ytPlayer.setVolume(effPct);
    } catch {}
    return effPct;
  }

  function setVolume(volPct) {
    baseVideoVolPct = Math.max(0, Math.min(100, Math.round(Number(volPct))));
    applyEffectiveVideoVolume();
  }

  function setVoiceDucking(factor01) {
    const clamped = Math.max(0.12, Math.min(1, Number.isFinite(Number(factor01)) ? Number(factor01) : 1));
    videoTargetDuckFactor = clamped;
    if (Math.abs(videoDuckFactor - videoTargetDuckFactor) < 0.015) {
      videoDuckFactor = videoTargetDuckFactor;
      if (videoDuckIv) { clearInterval(videoDuckIv); videoDuckIv = 0; }
      applyEffectiveVideoVolume();
      return;
    }
    if (videoDuckIv) return;
    videoDuckIv = setInterval(() => {
      const diff = videoTargetDuckFactor - videoDuckFactor;
      if (Math.abs(diff) < 0.025) {
        videoDuckFactor = videoTargetDuckFactor;
        clearInterval(videoDuckIv);
        videoDuckIv = 0;
      } else {
        videoDuckFactor += diff * 0.36;
      }
      applyEffectiveVideoVolume();
    }, 45);
  }

  return {
    syncRoom,
    handleAction,
    broadcastSyncUpdate,
    syncSpeaker,
    setVolume,
    setVoiceDucking,
    destroy,
    updateControlsUI,
    setLocalAdStateForTest,
    handlePlayerErrorForTest,
    getEffectiveVolumePct: () => Math.max(0, Math.min(100, Math.round(baseVideoVolPct * videoDuckFactor))),
    getCurrentState: () => currentSyncState,
    getLocalViewerStatus: () => localViewerStatus,
    getLastEmbedNotice: () => lastEmbedNotice
  };
})();
window.PartyVideoSync = PartyVideoSync;

/* ===== 4-User Peer-to-Peer WebRTC Crystal-Clear Audio Mesh + Auto-Recovery, Live Input Meter & Smooth Ducking ===== */
const PartyWebRtcMesh = (() => {
  let rawLocalStream = null;
  let processedLocalStream = null;
  let voiceCtx = null;
  let localAnalyser = null;
  let localSourceNode = null;
  let localVadBuf = null;

  // Single authoritative local microphone state synced with active tracks & UI
  let desiredMicOn = false;
  let localMicLive = false;
  let isCapturing = false;
  let isRecovering = false;
  let hardwareUnavailableFallback = false;
  let blockedInfo = null; // null | { code, blocked, retryable, shortLabel, message }
  let selectedDeviceId = 'default';
  let activeDeviceLabel = '';
  let availableAudioInputs = [];
  let localInputLevel = 0;
  let localMeterBars = [0.12, 0.12, 0.12, 0.12, 0.12];
  let testStateOverride = null;

  let hqModeActive = false;
  let appliedAudioConstraints = null;
  let roomKey = '';
  let signalUnsub = null;
  let vadInterval = 0;
  let watchdogInterval = 0;
  let recoveryTimer = 0;
  let hwMuteTimer = 0;
  let recoveryAttempts = 0;
  let acquireGeneration = 0;
  let inFlightAcquire = null;
  let envListenersBound = false;
  let micRefreshCount = 0;
  let lastMicError = '';

  const seenSignalIds = new Set();
  const peers = new Map();
  const peerRoomMap = new Map();
  const remoteAudios = new Map();
  const remoteAnalysers = new Map(); // uid -> { analyser, source, data }
  const speakingUsers = new Map(); // uid -> { active, level, forced }
  const micStateListeners = new Set();
  const iceConfig = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' }
    ]
  };

  function VMR() {
    return typeof window !== 'undefined' ? window.VoiceMicRules : null;
  }

  function getCurrentActiveRoom() {
    const rid = typeof getCurrentVrRoomId === 'function' ? getCurrentVrRoomId() : activePartyRoomId;
    return rid ? (partyRooms || []).find(r => r && r.id === rid) : null;
  }

  function getLocalSeatInfo(rm) {
    const room = rm || getCurrentActiveRoom();
    if (!room || !uid || typeof findUserSeatKeyInRoom !== 'function') {
      return { room, key: null, seat: null, onMicSeat: false };
    }
    const key = findUserSeatKeyInRoom(room, uid);
    const seat = key != null && room.seats ? room.seats[key] : null;
    const onMicSeat = Boolean(key != null && seat && isMicSeatIndex(Number(key), room));
    return { room, key, seat, onMicSeat };
  }

  function getRawTrackInfo() {
    const t = rawLocalStream && typeof rawLocalStream.getAudioTracks === 'function'
      ? rawLocalStream.getAudioTracks()[0]
      : null;
    return {
      track: t || null,
      readyState: t ? t.readyState : 'none',
      muted: Boolean(t && t.muted),
      enabled: Boolean(t && t.enabled),
      label: t && t.label ? String(t.label).trim() : ''
    };
  }

  function getProcessedTrackInfo() {
    const t = processedLocalStream && typeof processedLocalStream.getAudioTracks === 'function'
      ? processedLocalStream.getAudioTracks()[0]
      : null;
    return {
      track: t || null,
      readyState: t ? t.readyState : 'none',
      enabled: Boolean(t && t.enabled)
    };
  }

  function getActiveOutboundStream() {
    if (processedLocalStream && processedLocalStream.getAudioTracks().some(t => t && t.readyState === 'live') && (!voiceCtx || voiceCtx.state === 'running')) {
      return processedLocalStream;
    }
    return rawLocalStream || processedLocalStream || null;
  }

  function enhanceOpusSdp(sdp, hq) {
    const vmr = VMR();
    if (vmr && typeof vmr.tuneOpusSdpForSmoothVoice === 'function') {
      return vmr.tuneOpusSdpForSmoothVoice(sdp, hq);
    }
    if (!sdp || typeof sdp !== 'string') return sdp;
    try {
      const m = sdp.match(/a=rtpmap:(\d+) opus\/48000\/2/i);
      if (!m) return sdp;
      const pt = m[1];
      const fmtpRe = new RegExp(`a=fmtp:${pt} ([^\\r\\n]+)`, 'i');
      const bitrate = hq ? 64000 : 40000;
      const extras = `useinbandfec=1;usedtx=0;stereo=0;maxaveragebitrate=${bitrate}`;
      if (fmtpRe.test(sdp)) {
        return sdp.replace(fmtpRe, (line) => (line.includes('useinbandfec') ? line.replace(/usedtx=1/gi, 'usedtx=0') : `${line};${extras}`));
      }
      return sdp.replace(m[0], `${m[0]}\r\na=fmtp:${pt} minptime=10;${extras}`);
    } catch {
      return sdp;
    }
  }

  function ensureVoiceContext() {
    if (voiceCtx && voiceCtx.state !== 'closed') {
      if (voiceCtx.state === 'suspended' || voiceCtx.state === 'interrupted') {
        voiceCtx.resume().catch(() => {});
      }
      return voiceCtx;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try {
      voiceCtx = new Ctx({ latencyHint: 'interactive' });
      voiceCtx.onstatechange = () => {
        if (!voiceCtx) return;
        if (desiredMicOn && (voiceCtx.state === 'suspended' || voiceCtx.state === 'interrupted')) {
          voiceCtx.resume().catch(() => {
            scheduleAutoRecovery('audio_context_suspended');
          });
        }
        syncMicUiDom();
      };
      return voiceCtx;
    } catch {
      return null;
    }
  }

  function setupLocalVoicePipeline(stream, cfg) {
    teardownLocalPipelineNodes();
    const ctx = ensureVoiceContext();
    if (!ctx || !stream) {
      processedLocalStream = stream || null;
      return;
    }
    try {
      const proc = (cfg && cfg.processing) || {
        highpassHz: 85,
        compressorThresholdDb: -19,
        compressorKneeDb: 18,
        compressorRatio: 3.4,
        compressorAttackSec: 0.008,
        compressorReleaseSec: 0.18,
        outputGain: 1.05
      };
      const src = ctx.createMediaStreamSource(stream);
      // Remove low-frequency mic rumble / AC hum so speech is clean and natural
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = proc.highpassHz;
      hp.Q.value = 0.7;

      // Gentle voice dynamics leveling prevents harsh peaks & keeps quiet speech audible
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = proc.compressorThresholdDb;
      comp.knee.value = proc.compressorKneeDb;
      comp.ratio.value = proc.compressorRatio;
      comp.attack.value = proc.compressorAttackSec;
      comp.release.value = proc.compressorReleaseSec;

      const gain = ctx.createGain();
      gain.gain.value = proc.outputGain;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.65;

      const dest = ctx.createMediaStreamDestination();
      src.connect(hp);
      hp.connect(comp);
      comp.connect(gain);
      gain.connect(analyser);
      analyser.connect(dest);

      localSourceNode = src;
      localAnalyser = analyser;
      localVadBuf = new Uint8Array(analyser.fftSize);
      processedLocalStream = dest.stream;
    } catch {
      processedLocalStream = stream;
    }
  }

  function teardownLocalPipelineNodes() {
    try { if (localSourceNode) localSourceNode.disconnect(); } catch {}
    localSourceNode = null;
    localAnalyser = null;
    localVadBuf = null;
    processedLocalStream = null;
  }

  function attachRemoteAnalyser(remoteUid, stream) {
    if (!remoteUid || !stream) return;
    detachRemoteAnalyser(remoteUid);
    const ctx = ensureVoiceContext();
    if (!ctx) return;
    try {
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.7;
      source.connect(analyser);
      remoteAnalysers.set(remoteUid, { analyser, source, data: new Uint8Array(analyser.fftSize) });
    } catch {}
  }

  function detachRemoteAnalyser(remoteUid) {
    const prev = remoteAnalysers.get(remoteUid);
    if (prev) {
      try { prev.source.disconnect(); } catch {}
      remoteAnalysers.delete(remoteUid);
    }
  }

  function computeAnalyserRms(analyser, buf) {
    if (!analyser || !buf) return 0;
    try {
      analyser.getByteTimeDomainData(buf);
      let sumSq = 0;
      for (let i = 0; i < buf.length; i++) {
        const v = (buf[i] - 128) / 128;
        sumSq += v * v;
      }
      return Math.sqrt(sumSq / buf.length);
    } catch {
      return 0;
    }
  }

  function updateSeatWaveClassDom(targetUid, active, level) {
    const root = document.getElementById('partyFsRoot');
    if (!root || root.hidden || !targetUid) return;
    const seats = root.querySelectorAll(`[data-seat-uid="${CSS.escape ? CSS.escape(targetUid) : targetUid}"]`);
    seats.forEach(el => {
      el.classList.toggle('is-voice-active', Boolean(active));
      if (active) {
        el.style.setProperty('--voice-lvl', String(Math.max(0.25, Math.min(1, Number(level || 0.65)))));
      } else {
        el.style.removeProperty('--voice-lvl');
      }
    });
  }

  function getMicStatusSnapshot(rm) {
    const seatInfo = getLocalSeatInfo(rm);
    const rawInfo = getRawTrackInfo();
    const localSpk = speakingUsers.get(uid);
    const vmr = VMR();

    const baseInput = {
      onMicSeat: seatInfo.onMicSeat,
      desiredLive: desiredMicOn,
      capturing: isCapturing,
      recovering: isRecovering,
      blocked: Boolean(blockedInfo && blockedInfo.blocked),
      blockedShortLabel: blockedInfo ? blockedInfo.shortLabel : '',
      blockedMessage: blockedInfo ? blockedInfo.message : '',
      speaking: Boolean(localSpk && localSpk.active),
      level01: localInputLevel,
      deviceLabel: activeDeviceLabel || rawInfo.label || '',
      rawTrackState: rawInfo.readyState,
      rawTrackMuted: rawInfo.muted,
      hardwareUnavailableFallback
    };

    const mergedInput = testStateOverride ? { ...baseInput, ...testStateOverride } : baseInput;
    const resolved = vmr && typeof vmr.resolveMicUiState === 'function'
      ? vmr.resolveMicUiState(mergedInput)
      : {
          state: !mergedInput.onMicSeat ? 'listener' : (mergedInput.blocked ? 'blocked' : (!mergedInput.desiredLive ? 'muted' : (mergedInput.recovering ? 'reconnecting' : (mergedInput.capturing ? 'connecting' : 'live')))),
          label: !mergedInput.onMicSeat ? 'Listener' : (mergedInput.blocked ? (mergedInput.blockedShortLabel || 'Mic Blocked') : (!mergedInput.desiredLive ? 'Muted' : (mergedInput.recovering ? 'Reconnecting…' : (mergedInput.capturing ? 'Connecting…' : (mergedInput.speaking ? 'Speaking' : 'Mic Live'))))),
          subLabel: mergedInput.blocked ? mergedInput.blockedMessage : (mergedInput.deviceLabel || ''),
          icon: !mergedInput.onMicSeat ? '👂' : (mergedInput.blocked ? '⚠️' : (!mergedInput.desiredLive ? '🔇' : (mergedInput.recovering ? '🔄' : '🎙️'))),
          dockClass: !mergedInput.onMicSeat ? 'listener' : (mergedInput.blocked ? 'blocked' : (!mergedInput.desiredLive ? 'muted' : (mergedInput.recovering ? 'reconnecting' : (mergedInput.capturing ? 'connecting' : (mergedInput.speaking ? 'live speaking' : 'live'))))),
          ariaLabel: 'Toggle Microphone',
          showMeter: mergedInput.onMicSeat && mergedInput.desiredLive && !mergedInput.blocked && !mergedInput.capturing && !mergedInput.recovering,
          showRetry: Boolean(mergedInput.blocked),
          speaking: Boolean(mergedInput.speaking),
          level01: Number(mergedInput.level01 || 0),
          deviceLabel: mergedInput.deviceLabel || ''
        };

    return {
      ...resolved,
      bars: resolved.showMeter ? localMeterBars : [0.12, 0.12, 0.12, 0.12, 0.12],
      selectedDeviceId,
      availableDevicesCount: availableAudioInputs.length,
      errorCode: blockedInfo ? blockedInfo.code : ''
    };
  }

  function updateMicMeterDomOnly(snap) {
    const root = document.getElementById('partyFsRoot');
    if (!root || root.hidden) return;
    const barEl = root.querySelector('#pfsMicStatusBar');
    if (barEl) {
      const bars = barEl.querySelectorAll('[data-mic-bar]');
      const vals = snap && Array.isArray(snap.bars) ? snap.bars : localMeterBars;
      bars.forEach((b, i) => {
        const pct = Math.round(Math.max(14, Math.min(100, Number(vals[i] || 0.12) * 100)));
        b.style.height = `${pct}%`;
        b.classList.toggle('hot', pct >= 58);
      });
      const lbl = barEl.querySelector('[data-mic-state-label]');
      if (lbl && snap && lbl.textContent !== snap.label) {
        lbl.textContent = snap.label;
      }
      barEl.classList.toggle('is-speaking', Boolean(snap && snap.speaking));
    }
    const micBtn = root.querySelector('#pfsMicBtn');
    if (micBtn && snap) {
      micBtn.classList.toggle('speaking', Boolean(snap.speaking && snap.state === 'live'));
      micBtn.style.setProperty('--mic-lvl', String(Math.max(0, Math.min(1, Number(snap.level01 || 0)))));
    }
  }

  function syncMicUiDom(rm) {
    const snap = getMicStatusSnapshot(rm);
    micStateListeners.forEach(fn => { try { fn(snap); } catch {} });

    const root = document.getElementById('partyFsRoot');
    if (!root || root.hidden) return snap;

    const micBtn = root.querySelector('#pfsMicBtn');
    if (micBtn) {
      micBtn.className = `pfs-dock-ico ${snap.dockClass}`;
      micBtn.textContent = snap.icon;
      micBtn.setAttribute('aria-label', snap.ariaLabel);
      micBtn.setAttribute('title', snap.subLabel ? `${snap.label} — ${snap.subLabel}` : snap.label);
      micBtn.dataset.micState = snap.state;
      micBtn.style.setProperty('--mic-lvl', String(Math.max(0, Math.min(1, Number(snap.level01 || 0)))));
    }

    const barEl = root.querySelector('#pfsMicStatusBar');
    if (barEl) {
      const deviceShort = snap.deviceLabel
        ? (snap.deviceLabel.length > 22 ? snap.deviceLabel.slice(0, 21) + '…' : snap.deviceLabel)
        : (snap.availableDevicesCount > 1 ? 'Switch Mic' : 'Mic Input');
      const renderKey = `${snap.state}|${snap.showMeter ? 1 : 0}|${snap.showRetry ? 1 : 0}|${snap.subLabel}|${deviceShort}|${snap.availableDevicesCount}`;
      barEl.dataset.micState = snap.state;
      barEl.className = `pfs-mic-bar state-${snap.state}${snap.speaking ? ' is-speaking' : ''}`;
      if (barEl.dataset.renderKey !== renderKey) {
        barEl.dataset.renderKey = renderKey;
        const meterHtml = snap.showMeter
          ? `<span class="pfs-mic-meter" data-testid="vr-mic-level-meter" aria-label="Live microphone input level">
              <i data-mic-bar="0"></i><i data-mic-bar="1"></i><i data-mic-bar="2"></i><i data-mic-bar="3"></i><i data-mic-bar="4"></i>
            </span>`
          : '';
        const retryHtml = snap.showRetry
          ? `<button type="button" class="pfs-mic-chip retry" data-pfs-act="retry-mic" data-testid="vr-mic-retry-btn">↻ Retry Mic</button>`
          : '';
        const deviceHtml = snap.state !== 'listener'
          ? `<button type="button" class="pfs-mic-chip dev" data-pfs-act="open-mic-device" data-testid="vr-mic-device-btn" title="Audio input &amp; voice settings">🎛️ ${esc(deviceShort)}</button>`
          : '';
        barEl.innerHTML = `
          <div class="pfs-mic-bar-left">
            <span class="pfs-mic-dot" aria-hidden="true"></span>
            <b class="pfs-mic-lbl" data-mic-state-label data-testid="vr-mic-state-label">${esc(snap.label)}</b>
            ${meterHtml}
            ${!snap.showMeter && snap.subLabel ? `<span class="pfs-mic-sub" data-testid="vr-mic-sub-label">${esc(snap.subLabel)}</span>` : ''}
          </div>
          <div class="pfs-mic-bar-right">
            ${retryHtml}
            ${deviceHtml}
          </div>
        `;
      }
      updateMicMeterDomOnly(snap);
    }
    return snap;
  }

  function syncVoiceMediaDucking() {
    const rules = PRR();
    let localSpeaking = false;
    let remoteSpeaking = false;
    speakingUsers.forEach((st, u) => {
      if (!st || !st.active) return;
      if (u === uid) localSpeaking = true;
      else remoteSpeaking = true;
    });
    const anyVoiceSpeaking = localSpeaking || remoteSpeaking;
    const activeRm = getCurrentActiveRoom();
    const activeMicCount = activeRm
      ? Object.entries(activeRm.seats || {}).filter(([k, s]) => s && s.uid && isMicSeatIndex(k, activeRm) && !s.muted).length
      : 0;
    const factor = rules && typeof rules.computeDuckedMediaVolume === 'function'
      ? rules.computeDuckedMediaVolume(1, { anyVoiceSpeaking, localSpeaking, remoteSpeaking, localMicLive, activeMicCount })
      : (anyVoiceSpeaking ? 0.4 : (localMicLive ? 0.72 : 1));
    if (PartyAudioPlayer && typeof PartyAudioPlayer.setVoiceDucking === 'function') {
      PartyAudioPlayer.setVoiceDucking(factor);
    }
    if (PartyVideoSync && typeof PartyVideoSync.setVoiceDucking === 'function') {
      PartyVideoSync.setVoiceDucking(factor);
    }
    return factor;
  }

  function runVadTick() {
    const rules = PRR();
    const vmr = VMR();
    const evalRemoteVad = (rms, prev) => (rules && typeof rules.evaluateVoiceActivityLevel === 'function'
      ? rules.evaluateVoiceActivityLevel(rms, prev)
      : { speaking: prev ? rms >= 0.016 : rms >= 0.032, level: Math.min(1, rms * 5) });

    let changed = false;
    if (localMicLive && localAnalyser && !testStateOverride) {
      const prev = speakingUsers.get(uid) || { active: false, level: 0, forced: false };
      if (!prev.forced) {
        if (!localVadBuf || localVadBuf.length !== localAnalyser.fftSize) {
          localVadBuf = new Uint8Array(localAnalyser.fftSize);
        }
        const rms = computeAnalyserRms(localAnalyser, localVadBuf);
        const meterRes = vmr && typeof vmr.computeSmoothedInputLevel === 'function'
          ? vmr.computeSmoothedInputLevel(rms, localInputLevel, prev.active)
          : { speaking: prev.active ? rms >= 0.012 : rms >= 0.024, level01: Math.min(1, rms * 5), bars: [0.2, 0.3, 0.4, 0.3, 0.2] };
        const prevLvl = localInputLevel;
        localInputLevel = meterRes.level01;
        localMeterBars = meterRes.bars;

        if (meterRes.speaking !== prev.active || Math.abs(meterRes.level01 - prevLvl) > 0.04) {
          speakingUsers.set(uid, { active: meterRes.speaking, level: meterRes.level01, forced: false });
          updateSeatWaveClassDom(uid, meterRes.speaking, meterRes.level01);
          updateMicMeterDomOnly(getMicStatusSnapshot());
          if (meterRes.speaking !== prev.active) changed = true;
        }
      }
    } else if (!localMicLive && localInputLevel > 0 && !testStateOverride) {
      localInputLevel = 0;
      localMeterBars = [0.12, 0.12, 0.12, 0.12, 0.12];
      updateMicMeterDomOnly(getMicStatusSnapshot());
    }

    remoteAnalysers.forEach((info, rUid) => {
      const prev = speakingUsers.get(rUid) || { active: false, level: 0, forced: false };
      if (prev.forced) return;
      const rms = computeAnalyserRms(info.analyser, info.data);
      const res = evalRemoteVad(rms, prev.active);
      if (res.speaking !== prev.active || Math.abs(res.level - prev.level) > 0.12) {
        speakingUsers.set(rUid, { active: res.speaking, level: res.level, forced: false });
        updateSeatWaveClassDom(rUid, res.speaking, res.level);
        if (res.speaking !== prev.active) changed = true;
      }
    });

    if (changed) syncVoiceMediaDucking();
  }

  function ensureVoiceMonitorRunning() {
    if (!vadInterval && (localMicLive || remoteAnalysers.size > 0)) {
      vadInterval = setInterval(runVadTick, 70);
    }
    if (!watchdogInterval && desiredMicOn) {
      watchdogInterval = setInterval(() => runHealthCheck('watchdog'), 2500);
    }
  }

  function stopVoiceMonitorIfIdle() {
    if (!localMicLive && remoteAnalysers.size === 0 && vadInterval) {
      clearInterval(vadInterval);
      vadInterval = 0;
    }
    if (!desiredMicOn && watchdogInterval) {
      clearInterval(watchdogInterval);
      watchdogInterval = 0;
    }
  }

  async function listAudioInputs() {
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.enumerateDevices !== 'function') {
      availableAudioInputs = [];
      return [];
    }
    try {
      const devs = await navigator.mediaDevices.enumerateDevices();
      const inputs = (devs || [])
        .filter(d => d && d.kind === 'audioinput')
        .map((d, idx) => ({
          deviceId: String(d.deviceId || 'default'),
          label: String(d.label || '').trim() || (idx === 0 ? 'Default Microphone' : `Microphone ${idx + 1}`)
        }));
      availableAudioInputs = inputs;
      const rawInfo = getRawTrackInfo();
      if (rawInfo.label) {
        activeDeviceLabel = rawInfo.label;
      } else if (selectedDeviceId !== 'default') {
        const match = inputs.find(x => x.deviceId === selectedDeviceId);
        if (match) activeDeviceLabel = match.label;
      } else if (inputs[0] && !activeDeviceLabel) {
        activeDeviceLabel = inputs[0].label;
      }
      syncMicUiDom();
      return inputs;
    } catch {
      return availableAudioInputs;
    }
  }

  function clearRecoveryTimers() {
    if (recoveryTimer) { clearTimeout(recoveryTimer); recoveryTimer = 0; }
    if (hwMuteTimer) { clearTimeout(hwMuteTimer); hwMuteTimer = 0; }
  }

  function scheduleAutoRecovery(trigger) {
    if (!desiredMicOn || hardwareUnavailableFallback) return;
    const rawInfo = getRawTrackInfo();
    const procInfo = getProcessedTrackInfo();
    const vmr = VMR();
    const selectedDeviceRemoved = Boolean(
      selectedDeviceId &&
      selectedDeviceId !== 'default' &&
      availableAudioInputs.length > 0 &&
      !availableAudioInputs.some(d => d.deviceId === selectedDeviceId)
    );
    const decision = vmr && typeof vmr.shouldAutoRecoverMic === 'function'
      ? vmr.shouldAutoRecoverMic({
          desiredLive: desiredMicOn,
          blockedCode: blockedInfo ? blockedInfo.code : '',
          recoveryAttempts,
          trigger,
          rawTrackState: rawInfo.readyState,
          rawTrackMuted: rawInfo.muted,
          processedTrackState: procInfo.readyState,
          audioCtxState: voiceCtx ? voiceCtx.state : 'none',
          selectedDeviceRemoved
        })
      : { recover: rawInfo.readyState !== 'live', needsCapture: rawInfo.readyState !== 'live' };

    if (!decision.recover) {
      if (decision.reason === 'max_attempts_reached' && desiredMicOn && rawInfo.readyState !== 'live') {
        isRecovering = false;
        localMicLive = false;
        blockedInfo = {
          code: 'recovery_failed',
          blocked: true,
          retryable: true,
          shortLabel: 'Mic Disconnected',
          message: 'Microphone stream dropped. Tap Retry Mic to reconnect.'
        };
        syncMicUiDom();
      }
      return;
    }

    if (decision.needsContextResume && !decision.needsCapture && !decision.needsPipelineRebuild) {
      if (voiceCtx && (voiceCtx.state === 'suspended' || voiceCtx.state === 'interrupted')) {
        voiceCtx.resume().then(() => {
          attachOutboundTrackToExistingPeers();
          syncMicUiDom();
        }).catch(() => {});
      }
      return;
    }

    if (decision.needsPeerResync && !decision.needsCapture) {
      attachOutboundTrackToExistingPeers();
      restartFailedPeers();
      return;
    }

    if (recoveryTimer) return;
    isRecovering = true;
    syncMicUiDom();

    const delayMs = vmr && typeof vmr.computeRecoveryDelayMs === 'function'
      ? vmr.computeRecoveryDelayMs(recoveryAttempts)
      : 500;
    recoveryAttempts++;

    recoveryTimer = setTimeout(async () => {
      recoveryTimer = 0;
      if (!desiredMicOn) {
        isRecovering = false;
        syncMicUiDom();
        return;
      }
      if (selectedDeviceRemoved) {
        selectedDeviceId = 'default';
      }
      const ok = await enableMic(true, {
        hqAudio: hqModeActive,
        forceRecapture: Boolean(decision.needsCapture),
        fromRecovery: true
      });
      if (ok) {
        isRecovering = false;
        recoveryAttempts = 0;
        attachOutboundTrackToExistingPeers();
        restartFailedPeers();
        syncMicUiDom();
      } else if (desiredMicOn && (!blockedInfo || blockedInfo.code !== 'permission_denied')) {
        scheduleAutoRecovery('retry_backoff');
      } else {
        isRecovering = false;
        syncMicUiDom();
      }
    }, delayMs);
  }

  function runHealthCheck(trigger) {
    if (!desiredMicOn || isCapturing || hardwareUnavailableFallback) return;
    const seatInfo = getLocalSeatInfo();
    if (!seatInfo.onMicSeat) {
      setMicMuted(true);
      return;
    }
    const rawInfo = getRawTrackInfo();
    const procInfo = getProcessedTrackInfo();
    if (voiceCtx && (voiceCtx.state === 'suspended' || voiceCtx.state === 'interrupted')) {
      voiceCtx.resume().catch(() => {});
    }
    if (rawInfo.readyState !== 'live' || rawInfo.muted || (procInfo.readyState !== 'live' && procInfo.readyState !== 'none')) {
      scheduleAutoRecovery(trigger || 'watchdog');
    } else if (trigger === 'online' || trigger === 'visibility') {
      attachOutboundTrackToExistingPeers();
      restartFailedPeers();
    }
  }

  function bindEnvironmentListeners() {
    if (envListenersBound) return;
    envListenersBound = true;
    if (typeof navigator !== 'undefined' && navigator.mediaDevices && typeof navigator.mediaDevices.addEventListener === 'function') {
      navigator.mediaDevices.addEventListener('devicechange', async () => {
        await listAudioInputs();
        if (desiredMicOn) {
          scheduleAutoRecovery('devicechange');
        }
      });
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && desiredMicOn) {
          runHealthCheck('visibility');
        }
      });
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        if (desiredMicOn) {
          runHealthCheck('online');
        }
      });
    }
  }

  function unsubscribeSignals() {
    if (typeof signalUnsub === 'function') {
      try { signalUnsub(); } catch {}
    }
    signalUnsub = null;
    seenSignalIds.clear();
  }

  function subscribeSignals(currentRoomId) {
    if (!currentRoomId || String(currentRoomId).startsWith('pr_seed_')) return;
    if (roomKey === currentRoomId && signalUnsub) return;
    unsubscribeSignals();
    roomKey = currentRoomId;
    if (!online || !db || !F || typeof F.onSnapshot !== 'function') return;
    try {
      const q = F.query(
        F.collection(db, 'party_rooms', currentRoomId, 'webrtc_signals'),
        F.where('to', '==', uid)
      );
      signalUnsub = F.onSnapshot(q, snap => {
        snap.docs.forEach(d => {
          if (seenSignalIds.has(d.id)) return;
          seenSignalIds.add(d.id);
          const sig = d.data();
          handleSignalDoc(currentRoomId, sig);
          dbOp(() => F.deleteDoc(F.doc(db, 'party_rooms', currentRoomId, 'webrtc_signals', d.id)));
        });
      }, () => {});
    } catch {}
  }

  function getRemoteAudioEl(remoteUid) {
    let a = remoteAudios.get(remoteUid);
    if (!a) {
      a = document.createElement('audio');
      a.autoplay = true;
      a.playsInline = true;
      a.volume = 0.96;
      a.muted = !partySpeakerOn;
      document.body.appendChild(a);
      remoteAudios.set(remoteUid, a);
    }
    return a;
  }

  function stopAndClearRawStream() {
    clearRecoveryTimers();
    teardownLocalPipelineNodes();
    if (rawLocalStream) {
      try {
        rawLocalStream.getTracks().forEach(t => {
          t.onended = null;
          t.onmute = null;
          t.onunmute = null;
          t.stop();
        });
      } catch {}
    }
    rawLocalStream = null;
  }

  function attachOutboundTrackToExistingPeers() {
    const outStream = getActiveOutboundStream();
    if (!outStream) return;
    const outTrack = outStream.getAudioTracks()[0];
    if (!outTrack) return;
    peers.forEach(pc => {
      try {
        if (!pc || pc.connectionState === 'closed') return;
        const senders = pc.getSenders ? pc.getSenders() : [];
        const audioSender = senders.find(s => (s.track && s.track.kind === 'audio') || (!s.track && s.dtmf));
        if (audioSender && typeof audioSender.replaceTrack === 'function') {
          audioSender.replaceTrack(outTrack).catch(() => {});
        } else {
          pc.addTrack(outTrack, outStream);
        }
      } catch {}
    });
  }

  async function renegotiatePeer(remoteUid, pc, currentRoomId, iceRestart) {
    if (!pc || pc.connectionState === 'closed' || !online || !db || !F || !currentRoomId) return;
    if (pc.signalingState !== 'stable') return;
    try {
      const offer = await pc.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: false,
        iceRestart: Boolean(iceRestart)
      });
      if (offer && offer.sdp) offer.sdp = enhanceOpusSdp(offer.sdp, hqModeActive);
      await pc.setLocalDescription(offer);
      const sigId = `${currentRoomId}_${uid}_${remoteUid}_offer_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
      await dbOp(() => F.setDoc(F.doc(db, 'party_rooms', currentRoomId, 'webrtc_signals', sigId), {
        from: uid,
        to: remoteUid,
        kind: 'offer',
        payload: JSON.stringify(offer),
        ts: Date.now()
      }));
    } catch {}
  }

  function restartFailedPeers() {
    peers.forEach((pc, remoteUid) => {
      if (!pc || pc.connectionState === 'closed') return;
      const st = pc.iceConnectionState || pc.connectionState;
      if (st === 'failed' || st === 'disconnected') {
        const rid = peerRoomMap.get(remoteUid) || roomKey;
        if (typeof pc.restartIce === 'function') {
          try { pc.restartIce(); } catch {}
        }
        renegotiatePeer(remoteUid, pc, rid, true);
      }
    });
  }

  function bindTrackLifecycle(capturedStream) {
    capturedStream.getAudioTracks().forEach(t => {
      try { if ('contentHint' in t) t.contentHint = 'speech'; } catch {}
      if (t.label) activeDeviceLabel = String(t.label).trim();
      t.onended = () => {
        if (rawLocalStream !== capturedStream) return;
        teardownLocalPipelineNodes();
        rawLocalStream = null;
        localMicLive = false;
        speakingUsers.delete(uid);
        updateSeatWaveClassDom(uid, false, 0);
        if (desiredMicOn) {
          scheduleAutoRecovery('track_ended');
        } else {
          syncMicUiDom();
        }
      };
      t.onmute = () => {
        if (rawLocalStream !== capturedStream || !desiredMicOn) return;
        syncMicUiDom();
        if (hwMuteTimer) clearTimeout(hwMuteTimer);
        hwMuteTimer = setTimeout(() => {
          hwMuteTimer = 0;
          if (rawLocalStream === capturedStream && desiredMicOn && t.muted) {
            scheduleAutoRecovery('track_muted_timeout');
          }
        }, 900);
      };
      t.onunmute = () => {
        if (rawLocalStream !== capturedStream) return;
        if (hwMuteTimer) { clearTimeout(hwMuteTimer); hwMuteTimer = 0; }
        isRecovering = false;
        recoveryAttempts = 0;
        if (desiredMicOn) {
          localMicLive = true;
          attachOutboundTrackToExistingPeers();
          ensureVoiceMonitorRunning();
        }
        syncMicUiDom();
      };
    });
  }

  async function enableMic(shouldUnmute = true, opts = {}) {
    bindEnvironmentListeners();
    const unmute = Boolean(shouldUnmute);
    if (!unmute) {
      setMicMuted(true);
      return true;
    }

    if (inFlightAcquire && !opts.forceRecapture) {
      return inFlightAcquire;
    }

    const gen = ++acquireGeneration;
    const task = (async () => {
      const activeRm = getCurrentActiveRoom();
      const prevHq = hqModeActive;
      hqModeActive = Boolean(opts.hqAudio != null ? opts.hqAudio : (activeRm && activeRm.hqAudio));
      const hqChanged = Boolean(rawLocalStream && prevHq !== hqModeActive);
      const deviceChanged = Boolean(opts.deviceId && opts.deviceId !== selectedDeviceId);
      if (opts.deviceId) selectedDeviceId = String(opts.deviceId);

      const vmr = VMR();
      const rules = PRR();
      const cfg = vmr && typeof vmr.buildPreferredMicConstraints === 'function'
        ? vmr.buildPreferredMicConstraints({ hqAudio: hqModeActive, deviceId: selectedDeviceId })
        : (rules && typeof rules.buildVoiceAudioConstraints === 'function'
            ? rules.buildVoiceAudioConstraints({ hqAudio: hqModeActive })
            : {
                hq: hqModeActive,
                primary: { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 }, video: false },
                safe: { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false },
                basic: { audio: true, video: false }
              });
      appliedAudioConstraints = cfg;
      lastMicError = '';
      blockedInfo = null;
      testStateOverride = null;
      desiredMicOn = true;

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        hardwareUnavailableFallback = true;
        localMicLive = true;
        isCapturing = false;
        isRecovering = false;
        micRefreshCount++;
        syncVoiceMediaDucking();
        syncMicUiDom(activeRm);
        if (!opts.autoJoin && !opts.fromRecovery) {
          toast('Microphone hardware unavailable — Voice Room UI active');
        }
        return true;
      }

      const ctx = ensureVoiceContext();
      const health = typeof CoupleHomeRules !== 'undefined' && typeof CoupleHomeRules.evaluateMicRefreshNeed === 'function'
        ? CoupleHomeRules.evaluateMicRefreshNeed({
            rawStream: rawLocalStream,
            processedStream: processedLocalStream,
            audioCtxState: ctx ? ctx.state : '',
            hqChanged: hqChanged || deviceChanged || Boolean(opts.forceRecapture),
            hasAnalyser: Boolean(localAnalyser),
            fromToggle: Boolean(opts.fromToggle)
          })
        : {
            needsCapture: !rawLocalStream || !rawLocalStream.getAudioTracks().some(t => t && t.readyState === 'live') || hqChanged || deviceChanged || Boolean(opts.forceRecapture),
            needsPipelineRebuild: !processedLocalStream || !processedLocalStream.getAudioTracks().some(t => t && t.readyState === 'live') || !localAnalyser,
            needsContextResume: Boolean(ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted')),
            needsPeerTrackSync: true
          };

      if (ctx && health.needsContextResume) {
        try { await ctx.resume(); } catch {}
      }

      if (health.needsCapture) {
        isCapturing = true;
        if (!opts.fromRecovery) isRecovering = false;
        syncMicUiDom(activeRm);

        stopAndClearRawStream();
        const attempts = Array.isArray(cfg.attempts) && cfg.attempts.length
          ? cfg.attempts
          : [cfg.primary, cfg.safe, cfg.basic];
        let captured = null;
        let lastErrObj = null;
        for (const constraints of attempts) {
          try {
            captured = await navigator.mediaDevices.getUserMedia(constraints);
            if (captured) break;
          } catch (err) {
            lastErrObj = err;
            lastMicError = String((err && err.name) || 'mic_error');
            const classified = vmr && typeof vmr.classifyMicError === 'function' ? vmr.classifyMicError(err) : null;
            if (classified && classified.code === 'permission_denied') {
              // Permission denial won't succeed with relaxed constraints; fail fast with clear message
              break;
            }
          }
        }

        // If user muted or left room while getUserMedia was pending, release immediately
        if (gen !== acquireGeneration || !desiredMicOn) {
          if (captured) {
            try { captured.getTracks().forEach(t => t.stop()); } catch {}
          }
          isCapturing = false;
          syncMicUiDom();
          return false;
        }

        isCapturing = false;
        if (!captured) {
          const classified = vmr && typeof vmr.classifyMicError === 'function'
            ? vmr.classifyMicError(lastErrObj || { name: lastMicError })
            : { code: lastMicError || 'mic_error', blocked: true, retryable: true, shortLabel: 'Mic Blocked', message: 'Microphone permission denied or unavailable.' };
          if (classified.fallbackToDefaultDevice && selectedDeviceId !== 'default') {
            selectedDeviceId = 'default';
          }
          blockedInfo = classified;
          desiredMicOn = false;
          localMicLive = false;
          isRecovering = false;
          syncVoiceMediaDucking();
          syncMicUiDom(activeRm);
          if (!opts.fromRecovery) {
            toast(`⚠️ ${classified.shortLabel}: ${classified.message}`);
          }
          return false;
        }

        rawLocalStream = captured;
        bindTrackLifecycle(captured);
        setupLocalVoicePipeline(rawLocalStream, cfg);
        attachOutboundTrackToExistingPeers();
        micRefreshCount++;
        recoveryAttempts = 0;
        listAudioInputs();
      } else if (health.needsPipelineRebuild && rawLocalStream) {
        setupLocalVoicePipeline(rawLocalStream, cfg);
        attachOutboundTrackToExistingPeers();
        micRefreshCount++;
      } else if (health.needsPeerTrackSync) {
        attachOutboundTrackToExistingPeers();
        micRefreshCount++;
      }

      if (gen !== acquireGeneration || !desiredMicOn) {
        return false;
      }

      localMicLive = true;
      isRecovering = false;
      blockedInfo = null;
      if (rawLocalStream) {
        rawLocalStream.getAudioTracks().forEach(t => { t.enabled = true; });
      }
      if (processedLocalStream) {
        processedLocalStream.getAudioTracks().forEach(t => { t.enabled = true; });
      }
      if (ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted')) {
        try { await ctx.resume(); } catch {}
      }
      ensureVoiceMonitorRunning();
      syncVoiceMediaDucking();
      syncMicUiDom(activeRm);
      return true;
    })();

    inFlightAcquire = task;
    try {
      return await task;
    } finally {
      if (inFlightAcquire === task) inFlightAcquire = null;
    }
  }

  function setMicMuted(muted) {
    const isMuted = Boolean(muted);
    if (!isMuted) {
      enableMic(true, { hqAudio: hqModeActive, fromToggle: true });
      return;
    }
    acquireGeneration++;
    desiredMicOn = false;
    localMicLive = false;
    isCapturing = false;
    isRecovering = false;
    testStateOverride = null;
    clearRecoveryTimers();
    if (rawLocalStream) {
      rawLocalStream.getAudioTracks().forEach(t => {
        try { t.enabled = false; } catch {}
      });
    }
    if (processedLocalStream) {
      processedLocalStream.getAudioTracks().forEach(t => {
        try { t.enabled = false; } catch {}
      });
    }
    // Keep remote listener audio active & unmuted when local mic is muted
    remoteAudios.forEach(a => {
      try {
        a.muted = !partySpeakerOn;
        if (partySpeakerOn && a.srcObject && a.paused) {
          a.play().catch(() => {});
        }
      } catch {}
    });
    localInputLevel = 0;
    localMeterBars = [0.12, 0.12, 0.12, 0.12, 0.12];
    speakingUsers.delete(uid);
    updateSeatWaveClassDom(uid, false, 0);
    stopVoiceMonitorIfIdle();
    syncVoiceMediaDucking();
    syncMicUiDom();
  }

  async function switchAudioInput(deviceId) {
    const nextId = String(deviceId || 'default');
    selectedDeviceId = nextId;
    const match = availableAudioInputs.find(d => d.deviceId === nextId);
    if (match) activeDeviceLabel = match.label;
    if (desiredMicOn || localMicLive) {
      const ok = await enableMic(true, {
        hqAudio: hqModeActive,
        deviceId: nextId,
        forceRecapture: true
      });
      if (ok) {
        attachOutboundTrackToExistingPeers();
        toast(`🎙️ Switched mic to ${activeDeviceLabel || 'selected device'}`);
      }
      return ok;
    }
    syncMicUiDom();
    return true;
  }

  async function retryMic() {
    const seatInfo = getLocalSeatInfo();
    if (!seatInfo.onMicSeat) {
      toast('Sit on a Mic Seat first to enable microphone');
      return false;
    }
    blockedInfo = null;
    recoveryAttempts = 0;
    const ok = await enableMic(true, {
      hqAudio: Boolean(seatInfo.room && seatInfo.room.hqAudio),
      forceRecapture: true,
      fromToggle: true
    });
    if (ok && seatInfo.room && seatInfo.key != null && seatInfo.room.seats[seatInfo.key]) {
      seatInfo.room.seats[seatInfo.key].muted = false;
      seatInfo.room.seats[seatInfo.key].speaking = true;
      syncMicPeers(seatInfo.room);
      persistPartyRoom(seatInfo.room);
    }
    return ok;
  }

  function syncSpeaker(on) {
    remoteAudios.forEach(a => { a.muted = !on; });
  }

  function createPeer(remoteUid, currentRoomId) {
    if (peers.has(remoteUid)) return peers.get(remoteUid);
    const pc = new RTCPeerConnection(iceConfig);
    peerRoomMap.set(remoteUid, currentRoomId);
    const outStream = getActiveOutboundStream();
    if (outStream) {
      outStream.getTracks().forEach(track => pc.addTrack(track, outStream));
    }
    pc.ontrack = ev => {
      const audioEl = getRemoteAudioEl(remoteUid);
      const streamObj = (ev.streams && ev.streams[0])
        ? ev.streams[0]
        : (ev.track ? new MediaStream([ev.track]) : null);
      if (streamObj) {
        audioEl.srcObject = streamObj;
        audioEl.muted = !partySpeakerOn;
        audioEl.volume = 0.98;
        audioEl.play().catch(() => {});
        attachRemoteAnalyser(remoteUid, streamObj);
        ensureVoiceMonitorRunning();
      }
    };
    pc.onicecandidate = ev => {
      if (!ev.candidate || !online || !db || !F || !currentRoomId) return;
      const sigId = `${currentRoomId}_${uid}_${remoteUid}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
      dbOp(() => F.setDoc(F.doc(db, 'party_rooms', currentRoomId, 'webrtc_signals', sigId), {
        from: uid,
        to: remoteUid,
        kind: 'ice',
        payload: JSON.stringify(ev.candidate),
        ts: Date.now()
      }));
    };
    pc.oniceconnectionstatechange = () => {
      if (peers.get(remoteUid) !== pc) return;
      const st = pc.iceConnectionState || pc.connectionState;
      if (st === 'failed') {
        if (typeof pc.restartIce === 'function') {
          try { pc.restartIce(); } catch {}
        }
        renegotiatePeer(remoteUid, pc, currentRoomId, true);
      } else if (st === 'disconnected') {
        setTimeout(() => {
          if (peers.get(remoteUid) === pc && (pc.iceConnectionState === 'disconnected' || pc.iceConnectionState === 'failed')) {
            if (typeof pc.restartIce === 'function') {
              try { pc.restartIce(); } catch {}
            }
            renegotiatePeer(remoteUid, pc, currentRoomId, true);
          }
        }, 1200);
      }
    };
    peers.set(remoteUid, pc);
    return pc;
  }

  async function syncMicPeers(rm) {
    if (!rm || !rm.id) return;
    hqModeActive = Boolean(rm.hqAudio);
    subscribeSignals(rm.id);
    const seatedUids = Object.entries(rm.seats || {})
      .filter(([k, s]) => s && s.uid && isMicSeatIndex(k, rm))
      .map(([, s]) => s.uid)
      .slice(0, MIC_SEAT_LIMIT + (rm.ownerSideSeat ? 1 : 0));

    const activeUnmutedUids = Object.entries(rm.seats || {})
      .filter(([k, s]) => s && s.uid && isMicSeatIndex(k, rm) && !s.muted)
      .map(([, s]) => s.uid);

    const iAmActiveMic = activeUnmutedUids.includes(uid);
    if (!iAmActiveMic && (localMicLive || desiredMicOn)) {
      setMicMuted(true);
    } else {
      syncVoiceMediaDucking();
      syncMicUiDom(rm);
    }

    [...peers.keys()].forEach(pUid => {
      if (!seatedUids.includes(pUid)) {
        try { peers.get(pUid).close(); } catch {}
        peers.delete(pUid);
        peerRoomMap.delete(pUid);
        detachRemoteAnalyser(pUid);
        const remA = remoteAudios.get(pUid);
        if (remA) {
          try { remA.pause(); remA.srcObject = null; remA.remove(); } catch {}
          remoteAudios.delete(pUid);
        }
        speakingUsers.delete(pUid);
        updateSeatWaveClassDom(pUid, false, 0);
      }
    });
    stopVoiceMonitorIfIdle();

    if (!online || !db || !F || String(rm.id).startsWith('pr_seed_')) return;

    for (const targetUid of seatedUids) {
      if (targetUid === uid) continue;
      const existingPc = peers.get(targetUid);
      if (!existingPc) {
        if (String(uid) < String(targetUid)) {
          const pc = createPeer(targetUid, rm.id);
          await renegotiatePeer(targetUid, pc, rm.id, false);
        }
      } else {
        const st = existingPc.iceConnectionState || existingPc.connectionState;
        if (st === 'failed' || st === 'disconnected') {
          await renegotiatePeer(targetUid, existingPc, rm.id, true);
        }
      }
    }
  }

  async function handleSignalDoc(currentRoomId, sig) {
    if (!sig || sig.to !== uid || !sig.from || sig.from === uid) return;
    try {
      const data = JSON.parse(sig.payload || '{}');
      const pc = createPeer(sig.from, currentRoomId);
      if (sig.kind === 'offer') {
        await pc.setRemoteDescription(new RTCSessionDescription(data));
        const ans = await pc.createAnswer();
        if (ans && ans.sdp) ans.sdp = enhanceOpusSdp(ans.sdp, hqModeActive);
        await pc.setLocalDescription(ans);
        const sigId = `${currentRoomId}_${uid}_${sig.from}_ans_${Date.now().toString(36)}`;
        await dbOp(() => F.setDoc(F.doc(db, 'party_rooms', currentRoomId, 'webrtc_signals', sigId), {
          from: uid,
          to: sig.from,
          kind: 'answer',
          payload: JSON.stringify(ans),
          ts: Date.now()
        }));
      } else if (sig.kind === 'answer' && pc.signalingState === 'have-local-offer') {
        await pc.setRemoteDescription(new RTCSessionDescription(data));
      } else if (sig.kind === 'ice') {
        await pc.addIceCandidate(new RTCIceCandidate(data)).catch(() => {});
      }
    } catch {}
  }

  function isUserVoiceActive(targetUid) {
    const st = speakingUsers.get(targetUid);
    return Boolean(st && st.active);
  }

  function setVoiceActivityForTest(targetUid, active, level = 0.85) {
    if (!targetUid) return false;
    const lvl = Number(level || 0.85);
    if (active) {
      speakingUsers.set(targetUid, { active: true, level: lvl, forced: true });
      if (targetUid === uid) {
        const vmr = VMR();
        const meter = vmr && typeof vmr.computeSmoothedInputLevel === 'function'
          ? vmr.computeSmoothedInputLevel(Math.max(0.05, lvl * 0.18), lvl, true)
          : { level01: lvl, bars: [0.55, 0.85, 0.96, 0.8, 0.5] };
        localInputLevel = meter.level01;
        localMeterBars = meter.bars;
      }
    } else {
      speakingUsers.delete(targetUid);
      if (targetUid === uid) {
        localInputLevel = 0;
        localMeterBars = [0.12, 0.12, 0.12, 0.12, 0.12];
      }
    }
    updateSeatWaveClassDom(targetUid, Boolean(active), lvl);
    syncVoiceMediaDucking();
    syncMicUiDom();
    return true;
  }

  function simulateMicStateForTest(patch) {
    if (!patch) {
      testStateOverride = null;
      syncMicUiDom();
      return getMicStatusSnapshot();
    }
    testStateOverride = { ...patch };
    if (typeof patch.level01 === 'number') {
      const vmr = VMR();
      const meter = vmr && typeof vmr.computeSmoothedInputLevel === 'function'
        ? vmr.computeSmoothedInputLevel(Math.max(0, patch.level01 * 0.18), patch.level01, Boolean(patch.speaking))
        : { level01: patch.level01, bars: [0.5, 0.8, 0.95, 0.78, 0.45] };
      localInputLevel = meter.level01;
      localMeterBars = meter.bars;
    }
    if (patch.speaking) {
      speakingUsers.set(uid, { active: true, level: localInputLevel || 0.8, forced: true });
      updateSeatWaveClassDom(uid, true, localInputLevel || 0.8);
    } else {
      speakingUsers.delete(uid);
      updateSeatWaveClassDom(uid, false, 0);
    }
    return syncMicUiDom();
  }

  function subscribeMicState(fn) {
    if (typeof fn !== 'function') return () => {};
    micStateListeners.add(fn);
    return () => micStateListeners.delete(fn);
  }

  function getAudioPipelineState() {
    const vmr = VMR();
    const rules = PRR();
    const fallbackCfg = vmr && typeof vmr.buildPreferredMicConstraints === 'function'
      ? vmr.buildPreferredMicConstraints({ hqAudio: hqModeActive, deviceId: selectedDeviceId })
      : (rules && typeof rules.buildVoiceAudioConstraints === 'function'
          ? rules.buildVoiceAudioConstraints({ hqAudio: hqModeActive })
          : null);
    const rawInfo = getRawTrackInfo();
    const procInfo = getProcessedTrackInfo();
    return {
      desiredMicOn,
      localMicLive,
      isCapturing,
      isRecovering,
      micState: getMicStatusSnapshot().state,
      hqModeActive,
      micRefreshCount,
      recoveryAttempts,
      lastMicError,
      blockedInfo,
      selectedDeviceId,
      activeDeviceLabel,
      availableDevicesCount: availableAudioInputs.length,
      localInputLevel,
      rawTrackState: rawInfo.readyState,
      rawTrackMuted: rawInfo.muted,
      processedTrackState: procInfo.readyState,
      audioCtxState: voiceCtx ? voiceCtx.state : 'none',
      constraints: appliedAudioConstraints || fallbackCfg,
      activeSpeakers: [...speakingUsers.entries()].filter(([, v]) => v && v.active).map(([k]) => k),
      duckFactor: PartyAudioPlayer && typeof PartyAudioPlayer.getState === 'function' ? PartyAudioPlayer.getState().duckFactor : 1
    };
  }

  function cleanup() {
    acquireGeneration++;
    unsubscribeSignals();
    clearRecoveryTimers();
    if (vadInterval) { clearInterval(vadInterval); vadInterval = 0; }
    if (watchdogInterval) { clearInterval(watchdogInterval); watchdogInterval = 0; }
    peers.forEach(pc => { try { pc.close(); } catch {} });
    peers.clear();
    peerRoomMap.clear();
    remoteAnalysers.forEach((_, u) => detachRemoteAnalyser(u));
    remoteAnalysers.clear();
    remoteAudios.forEach(a => {
      try {
        a.pause();
        a.muted = true;
        if (a.srcObject && typeof a.srcObject.getTracks === 'function') {
          a.srcObject.getTracks().forEach(tr => { try { tr.stop(); } catch {} });
        }
        a.srcObject = null;
        a.remove();
      } catch {}
    });
    remoteAudios.clear();
    speakingUsers.clear();
    stopAndClearRawStream();
    desiredMicOn = false;
    localMicLive = false;
    isCapturing = false;
    isRecovering = false;
    blockedInfo = null;
    testStateOverride = null;
    localInputLevel = 0;
    localMeterBars = [0.12, 0.12, 0.12, 0.12, 0.12];
    recoveryAttempts = 0;
    roomKey = '';
    if (PartyAudioPlayer && typeof PartyAudioPlayer.setVoiceDucking === 'function') PartyAudioPlayer.setVoiceDucking(1);
    if (PartyVideoSync && typeof PartyVideoSync.setVoiceDucking === 'function') PartyVideoSync.setVoiceDucking(1);
  }

  return {
    enableMic,
    setMicMuted,
    retryMic,
    switchAudioInput,
    listAudioInputs,
    syncSpeaker,
    syncMicPeers,
    syncMicUiDom,
    getMicStatusSnapshot,
    subscribeMicState,
    subscribeSignals,
    unsubscribeSignals,
    handleSignalDoc,
    isUserVoiceActive,
    setVoiceActivityForTest,
    simulateMicStateForTest,
    syncVoiceMediaDucking,
    getAudioPipelineState,
    cleanup
  };
})();
window.PartyWebRtcMesh = PartyWebRtcMesh;

/* ===== Presence Heartbeat, Seat-Order Host Handoff & Auto-Close Engine ===== */
let partyPresenceIv = 0;
let partySweepIv = 0;
let partyDocUnsub = null;
let partyDocRoomId = '';

function getMyRelationshipSnapshot() {
  const rules = PRR();
  if (rules && typeof rules.extractUserRelationshipSummary === 'function' && typeof me !== 'undefined' && me) {
    const rel = rules.extractUserRelationshipSummary(me);
    return {
      hasCp: rel.hasCp,
      cpPartnerName: rel.cpPartnerName,
      hasBestie: rel.hasBestie,
      bestiePartnerName: rel.bestiePartnerName
    };
  }
  return { hasCp: false, cpPartnerName: '', hasBestie: false, bestiePartnerName: '' };
}

function touchMyMemberInRoom(rm, nowMs = Date.now()) {
  if (!rm || !uid) return;
  const seatKey = findUserSeatKeyInRoom(rm, uid);
  const seatIdx = seatKey != null ? Number(seatKey) : null;
  const existing = rm.members && rm.members[uid] ? rm.members[uid] : null;
  const relSnap = getMyRelationshipSnapshot();
  rm.members = {
    ...(rm.members || {}),
    [uid]: {
      uid,
      name: (typeof me !== 'undefined' && me?.name) || existing?.name || 'Player',
      avatar: (typeof me !== 'undefined' && me?.avatar) || existing?.avatar || 'av_b1',
      frame: (typeof me !== 'undefined' && me?.frame) || existing?.frame || 'none',
      ...relSnap,
      seatIdx,
      joinedAt: Number(existing?.joinedAt || nowMs),
      lastSeen: nowMs,
      connected: true
    }
  };
  if (seatKey != null && rm.seats && rm.seats[seatKey]) {
    rm.seats[seatKey] = {
      ...rm.seats[seatKey],
      ...relSnap,
      lastSeen: nowMs,
      connected: true
    };
  }
}

function stopPartyPresenceLoop() {
  if (partyPresenceIv) { clearInterval(partyPresenceIv); partyPresenceIv = 0; }
  if (partySweepIv) { clearInterval(partySweepIv); partySweepIv = 0; }
}

function runRoomLifecycleSweep(roomOrId, opts) {
  const rid = typeof roomOrId === 'string' ? roomOrId : (roomOrId && roomOrId.id);
  const rm = typeof roomOrId === 'object' && roomOrId ? roomOrId : partyRooms.find(r => r && r.id === rid);
  if (!rm) return null;
  const rules = PRR();
  if (!rules || typeof rules.reconcileRoomLifecycle !== 'function') return null;

  const now = Number((opts && opts.nowMs) || Date.now());
  const res = rules.reconcileRoomLifecycle(rm, {
    nowMs: now,
    staleMs: (opts && opts.staleMs) || rules.DEFAULT_STALE_MS,
    leavingUid: opts && opts.leavingUid ? opts.leavingUid : ''
  });
  if (!res || !res.changed) return res;

  if (res.closed) {
    partyRooms = partyRooms.filter(r => r && r.id !== rm.id);
    savePartyRoomsLocal();
    postPartyRoomBroadcast({ kind: 'room_closed', roomId: rm.id });
    if (!String(rm.id).startsWith('pr_seed_') && online && db && F) {
      F.deleteDoc(F.doc(db, 'party_rooms', rm.id)).catch(() => {
        const closedPayload = {
          ...res.room,
          hostUid: rm.creatorUid || rm.hostUid,
          status: 'closed',
          seats: {},
          members: {},
          queue: [],
          queueIndex: -1,
          musicQueue: [],
          musicQueueIndex: -1,
          musicUrl: '',
          musicTitle: '',
          musicPlaying: false,
          youtubeId: '',
          videoTitle: '',
          expiresAt: now,
          updatedAt: now
        };
        if (typeof F.setDoc === 'function') {
          F.setDoc(F.doc(db, 'party_rooms', rm.id), closedPayload, { merge: true }).catch(() => {});
        }
      });
    }
    if ((activePartyRoomId === rm.id || minimizedPartyRoomId === rm.id) && !(opts && opts.skipCloseUi)) {
      closePartyRoom({ skipLeavePersist: true });
      if (!(opts && opts.silent) && typeof toast === 'function') {
        toast('Voice room closed (empty)');
      }
    }
    renderPartyHub();
    return res;
  }

  if (res.idle) {
    const idleRoom = normalizePartyRoom(res.room);
    const idx = partyRooms.findIndex(r => r && r.id === idleRoom.id);
    if (idx >= 0) partyRooms[idx] = idleRoom;
    else partyRooms = [idleRoom, ...partyRooms].slice(0, 24);
    savePartyRoomsLocal();
    if (typeof syncOwnedRoomProfileSnapshot === 'function') {
      syncOwnedRoomProfileSnapshot(idleRoom);
    }
    if (!(opts && opts.skipPersist)) {
      persistPartyRoom(idleRoom, { fullReplace: true, silentRender: Boolean(opts && opts.silent) });
    }
    if ((activePartyRoomId === rm.id || minimizedPartyRoomId === rm.id) && !(opts && opts.skipCloseUi)) {
      closePartyRoom({ skipLeavePersist: true });
    }
    renderPartyHub();
    if (typeof buildProfile === 'function') buildProfile();
    return res;
  }

  const nextRoom = normalizePartyRoom(res.room);
  const idx = partyRooms.findIndex(r => r && r.id === nextRoom.id);
  if (idx >= 0) partyRooms[idx] = nextRoom;
  else partyRooms = [nextRoom, ...partyRooms].slice(0, 24);
  savePartyRoomsLocal();
  if (nextRoom.isOwnedRoom && typeof syncOwnedRoomProfileSnapshot === 'function') {
    syncOwnedRoomProfileSnapshot(nextRoom);
  }

  if (res.hostTransferred && res.newHost && !(opts && opts.silent) && typeof toast === 'function') {
    toast(`👑 ${res.newHost.name} is now the Room Owner!`);
  }

  if (!(opts && opts.skipPersist)) {
    persistPartyRoom(nextRoom, { fullReplace: true, silentRender: Boolean(opts && opts.silent) });
  }
  return res;
}
window.runPartyRoomLifecycleSweep = runRoomLifecycleSweep;

function startPartyPresenceLoop(roomId) {
  stopPartyPresenceLoop();
  if (!roomId) return;

  partyPresenceIv = setInterval(() => {
    const curId = getCurrentVrRoomId();
    if (!curId || curId !== roomId) {
      stopPartyPresenceLoop();
      return;
    }
    const rm = partyRooms.find(r => r && r.id === curId);
    if (!rm) return;
    const now = Date.now();
    touchMyMemberInRoom(rm, now);
    rm.updatedAt = now;
    savePartyRoomsLocal();
    if (!String(rm.id).startsWith('pr_seed_') && online && db && F && typeof F.updateDoc === 'function') {
      const seatKey = findUserSeatKeyInRoom(rm, uid);
      const patch = { updatedAt: now, [`members.${uid}`]: rm.members[uid] };
      if (seatKey != null && rm.seats[seatKey]) {
        patch[`seats.${seatKey}`] = rm.seats[seatKey];
      }
      Promise.resolve(F.updateDoc(F.doc(db, 'party_rooms', rm.id), patch)).catch(() => {});
    }
    if (minimizedPartyRoomId === curId) renderFloatingVrPill();
  }, 6000);

  partySweepIv = setInterval(() => {
    const curId = getCurrentVrRoomId();
    if (!curId || curId !== roomId) return;
    const rm = partyRooms.find(r => r && r.id === curId);
    if (!rm) return;
    const bgRules = typeof window !== 'undefined' ? window.BgAudioRules : null;
    const isHidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
    const isAudioPlaying = Boolean(PartyAudioPlayer && typeof PartyAudioPlayer.getState === 'function' && PartyAudioPlayer.getState().playing);
    const keepSelfAlive = bgRules && typeof bgRules.shouldSkipStaleSelfEviction === 'function'
      ? bgRules.shouldSkipStaleSelfEviction({ isHidden, isAudioPlaying })
      : (isHidden || isAudioPlaying);
    // Keep local user's presence fresh while backgrounded/locked so OS timer throttling never auto-evicts us or stops room audio
    if (keepSelfAlive) {
      touchMyMemberInRoom(rm, Date.now());
      if (isHidden) return;
    }
    runRoomLifecycleSweep(rm);
  }, 8000);

  if (!window.__sgPartyPresenceVisBound && typeof document !== 'undefined') {
    window.__sgPartyPresenceVisBound = true;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible') return;
      const curId = getCurrentVrRoomId();
      if (!curId) return;
      const rm = partyRooms.find(r => r && r.id === curId);
      if (!rm) return;
      const now = Date.now();
      touchMyMemberInRoom(rm, now);
      rm.updatedAt = now;
      savePartyRoomsLocal();
      if (!String(rm.id).startsWith('pr_seed_') && online && db && F && typeof F.updateDoc === 'function') {
        const seatKey = findUserSeatKeyInRoom(rm, uid);
        const patch = { updatedAt: now, [`members.${uid}`]: rm.members[uid] };
        if (seatKey != null && rm.seats[seatKey]) {
          patch[`seats.${seatKey}`] = rm.seats[seatKey];
        }
        Promise.resolve(F.updateDoc(F.doc(db, 'party_rooms', rm.id), patch)).catch(() => {});
      }
    });
  }
}

function unsubscribeActiveRoomDoc() {
  if (partyDocUnsub) {
    try { partyDocUnsub(); } catch {}
    partyDocUnsub = null;
  }
  partyDocRoomId = '';
}

function subscribeActiveRoomDoc(roomId) {
  if (!roomId || String(roomId).startsWith('pr_seed_')) {
    unsubscribeActiveRoomDoc();
    return;
  }
  if (partyDocRoomId === roomId && partyDocUnsub) return;
  unsubscribeActiveRoomDoc();
  partyDocRoomId = roomId;
  if (!online || !db || !F || typeof F.onSnapshot !== 'function') return;
  try {
    partyDocUnsub = F.onSnapshot(F.doc(db, 'party_rooms', roomId), snap => {
      if (!snap.exists()) {
        if (getCurrentVrRoomId() === roomId) {
          partyRooms = partyRooms.filter(r => r && r.id !== roomId);
          savePartyRoomsLocal();
          closePartyRoom({ skipLeavePersist: true });
          renderPartyHub();
          if (typeof toast === 'function') toast('Voice room has ended');
        }
        return;
      }
      const data = normalizePartyRoom({ id: snap.id, ...(snap.data() || {}) });
      if (!data) return;
      if (data.status === 'closed') {
        handleIncomingPartyRoomBroadcast({ kind: 'room_closed', roomId });
        return;
      }
      const prev = partyRooms.find(r => r && r.id === roomId);
      const rules = PRR();
      const snapNow = Date.now();
      if (prev) {
        if (rules) {
          data.chat = rules.mergeRoomChatMessages([prev.chat, data.chat], Array.from(partyDeletedMsgIds), 45);
          data.reactions = rules.mergeRoomReactions([prev.reactions, data.reactions], 24);
          if (typeof rules.resolveSafeRoomMode === 'function') {
            const safeM = rules.resolveSafeRoomMode(prev, data, snapNow);
            data.mode = safeM.mode;
            data.mediaPlayMode = safeM.mediaPlayMode;
            data.modeUpdatedAt = safeM.modeUpdatedAt;
          }
        }
        // Preserve recent local viewer ad/buffering states across concurrent snapshots
        const mergedViewerStates = { ...(data.videoViewerStates || {}) };
        Object.entries(prev.videoViewerStates || {}).forEach(([k, v]) => {
          if (!v || !v.ts) return;
          if (snapNow - Number(v.ts) < 18000 && (!mergedViewerStates[k] || Number(v.ts) > Number(mergedViewerStates[k].ts || 0))) {
            mergedViewerStates[k] = v;
          }
        });
        data.videoViewerStates = mergedViewerStates;
        // Stale-snapshot guard: an older snapshot must not undo MY fresh pause/play/seek (MP3)
        const pqrKeep = window.PartyQueueRules;
        if (pqrKeep && typeof pqrKeep.shouldKeepLocalMusicState === 'function'
            && pqrKeep.shouldKeepLocalMusicState(prev, data, PartyClock.now(), uid)) {
          data.musicPlaying = prev.musicPlaying;
          data.musicSync = prev.musicSync;
        }
      }
      const idx = partyRooms.findIndex(r => r && r.id === roomId);
      if (idx >= 0) partyRooms[idx] = data;
      else partyRooms = [data, ...partyRooms].slice(0, 24);
      savePartyRoomsLocal();

      if (data.kickedUids && data.kickedUids.includes(uid) && !isSingleOwner(data, uid)) {
        closePartyRoom({ skipLeavePersist: true });
        if (typeof toast === 'function') toast('You were removed from the room by Owner');
        return;
      }

      PartyWebRtcMesh.syncMicPeers(data);
      PartyAudioPlayer.syncFromRoom(data);
      if (activePartyRoomId === roomId) {
        syncReactionsFromList(data, data.reactions);
        renderFullScreenPartyRoom();
      } else if (minimizedPartyRoomId === roomId) {
        renderFloatingVrPill();
      }
      renderPartyHub();
    }, () => {});
  } catch {}
}

/* ===== Persistence & Hub Rendering ===== */
function savePartyRoomsLocal() {
  ls.set('sg_party_rooms', (partyRooms || []).filter(r => r && r.status !== 'closed').slice(0, 24));
}

function writePartyRoomToFirestore(room, fullReplace) {
  if (!room || !room.id || String(room.id).startsWith('pr_seed_')) return;
  if (!online || !db || !F || typeof F.setDoc !== 'function') return;
  const ref = F.doc(db, 'party_rooms', room.id);
  const op = fullReplace ? F.setDoc(ref, room) : F.setDoc(ref, room, { merge: true });
  Promise.resolve(op).catch(() => {
    // Graceful compatibility fallback if remote Firebase rules haven't redeployed hostUid transfer yet:
    // Keep original creatorUid in hostUid while persisting activeHostUid/activeHostName + seats + members!
    if (room.creatorUid && room.hostUid !== room.creatorUid) {
      const compatDoc = {
        ...room,
        hostUid: room.creatorUid,
        activeHostUid: room.activeHostUid || room.hostUid,
        activeHostName: room.activeHostName || room.hostName
      };
      const retry = fullReplace ? F.setDoc(ref, compatDoc) : F.setDoc(ref, compatDoc, { merge: true });
      Promise.resolve(retry).catch(() => {});
    }
  });
}

function persistPartyRoom(room, opts) {
  if (!room || !room.id) return;
  const o = opts || {};
  room.seats = normalizePartySeats(room.seats, room);
  const rules = PRR();
  if (rules && typeof rules.normalizeMembersMap === 'function') {
    room.members = rules.normalizeMembersMap(room, Date.now());
  }
  if (room.isOwnedRoom || room.isAdvanced) {
    const permOwnerUid = String(room.ownerUid || room.creatorUid || room.hostUid || '').trim();
    const permOwnerName = String(room.ownerName || room.hostName || 'Owner').trim() || 'Owner';
    if (permOwnerUid) {
      room.ownerUid = permOwnerUid;
      room.ownerName = permOwnerName;
      room.hostUid = permOwnerUid;
      room.activeHostUid = permOwnerUid;
      room.hostName = permOwnerName;
      room.activeHostName = permOwnerName;
      if (Array.isArray(room.admins)) {
        room.admins = [...new Set(room.admins.filter(a => a && a !== permOwnerUid))].slice(0, 3);
      }
    }
  } else {
    room.activeHostUid = room.activeHostUid || room.hostUid;
    room.activeHostName = room.activeHostName || room.hostName;
  }
  room.updatedAt = Date.now();
  const idx = partyRooms.findIndex(r => r.id === room.id);
  if (idx >= 0) partyRooms[idx] = room;
  else partyRooms = [room, ...partyRooms].slice(0, 24);
  savePartyRoomsLocal();

  writePartyRoomToFirestore(room, Boolean(o.fullReplace));

  postPartyRoomBroadcast({ kind: 'room_update', roomId: room.id, room });

  if (!o.silentRender) {
    PartyWebRtcMesh.syncMicPeers(room);
    renderPartyHub();
    if (activePartyRoomId === room.id) renderFullScreenPartyRoom();
    else if (minimizedPartyRoomId === room.id) renderFloatingVrPill();
  }
}

function ingestPartyRooms(list) {
  const now = Date.now();
  const rules = PRR();
  const prevById = new Map((partyRooms || []).filter(r => r && r.id).map(r => [r.id, r]));
  const live = (Array.isArray(list) ? list : [])
    .filter(r => r && r.id && r.status !== 'closed' && (!r.expiresAt || Number(r.expiresAt) > now))
    .map(normalizePartyRoom)
    .filter(Boolean)
    .filter(r => r.status !== 'closed')
    .filter(r => !(partySeedsCleared() && isFakeOrStalePartyRoom(r)))
    .map(rm => {
      const prev = prevById.get(rm.id);
      if (prev) {
        if (prev.videoSync && rm.videoSync) {
          const pSeq = Number(prev.videoSync.seq || 0);
          const rSeq = Number(rm.videoSync.seq || 0);
          const pTs = Number(prev.videoSync.updatedAt || 0);
          const rTs = Number(rm.videoSync.updatedAt || 0);
          if ((pSeq > rSeq && now - pTs < 15000) || (pSeq === rSeq && pTs > rTs && now - pTs < 6000)) {
            rm.videoSync = prev.videoSync;
            rm.youtubeId = prev.youtubeId;
          }
        }
        if (rules) {
          rm.chat = rules.mergeRoomChatMessages([prev.chat, rm.chat], Array.from(partyDeletedMsgIds), 45);
          rm.reactions = rules.mergeRoomReactions([prev.reactions, rm.reactions], 24);
          if (typeof rules.resolveSafeRoomMode === 'function') {
            const safeM = rules.resolveSafeRoomMode(prev, rm, now);
            rm.mode = safeM.mode;
            rm.mediaPlayMode = safeM.mediaPlayMode;
            rm.modeUpdatedAt = safeM.modeUpdatedAt;
          }
        }
        const mergedViewerStates = { ...(rm.videoViewerStates || {}) };
        Object.entries(prev.videoViewerStates || {}).forEach(([k, v]) => {
          if (!v || !v.ts) return;
          if (now - Number(v.ts) < 18000 && (!mergedViewerStates[k] || Number(v.ts) > Number(mergedViewerStates[k].ts || 0))) {
            mergedViewerStates[k] = v;
          }
        });
        rm.videoViewerStates = mergedViewerStates;
        const pqrKeep = window.PartyQueueRules;
        if (pqrKeep && typeof pqrKeep.shouldKeepLocalMusicState === 'function'
            && pqrKeep.shouldKeepLocalMusicState(prev, rm, PartyClock.now(), uid)) {
          rm.musicPlaying = prev.musicPlaying;
          rm.musicSync = prev.musicSync;
        }
      }
      return rm;
    });

  const curVrId = getCurrentVrRoomId();
  if (live.length) {
    const liveIds = new Set(live.map(l => l.id));
    const activeLocal = curVrId ? prevById.get(curVrId) : null;
    const keptActive = (activeLocal && activeLocal.status !== 'closed' && !liveIds.has(activeLocal.id) && now - Number(activeLocal.updatedAt || 0) < 12000) ? [activeLocal] : [];
    const seeds = partySeedsCleared() ? [] : buildSeedPartyRooms().filter(s => !liveIds.has(s.id));
    partyRooms = [...keptActive, ...live, ...seeds].slice(0, 24);
  } else if (partySeedsCleared()) {
    partyRooms = (partyRooms || []).filter(r => !isFakeOrStalePartyRoom(r));
  }
  savePartyRoomsLocal();
  const curRoom = partyRooms.find(r => r.id === curVrId);
  if (curRoom) {
    if (curRoom.kickedUids && curRoom.kickedUids.includes(uid) && !isSingleOwner(curRoom, uid)) {
      closePartyRoom({ skipLeavePersist: true });
      toast('You were removed from the room by Owner');
      return;
    }
    PartyWebRtcMesh.syncMicPeers(curRoom);
    if (activePartyRoomId === curRoom.id) {
      syncReactionsFromList(curRoom, curRoom.reactions);
    }
  }
  renderPartyHub();
  if (activePartyRoomId) renderFullScreenPartyRoom();
  else if (minimizedPartyRoomId) renderFloatingVrPill();
}

function parseYouTubeVideoId(input) {
  if (window.ShowGamesRules && typeof window.ShowGamesRules.parseYouTubeId === 'function') {
    return window.ShowGamesRules.parseYouTubeId(input);
  }
  const s = String(input || '').trim();
  if (!s) return '';
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
  const m = s.match(/(?:v=|youtu\.be\/|embed\/|shorts\/|live\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : '';
}

/* ===== VR Chat & Emoji Reactions Live Sync (Firestore Subcollection + Doc + BroadcastChannel) ===== */
let partyMsgUnsub = null;
let partyMsgRoomId = '';
let partySubcolMsgs = [];
let partySubcolReactions = [];
const partyDeletedMsgIds = new Set();

function unsubscribeRoomMessages() {
  if (partyMsgUnsub) {
    try { partyMsgUnsub(); } catch {}
    partyMsgUnsub = null;
  }
  partyMsgRoomId = '';
  partySubcolMsgs = [];
  partySubcolReactions = [];
}

function subscribeRoomMessages(roomId) {
  if (!roomId || String(roomId).startsWith('pr_seed_')) {
    unsubscribeRoomMessages();
    return;
  }
  if (partyMsgRoomId === roomId && partyMsgUnsub) return;
  unsubscribeRoomMessages();
  partyMsgRoomId = roomId;
  if (!online || !db || !F || typeof F.onSnapshot !== 'function') return;
  try {
    const col = F.collection(db, 'party_rooms', roomId, 'messages');
    const q = (typeof F.query === 'function' && typeof F.orderBy === 'function' && typeof F.limit === 'function')
      ? F.query(col, F.orderBy('ts', 'asc'), F.limit(80))
      : col;
    let prevMsgSig = '';
    partyMsgUnsub = F.onSnapshot(q, snap => {
      const nextMsgs = [];
      const nextRx = [];
      snap.docs.forEach(d => {
        const data = d.data() || {};
        const item = { ...data, id: data.id || d.id };
        if (item.type === 'reaction' && (item.emoji || item.text)) {
          nextRx.push({ ...item, emoji: item.emoji || item.text });
        } else {
          nextMsgs.push(item);
        }
      });
      partySubcolMsgs = nextMsgs;
      partySubcolReactions = nextRx;
      const msgSig = nextMsgs.map(m => `${m.id}:${m.ts || 0}`).join('|');
      const chatChanged = msgSig !== prevMsgSig;
      prevMsgSig = msgSig;
      const rm = partyRooms.find(r => r && r.id === roomId);
      if (rm && activePartyRoomId === roomId) {
        if (nextRx.length) syncReactionsFromList(rm, nextRx);
        // Only update chat feed if chat messages actually changed; reactions NEVER re-render the room!
        if (chatChanged) renderPartyChatFeedOnly(rm);
      }
    }, () => {});
  } catch {}
}

function getMergedPartyMessages(rm) {
  const inlineMsgs = Array.isArray(rm?.chat) ? rm.chat : [];
  const subMsgs = (rm && rm.id === partyMsgRoomId) ? partySubcolMsgs : [];
  const bcMsgs = (rm && partyBcMsgsByRoom.get(rm.id)) || [];
  const deletedList = Array.from(partyDeletedMsgIds);
  const rules = PRR();
  if (rules && typeof rules.mergeRoomChatMessages === 'function') {
    return rules.mergeRoomChatMessages([inlineMsgs, subMsgs, bcMsgs], deletedList, 40);
  }
  if (window.ShowGamesRules && typeof window.ShowGamesRules.mergeRoomMessages === 'function') {
    return window.ShowGamesRules.mergeRoomMessages(inlineMsgs, [...subMsgs, ...bcMsgs], deletedList).slice(-35);
  }
  const byId = new Map();
  [...inlineMsgs, ...subMsgs, ...bcMsgs].forEach(m => {
    if (!m || !m.id || m.type === 'reaction' || partyDeletedMsgIds.has(m.id)) return;
    byId.set(m.id, m);
  });
  return Array.from(byId.values()).sort((a, b) => Number(a.ts || 0) - Number(b.ts || 0)).slice(-35);
}

function canDeletePartyMessage(msg) {
  if (!msg || msg.type === 'sys' || !msg.id) return false;
  const isDev = typeof isDevSession === 'function' ? isDevSession() : (typeof devMode !== 'undefined' && devMode);
  if (window.ShowGamesRules && typeof window.ShowGamesRules.canDeleteChatMessage === 'function') {
    return window.ShowGamesRules.canDeleteChatMessage({ msgUid: msg.uid, currentUid: uid, isDev });
  }
  return Boolean(isDev || (msg.uid && uid && msg.uid === uid));
}

function sendPartyChatMessage(rm, txt) {
  if (!rm || !txt) return;
  if (window.PartyRoomExtrasRules && typeof window.PartyRoomExtrasRules.canSendRoomMessage === 'function') {
    const chk = window.PartyRoomExtrasRules.canSendRoomMessage(rm, uid, 'text');
    if (!chk.allowed) {
      if (typeof toast === 'function') toast(`🔒 ${chk.reason}`);
      return;
    }
  }
  const cleanText = String(txt).trim().slice(0, 160);
  if (!cleanText) return;
  const now = Date.now();
  const relSnap = getMyRelationshipSnapshot();
  const msg = {
    id: 'c_' + now.toString(36) + '_' + Math.random().toString(36).slice(2, 6),
    type: 'text',
    uid,
    name: me.name || 'Player',
    ...relSnap,
    text: cleanText,
    ts: now
  };
  const rules = PRR();
  rm.chat = rules
    ? rules.mergeRoomChatMessages([rm.chat, [msg]], Array.from(partyDeletedMsgIds), 45)
    : [...(rm.chat || []), msg].slice(-45);
  if (rm.id === partyMsgRoomId) {
    partySubcolMsgs = [...partySubcolMsgs.filter(m => m.id !== msg.id), msg].slice(-60);
  }
  const bcList = partyBcMsgsByRoom.get(rm.id) || [];
  partyBcMsgsByRoom.set(rm.id, [...bcList.filter(m => m.id !== msg.id), msg].slice(-60));

  if (window.PartyRoomExtras && typeof window.PartyRoomExtras.trackRoomDailyEvent === 'function') {
    window.PartyRoomExtras.trackRoomDailyEvent('task_msg');
  }

  postPartyRoomBroadcast({ kind: 'chat', roomId: rm.id, message: msg });
  if (!String(rm.id).startsWith('pr_seed_') && online && db && F && typeof F.setDoc === 'function') {
    dbOp(() => F.setDoc(F.doc(db, 'party_rooms', rm.id, 'messages', msg.id), msg));
  }
  persistPartyRoom(rm);
}

function deletePartyChatMessage(rm, msgId) {
  if (!rm || !msgId) return;
  const allMsgs = getMergedPartyMessages(rm);
  const target = allMsgs.find(m => m && m.id === msgId);
  if (!target || !canDeletePartyMessage(target)) {
    return toast('You can only delete your own messages');
  }
  partyDeletedMsgIds.add(msgId);
  rm.chat = (rm.chat || []).filter(m => m && m.id !== msgId);
  if (rm.id === partyMsgRoomId) {
    partySubcolMsgs = partySubcolMsgs.filter(m => m && m.id !== msgId);
  }
  const bcList = partyBcMsgsByRoom.get(rm.id) || [];
  partyBcMsgsByRoom.set(rm.id, bcList.filter(m => m && m.id !== msgId));
  if (!String(rm.id).startsWith('pr_seed_') && online && db && F && typeof F.deleteDoc === 'function') {
    dbOp(() => F.deleteDoc(F.doc(db, 'party_rooms', rm.id, 'messages', msgId)));
  }
  persistPartyRoom(rm, { fullReplace: true });
  toast('Message deleted');
}

const activeSeatRxTimers = new Map();

function renderPartyChatFeedOnly(rm) {
  const root = document.getElementById('partyFsRoot');
  if (!root || !rm || activePartyRoomId !== rm.id) return;
  const feed = $('#pfsChatFeed', root);
  if (!feed) return;
  const msgsHtml = getMergedPartyMessages(rm).slice(-28).map(c => {
    if (c.type === 'sys') return `<div class="pfs-msg sys">${esc(c.text)}</div>`;
    const canDel = canDeletePartyMessage(c);
    const authorUid = String(c.uid || '');
    const authorUser = authorUid
      ? (authorUid === uid ? me : (typeof allUsers === 'function' ? allUsers().find(x => x && x.uid === authorUid) : null))
      : null;
    const authorCharmHtml = typeof renderUserCharmBadge === 'function' && (authorUser || Number(c.charm || 0) >= 1000)
      ? renderUserCharmBadge(authorUser || Number(c.charm || 0), 15)
      : '';
    const authorSeat = authorUid && rm.seats
      ? Object.values(rm.seats).find(s => s && s.uid === authorUid)
      : null;
    const authorMember = authorUid && rm.members && rm.members[authorUid] ? rm.members[authorUid] : null;
    const authorRelSource = {
      ...(authorMember || {}),
      ...(authorSeat || {}),
      ...(c || {}),
      ...(authorUser || {}),
      hasCp: Boolean((authorUser && authorUser.hasCp) || (c && c.hasCp) || (authorSeat && authorSeat.hasCp) || (authorMember && authorMember.hasCp)),
      hasBestie: Boolean((authorUser && authorUser.hasBestie) || (c && c.hasBestie) || (authorSeat && authorSeat.hasBestie) || (authorMember && authorMember.hasBestie)),
      cpPartnerName: (authorUser && authorUser.cpPartnerName) || (c && c.cpPartnerName) || (authorSeat && authorSeat.cpPartnerName) || (authorMember && authorMember.cpPartnerName) || '',
      bestiePartnerName: (authorUser && authorUser.bestiePartnerName) || (c && c.bestiePartnerName) || (authorSeat && authorSeat.bestiePartnerName) || (authorMember && authorMember.bestiePartnerName) || ''
    };
    const authorRel = PRR() && typeof PRR().extractUserRelationshipSummary === 'function'
      ? PRR().extractUserRelationshipSummary(authorRelSource)
      : null;
    const authorRelHtml = authorRel
      ? `${authorRel.hasCp ? '<span class="pfs-ubadge tone-cp pfs-chat-rel-tag" data-badge-id="cp">💞 CP</span>' : ''}${authorRel.hasBestie ? '<span class="pfs-ubadge tone-bestie pfs-chat-rel-tag" data-badge-id="bestie">💖 Bestie</span>' : ''}`
      : '';
    const authorHtml = authorUid
      ? `<button type="button" class="pfs-msg-author" data-vr-prof="${esc(authorUid)}" title="Visit ${esc(c.name)}'s profile">${esc(c.name)}${authorCharmHtml}${authorRelHtml}:</button>`
      : `<b>${esc(c.name)}${authorCharmHtml}${authorRelHtml}:</b>`;
    return `<div class="pfs-msg pfs-msg-row" data-pmsg-id="${esc(c.id)}">
      <div class="pfs-msg-body">${authorHtml} <span>${esc(c.text)}</span></div>
      ${canDel ? `<button type="button" class="pfs-msg-del" data-del-pmsg="${esc(c.id)}" title="Delete message" aria-label="Delete message">🗑️</button>` : ''}
    </div>`;
  }).join('');
  if (feed.dataset.lastHtml !== msgsHtml) {
    feed.dataset.lastHtml = msgsHtml;
    feed.innerHTML = msgsHtml;
    feed.scrollTop = feed.scrollHeight;
  }
}

function showIsolatedSeatReactionBadge(root, targetUid, emoji) {
  if (!root || !targetUid || !emoji) return false;
  const safeUid = String(targetUid).replace(/["\\]/g, '');
  if (!safeUid) return false;
  const seatEl = root.querySelector(`[data-seat-uid="${safeUid}"]`) || root.querySelector(`[data-owner-uid="${safeUid}"]`);
  const ringEl = seatEl ? seatEl.querySelector('.pfs-seat-ring') : null;
  if (!ringEl) return false;

  let badge = ringEl.querySelector('.pfs-seat-rx');
  if (badge) { try { badge.remove(); } catch {} }
  badge = document.createElement('span');
  badge.className = 'pfs-seat-rx';
  badge.dataset.testid = 'vr-seat-reaction';
  badge.innerHTML = reactionGlyphHtml(emoji);
  ringEl.appendChild(badge);

  const prevTimer = activeSeatRxTimers.get(safeUid);
  if (prevTimer) clearTimeout(prevTimer);
  activeSeatRxTimers.set(safeUid, setTimeout(() => {
    activeSeatRxTimers.delete(safeUid);
    const cur = activeSeatReactions.get(targetUid);
    if (cur && cur.expiresAt <= Date.now()) {
      activeSeatReactions.delete(targetUid);
    }
    const liveRoot = document.getElementById('partyFsRoot');
    if (!liveRoot) return;
    const curSeat = liveRoot.querySelector(`[data-seat-uid="${safeUid}"]`) || liveRoot.querySelector(`[data-owner-uid="${safeUid}"]`);
    const curBadge = curSeat ? curSeat.querySelector('.pfs-seat-rx') : null;
    if (curBadge && (!activeSeatReactions.has(targetUid) || activeSeatReactions.get(targetUid).expiresAt <= Date.now())) {
      try { curBadge.remove(); } catch {}
    }
  }, PARTY_RX_SHOW_MS + 150));
  return true;
}

function triggerPartyReactionFx(rm, rx) {
  if (!rm || !rx || !rx.id || !rx.emoji) return;
  if (seenPartyReactionIds.has(rx.id)) return;
  seenPartyReactionIds.add(rx.id);
  if (seenPartyReactionIds.size > 160) {
    const first = seenPartyReactionIds.values().next().value;
    if (first) seenPartyReactionIds.delete(first);
  }

  // Only animate fresh reactions (< 12s old) so old history doesn't burst on room enter
  const now = Date.now();
  if (now - Number(rx.ts || now) > 12000) return;

  if (rx.uid) {
    activeSeatReactions.set(rx.uid, { emoji: rx.emoji, expiresAt: now + PARTY_RX_SHOW_MS });
  }

  const root = document.getElementById('partyFsRoot');
  if (!root || activePartyRoomId !== rm.id) return;

  // Character shows above the sender's DP; floating overlay only if sender has no seat on screen
  const shownOnSeat = rx.uid ? showIsolatedSeatReactionBadge(root, rx.uid, rx.emoji) : false;
  // Lightweight isolated floating overlay — NEVER re-renders room, VR screen, or mode stage!
  const fxLayer = root.querySelector('#pfsFxLayer');
  if (fxLayer && !shownOnSeat) {
    while (fxLayer.childElementCount >= 12) {
      try { fxLayer.firstElementChild.remove(); } catch { break; }
    }
    const el = document.createElement('div');
    el.className = 'pfs-rx-float';
    el.dataset.testid = 'vr-floating-emoji';
    const leftPct = 14 + Math.floor(Math.random() * 72);
    el.style.left = `${leftPct}%`;
    el.innerHTML = `<span class="pfs-rx-em">${reactionGlyphHtml(rx.emoji)}</span><span class="pfs-rx-who">${esc(rx.name || 'Player')}</span>`;
    fxLayer.appendChild(el);
    setTimeout(() => { try { el.remove(); } catch {} }, 2200);
  }

  const ticker = root.querySelector('#pfsRxTicker');
  if (ticker) {
    ticker.innerHTML = `<span class="pfs-rx-chip">${reactionGlyphHtml(rx.emoji)} <b>${esc(rx.name || 'Player')}</b> reacted</span>`;
    ticker.hidden = false;
    clearTimeout(ticker._hideTimer);
    ticker._hideTimer = setTimeout(() => {
      if (ticker) ticker.hidden = true;
    }, 3000);
  }

}

function syncReactionsFromList(rm, list) {
  if (!rm || !Array.isArray(list) || !list.length) return;
  list.slice(-8).forEach(rx => {
    if (rx && rx.id && rx.emoji) triggerPartyReactionFx(rm, rx);
  });
}

function sendPartyReaction(rm, emoji) {
  if (!rm || !emoji) return;
  const now = Date.now();
  const seatKey = findUserSeatKeyInRoom(rm, uid);
  const rx = {
    id: 'rx_' + now.toString(36) + '_' + Math.random().toString(36).slice(2, 6),
    type: 'reaction',
    uid,
    name: me.name || 'Player',
    emoji: String(emoji).slice(0, 16),
    text: String(emoji).slice(0, 16),
    seatIdx: seatKey != null ? Number(seatKey) : null,
    ts: now
  };
  const rules = PRR();
  rm.reactions = rules
    ? rules.mergeRoomReactions([rm.reactions, [rx]], 24)
    : [...(rm.reactions || []), rx].slice(-24);
  const bcRx = partyBcReactionsByRoom.get(rm.id) || [];
  partyBcReactionsByRoom.set(rm.id, [...bcRx.filter(r => r.id !== rx.id), rx].slice(-30));

  if (typeof playSfx === 'function') playSfx('tap');
  triggerPartyReactionFx(rm, rx);
  postPartyRoomBroadcast({ kind: 'reaction', roomId: rm.id, reaction: rx });

  // Persist ONLY the lightweight reaction doc in messages subcollection (never full room doc / full re-render!)
  if (!String(rm.id).startsWith('pr_seed_') && online && db && F && typeof F.setDoc === 'function') {
    dbOp(() => F.setDoc(F.doc(db, 'party_rooms', rm.id, 'messages', rx.id), rx));
  }
}

/* ===== Floating VR Icon Mode + Game Launch Guard ===== */
function removeFloatingVrPill() {
  const existing = document.getElementById('vrFloatingPill');
  if (existing) existing.remove();
}

function renderFloatingVrPill() {
  if (!minimizedPartyRoomId || activePartyRoomId) {
    removeFloatingVrPill();
    return;
  }
  const rm = partyRooms.find(r => r && r.id === minimizedPartyRoomId && r.status !== 'closed');
  if (!rm) {
    minimizedPartyRoomId = null;
    removeFloatingVrPill();
    return;
  }
  const rules = PRR();
  const activeCount = rules
    ? rules.getOrderedActiveMembers(rm, Date.now(), rules.DEFAULT_STALE_MS).length
    : Object.keys(rm.seats || {}).length;
  const mySeatKey = findUserSeatKeyInRoom(rm, uid);
  const mySeat = mySeatKey != null ? rm.seats[mySeatKey] : null;
  const micLive = mySeatKey != null && isMicSeatIndex(Number(mySeatKey)) && mySeat && !mySeat.muted;

  let pill = document.getElementById('vrFloatingPill');
  if (!pill) {
    pill = document.createElement('div');
    pill.id = 'vrFloatingPill';
    pill.className = 'vr-floating-pill';
    pill.dataset.testid = 'vr-floating-pill';
    pill.setAttribute('role', 'region');
    pill.setAttribute('aria-label', 'Active Voice Room');
    document.body.appendChild(pill);
  }

  pill.innerHTML = `
    <button type="button" class="vr-fp-main" data-testid="vr-floating-open" title="Return to VR Room">
      <span class="vr-fp-orb" aria-hidden="true">
        <span class="vr-fp-pulse"></span>
        <span class="vr-fp-ico">${micLive ? '🎙️' : '🎧'}</span>
      </span>
      <span class="vr-fp-info">
        <b class="vr-fp-title">${esc(rm.title)}</b>
        <small class="vr-fp-sub">VR Live · ${Math.max(1, activeCount)} active</small>
      </span>
    </button>
    <button type="button" class="vr-fp-exit" data-testid="vr-floating-exit" title="Leave VR Room" aria-label="Leave VR Room">✕</button>
  `;

  const openBtn = pill.querySelector('.vr-fp-main');
  if (openBtn) {
    openBtn.onclick = () => {
      if (minimizedPartyRoomId) openPartyRoom(minimizedPartyRoomId);
    };
  }
  const exitBtn = pill.querySelector('.vr-fp-exit');
  if (exitBtn) {
    exitBtn.onclick = (e) => {
      e.stopPropagation();
      closePartyRoom();
    };
  }
}

function minimizePartyRoom(opts) {
  const rid = activePartyRoomId || minimizedPartyRoomId;
  if (!rid) return false;
  const rm = partyRooms.find(r => r && r.id === rid);
  if (!rm) {
    closePartyRoom({ skipLeavePersist: true });
    return false;
  }
  minimizedPartyRoomId = rid;
  activePartyRoomId = null;
  // Keep presence heartbeat, WebRTC audio, and room/chat subscriptions alive while floating!
  PartyVideoSync.destroy();
  const root = document.getElementById('partyFsRoot');
  if (root) {
    root.dataset.mountedRoomId = '';
    root.classList.remove('open');
    root.hidden = true;
    root.innerHTML = '';
  }
  document.body.classList.remove('party-fs-lock');
  renderFloatingVrPill();
  if (typeof activeAppTab !== 'undefined' && activeAppTab === 'chat' && typeof refreshChatPresenceLive === 'function') {
    refreshChatPresenceLive({ forceRender: true });
  }
  if (!(opts && opts.silent) && typeof toast === 'function') {
    toast('VR room minimized to floating mode');
  }
  return true;
}
window.minimizePartyRoom = minimizePartyRoom;

function guardVrBeforeGameLaunch(gameLabel, proceedFn, opts) {
  const o = opts || {};
  const rules = PRR();
  const blocked = rules && typeof rules.shouldBlockGameLaunchForVr === 'function'
    ? rules.shouldBlockGameLaunchForVr({ activePartyRoomId, minimizedPartyRoomId, bypassVrGuard: Boolean(o.bypassVrGuard) })
    : (!o.bypassVrGuard && Boolean(activePartyRoomId || minimizedPartyRoomId));

  if (!blocked) return false;

  const vrRoomId = getCurrentVrRoomId();
  const rm = partyRooms.find(r => r && r.id === vrRoomId);
  const roomTitle = (rm && rm.title) || 'Voice Room';
  const targetLabel = String(gameLabel || 'Game');
  const amHost = Boolean(rm && isSingleOwner(rm, uid));

  const m = modal('VR Session Active', `
    <div class="vr-guard-card" data-testid="vr-game-guard-modal">
      <div class="vr-guard-badge">🎧 VR ROOM RUNNING${amHost ? ' · OWNER' : ''}</div>
      <p class="vr-guard-msg">
        Your VR session <b>"${esc(roomTitle)}"</b> is currently active in floating mode.
        Exit VR first to open <b>${esc(targetLabel)}</b>, or return to your VR room.
      </p>
      <div class="vr-guard-actions">
        <button type="button" class="btn ok full" id="vrGuardReturnBtn" data-testid="vr-guard-return">Return to VR</button>
        <button type="button" class="btn red full" id="vrGuardExitOpenBtn" data-testid="vr-guard-exit-open">Exit VR &amp; Open ${esc(targetLabel)}</button>
      </div>
    </div>
  `);

  const retBtn = $('#vrGuardReturnBtn', m);
  if (retBtn) {
    retBtn.onclick = () => {
      m.close();
      if (vrRoomId) openPartyRoom(vrRoomId);
    };
  }
  const exitBtn = $('#vrGuardExitOpenBtn', m);
  if (exitBtn) {
    exitBtn.onclick = () => {
      m.close();
      closePartyRoom();
      if (typeof proceedFn === 'function') {
        setTimeout(() => proceedFn(), 40);
      }
    };
  }
  return true;
}
window.guardVrBeforeGameLaunch = guardVrBeforeGameLaunch;

/* ===== Owned / Advanced Room (2,000 Coins One-Time) + Profile Sync ===== */
function syncOwnedRoomProfileSnapshot(rm) {
  if (!rm || !rm.isOwnedRoom || typeof me === 'undefined' || !me) return;
  const ownerId = String(rm.ownerUid || rm.creatorUid || '');
  if (!ownerId || ownerId !== uid) return;
  if (!me.ownedRoom || !me.ownedRoom.unlocked) return;
  me.ownedRoom = {
    ...me.ownedRoom,
    unlocked: true,
    isOwnedRoom: true,
    isAdvanced: true,
    roomId: rm.id,
    fixedId: rm.fixedId || rm.shortId || me.ownedRoom.fixedId,
    ownerUid: uid,
    ownerName: me.name || rm.ownerName || 'Owner',
    ownerAvatar: me.avatar || rm.ownerAvatar || me.ownedRoom.ownerAvatar || 'av_b1',
    ownerFrame: me.frame || rm.ownerFrame || me.ownedRoom.ownerFrame || 'none',
    title: rm.title || me.ownedRoom.title,
    tag: rm.tag || me.ownedRoom.tag || 'Friends',
    mode: rm.mode || me.ownedRoom.mode || 'normal',
    cover: rm.cover || me.ownedRoom.cover || 'cover_crown',
    background: rm.background || me.ownedRoom.background || 'club',
    backgroundExpiresAt: Number(rm.backgroundExpiresAt || 0),
    customBackgroundUrl: String(rm.customBackgroundUrl || me.ownedRoom.customBackgroundUrl || ''),
    roomRules: String(rm.roomRules || me.ownedRoom.roomRules || ''),
    password: String(rm.password || ''),
    admins: Array.isArray(rm.admins) ? rm.admins.slice(0, 3) : [],
    followers: Array.isArray(rm.followers) ? rm.followers.slice(-200) : [],
    guards: Array.isArray(rm.guards) ? rm.guards.slice(-50) : [],
    lockedSeats: Array.isArray(rm.lockedSeats) ? rm.lockedSeats : [],
    roomXp: Math.max(0, Math.floor(Number(rm.roomXp || 0))),
    boostedUntil: Number(rm.boostedUntil || 0),
    hqAudio: Boolean(rm.hqAudio),
    ownerSideSeat: Boolean(rm.ownerSideSeat),
    lastRallyAt: Number(rm.lastRallyAt || 0),
    updatedAt: Date.now()
  };
  if (typeof saveMe === 'function') saveMe();
  if (typeof patchUser === 'function' && typeof base === 'function') {
    patchUser(uid, base());
  }
  if (typeof dbOp === 'function' && typeof F !== 'undefined' && F && typeof userRef === 'function') {
    dbOp(() => F.setDoc(userRef(uid), { ownedRoom: me.ownedRoom }, { merge: true }));
  }
}

function getOrHydrateOwnedRoomRecord(ownedCfg) {
  const cfg = ownedCfg || (typeof me !== 'undefined' && me && me.ownedRoom && me.ownedRoom.unlocked ? me.ownedRoom : null);
  if (!cfg || !cfg.unlocked) return null;
  let existing = partyRooms.find(r => r && (r.id === cfg.roomId || (r.isOwnedRoom && r.ownerUid === cfg.ownerUid)));
  if (existing) {
    existing.isOwnedRoom = true;
    existing.isAdvanced = true;
    existing.ownerUid = cfg.ownerUid || existing.ownerUid || uid;
    existing.ownerName = cfg.ownerName || existing.ownerName || (me && me.name) || 'Owner';
    existing.ownerAvatar = cfg.ownerAvatar || existing.ownerAvatar || (existing.ownerUid === uid && me && me.avatar) || 'av_b1';
    existing.ownerFrame = cfg.ownerFrame || existing.ownerFrame || (existing.ownerUid === uid && me && me.frame) || 'none';
    existing.hostUid = existing.ownerUid;
    existing.activeHostUid = existing.ownerUid;
    existing.hostName = existing.ownerName;
    existing.activeHostName = existing.ownerName;
    existing.fixedId = cfg.fixedId || existing.fixedId || existing.shortId;
    existing.shortId = existing.fixedId;
    return existing;
  }
  const now = Date.now();
  const room = normalizePartyRoom({
    id: cfg.roomId || ('pr_owned_' + uid),
    shortId: cfg.fixedId,
    fixedId: cfg.fixedId,
    isOwnedRoom: true,
    isAdvanced: true,
    ownerUid: cfg.ownerUid || uid,
    ownerName: cfg.ownerName || (me && me.name) || 'Owner',
    ownerAvatar: cfg.ownerAvatar || ((cfg.ownerUid || uid) === uid && me && me.avatar) || 'av_b1',
    ownerFrame: cfg.ownerFrame || ((cfg.ownerUid || uid) === uid && me && me.frame) || 'none',
    hostUid: cfg.ownerUid || uid,
    hostName: cfg.ownerName || (me && me.name) || 'Owner',
    status: 'idle',
    title: cfg.title || `${(me && me.name) || 'Player'}'s Room`,
    tag: cfg.tag || 'Friends',
    mode: cfg.mode || 'normal',
    cover: cfg.cover || 'cover_crown',
    background: cfg.background || 'stage',
    password: cfg.password || '',
    admins: Array.isArray(cfg.admins) ? cfg.admins.slice(0, 3) : [],
    followers: Array.isArray(cfg.followers) ? cfg.followers : [],
    guards: Array.isArray(cfg.guards) ? cfg.guards : [],
    micOrder: [],
    lockedSeats: Array.isArray(cfg.lockedSeats) ? cfg.lockedSeats : [],
    roomXp: Number(cfg.roomXp || 0),
    boostedUntil: Number(cfg.boostedUntil || 0),
    hqAudio: cfg.hqAudio !== false,
    ownerSideSeat: Boolean(cfg.ownerSideSeat),
    lastRallyAt: Number(cfg.lastRallyAt || 0),
    seats: {},
    members: {},
    reactions: [],
    chat: [{ id: 'own_' + now.toString(36), type: 'sys', text: `👑 Welcome to ${cfg.title || 'Owned Room'} · Fixed ID ${cfg.fixedId}`, ts: now }],
    createdAt: Number(cfg.purchasedAt || now),
    updatedAt: now
  });
  partyRooms = [room, ...partyRooms.filter(r => r && r.id !== room.id)].slice(0, 28);
  savePartyRoomsLocal();
  return room;
}

function openMyOwnedPartyRoom() {
  if (typeof me === 'undefined' || !me || !me.ownedRoom || !me.ownedRoom.unlocked) {
    openAdvancedRoomUnlockModal();
    return;
  }
  const rm = getOrHydrateOwnedRoomRecord(me.ownedRoom);
  if (!rm) return toast('Unable to open Owned Room');
  const now = Date.now();
  rm.status = 'active';
  rm.ownerUid = uid;
  rm.ownerName = me.name || rm.ownerName || 'Owner';
  rm.ownerAvatar = me.avatar || rm.ownerAvatar || 'av_b1';
  rm.ownerFrame = me.frame || rm.ownerFrame || 'none';
  rm.hostUid = uid;
  rm.hostName = me.name || 'Owner';
  rm.activeHostUid = uid;
  rm.activeHostName = me.name || 'Owner';
  rm.seats = normalizePartySeats({
    ...(rm.seats || {}),
    '0': {
      uid,
      name: me.name || 'Owner',
      avatar: me.avatar || 'av_b1',
      frame: me.frame || 'none',
      muted: false,
      speaking: true,
      joinedAt: now,
      lastSeen: now,
      connected: true
    }
  });
  touchMyMemberInRoom(rm, now);
  rm.updatedAt = now;
  syncOwnedRoomProfileSnapshot(rm);
  persistPartyRoom(rm, { fullReplace: true });
  openPartyRoom(rm.id);
}
window.openMyOwnedPartyRoom = openMyOwnedPartyRoom;

function openMyOwnedRoomSettings() {
  if (typeof me === 'undefined' || !me || !me.ownedRoom || !me.ownedRoom.unlocked) {
    openAdvancedRoomUnlockModal();
    return;
  }
  const rm = getOrHydrateOwnedRoomRecord(me.ownedRoom);
  if (!rm) return;
  openPartyAdvancedPanel(rm, 'edit');
}
window.openMyOwnedRoomSettings = openMyOwnedRoomSettings;

function renderProfileOwnedRoomSection(userObj) {
  const u = userObj || (typeof me !== 'undefined' ? me : null);
  if (!u) return '';
  const rules = PRR();
  const owned = u.ownedRoom && u.ownedRoom.unlocked ? u.ownedRoom : null;
  if (!owned) {
    return `
      <section class="pf-owned-card locked" data-testid="profile-owned-room-locked" aria-label="Advanced Owned Room">
        <div class="pf-owned-head">
          <div class="pf-owned-ico locked-ico">👑</div>
          <div class="pf-owned-meta">
            <div class="pf-owned-title-row">
              <b>Owned / Advanced Room</b>
              <span class="pf-owned-badge cost">2,000 🪙 One-Time</span>
            </div>
            <small>Permanent 6-digit Fixed ID · Room Level · 3 Admins · Boost · HD Audio</small>
          </div>
        </div>
        <div class="pf-owned-foot">
          <span class="pf-owned-note">Free Normal Rooms remain free forever in Lobby</span>
          <button type="button" class="btn sm gold" id="pfOwnedUnlockBtn" data-testid="profile-owned-unlock-btn">Unlock ›</button>
        </div>
      </section>
    `;
  }
  const liveRm = partyRooms.find(r => r && (r.id === owned.roomId || (r.isOwnedRoom && r.ownerUid === u.uid))) || null;
  const now = Date.now();
  const activeCnt = liveRm && liveRm.status === 'active'
    ? (rules ? rules.getOrderedActiveMembers(liveRm, now, rules.DEFAULT_STALE_MS).length : Object.keys(liveRm.seats || {}).length)
    : 0;
  const isLive = activeCnt > 0;
  const lvInfo = rules && typeof rules.computeRoomLevel === 'function'
    ? rules.computeRoomLevel(liveRm ? liveRm.roomXp : owned.roomXp)
    : { level: 1, tierName: 'Starter Stage' };
  const coverMeta = PARTY_COVERS[liveRm?.cover || owned.cover] || PARTY_COVERS.cover_crown;
  const modeMeta = PARTY_MODES_META[liveRm?.mode || owned.mode] || PARTY_MODES_META.normal;
  const followersCnt = Array.isArray(liveRm?.followers || owned.followers) ? (liveRm?.followers || owned.followers).length : 0;
  const isBoosted = Number(liveRm?.boostedUntil || owned.boostedUntil || 0) > now;
  const hasPass = Boolean(String(liveRm?.password ?? owned.password ?? '').trim());

  return `
    <section class="pf-owned-card unlocked" data-testid="profile-owned-room-card" aria-label="My Owned Room">
      <div class="pf-owned-head">
        <div class="pf-owned-ico" style="background:${coverMeta.bg}">${coverMeta.glyph}</div>
        <div class="pf-owned-meta">
          <div class="pf-owned-title-row">
            <b data-testid="profile-owned-room-title">${esc(liveRm?.title || owned.title)}</b>
            <span class="pf-owned-badge ${isLive ? 'live' : 'idle'}" data-testid="profile-owned-room-status">${isLive ? `● ${activeCnt} Live` : '○ Ready'}</span>
          </div>
          <div class="pf-owned-chips">
            <span class="pf-own-chip id">ID ${esc(owned.fixedId)}</span>
            <span class="pf-own-chip lv">Lv.${lvInfo.level}</span>
            <span class="pf-own-chip">${esc(liveRm?.tag || owned.tag || 'Friends')} · ${esc(modeMeta.name)}</span>
            ${hasPass ? '<span class="pf-own-chip lock">🔒 Locked</span>' : ''}
            ${isBoosted ? '<span class="pf-own-chip boost">🚀 Boosted</span>' : ''}
          </div>
          <small class="pf-owned-sub">${followersCnt} Followers · ${Array.isArray(liveRm?.admins || owned.admins) ? (liveRm?.admins || owned.admins).length : 0}/3 Admins · ${(liveRm?.hqAudio ?? owned.hqAudio) ? '🎧 HD Mode' : 'Standard Audio'}</small>
        </div>
      </div>
      <div class="pf-owned-actions">
        <button type="button" class="btn sm ghost" id="pfOwnedManageBtn" data-testid="profile-owned-manage-btn">⚙️ Settings</button>
        <button type="button" class="btn sm gold" id="pfOwnedEnterBtn" data-testid="profile-owned-enter-btn">Enter Room →</button>
      </div>
    </section>
  `;
}
window.renderProfileOwnedRoomSection = renderProfileOwnedRoomSection;

function openAdvancedRoomUnlockModal(prefill) {
  const rules = PRR();
  const pre = prefill || {};
  if (typeof me !== 'undefined' && me && me.ownedRoom && me.ownedRoom.unlocked) {
    openMyOwnedPartyRoom();
    return;
  }
  const cost = (rules && rules.ADVANCED_ROOM_COST) || 2000;
  const perks = (rules && Array.isArray(rules.ADVANCED_ROOM_PERKS)) ? rules.ADVANCED_ROOM_PERKS : [];
  const bal = Number((typeof me !== 'undefined' && me && me.coins) || 0);
  const canAfford = bal >= cost;
  const defTitle = String(pre.title || `${(me && me.name) || 'Player'}'s Club`).trim().slice(0, 36);
  const defTag = PARTY_TAGS.includes(pre.tag) ? pre.tag : 'Friends';
  const defMode = PARTY_MODES_META[pre.mode] ? pre.mode : 'normal';

  const m = modal('👑 Create Advanced Room', `
    <div class="adv-unlock-shell" data-testid="adv-unlock-modal">
      <div class="adv-hero-card">
        <div class="adv-hero-top">
          <div>
            <span class="adv-one-time-pill">ONE-TIME PERMANENT UNLOCK</span>
            <h4 class="adv-hero-h">Own Your Permanent Voice Room</h4>
          </div>
          <div class="adv-price-box">
            <b>2,000 🪙</b>
            <small>Pay once · Keep forever</small>
          </div>
        </div>
        <div class="adv-bal-row">
          <span>Your Balance: <b class="${canAfford ? 'ok' : 'bad'}" data-testid="adv-balance-val">${bal.toLocaleString()} 🪙</b></span>
          <span>${canAfford ? '✓ Ready to unlock' : `Need ${(cost - bal).toLocaleString()} more coins`}</span>
        </div>
      </div>

      <div class="adv-perks-grid" data-testid="adv-perks-grid">
        ${perks.map(p => `
          <div class="adv-perk-item">
            <span class="adv-perk-ico">${p.icon}</span>
            <div class="adv-perk-txt">
              <b>${esc(p.name)}</b>
              <small>${esc(p.shortDesc)}</small>
            </div>
          </div>
        `).join('')}
      </div>

      <div class="adv-init-fields">
        <label for="advInitTitle">Your Permanent Room Name</label>
        <input id="advInitTitle" maxlength="36" value="${esc(defTitle)}" placeholder="e.g. Midnight Music Club" data-testid="adv-init-title">
        <div class="adv-init-row">
          <div>
            <label for="advInitTag">Category Tag</label>
            <select id="advInitTag">
              ${PARTY_TAGS.map(t => `<option value="${esc(t)}" ${t === defTag ? 'selected' : ''}>${esc(t)}</option>`).join('')}
            </select>
          </div>
          <div>
            <label for="advInitMode">Default Mode</label>
            <select id="advInitMode">
              ${Object.values(PARTY_MODES_META).map(md => `<option value="${esc(md.id)}" ${md.id === defMode ? 'selected' : ''}>${esc(md.name)}</option>`).join('')}
            </select>
          </div>
        </div>
      </div>

      <button type="button" class="btn gold full adv-buy-cta" id="advBuyConfirmBtn" data-testid="adv-buy-confirm-btn">
        ${canAfford ? '👑 Unlock Advanced Room · 2,000 🪙' : 'Need 2,000 🪙 to Unlock'}
      </button>
      <p class="adv-free-hint">Want a free temporary room? Close this and use <b>Normal Room (Free)</b> anytime.</p>
    </div>
  `, 'adv-unlock-modal-box');

  const buyBtn = $('#advBuyConfirmBtn', m);
  if (buyBtn) {
    buyBtn.onclick = () => {
      const title = ($('#advInitTitle', m)?.value || '').trim() || `${(me && me.name) || 'Player'}'s Room`;
      const tag = $('#advInitTag', m)?.value || 'Friends';
      const mode = $('#advInitMode', m)?.value || 'normal';
      const res = rules && typeof rules.unlockAdvancedRoomPurchase === 'function'
        ? rules.unlockAdvancedRoomPurchase(me, { title, tag, mode, nowMs: Date.now() })
        : null;
      if (!res || !res.ok) {
        return toast(res?.error || 'Need 2,000 coins to unlock Advanced Room');
      }
      if (!res.alreadyUnlocked && res.cost > 0) {
        if (typeof addReward === 'function') {
          addReward(-res.cost, 0, null, true, { silentSfx: true });
        } else {
          me.coins = res.remainingCoins;
        }
      }
      me.ownedRoom = res.ownedRoom;
      if (typeof saveMe === 'function') saveMe();
      if (typeof patchUser === 'function' && typeof base === 'function') patchUser(uid, base());
      if (typeof dbOp === 'function' && typeof F !== 'undefined' && F && typeof userRef === 'function') {
        dbOp(() => F.setDoc(userRef(uid), { ownedRoom: me.ownedRoom, coins: me.coins }, { merge: true }));
      }
      if (typeof updateHud === 'function') updateHud();
      if (typeof buildProfile === 'function') buildProfile();
      if (typeof playSfx === 'function') playSfx('levelUp');
      toast(`👑 Owned Room Unlocked! Fixed ID: ${me.ownedRoom.fixedId}`);
      m.close();
      openMyOwnedPartyRoom();
    };
  }
}
window.openAdvancedRoomUnlockModal = openAdvancedRoomUnlockModal;

function renderPartyHub() {
  if (typeof activeAppTab !== 'undefined' && activeAppTab !== 'tools') {
    if (typeof markTabsDirty === 'function') markTabsDirty('tools');
    return;
  }
  const host = $('#homePartyRooms') || $('#partyRoomsHost');
  if (!host) return;
  const now = Date.now();
  const rules = PRR();
  const filteredRooms = rules && typeof rules.filterLobbyRooms === 'function'
    ? rules.filterLobbyRooms(partyRooms || [], partyLobbyCategory, now).slice(0, 14)
    : (partyRooms || []).filter(r => r && r.status === 'active' && (!r.expiresAt || Number(r.expiresAt) > now)).slice(0, 14);
  const isDev = typeof isDevSession === 'function' ? isDevSession() : (typeof devMode !== 'undefined' && devMode);
  const hasOwned = Boolean(typeof me !== 'undefined' && me && me.ownedRoom && me.ownedRoom.unlocked);

  host.innerHTML = `
    <div class="wp-sec-bar">
      <b>Voice &amp; Party</b>
      <div class="row" style="gap:6px">
        ${isDev ? '<button type="button" class="wp-pill-btn red" id="partyClearFakeBtn" title="Clear fake, seed, empty or stale voice rooms">🧹 Clear Fake</button>' : ''}
        ${hasOwned ? '<button type="button" class="wp-pill-btn owned-shortcut" id="partyMyOwnedBtn" data-testid="lobby-my-owned-btn" title="Enter My Owned Room">👑 My Room</button>' : ''}
        <button type="button" class="wp-pill-btn gold" id="partyHostBtn" data-testid="lobby-create-room-btn">+ Create Room</button>
      </div>
    </div>

    <div class="plb-cat-tabs" role="tablist" aria-label="Room Lobby Categories" data-testid="lobby-cat-tabs">
      ${PARTY_LOBBY_CATEGORIES.map(cat => `
        <button type="button" role="tab" aria-selected="${partyLobbyCategory === cat ? 'true' : 'false'}" class="plb-cat-tab ${partyLobbyCategory === cat ? 'active' : ''}" data-lobby-cat="${esc(cat)}" data-testid="lobby-cat-${esc(cat.toLowerCase())}">${esc(cat)}</button>
      `).join('')}
    </div>

    ${filteredRooms.length ? `<div class="party-grid plb-room-grid" data-testid="lobby-room-grid">${filteredRooms.map(rm => {
      const bgMeta = PARTY_BG_META[rm.background] || PARTY_BG_META.club;
      const modeMeta = PARTY_MODES_META[rm.mode] || PARTY_MODES_META.normal;
      const coverMeta = PARTY_COVERS[rm.cover] || PARTY_COVERS.cover_tensura;
      const activeCount = rules
        ? rules.getOrderedActiveMembers(rm, now, rules.DEFAULT_STALE_MS).length
        : Object.values(normalizePartySeats(rm.seats)).filter(Boolean).length;
      const isMinimizedHere = minimizedPartyRoomId === rm.id;
      const isBoosted = Number(rm.boostedUntil || 0) > now;
      const hasPass = Boolean(String(rm.password || '').trim());
      const lvInfo = rules && typeof rules.computeRoomLevel === 'function' ? rules.computeRoomLevel(rm.roomXp) : { level: 1 };
      const hostProf = resolvePartyUserProfile(
        {
          ...(rm.seats && rm.seats['0'] ? rm.seats['0'] : {}),
          uid: getEffectiveOwnerUid(rm),
          name: rm.hostName || rm.ownerName || 'Owner',
          avatar: rm.ownerAvatar || 'av_b1',
          frame: rm.ownerFrame || 'none'
        }
      );
      const cardHasCp = Boolean(hostProf.badges && hostProf.badges.some(b => b.id === 'cp')) ||
        Object.values(rm.seats || {}).some(s => s && resolvePartyUserProfile(s).badges.some(b => b.id === 'cp'));
      const cardHasBestie = Boolean(hostProf.badges && hostProf.badges.some(b => b.id === 'bestie')) ||
        Object.values(rm.seats || {}).some(s => s && resolvePartyUserProfile(s).badges.some(b => b.id === 'bestie'));
      return `<button type="button" class="party-room-card plb-card glossy-card ${isMinimizedHere ? 'is-vr-floating' : ''} ${isBoosted ? 'is-boosted' : ''} ${rm.isOwnedRoom ? 'is-owned' : ''}" data-openparty="${esc(rm.id)}" data-testid="lobby-room-card" style="background:${bgMeta.css}">
        <div class="plb-card-main">
          <div class="plb-cover" style="background:${coverMeta.bg}">
            <span class="plb-cover-glyph">${coverMeta.glyph}</span>
            ${rm.isOwnedRoom ? `<span class="plb-cover-lv">Lv.${lvInfo.level}</span>` : ''}
          </div>
          <div class="plb-body">
            <div class="prc-top">
              <div class="plb-badges">
                <span class="prc-cat">${esc(rm.tag || modeMeta.badge)}</span>
                <span class="plb-mode-pill">${esc(modeMeta.name)}</span>
                ${rm.isOwnedRoom ? '<span class="plb-badge owned">👑 Owned</span>' : ''}
                ${cardHasCp ? '<span class="plb-badge cp" data-testid="lobby-badge-cp">💞 CP</span>' : ''}
                ${cardHasBestie ? '<span class="plb-badge bestie" data-testid="lobby-badge-bestie">💖 Bestie</span>' : ''}
                ${isBoosted ? '<span class="plb-badge boost">🚀 Boost</span>' : ''}
                ${hasPass ? '<span class="plb-badge lock" title="Password Protected">🔒</span>' : ''}
                ${rm.hqAudio ? '<span class="plb-badge hq">HD</span>' : ''}
              </div>
              <span class="prc-live">● ${activeCount}</span>
            </div>
            <div class="prc-title">${esc(rm.title)}</div>
            <div class="prc-foot">
              <span class="prc-host-lbl">${esc(rm.hostName || 'Owner')} · ID ${esc(rm.fixedId || rm.shortId)}</span>
              <span class="prc-join">${isMinimizedHere ? 'Resume →' : 'Enter →'}</span>
            </div>
          </div>
        </div>
      </button>`;
    }).join('')}</div>` : `<div class="mp-empty" data-testid="lobby-empty" style="margin-top:6px">No live rooms in <b>${esc(partyLobbyCategory)}</b> right now. Tap <b>+ Create Room</b> to start a free room!</div>`}`;

  if ($('#partyHostBtn', host)) {
    $('#partyHostBtn', host).onclick = () => openCreatePartyRoomModal();
  }
  if ($('#partyMyOwnedBtn', host)) {
    $('#partyMyOwnedBtn', host).onclick = () => openMyOwnedPartyRoom();
  }
  if ($('#partyClearFakeBtn', host)) {
    $('#partyClearFakeBtn', host).onclick = () => clearFakeVoiceRooms();
  }
  host.onclick = e => {
    if (e.target.closest('#partyHostBtn') || e.target.closest('#partyMyOwnedBtn') || e.target.closest('#partyClearFakeBtn')) return;
    const catBtn = e.target.closest('[data-lobby-cat]');
    if (catBtn && catBtn.dataset.lobbyCat) {
      partyLobbyCategory = catBtn.dataset.lobbyCat;
      renderPartyHub();
      return;
    }
    const btn = e.target.closest('[data-openparty]');
    if (btn && btn.dataset.openparty) openPartyRoom(btn.dataset.openparty);
  };
}

function openCreatePartyRoomModal() {
  const hasOwned = Boolean(typeof me !== 'undefined' && me && me.ownedRoom && me.ownedRoom.unlocked);
  let selectedMode = 'normal';
  let selectedTag = 'Friends';
  let selectedCover = 'cover_tensura';

  const m = modal('Create Room', `
    <div class="crm-shell" data-testid="create-room-modal">
      <div class="crm-free-badge-row">
        <span class="crm-free-pill">FREE NORMAL / TEMPORARY ROOM</span>
        <small>0 Coins · Instant Room</small>
      </div>

      <label for="prTitle">Room Title</label>
      <input id="prTitle" maxlength="36" placeholder="${esc((me && me.name) || 'My')} Voice Lounge" data-testid="create-room-title">

      <label style="margin-top:9px">Room Mode</label>
      <div class="crm-mode-grid" data-testid="create-room-modes">
        ${Object.values(PARTY_MODES_META).map(md => `
          <button type="button" class="crm-pill-opt ${md.id === selectedMode ? 'active' : ''}" data-crm-mode="${esc(md.id)}">${esc(md.name)}</button>
        `).join('')}
      </div>

      <label style="margin-top:9px">Room Tag</label>
      <div class="crm-tag-row" data-testid="create-room-tags">
        ${PARTY_TAGS.map(tg => `
          <button type="button" class="crm-pill-opt ${tg === selectedTag ? 'active' : ''}" data-crm-tag="${esc(tg)}">${esc(tg)}</button>
        `).join('')}
      </div>

      <div class="crm-two-col" style="margin-top:9px">
        <div>
          <label for="prBg">Stage Theme</label>
          <select id="prBg">
            ${Object.values(PARTY_BG_META).map(b => `<option value="${b.id}">${b.name}</option>`).join('')}
          </select>
        </div>
        <div>
          <label for="prCover">Room Cover</label>
          <select id="prCover">
            ${Object.entries(PARTY_COVERS).map(([cid, cv]) => `<option value="${cid}">${cv.glyph} ${cv.name}</option>`).join('')}
          </select>
        </div>
      </div>

      <button type="button" class="btn ok full" id="prCreateGo" data-testid="create-free-room-submit" style="margin-top:12px">Create Free Normal Room</button>

      <div class="crm-divider"><span>OR PERMANENT ROOM</span></div>

      <button type="button" class="crm-adv-banner ${hasOwned ? 'unlocked' : ''}" id="prOpenAdvancedBtn" data-testid="create-advanced-room-btn">
        <div class="crm-adv-left">
          <span class="crm-adv-ico">👑</span>
          <div class="crm-adv-txt">
            <b>${hasOwned ? `Enter My Owned Room (${esc(me.ownedRoom.title)})` : 'Create Advanced Room >'}</b>
            <small>${hasOwned
              ? `Fixed ID ${esc(me.ownedRoom.fixedId)} · Unlocked permanently · Tap to enter`
              : '2,000 Coins One-Time · Permanent Fixed ID · 8 Perks · 3 Admins · Boost'
            }</small>
          </div>
        </div>
        <span class="crm-adv-chev">${hasOwned ? 'Enter ›' : '2,000 🪙 ›'}</span>
      </button>
    </div>
  `, 'crm-modal');

  m.addEventListener('click', (e) => {
    const mBtn = e.target.closest('[data-crm-mode]');
    if (mBtn && mBtn.dataset.crmMode) {
      selectedMode = mBtn.dataset.crmMode;
      $$('[data-crm-mode]', m).forEach(b => b.classList.toggle('active', b === mBtn));
      return;
    }
    const tBtn = e.target.closest('[data-crm-tag]');
    if (tBtn && tBtn.dataset.crmTag) {
      selectedTag = tBtn.dataset.crmTag;
      $$('[data-crm-tag]', m).forEach(b => b.classList.toggle('active', b === tBtn));
      return;
    }
  });

  $('#prOpenAdvancedBtn', m).onclick = () => {
    const draftTitle = ($('#prTitle', m)?.value || '').trim();
    m.close();
    if (hasOwned) openMyOwnedPartyRoom();
    else openAdvancedRoomUnlockModal({ title: draftTitle, tag: selectedTag, mode: selectedMode });
  };

  $('#prCreateGo', m).onclick = () => {
    const title = ($('#prTitle', m).value || '').trim() || `${me.name || 'Player'}'s Room`;
    const mode = selectedMode || 'normal';
    const tag = selectedTag || 'Friends';
    const background = $('#prBg', m).value || 'club';
    selectedCover = ($('#prCover', m) && $('#prCover', m).value) || 'cover_tensura';
    const now = Date.now();
    const id = 'pr_' + now.toString(36) + Math.random().toString(36).slice(2, 5);
    const room = normalizePartyRoom({
      id,
      shortId: makeRoomShortId(id),
      isOwnedRoom: false,
      isAdvanced: false,
      status: 'active',
      title,
      tag,
      cover: selectedCover,
      mode,
      background,
      hostUid: uid,
      hostName: me.name || 'Player',
      admins: [],
      seats: {
        '0': { uid, name: me.name || 'Player', avatar: me.avatar || 'av_b1', frame: me.frame || 'none', ...getMyRelationshipSnapshot(), muted: false, speaking: true, joinedAt: now, lastSeen: now, connected: true }
      },
      members: {
        [uid]: { uid, name: me.name || 'Player', avatar: me.avatar || 'av_b1', frame: me.frame || 'none', ...getMyRelationshipSnapshot(), seatIdx: 0, joinedAt: now, lastSeen: now, connected: true }
      },
      reactions: [],
      videoViewerStates: {},
      chat: [{ id: 'sys_' + now, type: 'sys', text: `${me.name || 'Player'} opened Free Normal Room (${tag}). Seats 0-3 = Mic (max 4).`, ts: now }],
      createdAt: now,
      updatedAt: now
    });
    if (getCurrentVrRoomId() && getCurrentVrRoomId() !== id) {
      closePartyRoom({ silent: true });
    }
    persistPartyRoom(room, { fullReplace: true });
    m.close();
    openPartyRoom(id);
  };
}

function leavePartyRoomFully(roomId, opts) {
  if (!roomId) return;
  const rm = partyRooms.find(r => r && r.id === roomId);
  if (!rm) return;
  runRoomLifecycleSweep(rm, {
    leavingUid: uid,
    nowMs: Date.now(),
    skipCloseUi: true,
    silent: Boolean(opts && opts.silent)
  });
}

function closePartyRoom(opts) {
  const o = opts || {};
  const prevRoomId = getCurrentVrRoomId();
  activePartyRoomId = null;
  minimizedPartyRoomId = null;
  stopPartyPresenceLoop();
  unsubscribeActiveRoomDoc();
  unsubscribeRoomMessages();
  PartyVideoSync.destroy();
  PartyWebRtcMesh.cleanup();
  PartyAudioPlayer.stop();
  removeFloatingVrPill();

  if (prevRoomId && !o.skipLeavePersist) {
    leavePartyRoomFully(prevRoomId, { silent: Boolean(o.silent) });
  }

  const root = document.getElementById('partyFsRoot');
  if (root) {
    root.dataset.mountedRoomId = '';
    root.classList.remove('open');
    root.hidden = true;
    root.innerHTML = '';
  }
  document.body.classList.remove('party-fs-lock');
  if (typeof setMyLiveActivity === 'function') {
    setMyLiveActivity({ type: 'online' });
  }
  renderPartyHub();
  if (typeof activeAppTab !== 'undefined' && activeAppTab === 'chat' && typeof refreshChatPresenceLive === 'function') {
    refreshChatPresenceLive({ forceRender: true });
  }
}
window.closePartyRoom = closePartyRoom;

function openPartyRoom(roomId, opts) {
  initPartyRoomBroadcastChannel();
  const o = opts || {};
  const room = partyRooms.find(r => r && r.id === roomId && r.status !== 'closed');
  if (!room) return toast('Room not found or already closed');
  if (room.kickedUids && room.kickedUids.includes(uid) && !isSingleOwner(room, uid)) {
    return toast('You cannot re-enter this room');
  }

  // Password gate for non-owner / non-admin members on password-protected rooms
  const roomPass = String(room.password || '').trim();
  if (roomPass && !canModerateRoom(room) && !o.passwordVerified && !unlockedRoomPasswords.has(room.id)) {
    const pm = modal(`🔒 Enter Room Password`, `
      <p style="font-size:13px;color:var(--mu);margin:0 0 10px"><b>${esc(room.title)}</b> is protected by a room password.</p>
      <input id="prPassIn" type="password" maxlength="20" placeholder="Enter room password..." data-testid="room-password-input" autocomplete="off">
      <button type="button" class="btn gold full" id="prPassGo" data-testid="room-password-submit" style="margin-top:10px">Unlock &amp; Enter</button>
    `);
    const submitPass = () => {
      const val = ($('#prPassIn', pm)?.value || '').trim();
      if (val !== roomPass) return toast('Incorrect room password');
      unlockedRoomPasswords.add(room.id);
      pm.close();
      openPartyRoom(room.id, { passwordVerified: true });
    };
    $('#prPassGo', pm).onclick = submitPass;
    $('#prPassIn', pm).onkeydown = (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); submitPass(); } };
    return;
  }

  // Reactivate idle owned room when entered
  if (room.status === 'idle') {
    room.status = 'active';
  }

  // If switching from another active/floating VR room, cleanly leave the previous room first
  const prevId = getCurrentVrRoomId();
  if (prevId && prevId !== roomId) {
    closePartyRoom({ silent: true });
  }

  activePartyRoomId = roomId;
  minimizedPartyRoomId = null;
  removeFloatingVrPill();

  const now = Date.now();
  touchMyMemberInRoom(room, now);
  if (room.isOwnedRoom) {
    room.roomXp = Math.max(0, Number(room.roomXp || 0)) + 5;
    syncOwnedRoomProfileSnapshot(room);
  }
  (room.reactions || []).forEach(r => { if (r && r.id) seenPartyReactionIds.add(r.id); });

  const root = document.getElementById('partyFsRoot');
  if (!root) return;
  bindPartyRootDelegation(root);
  root.hidden = false;
  document.body.classList.add('party-fs-lock');
  requestAnimationFrame(() => root.classList.add('open'));

  if (typeof pushBackGuardState === 'function') {
    pushBackGuardState('party:' + roomId);
  }

  subscribeActiveRoomDoc(roomId);
  subscribeRoomMessages(roomId);
  startPartyPresenceLoop(roomId);
  PartyWebRtcMesh.syncMicPeers(room);
  const myJoinKey = findUserSeatKeyInRoom(room, uid);
  if (myJoinKey != null && isMicSeatIndex(Number(myJoinKey), room) && room.seats[myJoinKey] && !room.seats[myJoinKey].muted) {
    PartyWebRtcMesh.enableMic(true, { hqAudio: Boolean(room.hqAudio), autoJoin: true }).then(ok => {
      if (!ok && room.seats && room.seats[myJoinKey] && room.seats[myJoinKey].uid === uid) {
        room.seats[myJoinKey].muted = true;
        room.seats[myJoinKey].speaking = false;
        persistPartyRoom(room);
      } else if (ok) {
        PartyWebRtcMesh.syncMicPeers(room);
      }
    });
  } else {
    PartyWebRtcMesh.listAudioInputs();
  }
  PartyAudioPlayer.setOnEnded(() => {
    const curId = getCurrentVrRoomId();
    if (!curId) return;
    const curRm = partyRooms.find(r => r && r.id === curId);
    if (curRm && typeof handleRoomTrackEnded === 'function') {
      handleRoomTrackEnded(curRm, 'audio');
    }
  });
  PartyAudioPlayer.setMediaHandlers({
    onPlay: () => {
      const curId = getCurrentVrRoomId();
      const curRm = curId ? partyRooms.find(r => r && r.id === curId) : null;
      if (curRm) {
        if (canModerateRoom(curRm)) stampMusicSync(curRm, currentSharedMusicPos(curRm), true);
        curRm.musicPlaying = true;
        PartyAudioPlayer.setPlaying(true);
        if (canModerateRoom(curRm)) persistPartyRoom(curRm);
        else renderFullScreenPartyRoom();
      } else {
        PartyAudioPlayer.setPlaying(true);
      }
    },
    onPause: () => {
      const curId = getCurrentVrRoomId();
      const curRm = curId ? partyRooms.find(r => r && r.id === curId) : null;
      if (curRm) {
        if (canModerateRoom(curRm)) stampMusicSync(curRm, currentSharedMusicPos(curRm), false);
        curRm.musicPlaying = false;
        PartyAudioPlayer.setPlaying(false);
        if (canModerateRoom(curRm)) persistPartyRoom(curRm);
        else renderFullScreenPartyRoom();
      } else {
        PartyAudioPlayer.setPlaying(false);
      }
    },
    onPrev: () => {
      const curId = getCurrentVrRoomId();
      const curRm = curId ? partyRooms.find(r => r && r.id === curId) : null;
      if (curRm) previousRoomQueue(curRm, { silentToast: true, fromMediaSession: true });
    },
    onNext: () => {
      const curId = getCurrentVrRoomId();
      const curRm = curId ? partyRooms.find(r => r && r.id === curId) : null;
      if (curRm) advanceRoomQueue(curRm, { silentToast: true, autoAdvance: true });
    }
  });
  PartyAudioPlayer.setOnError((errInfo) => {
    const curId = getCurrentVrRoomId();
    if (!curId) return;
    const curRm = partyRooms.find(r => r && r.id === curId);
    if (curRm && typeof handleAudioPlaybackFailure === 'function') {
      handleAudioPlaybackFailure(curRm, errInfo);
    }
  });
  PartyAudioPlayer.syncFromRoom(room);
  if (typeof setMyLiveActivity === 'function') {
    setMyLiveActivity({ type: 'party', roomId: room.id, roomCode: room.fixedId || room.shortId || room.id, gameName: room.title || 'Voice Room' });
  }
  persistPartyRoom(room);
  renderFullScreenPartyRoom();
}
window.openPartyRoomModal = openPartyRoom;
window.openPartyRoom = openPartyRoom;

// Auto-leave VR room cleanly when user actually closes tab or refreshes (never on screen-lock/backgrounding or active audio playback)
if (!window.__sgPartyUnloadBound) {
  window.__sgPartyUnloadBound = true;
  const handlePageLeave = (ev) => {
    const rules = typeof window !== 'undefined' ? window.BgAudioRules : null;
    const isAudioPlaying = Boolean(PartyAudioPlayer && typeof PartyAudioPlayer.getState === 'function' && PartyAudioPlayer.getState().playing);
    if (ev && ev.type === 'pagehide') {
      const keepAliveInBackground = Boolean(getCurrentVrRoomId()) && (isAudioPlaying || (typeof document !== 'undefined' && document.visibilityState === 'hidden'));
      const ignore = rules && typeof rules.shouldIgnorePageHideUnload === 'function'
        ? rules.shouldIgnorePageHideUnload(ev.persisted, { isAudioPlaying, keepAliveInBackground })
        : Boolean(ev.persisted || isAudioPlaying || keepAliveInBackground);
      if (ignore) return;
    }
    const curId = getCurrentVrRoomId();
    if (!curId) return;
    leavePartyRoomFully(curId, { silent: true });
  };
  window.addEventListener('pagehide', handlePageLeave);
  window.addEventListener('beforeunload', handlePageLeave);
}

function resolvePartyUserProfile(entry, fallbackOpts) {
  const rules = PRR();
  const o = fallbackOpts || {};
  const usersList = typeof allUsers === 'function' ? allUsers() : [];
  const rawEntry = entry && typeof entry === 'object' ? entry : {};
  const targetUid = String(rawEntry.uid || o.uid || '').trim();
  const matchedLive = targetUid && targetUid === uid && typeof me !== 'undefined' && me
    ? me
    : (targetUid ? usersList.find(u => u && String(u.uid || '') === targetUid) : null);
  const rankBadge = typeof getActiveRankBadge === 'function' && (matchedLive || rawEntry)
    ? getActiveRankBadge(matchedLive || rawEntry)
    : null;
  if (rules && typeof rules.resolveSeatProfileAppearance === 'function') {
    return rules.resolveSeatProfileAppearance(rawEntry, {
      ...o,
      currentUid: typeof uid !== 'undefined' ? uid : '',
      currentUser: typeof me !== 'undefined' ? me : null,
      usersList,
      rankBadge
    });
  }
  const frame = String((matchedLive && matchedLive.frame) || rawEntry.frame || o.fallbackFrame || 'none').trim() || 'none';
  return {
    uid: targetUid,
    name: String((matchedLive && matchedLive.name) || rawEntry.name || o.fallbackName || 'Player'),
    avatar: String((matchedLive && matchedLive.avatar) || rawEntry.avatar || o.fallbackAvatar || 'av_b1'),
    frame,
    hasCustomFrame: frame !== 'none',
    badges: [],
    userForAvatar: { ...(matchedLive || rawEntry), uid: targetUid, avatar: (matchedLive && matchedLive.avatar) || rawEntry.avatar || 'av_b1', frame }
  };
}
window.resolvePartyUserProfile = resolvePartyUserProfile;

function renderPartyUserBadgesHtml(badges) {
  if (!Array.isArray(badges) || !badges.length) return '';
  return `<div class="pfs-user-badges" data-testid="vr-user-badges">${badges.slice(0, 3).map(b =>
    `<span class="pfs-ubadge tone-${esc(b.tone || 'tag')}" data-badge-id="${esc(b.id || '')}"${b.title ? ` title="${esc(b.title)}"` : ''}>${esc(b.label)}</span>`
  ).join('')}</div>`;
}
window.renderPartyUserBadgesHtml = renderPartyUserBadgesHtml;

function renderSeatTile(rm, idx) {
  const seats = rm.seats || {};
  const s = seats[String(idx)];
  const isOwnerSideSlot = Number(idx) === 9;
  const micEligible = isMicSeatIndex(idx, rm);
  const isPartnerSlot = Number(idx) === 1 && Boolean(rm.partnerSeat);
  const roleTag = isOwnerSideSlot
    ? '⭐ Side Mic'
    : (isPartnerSlot ? '💞 Partner' : (micEligible ? `Mic #${idx + 1}` : 'Listener'));
  const isLocked = Array.isArray(rm.lockedSeats) && rm.lockedSeats.includes(Number(idx));
  const rules = PRR();

  // Seat 0: ALWAYS show the Owner's own profile frame, transparent DP, badges & transparent speaking wave ring
  if (Number(idx) === 0) {
    const ownerInfo = rules && typeof rules.getRoomOwnerDisplayInfo === 'function'
      ? rules.getRoomOwnerDisplayInfo(rm, Date.now(), rules.DEFAULT_STALE_MS)
      : {
          uid: getEffectiveOwnerUid(rm),
          name: getEffectiveOwnerName(rm),
          avatar: (s && s.avatar) || rm.ownerAvatar || 'av_b1',
          frame: (s && s.frame) || rm.ownerFrame || 'none',
          online: Boolean(s),
          seated: Boolean(s)
        };
    const ownerProfile = resolvePartyUserProfile(
      { ...(s || {}), uid: ownerInfo.uid, name: ownerInfo.name, avatar: ownerInfo.avatar, frame: ownerInfo.frame },
      { fallbackName: ownerInfo.name, fallbackAvatar: ownerInfo.avatar, fallbackFrame: ownerInfo.frame }
    );
    const isOccupiedByOwner = Boolean(s && (!ownerInfo.uid || s.uid === ownerInfo.uid));
    const isMeOwner = Boolean(ownerInfo.uid && ownerInfo.uid === uid);
    const ownerSpeaking = Boolean(isOccupiedByOwner && !s.muted);
    const ownerVoiceActive = ownerSpeaking && PartyWebRtcMesh && typeof PartyWebRtcMesh.isUserVoiceActive === 'function' && PartyWebRtcMesh.isUserVoiceActive(ownerInfo.uid);
    const ownerSeatRx = ownerInfo.uid ? activeSeatReactions.get(ownerInfo.uid) : null;
    const ownerRxHtml = seatReactionHtml(ownerSeatRx);
    const statusText = ownerInfo.online ? 'Online' : 'Offline';
    const statusCls = ownerInfo.online ? 'online' : 'offline';
    const dataAttrs = isOccupiedByOwner
      ? `data-seat-idx="0" data-seat-uid="${esc(s.uid)}" data-owner-uid="${esc(ownerInfo.uid)}" data-user-frame="${esc(ownerProfile.frame)}"`
      : `data-sit="0" data-owner-uid="${esc(ownerInfo.uid)}" data-user-frame="${esc(ownerProfile.frame)}"`;
    const dotHtml = isOccupiedByOwner
      ? `<span class="pfs-mic-dot ${s.muted ? 'muted' : 'live'}">${s.muted ? '🔇' : '🎙️'}</span>`
      : `<span class="pfs-owner-presence-dot ${statusCls}" title="${statusText}" aria-hidden="true"></span>`;

    const ownerRoleFrameCls = ownerProfile.hasCustomFrame
      ? `pfs-user-framed ${ownerInfo.online ? 'online' : 'offline'}`
      : (ownerInfo.online ? 'pfs-frame-owner online' : 'pfs-frame-owner offline');
    const ownerWavesHtml = ownerSpeaking
      ? `<span class="pfs-voice-waves" data-testid="vr-voice-wave-0" aria-hidden="true"><i class="pfs-vw w1"></i><i class="pfs-vw w2"></i></span>`
      : '';

    return `<div class="pfs-seat-wrap compact is-owner-wrap">
      <button type="button" class="pfs-seat ${isOccupiedByOwner ? 'occupied' : 'owner-away'} compact is-owner-slot ${ownerInfo.online ? 'is-owner-online' : 'is-owner-offline'} ${ownerSpeaking ? 'is-speaking' : ''} ${ownerVoiceActive ? 'is-voice-active' : ''} ${ownerProfile.hasCustomFrame ? 'has-user-frame' : ''} ${isMeOwner ? 'is-me' : ''}" ${dataAttrs} data-testid="vr-seat-0" aria-label="Room Owner ${esc(ownerProfile.name)} (${statusText})">
        <div class="pfs-seat-ring owner-clean-ring ${ownerRoleFrameCls}">
          ${ownerWavesHtml}
          ${av(ownerProfile.userForAvatar, 46)}
          ${ownerRxHtml}
          ${dotHtml}
        </div>
        <div class="pfs-seat-name">${esc(ownerProfile.name)}${typeof renderUserCharmBadge === 'function' ? renderUserCharmBadge(ownerProfile.userForAvatar, 14) : ''}</div>
        <div class="pfs-seat-meta owner-meta-row">
          <span class="pfs-owner-tag" data-testid="vr-owner-badge">OWNER</span>
          <span class="pfs-owner-status ${statusCls}" data-testid="vr-owner-status">${statusText}</span>
        </div>
        ${renderPartyUserBadgesHtml(ownerProfile.badges)}
      </button>
    </div>`;
  }

  // Defensive invariant: Guest seats (1..8, 9) NEVER render the Room Owner (prevents duplicate OWNER clone)
  const occ = s && !isSingleOwner(rm, s.uid) ? s : null;
  if (!occ) {
    return `<div class="pfs-seat-wrap compact ${isOwnerSideSlot ? 'is-owner-side-wrap' : ''}">
      <button type="button" class="pfs-seat empty compact ${isLocked ? 'is-locked' : ''} ${isPartnerSlot ? 'is-partner' : ''} ${isOwnerSideSlot ? 'is-owner-side' : ''}" data-sit="${idx}" data-testid="vr-seat-${idx}" aria-label="${isOwnerSideSlot ? 'Owner Side Seat' : `Seat ${idx}`} (${isLocked ? 'Locked' : roleTag})">
        <div class="pfs-seat-ring open-ring ${isOwnerSideSlot ? 'pfs-frame-side-open' : (isPartnerSlot ? 'pfs-frame-partner-open' : '')}"><span>${isLocked ? '🔒' : (isOwnerSideSlot ? '⭐' : (isPartnerSlot ? '💞' : '+'))}</span></div>
        <div class="pfs-seat-name">${isLocked ? 'Closed' : (isOwnerSideSlot ? 'Side Seat' : (isPartnerSlot ? 'Partner' : `Seat ${idx}`))}</div>
        <small class="pfs-seat-role">${isLocked ? 'Locked' : roleTag}</small>
      </button>
    </div>`;
  }

  const guestProfile = resolvePartyUserProfile(occ, {
    fallbackName: occ.name || 'Player',
    fallbackAvatar: occ.avatar || 'av_b1',
    fallbackFrame: occ.frame || 'none'
  });
  const isAdm = isRoomAdmin(rm, occ.uid);
  const isGuard = Array.isArray(rm.guards) && rm.guards.some(g => g && g.uid === occ.uid);
  const speaking = micEligible && !occ.muted;
  const voiceActive = speaking && PartyWebRtcMesh && typeof PartyWebRtcMesh.isUserVoiceActive === 'function' && PartyWebRtcMesh.isUserVoiceActive(occ.uid);
  const seatRx = activeSeatReactions.get(occ.uid);
  const rxHtml = seatReactionHtml(seatRx);
  const pkScore = rm.pkSession && rm.pkSession.status === 'active' && rm.pkSession.seatScores && rm.pkSession.seatScores[occ.uid]
    ? Number(rm.pkSession.seatScores[occ.uid].score || 0)
    : 0;
  const pkTier = pkScore > 0 && window.PartyRoomExtrasRules
    ? window.PartyRoomExtrasRules.getMicOutfitTier(pkScore)
    : null;

  const roleFrameCls = guestProfile.hasCustomFrame
    ? 'pfs-user-framed'
    : (isAdm
      ? 'pfs-frame-admin'
      : (isOwnerSideSlot
        ? 'pfs-frame-side'
        : (isPartnerSlot
          ? 'pfs-frame-partner'
          : (micEligible ? 'pfs-frame-mic' : 'pfs-frame-listener'))));
  const wavesHtml = speaking
    ? `<span class="pfs-voice-waves" data-testid="vr-voice-wave-${idx}" aria-hidden="true"><i class="pfs-vw w1"></i><i class="pfs-vw w2"></i></span>`
    : '';

  return `<div class="pfs-seat-wrap compact ${isOwnerSideSlot ? 'is-owner-side-wrap' : ''}">
    <button type="button" class="pfs-seat occupied compact ${speaking ? 'is-speaking' : ''} ${voiceActive ? 'is-voice-active' : ''} ${guestProfile.hasCustomFrame ? 'has-user-frame' : ''} ${occ.uid === uid ? 'is-me' : ''} ${isPartnerSlot ? 'is-partner' : ''} ${isOwnerSideSlot ? 'is-owner-side' : ''}" data-seat-idx="${idx}" data-seat-uid="${esc(occ.uid)}" data-user-frame="${esc(guestProfile.frame)}" data-testid="vr-seat-${idx}" title="${occ.uid === uid ? 'Tap seat to mute or leave seat' : esc(guestProfile.name)}">
      <div class="pfs-seat-ring ${roleFrameCls}" ${pkTier && pkTier.minScore > 0 && !guestProfile.hasCustomFrame ? `style="border-color:${pkTier.color}"` : ''}>
        ${wavesHtml}
        ${av(guestProfile.userForAvatar, 46)}
        ${rxHtml}
        <span class="pfs-mic-dot ${!micEligible ? 'muted' : (occ.muted ? 'muted' : 'live')}">${!micEligible ? '👂' : (occ.muted ? '🔇' : '🎙️')}</span>
      </div>
      <div class="pfs-seat-name">${esc(guestProfile.name)}${typeof renderUserCharmBadge === 'function' ? renderUserCharmBadge(guestProfile.userForAvatar, 14) : ''}</div>
      <div class="pfs-seat-meta">
        ${isAdm
          ? '<span class="pfs-role-chip admin" data-testid="vr-admin-badge">ADMIN</span>'
          : (pkTier && pkTier.badge
            ? `<span class="pfs-role-chip pk">${esc(pkTier.badge)}</span>`
            : (isGuard
              ? '<span class="pfs-role-chip guard">⚔️ GUARD</span>'
              : `<span class="pfs-role-chip ${isOwnerSideSlot ? 'side' : (micEligible ? 'mic' : 'listener')}" data-testid="vr-seat-role-${idx}">${roleTag}</span>`))}
      </div>
      ${renderPartyUserBadgesHtml(guestProfile.badges)}
    </button>
  </div>`;
}

const ROOM_THEME_PREF_KEY = 'sg_room_theme_pref_v50';

function getEffectiveRoomTheme(rm) {
  const rules = PRR();
  const norm = (v) => (rules && typeof rules.normalizeRoomTheme === 'function' ? rules.normalizeRoomTheme(v) : (v || 'default'));
  let personal = '';
  try { personal = localStorage.getItem(ROOM_THEME_PREF_KEY) || ''; } catch {}
  if (personal) return norm(personal);
  if (rm && rm.roomTheme) return norm(rm.roomTheme);
  return 'default';
}
window.getEffectiveRoomTheme = getEffectiveRoomTheme;

function resolvePartyRoomBackdrop(rm, themeOverride) {
  const rules = PRR();
  const themeId = themeOverride || getEffectiveRoomTheme(rm);
  const lvInfo = rules && typeof rules.computeRoomLevel === 'function'
    ? rules.computeRoomLevel(rm && rm.roomXp)
    : { level: 1 };
  const bgList = Object.values(PARTY_BG_META);
  const unlockedBgs = bgList.filter(b => Number(b.minLevel || 1) <= Number(lvInfo.level || 1));
  const fallbackBg = unlockedBgs.length ? unlockedBgs[unlockedBgs.length - 1] : PARTY_BG_META.club;
  const effId = rm ? getRoomEffectiveBgId(rm) : 'club';
  const chosenBg = (rm && effId && PARTY_BG_META[effId] && Number(PARTY_BG_META[effId].minLevel || 1) <= Number(lvInfo.level || 1))
    ? PARTY_BG_META[effId]
    : fallbackBg;
  const effectiveRm = rm ? { ...rm, background: chosenBg.id } : rm;
  // Shop / developer-added wallpapers carry their own CSS (they are not in PartyRoomRules list)
  const baseCss = (chosenBg.specialShop || chosenBg.devAsset)
    ? chosenBg.css
    : (rules && typeof rules.resolveRoomBackdropCss === 'function'
      ? rules.resolveRoomBackdropCss(effectiveRm, themeId)
      : chosenBg.css);
  const modeStages = window.PartyModeStages || null;
  if (rm && rm.background === 'custom' && rm.customBackgroundUrl) {
    return baseCss;
  }
  return modeStages && typeof modeStages.getModeBackdropOverride === 'function'
    ? modeStages.getModeBackdropOverride(rm, baseCss, themeId)
    : baseCss;
}

/**
 * Lag-free in-place room theme switcher (Default / Dark / Light / Gradient):
 * Updates #partyFsRoot data-room-theme & backdrop CSS immediately with zero full-room re-render.
 */
function applyRoomThemeInPlace(rm, themeId, opts) {
  const rules = PRR();
  const nextTheme = rules && typeof rules.normalizeRoomTheme === 'function'
    ? rules.normalizeRoomTheme(themeId)
    : (['default', 'dark', 'light', 'gradient'].includes(String(themeId || '').toLowerCase()) ? String(themeId).toLowerCase() : 'default');
  try { localStorage.setItem(ROOM_THEME_PREF_KEY, nextTheme); } catch {}

  const live = rm ? (partyRooms.find(r => r && r.id === rm.id) || rm) : null;
  const o = opts || {};
  const canPersistRoom = Boolean(live && typeof canModerateRoom === 'function' && canModerateRoom(live));
  if (live && canPersistRoom && o.persistRoom !== false) {
    live.roomTheme = nextTheme;
    live.updatedAt = Date.now();
    if (live.isOwnedRoom && typeof syncOwnedRoomProfileSnapshot === 'function') {
      syncOwnedRoomProfileSnapshot(live);
    }
    persistPartyRoom(live, { silentRender: true });
  }

  const root = document.getElementById('partyFsRoot');
  if (root && (!live || activePartyRoomId === live.id)) {
    root.dataset.roomTheme = nextTheme;
    const nextBgCss = resolvePartyRoomBackdrop(live || { background: 'club', roomTheme: nextTheme }, nextTheme);
    root.style.background = nextBgCss;
    root.dataset.lastBackdrop = nextBgCss;
  }
  return { ok: true, theme: nextTheme, savedToRoom: canPersistRoom };
}
window.applyRoomThemeInPlace = applyRoomThemeInPlace;

/**
 * Lag-free in-place room background switcher:
 * Directly updates #partyFsRoot background CSS without re-rendering seats, video, audio, or chat!
 */
function applyRoomBackgroundInPlace(rm, bgId, customUrl) {
  if (!rm) return { ok: false, error: 'Room not active' };
  if (!assertRoomPerm(rm, 'edit_settings')) return { ok: false, error: 'Permission denied' };
  const rules = PRR();
  const live = partyRooms.find(r => r && r.id === rm.id) || rm;
  const targetId = PARTY_BG_META[bgId] ? bgId : 'club';
  if (rules && typeof rules.canSelectRoomBackground === 'function') {
    const gate = rules.canSelectRoomBackground(live, targetId);
    if (!gate.allowed) {
      if (typeof toast === 'function') toast(`🔒 ${gate.reason}`);
      return { ok: false, error: gate.reason };
    }
  }
  if (targetId === 'custom') {
    const cleanUrl = rules && typeof rules.sanitizeCustomBackgroundUrl === 'function'
      ? rules.sanitizeCustomBackgroundUrl(customUrl != null ? customUrl : live.customBackgroundUrl)
      : '';
    if (customUrl != null && String(customUrl).trim() && !cleanUrl) {
      if (typeof toast === 'function') toast('Use a valid https:// image URL or upload an image file');
      return { ok: false, error: 'Invalid custom background URL' };
    }
    if (cleanUrl) live.customBackgroundUrl = cleanUrl;
  }
  live.background = targetId;
  live.updatedAt = Date.now();
  const root = document.getElementById('partyFsRoot');
  if (root && activePartyRoomId === live.id) {
    const nextBgCss = resolvePartyRoomBackdrop(live, getEffectiveRoomTheme(live));
    root.style.background = nextBgCss;
    root.dataset.lastBackdrop = nextBgCss;
    root.dataset.bgId = targetId;
  }
  if (live.isOwnedRoom && typeof syncOwnedRoomProfileSnapshot === 'function') {
    syncOwnedRoomProfileSnapshot(live);
  }
  persistPartyRoom(live, { silentRender: true });
  return { ok: true, background: targetId, name: (PARTY_BG_META[targetId] && PARTY_BG_META[targetId].name) || targetId };
}
window.applyRoomBackgroundInPlace = applyRoomBackgroundInPlace;

function renderFullScreenPartyRoom() {
  const root = document.getElementById('partyFsRoot');
  if (!root || !activePartyRoomId) return;
  const rm = partyRooms.find(r => r && r.id === activePartyRoomId && r.status !== 'closed');
  if (!rm) { closePartyRoom({ skipLeavePersist: true }); return; }

  const modeMeta = PARTY_MODES_META[rm.mode] || PARTY_MODES_META.normal;
  const mySeatKey = findUserSeatKeyInRoom(rm, uid);
  const mySeat = mySeatKey != null ? rm.seats[mySeatKey] : null;
  const canSpeak = mySeatKey != null && isMicSeatIndex(Number(mySeatKey));
  const rules = PRR();
  const extras = window.PartyRoomExtras || null;
  const activeCount = rules
    ? rules.getOrderedActiveMembers(rm, Date.now(), rules.DEFAULT_STALE_MS).length
    : Object.keys(rm.seats || {}).length;

  const modeStages = window.PartyModeStages || null;
  const activeRoomTheme = getEffectiveRoomTheme(rm);
  if (root.dataset.roomTheme !== activeRoomTheme) {
    root.dataset.roomTheme = activeRoomTheme;
  }
  const nextBackdrop = resolvePartyRoomBackdrop(rm, activeRoomTheme);
  const effBgId = getRoomEffectiveBgId(rm);
  if (root.dataset.lastBackdrop !== nextBackdrop) {
    root.dataset.lastBackdrop = nextBackdrop;
    root.dataset.bgId = effBgId;
    root.style.background = nextBackdrop;
  }
  const bgLayer = root.querySelector('#pfsRoyalBgLayer');
  if (bgLayer && root.dataset.lastBgArtId !== effBgId) {
    root.dataset.lastBgArtId = effBgId;
    bgLayer.innerHTML = renderRoyalBackgroundSvg(effBgId);
  }

  // Mount shell once per room so chat/seat/mic updates NEVER destroy or reload the live video player!
  if (root.dataset.mountedRoomId !== rm.id || !root.querySelector('#pfsVideoSlot')) {
    root.dataset.mountedRoomId = rm.id;
    root.dataset.lastBgArtId = '';
    root.innerHTML = `
      <div class="pfs-shell pfs-v14" id="pfsShellRoot">
        <div id="pfsRoyalBgLayer" aria-hidden="true"></div>
        <div class="pfs-fx-layer" id="pfsFxLayer" data-testid="vr-fx-layer" aria-live="polite"></div>
        <div class="pfs-rx-ticker pfs-rx-ticker-overlay" id="pfsRxTicker" data-testid="vr-reaction-ticker" hidden></div>
        <header class="pfs-top-v14" id="pfsHdrSlot"></header>
        <div class="pfs-subbar" id="pfsSubbarSlot"></div>
        <div class="pfs-main-scroll">
          <div class="pfs-video-slot" id="pfsVideoSlot"></div>
          <div class="pfs-audio-slot" id="pfsAudioSlot"></div>
          <div class="pfs-pk-slot" id="pfsPkSlot"></div>
          <div class="pfs-stage" id="pfsStageSlot"></div>
          <div class="pfs-rules-slot" id="pfsRulesSlot"></div>
          <div class="pfs-chat-feed" id="pfsChatFeed" data-testid="vr-chat-feed"></div>
        </div>
        <div class="pfs-mic-bar state-listener" id="pfsMicStatusBar" data-testid="vr-mic-status-bar" data-mic-state="listener" role="status" aria-live="polite"></div>
        <div class="pfs-dock pfs-dock-v14" id="pfsDockSlot" data-testid="vr-bottom-dock">
          <button type="button" class="pfs-dock-ico ${partySpeakerOn ? 'on' : 'off'}" id="pfsSpkBtn" data-pfs-act="toggle-speaker" aria-label="Toggle Speaker">${partySpeakerOn ? '🔊' : '🔈'}</button>
          <button type="button" class="pfs-dock-ico ${canSpeak ? (mySeat.muted ? 'muted' : 'live') : 'listener'}" id="pfsMicBtn" data-pfs-act="toggle-mic" aria-label="Toggle Microphone">${!canSpeak ? '👂' : (mySeat.muted ? '🔇' : '🎙️')}</button>
          <input id="pfsChatIn" maxlength="160" placeholder="Message..." aria-label="Room chat message" autocomplete="off">
          <button type="button" class="pfs-dock-send" data-pfs-act="send-chat" data-testid="vr-chat-send" aria-label="Send message">➤</button>
          <button type="button" class="pfs-dock-ico emoji" data-pfs-act="toggle-emoji-dock" data-testid="vr-dock-emoji-btn" title="Emoji Reactions" aria-label="Toggle Emoji Reactions">😊</button>
          <button type="button" class="pfs-dock-ico gift" data-pfs-act="open-gift" data-testid="vr-dock-gift-btn" title="Send Gift" aria-label="Send Gift">🎁</button>
          <button type="button" class="pfs-dock-ico box" data-pfs-act="open-daily-tasks" data-testid="vr-dock-daily-btn" title="Daily Task Treasure Boxes" aria-label="Daily Task Treasure Boxes">🧰<span class="pfs-dock-badge" data-daily-badge hidden></span></button>
          <button type="button" class="pfs-dock-ico more" data-pfs-act="open-room-menu" data-testid="vr-dock-more-btn" title="Room Mode &amp; Function Menu" aria-label="More Room Controls">⋯</button>
        </div>
        <div class="pfs-react-dock rx-sheet" id="pfsReactDock" data-testid="vr-react-dock" hidden>
          ${PARTY_REACTIONS.map(em => `<button type="button" class="pfs-react-btn cx-btn" data-react="${em}" aria-label="React ${esc(PARTY_REACTION_LABELS[em] || em)}"><span class="rx-ico">${reactionGlyphHtml(em)}</span><span class="rx-lbl">${esc(PARTY_REACTION_LABELS[em] || '')}</span></button>`).join('')}
        </div>
      </div>
    `;
  }

  const hdr = $('#pfsHdrSlot', root);
  if (hdr) {
    const lvInfo = rules && typeof rules.computeRoomLevel === 'function' ? rules.computeRoomLevel(rm.roomXp) : { level: 1 };
    const isBoosted = Number(rm.boostedUntil || 0) > Date.now();
    const cov = PARTY_COVERS[rm.cover] || PARTY_COVERS.cover_tensura;
    const ownerDisplayName = getEffectiveOwnerName(rm);
    const nextHdrHtml = `
      <div class="pfs-hdr-left">
        <button type="button" class="pfs-hdr-btn" data-pfs-act="minimize" data-testid="vr-back-btn" title="Minimize to Floating VR" aria-label="Back to Floating VR">←</button>
        <button type="button" class="pfs-hdr-info-trigger" data-pfs-act="open-room-info" data-testid="vr-hdr-info-btn" aria-label="Open Room Info, Level and Perks">
          <span class="pfs-hdr-cov" style="background:${cov.bg}" aria-hidden="true">${cov.glyph}</span>
          <span class="pfs-hdr-meta">
            <span class="pfs-hdr-title-row">
              <b class="pfs-title">${esc(rm.title)}</b>
              <span class="pfs-lv-pill tabular-nums" data-testid="vr-hdr-level-pill">Lv.${lvInfo.level}</span>
              ${rm.hqAudio ? '<span class="pfs-hd-pill">HD</span>' : ''}
              ${isBoosted ? '<span class="pfs-boost-pill" title="Boosted">BOOST</span>' : ''}
            </span>
            <span class="pfs-hdr-id-row">
              <span class="pfs-id-btn tabular-nums" data-testid="vr-owner-header">ID ${esc(rm.fixedId || rm.shortId)} · ${Math.max(1, activeCount)} online · ${esc(ownerDisplayName)}</span>
            </span>
          </span>
        </button>
      </div>
      <div class="pfs-hdr-right">
        <button type="button" class="pfs-hdr-btn pfs-people-btn" data-pfs-act="open-people" data-testid="vr-hdr-people-btn" title="Who is in the room" aria-label="View room members">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>
          <b class="pfs-people-n tabular-nums">${Math.max(1, activeCount)}</b>
        </button>
        <button type="button" class="pfs-hdr-btn" data-pfs-act="open-create-pk" data-testid="vr-hdr-pk-btn" title="Create PvP / PK" aria-label="Create PvP or PK">PK</button>
        <button type="button" class="pfs-hdr-btn" data-pfs-act="open-invite" data-testid="vr-hdr-invite-btn" title="Invite Friends" aria-label="Invite to Room">+</button>
        <button type="button" class="pfs-hdr-btn ${rm.isOwnedRoom ? 'gold-ring' : ''}" data-pfs-act="open-room-menu" data-testid="vr-hdr-menu-btn" title="Room Mode &amp; Functions" aria-label="Room Menu">⋯</button>
        <button type="button" class="pfs-hdr-btn exit" data-pfs-act="exit-room" data-testid="vr-exit-btn" title="Leave VR Room" aria-label="Leave VR Room">✕</button>
      </div>
    `;
    if (hdr.dataset.lastHtml !== nextHdrHtml) {
      hdr.dataset.lastHtml = nextHdrHtml;
      hdr.innerHTML = nextHdrHtml;
    }
  }

  const subbar = $('#pfsSubbarSlot', root);
  if (subbar) {
    const isVidMode = rm.mode === 'video';
    const nextSubbarHtml = `
      <div class="pfs-subbar-left">
        <button type="button" class="pfs-mode-chip" data-pfs-act="open-room-menu" data-testid="vr-subbar-mode-btn">${esc(modeMeta.name)} · ${esc(rm.tag || 'Friends')} ▾</button>
        ${!isVidMode
          ? `<button type="button" class="pfs-vid-sub-btn add" data-pfs-act="open-add-video" data-testid="vr-subbar-add-video" aria-label="Add YouTube video">+ Video</button>`
          : ''
        }
      </div>
      <div class="pfs-subbar-right">
        <button type="button" class="pfs-vid-sub-btn" data-pfs-act="open-room-bg" data-testid="vr-subbar-bg-btn" aria-label="Room Backgrounds">Theme</button>
        <button type="button" class="pfs-vid-sub-btn wtw" data-pfs-act="open-whos-winner" data-testid="vr-subbar-wtw-btn" aria-label="Play Who's the Winner">Winner</button>
        <button type="button" class="pfs-vid-sub-btn perks" data-pfs-act="open-full-settings" data-testid="vr-hdr-perks-btn" aria-label="Room Settings">Settings</button>
      </div>
    `;
    if (subbar.dataset.lastHtml !== nextSubbarHtml) {
      subbar.dataset.lastHtml = nextSubbarHtml;
      subbar.innerHTML = nextSubbarHtml;
    }
  }

  const shellEl = $('#pfsShellRoot', root);
  if (shellEl && modeStages && typeof modeStages.getModeThemeClass === 'function') {
    const targetCls = modeStages.getModeThemeClass(rm.mode);
    if (shellEl.dataset.modeCls !== targetCls) {
      shellEl.classList.remove('pfs-mode-normal', 'pfs-mode-acquaint', 'pfs-mode-auction', 'pfs-mode-video', 'pfs-mode-games');
      shellEl.classList.add(targetCls);
      shellEl.dataset.modeCls = targetCls;
    }
  }

  const videoSlot = $('#pfsVideoSlot', root);
  if (videoSlot) {
    if (rm.mode === 'video') {
      PartyVideoSync.syncRoom(rm, videoSlot);
    } else if (videoSlot.innerHTML) {
      PartyVideoSync.destroy();
      videoSlot.innerHTML = '';
    }
  }

  const audioSlot = $('#pfsAudioSlot', root);
  if (audioSlot && extras && typeof extras.renderRoomAudioStageBar === 'function') {
    const nextAudioHtml = extras.renderRoomAudioStageBar(rm);
    if (audioSlot.dataset.lastHtml !== nextAudioHtml) {
      audioSlot.dataset.lastHtml = nextAudioHtml;
      audioSlot.innerHTML = nextAudioHtml;
    }
  }

  const pkSlot = $('#pfsPkSlot', root);
  if (pkSlot && extras && typeof extras.renderRoomPkStageBanner === 'function') {
    const nextPkHtml = extras.renderRoomPkStageBanner(rm);
    if (pkSlot.dataset.lastHtml !== nextPkHtml) {
      pkSlot.dataset.lastHtml = nextPkHtml;
      pkSlot.innerHTML = nextPkHtml;
    }
  }

  const stage = $('#pfsStageSlot', root);
  if (stage) {
    if (modeStages && typeof modeStages.renderActiveModeStage === 'function') {
      modeStages.renderActiveModeStage(rm, stage, renderSeatTile);
    } else {
      if (rm.mode === 'video') {
        stage.innerHTML = `
          <div class="pfs-video-seats-2row" data-testid="vr-video-seats-2row">
            ${[0, 1, 2, 3, 4, 5, 6, 7].map(i => renderSeatTile(rm, i)).join('')}
          </div>
        `;
      } else {
        stage.innerHTML = `
          ${rm.ownerSideSeat
            ? `<div class="pfs-owner-pair" data-testid="vr-owner-pair">${renderSeatTile(rm, 0)}${renderSeatTile(rm, 9)}</div>`
            : `<div class="pfs-owner-solo">${renderSeatTile(rm, 0)}</div>`}
          <div class="pfs-seats-4col">
            ${[1, 2, 3, 4, 5, 6, 7, 8].map(i => renderSeatTile(rm, i)).join('')}
          </div>
        `;
      }
    }
  }

  const rulesSlot = $('#pfsRulesSlot', root);
  if (rulesSlot) {
    const canEditRules = canModerateRoom(rm);
    const rulesTxt = rules && typeof rules.normalizeRoomRulesText === 'function'
      ? rules.normalizeRoomRulesText(rm.roomRules)
      : (rm.roomRules || 'Be respectful on mic · Keep chat friendly & spam-free · Follow Room Owner & Admin guidelines.');
    const nextRulesHtml = `
      <div class="pfs-rules-card" data-testid="vr-rules-card">
        <div class="pfs-rules-head">
          <span class="pfs-rules-lbl">Room Rules</span>
          ${canEditRules ? '<button type="button" class="pfs-rules-edit" data-pfs-act="edit-room-rules" data-testid="vr-rules-edit-btn">Edit</button>' : ''}
        </div>
        <p class="pfs-rules-body" data-testid="vr-rules-body">${esc(rulesTxt)}</p>
      </div>
    `;
    if (rulesSlot.dataset.lastHtml !== nextRulesHtml) {
      rulesSlot.dataset.lastHtml = nextRulesHtml;
      rulesSlot.innerHTML = nextRulesHtml;
    }
  }

  renderPartyChatFeedOnly(rm);

  const spkBtn = $('#pfsSpkBtn', root);
  if (spkBtn) {
    spkBtn.className = `pfs-dock-ico ${partySpeakerOn ? 'on' : 'off'}`;
    spkBtn.textContent = partySpeakerOn ? '🔊' : '🔈';
  }
  if (PartyWebRtcMesh && typeof PartyWebRtcMesh.syncMicUiDom === 'function') {
    PartyWebRtcMesh.syncMicUiDom(rm);
  } else {
    const micBtn = $('#pfsMicBtn', root);
    if (micBtn) {
      micBtn.className = `pfs-dock-ico ${canSpeak ? (mySeat.muted ? 'muted' : 'live') : 'listener'}`;
      micBtn.textContent = !canSpeak ? '👂' : (mySeat.muted ? '🔇' : '🎙️');
    }
  }
  if (extras && typeof extras.updateDailyBadgeDom === 'function') {
    extras.updateDailyBadgeDom();
  }
}

function partyTakeSeat(rm, idx) {
  if (!rm) return;
  if (rm.kickedUids && rm.kickedUids.includes(uid) && !isSingleOwner(rm, uid)) {
    return toast('You cannot take a seat in this room');
  }
  const seatNum = Number(idx);
  const key = String(seatNum);
  const rules = PRR();
  if (rules && typeof rules.canUserTakeSeat === 'function') {
    const perm = rules.canUserTakeSeat(rm, uid, seatNum);
    if (!perm.allowed) {
      return toast(perm.reason || 'Cannot take this seat');
    }
  } else {
    const isLocked = Array.isArray(rm.lockedSeats) && rm.lockedSeats.includes(seatNum);
    if (isLocked && !canModerateRoom(rm)) {
      return toast('🔒 This seat is locked by Room Owner / Admin');
    }
    if (seatNum === 0 && !isSingleOwner(rm, uid)) {
      return toast('Seat 0 is only for the Room Owner');
    }
    if (seatNum > 0 && isSingleOwner(rm, uid)) {
      return toast('👑 Room Owner stays in the dedicated Owner slot (Seat 0)');
    }
  }
  if (rm.seats[key] && rm.seats[key].uid !== uid) {
    return toast('Seat already taken');
  }
  const now = Date.now();
  const nextSeats = {};
  Object.keys(rm.seats || {}).forEach(k => {
    if (rm.seats[k] && rm.seats[k].uid !== uid) nextSeats[k] = rm.seats[k];
  });
  const canSpeak = isMicSeatIndex(seatNum, rm);
  const relSnap = getMyRelationshipSnapshot();
  nextSeats[key] = {
    uid,
    name: me.name || 'Player',
    avatar: me.avatar || 'av_b1',
    frame: me.frame || 'none',
    ...relSnap,
    muted: !canSpeak,
    speaking: canSpeak,
    joinedAt: now,
    lastSeen: now,
    connected: true
  };
  rm.seats = normalizePartySeats(nextSeats, rm);
  if (Array.isArray(rm.micOrder) && rm.micOrder.some(x => x && x.uid === uid)) {
    rm.micOrder = rm.micOrder.filter(x => x && x.uid !== uid);
  }
  touchMyMemberInRoom(rm, now);
  if (canSpeak) {
    PartyWebRtcMesh.enableMic(true, { hqAudio: Boolean(rm.hqAudio), fromSeatJoin: true }).then(ok => {
      if (!ok && rm.seats && rm.seats[key] && rm.seats[key].uid === uid) {
        rm.seats[key].muted = true;
        rm.seats[key].speaking = false;
        persistPartyRoom(rm);
      } else if (ok) {
        PartyWebRtcMesh.syncMicPeers(rm);
      }
    });
  } else {
    PartyWebRtcMesh.setMicMuted(true);
  }
  persistPartyRoom(rm, { fullReplace: true });
}

function partyLeaveSeat(rm) {
  if (!rm) return;
  const nextSeats = {};
  Object.keys(rm.seats || {}).forEach(k => {
    if (rm.seats[k] && rm.seats[k].uid !== uid) nextSeats[k] = rm.seats[k];
  });
  rm.seats = normalizePartySeats(nextSeats, rm);
  touchMyMemberInRoom(rm, Date.now());
  PartyWebRtcMesh.setMicMuted(true);
  persistPartyRoom(rm, { fullReplace: true });
}

function openSeatModModal(rm, seatIdx) {
  const s = rm.seats && rm.seats[String(seatIdx)];
  if (!s) return;
  const isMe = s.uid === uid;
  const amOwner = isSingleOwner(rm, uid);
  const amAdmin = canModerateRoom(rm);
  const targetIsOwner = isSingleOwner(rm, s.uid);
  const targetIsAdmin = !targetIsOwner && isRoomAdmin(rm, s.uid);
  const rules = PRR();
  const maxAdmins = (rules && rules.MAX_ROOM_ADMINS) || 3;
  const curAdminCnt = Array.isArray(rm.admins) ? rm.admins.length : 0;

  const seatProf = resolvePartyUserProfile(s, { fallbackName: s.name, fallbackAvatar: s.avatar, fallbackFrame: s.frame });
  const m = modal(`${esc(seatProf.name)}`, `
    <div class="row sas-head is-clickable" id="smProfHead" role="button" tabindex="0" style="gap:10px;margin-bottom:12px" title="Tap to visit ${esc(seatProf.name)}'s profile">
      ${av(seatProf.userForAvatar, 48)}
      <div class="mid">
        <b>${esc(seatProf.name)}</b>
        <small style="color:var(--mu)">${targetIsOwner ? '👑 Room Owner' : (targetIsAdmin ? '🛡️ Room Admin' : (isMicSeatIndex(seatIdx, rm) ? '🎙️ Mic Seat' : '👂 Listener'))} · Tap for Profile ›</small>
        ${renderPartyUserBadgesHtml(seatProf.badges)}
      </div>
    </div>
    <div class="list" style="gap:7px">
      <button type="button" class="btn gold full" id="smProfile" data-testid="sm-view-profile">👤 ${isMe ? 'View My Profile' : 'View Profile'}</button>
      ${isMe ? `<button type="button" class="btn red full" id="smLeave">Leave Seat</button>` : ''}
      ${!isMe && amAdmin && !targetIsOwner ? `
        <button type="button" class="btn ghost full" id="smMute">${s.muted ? 'Unmute Mic' : 'Mute Mic'}</button>
        <button type="button" class="btn red full" id="smKick">Kick From Room</button>
      ` : ''}
      ${!isMe && amOwner && !targetIsOwner ? `
        <button type="button" class="btn gold full" id="smAdmin">${targetIsAdmin ? 'Remove Admin' : `Make Admin (${curAdminCnt}/${maxAdmins})`}</button>
      ` : ''}
      ${!isMe ? `<button type="button" class="btn ok full" id="smGift">Send Gift</button>` : ''}
    </div>
  `);

  const openProfFromMod = () => {
    m.close();
    if (typeof openPublicProfile === 'function') openPublicProfile(s.uid);
  };
  if ($('#smProfile', m)) $('#smProfile', m).onclick = openProfFromMod;
  if ($('#smProfHead', m)) $('#smProfHead', m).onclick = openProfFromMod;
  if ($('#smLeave', m)) $('#smLeave', m).onclick = () => { partyLeaveSeat(rm); m.close(); };
  if ($('#smMute', m)) $('#smMute', m).onclick = () => {
    if (!assertRoomPerm(rm, 'mute_member')) return;
    rm.seats[String(seatIdx)].muted = !rm.seats[String(seatIdx)].muted;
    persistPartyRoom(rm);
    m.close();
  };
  if ($('#smKick', m)) $('#smKick', m).onclick = () => {
    if (!assertRoomPerm(rm, 'kick_member')) return;
    delete rm.seats[String(seatIdx)];
    if (rm.members && rm.members[s.uid]) delete rm.members[s.uid];
    rm.kickedUids = [...new Set([...(rm.kickedUids || []), s.uid])];
    rm.chat = [...(rm.chat || []), { id: 'k_' + Date.now().toString(36), type: 'sys', text: `${s.name} was removed by ${me.name}`, ts: Date.now() }].slice(-45);
    persistPartyRoom(rm, { fullReplace: true });
    m.close();
  };
  if ($('#smAdmin', m)) $('#smAdmin', m).onclick = () => {
    if (!assertRoomPerm(rm, 'manage_admins')) return;
    const res = rules && typeof rules.setRoomAdmin === 'function'
      ? rules.setRoomAdmin(rm, uid, s.uid, !targetIsAdmin)
      : { ok: false, error: 'Unable to update admin' };
    if (!res.ok) return toast(res.error || 'Unable to update admin');
    rm.admins = res.admins;
    if (rm.isOwnedRoom) syncOwnedRoomProfileSnapshot(rm);
    toast(targetIsAdmin ? `${s.name} admin removed` : `🛡️ ${s.name} is now Room Admin (${rm.admins.length}/${maxAdmins})`);
    persistPartyRoom(rm);
    m.close();
  };
  if ($('#smGift', m)) $('#smGift', m).onclick = () => {
    m.close();
    if (typeof openGiftSendModal === 'function') openGiftSendModal(s.uid, { targetName: s.name, inPartyRoom: rm.id });
  };
}

function getRoomPlaylist(rm) {
  const cat = PMC();
  if (cat && typeof cat.getRoomQueue === 'function') return cat.getRoomQueue(rm);
  const raw = Array.isArray(rm && rm.queue) && rm.queue.length ? rm.queue : (Array.isArray(rm && rm.musicQueue) ? rm.musicQueue : []);
  return raw;
}

function getRoomActiveTrack(rm) {
  const q = getRoomPlaylist(rm);
  if (!q.length) return null;
  const cat = PMC();
  const idx = cat && typeof cat.getRoomQueueIndex === 'function'
    ? cat.getRoomQueueIndex(rm, q.length)
    : Math.max(0, Math.min(q.length - 1, Number(rm.queueIndex ?? rm.musicQueueIndex ?? 0) || 0));
  return q[idx] || q[0] || null;
}

function syncActiveTrackToVideoStage(rm, track, chatNote) {
  if (!rm || !track) return;
  const isDirectVideo = track.kind === 'direct_video' && track.videoUrl;
  const hasYtId = Boolean(track.videoId || track.youtubeId);
  const searchFallbackQ = String(track.searchQuery || `${track.title || ''} ${track.artist || ''}`).trim();

  rm.mode = 'video';
  rm.mediaPlayMode = 'video';
  rm.modeUpdatedAt = Date.now();
  rm.videoTitle = track.title || 'Room Video';
  PartyAudioPlayer.stop();

  if (isDirectVideo) {
    PartyVideoSync.broadcastSyncUpdate(rm, {
      kind: 'direct',
      videoId: '',
      videoUrl: track.videoUrl,
      searchQuery: '',
      playing: true,
      seekSec: 0,
      durationSec: Number(track.durationSec || 0)
    }, chatNote || '');
  } else if (hasYtId) {
    PartyVideoSync.broadcastSyncUpdate(rm, {
      kind: 'youtube',
      videoId: track.videoId || track.youtubeId,
      videoUrl: '',
      searchQuery: '',
      playing: true,
      seekSec: 0,
      durationSec: Number(track.durationSec || 0)
    }, chatNote || '');
  } else {
    PartyVideoSync.broadcastSyncUpdate(rm, {
      kind: 'yt_search',
      videoId: '',
      videoUrl: '',
      searchQuery: searchFallbackQ || track.title || 'Trending Song',
      playing: true,
      seekSec: 0,
      durationSec: 0
    }, chatNote || '');
  }
}

function applyPartyMusicPatch(rm, patch, chatNote) {
  if (!rm || !patch) return;
  const cleanPatch = { ...patch };
  delete cleanPatch.activeTrack;
  Object.assign(rm, cleanPatch);
  if (Array.isArray(rm.queue)) rm.musicQueue = rm.queue;
  else if (Array.isArray(rm.musicQueue)) rm.queue = rm.musicQueue;
  if (rm.queueIndex != null) rm.musicQueueIndex = rm.queueIndex;
  else if (rm.musicQueueIndex != null) rm.queueIndex = rm.musicQueueIndex;

  if (chatNote) {
    rm.chat = [...(rm.chat || []), {
      id: 'ms_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 5),
      type: 'sys',
      text: chatNote,
      ts: Date.now()
    }].slice(-45);
  }
  {
    const key = partyMusicKey(rm);
    const sameTrack = Boolean(rm.musicSync && rm.musicSync.key === key);
    stampMusicSync(rm, sameTrack ? currentSharedMusicPos(rm) : 0, Boolean(rm.musicPlaying));
  }
  PartyAudioPlayer.syncFromRoom(rm);
  persistPartyRoom(rm);
}

function applyQueueTrackSelection(rm, patch, chatNote) {
  if (!rm || !patch) return;
  const activeTrack = patch.activeTrack || null;
  const mode = patch.mediaPlayMode || rm.mediaPlayMode || (rm.mode === 'video' ? 'video' : 'audio');
  const cleanPatch = { ...patch, mediaPlayMode: mode };
  delete cleanPatch.activeTrack;
  Object.assign(rm, cleanPatch);
  if (Array.isArray(rm.queue)) rm.musicQueue = rm.queue;
  if (rm.queueIndex != null) rm.musicQueueIndex = rm.queueIndex;

  if (mode === 'video' && activeTrack) {
    syncActiveTrackToVideoStage(rm, activeTrack, chatNote);
  } else {
    if (rm.mode === 'video') {
      rm.mode = 'normal';
      rm.modeUpdatedAt = Date.now();
    }
    applyPartyMusicPatch(rm, {}, chatNote);
  }
}

function addOrPlayRoomTrack(rm, trackInput, opts) {
  const cat = PMC();
  if (!rm || !cat || !trackInput) return null;
  if (!assertRoomPerm(rm, 'control_playlist')) return null;
  const o = opts || {};
  const playNow = Boolean(o.playNow);
  const playMode = o.playMode || rm.mediaPlayMode || (rm.mode === 'video' ? 'video' : 'audio');
  const who = (typeof me !== 'undefined' && me?.name) || 'Player';
  const res = cat.enqueueTrack(rm, trackInput, {
    playNow,
    playMode,
    addedBy: who,
    addedByUid: String(uid || '')
  });
  if (!res || !res.ok) {
    if (typeof toast === 'function') toast(res?.error || 'Unable to add track');
    return null;
  }

  if (res.startedNow) {
    saveMusicRecentItems(cat.recordRecentSong(getMusicRecentItems(), res.activeTrack || res.track));
    applyQueueTrackSelection(
      rm,
      { ...res.patch, mediaPlayMode: playMode },
      `${playMode === 'video' ? '🎬' : '♪'} ${who} started "${res.track.title}"`
    );
    if (playMode !== 'video' && cat.isYtAudioSearchUrl && cat.isYtAudioSearchUrl(rm.musicUrl)) {
      upgradeRoomTrackToFullVideoId(rm, rm.musicTrackId, res.track);
    }
    if (typeof playSfx === 'function') playSfx('tap');
    if (typeof toast === 'function') {
      toast(`${playMode === 'video' ? '🎬 Synced' : '♪ Playing'}: ${res.track.title}`);
    }
  } else {
    applyPartyMusicPatch(
      rm,
      res.patch,
      `➕ ${who} added "${res.track.title}" to room playlist`
    );
    if (typeof playSfx === 'function') playSfx('tap');
    if (typeof toast === 'function') toast(`➕ Added to playlist: ${res.track.title}`);
  }
  return res;
}

function setRoomMediaPlayMode(rm, targetMode) {
  if (!rm) return;
  if (!assertRoomPerm(rm, 'control_playlist')) return;
  const nextMode = targetMode === 'video' ? 'video' : 'audio';
  rm.mediaPlayMode = nextMode;
  const activeTrack = getRoomActiveTrack(rm);

  if (nextMode === 'video') {
    rm.mode = 'video';
    rm.modeUpdatedAt = Date.now();
    PartyAudioPlayer.stop();
    if (activeTrack) {
      syncActiveTrackToVideoStage(rm, activeTrack, `🎬 ${(typeof me !== 'undefined' && me?.name) || 'Player'} switched playlist to Video Mode`);
    } else {
      persistPartyRoom(rm);
    }
    if (typeof toast === 'function') toast('🎬 Switched to VR Video Mode');
  } else {
    if (rm.mode === 'video') {
      rm.mode = 'normal';
      rm.modeUpdatedAt = Date.now();
    }
    PartyVideoSync.destroy();
    if (activeTrack) {
      const rawUrl = String(activeTrack.url || '').trim();
      const isYtLink = /youtube\.com|youtu\.be/i.test(rawUrl);
      rm.musicUrl = (activeTrack.videoId && (!rawUrl || isYtLink))
        ? `yt-audio://${activeTrack.videoId}`
        : (rawUrl || rm.musicUrl);
      rm.musicTitle = activeTrack.title || rm.musicTitle;
      rm.musicArtist = activeTrack.artist || rm.musicArtist;
      rm.musicThumb = activeTrack.thumbnail || rm.musicThumb || '';
      rm.musicTrackId = activeTrack.songId || activeTrack.id || rm.musicTrackId;
      rm.musicPlaying = true;
    }
    PartyAudioPlayer.syncFromRoom(rm);
    persistPartyRoom(rm);
    if (typeof toast === 'function') toast('♪ Switched to Audio Mini-Player Mode');
  }
}

function advanceRoomQueue(rm, opts) {
  const cat = PMC();
  if (!rm || !cat) return null;
  if (!(opts && opts.autoAdvance) && !assertRoomPerm(rm, 'control_playlist')) return null;
  const res = cat.skipNextInQueue(rm);
  if (!res || !res.ok) {
    if (!(opts && opts.silentToast) && typeof toast === 'function') toast('Add at least one track to playlist first');
    return null;
  }
  saveMusicRecentItems(cat.recordRecentSong(getMusicRecentItems(), res.track));
  if (canModerateRoom(rm) || !(opts && opts.autoAdvance)) {
    applyQueueTrackSelection(rm, res.patch);
  } else {
    Object.assign(rm, res.patch);
    PartyAudioPlayer.syncFromRoom(rm);
    renderFullScreenPartyRoom();
  }
  if (!(opts && opts.silentToast) && typeof toast === 'function') toast(`⏭ Next: ${res.track.title}`);
  return res;
}

function previousRoomQueue(rm, opts) {
  const cat = PMC();
  if (!rm || !cat) return null;
  if (!(opts && opts.fromMediaSession) && !assertRoomPerm(rm, 'control_playlist')) return null;
  const skipPrev = typeof cat.skipPrevInQueue === 'function'
    ? cat.skipPrevInQueue
    : (state) => {
        const q = getRoomPlaylist(state);
        if (!q.length) return { ok: false, error: 'Playlist is empty' };
        const curIdx = Number.isFinite(Number(state.queueIndex)) ? Number(state.queueIndex) : 0;
        const prevIdx = (curIdx - 1 + q.length) % q.length;
        return cat.selectQueueIndex({ ...state, queue: q, musicQueue: q }, prevIdx);
      };
  const res = skipPrev(rm);
  if (!res || !res.ok) {
    if (!(opts && opts.silentToast) && typeof toast === 'function') toast('Add at least one track to playlist first');
    return null;
  }
  saveMusicRecentItems(cat.recordRecentSong(getMusicRecentItems(), res.track));
  if (canModerateRoom(rm) || !(opts && opts.fromMediaSession)) {
    applyQueueTrackSelection(rm, res.patch);
  } else {
    Object.assign(rm, res.patch);
    PartyAudioPlayer.syncFromRoom(rm);
    renderFullScreenPartyRoom();
  }
  if (!(opts && opts.silentToast) && typeof toast === 'function') toast(`⏮ Previous: ${res.track.title}`);
  return res;
}

const _failedAudioTrackKeys = new Set();
const _ytAudioLiveFallbackTried = new Set();
const _upgradingFullSongKeys = new Set();
let _activeMusicModalRefreshFn = null;

function upgradeRoomTrackToFullVideoId(rm, targetTrackId, trackMeta) {
  const cat = PMC();
  if (!rm || !cat || typeof cat.resolveFullLengthSongUrl !== 'function') return;
  const key = `${rm.id}:${targetTrackId || (trackMeta && trackMeta.title) || ''}`;
  if (!key || _upgradingFullSongKeys.has(key)) return;
  _upgradingFullSongKeys.add(key);
  cat.resolveFullLengthSongUrl(trackMeta || { title: rm.musicTitle, artist: rm.musicArtist }, { timeoutMs: 3800 }).then((resolved) => {
    _upgradingFullSongKeys.delete(key);
    if (!resolved || !resolved.ok || !resolved.videoId) return;
    const curRm = partyRooms.find(r => r && r.id === rm.id) || rm;
    if (!curRm) return;
    if (Array.isArray(curRm.queue)) {
      curRm.queue = curRm.queue.map(q =>
        (q && (q.songId === targetTrackId || q.id === targetTrackId))
          ? {
              ...q,
              videoId: resolved.videoId,
              youtubeId: resolved.videoId,
              url: resolved.url,
              duration: resolved.duration || q.duration,
              durationSec: resolved.durationSec || q.durationSec,
              thumbnail: q.thumbnail || resolved.thumbnail || ''
            }
          : q
      );
      curRm.musicQueue = curRm.queue;
    }
    if (curRm.musicTrackId === targetTrackId && !(curRm.mode === 'video' && curRm.mediaPlayMode === 'video')) {
      curRm.musicUrl = resolved.url;
      curRm.youtubeId = resolved.videoId;
      if (resolved.duration) curRm.musicDuration = resolved.duration;
      if (resolved.durationSec) curRm.musicDurationSec = resolved.durationSec;
      if (!curRm.musicThumb && resolved.thumbnail) curRm.musicThumb = resolved.thumbnail;
      curRm.musicError = '';
      PartyAudioPlayer.syncFromRoom(curRm);
      if (canModerateRoom(curRm)) persistPartyRoom(curRm);
      if (typeof _activeMusicModalRefreshFn === 'function') _activeMusicModalRefreshFn();
      if (typeof renderFullScreenPartyRoom === 'function') renderFullScreenPartyRoom();
    }
  }).catch(() => {
    _upgradingFullSongKeys.delete(key);
  });
}

function handleRoomTrackEnded(rm, fromMode) {
  if (!rm) return;
  const q = getRoomPlaylist(rm);
  if (q.length <= 1) return;
  const activeMode = rm.mode === 'video' && rm.mediaPlayMode === 'video' ? 'video' : 'audio';
  if (fromMode && fromMode !== activeMode) return;
  advanceRoomQueue(rm, { silentToast: true, autoAdvance: true });
}

function handleAudioPlaybackFailure(rm, errInfo) {
  if (!rm) return;
  if (rm.mode === 'video' && rm.mediaPlayMode === 'video') return;
  const cat = PMC();
  const failedTitle = rm.musicTitle || 'Current track';
  const failedKey = String((errInfo && (errInfo.trackId || errInfo.url)) || rm.musicTrackId || rm.musicUrl || '').trim();

  // If a YouTube audio track is embed-restricted (101/150), resolve an alternate FULL-LENGTH embeddable version (never 30s preview!)
  if (errInfo && errInfo.isYtAudio && failedKey && !_ytAudioLiveFallbackTried.has(failedKey) && cat && typeof cat.resolveFullLengthSongUrl === 'function') {
    _ytAudioLiveFallbackTried.add(failedKey);
    const targetTrackId = rm.musicTrackId || '';
    const excludeIds = errInfo.videoId ? [errInfo.videoId] : [];
    cat.resolveFullLengthSongUrl(
      { title: rm.musicTitle || '', artist: rm.musicArtist || '' },
      { excludeVideoIds: excludeIds, preferVideosFilter: true, timeoutMs: 3800 }
    ).then((altRes) => {
      const curRm = partyRooms.find(r => r && r.id === rm.id) || rm;
      if (!curRm || curRm.musicTrackId !== targetTrackId || (curRm.mode === 'video' && curRm.mediaPlayMode === 'video')) return;
      if (altRes && altRes.ok && altRes.url && altRes.url !== curRm.musicUrl) {
        curRm.musicUrl = altRes.url;
        if (altRes.videoId) curRm.youtubeId = altRes.videoId;
        if (altRes.duration) curRm.musicDuration = altRes.duration;
        if (altRes.durationSec) curRm.musicDurationSec = altRes.durationSec;
        if (!curRm.musicThumb && altRes.thumbnail) curRm.musicThumb = altRes.thumbnail;
        curRm.musicError = '';
        curRm.musicPlaying = true;
        const qIdx = Number.isFinite(Number(curRm.queueIndex)) ? Number(curRm.queueIndex) : 0;
        if (Array.isArray(curRm.queue) && curRm.queue[qIdx]) {
          curRm.queue[qIdx] = {
            ...curRm.queue[qIdx],
            url: altRes.url,
            videoId: altRes.videoId || curRm.queue[qIdx].videoId,
            duration: altRes.duration || curRm.queue[qIdx].duration,
            durationSec: altRes.durationSec || curRm.queue[qIdx].durationSec
          };
          curRm.musicQueue = curRm.queue;
        }
        PartyAudioPlayer.syncFromRoom(curRm);
        if (canModerateRoom(curRm)) persistPartyRoom(curRm);
        if (typeof _activeMusicModalRefreshFn === 'function') _activeMusicModalRefreshFn();
        if (typeof renderFullScreenPartyRoom === 'function') renderFullScreenPartyRoom();
        return;
      }
      handleAudioPlaybackFailure(curRm, { ...errInfo, isYtAudio: false });
    }).catch(() => {
      const curRm = partyRooms.find(r => r && r.id === rm.id) || rm;
      handleAudioPlaybackFailure(curRm, { ...errInfo, isYtAudio: false });
    });
    return;
  }

  if (failedKey) _failedAudioTrackKeys.add(failedKey);

  const q = getRoomPlaylist(rm);
  const canSkip = q.length > 1 && cat && typeof cat.advanceAfterUnplayableTrack === 'function';
  if (canSkip) {
    const nextRes = cat.advanceAfterUnplayableTrack(rm, failedKey, _failedAudioTrackKeys);
    if (nextRes && nextRes.ok && nextRes.track) {
      rm.musicError = '';
      if (canModerateRoom(rm)) {
        applyQueueTrackSelection(rm, nextRes.patch);
      } else {
        Object.assign(rm, nextRes.patch);
        PartyAudioPlayer.syncFromRoom(rm);
      }
      if (typeof toast === 'function') {
        toast(`⚠️ "${failedTitle}" unavailable — skipped to "${nextRes.track.title}"`);
      }
      if (typeof _activeMusicModalRefreshFn === 'function') _activeMusicModalRefreshFn();
      if (typeof renderFullScreenPartyRoom === 'function') renderFullScreenPartyRoom();
      return;
    }
  }

  rm.musicPlaying = false;
  rm.musicError = `"${failedTitle}" couldn't play. Tap Next, search another song, or paste a direct MP3 link.`;
  PartyAudioPlayer.setPlaying(false);
  if (canModerateRoom(rm)) persistPartyRoom(rm);
  if (typeof toast === 'function') {
    toast(`⚠️ "${failedTitle}" unavailable — search another song or paste a direct MP3 link`);
  }
  if (typeof _activeMusicModalRefreshFn === 'function') _activeMusicModalRefreshFn();
  if (typeof renderFullScreenPartyRoom === 'function') renderFullScreenPartyRoom();
}

function orderPartySongById(rm, songId, opts) {
  const cat = PMC();
  if (!rm || !cat) return null;
  if (!assertRoomPerm(rm, 'control_playlist')) return null;
  const o = opts || {};
  const song = cat.findSongById(songId);
  if (!song) {
    if (typeof toast === 'function') toast('Song not found');
    return null;
  }
  const playNow = o.playNow !== false;
  const playMode = o.playMode || rm.mediaPlayMode || 'audio';
  const res = cat.orderSongIntoQueue(rm, songId, {
    playNow,
    playMode,
    addedBy: (typeof me !== 'undefined' && me?.name) || 'Player',
    addedByUid: String(uid || '')
  });
  if (!res || !res.ok) {
    if (typeof toast === 'function') toast(res?.error || 'Unable to load song');
    return null;
  }
  if (res.startedNow) {
    saveMusicRecentItems(cat.recordRecentSong(getMusicRecentItems(), res.track));
    applyQueueTrackSelection(
      rm,
      { ...res.patch, mediaPlayMode: playMode },
      `♪ ${(typeof me !== 'undefined' && me?.name) || 'Player'} ordered "${res.track.title}"`
    );
    if (typeof playSfx === 'function') playSfx('tap');
    if (res.needsLiveResolve && typeof cat.resolveFullLengthSongUrl === 'function') {
      upgradeRoomTrackToFullVideoId(rm, res.track.songId || res.track.id, {
        title: song.title,
        artist: song.artist,
        searchQuery: res.searchQuery || `${song.title} ${song.artist || ''} full song`.trim()
      });
    }
    if (typeof toast === 'function') {
      toast(`♪ Playing: ${res.track.title}`);
    }
  } else {
    applyPartyMusicPatch(
      rm,
      res.patch,
      `➕ ${(typeof me !== 'undefined' && me?.name) || 'Player'} added "${res.track.title}" to playlist`
    );
    if (typeof playSfx === 'function') playSfx('tap');
    if (typeof toast === 'function') toast(`➕ Added to playlist: ${res.track.title}`);
  }
  return res;
}

function orderPartyCustomUrl(rm, rawUrl, customTitle) {
  const cat = PMC();
  if (!rm || !cat) return null;
  if (!assertRoomPerm(rm, 'control_playlist')) return null;
  const res = cat.orderCustomUrlIntoQueue(rm, rawUrl, customTitle, {
    playMode: rm.mediaPlayMode || 'audio',
    addedBy: (typeof me !== 'undefined' && me?.name) || 'Player',
    addedByUid: String(uid || '')
  });
  if (!res || !res.ok) {
    if (typeof toast === 'function') toast(res?.error || 'Enter a valid https:// audio or YouTube URL');
    return null;
  }
  saveMusicRecentItems(cat.recordRecentSong(getMusicRecentItems(), res.track));
  const targetMode = res.track.kind === 'youtube' ? (rm.mediaPlayMode || 'video') : 'audio';
  applyQueueTrackSelection(
    rm,
    { ...res.patch, mediaPlayMode: targetMode },
    `♪ ${(typeof me !== 'undefined' && me?.name) || 'Player'} added "${res.track.title}"`
  );
  if (typeof toast === 'function') toast(`♪ Playing: ${res.track.title}`);
  return res;
}

function skipPartyMusicNext(rm, opts) {
  return advanceRoomQueue(rm, opts);
}

function clearPartyMusicQueue(rm) {
  const cat = PMC();
  if (!rm || !cat) return null;
  if (!assertRoomPerm(rm, 'control_playlist')) return null;
  const res = cat.clearMusicQueue();
  rm.videoSync = {
    kind: 'youtube',
    videoId: '',
    videoUrl: '',
    searchQuery: '',
    playing: false,
    seekSec: 0,
    durationSec: 0,
    playbackRate: 1,
    updatedAt: Date.now(),
    updatedBy: uid || '',
    seq: Number(rm.videoSync?.seq || 0) + 1
  };
  PartyVideoSync.destroy();
  applyPartyMusicPatch(rm, res.patch, `♪ ${(typeof me !== 'undefined' && me?.name) || 'Player'} cleared the room playlist`);
  if (typeof toast === 'function') toast('Room playlist cleared');
  return res;
}

function renderLiveSearchItemsHtml(items, liveRm, queue, attrPrefix) {
  const isPlaying = liveRm.mediaPlayMode === 'video'
    ? Boolean(liveRm.mode === 'video' && liveRm.videoSync?.playing)
    : Boolean(liveRm.musicPlaying && liveRm.musicUrl);
  return items.map((item, idx) => {
    const inQ = queue.some(q =>
      (item.videoId && q.videoId === item.videoId) ||
      (item.id && (q.songId === item.id || q.id === item.id)) ||
      (item.url && q.url === item.url)
    );
    const isNow = Boolean(
      (item.videoId && (liveRm.youtubeId === item.videoId || liveRm.videoSync?.videoId === item.videoId)) ||
      (liveRm.musicTrackId && liveRm.musicTrackId === item.id && isPlaying) ||
      (item.url && liveRm.musicUrl === item.url && isPlaying)
    );
    const isAudioCard = item.kind === 'audio' || item.source === 'itunes' || item.source === 'audius' || item.source === 'catalog';
    const thumbHtml = item.thumbnail
      ? `<img class="pm-res-img" src="${esc(item.thumbnail)}" alt="" loading="lazy" decoding="async" onerror="this.style.display='none'">`
      : `<span class="pm-res-ico" aria-hidden="true">${item.kind === 'yt_search' ? '🔎' : (isAudioCard ? '♪' : '▶')}</span>`;
    const subParts = [item.artist || item.channel || 'Artist'];
    if (item.language && item.language !== 'Music' && item.language !== 'Track') subParts.push(item.language);
    else if (item.album) subParts.push(item.album);
    if (item.kind === 'yt_search') subParts.push('Instant Fallback');
    else if (item.source === 'audius') subParts.push('Full Audio');

    return `
      <div class="pm-res-row ${isNow ? 'active' : ''}" data-testid="${attrPrefix}-search-row">
        <div class="pm-res-thumb ${isAudioCard ? 'audio-art' : ''}">
          ${thumbHtml}
          ${item.duration ? `<span class="pm-res-dur">${esc(item.duration)}</span>` : ''}
        </div>
        <div class="pm-song-info">
          <b class="pm-song-title">${esc(item.title)}</b>
          <small class="pm-song-sub">${esc(subParts.join(' · '))}</small>
        </div>
        <div class="pm-row-acts">
          <button type="button" class="btn sm ghost pm-add-sm" data-${attrPrefix}-add="${idx}" data-testid="${attrPrefix}-result-add" aria-label="Add ${esc(item.title)} to room playlist" title="${inQ ? 'In playlist' : 'Add to playlist'}">${inQ ? '✓' : '+'}</button>
          <button type="button" class="btn sm ${isNow ? 'gold' : 'ok'} pm-playnow-btn" data-${attrPrefix}-playnow="${idx}" data-testid="${attrPrefix}-result-play" aria-label="Play ${esc(item.title)} now">${isNow ? 'Playing' : 'Play'}</button>
        </div>
      </div>
    `;
  }).join('');
}

function isRoomMp3Track(item) {
  return Boolean(item && item.kind === 'audio');
}

function isRoomPlaylistModerator(rm) {
  return Boolean(rm && canModerateRoom(rm));
}

function canRemoveRoomPlaylistTrack(rm, item, actorUid) {
  if (!rm || !item) return false;

  // Preserve the existing owner/admin-only handling for video queue entries.
  if (!isRoomMp3Track(item)) return isRoomPlaylistModerator(rm);

  const who = String(actorUid || uid || '');
  return isRoomPlaylistModerator(rm) ||
    Boolean(who && item.addedByUid && item.addedByUid === who);
}

function resolveQueueAdderProfile(item, rm) {
  const adderUid = String(item && item.addedByUid || '');
  if (!adderUid) return null;

  const roomMember = rm && rm.members && rm.members[adderUid];
  const roomSeat = rm && rm.seats
    ? Object.values(rm.seats).find(seat => seat && seat.uid === adderUid)
    : null;
  const liveUser = adderUid === uid && typeof me !== 'undefined'
    ? me
    : (typeof allUsers === 'function'
        ? allUsers().find(user => user && String(user.uid || '') === adderUid)
        : null);

  return resolvePartyUserProfile({
    ...(roomMember || {}),
    ...(roomSeat || {}),
    ...(liveUser || {}),
    uid: adderUid,
    name: (liveUser && liveUser.name) || (roomMember && roomMember.name) ||
      (roomSeat && roomSeat.name) || item.addedBy || 'Player',
    avatar: (liveUser && liveUser.avatar) || (roomMember && roomMember.avatar) ||
      (roomSeat && roomSeat.avatar) || 'av_b1',
    frame: (liveUser && liveUser.frame) || (roomMember && roomMember.frame) ||
      (roomSeat && roomSeat.frame) || 'none'
  });
}

function renderQueueAdderAvatarHtml(item, rm) {
  const profile = resolveQueueAdderProfile(item, rm);
  if (!profile) {
    return '<span class="pm-q-adder-avatar" aria-hidden="true">♪</span>';
  }
  return `<span class="pm-q-adder-avatar" title="Added by ${esc(profile.name)}">${av(profile.userForAvatar, 28)}</span>`;
}

/* Who may seek (scrub / back / forward) the active MP3: Room Owner, Admin, or the member who
   added that track (rules live in party-queue-rules.js; falls back to Owner/Admin only). */
function canSeekActiveMp3(rm, actorUid) {
  if (!rm) return false;
  const who = String(actorUid || uid || '');
  const pqr = typeof window !== 'undefined' ? window.PartyQueueRules : null;
  if (pqr && typeof pqr.canUserSeekTrack === 'function') {
    return Boolean(pqr.canUserSeekTrack(rm, null, who).allowed);
  }
  return isRoomPlaylistModerator(rm);
}

/* Remove the current user's MP3s, or a single authorized MP3.
   In video mode this only updates queue metadata; it never pauses/destroys video. */
function removeRoomMp3QueueItems(rm, actorUid, itemId) {
  const cat = PMC();
  if (!rm || !cat) return false;

  const who = String(actorUid || uid || '');
  if (!who) return false;

  const queue = cat.getRoomQueue(rm);
  if (!queue.length) return false;

  const isModerator = isRoomPlaylistModerator(rm);
  const oldIndex = cat.getRoomQueueIndex(rm, queue.length);
  const oldActive = queue[oldIndex] || null;

  const shouldRemove = item => {
    if (!isRoomMp3Track(item)) return false;
    if (itemId && item.id !== itemId) return false;
    return isModerator || Boolean(item.addedByUid && item.addedByUid === who);
  };

  const nextQueue = queue.filter(item => !shouldRemove(item));
  if (nextQueue.length === queue.length) return false;

  const videoMode = rm.mediaPlayMode === 'video' && rm.mode === 'video';

  if (videoMode) {
    const activeStillQueued = oldActive && nextQueue.some(item => item.id === oldActive.id);
    const nextIndex = activeStillQueued
      ? nextQueue.findIndex(item => item.id === oldActive.id)
      : Math.min(Math.max(0, oldIndex), Math.max(0, nextQueue.length - 1));

    rm.queue = nextQueue;
    rm.musicQueue = nextQueue;
    rm.queueIndex = nextQueue.length ? nextIndex : -1;
    rm.musicQueueIndex = rm.queueIndex;
    persistPartyRoom(rm, { silentRender: true });
    if (activePartyRoomId === rm.id) renderFullScreenPartyRoom();
    return true;
  }

  if (!nextQueue.length) {
    applyPartyMusicPatch(rm, cat.clearMusicQueue().patch);
    return true;
  }

  const activeStillQueued = oldActive && nextQueue.some(item => item.id === oldActive.id);
  const nextIndex = activeStillQueued
    ? nextQueue.findIndex(item => item.id === oldActive.id)
    : Math.min(Math.max(0, oldIndex), nextQueue.length - 1);

  const selected = cat.selectQueueIndex({
    ...rm,
    queue: nextQueue,
    musicQueue: nextQueue,
    queueIndex: nextIndex,
    musicQueueIndex: nextIndex
  }, nextIndex);

  if (!selected || !selected.ok) return false;

  applyPartyMusicPatch(rm, {
    ...selected.patch,
    musicPlaying: Boolean(rm.musicPlaying)
  });
  return true;
}

function refreshRoomPlaylistModalRows(root) {
  if (!root || !root.isConnected) return;

  const rmId = getCurrentVrRoomId();
  const rm = rmId && partyRooms.find(room => room && room.id === rmId);
  if (!rm) return;

  const queue = getRoomPlaylist(rm);
  const songList = root.querySelector('#pmSongList');
  const playlistList = root.querySelector('#pldList');

  if (songList && songList.querySelector('[data-pm-qplay], [data-pm-qdel]')) {
    songList.innerHTML = queue.length
      ? renderPlaylistRowsHtml(queue, rm, '', 'pm')
      : '<div class="pm-empty">Playlist is empty.</div>';
  }

  if (playlistList && playlistList.querySelector('[data-pld-qplay], [data-pld-qdel]')) {
    playlistList.innerHTML = queue.length
      ? renderPlaylistRowsHtml(queue, rm, '', 'pld')
      : '<div class="pm-empty">Playlist is empty.</div>';
  }
}

/* Capture-phase MP3 queue guards: the existing modal click handlers remain untouched
   for video and all non-queue UI. */
if (typeof document !== 'undefined' && !window.__sgMp3QueuePolicyBound) {
  window.__sgMp3QueuePolicyBound = true;

  document.addEventListener('click', event => {
    const target = event.target;
    if (!target || typeof target.closest !== 'function') return;

    const row = target.closest('[data-pm-qplay], [data-pld-qplay], [data-pm-qdel], [data-pld-qdel]');
    const clearButton = target.closest('#pmClearTopBtn, #pldClearBtn');
    if (!row && !clearButton) return;

    const rmId = getCurrentVrRoomId();
    const rm = rmId && partyRooms.find(room => room && room.id === rmId);
    if (!rm) return;

    // Keep video-mode behavior with its existing playlist permissions.
    if (rm.mediaPlayMode === 'video' && rm.mode === 'video') return;

    if (row && (row.matches('[data-pm-qplay]') || row.matches('[data-pld-qplay]'))) {
      if (!isRoomPlaylistModerator(rm)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (typeof toast === 'function') toast('Only Room Owner or Admin can play a playlist track');
      }
      return;
    }

    if (row && (row.matches('[data-pm-qdel]') || row.matches('[data-pld-qdel]'))) {
      const cat = PMC();
      const index = Number(row.dataset.pmQdel ?? row.dataset.pldQdel);
      const item = cat && getRoomPlaylist(rm)[index];
      if (!item || !isRoomMp3Track(item)) return;

      if (!canRemoveRoomPlaylistTrack(rm, item, uid)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (typeof toast === 'function') toast('You can only remove MP3 tracks you added');
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();
      removeRoomMp3QueueItems(rm, uid, item.id);
      refreshRoomPlaylistModalRows(row.closest('.modal, [role="dialog"]') || document);
      return;
    }

    if (clearButton) {
      if (isRoomPlaylistModerator(rm)) return;

      event.preventDefault();
      event.stopImmediatePropagation();

      const removed = removeRoomMp3QueueItems(rm, uid);
      if (!removed && typeof toast === 'function') {
        toast('You have no MP3 tracks in this playlist');
      }
      refreshRoomPlaylistModalRows(clearButton.closest('.modal, [role="dialog"]') || document);
    }
  }, true);

  const lockMp3MediaSessionSeek = () => {
    if (!navigator || !navigator.mediaSession ||
        typeof navigator.mediaSession.setActionHandler !== 'function') return;
    {
      const lockRmId = getCurrentVrRoomId();
      const lockRm = lockRmId && partyRooms.find(room => room && room.id === lockRmId);
      if (lockRm && canSeekActiveMp3(lockRm)) return; // adder / admin / owner keep lock-screen seek
    }
    ['seekbackward', 'seekforward', 'seekto'].forEach(action => {
      try { navigator.mediaSession.setActionHandler(action, null); } catch {}
    });
  };

  const bgAudio = typeof document !== 'undefined'
    ? document.getElementById('bgAudioPlayer')
    : null;

  if (bgAudio) {
    bgAudio.addEventListener('play', lockMp3MediaSessionSeek);
    bgAudio.addEventListener('playing', lockMp3MediaSessionSeek);
  }

  document.addEventListener('input', event => {
    const scrub = event.target && event.target.closest
      ? event.target.closest('[data-audio-scrub]')
      : null;
    if (!scrub) return;

    const rmId = getCurrentVrRoomId();
    const rm = rmId && partyRooms.find(room => room && room.id === rmId);
    if (!rm || (rm.mediaPlayMode === 'video' && rm.mode === 'video')) return;
    if (canSeekActiveMp3(rm)) return; // allowed: adder / Admin / Owner

    event.preventDefault();
    event.stopImmediatePropagation();
    if (typeof toast === 'function' && event.type === 'change') toast('You can only seek songs you added');
    const progress = PartyAudioPlayer.getProgress();
    scrub.value = String(Math.floor(progress.currentSec || 0));
  }, true);

  document.addEventListener('change', event => {
    const scrub = event.target && event.target.closest
      ? event.target.closest('[data-audio-scrub]')
      : null;
    if (!scrub) return;

    const rmId = getCurrentVrRoomId();
    const rm = rmId && partyRooms.find(room => room && room.id === rmId);
    if (!rm || (rm.mediaPlayMode === 'video' && rm.mode === 'video')) return;
    if (canSeekActiveMp3(rm)) return; // allowed: adder / Admin / Owner

    event.preventDefault();
    event.stopImmediatePropagation();
    if (typeof toast === 'function' && event.type === 'change') toast('You can only seek songs you added');
    const progress = PartyAudioPlayer.getProgress();
    scrub.value = String(Math.floor(progress.currentSec || 0));
  }, true);
}

function renderPlaylistRowsHtml(queue, liveRm, _searchQuery, attrPrefix) {
  if (!queue.length) {
    return `<div class="pm-empty">Temporary room playlist is empty. Search any song above and tap <b>+</b> to queue it!</div>`;
  }

  const activeIdx = Number.isFinite(Number(liveRm.queueIndex))
    ? Number(liveRm.queueIndex)
    : Number(liveRm.musicQueueIndex ?? -1);
  const isPlaying = Boolean(liveRm.musicPlaying || (liveRm.mode === 'video' && liveRm.videoSync?.playing));
  const isModerator = isRoomPlaylistModerator(liveRm);

  return queue.map((item, realIdx) => {
    const isCurrent = realIdx === activeIdx &&
      (Boolean(liveRm.musicUrl) || Boolean(liveRm.youtubeId) || Boolean(liveRm.videoSync?.searchQuery));
    const isAudioItem = isRoomMp3Track(item);
    const canPlay = isModerator;
    const canRemove = isAudioItem
      ? canRemoveRoomPlaylistTrack(liveRm, item, uid)
      : isModerator;

    return `
      <div class="pm-song-row ${isCurrent ? 'active' : ''}" data-testid="${attrPrefix}-ordered-row">
        <span class="pm-q-num">${realIdx + 1}</span>
        ${isAudioItem ? renderQueueAdderAvatarHtml(item, liveRm) : ''}
        ${item.thumbnail ? `<img class="pm-q-thumb ${isAudioItem ? 'sq' : ''}" src="${esc(item.thumbnail)}" alt="" loading="lazy">` : ''}
        <div class="pm-song-info">
          <b class="pm-song-title">${esc(item.title)}</b>
          <small class="pm-song-sub">${esc(item.artist || item.channel || 'Room Media')}${item.addedBy ? ` · Added by ${esc(item.addedBy)}` : ''}${item.duration ? ` · ${esc(item.duration)}` : ''}</small>
        </div>
        <div class="pm-row-acts">
          ${canPlay
            ? `<button type="button" class="btn sm ${isCurrent && isPlaying ? 'gold' : 'ok'} pm-order-btn" data-${attrPrefix}-qplay="${realIdx}" aria-label="Play ${esc(item.title)}">${isCurrent && isPlaying ? 'Playing' : 'Play'}</button>`
            : ''}
          ${canRemove
            ? `<button type="button" class="pm-icon-btn" data-${attrPrefix}-qdel="${realIdx}" aria-label="Remove ${esc(item.title)} from playlist" title="Remove">✕</button>`
            : ''}
        </div>
      </div>
    `;
  }).join('');
}

function openPartyMusicModal(rm, opts) {
  const cat = PMC();
  const o = opts || {};
  const allowedTabs = ['trending', 'favorites', 'recent', 'ordered'];
  let activeTab = allowedTabs.includes(o.initialTab) ? o.initialTab : 'trending';
  let selectedLang = 'All';   // 'All' | 'Hindi' | 'Bangla'
  let searchQuery = '';
  let activeTopicId = '';
  let liveState = { active: false, loading: false, query: '', mode: 'audio', source: '', usedFallback: false, items: [], error: '' };
  let searchSeq = 0;
  let debounceTimer = 0;

  const audioTopics = (cat && Array.isArray(cat.AUDIO_BROWSE_TOPICS))
    ? cat.AUDIO_BROWSE_TOPICS
    : [
        { id: 'hindi_hits', label: 'Hindi Hits', query: 'Arijit Singh Bollywood Hits' },
        { id: 'bangla_hits', label: 'Bangla', query: 'Bangla Song Anupam Roy Arijit' },
        { id: 'punjabi', label: 'Punjabi', query: 'Diljit Dosanjh Karan Aujla' },
        { id: 'english_pop', label: 'English Pop', query: 'The Weeknd Bruno Mars Pop' },
        { id: 'lofi', label: 'Lo-Fi Chill', query: 'Lofi Hindi Chill Beats' }
      ];

  const m = modal('Room Music & Live Search', `
    <div class="pm-shell" data-testid="vr-music-picker">
      <div class="pm-now-bar" id="pmNowBar" data-testid="pm-now-bar"></div>
      <div class="pm-audio-err-strip" id="pmAudioErrStrip" data-testid="pm-audio-err-strip" hidden></div>

      <div class="pm-search-bar">
        <div class="pm-search-wrap">
          <svg class="pm-search-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input id="pmSearchIn" type="search" placeholder="Search any Hindi, Bangla, English song or artist..." aria-label="Search any Hindi, Bangla, English song or artist" data-testid="pm-search-input" autocomplete="off">
          <button type="button" class="pm-search-clr" id="pmSearchClr" aria-label="Clear search" hidden>✕</button>
        </div>
        <button type="button" class="btn ok sm pm-search-go" id="pmLiveSearchBtn" data-testid="pm-live-search-btn">Search</button>
      </div>

      <div class="pm-quick-chips" id="pmQuickChips" role="group" aria-label="Quick live song discovery" data-testid="pm-quick-chips"></div>

      <div class="pm-tabs" role="tablist" aria-label="Music lists" id="pmTabs"></div>
      <div class="pm-lang-row" id="pmLangRow" role="group" aria-label="Language filter" data-testid="pm-lang-row"></div>

      <div class="pm-song-list" id="pmSongList" data-testid="pm-song-list"></div>

      <div class="pm-paste-box" data-testid="pm-paste-box">
        <label class="pm-paste-lbl" for="pmAudioUrl">Paste Direct URL / MP3 or YouTube Link</label>
        <div class="pm-paste-row">
          <input id="pmAudioUrl" type="url" placeholder="https://example.com/song.mp3 or youtu.be/..." value="" data-testid="pm-custom-url" autocomplete="off">
          <button type="button" class="btn ok sm pm-paste-go" id="pmPlayUrl" data-testid="pm-custom-play">Paste &amp; Play</button>
        </div>
      </div>
    </div>
  `, 'pm-sheet-modal');

  function getLiveRoom() {
    return partyRooms.find(r => r && r.id === rm.id) || rm;
  }

  const origClose = typeof m.close === 'function' ? m.close.bind(m) : null;
  m.close = () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    if (_activeMusicModalRefreshFn === renderModalContent) _activeMusicModalRefreshFn = null;
    if (origClose) origClose();
  };
  _activeMusicModalRefreshFn = renderModalContent;

  async function runLiveSearch(rawQ, forceMode) {
    const q = String(rawQ || '').trim();
    if (!q || !cat) return;
    if (debounceTimer) {
      clearTimeout(debounceTimer);
      debounceTimer = 0;
    }
    const liveRm = getLiveRoom();
    const searchMode = forceMode || (liveRm.mediaPlayMode === 'video' ? 'video' : 'audio');
    const seq = ++searchSeq;
    liveState = { active: true, loading: true, query: q, mode: searchMode, source: '', usedFallback: false, items: [], error: '' };
    renderModalContent();

    try {
      if (searchMode === 'video' && typeof cat.searchYouTubeLive === 'function') {
        const res = await cat.searchYouTubeLive(q, { maxResults: 12, timeoutMs: 4200 });
        if (seq !== searchSeq) return;
        liveState = {
          active: true,
          loading: false,
          query: q,
          mode: 'video',
          source: res.source || '',
          usedFallback: Boolean(res.usedFallback),
          items: Array.isArray(res.items) ? res.items : [],
          error: res.ok ? '' : (res.error || 'No results found')
        };
      } else if (typeof cat.searchAudioSongsLive === 'function') {
        const res = await cat.searchAudioSongsLive(q, { maxResults: 15, timeoutMs: 4800 });
        if (seq !== searchSeq) return;
        liveState = {
          active: true,
          loading: false,
          query: q,
          mode: 'audio',
          source: res.source || 'itunes',
          usedFallback: Boolean(res.usedFallback),
          items: Array.isArray(res.items) ? res.items : [],
          error: res.ok ? '' : (res.error || 'No songs found')
        };
      }
    } catch {
      if (seq !== searchSeq) return;
      if (searchMode === 'video' && typeof cat.buildYouTubeSearchFallbackItem === 'function') {
        const fb = cat.buildYouTubeSearchFallbackItem(q);
        liveState = { active: true, loading: false, query: q, mode: 'video', source: 'yt_search_fallback', usedFallback: true, items: fb ? [fb] : [], error: '' };
      } else {
        const localFb = typeof cat.findLocalAudioMatches === 'function' ? cat.findLocalAudioMatches(q, 10) : [];
        liveState = { active: true, loading: false, query: q, mode: 'audio', source: 'catalog_fallback', usedFallback: true, items: localFb, error: '' };
      }
    }
    renderModalContent();
  }

  function renderModalContent() {
    if (!m || !m.isConnected) {
      if (_activeMusicModalRefreshFn === renderModalContent) _activeMusicModalRefreshFn = null;
      return;
    }
    const liveRm = getLiveRoom();
    const queue = getRoomPlaylist(liveRm);
    const favIds = getMusicFavoriteIds();
    const recentItems = getMusicRecentItems();
    const curPlayMode = liveRm.mediaPlayMode === 'video' ? 'video' : 'audio';
    const isPlaying = curPlayMode === 'video'
      ? Boolean(liveRm.mode === 'video' && liveRm.videoSync?.playing)
      : Boolean(liveRm.musicPlaying && liveRm.musicUrl);
    const hasActiveMedia = Boolean(liveRm.musicUrl || liveRm.youtubeId || liveRm.videoSync?.searchQuery || queue.length);
    const activeTrack = getRoomActiveTrack(liveRm);
    const activeThumb = liveRm.musicThumb || (activeTrack && activeTrack.thumbnail) || '';

    const nowBar = $('#pmNowBar', m);
    if (nowBar) {
      const nowTitle = (curPlayMode === 'video' ? liveRm.videoTitle : liveRm.musicTitle) || liveRm.musicTitle || liveRm.videoTitle || (hasActiveMedia ? 'Room Media' : 'No track playing');
      const langPart = liveRm.musicLanguage ? ` · ${liveRm.musicLanguage}` : '';
      const nowSub = hasActiveMedia
        ? `${liveRm.musicArtist || 'Room Playlist'}${langPart} · ${curPlayMode === 'video' ? 'VR Video' : 'Audio'} · ${isPlaying ? 'Playing' : 'Paused'}${queue.length ? ` · ${queue.length} queued` : ''}`
        : 'Search any Hindi, Bangla or English song above to play or queue';
      nowBar.innerHTML = `
        <div class="pm-now-top">
          <div class="pm-now-left">
            <div class="pm-disc ${isPlaying ? 'spin' : ''} ${activeThumb ? 'has-art' : ''}" aria-hidden="true">
              ${activeThumb ? `<img src="${esc(activeThumb)}" alt="" loading="lazy">` : (curPlayMode === 'video' ? '🎬' : '♪')}
            </div>
            <div class="pm-now-meta">
              <b class="pm-now-title" data-testid="pm-now-title">${esc(nowTitle)}</b>
              <small class="pm-now-sub">${esc(nowSub)}</small>
            </div>
          </div>
          <div class="pm-mode-toggle" role="group" aria-label="Playback mode" data-testid="pm-mode-toggle">
            <button type="button" class="pm-mode-btn ${curPlayMode === 'video' ? 'on' : ''}" data-pm-mode="video" data-testid="pm-mode-video" aria-pressed="${curPlayMode === 'video' ? 'true' : 'false'}">🎬 Video</button>
            <button type="button" class="pm-mode-btn ${curPlayMode === 'audio' ? 'on' : ''}" data-pm-mode="audio" data-testid="pm-mode-audio" aria-pressed="${curPlayMode === 'audio' ? 'true' : 'false'}">♪ Audio</button>
          </div>
        </div>
        <div class="pm-now-acts">
          <button type="button" class="btn sm ${isPlaying ? 'gold' : 'ok'}" id="pmToggle" data-testid="pm-play-pause" ${!hasActiveMedia ? 'disabled' : ''}>${isPlaying ? 'Pause' : 'Play'}</button>
          <button type="button" class="btn sm ghost" id="pmSkipBtn" data-testid="pm-skip-next" ${queue.length < 1 ? 'disabled' : ''}>Next ⏭</button>
          <button type="button" class="btn sm red" id="pmClearTopBtn" data-testid="pm-clear-list" ${queue.length < 1 && !hasActiveMedia ? 'disabled' : ''}>Clear List</button>
        </div>
      `;
    }

    const errStrip = $('#pmAudioErrStrip', m);
    if (errStrip) {
      if (liveRm.musicError) {
        errStrip.hidden = false;
        errStrip.innerHTML = `
          <span class="pm-err-txt">⚠️ ${esc(liveRm.musicError)}</span>
          <div class="pm-err-acts">
            ${queue.length > 1 ? `<button type="button" class="btn sm ghost" id="pmErrNextBtn" data-testid="pm-err-next">Next ⏭</button>` : ''}
            <button type="button" class="btn sm ok" id="pmErrPasteBtn" data-testid="pm-err-paste">Paste Link</button>
          </div>
        `;
      } else {
        errStrip.hidden = true;
        errStrip.innerHTML = '';
      }
    }

    const chipsEl = $('#pmQuickChips', m);
    if (chipsEl) {
      chipsEl.hidden = curPlayMode === 'video';
      if (!chipsEl.hidden) {
        chipsEl.innerHTML = audioTopics.map(tp => {
          const isOn = liveState.active && activeTopicId === tp.id;
          return `<button type="button" class="pm-quick-chip ${isOn ? 'on' : ''}" data-pm-topic="${esc(tp.id)}" data-testid="pm-topic-${esc(tp.id)}">${esc(tp.label)}</button>`;
        }).join('');
      }
    }

    const tabsEl = $('#pmTabs', m);
    if (tabsEl) {
      const tabDefs = [
        { id: 'trending', label: 'Trending' },
        { id: 'favorites', label: favIds.length ? `Favorites (${favIds.length})` : 'Favorites' },
        { id: 'recent', label: recentItems.length ? `Recent (${recentItems.length})` : 'Recent' },
        { id: 'ordered', label: `Playlist (${queue.length})` }
      ];
      tabsEl.innerHTML = tabDefs.map(t => `
        <button type="button" role="tab" aria-selected="${!liveState.active && activeTab === t.id ? 'true' : 'false'}" class="pm-tab ${!liveState.active && activeTab === t.id ? 'on' : ''}" data-pm-tab="${t.id}" data-testid="pm-tab-${t.id}">${esc(t.label)}</button>
      `).join('');
    }

    const langRow = $('#pmLangRow', m);
    if (langRow) {
      langRow.hidden = liveState.active || activeTab === 'ordered';
      if (!langRow.hidden) {
        const counts = (cat && typeof cat.getLanguageCounts === 'function')
          ? cat.getLanguageCounts()
          : { all: PARTY_MUSIC_TRACKS.length, hindi: 0, bangla: 0 };
        const langDefs = [
          { id: 'All', label: `All (${counts.all})`, testId: 'pm-lang-all' },
          { id: 'Hindi', label: `Hindi (${counts.hindi})`, testId: 'pm-lang-hindi' },
          { id: 'Bangla', label: `Bangla (${counts.bangla})`, testId: 'pm-lang-bangla' }
        ];
        langRow.innerHTML = langDefs.map(l => `
          <button type="button" aria-pressed="${selectedLang === l.id ? 'true' : 'false'}" class="pm-lang-btn ${selectedLang === l.id ? 'on' : ''}" data-pm-lang="${l.id}" data-testid="${l.testId}">${esc(l.label)}</button>
        `).join('');
      }
    }

    const listEl = $('#pmSongList', m);
    if (!listEl) return;

    // Live Search Results View (Full-Length Audio via YouTube Music / Audius OR YouTube in Video mode)
    if (liveState.active) {
      const isVidSearch = liveState.mode === 'video';
      const srcBadge = liveState.source === 'yt_audio'
        ? 'Full Songs'
        : (liveState.source === 'audius'
            ? 'Full Audio'
            : (liveState.source === 'itunes_full' || liveState.source === 'yt_audio_search'
                ? 'Full Song Search'
                : (liveState.usedFallback ? 'Catalog Match' : 'Live Results')));
      const srcLabel = liveState.loading
        ? `Searching ${isVidSearch ? 'YouTube' : 'live songs'} for "${liveState.query}"...`
        : `${srcBadge} · "${liveState.query}" (${liveState.items.length})`;
      const switchBtnHtml = isVidSearch
        ? `<button type="button" class="pm-live-back" id="pmSwitchAudioSearch" data-testid="pm-switch-audio-search">♪ Songs</button>`
        : `<button type="button" class="pm-live-back" id="pmSwitchYtSearch" data-testid="pm-switch-yt-search">▶ YouTube</button>`;
      const headerHtml = `
        <div class="pm-live-head" data-testid="pm-live-head">
          <small>${esc(srcLabel)}</small>
          <div class="pm-live-head-acts">
            ${switchBtnHtml}
            <button type="button" class="pm-live-back" id="pmCloseLive" data-testid="pm-close-live">Catalog</button>
          </div>
        </div>
      `;
      if (liveState.loading) {
        listEl.innerHTML = `${headerHtml}<div class="pm-empty"><span class="pm-spin-dot" aria-hidden="true"></span> Searching live songs for "${esc(liveState.query)}"...</div>`;
        return;
      }
      if (!liveState.items.length) {
        listEl.innerHTML = `${headerHtml}<div class="pm-empty">No live results found for "${esc(liveState.query)}". Try another song name, tap <b>▶ YouTube</b>, or paste a direct MP3 link below.</div>`;
        return;
      }
      listEl.innerHTML = headerHtml + renderLiveSearchItemsHtml(liveState.items, liveRm, queue, 'pm');
      return;
    }

    if (activeTab === 'ordered') {
      listEl.innerHTML = renderPlaylistRowsHtml(queue, liveRm, searchQuery, 'pm');
      return;
    }

    const songs = cat
      ? cat.filterSongs({ tab: activeTab, language: selectedLang, query: searchQuery, favoriteIds: favIds, recentItems })
      : PARTY_MUSIC_TRACKS;

    if (!songs.length) {
      let msg = searchQuery
        ? `No local starter songs match "${esc(searchQuery)}". Tap <b>Search</b> above for live global songs!`
        : 'No matching songs found.';
      if (!searchQuery && activeTab === 'favorites') {
        msg = selectedLang === 'All'
          ? 'No favorite songs yet. Tap ♡ on any song in Trending to save it here.'
          : `No ${esc(selectedLang)} favorites yet.`;
      } else if (!searchQuery && activeTab === 'recent') {
        msg = selectedLang === 'All'
          ? 'No recent songs yet. Tracks you play will appear here.'
          : `No recent ${esc(selectedLang)} songs yet.`;
      }
      listEl.innerHTML = `<div class="pm-empty">${msg}</div>`;
      return;
    }

    listEl.innerHTML = songs.map((s) => {
      const isFav = favIds.includes(s.id);
      const isCurrent = Boolean(liveRm.musicUrl || liveRm.youtubeId) && (liveRm.musicTrackId ? liveRm.musicTrackId === s.id : Boolean(s.url && liveRm.musicUrl === s.url));
      const inQueue = queue.some(q => q.songId ? q.songId === s.id : Boolean(s.url && q.url === s.url));
      const btnText = isCurrent && isPlaying ? 'Playing' : 'Play';
      const langLabel = s.language || s.tag || '';
      const hasArt = Boolean(s.thumbnail || s.artworkUrl);
      return `
        <div class="pm-song-row ${isCurrent ? 'active' : ''}" data-testid="pm-song-row" data-song-lang="${esc(langLabel)}">
          <div class="pm-song-art ${hasArt ? 'has-img' : ''}" style="--pm-accent:${esc(s.accent || '#38bdf8')}" aria-hidden="true">
            ${hasArt ? `<img src="${esc(s.thumbnail || s.artworkUrl)}" alt="" loading="lazy">` : (isCurrent && isPlaying ? '❚❚' : '♪')}
          </div>
          <div class="pm-song-info">
            <b class="pm-song-title">${esc(s.title)}</b>
            <small class="pm-song-sub">${esc(s.artist || s.singer || 'Room Track')}${langLabel ? ` · ${esc(langLabel)}` : ''}${s.duration ? ` · ${esc(s.duration)}` : ''}</small>
          </div>
          <div class="pm-row-acts">
            <button type="button" class="pm-fav-btn ${isFav ? 'on' : ''}" data-pm-fav="${esc(s.id)}" aria-label="${isFav ? 'Remove' : 'Add'} ${esc(s.title)} favorite" aria-pressed="${isFav ? 'true' : 'false'}" title="${isFav ? 'Remove from Favorites' : 'Save to Favorites'}">${isFav ? '♥' : '♡'}</button>
            <button type="button" class="btn sm ghost pm-add-sm" data-pm-add-song="${esc(s.id)}" data-pm-url="${esc(s.url || '')}" aria-label="Add ${esc(s.title)} to playlist" title="Add to playlist">${inQueue ? '✓' : '+'}</button>
            <button type="button" class="btn sm ${isCurrent && isPlaying ? 'gold' : 'ok'} pm-order-btn" data-pm-order="${esc(s.id)}" data-pm-url="${esc(s.url || '')}" aria-label="Play ${esc(s.title)}">${btnText}</button>
          </div>
        </div>
      `;
    }).join('');
  }

  const searchIn = $('#pmSearchIn', m);
  const searchClr = $('#pmSearchClr', m);
  const liveBtn = $('#pmLiveSearchBtn', m);
  if (searchIn) {
    searchIn.oninput = () => {
      searchQuery = (searchIn.value || '').trim();
      activeTopicId = '';
      if (searchClr) searchClr.hidden = !searchQuery;
      if (debounceTimer) {
        clearTimeout(debounceTimer);
        debounceTimer = 0;
      }
      if (!searchQuery) {
        liveState = { active: false, loading: false, query: '', mode: 'audio', source: '', usedFallback: false, items: [], error: '' };
        renderModalContent();
        return;
      }
      renderModalContent();
      if (searchQuery.length >= 2) {
        debounceTimer = setTimeout(() => {
          debounceTimer = 0;
          if ((searchIn.value || '').trim() === searchQuery) {
            runLiveSearch(searchQuery);
          }
        }, 420);
      }
    };
    searchIn.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        activeTopicId = '';
        runLiveSearch(searchIn.value);
      }
    };
  }
  if (liveBtn) {
    liveBtn.onclick = () => {
      activeTopicId = '';
      runLiveSearch(searchIn ? searchIn.value : searchQuery);
    };
  }
  if (searchClr) {
    searchClr.onclick = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      searchQuery = '';
      activeTopicId = '';
      liveState = { active: false, loading: false, query: '', mode: 'audio', source: '', usedFallback: false, items: [], error: '' };
      if (searchIn) searchIn.value = '';
      searchClr.hidden = true;
      renderModalContent();
    };
  }

  m.addEventListener('click', (e) => {
    const liveRm = getLiveRoom();

    if (e.target.closest('#pmCloseLive')) {
      activeTopicId = '';
      liveState = { active: false, loading: false, query: '', mode: 'audio', source: '', usedFallback: false, items: [], error: '' };
      renderModalContent();
      return;
    }

    if (e.target.closest('#pmSwitchYtSearch')) {
      runLiveSearch(liveState.query || searchQuery, 'video');
      return;
    }

    if (e.target.closest('#pmSwitchAudioSearch')) {
      runLiveSearch(liveState.query || searchQuery, 'audio');
      return;
    }

    if (e.target.closest('#pmErrNextBtn')) {
      liveRm.musicError = '';
      advanceRoomQueue(liveRm);
      renderModalContent();
      return;
    }

    if (e.target.closest('#pmErrPasteBtn')) {
      const urlIn = $('#pmAudioUrl', m);
      if (urlIn) {
        urlIn.focus();
        urlIn.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    const topicBtn = e.target.closest('[data-pm-topic]');
    if (topicBtn && topicBtn.dataset.pmTopic) {
      const tp = audioTopics.find(x => x.id === topicBtn.dataset.pmTopic);
      if (tp) {
        activeTopicId = tp.id;
        searchQuery = tp.query;
        if (searchIn) searchIn.value = tp.label;
        if (searchClr) searchClr.hidden = false;
        runLiveSearch(tp.query, 'audio');
      }
      return;
    }

    const modeBtn = e.target.closest('[data-pm-mode]');
    if (modeBtn && modeBtn.dataset.pmMode) {
      setRoomMediaPlayMode(liveRm, modeBtn.dataset.pmMode);
      if (liveState.active && liveState.query) {
        runLiveSearch(liveState.query, modeBtn.dataset.pmMode);
      } else {
        renderModalContent();
      }
      return;
    }

    const tabBtn = e.target.closest('[data-pm-tab]');
    if (tabBtn && tabBtn.dataset.pmTab) {
      activeTopicId = '';
      liveState.active = false;
      activeTab = tabBtn.dataset.pmTab;
      renderModalContent();
      return;
    }

    const langBtn = e.target.closest('[data-pm-lang]');
    if (langBtn && langBtn.dataset.pmLang) {
      selectedLang = langBtn.dataset.pmLang;
      renderModalContent();
      return;
    }

    const favBtn = e.target.closest('[data-pm-fav]');
    if (favBtn && favBtn.dataset.pmFav && cat) {
      const toggled = cat.toggleFavoriteId(getMusicFavoriteIds(), favBtn.dataset.pmFav);
      saveMusicFavoriteIds(toggled.favoriteIds);
      renderModalContent();
      return;
    }

    const liveAddBtn = e.target.closest('[data-pm-add]');
    if (liveAddBtn) {
      const item = liveState.items[Number(liveAddBtn.dataset.pmAdd)];
      if (item) {
        _failedAudioTrackKeys.delete(item.id);
        _failedAudioTrackKeys.delete(item.url);
        const stayAudio = liveRm.mediaPlayMode !== 'video';
        const trackPayload = (stayAudio && item.videoId && item.kind !== 'audio')
          ? { ...item, kind: 'audio', source: 'yt_audio', url: `yt-audio://${item.videoId}` }
          : item;
        const targetMode = (trackPayload.kind === 'audio' || stayAudio) ? 'audio' : 'video';
        addOrPlayRoomTrack(liveRm, trackPayload, { playNow: false, playMode: targetMode });
        renderModalContent();
      }
      return;
    }

    const livePlayBtn = e.target.closest('[data-pm-playnow]');
    if (livePlayBtn) {
      const item = liveState.items[Number(livePlayBtn.dataset.pmPlaynow)];
      if (item) {
        _failedAudioTrackKeys.clear();
        liveRm.musicError = '';
        const stayAudio = liveRm.mediaPlayMode !== 'video';
        const trackPayload = (stayAudio && item.videoId && item.kind !== 'audio')
          ? { ...item, kind: 'audio', source: 'yt_audio', url: `yt-audio://${item.videoId}` }
          : item;
        const targetMode = trackPayload.kind === 'audio'
          ? 'audio'
          : (liveRm.mediaPlayMode === 'video' ? 'video' : (item.kind === 'yt_search' ? 'video' : 'audio'));
        addOrPlayRoomTrack(liveRm, trackPayload, { playNow: true, playMode: targetMode });
        renderModalContent();
      }
      return;
    }

    const addSongBtn = e.target.closest('[data-pm-add-song]');
    if (addSongBtn && addSongBtn.dataset.pmAddSong) {
      const songId = addSongBtn.dataset.pmAddSong;
      const found = cat && cat.findSongById(songId);
      if (found) {
        orderPartySongById(liveRm, songId, { playNow: false });
      } else {
        const recentMatch = getMusicRecentItems().find(x => x && (x.id === songId || x.songId === songId || (addSongBtn.dataset.pmUrl && x.url === addSongBtn.dataset.pmUrl)));
        if (recentMatch) addOrPlayRoomTrack(liveRm, recentMatch, { playNow: false, playMode: 'audio' });
      }
      renderModalContent();
      return;
    }

    const orderBtn = e.target.closest('[data-pm-order]');
    if (orderBtn && orderBtn.dataset.pmOrder) {
      _failedAudioTrackKeys.clear();
      liveRm.musicError = '';
      const songId = orderBtn.dataset.pmOrder;
      const found = cat && cat.findSongById(songId);
      if (found) {
        orderPartySongById(liveRm, songId, { playNow: true });
      } else {
        const recentMatch = getMusicRecentItems().find(x => x && (x.id === songId || x.songId === songId || (orderBtn.dataset.pmUrl && x.url === orderBtn.dataset.pmUrl)));
        if (recentMatch && recentMatch.url) {
          addOrPlayRoomTrack(liveRm, recentMatch, { playNow: true, playMode: 'audio' });
        } else if (orderBtn.dataset.pmUrl) {
          orderPartyCustomUrl(liveRm, orderBtn.dataset.pmUrl, recentMatch?.title || '');
        }
      }
      renderModalContent();
      return;
    }

    const qPlayBtn = e.target.closest('[data-pm-qplay]');
    if (qPlayBtn && cat) {
      if (!assertRoomPerm(liveRm, 'control_playlist')) return;
      _failedAudioTrackKeys.clear();
      liveRm.musicError = '';
      const idx = Number(qPlayBtn.dataset.pmQplay);
      const res = cat.selectQueueIndex(liveRm, idx);
      if (res && res.ok) {
        saveMusicRecentItems(cat.recordRecentSong(getMusicRecentItems(), res.track));
        applyQueueTrackSelection(liveRm, res.patch);
        if (typeof toast === 'function') toast(`♪ Playing: ${res.track.title}`);
        renderModalContent();
      }
      return;
    }

    const qDelBtn = e.target.closest('[data-pm-qdel]');
    if (qDelBtn && cat) {
      if (!assertRoomPerm(liveRm, 'control_playlist')) return;
      const idx = Number(qDelBtn.dataset.pmQdel);
      const res = cat.removeFromQueue(liveRm, idx);
      if (res && res.ok) {
        if (res.empty) clearPartyMusicQueue(liveRm);
        else applyQueueTrackSelection(liveRm, res.patch);
        renderModalContent();
      }
      return;
    }

    if (e.target.closest('#pmToggle')) {
      if (!assertRoomPerm(liveRm, 'control_playlist')) return;
      if (liveRm.mediaPlayMode === 'video' && liveRm.mode === 'video') {
        PartyVideoSync.handleAction(liveRm, 'toggle');
      } else {
        if (!liveRm.musicUrl) return;
        liveRm.musicError = '';
        const posNow = currentSharedMusicPos(liveRm);
        liveRm.musicPlaying = !liveRm.musicPlaying;
        stampMusicSync(liveRm, posNow, liveRm.musicPlaying);
        PartyAudioPlayer.syncFromRoom(liveRm);
        persistPartyRoom(liveRm);
      }
      renderModalContent();
      return;
    }

    if (e.target.closest('#pmSkipBtn')) {
      liveRm.musicError = '';
      advanceRoomQueue(liveRm);
      renderModalContent();
      return;
    }

    if (e.target.closest('#pmClearTopBtn')) {
      _failedAudioTrackKeys.clear();
      clearPartyMusicQueue(liveRm);
      renderModalContent();
      return;
    }

    if (e.target.closest('#pmPlayUrl')) {
      _failedAudioTrackKeys.clear();
      liveRm.musicError = '';
      const urlIn = $('#pmAudioUrl', m);
      const rawUrl = (urlIn?.value || '').trim();
      const res = orderPartyCustomUrl(liveRm, rawUrl, '');
      if (res && res.ok) {
        if (urlIn) urlIn.value = '';
        renderModalContent();
      }
    }
  });

  renderModalContent();
}

function selectPartyYouTubePreset(rm, presetId, opts) {
  const cat = PMC();
  if (!rm || !cat) return false;
  const resolved = cat.resolveYouTubePreset(presetId);
  if (!resolved) return false;
  const playNow = !(opts && opts.playNow === false);
  const res = addOrPlayRoomTrack(rm, resolved, { playNow, playMode: 'video' });
  return Boolean(res && res.ok);
}

function addVideoTrackToRoomPlaylist(rm, track, opts) {
  if (!rm || !track) return null;
  const o = opts || {};
  const isAlreadyPlayingVideo = Boolean(
    rm.mode === 'video' &&
    rm.mediaPlayMode === 'video' &&
    (rm.youtubeId || rm.videoSync?.videoId || rm.videoSync?.videoUrl || rm.videoSync?.searchQuery)
  );
  // Start playing immediately in the main VR video player when no video is playing yet (or playNow forced)
  const shouldPlayNow = o.playNow === true || !isAlreadyPlayingVideo;
  const res = addOrPlayRoomTrack(rm, track, { playNow: shouldPlayNow, playMode: 'video' });
  if (res && res.ok) {
    if (typeof toast === 'function') {
      toast('Added Successfully');
    }
  }
  return res;
}

function openPartyPlaylistDrawer(rm) {
  const cat = PMC();
  let pasteOpen = false;
  let bannerMsg = '';

  const m = modal('Room Playlist', `
    <div class="pld-shell" data-testid="vr-playlist-drawer">
      <div class="pld-top-bar">
        <div class="pld-top-acts">
          <button type="button" class="btn gold sm" id="pldAddVideoBtn" data-testid="pld-add-video-btn">+ Add video</button>
          <button type="button" class="btn ghost sm" id="pldPasteToggle" data-testid="pld-paste-toggle">🔗 Paste link</button>
        </div>
        <div class="pm-mode-toggle" role="group" aria-label="Playback mode" id="pldModeToggle" data-testid="pld-mode-toggle"></div>
      </div>

      <div class="ytb-paste-bar" id="pldPasteBar" data-testid="pld-paste-bar" hidden>
        <input id="pldPasteIn" type="url" placeholder="Paste YouTube link (youtu.be / youtube.com) or .mp4 URL..." data-testid="pld-paste-input" autocomplete="off">
        <button type="button" class="btn gold sm" id="pldPasteSubmit" data-testid="pld-paste-submit">Add &amp; Play</button>
      </div>

      <div class="ytb-added-banner" id="pldBanner" data-testid="pld-added-banner" hidden></div>

      <div class="pld-queue-tools" id="pldQueueTools"></div>

      <div class="pld-list" id="pldList" data-testid="pld-list"></div>
    </div>
  `, 'pld-sheet-modal');

  function getLiveRoom() {
    return partyRooms.find(r => r && r.id === rm.id) || rm;
  }

  function showDrawerBanner(msg) {
    bannerMsg = msg;
    const el = $('#pldBanner', m);
    if (el) {
      el.textContent = `✓ ${msg}`;
      el.hidden = false;
    }
    setTimeout(() => {
      if (bannerMsg === msg) {
        bannerMsg = '';
        const bEl = $('#pldBanner', m);
        if (bEl) bEl.hidden = true;
      }
    }, 2800);
  }

  function renderDrawer() {
    const liveRm = getLiveRoom();
    const queue = getRoomPlaylist(liveRm);
    const curPlayMode = liveRm.mediaPlayMode === 'video' ? 'video' : 'audio';

    const modeEl = $('#pldModeToggle', m);
    if (modeEl) {
      modeEl.innerHTML = `
        <button type="button" class="pm-mode-btn ${curPlayMode === 'video' ? 'on' : ''}" data-pld-mode="video" aria-pressed="${curPlayMode === 'video' ? 'true' : 'false'}">🎬 Video</button>
        <button type="button" class="pm-mode-btn ${curPlayMode === 'audio' ? 'on' : ''}" data-pld-mode="audio" aria-pressed="${curPlayMode === 'audio' ? 'true' : 'false'}">♪ Audio</button>
      `;
    }

    const pasteBar = $('#pldPasteBar', m);
    if (pasteBar) pasteBar.hidden = !pasteOpen;

    const toolsEl = $('#pldQueueTools', m);
    if (toolsEl) {
      toolsEl.innerHTML = queue.length
        ? `
          <span class="pld-count-lbl">${queue.length} ${queue.length === 1 ? 'video' : 'videos'} in playlist</span>
          <div class="pld-tools-right">
            <button type="button" class="btn sm ghost" id="pldNextBtn" data-testid="pld-skip-next">Next ⏭</button>
            <button type="button" class="btn sm red" id="pldClearBtn" data-testid="pld-clear-list">Clear List</button>
          </div>
        `
        : `<span class="pld-count-lbl">Playlist is empty</span>`;
    }

    const listEl = $('#pldList', m);
    if (listEl) {
      listEl.innerHTML = queue.length
        ? renderPlaylistRowsHtml(queue, liveRm, '', 'pld')
        : `<div class="pm-empty">No videos in room playlist yet. Tap <b>+ Add video</b> to browse YouTube or <b>Paste link</b> above!</div>`;
    }
  }

  function handlePasteAdd() {
    const liveRm = getLiveRoom();
    const inp = $('#pldPasteIn', m);
    const raw = (inp?.value || '').trim();
    if (!raw) return toast('Paste a YouTube link or direct video URL');
    const parsed = cat && typeof cat.parseDirectVideoOrYouTubeLink === 'function'
      ? cat.parseDirectVideoOrYouTubeLink(raw)
      : null;
    if (!parsed || !parsed.ok || !parsed.track) {
      return toast(parsed?.error || 'Enter a valid YouTube link or direct video URL');
    }
    const matchedPreset = parsed.track.videoId && cat ? cat.findYouTubePresetById(parsed.track.videoId) : null;
    const track = matchedPreset
      ? { ...parsed.track, title: matchedPreset.title, channel: matchedPreset.channel, artist: matchedPreset.channel, duration: matchedPreset.duration }
      : parsed.track;
    const res = addVideoTrackToRoomPlaylist(liveRm, track, { playNow: true });
    if (res && res.ok) {
      if (inp) inp.value = '';
      pasteOpen = false;
      showDrawerBanner('Added Successfully — Syncing in room');
      renderDrawer();
    }
  }

  m.addEventListener('click', (e) => {
    const liveRm = getLiveRoom();

    if (e.target.closest('#pldAddVideoBtn')) {
      if (!assertRoomPerm(liveRm, 'control_playlist')) return;
      m.close();
      openPartyVideoModal(liveRm);
      return;
    }
    if (e.target.closest('#pldPasteToggle')) {
      if (!assertRoomPerm(liveRm, 'control_playlist')) return;
      pasteOpen = !pasteOpen;
      renderDrawer();
      if (pasteOpen) {
        const inp = $('#pldPasteIn', m);
        if (inp) inp.focus();
      }
      return;
    }
    if (e.target.closest('#pldPasteSubmit')) {
      handlePasteAdd();
      return;
    }

    const modeBtn = e.target.closest('[data-pld-mode]');
    if (modeBtn && modeBtn.dataset.pldMode) {
      setRoomMediaPlayMode(liveRm, modeBtn.dataset.pldMode);
      renderDrawer();
      return;
    }

    const qPlayBtn = e.target.closest('[data-pld-qplay]');
    if (qPlayBtn && cat) {
      if (!assertRoomPerm(liveRm, 'control_playlist')) return;
      const res = cat.selectQueueIndex(liveRm, Number(qPlayBtn.dataset.pldQplay));
      if (res && res.ok) {
        applyQueueTrackSelection(liveRm, { ...res.patch, mediaPlayMode: liveRm.mediaPlayMode || 'video' });
        renderDrawer();
      }
      return;
    }

    const qDelBtn = e.target.closest('[data-pld-qdel]');
    if (qDelBtn && cat) {
      if (!assertRoomPerm(liveRm, 'control_playlist')) return;
      const res = cat.removeFromQueue(liveRm, Number(qDelBtn.dataset.pldQdel));
      if (res && res.ok) {
        if (res.empty) clearPartyMusicQueue(liveRm);
        else applyQueueTrackSelection(liveRm, res.patch);
        renderDrawer();
      }
      return;
    }

    if (e.target.closest('#pldNextBtn')) {
      advanceRoomQueue(liveRm);
      renderDrawer();
      return;
    }
    if (e.target.closest('#pldClearBtn')) {
      clearPartyMusicQueue(liveRm);
      renderDrawer();
    }
  });

  const pasteIn = $('#pldPasteIn', m);
  if (pasteIn) {
    pasteIn.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handlePasteAdd();
      }
    };
  }

  renderDrawer();
}

function openPartyVideoModal(rm, opts) {
  const cat = PMC();
  const o = opts || {};
  const topics = (cat && Array.isArray(cat.YOUTUBE_BROWSE_TOPICS))
    ? cat.YOUTUBE_BROWSE_TOPICS
    : [
        { id: 'trending', label: 'Trending' },
        { id: 'music', label: 'Music' },
        { id: 'hindi', label: 'Hindi' },
        { id: 'bangla', label: 'Bangla' },
        { id: 'gaming', label: 'Gaming' },
        { id: 'lofi', label: 'Study & Lo-Fi' }
      ];

  let activeTopic = 'trending';
  let searchQuery = '';
  let isSearchMode = false;
  let pasteBarOpen = Boolean(o.openPaste);
  let loading = true;
  let feedItems = [];
  let feedMeta = { source: '', usedFallback: false, label: 'Trending on YouTube' };
  let selectedItem = null;
  let previewOpen = false;
  let addedSuccessTimer = 0;
  let addedSuccessText = '';
  let loadSeq = 0;

  const m = modal('YouTube — Add Video', `
    <div class="ytb-shell" data-testid="vr-video-picker">
      <div class="ytb-top-strip">
        <div class="ytb-brand-row">
          <span class="ytb-logo-pill" aria-hidden="true">▶</span>
          <b class="ytb-brand-name">YouTube</b>
          <span class="ytb-brand-sub" id="ytbSourceTag">Live Browse</span>
        </div>
        <div class="ytb-top-btns">
          <button type="button" class="ytb-chip-btn ${pasteBarOpen ? 'on' : ''}" id="ytbPasteToggle" data-testid="ytb-paste-toggle" aria-expanded="${pasteBarOpen ? 'true' : 'false'}">🔗 Paste link</button>
          <button type="button" class="ytb-chip-btn" id="ytbOpenPlaylistBtn" data-testid="ytb-open-playlist">☰ Playlist</button>
        </div>
      </div>

      <div class="ytb-paste-bar" id="ytbPasteBar" data-testid="ytb-paste-bar" ${pasteBarOpen ? '' : 'hidden'}>
        <input id="ytbPasteIn" type="url" placeholder="Paste YouTube link (youtu.be / youtube.com) or direct video URL..." data-testid="ytb-paste-input" autocomplete="off">
        <button type="button" class="btn gold sm ytb-paste-go" id="ytbPasteSubmit" data-testid="ytb-paste-submit">Add &amp; Play</button>
      </div>

      <div class="pm-search-bar ytb-search-bar">
        <div class="pm-search-wrap">
          <svg class="pm-search-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input id="ytbSearchIn" type="search" placeholder="Search YouTube videos, songs, channels..." aria-label="Search YouTube videos, songs, channels" data-testid="ytb-search-input" autocomplete="off">
          <button type="button" class="pm-search-clr" id="ytbSearchClr" aria-label="Clear search" hidden>✕</button>
        </div>
        <button type="button" class="btn gold sm pm-search-go" id="ytbSearchBtn" data-testid="ytb-search-btn">Search</button>
      </div>

      <div class="ytb-topics" id="ytbTopics" role="tablist" aria-label="YouTube browse categories" data-testid="ytb-topics"></div>

      <div class="ytb-scroll-body" id="ytbBody" data-testid="ytb-body"></div>

      <div class="ytb-bottom-bar" id="ytbBottomBar" data-testid="ytb-bottom-bar">
        <div class="ytb-added-banner" id="ytbAddedBanner" data-testid="ytb-added-banner" role="status" aria-live="polite" hidden></div>
        <div class="ytb-sel-summary" id="ytbSelSummary" data-testid="ytb-sel-summary">Tap any video above to preview, then tap Add to playlist</div>
        <button type="button" class="btn gold full ytb-add-cta" id="ytbAddToPlaylistBtn" data-testid="ytb-add-to-playlist-btn" disabled>Add to playlist</button>
      </div>
    </div>
  `, 'ytb-sheet-modal');

  function getLiveRoom() {
    return partyRooms.find(r => r && r.id === rm.id) || rm;
  }

  function showAddedBanner(msg) {
    addedSuccessText = msg || 'Added Successfully';
    if (addedSuccessTimer) clearTimeout(addedSuccessTimer);
    const el = $('#ytbAddedBanner', m);
    if (el) {
      el.textContent = `✓ ${addedSuccessText}`;
      el.hidden = false;
    }
    addedSuccessTimer = setTimeout(() => {
      addedSuccessText = '';
      const bEl = $('#ytbAddedBanner', m);
      if (bEl) bEl.hidden = true;
    }, 3200);
  }

  function updateBottomBar() {
    const liveRm = getLiveRoom();
    const queue = getRoomPlaylist(liveRm);

    const plBtn = $('#ytbOpenPlaylistBtn', m);
    if (plBtn) {
      plBtn.textContent = queue.length ? `☰ Playlist (${queue.length})` : '☰ Playlist';
    }

    const pasteBtn = $('#ytbPasteToggle', m);
    if (pasteBtn) {
      pasteBtn.classList.toggle('on', pasteBarOpen);
      pasteBtn.setAttribute('aria-expanded', pasteBarOpen ? 'true' : 'false');
    }
    const pasteBar = $('#ytbPasteBar', m);
    if (pasteBar) pasteBar.hidden = !pasteBarOpen;

    const sumEl = $('#ytbSelSummary', m);
    const ctaBtn = $('#ytbAddToPlaylistBtn', m);
    const inQ = Boolean(
      selectedItem &&
      queue.some(q => (selectedItem.videoId && q.videoId === selectedItem.videoId) || (selectedItem.id && q.songId === selectedItem.id))
    );

    if (selectedItem) {
      if (sumEl) {
        sumEl.innerHTML = `<span class="ytb-sel-dot" aria-hidden="true">▶</span><span class="ytb-sel-txt">${esc(selectedItem.title)}</span>${inQ ? '<span class="ytb-sel-badge">In Playlist</span>' : ''}`;
      }
      if (ctaBtn) {
        ctaBtn.disabled = false;
        ctaBtn.textContent = inQ ? 'Play / Sync in Room' : 'Add to playlist';
      }
    } else {
      if (sumEl) {
        sumEl.textContent = 'Select any YouTube video above or paste a link to add';
      }
      if (ctaBtn) {
        ctaBtn.disabled = true;
        ctaBtn.textContent = 'Add to playlist';
      }
    }
  }

  function renderTopics() {
    const el = $('#ytbTopics', m);
    if (!el) return;
    el.hidden = previewOpen;
    if (el.hidden) return;
    el.innerHTML = topics.map(t => {
      const on = !isSearchMode && activeTopic === t.id;
      return `<button type="button" role="tab" aria-selected="${on ? 'true' : 'false'}" class="ytb-topic-chip ${on ? 'on' : ''}" data-ytb-topic="${esc(t.id)}" data-testid="ytb-topic-${esc(t.id)}">${esc(t.label)}</button>`;
    }).join('');
  }

  function renderVideoCardHtml(item, idx, queue, isCompact) {
    const isSel = Boolean(
      selectedItem && (
        (item.videoId && selectedItem.videoId === item.videoId) ||
        (item.id && selectedItem.id === item.id)
      )
    );
    const inQ = queue.some(q => (item.videoId && q.videoId === item.videoId) || (item.id && q.songId === item.id));
    const metaParts = [item.channel || item.artist || 'YouTube'];
    if (item.viewsText) metaParts.push(item.viewsText);
    if (item.uploadedDate) metaParts.push(item.uploadedDate);
    if (item.kind === 'yt_search') metaParts.push('Instant Embed Search');

    return `
      <button type="button" class="ytb-feed-card ${isCompact ? 'compact' : ''} ${isSel ? 'selected' : ''}" data-ytb-select="${idx}" data-testid="ytb-video-card" aria-pressed="${isSel ? 'true' : 'false'}">
        <div class="ytb-card-thumb">
          ${item.thumbnail
            ? `<img class="ytb-card-img" src="${esc(item.thumbnail)}" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;${item.videoId ? `this.src='https://i.ytimg.com/vi/${esc(item.videoId)}/hqdefault.jpg'` : `this.style.display='none'`}">`
            : `<span class="ytb-card-fallback-ico" aria-hidden="true">${item.kind === 'yt_search' ? '🔎' : '▶'}</span>`
          }
          ${item.duration ? `<span class="ytb-card-dur">${esc(item.duration)}</span>` : ''}
          ${inQ ? `<span class="ytb-card-inq">In Playlist</span>` : ''}
        </div>
        <div class="ytb-card-info">
          <b class="ytb-card-title">${esc(item.title)}</b>
          <small class="ytb-card-meta">${esc(metaParts.join(' · '))}</small>
        </div>
      </button>
    `;
  }

  function renderBody() {
    const liveRm = getLiveRoom();
    const queue = getRoomPlaylist(liveRm);
    const bodyEl = $('#ytbBody', m);
    const srcTag = $('#ytbSourceTag', m);
    if (srcTag) {
      srcTag.textContent = isSearchMode
        ? (feedMeta.usedFallback ? 'Instant Search' : 'Live Search')
        : (feedMeta.usedFallback ? 'Verified Feed' : 'Live YouTube');
    }
    renderTopics();
    updateBottomBar();
    if (!bodyEl) return;

    if (loading) {
      bodyEl.innerHTML = `
        <div class="ytb-loading" data-testid="ytb-loading">
          <div class="ytb-spinner" aria-hidden="true"></div>
          <small>${isSearchMode ? `Searching YouTube for "${esc(searchQuery)}"...` : 'Loading live YouTube videos...'}</small>
        </div>
      `;
      return;
    }

    // Watch Preview View when user taps a YouTube video card
    if (previewOpen && selectedItem) {
      const embedSrc = selectedItem.kind === 'yt_search'
        ? `https://www.youtube.com/embed?listType=search&list=${encodeURIComponent(selectedItem.searchQuery || selectedItem.title)}&rel=0&modestbranding=1&playsinline=1`
        : (selectedItem.videoId
            ? `https://www.youtube.com/embed/${encodeURIComponent(selectedItem.videoId)}?rel=0&modestbranding=1&playsinline=1`
            : '');
      const relatedItems = feedItems.filter(it => it && it.id !== selectedItem.id).slice(0, 8);
      const metaBits = [selectedItem.channel || selectedItem.artist || 'YouTube'];
      if (selectedItem.viewsText) metaBits.push(selectedItem.viewsText);
      if (selectedItem.uploadedDate) metaBits.push(selectedItem.uploadedDate);
      if (selectedItem.duration) metaBits.push(selectedItem.duration);

      bodyEl.innerHTML = `
        <div class="ytb-preview-wrap" data-testid="ytb-preview-view">
          <div class="ytb-preview-nav">
            <button type="button" class="ytb-back-btn" id="ytbPreviewBack" data-testid="ytb-preview-back">← Back to YouTube</button>
            <span class="ytb-preview-hint">Ready to add to room</span>
          </div>
          <div class="ytb-preview-frame">
            ${embedSrc
              ? `<iframe src="${embedSrc}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="${esc(selectedItem.title)}"></iframe>`
              : `<div class="ytb-preview-empty">Preview unavailable — tap Add to playlist to play in room</div>`
            }
          </div>
          <div class="ytb-preview-meta">
            <b class="ytb-preview-title" data-testid="ytb-preview-title">${esc(selectedItem.title)}</b>
            <small class="ytb-preview-sub">${esc(metaBits.join(' · '))}</small>
          </div>
          ${relatedItems.length ? `
            <div class="ytb-related-head">Up Next on YouTube</div>
            <div class="ytb-related-list">
              ${relatedItems.map((it) => {
                const realIdx = feedItems.findIndex(x => x && x.id === it.id);
                return renderVideoCardHtml(it, realIdx, queue, true);
              }).join('')}
            </div>
          ` : ''}
        </div>
      `;
      return;
    }

    if (!feedItems.length) {
      bodyEl.innerHTML = `
        <div class="pm-empty">
          No videos found${searchQuery ? ` for "${esc(searchQuery)}"` : ''}. Try another YouTube search or tap <b>🔗 Paste link</b> above!
        </div>
      `;
      return;
    }

    const headLabel = isSearchMode
      ? `Results for "${searchQuery}" (${feedItems.length})`
      : feedMeta.label;
    bodyEl.innerHTML = `
      <div class="ytb-feed-head">
        <span>${esc(headLabel)}</span>
        ${isSearchMode ? `<button type="button" class="pm-live-back" id="ytbResetFeed">Back to Trending</button>` : ''}
      </div>
      <div class="ytb-feed-list" data-testid="ytb-feed-list">
        ${feedItems.map((item, idx) => renderVideoCardHtml(item, idx, queue, false)).join('')}
      </div>
    `;
  }

  async function loadTopicFeed(topicId) {
    const seq = ++loadSeq;
    activeTopic = topicId || 'trending';
    isSearchMode = false;
    previewOpen = false;
    loading = true;
    const topicObj = topics.find(t => t.id === activeTopic);
    feedMeta = { source: '', usedFallback: false, label: topicObj ? `${topicObj.label} on YouTube` : 'Trending on YouTube' };
    renderBody();
    try {
      const res = cat && typeof cat.fetchYouTubeBrowseFeed === 'function'
        ? await cat.fetchYouTubeBrowseFeed(activeTopic, { maxResults: 14, timeoutMs: 4000 })
        : { ok: true, items: [], source: 'none', usedFallback: true };
      if (seq !== loadSeq) return;
      feedItems = Array.isArray(res.items) ? res.items : [];
      feedMeta = {
        source: res.source || '',
        usedFallback: Boolean(res.usedFallback),
        label: topicObj ? `${topicObj.label} on YouTube` : 'Trending on YouTube'
      };
    } catch {
      if (seq !== loadSeq) return;
      feedItems = [];
      feedMeta = { source: 'error', usedFallback: true, label: 'YouTube Browse' };
    }
    loading = false;
    renderBody();
  }

  async function runYouTubeSearch(rawQ) {
    const q = String(rawQ || '').trim();
    if (!q) {
      loadTopicFeed(activeTopic);
      return;
    }
    // If user typed/pasted a direct YouTube link inside the search box, handle it seamlessly!
    if (cat && typeof cat.parseDirectVideoOrYouTubeLink === 'function' && (/^(https?:\/\/|youtu\.be\/|youtube\.com\/)/i.test(q))) {
      const parsed = cat.parseDirectVideoOrYouTubeLink(q);
      if (parsed && parsed.ok && parsed.track) {
        selectedItem = parsed.track;
        feedItems = [parsed.track, ...feedItems.filter(x => x && x.id !== parsed.track.id)];
        previewOpen = true;
        loading = false;
        isSearchMode = true;
        searchQuery = q;
        renderBody();
        return;
      }
    }
    const seq = ++loadSeq;
    searchQuery = q;
    isSearchMode = true;
    previewOpen = false;
    loading = true;
    renderBody();
    try {
      const res = cat && typeof cat.searchYouTubeLive === 'function'
        ? await cat.searchYouTubeLive(q, { maxResults: 14, timeoutMs: 4200 })
        : { ok: true, items: [], source: 'none', usedFallback: true };
      if (seq !== loadSeq) return;
      feedItems = Array.isArray(res.items) ? res.items : [];
      feedMeta = {
        source: res.source || '',
        usedFallback: Boolean(res.usedFallback),
        label: `Results for "${q}"`
      };
    } catch {
      if (seq !== loadSeq) return;
      const fb = cat && typeof cat.buildYouTubeSearchFallbackItem === 'function' ? cat.buildYouTubeSearchFallbackItem(q) : null;
      feedItems = fb ? [fb] : [];
      feedMeta = { source: 'yt_search_fallback', usedFallback: true, label: `Instant Search for "${q}"` };
    }
    loading = false;
    renderBody();
  }

  function handlePasteLinkSubmit() {
    const liveRm = getLiveRoom();
    const inp = $('#ytbPasteIn', m);
    const raw = (inp?.value || '').trim();
    if (!raw) return toast('Paste a YouTube link or direct video URL');
    const parsed = cat && typeof cat.parseDirectVideoOrYouTubeLink === 'function'
      ? cat.parseDirectVideoOrYouTubeLink(raw)
      : null;
    if (!parsed || !parsed.ok || !parsed.track) {
      return toast(parsed?.error || 'Enter a valid YouTube link/ID or direct .mp4/.webm URL');
    }
    const matchedPreset = parsed.track.videoId && cat ? cat.findYouTubePresetById(parsed.track.videoId) : null;
    const track = matchedPreset
      ? { ...parsed.track, title: matchedPreset.title, channel: matchedPreset.channel, artist: matchedPreset.channel, duration: matchedPreset.duration }
      : parsed.track;
    const res = addVideoTrackToRoomPlaylist(liveRm, track, { playNow: true });
    if (res && res.ok) {
      selectedItem = track;
      if (inp) inp.value = '';
      pasteBarOpen = false;
      showAddedBanner('Added Successfully');
      renderBody();
    }
  }

  const searchIn = $('#ytbSearchIn', m);
  const searchClr = $('#ytbSearchClr', m);
  const searchBtn = $('#ytbSearchBtn', m);
  if (searchIn) {
    searchIn.oninput = () => {
      const val = (searchIn.value || '').trim();
      if (searchClr) searchClr.hidden = !val;
    };
    searchIn.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        runYouTubeSearch(searchIn.value);
      }
    };
  }
  if (searchBtn) {
    searchBtn.onclick = () => runYouTubeSearch(searchIn ? searchIn.value : '');
  }
  if (searchClr) {
    searchClr.onclick = () => {
      searchQuery = '';
      if (searchIn) searchIn.value = '';
      searchClr.hidden = true;
      loadTopicFeed(activeTopic);
    };
  }

  const pasteIn = $('#ytbPasteIn', m);
  if (pasteIn) {
    pasteIn.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handlePasteLinkSubmit();
      }
    };
  }

  m.addEventListener('click', (e) => {
    const liveRm = getLiveRoom();

    if (e.target.closest('#ytbPasteToggle')) {
      pasteBarOpen = !pasteBarOpen;
      updateBottomBar();
      if (pasteBarOpen) {
        const inp = $('#ytbPasteIn', m);
        if (inp) inp.focus();
      }
      return;
    }

    if (e.target.closest('#ytbPasteSubmit')) {
      handlePasteLinkSubmit();
      return;
    }

    if (e.target.closest('#ytbOpenPlaylistBtn')) {
      m.close();
      openPartyPlaylistDrawer(liveRm);
      return;
    }

    if (e.target.closest('#ytbPreviewBack')) {
      previewOpen = false;
      renderBody();
      return;
    }

    if (e.target.closest('#ytbResetFeed')) {
      searchQuery = '';
      if (searchIn) searchIn.value = '';
      if (searchClr) searchClr.hidden = true;
      loadTopicFeed('trending');
      return;
    }

    const topicBtn = e.target.closest('[data-ytb-topic]');
    if (topicBtn && topicBtn.dataset.ytbTopic) {
      loadTopicFeed(topicBtn.dataset.ytbTopic);
      return;
    }

    const cardBtn = e.target.closest('[data-ytb-select]');
    if (cardBtn) {
      const item = feedItems[Number(cardBtn.dataset.ytbSelect)];
      if (item) {
        selectedItem = item;
        previewOpen = true;
        renderBody();
        const bodyEl = $('#ytbBody', m);
        if (bodyEl) bodyEl.scrollTop = 0;
      }
      return;
    }

    if (e.target.closest('#ytbAddToPlaylistBtn')) {
      if (!selectedItem) return;
      const queue = getRoomPlaylist(liveRm);
      const alreadyInQ = queue.some(q => (selectedItem.videoId && q.videoId === selectedItem.videoId) || (selectedItem.id && q.songId === selectedItem.id));
      const res = addVideoTrackToRoomPlaylist(liveRm, selectedItem, { playNow: alreadyInQ ? true : undefined });
      if (res && res.ok) {
        showAddedBanner('Added Successfully');
        renderBody();
      }
    }
  });

  if (pasteBarOpen && pasteIn) {
    setTimeout(() => { try { pasteIn.focus(); } catch {} }, 80);
  }
  loadTopicFeed('trending');
}

function openPartyModesModal(rm) {
  if (!assertRoomPerm(rm, 'change_mode')) return;
  if (window.PartyRoomExtras && typeof window.PartyRoomExtras.openPartyRoomMenuDrawer === 'function') {
    window.PartyRoomExtras.openPartyRoomMenuDrawer(rm);
    return;
  }
  const m = modal('Room Mode', `
    <div class="list" style="gap:7px" data-testid="vr-modes-modal">
      ${Object.values(PARTY_MODES_META).map(md => `
        <button type="button" class="btn ${rm.mode === md.id ? 'gold' : 'ghost'} full" data-setmode="${md.id}">${esc(md.name)} — ${esc(md.desc)}</button>
      `).join('')}
    </div>
  `);
  $$('[data-setmode]', m).forEach(btn => {
    btn.onclick = () => {
      if (!assertRoomPerm(rm, 'change_mode')) return;
      const prevM = rm.mode;
      rm.mode = btn.dataset.setmode;
      rm.mediaPlayMode = rm.mode === 'video' ? 'video' : 'audio';
      rm.modeUpdatedAt = Date.now();
      if (window.PartyModeStages && typeof window.PartyModeStages.onModeWillChange === 'function') {
        window.PartyModeStages.onModeWillChange(prevM, rm.mode);
      }
      if (rm.isOwnedRoom) syncOwnedRoomProfileSnapshot(rm);
      persistPartyRoom(rm);
      toast(`Room mode switched to ${PARTY_MODES_META[rm.mode]?.name || rm.mode}`);
      m.close();
    };
  });
}

function openPartyAdvancedPanel(rm, initialTab) {
  if (!rm) return;
  const rules = PRR();
  let activeTab = initialTab || 'perks'; // 'perks' | 'admins' | 'mic' | 'edit'
  const m = modal(rm.isOwnedRoom ? '👑 Advanced Room & Perks' : '⚙️ Room Settings & Perks', `
    <div class="advp-shell" data-testid="vr-advanced-panel">
      <div class="advp-tabs" role="tablist">
        <button type="button" class="advp-tab" data-advp-tab="perks" data-testid="advp-tab-perks">👑 Perks (8)</button>
        <button type="button" class="advp-tab" data-advp-tab="admins" data-testid="advp-tab-admins">🛡️ Admins</button>
        <button type="button" class="advp-tab" data-advp-tab="mic" data-testid="advp-tab-mic">🎙️ Mic Order</button>
        <button type="button" class="advp-tab" data-advp-tab="edit" data-testid="advp-tab-edit">✏️ Edit Room</button>
      </div>
      <div class="advp-body" id="advpBody"></div>
    </div>
  `, 'advp-modal');

  function getLive() {
    return partyRooms.find(r => r && r.id === rm.id) || rm;
  }

  function renderPanel() {
    const live = getLive();
    const body = $('#advpBody', m);
    if (!body) return;
    $$('[data-advp-tab]', m).forEach(b => b.classList.toggle('active', b.dataset.advpTab === activeTab));

    const amOwner = isSingleOwner(live, uid);
    const amAdmin = canModerateRoom(live);
    const now = Date.now();
    const lv = rules && typeof rules.computeRoomLevel === 'function'
      ? rules.computeRoomLevel(live.roomXp)
      : { level: 1, xp: 0, levelXp: 0, nextLevelXp: 100, progressPct: 0, tierName: 'Starter Stage' };
    const isFollowing = Array.isArray(live.followers) && live.followers.some(f => f && f.uid === uid);
    const isGuard = Array.isArray(live.guards) && live.guards.some(g => g && g.uid === uid);
    const isBoosted = Number(live.boostedUntil || 0) > now;
    const boostMinsLeft = isBoosted ? Math.max(1, Math.ceil((Number(live.boostedUntil) - now) / 60000)) : 0;
    const admins = rules && typeof rules.getRoomAdmins === 'function' ? rules.getRoomAdmins(live) : (live.admins || []).slice(0, 3);
    const activeMembers = rules ? rules.getOrderedActiveMembers(live, now, rules.DEFAULT_STALE_MS) : Object.values(live.members || {});

    if (activeTab === 'perks') {
      body.innerHTML = `
        <div class="advp-grid" data-testid="advp-perks-view">
          <div class="advp-card">
            <div class="advp-card-top"><b>📈 1. Room Level</b><span class="advp-badge gold">Lv.${lv.level} · ${esc(lv.tierName)}</span></div>
            <div class="advp-xp-bar"><i style="width:${Math.max(6, lv.progressPct)}%"></i></div>
            <small>${lv.levelXp}/${lv.nextLevelXp} XP · Earned via stays, followers, guards &amp; gifts</small>
          </div>

          <div class="advp-card">
            <div class="advp-card-top"><b>📣 2. Follow &amp; Rally</b><span class="advp-badge">${(live.followers || []).length} Followers</span></div>
            <div class="advp-row-btns">
              <button type="button" class="btn sm ${isFollowing ? 'gold' : 'ok'}" id="advpFollowBtn" data-testid="advp-follow-btn">${isFollowing ? '✓ Following' : '+ Follow Room'}</button>
              <button type="button" class="btn sm ghost" id="advpRallyBtn" data-testid="advp-rally-btn">📣 Send Rally</button>
            </div>
          </div>

          <div class="advp-card">
            <div class="advp-card-top"><b>🚀 3. Rec Card / Boost</b><span class="advp-badge ${isBoosted ? 'live' : ''}">${isBoosted ? `Active · ${boostMinsLeft}m` : 'Off'}</span></div>
            <small>Pins &amp; highlights room higher in the Room Lobby.</small>
            <button type="button" class="btn sm ${isBoosted ? 'ghost' : 'gold'}" id="advpBoostBtn" data-testid="advp-boost-btn">${isBoosted ? 'Refresh 30m Boost' : '🚀 Activate Rec Card Boost'}</button>
          </div>

          <div class="advp-card">
            <div class="advp-card-top"><b>🛡️ 4. Admin Slots</b><span class="advp-badge">${admins.length}/3 Used</span></div>
            <small>Owner appoints up to 3 Admins for mode, mic &amp; playlist control.</small>
            <button type="button" class="btn sm ghost" data-advp-jump="admins">Manage Admins ›</button>
          </div>

          <div class="advp-card">
            <div class="advp-card-top"><b>⚔️ 5. Room Guard</b><span class="advp-badge">${(live.guards || []).length} Guards</span></div>
            <small>${(live.guards || []).length ? (live.guards || []).slice(0, 4).map(g => esc(g.name)).join(', ') : 'Become a loyal Guardian supporter with shield badge.'}</small>
            <button type="button" class="btn sm ${isGuard ? 'gold' : 'ok'}" id="advpGuardBtn" data-testid="advp-guard-btn">${isGuard ? '⚔️ Guard Active' : '⚔️ Join Room Guard'}</button>
          </div>

          <div class="advp-card">
            <div class="advp-card-top"><b>🎙️ 6. Mic Order</b><span class="advp-badge">${(live.micOrder || []).length} Waiting</span></div>
            <small>Queue speakers &amp; lock/unlock stage seats smoothly.</small>
            <button type="button" class="btn sm ghost" data-advp-jump="mic">Open Mic Queue ›</button>
          </div>

          <div class="advp-card">
            <div class="advp-card-top"><b>🆔 7. Fixed ID</b><span class="advp-badge gold" data-testid="advp-fixed-id">${esc(live.fixedId || live.shortId)}</span></div>
            <small>${live.isOwnedRoom ? 'Permanent 6-digit Fixed ID tied to Owner Profile.' : 'Upgrade to Advanced Room (2,000 🪙) for a permanent Fixed ID.'}</small>
            <button type="button" class="btn sm ghost" id="advpCopyIdBtn">Copy ID ⧉</button>
          </div>

          <div class="advp-card">
            <div class="advp-card-top"><b>🎧 8. High Quality Mode</b><span class="advp-badge ${live.hqAudio ? 'live' : ''}">${live.hqAudio ? 'HD ON' : 'Standard'}</span></div>
            <small>Crisp studio voice clarity &amp; music fidelity mode.</small>
            <button type="button" class="btn sm ${live.hqAudio ? 'gold' : 'ok'}" id="advpHqBtn" data-testid="advp-hq-btn">${live.hqAudio ? 'HD Active · Tap to Toggle' : 'Enable HD Mode'}</button>
          </div>
        </div>
      `;
    } else if (activeTab === 'admins') {
      const ownerInfo = rules && typeof rules.getRoomOwnerDisplayInfo === 'function'
        ? rules.getRoomOwnerDisplayInfo(live, Date.now(), rules.DEFAULT_STALE_MS)
        : { uid: getEffectiveOwnerUid(live), name: getEffectiveOwnerName(live), avatar: live.ownerAvatar || 'av_b1', online: false };
      const ownerInActive = activeMembers.some(mb => mb && mb.uid === ownerInfo.uid);
      const memberRows = [];
      if (ownerInfo.uid && !ownerInActive) {
        memberRows.push({ uid: ownerInfo.uid, name: ownerInfo.name, avatar: ownerInfo.avatar, offlineOwner: true });
      }
      activeMembers.forEach(mb => memberRows.push(mb));
      body.innerHTML = `
        <div class="advp-sec" data-testid="advp-admins-view">
          <div class="advp-sec-hdr">
            <b>Room Admins (${admins.length}/3)</b>
            <small>${amOwner ? 'You are the Room Owner · Tap to appoint/remove' : 'Only Room Owner can appoint/remove Admins'}</small>
          </div>
          <div class="advp-member-list">
            ${memberRows.map(mb => {
              const isOwn = isSingleOwner(live, mb.uid);
              const isAdm = !isOwn && admins.includes(mb.uid);
              return `<div class="advp-member-row">
                <div class="advp-m-left">
                  <b>${esc(mb.name)}</b>
                  <small>${isOwn ? `👑 OWNER · ${mb.offlineOwner ? 'Offline' : 'Online'}` : (isAdm ? '🛡️ ADMIN' : 'Member')}</small>
                </div>
                ${isOwn
                  ? '<span class="pfs-owner-tag">OWNER</span>'
                  : (amOwner
                    ? `<button type="button" class="btn sm ${isAdm ? 'red' : 'gold'}" data-advp-adm="${esc(mb.uid)}" data-advp-adm-make="${isAdm ? '0' : '1'}">${isAdm ? 'Remove' : 'Make Admin'}</button>`
                    : (isAdm ? '<span class="pfs-role-chip admin">ADMIN</span>' : '<span class="advp-badge">Member</span>'))
                }
              </div>`;
            }).join('') || '<div class="mp-empty">No active members in room yet.</div>'}
          </div>
          ${amOwner ? `
            <div class="advp-add-uid-row">
              <input id="advpAddAdminUid" placeholder="Or enter Player UID to appoint Admin..." maxlength="40">
              <button type="button" class="btn sm gold" id="advpAddAdminBtn">Add</button>
            </div>
          ` : ''}
        </div>
      `;
    } else if (activeTab === 'mic') {
      const queue = Array.isArray(live.micOrder) ? live.micOrder : [];
      const inQueue = queue.some(x => x && x.uid === uid);
      const locked = Array.isArray(live.lockedSeats) ? live.lockedSeats : [];
      body.innerHTML = `
        <div class="advp-sec" data-testid="advp-mic-view">
          <div class="advp-sec-hdr">
            <b>Mic Turn Queue (${queue.length})</b>
            <div class="row" style="gap:6px">
              <button type="button" class="btn sm ${inQueue ? 'red' : 'ok'}" id="advpReqMicBtn" data-testid="advp-req-mic-btn">${inQueue ? 'Cancel Request' : '✋ Request Mic'}</button>
              ${amAdmin && queue.length ? '<button type="button" class="btn sm ghost" id="advpClearMicBtn">Clear</button>' : ''}
            </div>
          </div>
          <div class="advp-member-list">
            ${queue.length ? queue.map((q, i) => `
              <div class="advp-member-row">
                <div class="advp-m-left"><b>#${i + 1} ${esc(q.name)}</b><small>Waiting for mic seat</small></div>
                ${amAdmin ? `
                  <div class="row" style="gap:5px">
                    <button type="button" class="btn sm ok" data-advp-grant-mic="${esc(q.uid)}">Grant Mic</button>
                    <button type="button" class="btn sm ghost" data-advp-rm-mic="${esc(q.uid)}">✕</button>
                  </div>
                ` : '<span class="advp-badge">Queued</span>'}
              </div>
            `).join('') : '<div class="mp-empty">Mic order queue is empty. Tap <b>Request Mic</b> to queue up!</div>'}
          </div>
          <div class="advp-sec-hdr" style="margin-top:12px">
            <b>Seat Lock Controls (Seats 1–8)</b>
            <small>${amAdmin ? 'Tap any seat to Lock / Unlock' : 'Owner & Admins only'}</small>
          </div>
          <div class="advp-seat-lock-grid">
            ${[1, 2, 3, 4, 5, 6, 7, 8].map(num => {
              const isL = locked.includes(num);
              return `<button type="button" class="advp-seat-lock-btn ${isL ? 'locked' : ''}" data-advp-lock-seat="${num}">
                <span>${isL ? '🔒' : '🔓'}</span>
                <b>Seat ${num}</b>
              </button>`;
            }).join('')}
          </div>
        </div>
      `;
    } else if (activeTab === 'edit') {
      body.innerHTML = `
        <div class="advp-sec" data-testid="advp-edit-view">
          ${!amAdmin ? '<div class="advp-lock-note">🔒 Only Room Owner or Admins can edit room settings.</div>' : ''}
          <label for="advpEditTitle">Room Name</label>
          <input id="advpEditTitle" maxlength="36" value="${esc(live.title)}" ${amAdmin ? '' : 'disabled'} data-testid="advp-edit-title">
          <div class="crm-two-col" style="margin-top:8px">
            <div>
              <label for="advpEditTag">Category Tag</label>
              <select id="advpEditTag" ${amAdmin ? '' : 'disabled'}>
                ${PARTY_TAGS.map(t => `<option value="${esc(t)}" ${live.tag === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label for="advpEditMode">Room Mode</label>
              <select id="advpEditMode" ${amAdmin ? '' : 'disabled'}>
                ${Object.values(PARTY_MODES_META).map(md => `<option value="${esc(md.id)}" ${live.mode === md.id ? 'selected' : ''}>${esc(md.name)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="crm-two-col" style="margin-top:8px">
            <div>
              <label for="advpEditCover">Room DP</label>
              <select id="advpEditCover" ${amAdmin ? '' : 'disabled'}>
                ${Object.entries(PARTY_COVERS).map(([cid, cv]) => `<option value="${cid}" ${live.cover === cid ? 'selected' : ''}>${cv.glyph} ${cv.name}</option>`).join('')}
              </select>
            </div>
            <div>
              <label>Background &amp; Wallpaper</label>
              <div class="advp-bg-now" data-testid="advp-bg-now" style="padding:9px 12px;border-radius:12px;border:1px solid var(--bd);background:var(--card2);font-size:12.5px;font-weight:700">🎨 ${esc((PARTY_BG_META[getRoomEffectiveBgId(live)] && PARTY_BG_META[getRoomEffectiveBgId(live)].name) || 'Club')}</div>
              <button type="button" class="btn sm gold full" id="advpOpenBgShopBtn" data-testid="advp-open-store-btn" style="margin-top:6px">🎨 Open Wallpaper Store</button>
            </div>
          </div>
          <label for="advpEditPass" style="margin-top:8px">Room Password (Optional · Leave empty for Open Room)</label>
          <input id="advpEditPass" type="text" maxlength="20" value="${esc(live.password || '')}" placeholder="No password (open to everyone)" ${amOwner ? '' : 'disabled'} data-testid="advp-edit-pass">
          <button type="button" class="btn gold full" id="advpSaveEditBtn" data-testid="advp-save-edit-btn" style="margin-top:12px">Save Room Settings</button>
        </div>
      `;
    }
  }

  m.addEventListener('click', (e) => {
    const live = getLive();
    const tBtn = e.target.closest('[data-advp-tab]');
    if (tBtn && tBtn.dataset.advpTab) {
      activeTab = tBtn.dataset.advpTab;
      renderPanel();
      return;
    }
    const jumpBtn = e.target.closest('[data-advp-jump]');
    if (jumpBtn && jumpBtn.dataset.advpJump) {
      activeTab = jumpBtn.dataset.advpJump;
      renderPanel();
      return;
    }

    if (e.target.closest('#advpFollowBtn')) {
      const res = rules && typeof rules.toggleRoomFollower === 'function'
        ? rules.toggleRoomFollower(live, uid, me.name || 'Player')
        : null;
      if (res && res.ok) {
        live.followers = res.followers;
        if (res.xpDelta) live.roomXp = Number(live.roomXp || 0) + res.xpDelta;
        if (live.isOwnedRoom) syncOwnedRoomProfileSnapshot(live);
        persistPartyRoom(live);
        toast(res.following ? '✓ Following this room!' : 'Unfollowed room');
        renderPanel();
      }
      return;
    }

    if (e.target.closest('#advpRallyBtn')) {
      if (!assertRoomPerm(live, 'rally_followers')) return;
      live.lastRallyAt = Date.now();
      live.roomXp = Number(live.roomXp || 0) + 10;
      const fCnt = (live.followers || []).length;
      live.chat = [...(live.chat || []), {
        id: 'rally_' + Date.now().toString(36),
        type: 'sys',
        text: `📣 ${me.name || 'Owner'} sent a Room Rally invite to ${fCnt || 'all'} followers!`,
        ts: Date.now()
      }].slice(-45);
      if (live.isOwnedRoom) syncOwnedRoomProfileSnapshot(live);
      persistPartyRoom(live);
      toast(`📣 Rally invite sent to ${fCnt || 'room'} followers!`);
      renderPanel();
      return;
    }

    if (e.target.closest('#advpBoostBtn')) {
      if (!assertRoomPerm(live, 'toggle_boost')) return;
      live.boostedUntil = Date.now() + 30 * 60 * 1000;
      live.roomXp = Number(live.roomXp || 0) + 20;
      if (live.isOwnedRoom) syncOwnedRoomProfileSnapshot(live);
      persistPartyRoom(live);
      renderPartyHub();
      toast('🚀 Rec Card Boost activated for 30 minutes!');
      renderPanel();
      return;
    }

    if (e.target.closest('#advpGuardBtn')) {
      const res = rules && typeof rules.toggleRoomGuard === 'function'
        ? rules.toggleRoomGuard(live, uid, me.name || 'Player')
        : null;
      if (res && res.ok) {
        live.guards = res.guards;
        if (res.xpDelta) live.roomXp = Number(live.roomXp || 0) + res.xpDelta;
        if (live.isOwnedRoom) syncOwnedRoomProfileSnapshot(live);
        persistPartyRoom(live);
        toast(res.isGuard ? '⚔️ You are now a Room Guard!' : 'Left Room Guard');
        renderPanel();
      }
      return;
    }

    if (e.target.closest('#advpCopyIdBtn')) {
      const idVal = String(live.fixedId || live.shortId);
      if (typeof copyTextClean === 'function') copyTextClean(idVal, 'Room ID');
      else toast('Room ID: ' + idVal);
      return;
    }

    if (e.target.closest('#advpHqBtn')) {
      if (!assertRoomPerm(live, 'toggle_hq')) return;
      live.hqAudio = !live.hqAudio;
      if (live.isOwnedRoom) syncOwnedRoomProfileSnapshot(live);
      persistPartyRoom(live);
      toast(live.hqAudio ? '🎧 High Quality HD Mode enabled' : 'Standard Audio Mode');
      renderPanel();
      return;
    }

    const admBtn = e.target.closest('[data-advp-adm]');
    if (admBtn && admBtn.dataset.advpAdm) {
      const makeAdm = admBtn.dataset.advpAdmMake === '1';
      const res = rules && typeof rules.setRoomAdmin === 'function'
        ? rules.setRoomAdmin(live, uid, admBtn.dataset.advpAdm, makeAdm)
        : null;
      if (!res || !res.ok) return toast(res?.error || 'Only Room Owner can manage Admins');
      live.admins = res.admins;
      if (live.isOwnedRoom) syncOwnedRoomProfileSnapshot(live);
      persistPartyRoom(live);
      toast(makeAdm ? `🛡️ Admin added (${live.admins.length}/3)` : 'Admin removed');
      renderPanel();
      return;
    }

    if (e.target.closest('#advpAddAdminBtn')) {
      const inp = $('#advpAddAdminUid', m);
      const tUid = (inp?.value || '').trim();
      const res = rules && typeof rules.setRoomAdmin === 'function'
        ? rules.setRoomAdmin(live, uid, tUid, true)
        : null;
      if (!res || !res.ok) return toast(res?.error || 'Unable to add Admin');
      live.admins = res.admins;
      if (inp) inp.value = '';
      if (live.isOwnedRoom) syncOwnedRoomProfileSnapshot(live);
      persistPartyRoom(live);
      toast(`🛡️ Admin appointed (${live.admins.length}/3)`);
      renderPanel();
      return;
    }

    if (e.target.closest('#advpReqMicBtn')) {
      const curQ = Array.isArray(live.micOrder) ? live.micOrder : [];
      const inQ = curQ.some(x => x && x.uid === uid);
      const res = rules && typeof rules.updateMicOrderQueue === 'function'
        ? rules.updateMicOrderQueue(live, inQ ? 'cancel' : 'request', uid, uid, me.name || 'Player')
        : null;
      if (res && res.ok) {
        live.micOrder = res.micOrder;
        persistPartyRoom(live);
        toast(inQ ? 'Mic request cancelled' : '✋ Added to Mic Order queue');
        renderPanel();
      }
      return;
    }

    if (e.target.closest('#advpClearMicBtn')) {
      const res = rules && typeof rules.updateMicOrderQueue === 'function'
        ? rules.updateMicOrderQueue(live, 'clear', '', uid)
        : null;
      if (!res || !res.ok) return toast(res?.error || 'Owner or Admins only');
      live.micOrder = [];
      persistPartyRoom(live);
      toast('Mic queue cleared');
      renderPanel();
      return;
    }

    const grantBtn = e.target.closest('[data-advp-grant-mic]');
    if (grantBtn && grantBtn.dataset.advpGrantMic) {
      const targetUid = grantBtn.dataset.advpGrantMic;
      const res = rules && typeof rules.updateMicOrderQueue === 'function'
        ? rules.updateMicOrderQueue(live, 'grant', targetUid, uid)
        : null;
      if (!res || !res.ok) return toast(res?.error || 'Owner or Admins only');
      live.micOrder = res.micOrder;
      // Seat the granted member into the first open Mic seat (Owner stays strictly on Seat 0)
      const isTargetOwner = isSingleOwner(live, targetUid);
      const openMic = isTargetOwner
        ? 0
        : [1, 2, 3].find(k => !live.seats[String(k)] && !(live.lockedSeats || []).includes(k));
      const mInfo = live.members && live.members[targetUid];
      if (openMic != null && mInfo) {
        const nextSeats = { ...(live.seats || {}) };
        Object.keys(nextSeats).forEach(k => { if (nextSeats[k] && nextSeats[k].uid === targetUid) delete nextSeats[k]; });
        nextSeats[String(openMic)] = {
          uid: targetUid,
          name: mInfo.name || 'Player',
          avatar: mInfo.avatar || 'av_b1',
          frame: mInfo.frame || 'none',
          muted: false,
          speaking: true,
          joinedAt: Date.now(),
          lastSeen: Date.now(),
          connected: true
        };
        live.seats = normalizePartySeats(nextSeats, live);
      }
      persistPartyRoom(live, { fullReplace: true });
      toast('🎙️ Granted mic turn!');
      renderPanel();
      return;
    }

    const rmMicBtn = e.target.closest('[data-advp-rm-mic]');
    if (rmMicBtn && rmMicBtn.dataset.advpRmMic) {
      const res = rules && typeof rules.updateMicOrderQueue === 'function'
        ? rules.updateMicOrderQueue(live, 'remove', rmMicBtn.dataset.advpRmMic, uid)
        : null;
      if (!res || !res.ok) return toast(res?.error || 'Owner or Admins only');
      live.micOrder = res.micOrder;
      persistPartyRoom(live);
      renderPanel();
      return;
    }

    const lockSeatBtn = e.target.closest('[data-advp-lock-seat]');
    if (lockSeatBtn && lockSeatBtn.dataset.advpLockSeat) {
      if (!assertRoomPerm(live, 'lock_seat')) return;
      const num = Number(lockSeatBtn.dataset.advpLockSeat);
      const cur = new Set(Array.isArray(live.lockedSeats) ? live.lockedSeats : []);
      if (cur.has(num)) cur.delete(num);
      else cur.add(num);
      live.lockedSeats = [...cur].sort((a, b) => a - b);
      if (live.isOwnedRoom) syncOwnedRoomProfileSnapshot(live);
      persistPartyRoom(live);
      toast(cur.has(num) ? `🔒 Seat ${num} locked` : `🔓 Seat ${num} unlocked`);
      renderPanel();
      return;
    }

    if (e.target.closest('#advpOpenBgShopBtn')) {
      m.close();
      openVrBackgroundShopModal(live);
      return;
    }

    if (e.target.closest('#advpSaveEditBtn')) {
      if (!assertRoomPerm(live, 'edit_settings')) return;
      const nextTitle = ($('#advpEditTitle', m)?.value || '').trim().slice(0, 36);
      const nextTag = $('#advpEditTag', m)?.value || live.tag;
      const nextMode = $('#advpEditMode', m)?.value || live.mode;
      const nextCover = $('#advpEditCover', m)?.value || live.cover;
      const nextBg = live.background; // wallpaper is changed only through the Wallpaper Store (purchase / level rules apply)
      const prevMode = live.mode;
      if (nextTitle) live.title = nextTitle;
      live.tag = nextTag;
      if (nextMode !== prevMode) {
        if (window.PartyModeStages && typeof window.PartyModeStages.onModeWillChange === 'function') {
          window.PartyModeStages.onModeWillChange(prevMode, nextMode);
        }
        live.mode = nextMode;
        live.mediaPlayMode = nextMode === 'video' ? 'video' : 'audio';
        live.modeUpdatedAt = Date.now();
      }
      live.cover = nextCover;
      live.background = nextBg;
      if (isSingleOwner(live, uid) && $('#advpEditPass', m)) {
        live.password = ($('#advpEditPass', m).value || '').trim().slice(0, 20);
      }
      if (live.isOwnedRoom) syncOwnedRoomProfileSnapshot(live);
      persistPartyRoom(live);
      if (typeof buildProfile === 'function') buildProfile();
      toast('✓ Room settings saved');
      m.close();
    }
  });

  renderPanel();
}
window.openPartyAdvancedPanel = openPartyAdvancedPanel;

/* ===== Room people list (top-corner eye icon): everyone present, seated or not, with kick for Owner/Admin ===== */
function getRoomPeopleList(rm) {
  const rules = PRR();
  const now = Date.now();
  let list = [];
  try {
    list = rules && typeof rules.getOrderedActiveMembers === 'function'
      ? rules.getOrderedActiveMembers(rm, now, rules.DEFAULT_STALE_MS).slice()
      : [];
  } catch { list = []; }
  const seen = new Set(list.map(m => m.uid));
  Object.keys(rm.seats || {}).forEach((k) => {
    const occ = rm.seats[k];
    if (occ && occ.uid && !seen.has(occ.uid)) {
      seen.add(occ.uid);
      list.push({ uid: occ.uid, name: occ.name, avatar: occ.avatar, frame: occ.frame, seatIdx: Number(k), joinedAt: Number(occ.joinedAt || 0) });
    }
  });
  if (uid && !seen.has(uid)) {
    list.push({ uid, name: (typeof me !== 'undefined' && me && me.name) || 'You', avatar: (typeof me !== 'undefined' && me && me.avatar) || 'av_b1', frame: (typeof me !== 'undefined' && me && me.frame) || 'none', seatIdx: null, joinedAt: now });
  }
  return list;
}

function kickPartyMemberByUid(rm, targetUid, targetName) {
  if (!assertRoomPerm(rm, 'kick_member')) return false;
  if (!targetUid || targetUid === uid) return false;
  if (isSingleOwner(rm, targetUid)) { toast('Room Owner cannot be removed'); return false; }
  if (isRoomAdmin(rm, targetUid) && !isSingleOwner(rm, uid)) { toast('Only the Owner can remove an Admin'); return false; }
  const seatKey = findUserSeatKeyInRoom(rm, targetUid);
  if (seatKey != null && rm.seats) delete rm.seats[String(seatKey)];
  if (rm.members && rm.members[targetUid]) delete rm.members[targetUid];
  rm.kickedUids = [...new Set([...(rm.kickedUids || []), targetUid])];
  rm.chat = [...(rm.chat || []), { id: 'k_' + Date.now().toString(36), type: 'sys', text: `${targetName || 'A guest'} was removed by ${(me && me.name) || 'Admin'}`, ts: Date.now() }].slice(-45);
  persistPartyRoom(rm, { fullReplace: true });
  return true;
}

function openPartyPeopleModal(rm) {
  if (!rm) return;
  const buildHtml = (room) => {
    const people = getRoomPeopleList(room);
    const amMod = canModerateRoom(room);
    const onMic = people.filter(p => p.seatIdx != null && Number.isFinite(Number(p.seatIdx))).length;
    const rows = people.map((p) => {
      const isMe = p.uid === uid;
      const isOwn = isSingleOwner(room, p.uid);
      const isAdm = !isOwn && isRoomAdmin(room, p.uid);
      const seated = p.seatIdx != null && Number.isFinite(Number(p.seatIdx));
      const role = isOwn ? '👑 Owner' : (isAdm ? '🛡️ Admin' : '');
      const where = seated ? `🎙️ Seat ${Number(p.seatIdx) === 0 ? 'Host' : Number(p.seatIdx)}` : '👂 Listening (no seat)';
      const canKick = amMod && !isMe && !isOwn && (!isAdm || isSingleOwner(room, uid));
      return `
        <div class="ppl-row" data-ppl-uid="${esc(p.uid)}">
          <button type="button" class="ppl-main" data-ppl-prof="${esc(p.uid)}">
            <span class="ppl-av">${av({ avatar: p.avatar, frame: p.frame, name: p.name }, 38)}</span>
            <span class="ppl-meta"><b>${esc(p.name || 'Guest')}${isMe ? ' (You)' : ''}</b><small>${esc(role ? role + ' · ' : '')}${esc(where)}</small></span>
          </button>
          ${canKick ? `<button type="button" class="ppl-kick" data-ppl-kick="${esc(p.uid)}" data-ppl-name="${esc(p.name || 'Guest')}">Kick</button>` : ''}
        </div>`;
    }).join('');
    return `
      <div class="ppl-shell" data-testid="vr-people-modal">
        <div class="ppl-summary"><span><b>${people.length}</b> in room</span><span><b>${onMic}</b> on seats</span><span><b>${Math.max(0, people.length - onMic)}</b> listening</span></div>
        <div class="ppl-list">${rows || '<div class="ppl-empty">Nobody here yet</div>'}</div>
        ${amMod ? '<small class="ppl-hint">Owner / Admin can remove guests who join but never take a seat.</small>' : ''}
      </div>`;
  };
  const m = modal('👁 People in Room', buildHtml(rm), 'ppl-modal');
  m.addEventListener('click', (e) => {
    const live = partyRooms.find(r => r && r.id === rm.id) || rm;
    const kb = e.target.closest('[data-ppl-kick]');
    if (kb) {
      const tUid = kb.dataset.pplKick;
      const tName = kb.dataset.pplName;
      if (!confirm(`Remove ${tName} from the room?`)) return;
      if (kickPartyMemberByUid(live, tUid, tName)) {
        toast(`${tName} removed`);
        const row = kb.closest('.ppl-row');
        if (row) row.remove();
      }
      return;
    }
    const pb = e.target.closest('[data-ppl-prof]');
    if (pb && pb.dataset.pplProf) {
      m.close();
      if (typeof openPublicProfile === 'function') openPublicProfile(pb.dataset.pplProf);
    }
  });
}
window.openPartyPeopleModal = openPartyPeopleModal;

function bindPartyRootDelegation(root) {
  if (!root || root.dataset.pfsBound === '1') return;
  root.dataset.pfsBound = '1';

  root.addEventListener('click', async e => {
    const rm = partyRooms.find(r => r.id === activePartyRoomId);
    if (!rm) return;

    if (!e.target.closest('#pfsReactDock') && !e.target.closest('[data-pfs-act="toggle-emoji-dock"]')) {
      const rdOpen = $('#pfsReactDock', root);
      if (rdOpen && !rdOpen.hidden) rdOpen.hidden = true;
    }
    const reactBtn = e.target.closest('[data-react]');
    if (reactBtn && reactBtn.dataset.react) {
      sendPartyReaction(rm, reactBtn.dataset.react);
      { const rd = $('#pfsReactDock', root); if (rd) rd.hidden = true; }
      return;
    }

    const sit = e.target.closest('[data-sit]');
    if (sit) {
      const sIdx = Number(sit.dataset.sit);
      if (window.PartyRoomExtras && typeof window.PartyRoomExtras.openSeatTapActionSheet === 'function') {
        window.PartyRoomExtras.openSeatTapActionSheet(rm, sIdx);
      } else {
        partyTakeSeat(rm, sIdx);
      }
      return;
    }

    const occ = e.target.closest('[data-seat-uid]');
    if (occ) {
      const sIdx = Number(occ.dataset.seatIdx);
      if (window.PartyRoomExtras && typeof window.PartyRoomExtras.openSeatTapActionSheet === 'function') {
        window.PartyRoomExtras.openSeatTapActionSheet(rm, sIdx);
      } else {
        openSeatModModal(rm, sIdx);
      }
      return;
    }

    const quickYtBtn = e.target.closest('[data-pfs-quick-yt]');
    if (quickYtBtn && quickYtBtn.dataset.pfsQuickYt) {
      selectPartyYouTubePreset(rm, quickYtBtn.dataset.pfsQuickYt);
      return;
    }

    const vidActBtn = e.target.closest('[data-vid-act]');
    if (vidActBtn && vidActBtn.dataset.vidAct) {
      PartyVideoSync.handleAction(rm, vidActBtn.dataset.vidAct);
      return;
    }

    const vidSyncBtn = e.target.closest('[data-vid-sync]');
    if (vidSyncBtn) {
      PartyVideoSync.handleAction(rm, 'toggle');
      return;
    }

    const vrProfBtn = e.target.closest('[data-vr-prof]');
    if (vrProfBtn && vrProfBtn.dataset.vrProf) {
      e.stopPropagation();
      if (typeof openPublicProfile === 'function') openPublicProfile(vrProfBtn.dataset.vrProf);
      return;
    }

    const delMsgBtn = e.target.closest('[data-del-pmsg]');
    if (delMsgBtn && delMsgBtn.dataset.delPmsg) {
      deletePartyChatMessage(rm, delMsgBtn.dataset.delPmsg);
      return;
    }

    const actBtn = e.target.closest('[data-pfs-act]');
    if (!actBtn) return;
    const act = actBtn.dataset.pfsAct;
    const extras = window.PartyRoomExtras || null;

    if (act === 'exit-room' || act === 'close') {
      closePartyRoom();
    } else if (act === 'minimize') {
      minimizePartyRoom();
    } else if (act === 'open-room-info') {
      if (extras) extras.openPartyRoomInfoModal(rm, 'overview');
    } else if (act === 'open-room-level') {
      if (extras) extras.openPartyRoomInfoModal(rm, 'perks');
    } else if (act === 'open-room-bg') {
      openVrBackgroundShopModal(rm);
    } else if (act === 'edit-room-rules') {
      if (extras && typeof extras.openRoomRulesEditModal === 'function') extras.openRoomRulesEditModal(rm);
    } else if (act === 'open-room-menu') {
      if (extras) extras.openPartyRoomMenuDrawer(rm);
    } else if (act === 'open-full-settings') {
      if (extras) extras.openPartyFullSettingsModal(rm);
      else openPartyAdvancedPanel(rm, 'edit');
    } else if (act === 'open-daily-tasks') {
      if (extras) extras.openPartyDailyTasksModal(rm);
    } else if (act === 'open-create-pk') {
      if (extras) extras.openPartyCreatePkModal(rm);
    } else if (act === 'open-whos-winner') {
      if (extras) extras.openPartyWhosWinnerModal(rm);
    } else if (act === 'open-volume') {
      if (extras) extras.openRoomVolumeModal(rm);
    } else if (act === 'toggle-music-drawer') {
      rm._musicDrawerOpen = !rm._musicDrawerOpen;
      renderFullScreenPartyRoom();
    } else if (act === 'open-people') {
      openPartyPeopleModal(rm);
    } else if (act === 'toggle-emoji-dock') {
      const dock = $('#pfsReactDock', root);
      if (dock) dock.hidden = !dock.hidden;
    } else if (act === 'audio-toggle') {
      if (!assertRoomPerm(rm, 'control_playlist')) return;
      const posNow = currentSharedMusicPos(rm);
      rm.musicPlaying = !rm.musicPlaying;
      stampMusicSync(rm, posNow, rm.musicPlaying);
      PartyAudioPlayer.setPlaying(rm.musicPlaying);
      persistPartyRoom(rm);
    } else if (act === 'audio-prev') {
      if (!assertRoomPerm(rm, 'control_playlist')) return;
      previousRoomQueue(rm);
    } else if (act === 'audio-next') {
      if (!assertRoomPerm(rm, 'control_playlist')) return;
      advanceRoomQueue(rm);
    } else if (act.startsWith('pk-')) {
      if (extras) extras.handleRoomPkAction(rm, act);
    } else if (act.startsWith('mode-')) {
      if (window.PartyModeStages && typeof window.PartyModeStages.handleAction === 'function') {
        window.PartyModeStages.handleAction(rm, act, actBtn);
      }
    } else if (act === 'open-advanced') {
      openPartyAdvancedPanel(rm, 'perks');
    } else if (act === 'open-invite') {
      openPartyInviteModal(rm);
    } else if (act === 'open-music') {
      openPartyMusicModal(rm);
    } else if (act === 'open-audio-queue') {
      openPartyMusicModal(rm, { initialTab: 'ordered' });
    } else if (act === 'open-modes') {
      openPartyModesModal(rm);
    } else if (act === 'open-add-video') {
      if (!assertRoomPerm(rm, 'control_playlist')) return;
      openPartyVideoModal(rm);
    } else if (act === 'open-add-video-paste') {
      if (!assertRoomPerm(rm, 'control_playlist')) return;
      openPartyVideoModal(rm, { openPaste: true });
    } else if (act === 'open-playlist') {
      openPartyPlaylistDrawer(rm);
    } else if (act === 'leave-seat') {
      partyLeaveSeat(rm);
    } else if (act === 'toggle-speaker') {
      partySpeakerOn = !partySpeakerOn;
      PartyWebRtcMesh.syncSpeaker(partySpeakerOn);
      PartyAudioPlayer.syncSpeaker(partySpeakerOn);
      PartyVideoSync.syncSpeaker(partySpeakerOn);
      renderFullScreenPartyRoom();
    } else if (act === 'retry-mic') {
      await PartyWebRtcMesh.retryMic();
    } else if (act === 'open-mic-device') {
      const devices = await PartyWebRtcMesh.listAudioInputs();
      const snap = PartyWebRtcMesh.getMicStatusSnapshot(rm);
      const st = PartyWebRtcMesh.getAudioPipelineState();
      const devListHtml = devices.length
        ? devices.map(d => {
            const isSel = st.selectedDeviceId === d.deviceId || (st.selectedDeviceId === 'default' && d.deviceId === 'default');
            return `<button type="button" class="pfs-mic-dev-opt ${isSel ? 'active' : ''}" data-pick-mic-dev="${esc(d.deviceId)}">
              <span>🎙️ ${esc(d.label)}</span>
              ${isSel ? '<b class="pfs-mic-dev-tag">Active</b>' : ''}
            </button>`;
          }).join('')
        : `<div class="pfs-mic-dev-empty">Default system microphone will be used once permission is granted.</div>`;
      const dm = modal('🎙️ Microphone & Voice Audio', `
        <div class="pfs-mic-modal" data-testid="vr-mic-device-modal">
          <div class="pfs-mic-modal-stat state-${esc(snap.state)}">
            <div>
              <b>Status: ${esc(snap.label)}</b>
              <small>${esc(snap.subLabel || 'Voice processing active')}</small>
            </div>
            ${snap.showRetry ? '<button type="button" class="btn sm gold" id="micModalRetryBtn">Retry Mic</button>' : ''}
          </div>
          <div class="pfs-mic-proc-grid">
            <span class="pfs-mic-proc-chip">✓ Echo Cancel</span>
            <span class="pfs-mic-proc-chip">✓ Noise Suppress</span>
            <span class="pfs-mic-proc-chip">✓ Auto Gain</span>
          </div>
          <label class="pfs-mic-dev-hd">Audio Input Device</label>
          <div class="pfs-mic-dev-list">${devListHtml}</div>
        </div>
      `);
      const rBtn = $('#micModalRetryBtn', dm);
      if (rBtn) {
        rBtn.onclick = async () => {
          dm.close();
          await PartyWebRtcMesh.retryMic();
        };
      }
      dm.querySelectorAll('[data-pick-mic-dev]').forEach(btn => {
        btn.onclick = async () => {
          const id = btn.dataset.pickMicDev;
          dm.close();
          await PartyWebRtcMesh.switchAudioInput(id);
        };
      });
    } else if (act === 'toggle-mic') {
      const key = findUserSeatKeyInRoom(rm, uid);
      if (key == null || !isMicSeatIndex(Number(key), rm)) {
        return toast('Sit on a Mic Seat (0-3 or Owner Side Seat) to speak; other seats are Listeners');
      }
      if (root.dataset.micToggleBusy === '1') return;
      root.dataset.micToggleBusy = '1';
      try {
        const curSnap = PartyWebRtcMesh.getMicStatusSnapshot(rm);
        const shouldEnable = Boolean(rm.seats[key].muted) || curSnap.state === 'blocked';
        if (shouldEnable) {
          const micOk = await PartyWebRtcMesh.enableMic(true, { hqAudio: Boolean(rm.hqAudio), fromToggle: true, forceRecapture: curSnap.state === 'blocked' });
          if (!micOk) {
            rm.seats[key].muted = true;
            rm.seats[key].speaking = false;
            persistPartyRoom(rm);
            PartyWebRtcMesh.syncMicUiDom(rm);
            return;
          }
          rm.seats[key].muted = false;
          rm.seats[key].speaking = true;
          PartyWebRtcMesh.syncMicPeers(rm);
        } else {
          PartyWebRtcMesh.setMicMuted(true);
          rm.seats[key].muted = true;
          rm.seats[key].speaking = false;
        }
        PartyWebRtcMesh.syncMicUiDom(rm);
        persistPartyRoom(rm);
      } finally {
        root.dataset.micToggleBusy = '0';
      }
    } else if (act === 'send-chat') {
      const inp = $('#pfsChatIn', root);
      const txt = (inp?.value || '').trim();
      if (!txt) return;
      inp.value = '';
      sendPartyChatMessage(rm, txt);
    } else if (act === 'open-gift') {
      if (typeof openGiftSendModal === 'function') {
        const other = Object.values(rm.seats || {}).find(x => x && x.uid !== uid);
        openGiftSendModal(other ? other.uid : null, { allowPickPlayer: true, inPartyRoom: rm.id });
      }
    }
  });

  root.addEventListener('input', e => {
    const scrub = e.target.closest('[data-audio-scrub]');
    if (!scrub) return;
    PartyAudioPlayer.setScrubbing(true);
    const timeEl = root.querySelector('[data-audio-time]');
    if (timeEl) {
      const cur = Math.max(0, Math.floor(Number(scrub.value) || 0));
      const parts = String(timeEl.textContent || '').split('/');
      const rhs = (parts[1] || '0:00').trim();
      timeEl.textContent = `${Math.floor(cur / 60)}:${String(cur % 60).padStart(2, '0')} / ${rhs}`;
    }
  });

  root.addEventListener('change', e => {
    const scrub = e.target.closest('[data-audio-scrub]');
    if (!scrub) return;
    PartyAudioPlayer.setScrubbing(false);
    PartyAudioPlayer.seekTo(Number(scrub.value) || 0);
    {
      const liveRm = partyRooms.find(r => r && r.id === activePartyRoomId);
      if (liveRm && liveRm.musicUrl && (assertRoomPerm(liveRm, 'control_playlist', { silent: true }) || canSeekActiveMp3(liveRm))) {
        stampMusicSync(liveRm, Number(scrub.value) || 0, Boolean(liveRm.musicPlaying));
        persistPartyRoom(liveRm, { silentRender: true });
      }
    }
  });

  root.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    const inp = e.target.closest('#pfsChatIn');
    if (!inp) return;
    e.preventDefault();
    const rm = partyRooms.find(r => r.id === activePartyRoomId);
    if (!rm) return;
    const txt = (inp.value || '').trim();
    if (!txt) return;
    inp.value = '';
    sendPartyChatMessage(rm, txt);
  });
}

function openPartyInviteModal(rm) {
  if (!rm) return;
  const code = String(rm.shortId || rm.id).toUpperCase();
  const url = typeof buildRoomInviteUrl === 'function'
    ? buildRoomInviteUrl({ type: 'party', roomId: rm.id, roomCode: code })
    : `?party=${encodeURIComponent(rm.id)}&room=${encodeURIComponent(code)}`;
  const shareTxt = `🎙️ Join my Voice Room "${rm.title || 'Voice Lounge'}"! Room Code: ${code} ${url}`;
  const onlineFriends = typeof getRealOnlineUsers === 'function' ? getRealOnlineUsers() : [];

  const m = modal('👥 Invite to Voice Room', `
    <div class="jki-shell">
      <div class="jki-code-card">
        <div class="jki-code-meta">
          <small class="jki-lbl">VOICE ROOM CODE</small>
          <b class="jki-code">${esc(code)}</b>
        </div>
        <div class="jki-code-actions">
          <button type="button" class="btn sm gold" id="prInvCopy">Copy</button>
          <button type="button" class="btn sm ok" id="prInvWorld">World Chat</button>
        </div>
      </div>
      <div class="jki-sec-row">
        <span class="jki-sec-title">Online Friends</span>
        <small class="jki-sec-cnt">${onlineFriends.length} online</small>
      </div>
      <div class="jki-friend-list" id="prInvList">
        ${onlineFriends.length ? onlineFriends.slice(0, 14).map(u => {
          const act = typeof getUserLiveActivity === 'function' ? getUserLiveActivity(u) : { label: 'Online' };
          return `<div class="jki-friend-row">
            <div class="jki-f-left">
              <span class="sg-av-presence-wrap">${av(u, 36)}<span class="sg-online-dot sm"></span></span>
              <div class="jki-f-info"><b>${esc(u.name)}</b><small>${esc(act.label)}</small></div>
            </div>
            <button type="button" class="btn sm ok" data-pr-inv="${esc(u.uid)}">Invite</button>
          </div>`;
        }).join('') : '<div class="jki-empty">No online friends available. Share to World Chat!</div>'}
      </div>
    </div>
  `, 'jki-modal');

  if ($('#prInvCopy', m)) {
    $('#prInvCopy', m).onclick = () => {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(shareTxt).catch(() => {});
      toast(`Voice Room invite (${code}) copied!`);
    };
  }
  if ($('#prInvWorld', m)) {
    $('#prInvWorld', m).onclick = () => {
      if (typeof sendWorldMsg === 'function') {
        sendWorldMsg(shareTxt, { type: 'party_invite', gameId: 'party', gameName: rm.title || 'Voice Room', roomId: rm.id, roomCode: code, url });
      }
      toast('Posted clickable Voice Room invite to World Chat!');
    };
  }
  const list = $('#prInvList', m);
  if (list) {
    list.onclick = (e) => {
      const b = e.target.closest('[data-pr-inv]');
      if (!b || b.disabled) return;
      const fr = onlineFriends.find(x => x.uid === b.dataset.prInv);
      if (!fr) return;
      b.disabled = true;
      b.textContent = 'Invited ✓';
      if (typeof sendUniversalRoomInviteToDm === 'function') {
        sendUniversalRoomInviteToDm(fr, { type: 'party', gameId: 'party', gameName: rm.title || 'Voice Room', roomId: rm.id, roomCode: code, text: shareTxt });
      }
      toast(`Invited ${fr.name} to "${rm.title}"!`);
    };
  }
}
window.openPartyInviteModal = openPartyInviteModal;

function migratePartyRoomsIdentity(prevUid, nextUid) {
  const fromId = String(prevUid || '').trim();
  const toId = String(nextUid || '').trim();
  if (!fromId || !toId || fromId === toId) return;

  let anyChanged = false;
  if (me && me.ownedRoom && me.ownedRoom.ownerUid === fromId) {
    me.ownedRoom.ownerUid = toId;
    if (typeof saveMe === 'function') saveMe();
  }

  partyRooms.forEach(rm => {
    if (!rm || rm.status === 'closed') return;
    let touched = false;
    if (rm.hostUid === fromId) { rm.hostUid = toId; touched = true; }
    if (rm.activeHostUid === fromId) { rm.activeHostUid = toId; touched = true; }
    if (rm.ownerUid === fromId) { rm.ownerUid = toId; touched = true; }

    if (rm.seats && typeof rm.seats === 'object') {
      Object.keys(rm.seats).forEach(k => {
        if (rm.seats[k] && rm.seats[k].uid === fromId) {
          rm.seats[k] = { ...rm.seats[k], uid: toId };
          touched = true;
        }
      });
    }

    if (rm.members && typeof rm.members === 'object' && rm.members[fromId]) {
      const prevMem = rm.members[fromId];
      const existingNext = rm.members[toId] || {};
      rm.members[toId] = {
        ...existingNext,
        ...prevMem,
        uid: toId,
        seatIdx: prevMem.seatIdx != null ? prevMem.seatIdx : (existingNext.seatIdx != null ? existingNext.seatIdx : null),
        lastSeen: Math.max(Number(prevMem.lastSeen || 0), Number(existingNext.lastSeen || 0), Date.now()),
        connected: true
      };
      delete rm.members[fromId];
      touched = true;
    }

    if (Array.isArray(rm.admins) && rm.admins.includes(fromId)) {
      rm.admins = [...new Set(rm.admins.map(a => (a === fromId ? toId : a)))];
      touched = true;
    }
    if (Array.isArray(rm.followers)) {
      rm.followers.forEach(f => {
        if (f && f.uid === fromId) { f.uid = toId; touched = true; }
      });
    }
    if (Array.isArray(rm.blocklist)) {
      rm.blocklist.forEach(b => {
        if (b && b.uid === fromId) { b.uid = toId; touched = true; }
      });
    }
    if (Array.isArray(rm.kickedUids) && rm.kickedUids.includes(fromId)) {
      rm.kickedUids = [...new Set(rm.kickedUids.map(x => (x === fromId ? toId : x)))];
      touched = true;
    }

    if (touched) {
      anyChanged = true;
      rm.seats = normalizePartySeats(rm.seats);
      rm.updatedAt = Date.now();
      persistPartyRoom(rm, { fullReplace: true });
    }
  });

  if (anyChanged && activePartyRoomId) {
    renderFullScreenPartyRoom();
  }
}
window.migratePartyRoomsIdentity = migratePartyRoomsIdentity;

function appendPartyRoomGift(roomId, evObj) {
  if (!roomId || !evObj) return;
  const rm = partyRooms.find(r => r && r.id === roomId && r.status !== 'closed');
  if (!rm) return;
  const now = Date.now();
  const giftName = evObj.giftName || evObj.giftId || 'Gift';
  const qty = Math.max(1, Number(evObj.qty || 1));
  const fromName = evObj.fromName || (me && me.name) || 'Player';
  const toName = evObj.toName || 'Room';
  const totalCoins = Math.max(10, Number(evObj.totalCoins || evObj.coins || evObj.charm || 20));

  rm.chat = [...(rm.chat || []), {
    id: 'gft_' + now.toString(36),
    type: 'sys',
    text: `🎁 ${fromName} sent ${qty}× ${giftName} to ${toName}!`,
    ts: now
  }].slice(-45);

  if (rm.pk && rm.pk.status === 'active' && rm.pk.scoring === 'gifts' && window.PartyRoomExtrasRules && typeof window.PartyRoomExtrasRules.applyPkPoints === 'function') {
    const targetSide = (evObj.toUid && rm.seats && rm.seats['1'] && rm.seats['1'].uid === evObj.toUid) ? 'blue' : 'red';
    const res = window.PartyRoomExtrasRules.applyPkPoints(rm.pk, targetSide, totalCoins, evObj.fromUid || uid, now);
    if (res && res.ok) rm.pk = res.pk;
  }

  if (window.PartyRoomExtras && typeof window.PartyRoomExtras.trackRoomDailyEvent === 'function') {
    window.PartyRoomExtras.trackRoomDailyEvent('task_gift');
  }
  persistPartyRoom(rm);
}
window.appendPartyRoomGift = appendPartyRoomGift;

window.PartyRoomController = {
  getRooms: () => partyRooms,
  getActiveRoomId: () => activePartyRoomId,
  getMinimizedRoomId: () => minimizedPartyRoomId,
  runLifecycleSweep: runRoomLifecycleSweep,
  sendReaction: sendPartyReaction,
  sendChat: sendPartyChatMessage,
  openMusicModal: (rm) => openPartyMusicModal(rm || partyRooms.find(r => r && r.id === activePartyRoomId)),
  openVideoModal: (rm, opts) => openPartyVideoModal(rm || partyRooms.find(r => r && r.id === activePartyRoomId), opts),
  openPlaylistDrawer: (rm) => openPartyPlaylistDrawer(rm || partyRooms.find(r => r && r.id === activePartyRoomId)),
  openAdvancedPanel: (rm, tab) => openPartyAdvancedPanel(rm || partyRooms.find(r => r && r.id === activePartyRoomId), tab),
  openAdvancedUnlock: (pre) => openAdvancedRoomUnlockModal(pre),
  openMyOwnedRoom: () => openMyOwnedPartyRoom(),
  migrateUserUid: migratePartyRoomsIdentity,
  getAudioState: () => PartyAudioPlayer.getState(),
  getAudioElement: () => PartyAudioPlayer.getAudioElement(),
  setAudioWakeLock: (enabled) => PartyAudioPlayer.setWakeLockEnabled(enabled),
  minimize: minimizePartyRoom,
  close: closePartyRoom
};
