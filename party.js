"use strict";
/* =====================================================================
   STUDY GAME — CLEAN MODULAR PARTY ROOM CONTROLLER (v76)
   · Sleek translucent/transparent glass panels & clean seat slots
   · Strict Step 2 Queue & Playback Ownership via PartyQueueRules:
     - Any active member can add songs/videos to the room queue
     - Track adder (addedByUid), Room Admin, or Owner can seek that item
     - Only Room Owner or Admin can play/pause, skip, reorder, or remove
       another user's track
   · Zero auto-pause/reset on member join/leave/seat/UI updates
   · Immediate hardware mic release on mute, seat leave/change, or exit
   · Full compatibility with Home, Profile, Gifts, Chat, Arena, Firebase,
     PartyModeStages, PartyRoomExtras, PartyAudioPlayer, PartyVideoSync,
     and PartyWebRtcMesh
   ===================================================================== */

const PARTY_MODES_META = {
  normal: { id: 'normal', name: 'Normal', icon: '🎙️', desc: 'Voice lounge with live mic seats + listener seats' },
  acquaint: { id: 'acquaint', name: 'Acquaint', icon: '💞', desc: 'Couple & icebreaker spotlight stage' },
  auction: { id: 'auction', name: 'Auction', icon: '🔨', desc: 'Live coin bidding & spotlight auction' },
  video: { id: 'video', name: 'Video', icon: '🎬', desc: 'Synced YouTube & direct video watch party' },
  games: { id: 'games', name: 'Games', icon: '🎮', desc: 'Quick social mini-games on stage' }
};

const PARTY_COVERS = {
  aurora: { name: 'Aurora Lounge', bg: 'linear-gradient(135deg,#0ea5e9,#6366f1)', glyph: '✦' },
  sunset: { name: 'Sunset Velvet', bg: 'linear-gradient(135deg,#f97316,#db2777)', glyph: '☀' },
  emerald: { name: 'Mint Studio', bg: 'linear-gradient(135deg,#10b981,#0284c7)', glyph: '❖' },
  midnight: { name: 'Royal Night', bg: 'linear-gradient(135deg,#4f46e5,#1e1b4b)', glyph: '☾' },
  gold: { name: 'Golden Gala', bg: 'linear-gradient(135deg,#f59e0b,#b45309)', glyph: '♛' }
};

const PARTY_TAGS = ['Friends', 'Music', 'Game', 'Chats'];
const PARTY_LOBBY_CATEGORIES = ['All', 'Friends', 'Music', 'Video', 'Game', 'Chats'];

const PRR = () => (typeof window !== 'undefined' && window.PartyRoomRules ? window.PartyRoomRules : null);
const PMC = () => (typeof window !== 'undefined' && window.PartyMediaCatalog ? window.PartyMediaCatalog : null);
const PQR = () => (typeof window !== 'undefined' && window.PartyQueueRules ? window.PartyQueueRules : null);
const SGR = () => (typeof window !== 'undefined' && window.ShowGamesRules ? window.ShowGamesRules : null);
const BGR = () => (typeof window !== 'undefined' && window.BgAudioRules ? window.BgAudioRules : null);

const PARTY_BG_META = (() => {
  const list = (PRR() && Array.isArray(PRR().ROOM_BACKGROUNDS)) ? PRR().ROOM_BACKGROUNDS : [];
  const map = {};
  list.forEach(b => { if (b && b.id) map[b.id] = b; });
  if (!map.club) {
    map.club = {
      id: 'club',
      name: 'Club',
      minLevel: 1,
      ownedUnlock: true,
      accent: '#60a5fa',
      css: 'radial-gradient(ellipse 90% 48% at 50% -6%, rgba(59,130,246,.28), transparent 62%), linear-gradient(172deg,#151e34 0%,#1d2946 48%,#141c2f 100%)',
      lightCss: 'radial-gradient(ellipse 90% 48% at 50% -6%, rgba(56,189,248,.32), transparent 62%), linear-gradient(172deg,#d8e9fc 0%,#e5effd 48%,#dce6f8 100%)'
    };
  }
  return map;
})();

const PARTY_LS_KEY = 'sg_party_rooms';
const PARTY_THEME_LS_KEY = 'sg_party_room_theme_v1';

let partyRooms = [];
let activePartyRoomId = null;
let minimizedPartyRoomId = null;
let activeLobbyCategory = 'All';
let partySpeakerOn = true;
let partyHeartbeatTimer = 0;
let partyShellDelegatesBound = false;
let lastRoomRenderSig = '';
let lastChatSig = '';
let lastAudioBarSig = '';
let lastHdrSig = '';

/* ===== Core Room State Helpers ===== */
function parseYouTubeVideoId(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
  const ytAud = s.match(/^yt-audio:\/\/([a-zA-Z0-9_-]{11})$/i);
  if (ytAud) return ytAud[1];
  const m = s.match(/(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i);
  return m ? m[1] : '';
}

function getCurrentVrRoomId() {
  return activePartyRoomId || minimizedPartyRoomId || null;
}

function isVrSessionActive() {
  return Boolean(getCurrentVrRoomId());
}

function getEffectiveOwnerUid(rm) {
  if (!rm) return '';
  const prr = PRR();
  if (prr && typeof prr.getEffectiveOwnerUid === 'function') return prr.getEffectiveOwnerUid(rm);
  return String((rm.isOwnedRoom || rm.isAdvanced) ? (rm.ownerUid || rm.creatorUid || rm.hostUid || '') : (rm.activeHostUid || rm.hostUid || '')).trim();
}

function isSingleOwner(rm, u) {
  if (!rm) return false;
  const target = String(u || (typeof uid !== 'undefined' ? uid : '')).trim();
  if (!target) return false;
  const prr = PRR();
  if (prr && typeof prr.isRoomOwner === 'function') return prr.isRoomOwner(rm, target);
  return getEffectiveOwnerUid(rm) === target;
}

function isRoomAdmin(rm, u) {
  if (!rm) return false;
  const target = String(u || (typeof uid !== 'undefined' ? uid : '')).trim();
  if (!target) return false;
  if (isSingleOwner(rm, target)) return true;
  const prr = PRR();
  if (prr && typeof prr.isRoomAdminOnly === 'function') return prr.isRoomAdminOnly(rm, target);
  return Array.isArray(rm.admins) && rm.admins.includes(target);
}

function canModerateRoom(rm) {
  const myUid = typeof uid !== 'undefined' ? uid : '';
  return isRoomAdmin(rm, myUid);
}

function assertRoomPerm(rm, action) {
  if (!rm) return false;
  if (canModerateRoom(rm)) return true;
  const labels = {
    change_mode: 'Only Room Owner or Admin can switch room mode',
    edit_settings: 'Only Room Owner or Admin can edit room settings',
    lock_seat: 'Only Room Owner or Admin can open or close seats',
    mute_member: 'Only Room Owner or Admin can mute other speakers',
    kick_member: 'Only Room Owner or Admin can remove members',
    manage_admins: 'Only the Room Owner can manage Admins'
  };
  if (typeof toast === 'function') toast(`🔒 ${labels[action] || 'Room Owner or Admin permission required'}`);
  return false;
}

function isMicSeatIndex(idx, rm) {
  const prr = PRR();
  if (prr && typeof prr.isMicEligibleSeat === 'function') return prr.isMicEligibleSeat(idx, rm);
  const n = Number(idx);
  return (n >= 0 && n <= 8) || (n === 9 && Boolean(rm && rm.ownerSideSeat));
}

function normalizePartySeats(seats, rm) {
  const prr = PRR();
  if (prr && typeof prr.sanitizeRoomSeats === 'function') {
    const ownerId = rm ? getEffectiveOwnerUid(rm) : '';
    return prr.sanitizeRoomSeats(seats || {}, ownerId, { ownerSideSeat: Boolean(rm && rm.ownerSideSeat) });
  }
  return seats && typeof seats === 'object' ? { ...seats } : {};
}

function findUserSeatKeyInRoom(rm, u) {
  if (!rm || !rm.seats) return null;
  const target = String(u || (typeof uid !== 'undefined' ? uid : '')).trim();
  if (!target) return null;
  for (const [k, s] of Object.entries(rm.seats)) {
    if (s && s.uid === target) return String(k);
  }
  return null;
}

function getRoomPlaylist(rm) {
  if (!rm) return [];
  if (Array.isArray(rm.queue) && rm.queue.length) return rm.queue;
  if (Array.isArray(rm.musicQueue) && rm.musicQueue.length) return rm.musicQueue;
  return [];
}

function getEffectiveRoomTheme(rm) {
  const prr = PRR();
  const saved = typeof ls !== 'undefined' ? ls.get(PARTY_THEME_LS_KEY, '') : '';
  const raw = (rm && rm.roomTheme) || saved || 'default';
  return prr && typeof prr.normalizeRoomTheme === 'function' ? prr.normalizeRoomTheme(raw) : String(raw || 'default');
}

function getCleanCustomBg(rm) {
  if (!rm || typeof rm !== 'object') return '';
  const raw = String(rm.customBackgroundUrl || rm.customBgUrl || '').trim();
  if (!raw || raw.length > 350000 || /[\r\n"<>()\\]/.test(raw)) return '';
  if (/^https?:\/\/[^\s]+$/i.test(raw) || /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(raw)) {
    return raw;
  }
  return '';
}

function resolveRoomBackdropCss(rm) {
  const prr = PRR();
  if (prr && typeof prr.resolveRoomBackdropCss === 'function') {
    const themeId = getEffectiveRoomTheme(rm);
    const resolved = prr.resolveRoomBackdropCss({
      ...rm,
      customBackgroundUrl: getCleanCustomBg(rm)
    }, themeId);
    if (resolved) return resolved;
  }
  const themeId = getEffectiveRoomTheme(rm);
  const bgId = (rm && rm.background) || 'club';
  const info = PARTY_BG_META[bgId] || PARTY_BG_META.club;
  let css = themeId === 'light' && info && info.lightCss ? info.lightCss : (info && info.css) || '';
  const safeCustom = getCleanCustomBg(rm);
  if (bgId === 'custom' && safeCustom) {
    const veil = themeId === 'light'
      ? 'linear-gradient(180deg, rgba(241,245,255,.78), rgba(226,232,248,.86))'
      : 'linear-gradient(180deg, rgba(10,14,26,.68), rgba(10,14,26,.82))';
    css = `${veil}, url("${safeCustom}") center / cover no-repeat`;
  } else if (themeId === 'dark') {
    css = 'radial-gradient(ellipse 84% 46% at 50% -6%, rgba(99,102,241,.2), transparent 62%), linear-gradient(172deg,#0a0f1c 0%,#11192c 54%,#090d17 100%)';
  } else if (themeId === 'gradient') {
    css = 'radial-gradient(ellipse 88% 46% at 22% 4%, rgba(192,132,252,.28), transparent 58%), radial-gradient(circle at 82% 76%, rgba(56,189,248,.22), transparent 52%), linear-gradient(155deg,#1e1b4b 0%,#3b1d6c 48%,#0f355c 100%)';
  }
  if (window.PartyModeStages && typeof window.PartyModeStages.getModeBackdropOverride === 'function') {
    css = window.PartyModeStages.getModeBackdropOverride(rm, css, themeId) || css;
  }
  return css;
}

function applyRoomThemeInPlace(rm, themeId, opts) {
  const prr = PRR();
  const clean = prr && typeof prr.normalizeRoomTheme === 'function' ? prr.normalizeRoomTheme(themeId) : String(themeId || 'default');
  if (rm) rm.roomTheme = clean;
  if (typeof ls !== 'undefined') ls.set(PARTY_THEME_LS_KEY, clean);
  const shell = document.getElementById('pfsShellRoot');
  if (shell && rm) {
    shell.dataset.roomTheme = clean;
    shell.classList.toggle('is-light-theme', clean === 'light');
    shell.style.background = resolveRoomBackdropCss(rm);
  }
  if (!(opts && opts.skipPersist) && rm) persistPartyRoom(rm, { silentRender: true });
  return { ok: true, theme: clean };
}

function applyRoomBackgroundInPlace(rm, bgId, customUrl) {
  if (!rm) return { ok: false };
  const nextBg = bgId || 'club';
  if (customUrl !== undefined) {
    const cleanUrl = getCleanCustomBg({ customBackgroundUrl: customUrl });
    rm.customBackgroundUrl = cleanUrl;
    rm.customBgUrl = cleanUrl;
  }
  rm.background = nextBg;
  const shell = document.getElementById('pfsShellRoot');
  if (shell) shell.style.background = resolveRoomBackdropCss(rm);
  const info = PARTY_BG_META[nextBg];
  return { ok: true, id: nextBg, name: (info && info.name) || nextBg };
}

/* ===== Profile Appearance & Equipped Animated Frames ===== */
function resolvePartyUserProfile(entry, opts) {
  const o = opts || {};
  const raw = entry && typeof entry === 'object' ? entry : {};
  const targetUid = String(raw.uid || o.uid || '').trim();
  const isMe = Boolean(targetUid && typeof uid !== 'undefined' && targetUid === uid);
  const liveUser = isMe && typeof me !== 'undefined' && me
    ? me
    : (typeof users !== 'undefined' && Array.isArray(users) && targetUid ? users.find(u => u && u.uid === targetUid) : null);

  const prr = PRR();
  if (prr && typeof prr.resolveSeatProfileAppearance === 'function') {
    const res = prr.resolveSeatProfileAppearance(raw, {
      ...o,
      uid: targetUid,
      currentUid: typeof uid !== 'undefined' ? uid : '',
      currentUser: typeof me !== 'undefined' && me ? me : null,
      usersList: typeof users !== 'undefined' && Array.isArray(users) ? users : []
    });
    const frame = res.frame || (liveUser && liveUser.frame) || raw.frame || o.fallbackFrame || 'none';
    const avatar = res.avatar || (liveUser && liveUser.avatar) || raw.avatar || o.fallbackAvatar || 'av_b1';
    const name = res.name || (liveUser && liveUser.name) || raw.name || o.fallbackName || 'Player';
    const badges = Array.isArray(res.badges) ? res.badges : [];
    return {
      ...res,
      uid: targetUid,
      name,
      avatar,
      frame,
      badges,
      userForAvatar: { ...(liveUser || {}), uid: targetUid, name, avatar, frame }
    };
  }
  const name = (liveUser && liveUser.name) || raw.name || o.fallbackName || 'Player';
  const avatar = (liveUser && liveUser.avatar) || raw.avatar || o.fallbackAvatar || 'av_b1';
  const frame = (liveUser && liveUser.frame) || raw.frame || o.fallbackFrame || 'none';
  return {
    uid: targetUid,
    name,
    avatar,
    frame,
    badges: [],
    userForAvatar: { ...(liveUser || {}), uid: targetUid, name, avatar, frame }
  };
}

function renderPartyUserBadgesHtml(badges) {
  if (!Array.isArray(badges) || !badges.length) return '';
  return `<div class="pfs-u-badges">${badges.slice(0, 2).map(b => `<span class="pfs-u-bdg ${esc(b.tone || '')}">${b.icon ? `${esc(b.icon)} ` : ''}${esc(b.label || '')}</span>`).join('')}</div>`;
}

/* ===== Persistence & Isolated Member Updates (NEVER pause/overwrite audio or video) ===== */
function isFakeOrStalePartyRoom(rm) {
  if (!rm || !rm.id) return true;
  if (rm.status === 'closed') return true;
  if (String(rm.id).startsWith('pr_seed_') && rm.isDemo) return true;
  if (rm.isOwnedRoom || rm.isAdvanced) return false;
  if (rm.expiresAt && Number(rm.expiresAt) <= Date.now()) return true;
  return false;
}

function savePartyRoomsLocal() {
  try {
    if (typeof ls !== 'undefined') ls.set(PARTY_LS_KEY, partyRooms);
  } catch {}
}

function loadPartyRoomsLocal() {
  try {
    const raw = typeof ls !== 'undefined' ? ls.get(PARTY_LS_KEY, []) : [];
    if (Array.isArray(raw)) {
      partyRooms = raw.filter(r => r && r.id && !isFakeOrStalePartyRoom(r)).map(sanitizeRoomObject);
    }
  } catch {
    partyRooms = [];
  }
}

function sanitizeRoomObject(rm) {
  const now = Date.now();
  const cleanCustomBg = getCleanCustomBg(rm);
  const base = {
    id: rm.id || ('pr_' + now.toString(36) + '_' + Math.random().toString(36).slice(2, 5)),
    shortId: rm.shortId || rm.fixedId || String(100000 + (Math.floor(Math.random() * 899999))),
    fixedId: rm.fixedId || '',
    title: String(rm.title || 'Voice Party Room').trim().slice(0, 48),
    tag: PARTY_TAGS.includes(rm.tag) ? rm.tag : 'Friends',
    mode: PARTY_MODES_META[rm.mode] ? rm.mode : 'normal',
    mediaPlayMode: rm.mediaPlayMode || (rm.mode === 'video' ? 'video' : 'audio'),
    cover: PARTY_COVERS[rm.cover] ? rm.cover : 'aurora',
    background: PARTY_BG_META[rm.background] ? rm.background : 'club',
    customBackgroundUrl: cleanCustomBg,
    customBgUrl: cleanCustomBg,
    roomTheme: rm.roomTheme || 'default',
    hostUid: rm.hostUid || '',
    hostName: rm.hostName || 'Host',
    activeHostUid: rm.activeHostUid || rm.hostUid || '',
    ownerUid: rm.ownerUid || rm.hostUid || '',
    ownerName: rm.ownerName || rm.hostName || 'Host',
    ownerAvatar: rm.ownerAvatar || '',
    ownerFrame: rm.ownerFrame || 'none',
    isOwnedRoom: Boolean(rm.isOwnedRoom || rm.isAdvanced),
    isAdvanced: Boolean(rm.isAdvanced || rm.isOwnedRoom),
    admins: Array.isArray(rm.admins) ? rm.admins.filter(Boolean).slice(0, 3) : [],
    members: rm.members && typeof rm.members === 'object' ? { ...rm.members } : {},
    seats: rm.seats && typeof rm.seats === 'object' ? { ...rm.seats } : {},
    lockedSeats: Array.isArray(rm.lockedSeats) ? rm.lockedSeats.map(Number).filter(Number.isFinite) : [],
    kickedUids: Array.isArray(rm.kickedUids) ? rm.kickedUids : [],
    blocklist: Array.isArray(rm.blocklist) ? rm.blocklist : [],
    followers: Array.isArray(rm.followers) ? rm.followers : [],
    queue: Array.isArray(rm.queue) ? rm.queue : (Array.isArray(rm.musicQueue) ? rm.musicQueue : []),
    queueIndex: Number.isFinite(Number(rm.queueIndex)) ? Number(rm.queueIndex) : Number(rm.musicQueueIndex || 0),
    musicQueue: Array.isArray(rm.musicQueue) ? rm.musicQueue : (Array.isArray(rm.queue) ? rm.queue : []),
    musicQueueIndex: Number.isFinite(Number(rm.musicQueueIndex)) ? Number(rm.musicQueueIndex) : Number(rm.queueIndex || 0),
    musicUrl: String(rm.musicUrl || ''),
    musicTrackId: String(rm.musicTrackId || ''),
    musicTitle: String(rm.musicTitle || ''),
    musicArtist: String(rm.musicArtist || ''),
    musicThumb: String(rm.musicThumb || ''),
    musicDuration: String(rm.musicDuration || ''),
    musicDurationSec: Number(rm.musicDurationSec || 0),
    musicPlaying: Boolean(rm.musicPlaying),
    audioSync: rm.audioSync || null,
    videoSync: rm.videoSync || null,
    youtubeId: String(rm.youtubeId || ''),
    videoTitle: String(rm.videoTitle || ''),
    volume: Number.isFinite(Number(rm.volume)) ? Number(rm.volume) : 75,
    hqAudio: Boolean(rm.hqAudio),
    partnerSeat: Boolean(rm.partnerSeat),
    ownerSideSeat: Boolean(rm.ownerSideSeat),
    giftSoundsOn: rm.giftSoundsOn !== false,
    rallyReceiveOn: rm.rallyReceiveOn !== false,
    roomRules: String(rm.roomRules || (PRR() ? PRR().DEFAULT_ROOM_RULES : 'Be respectful on mic · Keep chat friendly & spam-free.')),
    roomXp: Number(rm.roomXp || 0),
    boostedUntil: Number(rm.boostedUntil || 0),
    chat: Array.isArray(rm.chat) ? rm.chat.slice(-45) : [],
    operationLog: Array.isArray(rm.operationLog) ? rm.operationLog.slice(-40) : [],
    pkSession: rm.pkSession || null,
    acquaintState: rm.acquaintState || null,
    auctionState: rm.auctionState || null,
    gamesStageState: rm.gamesStageState || null,
    createdAt: Number(rm.createdAt || now),
    updatedAt: Number(rm.updatedAt || now)
  };
  base.seats = normalizePartySeats(base.seats, base);
  return base;
}

function touchMyMemberInRoom(rm, now) {
  if (!rm || typeof uid === 'undefined' || !uid) return;
  const ts = now || Date.now();
  if (!rm.members || typeof rm.members !== 'object') rm.members = {};
  const seatKey = findUserSeatKeyInRoom(rm, uid);
  const myName = (typeof me !== 'undefined' && me && me.name) || 'Player';
  const myAv = (typeof me !== 'undefined' && me && me.avatar) || 'av_b1';
  const myFrame = (typeof me !== 'undefined' && me && me.frame) || 'none';
  rm.members[uid] = {
    ...(rm.members[uid] || {}),
    uid,
    name: myName,
    avatar: myAv,
    frame: myFrame,
    seatIdx: seatKey != null ? Number(seatKey) : null,
    joinedAt: Number((rm.members[uid] && rm.members[uid].joinedAt) || ts),
    lastSeen: ts
  };
  if (seatKey != null && rm.seats && rm.seats[seatKey]) {
    rm.seats[seatKey].name = myName;
    rm.seats[seatKey].avatar = myAv;
    rm.seats[seatKey].frame = myFrame;
    rm.seats[seatKey].lastSeen = ts;
  }
}

function persistPartyMemberPatch(rm, opts) {
  if (!rm || !rm.id) return;
  const o = opts || {};
  const now = Date.now();
  rm.updatedAt = now;
  savePartyRoomsLocal();

  if (!String(rm.id).startsWith('pr_seed_') && typeof online !== 'undefined' && online && typeof db !== 'undefined' && db && typeof F !== 'undefined' && F && typeof F.updateDoc === 'function') {
    const patch = { members: rm.members || {}, updatedAt: now };
    if (o.includeSeats) patch.seats = rm.seats || {};
    if (o.includeHost) {
      patch.activeHostUid = rm.activeHostUid || rm.hostUid || '';
      patch.hostName = rm.hostName || '';
    }
    Promise.resolve(F.updateDoc(F.doc(db, 'party_rooms', rm.id), patch)).catch(() => {});
  }
  if (!o.silentRender) {
    if (activePartyRoomId === rm.id) renderFullScreenPartyRoom();
    renderPartyHub();
  }
}

function persistPartyRoom(rm, opts) {
  if (!rm || !rm.id) return;
  const o = opts || {};
  const cleanCustomBg = getCleanCustomBg(rm);
  if (cleanCustomBg) {
    rm.customBackgroundUrl = cleanCustomBg;
    rm.customBgUrl = cleanCustomBg;
  }
  rm.updatedAt = Date.now();
  rm.seats = normalizePartySeats(rm.seats, rm);
  const idx = partyRooms.findIndex(r => r && r.id === rm.id);
  if (idx >= 0) partyRooms[idx] = rm;
  else partyRooms.unshift(rm);
  savePartyRoomsLocal();

  if (!String(rm.id).startsWith('pr_seed_') && typeof online !== 'undefined' && online && typeof db !== 'undefined' && db && typeof F !== 'undefined' && F && typeof F.setDoc === 'function') {
    const cleanDoc = JSON.parse(JSON.stringify(rm));
    Promise.resolve(F.setDoc(F.doc(db, 'party_rooms', rm.id), cleanDoc, { merge: !o.fullReplace })).catch(() => {});
  }
  if (!o.silentRender) {
    if (activePartyRoomId === rm.id) renderFullScreenPartyRoom();
    renderPartyHub();
  }
}

function ingestPartyRooms(list) {
  const now = Date.now();
  const sgr = SGR();
  const bgr = BGR();
  const incoming = Array.isArray(list) ? list.filter(r => r && r.id && !isFakeOrStalePartyRoom(r)) : [];
  const prevById = new Map(partyRooms.map(r => [r.id, r]));
  const curVrId = getCurrentVrRoomId();

  const merged = incoming.map(raw => {
    const next = sanitizeRoomObject(raw);
    const prev = prevById.get(next.id);
    if (prev) {
      const keptCustom = getCleanCustomBg(next) || getCleanCustomBg(prev);
      if (keptCustom) {
        next.customBackgroundUrl = keptCustom;
        next.customBgUrl = keptCustom;
        if (next.background !== 'custom' && prev.background === 'custom' && (!next.updatedAt || next.updatedAt <= (prev.updatedAt || 0) + 5000)) {
          next.background = 'custom';
        }
      }
    }
    if (prev && next.id === curVrId) {
      if (sgr && typeof sgr.resolveSafeVideoSyncState === 'function') {
        const safeV = sgr.resolveSafeVideoSyncState(prev, next, now);
        if (safeV && safeV.usePrev && safeV.videoSync) {
          next.videoSync = safeV.videoSync;
          next.youtubeId = safeV.videoSync.videoId || prev.youtubeId || next.youtubeId;
          next.videoTitle = prev.videoTitle || next.videoTitle;
        }
      }
      if (bgr && typeof bgr.resolveSafeAudioSyncState === 'function') {
        const safeA = bgr.resolveSafeAudioSyncState(prev, next, now);
        if (safeA && safeA.usePrev && safeA.audioSync) {
          next.audioSync = safeA.audioSync;
          next.musicUrl = safeA.audioSync.url || prev.musicUrl || next.musicUrl;
          next.musicTrackId = safeA.audioSync.trackId || prev.musicTrackId || next.musicTrackId;
          next.musicTitle = prev.musicTitle || next.musicTitle;
          next.musicArtist = prev.musicArtist || next.musicArtist;
          next.musicThumb = prev.musicThumb || next.musicThumb;
          next.musicPlaying = Boolean(safeA.audioSync.playing);
        }
      }
    }
    return next;
  });

  if (curVrId && !merged.some(r => r.id === curVrId) && prevById.has(curVrId)) {
    merged.unshift(prevById.get(curVrId));
  }

  partyRooms = merged;
  savePartyRoomsLocal();
  renderPartyHub();

  if (curVrId) {
    const activeRm = partyRooms.find(r => r && r.id === curVrId);
    if (activeRm) {
      if (activeRm.mode === 'video' && activeRm.mediaPlayMode !== 'audio') {
        const vSlot = document.getElementById('pfsVideoSlot');
        if (vSlot && activePartyRoomId === curVrId && typeof PartyVideoSync !== 'undefined') {
          PartyVideoSync.syncRoom(activeRm, vSlot);
        }
      } else if (typeof PartyAudioPlayer !== 'undefined') {
        PartyAudioPlayer.syncFromRoom(activeRm, { source: 'snapshot' });
      }
      if (typeof PartyWebRtcMesh !== 'undefined') {
        PartyWebRtcMesh.syncMicPeers(activeRm);
      }
      if (activePartyRoomId === curVrId) {
        renderFullScreenPartyRoom();
      } else if (minimizedPartyRoomId === curVrId) {
        renderMinimizedVrPill(activeRm);
      }
    }
  }
}

/* ===== Lifecycle Sweep ===== */
function runRoomLifecycleSweep(roomOrId, opts) {
  const o = opts || {};
  const rm = typeof roomOrId === 'string'
    ? partyRooms.find(r => r && r.id === roomOrId)
    : roomOrId;
  if (!rm) return { changed: false };
  const prr = PRR();
  const bgr = BGR();
  const audioSt = typeof PartyAudioPlayer !== 'undefined' ? PartyAudioPlayer.getState() : null;
  const skipSelfEvict = bgr && typeof bgr.shouldSkipStaleSelfEviction === 'function'
    ? bgr.shouldSkipStaleSelfEviction({
        isHidden: typeof document !== 'undefined' && document.visibilityState === 'hidden',
        isAudioPlaying: Boolean(audioSt && audioSt.playing),
        hasActiveTrack: Boolean(audioSt && audioSt.hasActiveTrack)
      })
    : false;
  if (skipSelfEvict && getCurrentVrRoomId() === rm.id) {
    touchMyMemberInRoom(rm, Date.now());
  }
  if (prr && typeof prr.sweepRoomLifecycle === 'function') {
    const res = prr.sweepRoomLifecycle(rm, { now: Date.now(), localUid: typeof uid !== 'undefined' ? uid : '' });
    if (res && res.changed) {
      rm.members = res.members || rm.members;
      rm.seats = normalizePartySeats(res.seats || rm.seats, rm);
      if (res.activeHostUid) rm.activeHostUid = res.activeHostUid;
      if (!o.skipPersist) persistPartyMemberPatch(rm, { includeSeats: true, includeHost: true, silentRender: Boolean(o.silentRender) });
    }
    return res || { changed: false };
  }
  return { changed: false };
}

/* ===== Seats & Mic Management (Seats 1-8 + Zero "Mic Busy") ===== */
async function partyTakeSeat(rm, seatIdx) {
  if (!rm) return;
  const idx = Number(seatIdx);
  if (!Number.isFinite(idx)) return;
  if (idx === 0 && !isSingleOwner(rm, uid)) {
    return typeof toast === 'function' && toast('🔒 Seat 0 is reserved for the Room Owner');
  }
  if (Array.isArray(rm.lockedSeats) && rm.lockedSeats.includes(idx) && !canModerateRoom(rm)) {
    return typeof toast === 'function' && toast(`🔒 Seat ${idx} is closed`);
  }
  const existing = rm.seats && rm.seats[String(idx)];
  if (existing && existing.uid && existing.uid !== uid) {
    return typeof toast === 'function' && toast(`${existing.name || 'Someone'} is already on Seat ${idx}`);
  }

  const prevKey = findUserSeatKeyInRoom(rm, uid);
  const wasOnMic = prevKey != null && isMicSeatIndex(Number(prevKey), rm);
  const willBeOnMic = isMicSeatIndex(idx, rm);

  if (typeof PartyWebRtcMesh !== 'undefined' && (wasOnMic && !willBeOnMic)) {
    PartyWebRtcMesh.releaseMicStream({ clearBlocked: true });
  }

  if (rm.seats) {
    Object.keys(rm.seats).forEach(k => {
      if (rm.seats[k] && rm.seats[k].uid === uid) delete rm.seats[k];
    });
  } else {
    rm.seats = {};
  }

  const now = Date.now();
  const myProf = resolvePartyUserProfile({ uid });
  rm.seats[String(idx)] = {
    uid,
    name: myProf.name,
    avatar: myProf.avatar,
    frame: myProf.frame || 'none',
    muted: true,
    speaking: false,
    joinedAt: now,
    lastSeen: now
  };
  touchMyMemberInRoom(rm, now);
  persistPartyMemberPatch(rm, { includeSeats: true });

  if (willBeOnMic && typeof PartyWebRtcMesh !== 'undefined') {
    const ok = await PartyWebRtcMesh.enableMic(true, { hqAudio: Boolean(rm.hqAudio), autoJoin: true });
    if (rm.seats && rm.seats[String(idx)] && rm.seats[String(idx)].uid === uid) {
      rm.seats[String(idx)].muted = !ok;
      rm.seats[String(idx)].speaking = ok;
      persistPartyMemberPatch(rm, { includeSeats: true });
    }
    if (ok) {
      PartyWebRtcMesh.syncMicPeers(rm);
      if (typeof PartyWebRtcMesh.unlockRemoteVoicePlayback === 'function') {
        PartyWebRtcMesh.unlockRemoteVoicePlayback();
      }
    }
  }
  if (window.PartyRoomExtras && typeof window.PartyRoomExtras.trackRoomDailyEvent === 'function') {
    window.PartyRoomExtras.trackRoomDailyEvent('task_mic');
  }
}

function partyLeaveSeat(rm) {
  if (!rm) return;
  if (typeof PartyWebRtcMesh !== 'undefined') {
    PartyWebRtcMesh.releaseMicStream({ clearBlocked: true });
  }
  if (rm.seats) {
    Object.keys(rm.seats).forEach(k => {
      if (rm.seats[k] && rm.seats[k].uid === uid) delete rm.seats[k];
    });
  }
  touchMyMemberInRoom(rm, Date.now());
  persistPartyMemberPatch(rm, { includeSeats: true });
  if (typeof toast === 'function') toast('Moved to listener mode · Mic released');
}

async function toggleMyMicInRoom(rm) {
  if (!rm) return;
  const seatKey = findUserSeatKeyInRoom(rm, uid);
  if (seatKey == null || !isMicSeatIndex(Number(seatKey), rm)) {
    const pref = isSingleOwner(rm, uid) ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : [1, 2, 3, 4, 5, 6, 7, 8];
    const free = pref.find(i => !(rm.seats && rm.seats[String(i)]) && !(Array.isArray(rm.lockedSeats) && rm.lockedSeats.includes(i)));
    if (free != null) {
      await partyTakeSeat(rm, free);
    } else if (typeof toast === 'function') {
      toast('All mic seats are occupied — tap a seat to check');
    }
    return;
  }

  const occ = rm.seats[seatKey];
  const nextMuted = !occ.muted;
  if (nextMuted) {
    if (typeof PartyWebRtcMesh !== 'undefined') PartyWebRtcMesh.setMicMuted(true);
    occ.muted = true;
    occ.speaking = false;
    persistPartyMemberPatch(rm, { includeSeats: true });
    return;
  }

  if (typeof PartyWebRtcMesh !== 'undefined') {
    const snap = PartyWebRtcMesh.getMicStatusSnapshot(rm);
    const ok = await PartyWebRtcMesh.enableMic(true, {
      hqAudio: Boolean(rm.hqAudio),
      fromToggle: true,
      forceRecapture: Boolean(snap && snap.state === 'blocked')
    });
    occ.muted = !ok;
    occ.speaking = ok;
    if (ok) {
      PartyWebRtcMesh.syncMicPeers(rm);
      if (typeof PartyWebRtcMesh.unlockRemoteVoicePlayback === 'function') {
        PartyWebRtcMesh.unlockRemoteVoicePlayback();
      }
    }
    PartyWebRtcMesh.syncMicUiDom(rm);
  } else {
    occ.muted = false;
    occ.speaking = true;
  }
  persistPartyMemberPatch(rm, { includeSeats: true });
}

/* ===== Queue & Playback Controller (Step 2 Ownership Rules) ===== */
function syncRoomQueueAndPlayback(rm, track, opts) {
  if (!rm) return;
  const o = opts || {};
  const isVideo = Boolean(
    (track && (track.kind === 'youtube' || track.kind === 'direct_video' || track.kind === 'yt_search')) ||
    o.mediaType === 'video'
  );

  if (isVideo && track) {
    rm.mode = 'video';
    rm.mediaPlayMode = 'video';
    rm.youtubeId = track.videoId || parseYouTubeVideoId(track.url || track.videoUrl || '');
    rm.videoTitle = track.title || 'Room Video';
    if (typeof PartyAudioPlayer !== 'undefined') PartyAudioPlayer.stop();
    const kind = track.kind === 'direct_video' ? 'direct' : (rm.youtubeId ? 'youtube' : 'search');
    const vsPatch = {
      kind,
      videoId: rm.youtubeId || '',
      videoUrl: kind === 'direct' ? (track.videoUrl || track.url || '') : '',
      searchQuery: kind === 'search' ? (track.searchQuery || track.title || '') : '',
      playing: o.playNow !== false,
      seekSec: 0,
      durationSec: Number(track.durationSec || 0),
      addedByUid: String(track.addedByUid || '')
    };
    persistPartyRoom(rm, { silentRender: true });
    if (typeof PartyVideoSync !== 'undefined') {
      PartyVideoSync.broadcastSyncUpdate(rm, vsPatch);
    }
    renderFullScreenPartyRoom(true);
    return;
  }

  if (track) {
    rm.mediaPlayMode = 'audio';
    rm.musicUrl = track.url || '';
    rm.musicTrackId = track.songId || track.id || '';
    rm.musicTitle = track.title || 'Room Audio';
    rm.musicArtist = track.artist || track.channel || 'Room Queue';
    rm.musicThumb = track.thumbnail || track.artworkUrl || '';
    rm.musicDuration = track.duration || '';
    rm.musicDurationSec = Number(track.durationSec || 0);
    rm.musicError = '';
    rm.musicPlaying = o.playNow !== false;
    if (typeof PartyVideoSync !== 'undefined' && rm.mode === 'video') PartyVideoSync.destroy();
    persistPartyRoom(rm, { silentRender: true });
    if (typeof PartyAudioPlayer !== 'undefined') {
      PartyAudioPlayer.broadcastSyncUpdate(rm, {
        url: rm.musicUrl,
        trackId: rm.musicTrackId,
        playing: rm.musicPlaying,
        seekSec: 0,
        durationSec: rm.musicDurationSec,
        addedByUid: String(track.addedByUid || '')
      }, { skipPersist: true });
      PartyAudioPlayer.syncFromRoom(rm, { source: 'local' });
    }
    renderFullScreenPartyRoom();
  }
}

function addTrackToRoomQueue(rm, rawTrack, opts) {
  if (!rm || !rawTrack) return { ok: false, reason: 'Invalid track' };
  const o = opts || {};
  const pqr = PQR();
  const myUid = typeof uid !== 'undefined' ? uid : '';
  const addPerm = pqr ? pqr.canUserAddTrack(rm, myUid) : { allowed: true };
  if (!addPerm.allowed) {
    if (typeof toast === 'function') toast(addPerm.reason || 'Cannot add track');
    return { ok: false, reason: addPerm.reason };
  }

  const cat = PMC();
  const isMod = canModerateRoom(rm);
  const myName = (typeof me !== 'undefined' && me && me.name) || 'Player';
  const enriched = {
    ...rawTrack,
    addedBy: myName,
    addedByUid: myUid
  };
  const playNow = Boolean(o.playNow && isMod);
  const res = cat && typeof cat.enqueueTrack === 'function'
    ? cat.enqueueTrack(rm, enriched, { playNow, allowAutoStart: isMod, addedBy: myName, addedByUid: myUid, playMode: o.mediaType })
    : (() => {
        const q = getRoomPlaylist(rm).slice();
        const track = { id: 'q_' + Date.now().toString(36), ...enriched };
        q.push(track);
        const start = playNow || (q.length === 1 && isMod);
        return {
          ok: true,
          startedNow: start,
          track,
          patch: {
            queue: q,
            musicQueue: q,
            queueIndex: start ? q.length - 1 : (rm.queueIndex || 0),
            musicQueueIndex: start ? q.length - 1 : (rm.musicQueueIndex || 0)
          }
        };
      })();

  if (!res || !res.ok) {
    if (typeof toast === 'function') toast((res && res.error) || 'Could not add to queue');
    return { ok: false, reason: res && res.error };
  }

  const addedTrack = res.track || res.item || enriched;
  Object.assign(rm, res.patch);
  if (res.startedNow) {
    syncRoomQueueAndPlayback(rm, addedTrack, { playNow: true, mediaType: o.mediaType });
    if (typeof toast === 'function') toast(`▶ Playing: ${addedTrack.title}`);
  } else {
    persistPartyRoom(rm);
    if (typeof toast === 'function') toast(`+ Queued: ${addedTrack.title} (you can seek it once playing)`);
  }
  return { ok: true, item: addedTrack, track: addedTrack, startedNow: res.startedNow };
}

function handleQueueItemAction(rm, action, idx) {
  if (!rm) return;
  const pqr = PQR();
  const myUid = typeof uid !== 'undefined' ? uid : '';
  const queue = getRoomPlaylist(rm).slice();
  const curIdx = Number.isFinite(Number(rm.queueIndex)) ? Number(rm.queueIndex) : 0;
  const item = queue[idx];

  if (action === 'play') {
    const perm = pqr ? pqr.canUserControlRoomPlayback(rm, myUid, 'play') : { allowed: canModerateRoom(rm) };
    if (!perm.allowed) return typeof toast === 'function' && toast(`🔒 ${perm.reason}`);
    if (!item) return;
    rm.queueIndex = idx;
    rm.musicQueueIndex = idx;
    syncRoomQueueAndPlayback(rm, item, { playNow: true });
    return;
  }

  if (action === 'move-up' || action === 'move-down') {
    const perm = pqr ? pqr.canUserControlRoomPlayback(rm, myUid, 'reorder') : { allowed: canModerateRoom(rm) };
    if (!perm.allowed) return typeof toast === 'function' && toast(`🔒 ${perm.reason}`);
    const toIdx = action === 'move-up' ? idx - 1 : idx + 1;
    const reordered = pqr && typeof pqr.reorderQueueList === 'function'
      ? pqr.reorderQueueList(queue, curIdx, idx, toIdx)
      : { ok: false };
    if (!reordered.ok) return;
    rm.queue = reordered.queue;
    rm.musicQueue = reordered.queue;
    rm.queueIndex = reordered.queueIndex;
    rm.musicQueueIndex = reordered.queueIndex;
    persistPartyRoom(rm);
    return;
  }

  if (action === 'remove') {
    if (!item) return;
    const perm = pqr ? pqr.canUserRemoveTrack(rm, item, myUid) : { allowed: canModerateRoom(rm) };
    if (!perm.allowed) return typeof toast === 'function' && toast(`🔒 ${perm.reason}`);
    const cat = PMC();
    const removed = cat && typeof cat.removeFromQueue === 'function'
      ? cat.removeFromQueue(rm, idx)
      : null;
    if (removed && removed.ok) {
      Object.assign(rm, removed.patch);
      if (!rm.queue.length) {
        if (typeof PartyAudioPlayer !== 'undefined') PartyAudioPlayer.stop();
        if (typeof PartyVideoSync !== 'undefined') PartyVideoSync.destroy();
      } else if (idx === curIdx) {
        const nextItem = rm.queue[rm.queueIndex] || rm.queue[0];
        if (nextItem) syncRoomQueueAndPlayback(rm, nextItem, { playNow: Boolean(rm.musicPlaying) });
      }
      persistPartyRoom(rm);
      if (typeof toast === 'function') toast(`Removed: ${item.title}`);
    }
  }
}

function handleRoomAudioControl(rm, act, val) {
  if (!rm) return;
  const pqr = PQR();
  const myUid = typeof uid !== 'undefined' ? uid : '';

  if (act === 'audio-back10' || act === 'audio-fwd10' || act === 'audio-seek') {
    const perm = pqr ? pqr.canUserSeekTrack(rm, null, myUid) : { allowed: true };
    if (!perm.allowed) {
      if (typeof toast === 'function') toast(`🔒 ${perm.reason}`);
      return;
    }
    if (typeof PartyAudioPlayer === 'undefined') return;
    const prog = PartyAudioPlayer.getProgress();
    let target = prog.currentSec;
    if (act === 'audio-back10') target = Math.max(0, prog.currentSec - 10);
    else if (act === 'audio-fwd10') target = prog.durationSec > 0 ? Math.min(prog.durationSec, prog.currentSec + 10) : prog.currentSec + 10;
    else target = Math.max(0, Number(val) || 0);

    const clamped = PartyAudioPlayer.seekTo(target);
    PartyAudioPlayer.broadcastSyncUpdate(rm, { seekSec: clamped, playing: Boolean(rm.musicPlaying) }, { fromLocalPlayer: true, targetedOnly: true, silentRender: true });
    return;
  }

  if (act === 'audio-toggle') {
    const perm = pqr ? pqr.canUserControlRoomPlayback(rm, myUid, rm.musicPlaying ? 'pause' : 'play') : { allowed: canModerateRoom(rm) };
    if (!perm.allowed) return typeof toast === 'function' && toast(`🔒 ${perm.reason}`);
    const nextPlay = !rm.musicPlaying;
    rm.musicPlaying = nextPlay;
    if (typeof PartyAudioPlayer !== 'undefined') {
      PartyAudioPlayer.setPlaying(nextPlay);
      PartyAudioPlayer.broadcastSyncUpdate(rm, { playing: nextPlay }, { fromLocalPlayer: true, targetedOnly: true });
    } else {
      persistPartyRoom(rm);
    }
    return;
  }

  if (act === 'audio-next' || act === 'audio-prev') {
    const perm = pqr ? pqr.canUserControlRoomPlayback(rm, myUid, 'skip') : { allowed: canModerateRoom(rm) };
    if (!perm.allowed) return typeof toast === 'function' && toast(`🔒 ${perm.reason}`);
    const cat = PMC();
    const step = cat
      ? (act === 'audio-prev' ? cat.skipPrevInQueue(rm) : cat.skipNextInQueue(rm))
      : null;
    if (step && step.ok && step.track) {
      Object.assign(rm, step.patch);
      syncRoomQueueAndPlayback(rm, step.track, { playNow: true });
    }
  }
}

function handleRoomTrackEnded(rm, mediaType) {
  if (!rm) return;
  const queue = getRoomPlaylist(rm);
  if (queue.length <= 1) return;
  const cat = PMC();
  if (!cat || typeof cat.skipNextInQueue !== 'function') return;
  const step = cat.skipNextInQueue(rm);
  if (step && step.ok && step.track) {
    Object.assign(rm, step.patch);
    syncRoomQueueAndPlayback(rm, step.track, { playNow: true, mediaType });
  }
}

/* ===== Room Open / Minimize / Close ===== */
function stopHeartbeat() {
  if (partyHeartbeatTimer) {
    clearInterval(partyHeartbeatTimer);
    partyHeartbeatTimer = 0;
  }
}

function startHeartbeat(roomId) {
  stopHeartbeat();
  partyHeartbeatTimer = setInterval(() => {
    const rm = partyRooms.find(r => r && r.id === roomId);
    if (!rm) { stopHeartbeat(); return; }
    touchMyMemberInRoom(rm, Date.now());
    persistPartyMemberPatch(rm, { silentRender: true });
  }, 10000);
}

function bindAudioMediaHandlers(roomId) {
  if (typeof PartyAudioPlayer === 'undefined') return;
  const liveRm = () => partyRooms.find(r => r && r.id === roomId);
  PartyAudioPlayer.setOnEnded(() => {
    const rm = liveRm();
    if (rm) handleRoomTrackEnded(rm, 'audio');
  });
  PartyAudioPlayer.setOnError(() => {
    const rm = liveRm();
    if (!rm) return;
    rm.musicError = 'Stream unavailable';
    if (activePartyRoomId === rm.id) renderFullScreenPartyRoom();
  });
  PartyAudioPlayer.setMediaHandlers({
    onPlay: () => {
      const rm = liveRm();
      if (!rm) return;
      if (canModerateRoom(rm)) {
        rm.musicPlaying = true;
        PartyAudioPlayer.setPlaying(true);
        PartyAudioPlayer.broadcastSyncUpdate(rm, { playing: true }, { fromLocalPlayer: true, targetedOnly: true });
      } else {
        PartyAudioPlayer.setPlaying(true);
      }
    },
    onPause: () => {
      const rm = liveRm();
      if (!rm) return;
      if (canModerateRoom(rm)) {
        rm.musicPlaying = false;
        PartyAudioPlayer.setPlaying(false);
        PartyAudioPlayer.broadcastSyncUpdate(rm, { playing: false }, { fromLocalPlayer: true, targetedOnly: true });
      } else {
        PartyAudioPlayer.setPlaying(false);
      }
    },
    onNext: () => { const rm = liveRm(); if (rm) handleRoomAudioControl(rm, 'audio-next'); },
    onPrev: () => { const rm = liveRm(); if (rm) handleRoomAudioControl(rm, 'audio-prev'); },
    onSeek: (sec) => { const rm = liveRm(); if (rm) handleRoomAudioControl(rm, 'audio-seek', sec); }
  });
}

function removeMinimizedVrPill() {
  const pill = document.getElementById('sgMinVrPill');
  if (pill) pill.remove();
}

function renderMinimizedVrPill(rm) {
  removeMinimizedVrPill();
  if (!rm || !minimizedPartyRoomId) return;
  const btn = document.createElement('button');
  btn.id = 'sgMinVrPill';
  btn.type = 'button';
  btn.className = 'pfs-min-pill';
  btn.setAttribute('aria-label', `Return to ${rm.title}`);
  btn.innerHTML = `<span class="pfs-min-dot" aria-hidden="true"></span><b>${esc(rm.title)}</b><small>Tap to return</small>`;
  btn.onclick = () => openPartyRoom(rm.id);
  document.body.appendChild(btn);
}

function openPartyRoom(roomId, opts) {
  const o = opts || {};
  const rm = partyRooms.find(r => r && r.id === roomId);
  if (!rm) {
    if (typeof toast === 'function') toast('Room is no longer active');
    return false;
  }
  const myUid = typeof uid !== 'undefined' ? uid : '';
  if (Array.isArray(rm.kickedUids) && rm.kickedUids.includes(myUid) && !isSingleOwner(rm, myUid)) {
    if (typeof toast === 'function') toast('You are restricted from entering this room');
    return false;
  }

  const prevRoomId = getCurrentVrRoomId();
  if (prevRoomId && prevRoomId !== rm.id) {
    closePartyRoom({ silent: true, switching: true });
  }

  activePartyRoomId = rm.id;
  minimizedPartyRoomId = null;
  removeMinimizedVrPill();
  lastRoomRenderSig = '';
  lastChatSig = '';
  lastAudioBarSig = '';
  lastHdrSig = '';

  const now = Date.now();
  const alreadyMember = Boolean(rm.members && rm.members[myUid]);
  touchMyMemberInRoom(rm, now);
  if (isSingleOwner(rm, myUid) && !findUserSeatKeyInRoom(rm, myUid) && !(rm.seats && rm.seats['0'])) {
    const prof = resolvePartyUserProfile({ uid: myUid });
    rm.seats['0'] = { uid: myUid, name: prof.name, avatar: prof.avatar, frame: prof.frame || 'none', muted: true, speaking: false, joinedAt: now, lastSeen: now };
    rm.members[myUid].seatIdx = 0;
  }

  if (!alreadyMember || !o.silent) {
    persistPartyMemberPatch(rm, { includeSeats: isSingleOwner(rm, myUid), silentRender: true });
  }

  startHeartbeat(rm.id);
  bindAudioMediaHandlers(rm.id);

  const root = document.getElementById('partyFsRoot');
  if (root) {
    root.hidden = false;
    root.classList.add('open');
    document.body.classList.add('party-fs-open', 'party-fs-lock');
  }

  renderFullScreenPartyRoom(true);

  if (rm.mode === 'video' && rm.mediaPlayMode !== 'audio') {
    const vSlot = document.getElementById('pfsVideoSlot');
    if (vSlot && typeof PartyVideoSync !== 'undefined') PartyVideoSync.syncRoom(rm, vSlot);
  } else if (rm.musicUrl && typeof PartyAudioPlayer !== 'undefined') {
    PartyAudioPlayer.setVolume((Number(rm.volume) || 75) / 100);
    PartyAudioPlayer.syncSpeaker(partySpeakerOn);
    PartyAudioPlayer.syncFromRoom(rm, { source: 'snapshot' });
  }
  if (typeof PartyWebRtcMesh !== 'undefined') {
    PartyWebRtcMesh.syncSpeaker(partySpeakerOn);
    PartyWebRtcMesh.syncMicPeers(rm);
  }
  return true;
}

function minimizePartyRoom(opts) {
  const rmId = activePartyRoomId;
  if (!rmId) return;
  const rm = partyRooms.find(r => r && r.id === rmId);
  minimizedPartyRoomId = rmId;
  activePartyRoomId = null;
  const root = document.getElementById('partyFsRoot');
  if (root) {
    root.classList.remove('open');
    root.hidden = true;
    document.body.classList.remove('party-fs-open', 'party-fs-lock');
  }
  if (rm) renderMinimizedVrPill(rm);
  if (!(opts && opts.silent) && typeof toast === 'function') toast('Room minimized — audio stays active');
}

function closePartyRoom(opts) {
  const o = opts || {};
  const rmId = activePartyRoomId || minimizedPartyRoomId;
  stopHeartbeat();
  removeMinimizedVrPill();
  activePartyRoomId = null;
  minimizedPartyRoomId = null;

  if (typeof PartyWebRtcMesh !== 'undefined') PartyWebRtcMesh.cleanup();
  if (typeof PartyVideoSync !== 'undefined') PartyVideoSync.destroy();
  if (typeof PartyAudioPlayer !== 'undefined') PartyAudioPlayer.stop();

  const root = document.getElementById('partyFsRoot');
  if (root) {
    root.classList.remove('open');
    root.hidden = true;
    root.innerHTML = '';
    document.body.classList.remove('party-fs-open', 'party-fs-lock');
  }
  lastRoomRenderSig = '';
  lastChatSig = '';
  lastAudioBarSig = '';
  lastHdrSig = '';

  if (rmId) {
    const rm = partyRooms.find(r => r && r.id === rmId);
    const myUid = typeof uid !== 'undefined' ? uid : '';
    if (rm && myUid) {
      if (rm.members && rm.members[myUid]) delete rm.members[myUid];
      if (rm.seats) {
        Object.keys(rm.seats).forEach(k => {
          if (rm.seats[k] && rm.seats[k].uid === myUid) delete rm.seats[k];
        });
      }
      persistPartyMemberPatch(rm, { includeSeats: true, silentRender: true });
    }
  }
  renderPartyHub();
  if (!o.silent && typeof toast === 'function') toast('Left voice party room');
}

/* ===== Sleek Glass Full-Screen Room Renderer ===== */
function renderSeatTile(rm, idx) {
  const s = rm.seats && rm.seats[String(idx)];
  const locked = Array.isArray(rm.lockedSeats) && rm.lockedSeats.includes(idx);
  const isOwnerSlot = idx === 0;
  const isSideSlot = idx === 9;
  const prr = PRR();
  const ownerInfo = isOwnerSlot && prr && typeof prr.getRoomOwnerDisplayInfo === 'function'
    ? prr.getRoomOwnerDisplayInfo(rm, Date.now(), prr.DEFAULT_STALE_MS)
    : null;

  if (s && s.uid) {
    const prof = resolvePartyUserProfile(s);
    const isOwn = isSingleOwner(rm, s.uid);
    const isAdm = !isOwn && isRoomAdmin(rm, s.uid);
    const micEligible = isMicSeatIndex(idx, rm);
    const roleTag = isOwn ? '<span class="pfs-seat-tag owner">OWNER</span>' : (isAdm ? '<span class="pfs-seat-tag admin">ADMIN</span>' : '');
    const micDot = micEligible ? `<span class="pfs-seat-mic ${s.muted ? 'muted' : 'live'}" aria-hidden="true">${s.muted ? '🔇' : '🎙️'}</span>` : '';
    return `
      <button type="button" class="pfs-seat occupied ${isOwnerSlot ? 'is-owner' : ''} ${s.speaking && !s.muted ? 'is-speaking' : ''}" data-seat-idx="${idx}" data-seat-uid="${esc(s.uid)}" data-testid="vr-seat-${idx}" aria-label="${esc(prof.name)} on Seat ${idx}">
        <div class="pfs-seat-av">
          ${av(prof.userForAvatar, isOwnerSlot ? 54 : 46)}
          ${micDot}
        </div>
        <div class="pfs-seat-name">${esc(prof.name)}</div>
        ${roleTag}
      </button>
    `;
  }

  if (isOwnerSlot && ownerInfo && ownerInfo.uid) {
    const prof = resolvePartyUserProfile({ uid: ownerInfo.uid, name: ownerInfo.name, avatar: ownerInfo.avatar, frame: ownerInfo.frame });
    return `
      <button type="button" class="pfs-seat occupied is-owner is-offline-owner" data-seat-idx="0" data-testid="vr-seat-0" aria-label="Room Owner ${esc(prof.name)}">
        <div class="pfs-seat-av">${av(prof.userForAvatar, 54)}</div>
        <div class="pfs-seat-name">${esc(prof.name)}</div>
        <span class="pfs-seat-tag owner">OWNER</span>
      </button>
    `;
  }

  const label = locked ? 'Closed' : (isSideSlot ? 'Co-Host' : (idx === 1 && rm.partnerSeat ? 'Partner' : (isMicSeatIndex(idx, rm) ? `Mic ${idx}` : `Seat ${idx}`)));
  return `
    <button type="button" class="pfs-seat empty ${locked ? 'locked' : ''} ${isOwnerSlot ? 'is-owner' : ''}" data-seat-idx="${idx}" data-testid="vr-seat-${idx}" aria-label="${esc(label)}">
      <div class="pfs-seat-ring" aria-hidden="true">${locked ? '🔒' : (isSideSlot ? '⭐' : '+')}</div>
      <div class="pfs-seat-name">${esc(label)}</div>
    </button>
  `;
}

function renderChatFeedHtml(rm) {
  const sgr = SGR();
  const list = (Array.isArray(rm.chat) ? rm.chat : []).filter(m => {
    if (!m || !m.text) return false;
    if (sgr && typeof sgr.isHiddenMediaActionLog === 'function' && sgr.isHiddenMediaActionLog(m)) return false;
    return true;
  }).slice(-28);

  if (!list.length) {
    return `<div class="pfs-chat-empty">Welcome to ${esc(rm.title)} · Tap a mic seat or drop a message.</div>`;
  }
  return list.map(m => {
    if (m.type === 'sys' || m.type === 'gift') {
      return `<div class="pfs-chat-line ${m.type === 'gift' ? 'gift' : 'sys'}">${esc(m.text)}</div>`;
    }
    return `<div class="pfs-chat-line"><b class="pfs-chat-author">${esc(m.name || 'Player')}:</b> <span>${esc(m.text)}</span></div>`;
  }).join('');
}

function ensurePartyShellDom(root, rm) {
  if (root.querySelector('#pfsShellRoot')) return;
  const themeId = getEffectiveRoomTheme(rm);
  root.innerHTML = `
    <div id="pfsShellRoot" class="pfs-shell pfs-v14 pfs-glass-v2 ${themeId === 'light' ? 'is-light-theme' : ''}" data-room-theme="${esc(themeId)}" data-testid="vr-room-shell">
      <header id="pfsHdrSlot" class="pfs-hdr"></header>
      <div id="pfsSubbarSlot" class="pfs-subbar"></div>
      <div class="pfs-scroll-body">
        <div id="pfsVideoSlot" class="pfs-slot"></div>
        <div id="pfsAudioSlot" class="pfs-slot"></div>
        <div id="pfsPkSlot" class="pfs-slot"></div>
        <div id="pfsStageSlot" class="pfs-stage-slot"></div>
        <div id="pfsRulesSlot" class="pfs-rules-slot"></div>
        <div id="pfsChatFeed" class="pfs-chat-feed" data-testid="vr-chat-feed"></div>
      </div>
      <div class="pfs-voice-strip tone-muted" data-voice-status-bar data-testid="vr-voice-status" aria-live="polite"></div>
      <div class="pfs-mic-err" data-mic-error-banner hidden></div>
      <footer id="pfsDockSlot" class="pfs-dock" data-testid="vr-bottom-dock"></footer>
      <div id="pfsReactDock" class="pfs-react-pop" hidden></div>
    </div>
  `;
  bindPartyShellEvents(root);
}

function renderFullScreenPartyRoom(force) {
  if (!activePartyRoomId) return;
  const rm = partyRooms.find(r => r && r.id === activePartyRoomId);
  const root = document.getElementById('partyFsRoot');
  if (!rm || !root) return;

  ensurePartyShellDom(root, rm);
  const shell = document.getElementById('pfsShellRoot');
  if (shell) {
    const themeId = getEffectiveRoomTheme(rm);
    shell.dataset.roomTheme = themeId;
    shell.classList.toggle('is-light-theme', themeId === 'light');
    shell.style.background = resolveRoomBackdropCss(rm);
  }

  const onlineCnt = Math.max(1, Object.keys(rm.members || {}).length);
  const modeMeta = PARTY_MODES_META[rm.mode] || PARTY_MODES_META.normal;
  const hdrSig = `${rm.id}|${rm.title}|${rm.fixedId || rm.shortId}|${rm.mode}|${rm.tag}|${onlineCnt}|${rm.isOwnedRoom ? 1 : 0}`;
  if (force || hdrSig !== lastHdrSig) {
    lastHdrSig = hdrSig;
    const hdr = document.getElementById('pfsHdrSlot');
    if (hdr) {
      hdr.innerHTML = `
        <button type="button" class="pfs-hdr-info" data-pfs-act="open-info" data-testid="vr-hdr-info-btn" aria-label="Room info and members">
          <div class="pfs-hdr-cov" style="background:${(PARTY_COVERS[rm.cover] || PARTY_COVERS.aurora).bg}" aria-hidden="true">${(PARTY_COVERS[rm.cover] || PARTY_COVERS.aurora).glyph}</div>
          <div class="pfs-hdr-txt">
            <b data-testid="vr-room-title">${esc(rm.title)}</b>
            <small class="tabular-nums">ID ${esc(rm.fixedId || rm.shortId)} · ${esc(modeMeta.name)} · ${onlineCnt} online</small>
          </div>
        </button>
        <div class="pfs-hdr-acts">
          <button type="button" class="pfs-hdr-btn" data-pfs-act="open-menu" data-testid="vr-menu-btn" aria-label="Room mode and functions" title="Room menu">⋯</button>
          <button type="button" class="pfs-hdr-btn" data-pfs-act="minimize" data-testid="vr-minimize-btn" aria-label="Minimize room" title="Minimize">▁</button>
          <button type="button" class="pfs-hdr-btn danger" data-pfs-act="exit" data-testid="vr-exit-btn" aria-label="Leave room" title="Leave room">✕</button>
        </div>
      `;
    }
  }

  const subbar = document.getElementById('pfsSubbarSlot');
  if (subbar && (force || !subbar.dataset.boundRoom || subbar.dataset.boundRoom !== rm.id + ':' + rm.mode)) {
    subbar.dataset.boundRoom = rm.id + ':' + rm.mode;
    subbar.innerHTML = `
      <button type="button" class="pfs-sub-btn" data-pfs-act="open-music" data-testid="vr-sub-music">♪ Music</button>
      <button type="button" class="pfs-sub-btn" data-pfs-act="open-add-video" data-testid="vr-sub-video">🎬 Video</button>
      <button type="button" class="pfs-sub-btn" data-pfs-act="open-playlist" data-testid="vr-sub-queue">☰ Queue</button>
      <button type="button" class="pfs-sub-btn" data-pfs-act="open-invite" data-testid="vr-sub-invite">👥 Invite</button>
      <button type="button" class="pfs-sub-btn" data-pfs-act="open-daily" data-testid="vr-sub-daily">🧰 Tasks <span class="pfs-sub-badge" data-daily-badge hidden></span></button>
    `;
    if (window.PartyRoomExtras && typeof window.PartyRoomExtras.updateDailyBadgeDom === 'function') {
      window.PartyRoomExtras.updateDailyBadgeDom();
    }
  }

  const vSlot = document.getElementById('pfsVideoSlot');
  if (vSlot) {
    if (rm.mode === 'video' && rm.mediaPlayMode !== 'audio') {
      vSlot.hidden = false;
      if (typeof PartyVideoSync !== 'undefined') PartyVideoSync.syncRoom(rm, vSlot);
    } else {
      if (vSlot.innerHTML) {
        vSlot.innerHTML = '';
        if (typeof PartyVideoSync !== 'undefined') PartyVideoSync.destroy();
      }
      vSlot.hidden = true;
    }
  }

  const aSlot = document.getElementById('pfsAudioSlot');
  if (aSlot) {
    const q = getRoomPlaylist(rm);
    const activeTrack = PQR() ? PQR().getActiveQueueItem(rm) : (q[rm.queueIndex || 0] || null);
    const myUid = typeof uid !== 'undefined' ? uid : '';
    const aPerms = PQR() ? PQR().getTrackPermissions(rm, activeTrack, myUid) : { canSeek: true, canPlay: true };
    const aSig = `${rm.mode}|${rm.mediaPlayMode}|${rm.musicUrl}|${rm.musicTitle}|${rm.musicPlaying ? 1 : 0}|${rm.volume}|${q.length}|${rm.musicError || ''}|${aPerms.canSeek ? 1 : 0}|${aPerms.canPlay ? 1 : 0}|${activeTrack ? activeTrack.addedBy || '' : ''}`;
    if (force || aSig !== lastAudioBarSig) {
      lastAudioBarSig = aSig;
      aSlot.innerHTML = window.PartyRoomExtras && typeof window.PartyRoomExtras.renderRoomAudioStageBar === 'function'
        ? window.PartyRoomExtras.renderRoomAudioStageBar(rm)
        : '';
      if (typeof PartyAudioPlayer !== 'undefined') PartyAudioPlayer.updateProgressDom();
    }
  }

  const pkSlot = document.getElementById('pfsPkSlot');
  if (pkSlot && window.PartyRoomExtras && typeof window.PartyRoomExtras.renderRoomPkStageBanner === 'function') {
    pkSlot.innerHTML = window.PartyRoomExtras.renderRoomPkStageBanner(rm) || '';
  }

  const stageSlot = document.getElementById('pfsStageSlot');
  if (stageSlot) {
    if (window.PartyModeStages && typeof window.PartyModeStages.renderStage === 'function') {
      window.PartyModeStages.renderStage(rm, stageSlot, renderSeatTile, Boolean(force));
    } else {
      const stageSig = JSON.stringify(rm.seats || {}) + '|' + (rm.lockedSeats || []).join(',') + '|' + (rm.ownerSideSeat ? 1 : 0);
      if (force || stageSig !== lastRoomRenderSig) {
        lastRoomRenderSig = stageSig;
        stageSlot.innerHTML = `
          <div class="pfs-owner-solo">${renderSeatTile(rm, 0)}</div>
          <div class="pfs-seats-4col">${[1, 2, 3, 4, 5, 6, 7, 8].map(i => renderSeatTile(rm, i)).join('')}</div>
        `;
      }
    }
  }

  const rulesSlot = document.getElementById('pfsRulesSlot');
  if (rulesSlot && rm.roomRules) {
    const rText = String(rm.roomRules).trim();
    if (rulesSlot.dataset.sig !== rText) {
      rulesSlot.dataset.sig = rText;
      rulesSlot.innerHTML = `<div class="pfs-rules-strip"><span>Room Notice:</span> ${esc(rText)}</div>`;
    }
  }

  const chatFeed = document.getElementById('pfsChatFeed');
  if (chatFeed) {
    const cSig = `${rm.id}|${(rm.chat || []).length}|${rm.chat && rm.chat.length ? rm.chat[rm.chat.length - 1].id : ''}`;
    if (force || cSig !== lastChatSig) {
      lastChatSig = cSig;
      chatFeed.innerHTML = renderChatFeedHtml(rm);
      chatFeed.scrollTop = chatFeed.scrollHeight;
    }
  }

  const dock = document.getElementById('pfsDockSlot');
  if (dock && (force || !dock.querySelector('#pfsChatInput'))) {
    dock.innerHTML = `
      <form id="pfsChatForm" class="pfs-chat-form" autocomplete="off">
        <input id="pfsChatInput" type="text" maxlength="220" placeholder="Say hi..." aria-label="Room chat message" data-testid="vr-chat-input">
        <button type="submit" class="pfs-send-btn" aria-label="Send message">Send</button>
      </form>
      <div class="pfs-dock-btns">
        <button type="button" class="pfs-dock-ico" data-pfs-act="toggle-mic" data-testid="vr-mic-btn" aria-label="Toggle microphone">
          <span data-mic-ico>🎙️</span>
          <span class="pfs-mic-meter" aria-hidden="true"><i data-mic-meter-bar></i><i data-mic-meter-bar></i><i data-mic-meter-bar></i></span>
        </button>
        <button type="button" class="pfs-dock-ico ${partySpeakerOn ? 'live' : 'muted'}" data-pfs-act="toggle-speaker" data-testid="vr-speaker-btn" aria-label="Toggle speaker">${partySpeakerOn ? '🔊' : '🔇'}</button>
        <button type="button" class="pfs-dock-ico" data-pfs-act="toggle-react" aria-label="Send quick reaction">✨</button>
        <button type="button" class="pfs-dock-ico gold" data-pfs-act="open-gift" data-testid="vr-gift-btn" aria-label="Send gift">🎁</button>
      </div>
    `;
  }
  if (typeof PartyWebRtcMesh !== 'undefined') PartyWebRtcMesh.syncMicUiDom(rm);
}

/* ===== Unified Room Event Delegation ===== */
function bindPartyShellEvents(root) {
  if (partyShellDelegatesBound) return;
  partyShellDelegatesBound = true;

  root.addEventListener('pointerdown', () => {
    if (typeof PartyWebRtcMesh !== 'undefined' && typeof PartyWebRtcMesh.unlockRemoteVoicePlayback === 'function') {
      PartyWebRtcMesh.unlockRemoteVoicePlayback();
    }
  }, { passive: true });

  root.addEventListener('submit', (e) => {
    if (e.target && e.target.id === 'pfsChatForm') {
      e.preventDefault();
      const inp = document.getElementById('pfsChatInput');
      const txt = inp ? inp.value.trim() : '';
      if (!txt || !activePartyRoomId) return;
      const rm = partyRooms.find(r => r && r.id === activePartyRoomId);
      if (!rm) return;
      sendPartyChat(rm, txt);
      inp.value = '';
    }
  });

  root.addEventListener('input', (e) => {
    const scrub = e.target.closest('[data-audio-scrub]');
    if (!scrub) return;
    if (typeof PartyAudioPlayer !== 'undefined') {
      PartyAudioPlayer.setScrubbing(true);
      const prog = PartyAudioPlayer.getProgress();
      const tEl = root.querySelector('[data-audio-time]');
      if (tEl) {
        const s = Math.max(0, Math.floor(Number(scrub.value) || 0));
        const d = Math.max(0, Math.floor(prog.durationSec || Number(scrub.max) || 0));
        tEl.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} / ${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}`;
      }
    }
  });

  root.addEventListener('change', (e) => {
    const scrub = e.target.closest('[data-audio-scrub]');
    if (!scrub || !activePartyRoomId) return;
    if (typeof PartyAudioPlayer !== 'undefined') PartyAudioPlayer.setScrubbing(false);
    const rm = partyRooms.find(r => r && r.id === activePartyRoomId);
    if (rm) handleRoomAudioControl(rm, 'audio-seek', Number(scrub.value) || 0);
  });

  root.addEventListener('click', (e) => {
    if (!activePartyRoomId) return;
    const rm = partyRooms.find(r => r && r.id === activePartyRoomId);
    if (!rm) return;

    const seatBtn = e.target.closest('[data-seat-idx]');
    if (seatBtn) {
      const idx = Number(seatBtn.dataset.seatIdx);
      if (window.PartyRoomExtras && typeof window.PartyRoomExtras.openSeatTapActionSheet === 'function') {
        window.PartyRoomExtras.openSeatTapActionSheet(rm, idx);
      } else {
        partyTakeSeat(rm, idx);
      }
      return;
    }

    const pkBtn = e.target.closest('[data-pk-act]');
    if (pkBtn && window.PartyRoomExtras && typeof window.PartyRoomExtras.handleRoomPkAction === 'function') {
      window.PartyRoomExtras.handleRoomPkAction(rm, pkBtn.dataset.pkAct);
      return;
    }

    const reactBtn = e.target.closest('[data-pfs-react]');
    if (reactBtn) {
      sendPartyReaction(rm, reactBtn.dataset.pfsReact);
      const pop = document.getElementById('pfsReactDock');
      if (pop) pop.hidden = true;
      return;
    }

    const actEl = e.target.closest('[data-pfs-act]');
    if (!actEl) return;
    const act = actEl.dataset.pfsAct;

    if (act === 'exit') closePartyRoom();
    else if (act === 'minimize') minimizePartyRoom();
    else if (act === 'open-info') {
      if (window.PartyRoomExtras && typeof window.PartyRoomExtras.openPartyRoomInfoModal === 'function') {
        window.PartyRoomExtras.openPartyRoomInfoModal(rm, 'overview');
      }
    } else if (act === 'open-menu') {
      if (window.PartyRoomExtras && typeof window.PartyRoomExtras.openPartyRoomMenuDrawer === 'function') {
        window.PartyRoomExtras.openPartyRoomMenuDrawer(rm);
      }
    } else if (act === 'open-music') openPartyMusicModal(rm);
    else if (act === 'open-add-video') openPartyVideoModal(rm);
    else if (act === 'open-playlist' || act === 'open-audio-queue') openPartyPlaylistDrawer(rm);
    else if (act === 'open-volume') {
      if (window.PartyRoomExtras && typeof window.PartyRoomExtras.openRoomVolumeModal === 'function') {
        window.PartyRoomExtras.openRoomVolumeModal(rm);
      }
    } else if (act === 'open-invite') openPartyInviteModal(rm);
    else if (act === 'open-daily') {
      if (window.PartyRoomExtras && typeof window.PartyRoomExtras.openPartyDailyTasksModal === 'function') {
        window.PartyRoomExtras.openPartyDailyTasksModal(rm);
      }
    } else if (act === 'toggle-mic') toggleMyMicInRoom(rm);
    else if (act === 'unlock-voice') { if (typeof PartyWebRtcMesh !== 'undefined' && typeof PartyWebRtcMesh.unlockRemoteVoicePlayback === 'function') PartyWebRtcMesh.unlockRemoteVoicePlayback(); }
    else if (act === 'retry-mic') { if (typeof PartyWebRtcMesh !== 'undefined') PartyWebRtcMesh.retryMic(); }
    else if (act === 'dismiss-mic-error') { if (typeof PartyWebRtcMesh !== 'undefined') PartyWebRtcMesh.dismissMicError(); }
    else if (act === 'open-mic-device') openMicInputPickerModal();
    else if (act === 'toggle-speaker') {
      partySpeakerOn = !partySpeakerOn;
      if (typeof PartyAudioPlayer !== 'undefined') PartyAudioPlayer.syncSpeaker(partySpeakerOn);
      if (typeof PartyVideoSync !== 'undefined') PartyVideoSync.syncSpeaker(partySpeakerOn);
      if (typeof PartyWebRtcMesh !== 'undefined') {
        PartyWebRtcMesh.syncSpeaker(partySpeakerOn);
        if (partySpeakerOn && typeof PartyWebRtcMesh.unlockRemoteVoicePlayback === 'function') PartyWebRtcMesh.unlockRemoteVoicePlayback();
      }
      actEl.textContent = partySpeakerOn ? '🔊' : '🔇';
      actEl.classList.toggle('live', partySpeakerOn);
      actEl.classList.toggle('muted', !partySpeakerOn);
    } else if (act === 'toggle-react') {
      const pop = document.getElementById('pfsReactDock');
      if (pop) {
        pop.hidden = !pop.hidden;
        if (!pop.hidden && !pop.innerHTML) {
          pop.innerHTML = ['🔥', '❤️', '👏', '😂', '🎵', '👑'].map(em => `<button type="button" class="pfs-react-btn" data-pfs-react="${em}">${em}</button>`).join('');
        }
      }
    } else if (act === 'open-gift') {
      const ownerId = getEffectiveOwnerUid(rm);
      const targetUid = ownerId && ownerId !== uid ? ownerId : (Object.values(rm.seats || {}).find(s => s && s.uid && s.uid !== uid)?.uid || ownerId || uid);
      if (typeof openGiftSendModal === 'function') openGiftSendModal(targetUid, { inPartyRoom: rm.id });
    } else if (act === 'audio-toggle' || act === 'audio-next' || act === 'audio-prev' || act === 'audio-back10' || act === 'audio-fwd10') {
      handleRoomAudioControl(rm, act);
    }
  });
}

function sendPartyChat(rm, text) {
  if (!rm || !text) return;
  const clean = String(text).trim().slice(0, 220);
  if (!clean) return;
  const now = Date.now();
  rm.chat = [...(rm.chat || []), {
    id: 'c_' + now.toString(36) + '_' + Math.random().toString(36).slice(2, 4),
    uid: typeof uid !== 'undefined' ? uid : '',
    name: (typeof me !== 'undefined' && me && me.name) || 'Player',
    text: clean,
    ts: now
  }].slice(-45);
  rm.roomXp = Number(rm.roomXp || 0) + 2;
  if (window.PartyRoomExtras && typeof window.PartyRoomExtras.trackRoomDailyEvent === 'function') {
    window.PartyRoomExtras.trackRoomDailyEvent('task_chat');
  }
  persistPartyRoom(rm);
}

function sendPartyReaction(rm, emoji) {
  if (!rm || !emoji) return;
  const shell = document.getElementById('pfsShellRoot');
  if (shell) {
    const fl = document.createElement('div');
    fl.className = 'pfs-float-react';
    fl.textContent = emoji;
    fl.style.left = `${24 + Math.random() * 52}%`;
    shell.appendChild(fl);
    setTimeout(() => fl.remove(), 1400);
  }
}

async function openMicInputPickerModal() {
  if (typeof PartyWebRtcMesh === 'undefined') return;
  const inputs = await PartyWebRtcMesh.listAudioInputs();
  const st = PartyWebRtcMesh.getAudioPipelineState();
  const m = modal('🎙️ Select Microphone Input', `
    <div class="list" style="gap:8px" data-testid="vr-mic-picker-modal">
      ${inputs.map(d => `
        <button type="button" class="btn ${st.selectedDeviceId === d.deviceId ? 'ok' : 'ghost'} full" data-mic-dev="${esc(d.deviceId)}">
          ${st.selectedDeviceId === d.deviceId ? '✓ ' : ''}${esc(d.label)}
        </button>
      `).join('')}
    </div>
  `);
  $$('[data-mic-dev]', m).forEach(btn => {
    btn.onclick = async () => {
      await PartyWebRtcMesh.switchAudioInput(btn.dataset.micDev);
      toast('Microphone input updated');
      m.close();
    };
  });
}

/* ===== Modals: Music, Video, Playlist Queue (Step 2 Ownership) ===== */
function openPartyMusicModal(rm) {
  if (!rm) return;
  const cat = PMC();
  const presets = cat && Array.isArray(cat.FREE_SONG_CATALOG) ? cat.FREE_SONG_CATALOG : [];
  const isMod = canModerateRoom(rm);
  const m = modal('♪ Add Music to Queue', `
    <div class="pm-shell" data-testid="vr-music-modal">
      <div class="row" style="gap:6px;margin-bottom:10px">
        <input id="pmSearchIn" type="text" placeholder="Search song or paste MP3 / YouTube link..." style="flex:1" data-testid="vr-music-search-input">
        <button type="button" class="btn sm ok" id="pmAddUrlBtn" data-testid="vr-music-add-btn">${isMod ? 'Add / Play' : '+ Queue'}</button>
      </div>
      <small style="display:block;color:var(--mu);margin-bottom:8px">
        ${isMod ? 'As Owner/Admin you can play immediately or queue tracks.' : 'Anyone can queue songs — you can seek (-10s/+10s) any song you add.'}
      </small>
      <div id="pmList" class="list" style="gap:6px;max-height:52vh;overflow:auto">
        ${presets.slice(0, 18).map((t, i) => `
          <div class="pfs-q-row">
            <div class="pfs-q-info">
              <b>${esc(t.title)}</b>
              <small>${esc(t.artist || 'Music')} · ${esc(t.duration || '3:30')}</small>
            </div>
            <div class="row" style="gap:4px">
              ${isMod ? `<button type="button" class="btn sm ok" data-pm-play="${i}">▶</button>` : ''}
              <button type="button" class="btn sm ghost" data-pm-queue="${i}" data-testid="vr-music-preset-${i}">+ Queue</button>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `);

  const handleDirectInput = () => {
    const raw = ($('#pmSearchIn', m)?.value || '').trim();
    if (!raw) return toast('Enter a song title or audio URL');
    const ytId = parseYouTubeVideoId(raw);
    const isDirectUrl = /^https?:\/\//i.test(raw) && !ytId;
    const item = ytId
      ? { id: 'yt_' + ytId, songId: 'yt_' + ytId, title: `YouTube Track (${ytId})`, artist: 'YouTube Audio', url: `yt-audio://${ytId}`, kind: 'audio', thumbnail: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` }
      : (isDirectUrl
          ? { id: 'url_' + Date.now().toString(36), title: raw.split('/').pop().slice(0, 36) || 'Audio Link', artist: 'Direct Audio', url: raw, kind: 'audio' }
          : { id: 'sr_' + Date.now().toString(36), title: raw, artist: 'Search Audio', url: `yt-audio-search://${encodeURIComponent(raw)}`, kind: 'audio' });
    const live = partyRooms.find(r => r && r.id === rm.id) || rm;
    addTrackToRoomQueue(live, item, { playNow: isMod && !getRoomPlaylist(live).length });
    m.close();
  };

  $('#pmAddUrlBtn', m).onclick = handleDirectInput;
  $('#pmSearchIn', m).onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); handleDirectInput(); } };

  m.addEventListener('click', (e) => {
    const playBtn = e.target.closest('[data-pm-play]');
    const qBtn = e.target.closest('[data-pm-queue]');
    const idx = playBtn ? Number(playBtn.dataset.pmPlay) : (qBtn ? Number(qBtn.dataset.pmQueue) : -1);
    if (idx < 0 || !presets[idx]) return;
    const live = partyRooms.find(r => r && r.id === rm.id) || rm;
    addTrackToRoomQueue(live, presets[idx], { playNow: Boolean(playBtn && isMod) });
    if (playBtn) m.close();
  });
}

function openPartyVideoModal(rm) {
  if (!rm) return;
  const cat = PMC();
  const isMod = canModerateRoom(rm);
  const presets = (cat && Array.isArray(cat.HINDI_DUBBED_MOVIES_CATALOG) ? cat.HINDI_DUBBED_MOVIES_CATALOG : []).slice(0, 10);
  const m = modal('🎬 Add Video to Watch Stage', `
    <div class="pm-shell" data-testid="vr-video-modal">
      <div class="row" style="gap:6px;margin-bottom:10px">
        <input id="pvUrlIn" type="text" placeholder="Paste YouTube URL, MP4 link, or video title..." style="flex:1" data-testid="vr-video-url-input">
        <button type="button" class="btn sm ok" id="pvAddBtn" data-testid="vr-video-add-btn">${isMod ? 'Play / Add' : '+ Queue'}</button>
      </div>
      <div class="list" style="gap:6px;max-height:50vh;overflow:auto">
        ${presets.map((v, i) => `
          <div class="pfs-q-row">
            <div class="pfs-q-info">
              <b>${esc(v.title)}</b>
              <small>${esc(v.channel || 'Video')} · ${esc(v.duration || '')}</small>
            </div>
            <div class="row" style="gap:4px">
              ${isMod ? `<button type="button" class="btn sm ok" data-pv-play="${i}">▶</button>` : ''}
              <button type="button" class="btn sm ghost" data-pv-queue="${i}">+ Queue</button>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `);

  const handleAdd = () => {
    const raw = ($('#pvUrlIn', m)?.value || '').trim();
    if (!raw) return toast('Paste a YouTube link, direct MP4 URL, or search query');
    const ytId = parseYouTubeVideoId(raw);
    const isMp4 = /^https?:\/\/.+\.(mp4|webm|m3u8)(\?.*)?$/i.test(raw);
    const item = ytId
      ? { id: 'vid_' + ytId, videoId: ytId, title: `YouTube Video (${ytId})`, kind: 'youtube', url: raw, thumbnail: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` }
      : (isMp4
          ? { id: 'mp4_' + Date.now().toString(36), title: raw.split('/').pop().slice(0, 36) || 'Direct Video', kind: 'direct_video', videoUrl: raw, url: raw }
          : { id: 'vsq_' + Date.now().toString(36), title: raw, kind: 'yt_search', searchQuery: raw, url: '' });
    const live = partyRooms.find(r => r && r.id === rm.id) || rm;
    addTrackToRoomQueue(live, item, { playNow: isMod, mediaType: 'video' });
    m.close();
  };

  $('#pvAddBtn', m).onclick = handleAdd;
  $('#pvUrlIn', m).onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); handleAdd(); } };

  m.addEventListener('click', (e) => {
    const playBtn = e.target.closest('[data-pv-play]');
    const qBtn = e.target.closest('[data-pv-queue]');
    const idx = playBtn ? Number(playBtn.dataset.pvPlay) : (qBtn ? Number(qBtn.dataset.pvQueue) : -1);
    if (idx < 0 || !presets[idx]) return;
    const live = partyRooms.find(r => r && r.id === rm.id) || rm;
    addTrackToRoomQueue(live, presets[idx], { playNow: Boolean(playBtn && isMod), mediaType: 'video' });
    if (playBtn) m.close();
  });
}

function openPartyPlaylistDrawer(rm) {
  if (!rm) return;
  const m = modal('☰ Room Playlist Queue', `<div id="pqBody" class="pm-shell" data-testid="vr-playlist-drawer"></div>`);

  function renderQueue() {
    const live = partyRooms.find(r => r && r.id === rm.id) || rm;
    const body = $('#pqBody', m);
    if (!body) return;
    const q = getRoomPlaylist(live);
    const curIdx = Number.isFinite(Number(live.queueIndex)) ? Number(live.queueIndex) : 0;
    const pqr = PQR();
    const myUid = typeof uid !== 'undefined' ? uid : '';
    const isMod = canModerateRoom(live);

    body.innerHTML = `
      <div class="row" style="justify-content:space-between;margin-bottom:10px;gap:6px">
        <small style="color:var(--mu)">${q.length} ${q.length === 1 ? 'track' : 'tracks'} · ${isMod ? 'Owner/Admin full control' : 'Seek & remove your own added tracks'}</small>
        <div class="row" style="gap:6px">
          <button type="button" class="btn sm ok" id="pqAddMusicBtn">+ Song</button>
          <button type="button" class="btn sm ghost" id="pqAddVideoBtn">+ Video</button>
        </div>
      </div>
      <div class="list" style="gap:6px;max-height:54vh;overflow:auto">
        ${q.length ? q.map((item, i) => {
          const perms = pqr ? pqr.getTrackPermissions(live, item, myUid) : { canPlay: isMod, canReorder: isMod, canRemove: isMod };
          const isCur = i === curIdx;
          return `
            <div class="pfs-q-row ${isCur ? 'is-active' : ''}" data-testid="vr-queue-item-${i}">
              <div class="pfs-q-info">
                <b>${isCur ? '▶ ' : ''}${esc(item.title || 'Track')}</b>
                <small>Added by ${esc(item.addedBy || 'Member')}${perms.isTrackOwner ? ' (You · seek enabled)' : ''}</small>
              </div>
              <div class="row" style="gap:4px">
                ${perms.canPlay ? `<button type="button" class="btn sm ${isCur ? 'gold' : 'ok'}" data-q-act="play" data-q-idx="${i}" data-testid="vr-q-play-${i}" aria-label="Play ${esc(item.title)}">▶</button>` : ''}
                ${perms.canReorder && i > 0 ? `<button type="button" class="btn sm ghost" data-q-act="move-up" data-q-idx="${i}" data-testid="vr-q-up-${i}" aria-label="Move up">↑</button>` : ''}
                ${perms.canReorder && i < q.length - 1 ? `<button type="button" class="btn sm ghost" data-q-act="move-down" data-q-idx="${i}" data-testid="vr-q-down-${i}" aria-label="Move down">↓</button>` : ''}
                ${perms.canRemove ? `<button type="button" class="btn sm red" data-q-act="remove" data-q-idx="${i}" data-testid="vr-q-del-${i}" aria-label="Remove ${esc(item.title)}">✕</button>` : ''}
              </div>
            </div>
          `;
        }).join('') : '<div class="mp-empty">Queue is empty — tap + Song or + Video to add!</div>'}
      </div>
    `;
  }

  m.addEventListener('click', (e) => {
    const live = partyRooms.find(r => r && r.id === rm.id) || rm;
    if (e.target.closest('#pqAddMusicBtn')) { m.close(); openPartyMusicModal(live); return; }
    if (e.target.closest('#pqAddVideoBtn')) { m.close(); openPartyVideoModal(live); return; }
    const btn = e.target.closest('[data-q-act]');
    if (!btn) return;
    handleQueueItemAction(live, btn.dataset.qAct, Number(btn.dataset.qIdx));
    renderQueue();
  });

  renderQueue();
}

/* ===== Room Creation, Owned Room, Invite & Hub ===== */
function openCreatePartyRoomModal() {
  const m = modal('🎙️ Create Voice Party Room', `
    <div class="list" style="gap:10px" data-testid="vr-create-room-modal">
      <label class="fld"><span>Room Name</span><input id="cprTitle" type="text" maxlength="44" value="${esc(((typeof me !== 'undefined' && me?.name) || 'Player') + "'s Lounge")}"></label>
      <div class="row" style="gap:8px">
        <label class="fld" style="flex:1"><span>Mode</span>
          <select id="cprMode">${Object.values(PARTY_MODES_META).map(md => `<option value="${md.id}">${md.icon} ${md.name}</option>`).join('')}</select>
        </label>
        <label class="fld" style="flex:1"><span>Tag</span>
          <select id="cprTag">${PARTY_TAGS.map(t => `<option value="${t}">${t}</option>`).join('')}</select>
        </label>
      </div>
      <button type="button" class="btn ok full" id="cprCreateBtn" data-testid="vr-create-submit-btn">Create &amp; Enter Room</button>
    </div>
  `);

  $('#cprCreateBtn', m).onclick = () => {
    const title = ($('#cprTitle', m)?.value || '').trim() || 'Voice Party Room';
    const mode = $('#cprMode', m)?.value || 'normal';
    const tag = $('#cprTag', m)?.value || 'Friends';
    const now = Date.now();
    const myUid = typeof uid !== 'undefined' ? uid : 'local_user';
    const myProf = resolvePartyUserProfile({ uid: myUid });
    const room = sanitizeRoomObject({
      id: 'pr_' + now.toString(36) + '_' + Math.random().toString(36).slice(2, 5),
      title,
      mode,
      tag,
      hostUid: myUid,
      hostName: myProf.name,
      activeHostUid: myUid,
      ownerUid: myUid,
      ownerName: myProf.name,
      ownerAvatar: myProf.avatar,
      ownerFrame: myProf.frame || 'none',
      createdAt: now,
      updatedAt: now
    });
    persistPartyRoom(room, { silentRender: true });
    m.close();
    openPartyRoom(room.id);
  };
}

function getOrCreateOwnedRoom() {
  const myUid = typeof uid !== 'undefined' ? uid : '';
  if (!myUid) return null;
  let owned = partyRooms.find(r => r && r.isOwnedRoom && (r.ownerUid === myUid || r.hostUid === myUid));
  if (owned) return owned;
  if (typeof me !== 'undefined' && me && me.ownedRoom && me.ownedRoom.unlocked) {
    const prr = PRR();
    const myProf = resolvePartyUserProfile({ uid: myUid });
    const fixedId = me.ownedRoom.fixedId || (prr && prr.generateFixedRoomId ? prr.generateFixedRoomId(myUid) : '880001');
    const savedCustom = getCleanCustomBg(me.ownedRoom);
    owned = sanitizeRoomObject({
      id: me.ownedRoom.roomId || ('pr_owned_' + myUid.slice(0, 12)),
      fixedId,
      shortId: fixedId,
      title: me.ownedRoom.title || `${myProf.name}'s Official Room`,
      tag: me.ownedRoom.tag || 'Friends',
      mode: me.ownedRoom.mode || 'normal',
      cover: me.ownedRoom.cover || 'gold',
      background: me.ownedRoom.background || 'club',
      customBackgroundUrl: savedCustom,
      customBgUrl: savedCustom,
      isOwnedRoom: true,
      isAdvanced: true,
      ownerUid: myUid,
      hostUid: myUid,
      activeHostUid: myUid,
      ownerName: myProf.name,
      hostName: myProf.name,
      ownerAvatar: myProf.avatar,
      ownerFrame: myProf.frame || 'none'
    });
    persistPartyRoom(owned, { silentRender: true });
    return owned;
  }
  return null;
}

function syncOwnedRoomProfileSnapshot(rm) {
  if (!rm || !rm.isOwnedRoom || typeof me === 'undefined' || !me) return;
  if (rm.ownerUid !== uid && rm.hostUid !== uid) return;
  const savedCustom = getCleanCustomBg(rm);
  me.ownedRoom = {
    ...(me.ownedRoom || {}),
    unlocked: true,
    roomId: rm.id,
    fixedId: rm.fixedId || rm.shortId,
    title: rm.title,
    tag: rm.tag,
    mode: rm.mode,
    cover: rm.cover,
    background: rm.background,
    customBackgroundUrl: savedCustom,
    customBgUrl: savedCustom
  };
  if (typeof saveMe === 'function') saveMe();
}

function openMyOwnedPartyRoom() {
  const owned = getOrCreateOwnedRoom();
  if (owned) return openPartyRoom(owned.id);
  openAdvancedRoomUnlockModal();
}

function openMyOwnedRoomSettings() {
  const owned = getOrCreateOwnedRoom();
  if (!owned) return openAdvancedRoomUnlockModal();
  if (window.PartyRoomExtras && typeof window.PartyRoomExtras.openPartyFullSettingsModal === 'function') {
    window.PartyRoomExtras.openPartyFullSettingsModal(owned);
  } else {
    openPartyRoom(owned.id);
  }
}

function openAdvancedRoomUnlockModal() {
  const cost = (PRR() && PRR().ADVANCED_ROOM_COST) || 2000;
  const coins = typeof me !== 'undefined' && me ? Number(me.coins || 0) : 0;
  const m = modal('👑 Unlock Permanent Owned Room', `
    <div class="list" style="gap:10px" data-testid="vr-unlock-owned-modal">
      <p style="margin:0;color:var(--mu);font-size:13px">Own a permanent voice room with Fixed ID, up to 3 Admins, Custom Backgrounds, Room Level perks, and HQ Audio.</p>
      <div class="row" style="justify-content:space-between"><b>One-Time Cost</b><b class="tabular-nums">${cost.toLocaleString()} 🪙</b></div>
      <div class="row" style="justify-content:space-between"><small style="color:var(--mu)">Your Balance</small><small class="tabular-nums">${coins.toLocaleString()} 🪙</small></div>
      <button type="button" class="btn gold full" id="unlockOwnedBtn">Unlock Permanent Room (${cost.toLocaleString()} 🪙)</button>
    </div>
  `);
  $('#unlockOwnedBtn', m).onclick = () => {
    if (coins < cost) return toast(`Need ${cost.toLocaleString()} coins to unlock`);
    if (typeof addReward === 'function') addReward(-cost, 50, 'Unlocked Permanent Owned Room', true);
    const prr = PRR();
    const fixedId = prr && prr.generateFixedRoomId ? prr.generateFixedRoomId(uid) : String(100000 + Math.floor(Math.random() * 899999));
    if (typeof me !== 'undefined' && me) {
      me.ownedRoom = { unlocked: true, fixedId, title: `${me.name || 'My'}'s Official Room`, tag: 'Friends', mode: 'normal', cover: 'gold', background: 'club' };
      if (typeof saveMe === 'function') saveMe();
    }
    const rm = getOrCreateOwnedRoom();
    m.close();
    if (typeof renderProfile === 'function') renderProfile();
    if (rm) openPartyRoom(rm.id);
  };
}

function openPartyAdvancedPanel(rm, tab) {
  if (window.PartyRoomExtras && typeof window.PartyRoomExtras.openPartyRoomInfoModal === 'function') {
    window.PartyRoomExtras.openPartyRoomInfoModal(rm, tab || 'perks');
  }
}

function openPartyModesModal(rm) {
  if (window.PartyRoomExtras && typeof window.PartyRoomExtras.openPartyRoomMenuDrawer === 'function') {
    window.PartyRoomExtras.openPartyRoomMenuDrawer(rm);
  }
}

function openPartyInviteModal(rm) {
  if (!rm) return;
  const shareUrl = `${window.location.origin}${window.location.pathname}?party=${encodeURIComponent(rm.id)}`;
  const m = modal('👥 Invite to Party Room', `
    <div class="list" style="gap:10px" data-testid="vr-invite-modal">
      <div class="row" style="justify-content:space-between">
        <b>${esc(rm.title)}</b>
        <span class="tabular-nums" style="color:var(--mu);font-size:12px">ID ${esc(rm.fixedId || rm.shortId)}</span>
      </div>
      <input type="text" readonly value="${esc(shareUrl)}" id="piShareUrl">
      <button type="button" class="btn ok full" id="piCopyBtn">Copy Room Invite Link</button>
    </div>
  `);
  $('#piCopyBtn', m).onclick = () => {
    try { navigator.clipboard.writeText(shareUrl); } catch {}
    toast('Room invite link copied!');
    m.close();
  };
}

function renderProfileOwnedRoomSection(userObj) {
  const u = userObj || (typeof me !== 'undefined' ? me : null);
  const owned = u && u.ownedRoom && u.ownedRoom.unlocked ? u.ownedRoom : null;
  if (owned) {
    return `
      <div class="card pf-owned-card" data-testid="pf-owned-room-card">
        <div class="row" style="justify-content:space-between;align-items:center;gap:8px">
          <div>
            <b>👑 ${esc(owned.title || 'My Official Room')}</b>
            <small style="display:block;color:var(--mu)">Permanent Room · ID ${esc(owned.fixedId || '')}</small>
          </div>
          <div class="row" style="gap:6px">
            <button type="button" class="btn sm ok" id="pfOwnedEnterBtn">Enter</button>
            <button type="button" class="btn sm ghost" id="pfOwnedManageBtn">Settings</button>
          </div>
        </div>
      </div>
    `;
  }
  return `
    <div class="card pf-owned-card" data-testid="pf-owned-room-card">
      <div class="row" style="justify-content:space-between;align-items:center;gap:8px">
        <div>
          <b>👑 Permanent Voice Room</b>
          <small style="display:block;color:var(--mu)">Unlock Fixed ID, 3 Admins &amp; Custom Themes</small>
        </div>
        <button type="button" class="btn sm gold" id="pfOwnedUnlockBtn">Unlock</button>
      </div>
    </div>
  `;
}

function renderPartyHub() {
  const host = document.getElementById('homePartyRooms') || document.getElementById('partyRoomsHost');
  if (!host) return;
  const now = Date.now();
  const prr = PRR();
  let visible = [];
  if (prr && typeof prr.filterLobbyRooms === 'function') {
    visible = prr.filterLobbyRooms(partyRooms.filter(r => r && !isFakeOrStalePartyRoom(r)), activeLobbyCategory, now);
  } else {
    visible = partyRooms.filter(r => {
      if (!r || isFakeOrStalePartyRoom(r)) return false;
      if (activeLobbyCategory === 'All') return true;
      if (activeLobbyCategory === 'Video') return r.mode === 'video';
      return r.tag === activeLobbyCategory;
    });
  }
  const curId = getCurrentVrRoomId();
  if (curId && !visible.some(r => r && r.id === curId)) {
    const curRm = partyRooms.find(r => r && r.id === curId);
    if (curRm && (!prr || typeof prr.matchesLobbyCategory !== 'function' || prr.matchesLobbyCategory(curRm, activeLobbyCategory))) {
      visible.unshift(curRm);
    }
  }

  host.innerHTML = `
    <div class="wp-sec-bar">
      <b>Voice Party Rooms</b>
      <div class="row" style="gap:6px">
        <button type="button" class="btn sm ghost" id="partyMyOwnedBtn">My Room</button>
        <button type="button" class="btn sm ok" id="partyHostBtn" data-testid="home-create-party-btn">+ Host Room</button>
      </div>
    </div>
    <div class="pfs-hub-cats">
      ${PARTY_LOBBY_CATEGORIES.map(c => `<button type="button" class="pfs-hub-cat ${activeLobbyCategory === c ? 'on' : ''}" data-lobby-cat="${esc(c)}">${esc(c)}</button>`).join('')}
    </div>
    <div class="pfs-hub-grid" data-testid="home-party-rooms-grid">
      ${visible.length ? visible.map(r => {
        const cov = PARTY_COVERS[r.cover] || PARTY_COVERS.aurora;
        const activeMem = prr && typeof prr.getOrderedActiveMembers === 'function'
          ? prr.getOrderedActiveMembers(r, now, prr.DEFAULT_STALE_MS).length
          : Object.keys(r.members || {}).length;
        const cnt = Math.max(1, activeMem);
        const md = PARTY_MODES_META[r.mode] || PARTY_MODES_META.normal;
        return `
          <button type="button" class="pfs-hub-card" data-openparty="${esc(r.id)}" data-testid="party-room-card-${esc(r.id)}">
            <div class="pfs-hub-cov" style="background:${cov.bg}" aria-hidden="true">${cov.glyph}</div>
            <div class="pfs-hub-meta">
              <b>${esc(r.title)}</b>
              <small>${esc(md.icon)} ${esc(md.name)} · ${esc(r.tag)} · ${cnt} live</small>
            </div>
          </button>
        `;
      }).join('') : `
        <div class="pfs-hub-empty">
          <b>No active rooms in ${esc(activeLobbyCategory)}</b>
          <small>Start a sleek voice or video lounge with friends.</small>
        </div>
      `}
    </div>
  `;

  const hostBtn = document.getElementById('partyHostBtn');
  if (hostBtn) hostBtn.onclick = openCreatePartyRoomModal;
  const ownBtn = document.getElementById('partyMyOwnedBtn');
  if (ownBtn) ownBtn.onclick = openMyOwnedPartyRoom;
  host.querySelectorAll('[data-lobby-cat]').forEach(b => {
    b.onclick = () => { activeLobbyCategory = b.dataset.lobbyCat; renderPartyHub(); };
  });
  host.querySelectorAll('[data-openparty]').forEach(b => {
    b.onclick = () => openPartyRoom(b.dataset.openparty);
  });
}

/* ===== App-Wide Integration Hooks ===== */
function guardVrBeforeGameLaunch(gameLabel, proceedFn) {
  if (!isVrSessionActive()) {
    if (typeof proceedFn === 'function') proceedFn();
    return false;
  }
  minimizePartyRoom({ silent: true });
  if (typeof proceedFn === 'function') proceedFn();
  return false;
}

function createWeddingPartyRoom(partnerUid, partnerName, days, giftName) {
  const now = Date.now();
  const myUid = typeof uid !== 'undefined' ? uid : 'local_user';
  const myProf = resolvePartyUserProfile({ uid: myUid });
  const rm = sanitizeRoomObject({
    id: 'pr_wed_' + now.toString(36),
    title: `💞 ${myProf.name} & ${partnerName || 'Partner'}`,
    mode: 'acquaint',
    tag: 'Friends',
    cover: 'sunset',
    background: 'diamonden_party',
    partnerSeat: true,
    hostUid: myUid,
    hostName: myProf.name,
    activeHostUid: myUid,
    ownerUid: myUid,
    ownerName: myProf.name,
    ownerAvatar: myProf.avatar,
    ownerFrame: myProf.frame || 'none',
    roomRules: `Celebration Lounge · ${giftName || 'Couple Ring'} (${days || 3} days)`
  });
  persistPartyRoom(rm);
  return rm;
}

function appendPartyRoomGift(roomId, evObj) {
  const rm = partyRooms.find(r => r && r.id === roomId);
  if (!rm || !evObj) return;
  const now = Date.now();
  rm.roomXp = Number(rm.roomXp || 0) + 15;
  rm.chat = [...(rm.chat || []), {
    id: 'g_' + now.toString(36),
    type: 'gift',
    text: `🎁 ${evObj.fromName || 'Someone'} sent ${evObj.giftName || 'a gift'} to ${evObj.toName || 'the room'}!`,
    ts: now
  }].slice(-45);
  persistPartyRoom(rm);
}

function migratePartyRoomsIdentity(prevUid, nextUid) {
  if (!prevUid || !nextUid || prevUid === nextUid) return;
  let changed = false;
  partyRooms.forEach(rm => {
    if (!rm) return;
    if (rm.ownerUid === prevUid) { rm.ownerUid = nextUid; changed = true; }
    if (rm.hostUid === prevUid) { rm.hostUid = nextUid; changed = true; }
    if (rm.activeHostUid === prevUid) { rm.activeHostUid = nextUid; changed = true; }
    if (Array.isArray(rm.admins) && rm.admins.includes(prevUid)) {
      rm.admins = rm.admins.map(a => a === prevUid ? nextUid : a);
      changed = true;
    }
  });
  if (changed) savePartyRoomsLocal();
}

function clearFakeVoiceRooms() {
  partyRooms = partyRooms.filter(r => r && !isFakeOrStalePartyRoom(r));
  savePartyRoomsLocal();
  renderPartyHub();
}

/* ===== Page Exit Protection (Never stop background audio on mobile Chrome/GitHub Pages) ===== */
if (typeof window !== 'undefined' && !window.__sgCleanPartyUnloadBound) {
  window.__sgCleanPartyUnloadBound = true;
  window.addEventListener('pagehide', (ev) => {
    const bgr = BGR();
    const audioSt = typeof PartyAudioPlayer !== 'undefined' ? PartyAudioPlayer.getState() : null;
    if (bgr && typeof bgr.shouldIgnorePageHideUnload === 'function' && bgr.shouldIgnorePageHideUnload(Boolean(ev.persisted), {
      isAudioPlaying: Boolean(audioSt && audioSt.playing),
      hasActiveTrack: Boolean(audioSt && audioSt.hasActiveTrack)
    })) {
      return;
    }
    if (typeof PartyWebRtcMesh !== 'undefined') PartyWebRtcMesh.releaseMicStream({ clearBlocked: true });
  });
}

/* ===== Global Exports ===== */
loadPartyRoomsLocal();

window.openPartyRoomModal = openPartyRoom;
window.openPartyRoom = openPartyRoom;
window.closePartyRoom = closePartyRoom;
window.minimizePartyRoom = minimizePartyRoom;
window.renderFullScreenPartyRoom = renderFullScreenPartyRoom;
window.renderPartyHub = renderPartyHub;
window.ingestPartyRooms = ingestPartyRooms;
window.persistPartyRoom = persistPartyRoom;
window.persistPartyMemberPatch = persistPartyMemberPatch;
window.savePartyRoomsLocal = savePartyRoomsLocal;
window.runPartyRoomLifecycleSweep = runRoomLifecycleSweep;
window.resolvePartyUserProfile = resolvePartyUserProfile;
window.renderPartyUserBadgesHtml = renderPartyUserBadgesHtml;
window.getEffectiveRoomTheme = getEffectiveRoomTheme;
window.applyRoomThemeInPlace = applyRoomThemeInPlace;
window.applyRoomBackgroundInPlace = applyRoomBackgroundInPlace;
window.openMyOwnedPartyRoom = openMyOwnedPartyRoom;
window.openMyOwnedRoomSettings = openMyOwnedRoomSettings;
window.renderProfileOwnedRoomSection = renderProfileOwnedRoomSection;
window.openAdvancedRoomUnlockModal = openAdvancedRoomUnlockModal;
window.openPartyAdvancedPanel = openPartyAdvancedPanel;
window.openPartyInviteModal = openPartyInviteModal;
window.guardVrBeforeGameLaunch = guardVrBeforeGameLaunch;
window.isVrSessionActive = isVrSessionActive;
window.createWeddingPartyRoom = createWeddingPartyRoom;
window.appendPartyRoomGift = appendPartyRoomGift;
window.migratePartyRoomsIdentity = migratePartyRoomsIdentity;
window.clearFakeVoiceRooms = clearFakeVoiceRooms;
window.isFakeOrStalePartyRoom = isFakeOrStalePartyRoom;

window.PartyRoomController = {
  getRooms: () => partyRooms,
  getActiveRoomId: () => activePartyRoomId,
  getMinimizedRoomId: () => minimizedPartyRoomId,
  runLifecycleSweep: runRoomLifecycleSweep,
  sendReaction: sendPartyReaction,
  sendChat: sendPartyChat,
  openMusicModal: openPartyMusicModal,
  openVideoModal: openPartyVideoModal,
  openPlaylistDrawer: openPartyPlaylistDrawer,
  openAdvancedPanel: openPartyAdvancedPanel,
  openAdvancedUnlock: openAdvancedRoomUnlockModal,
  openMyOwnedRoom: openMyOwnedPartyRoom,
  migrateUserUid: migratePartyRoomsIdentity,
  addTrackToRoomQueue,
  handleQueueItemAction,
  handleRoomAudioControl,
  getAudioState: () => (typeof PartyAudioPlayer !== 'undefined' ? PartyAudioPlayer.getState() : null),
  getAudioElement: () => (typeof PartyAudioPlayer !== 'undefined' ? PartyAudioPlayer.getAudioElement() : null),
  setAudioWakeLock: (v) => (typeof PartyAudioPlayer !== 'undefined' ? PartyAudioPlayer.setWakeLockEnabled(v) : Promise.resolve()),
  minimize: minimizePartyRoom,
  close: closePartyRoom
};
