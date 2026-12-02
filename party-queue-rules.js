"use strict";
/* =====================================================================
   PARTY QUEUE & PLAYBACK OWNERSHIP RULES
   · 100% pure functions (zero DOM / Firestore side effects)
   · Shared by browser (window.PartyQueueRules) & Node unit tests
   · Any active member may add songs/videos to the queue/playlist
   · The user who added a track (addedByUid) may seek (back/forward/scrub)
     their own added track when it is active
   · Only Room Owner or Room Admin may remove another user's track,
     skip/reorder queue items, or play/pause/select tracks
   ===================================================================== */
(function (global) {
  function cleanUid(raw) {
    return String(raw == null ? '' : raw).trim();
  }

  function isRoomOwnerOrAdmin(room, actorUid) {
    const u = cleanUid(actorUid);
    if (!room || !u) return false;
    const prr = global && global.PartyRoomRules ? global.PartyRoomRules : null;
    if (prr && typeof prr.isRoomOwner === 'function' && typeof prr.isRoomAdminOnly === 'function') {
      return Boolean(prr.isRoomOwner(room, u) || prr.isRoomAdminOnly(room, u));
    }
    const isOwned = Boolean(room.isOwnedRoom || room.isAdvanced);
    const ownerUid = isOwned
      ? cleanUid(room.ownerUid || room.creatorUid || room.hostUid)
      : cleanUid(room.activeHostUid || room.hostUid);
    if (ownerUid && ownerUid === u) return true;
    const admins = Array.isArray(room.admins) ? room.admins.map(cleanUid) : [];
    return admins.includes(u);
  }

  function isKickedMember(room, actorUid) {
    const u = cleanUid(actorUid);
    if (!room || !u) return true;
    if (isRoomOwnerOrAdmin(room, u)) return false;
    return Array.isArray(room.kickedUids) && room.kickedUids.map(cleanUid).includes(u);
  }

  function isTrackAddedByUser(track, actorUid) {
    const u = cleanUid(actorUid);
    if (!track || typeof track !== 'object' || !u) return false;
    const adder = cleanUid(track.addedByUid || track.ownerUid || '');
    return Boolean(adder && adder === u);
  }

  function getActiveQueueItem(room) {
    if (!room || typeof room !== 'object') return null;
    const queue = Array.isArray(room.queue) && room.queue.length
      ? room.queue
      : (Array.isArray(room.musicQueue) ? room.musicQueue : []);
    if (!queue.length) return null;
    const rawIdx = room.queueIndex != null ? room.queueIndex : room.musicQueueIndex;
    const n = Number(rawIdx);
    const idx = Number.isFinite(n) && n >= 0 ? Math.min(queue.length - 1, Math.floor(n)) : 0;
    return queue[idx] || queue[0] || null;
  }

  /**
   * Any non-kicked member in the room can add a song or video to the queue/playlist.
   */
  function canUserAddTrack(room, actorUid) {
    const u = cleanUid(actorUid);
    if (!room || !u) return { allowed: false, reason: 'Join the room to add tracks' };
    if (isKickedMember(room, u)) {
      return { allowed: false, reason: 'You cannot add tracks in this room' };
    }
    return { allowed: true, reason: '' };
  }

  /**
   * Room Owner, Room Admin, OR the user who added the item can seek (forward/backward/scrubber).
   */
  function canUserSeekTrack(room, track, actorUid) {
    const u = cleanUid(actorUid);
    if (!room || !u) return { allowed: false, reason: 'Only the track adder, Admin, or Owner can seek' };
    if (isRoomOwnerOrAdmin(room, u)) {
      return { allowed: true, role: 'moderator', reason: '' };
    }
    const targetTrack = track || getActiveQueueItem(room);
    if (isTrackAddedByUser(targetTrack, u)) {
      return { allowed: true, role: 'track_owner', reason: '' };
    }
    // Also allow seeking if videoSync / audioSync explicitly recorded addedByUid for an ad-hoc item
    const vsOwner = cleanUid(room.videoSync && room.videoSync.addedByUid);
    const asOwner = cleanUid(room.audioSync && room.audioSync.addedByUid);
    if ((room.mode === 'video' && vsOwner && vsOwner === u) || (room.mode !== 'video' && asOwner && asOwner === u)) {
      return { allowed: true, role: 'track_owner', reason: '' };
    }
    return {
      allowed: false,
      role: 'member',
      reason: 'You can only seek songs or videos that you added'
    };
  }

  /**
   * Only Room Owner or Room Admin can remove another user's song/video.
   * A member can remove only items they themselves added.
   */
  function canUserRemoveTrack(room, track, actorUid) {
    const u = cleanUid(actorUid);
    if (!room || !u) return { allowed: false, reason: 'Only Room Owner or Admin can remove tracks' };
    if (isRoomOwnerOrAdmin(room, u)) {
      return { allowed: true, role: 'moderator', reason: '' };
    }
    if (isTrackAddedByUser(track, u)) {
      return { allowed: true, role: 'track_owner', reason: '' };
    }
    return {
      allowed: false,
      role: 'member',
      reason: 'Only Room Owner or Admin can remove another user\'s track'
    };
  }

  /**
   * Only Room Owner or Room Admin can play/select a track, toggle room play/pause,
   * skip to next/previous, reorder the queue, or clear the playlist.
   */
  function canUserControlRoomPlayback(room, actorUid, actionLabel) {
    const u = cleanUid(actorUid);
    if (!room || !u) {
      return { allowed: false, role: 'guest', reason: 'Only Room Owner or Admin can control room playback' };
    }
    if (isRoomOwnerOrAdmin(room, u)) {
      return { allowed: true, role: 'moderator', reason: '' };
    }
    const map = {
      play: 'Only Room Owner or Admin can play or switch room tracks',
      pause: 'Only Room Owner or Admin can pause or resume room playback',
      skip: 'Only Room Owner or Admin can skip tracks',
      reorder: 'Only Room Owner or Admin can reorder the queue',
      clear: 'Only Room Owner or Admin can clear the queue'
    };
    return {
      allowed: false,
      role: 'member',
      reason: map[actionLabel] || 'Only Room Owner or Admin can manage room playback'
    };
  }

  function getTrackPermissions(room, track, actorUid) {
    const isMod = isRoomOwnerOrAdmin(room, actorUid);
    const isOwner = isTrackAddedByUser(track, actorUid);
    return {
      isOwnerOrAdmin: isMod,
      isTrackOwner: isOwner,
      canAdd: canUserAddTrack(room, actorUid).allowed,
      canSeek: canUserSeekTrack(room, track, actorUid).allowed,
      canRemove: isMod || isOwner,
      canPlay: isMod,
      canSkip: isMod,
      canReorder: isMod,
      canClear: isMod
    };
  }

  function getActiveMediaPermissions(room, actorUid) {
    const activeTrack = getActiveQueueItem(room);
    return {
      activeTrack,
      ...getTrackPermissions(room, activeTrack, actorUid)
    };
  }

  /**
   * Pure queue reorder helper that moves item at fromIdx to toIdx while keeping
   * queueIndex pointed at the exact same currently-playing item.
   */
  function reorderQueueList(queue, currentIndex, fromIdx, toIdx) {
    const list = Array.isArray(queue) ? queue.slice() : [];
    const len = list.length;
    const from = Math.floor(Number(fromIdx));
    const to = Math.floor(Number(toIdx));
    if (len < 2 || !Number.isFinite(from) || !Number.isFinite(to)) {
      return { ok: false, changed: false, queue: list, queueIndex: Number(currentIndex) || 0 };
    }
    if (from < 0 || from >= len || to < 0 || to >= len || from === to) {
      return { ok: false, changed: false, queue: list, queueIndex: Number(currentIndex) || 0 };
    }
    const [moved] = list.splice(from, 1);
    list.splice(to, 0, moved);

    let nextIdx = Number.isFinite(Number(currentIndex)) ? Math.floor(Number(currentIndex)) : 0;
    if (nextIdx === from) {
      nextIdx = to;
    } else if (from < nextIdx && to >= nextIdx) {
      nextIdx -= 1;
    } else if (from > nextIdx && to <= nextIdx) {
      nextIdx += 1;
    }
    nextIdx = Math.max(0, Math.min(list.length - 1, nextIdx));
    return { ok: true, changed: true, queue: list, queueIndex: nextIdx };
  }

  /**
   * Stale-snapshot guard for MP3 play/pause. A Firestore/list snapshot that was written BEFORE
   * my own recent pause/play/seek must not flip the room back (this is what made pause "bounce").
   * Pure: caller passes a server-corrected `nowMs` (PartyClock.now()) and my uid.
   * Keeps local state only when ALL are true: same track, my own stamp, my stamp is newer than the
   * incoming stamp, and my stamp is recent (default 15 s). Anyone newer (incl. other mods) still wins.
   */
  function shouldKeepLocalMusicState(prev, incoming, nowMs, myUid, windowMs) {
    const me = cleanUid(myUid);
    if (!prev || !incoming || !me) return false;
    const ps = prev.musicSync;
    if (!ps || typeof ps !== 'object' || cleanUid(ps.by) !== me) return false;
    const keyOf = (r) => cleanUid(r.musicTrackId || r.musicUrl);
    const key = keyOf(prev);
    if (!key || key !== keyOf(incoming) || cleanUid(ps.key) !== key) return false;
    const pAt = Number(ps.baseAt) || 0;
    if (!(pAt > 0)) return false;
    const inAt = Number(incoming.musicSync && incoming.musicSync.baseAt) || 0;
    if (pAt <= inAt) return false;
    const win = Number.isFinite(Number(windowMs)) && Number(windowMs) > 0 ? Number(windowMs) : 15000;
    const age = (Number(nowMs) || Date.now()) - pAt;
    return age >= -5000 && age < win;
  }

  const api = {
    isRoomOwnerOrAdmin,
    isTrackAddedByUser,
    getActiveQueueItem,
    canUserAddTrack,
    canUserSeekTrack,
    canUserRemoveTrack,
    canUserControlRoomPlayback,
    getTrackPermissions,
    getActiveMediaPermissions,
    reorderQueueList,
    shouldKeepLocalMusicState
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (global) {
    global.PartyQueueRules = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
