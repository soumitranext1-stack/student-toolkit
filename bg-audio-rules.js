/* Background MP3 Audio, Media Session & Playlist Helper Rules
 * Pure, framework-free helpers shared by PartyAudioPlayer (party.js) and unit tests.
 */
(function (global) {
  'use strict';

  function cleanText(val, fallback, maxLen) {
    const s = String(val == null ? '' : val).trim();
    if (!s) return fallback || '';
    return maxLen && s.length > maxLen ? s.slice(0, maxLen) : s;
  }

  function resolveArtworkUrl(src, baseHref) {
    const raw = String(src || '').trim();
    if (!raw) return '';
    if (/^(https?:|data:|blob:)/i.test(raw)) return raw;
    if (baseHref) {
      try {
        return new URL(raw, baseHref).href;
      } catch {
        return raw;
      }
    }
    return raw;
  }

  function inferImageMimeType(url) {
    const u = String(url || '').toLowerCase().split('?')[0];
    if (u.endsWith('.jpg') || u.endsWith('.jpeg')) return 'image/jpeg';
    if (u.endsWith('.webp')) return 'image/webp';
    if (u.endsWith('.svg')) return 'image/svg+xml';
    return 'image/png';
  }

  function buildMediaSessionMetadata(track, opts) {
    const t = track || {};
    const o = opts || {};
    const baseHref = o.baseHref || (typeof location !== 'undefined' && location && location.href ? location.href : '');
    const title = cleanText(t.title, 'Study Game Audio', 120);
    const artist = cleanText(t.artist, 'Study Game Party', 120);
    const album = cleanText(t.album || o.album, 'Study Game MP3 Player', 120);

    const artwork = [];
    const customArt = resolveArtworkUrl(t.artworkUrl || t.thumbnail || t.artwork, baseHref);
    const icon192 = resolveArtworkUrl(o.fallbackIcon192 || 'icon-192.png', baseHref);
    const icon512 = resolveArtworkUrl(o.fallbackIcon512 || 'icon-512.png', baseHref);
    if (customArt) {
      // Omit rigid 512x512 hint on third-party thumbnails and always append local app icons
      // so mobile Chrome / GitHub Pages never drops the notification if external artwork fails.
      artwork.push({
        src: customArt,
        type: inferImageMimeType(customArt)
      });
    }
    if (icon192 && icon192 !== customArt) artwork.push({ src: icon192, sizes: '192x192', type: 'image/png' });
    if (icon512 && icon512 !== customArt) artwork.push({ src: icon512, sizes: '512x512', type: 'image/png' });

    return { title, artist, album, artwork };
  }

  function buildMediaMetadataSignature(meta) {
    const m = meta && typeof meta === 'object' ? meta : {};
    const artList = Array.isArray(m.artwork)
      ? m.artwork.map((a) => `${a && a.src ? a.src : ''}:${a && a.sizes ? a.sizes : ''}`).join(',')
      : String(m.artworkUrl || m.thumbnail || m.artwork || '');
    return `${String(m.title || '')}|${String(m.artist || '')}|${String(m.album || '')}|${artList}`;
  }

  function computeMediaSessionPosition(currentSec, durationSec, playbackRate) {
    const dur = Number(durationSec);
    if (!Number.isFinite(dur) || dur <= 0) return null;
    const rawPos = Number(currentSec);
    const pos = Number.isFinite(rawPos) ? Math.max(0, Math.min(dur, rawPos)) : 0;
    const rate = Number(playbackRate);
    // W3C Media Session spec & Chromium require strictly positive playbackRate (> 0);
    // passing 0 throws TypeError and freezes notification scrub/state. Paused state is
    // communicated via navigator.mediaSession.playbackState = 'paused'.
    return {
      duration: dur,
      playbackRate: Number.isFinite(rate) && rate > 0 ? rate : 1,
      position: pos
    };
  }

  function clampSeekTarget(targetSec, durationSec) {
    const raw = Number(targetSec);
    if (!Number.isFinite(raw)) return 0;
    const pos = Math.max(0, raw);
    const dur = Number(durationSec);
    return Number.isFinite(dur) && dur > 0 ? Math.min(dur, pos) : pos;
  }

  function resolveMediaSessionPlaybackState(state) {
    const s = state && typeof state === 'object' ? state : {};
    if (!s.hasActiveTrack) return 'none';
    return s.isActuallyPlaying ? 'playing' : 'paused';
  }

  function shouldAutoAdvanceOnEnded(queueLength, singleTrackLoop) {
    const len = Number(queueLength) || 0;
    if (len <= 1) return false;
    return !singleTrackLoop;
  }

  function normalizeAudioSourceUrl(url, baseHref) {
    const raw = String(url == null ? '' : url).trim();
    if (!raw) return '';
    if (/^(yt-audio:|yt-audio-search:|data:|blob:)/i.test(raw)) return raw;
    try {
      return new URL(raw, baseHref || (typeof location !== 'undefined' && location && location.href ? location.href : undefined)).href;
    } catch {
      return raw;
    }
  }

  function isSameAudioSource(urlA, urlB, baseHref) {
    const a = normalizeAudioSourceUrl(urlA, baseHref);
    const b = normalizeAudioSourceUrl(urlB, baseHref);
    return Boolean(a && b && a === b);
  }

  function matchesLocalTrackUrl(localState, incomingUrl, baseHref) {
    const loc = localState && typeof localState === 'object' ? localState : {};
    const inc = String(incomingUrl || '').trim();
    if (!inc) return false;
    if (loc.logicalUrl && isSameAudioSource(loc.logicalUrl, inc, baseHref)) return true;
    if (loc.url && isSameAudioSource(loc.url, inc, baseHref)) return true;
    return false;
  }

  function shouldReloadAudioTrack(currentState, incoming) {
    const cur = currentState && typeof currentState === 'object' ? currentState : {};
    const inc = incoming && typeof incoming === 'object' ? incoming : {};
    const baseHref = inc.baseHref || cur.baseHref || '';
    if (!String(inc.url || '').trim()) return false;
    if (Boolean(inc.forceReload)) return true;
    if (!cur.hasAttachedSrc) return true;
    const sameTrack = matchesLocalTrackUrl(cur, inc.url, baseHref);
    if (!sameTrack) return true;
    // Allow an active HTML5 direct stream playing a resolved yt-audio:// track to keep playing
    // without being forced back to hidden YouTube iframe on routine room syncs.
    const isUpgradedDirectHtml5 = cur.engine === 'html5' && inc.engine === 'yt_audio' && Boolean(cur.logicalUrl && isSameAudioSource(cur.logicalUrl, inc.url, baseHref));
    if (cur.engine && inc.engine && cur.engine !== inc.engine && !isUpgradedDirectHtml5) return true;
    const curId = cleanText(cur.trackId, '');
    const incId = cleanText(inc.trackId, '');
    if (curId && incId && curId !== incId) return true;
    return false;
  }

  function normalizeAudioSyncState(raw, fallbackRoom) {
    const r = raw && typeof raw === 'object' ? raw : {};
    const fb = fallbackRoom && typeof fallbackRoom === 'object' ? fallbackRoom : {};
    const url = cleanText(r.url != null ? r.url : fb.musicUrl, '');
    const trackId = cleanText(r.trackId != null ? r.trackId : fb.musicTrackId, '');
    const playing = r.playing != null ? Boolean(r.playing) : Boolean(fb.musicPlaying && url);
    const rawSeek = Number(r.seekSec);
    const seekSec = Number.isFinite(rawSeek) && rawSeek >= 0 ? Math.round(rawSeek * 100) / 100 : 0;
    const rawDur = Number(r.durationSec != null ? r.durationSec : fb.musicDurationSec);
    const durationSec = Number.isFinite(rawDur) && rawDur > 0 ? Math.round(rawDur * 100) / 100 : 0;
    const rawRate = Number(r.playbackRate);
    const playbackRate = Number.isFinite(rawRate) && rawRate > 0 ? Math.min(2, Math.max(0.5, rawRate)) : 1;
    const rawUpdatedAt = Number(r.updatedAt != null ? r.updatedAt : fb.updatedAt);
    const updatedAt = Number.isFinite(rawUpdatedAt) && rawUpdatedAt > 0 ? rawUpdatedAt : Date.now();
    const updatedBy = cleanText(r.updatedBy, '');
    const rawSeq = Number(r.seq);
    const seq = Number.isFinite(rawSeq) && rawSeq >= 0 ? Math.floor(rawSeq) : 0;
    return {
      url,
      trackId,
      playing,
      seekSec,
      durationSec,
      playbackRate,
      updatedAt,
      updatedBy,
      seq
    };
  }

  function buildAudioSyncSignature(audioSync) {
    const as = normalizeAudioSyncState(audioSync);
    return `${as.url}|${as.trackId}|${as.seq}|${as.playing ? 1 : 0}|${Math.round(as.seekSec * 10)}|${as.updatedAt}`;
  }

  function computeAudioTargetSec(audioSync, nowMs) {
    const as = normalizeAudioSyncState(audioSync);
    const now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    let target = as.seekSec;
    if (as.playing) {
      const elapsedSec = Math.max(0, (now - as.updatedAt) / 1000);
      target = as.seekSec + elapsedSec * as.playbackRate;
    }
    if (as.durationSec > 0) {
      target = Math.min(as.durationSec, target);
    }
    return Math.max(0, Math.round(target * 100) / 100);
  }

  function resolveSafeAudioSyncState(prevRoom, incomingRoom, nowMs) {
    const now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
    const inc = incomingRoom && typeof incomingRoom === 'object' ? incomingRoom : {};
    const incAs = normalizeAudioSyncState(inc.audioSync, inc);
    if (!prevRoom || typeof prevRoom !== 'object') {
      return {
        usePrev: false,
        audioSync: incAs
      };
    }
    const prevAs = normalizeAudioSyncState(prevRoom.audioSync, prevRoom);
    // Keep newer local/room audioSync when a stale member join/leave snapshot carries an older seq
    if (prevAs.seq > incAs.seq && (now - prevAs.updatedAt) < 30000) {
      return { usePrev: true, audioSync: prevAs };
    }
    if (prevAs.seq === incAs.seq && prevAs.seq > 0 && prevAs.updatedAt > incAs.updatedAt && (now - prevAs.updatedAt) < 6000) {
      return { usePrev: true, audioSync: prevAs };
    }
    return { usePrev: false, audioSync: incAs };
  }

  function shouldIgnoreRoomAudioSync(localState, incomingRoom, opts) {
    const loc = localState && typeof localState === 'object' ? localState : {};
    const inc = incomingRoom && typeof incomingRoom === 'object' ? incomingRoom : {};
    const o = opts && typeof opts === 'object' ? opts : {};
    const source = String(o.source || 'local');

    if (source !== 'snapshot') {
      return {
        ignore: false,
        metadataOnly: false,
        preserveLocalPlaying: false,
        preserveProgress: true,
        isRemoteSyncCommand: false,
        reason: 'local_or_open'
      };
    }

    const isHidden = Boolean(o.isHidden);
    const nowMs = Number.isFinite(Number(o.nowMs)) ? Number(o.nowMs) : Date.now();
    const returnGraceMs = Number.isFinite(Number(o.returnGraceMs)) ? Math.max(0, Number(o.returnGraceMs)) : 6000;
    const localActionGraceMs = Number.isFinite(Number(o.localActionGraceMs)) ? Math.max(0, Number(o.localActionGraceMs)) : 8000;
    const lastVisibleReturnAt = Number(loc.lastVisibleReturnAt || 0);
    const lastLocalActionAt = Number(loc.lastLocalActionAt || 0);
    const withinReturnGrace = lastVisibleReturnAt > 0 && nowMs >= lastVisibleReturnAt && (nowMs - lastVisibleReturnAt) < returnGraceMs;
    const withinLocalActionGrace = lastLocalActionAt > 0 && nowMs >= lastLocalActionAt && (nowMs - lastLocalActionAt) < localActionGraceMs;
    const hasActiveTrack = Boolean(loc.hasActiveTrack && String(loc.logicalUrl || loc.url || '').trim());
    const incomingUrl = String(inc.musicUrl || '').trim();
    const baseHref = o.baseHref || '';
    const localUid = cleanText(o.localUid || loc.localUid, '');
    const incAs = inc.audioSync && typeof inc.audioSync === 'object' ? normalizeAudioSyncState(inc.audioSync, inc) : null;
    const localAppliedSeq = Math.max(0, Math.floor(Number(loc.lastAppliedAudioSyncSeq || 0)));
    const isOwnEcho = Boolean(incAs && incAs.updatedBy && localUid && incAs.updatedBy === localUid);
    const isNewRemoteSyncCmd = Boolean(
      incAs &&
      incAs.seq > localAppliedSeq &&
      !isOwnEcho &&
      incomingUrl &&
      !(inc.mode === 'video' && inc.mediaPlayMode === 'video')
    );

    // Genuine 2-device remote audio sync command (track change, play/pause, or seek with higher seq from another device)
    // MUST apply smoothly across connected devices, while member join/leave snapshots (same seq) stay ignored below!
    if (isNewRemoteSyncCmd) {
      return {
        ignore: false,
        metadataOnly: false,
        preserveLocalPlaying: false,
        preserveProgress: false,
        isRemoteSyncCommand: true,
        reason: 'remote_audio_sync_seq'
      };
    }

    // Never allow a background snapshot to switch into video mode and kill active audio
    if (inc.mode === 'video' && inc.mediaPlayMode === 'video') {
      if (hasActiveTrack && (isHidden || withinReturnGrace || withinLocalActionGrace)) {
        return {
          ignore: true,
          metadataOnly: false,
          preserveLocalPlaying: true,
          preserveProgress: true,
          reason: 'protected_from_video_snapshot'
        };
      }
      return {
        ignore: false,
        metadataOnly: false,
        preserveLocalPlaying: false,
        preserveProgress: false,
        reason: 'video_mode_snapshot'
      };
    }

    // Partial/stale snapshot without musicUrl must never kill active audio while hidden or returning
    if (!incomingUrl) {
      if (hasActiveTrack && (isHidden || withinReturnGrace || withinLocalActionGrace)) {
        return {
          ignore: true,
          metadataOnly: false,
          preserveLocalPlaying: true,
          preserveProgress: true,
          reason: 'protected_from_empty_snapshot'
        };
      }
      return {
        ignore: false,
        metadataOnly: false,
        preserveLocalPlaying: false,
        preserveProgress: false,
        reason: 'empty_snapshot'
      };
    }

    // While app is in background / screen off, never overwrite, force-pause, or reset local playback
    if (hasActiveTrack && isHidden) {
      return {
        ignore: true,
        metadataOnly: true,
        preserveLocalPlaying: true,
        preserveProgress: true,
        reason: 'background_hidden'
      };
    }

    // While returning to the app (presence writes + snapshot storm), never overwrite or freeze local progress
    if (hasActiveTrack && withinReturnGrace) {
      return {
        ignore: true,
        metadataOnly: true,
        preserveLocalPlaying: true,
        preserveProgress: true,
        reason: 'visible_return_grace'
      };
    }

    // After any recent local Media Session or app playback action, do not let stale snapshots revert it
    if (hasActiveTrack && withinLocalActionGrace) {
      return {
        ignore: true,
        metadataOnly: true,
        preserveLocalPlaying: true,
        preserveProgress: true,
        reason: 'local_action_grace'
      };
    }

    // Routine room snapshots (presence heartbeats, chat, seats, reactions) for the SAME track must never
    // force-pause, reload src, or reset currentTime
    if (hasActiveTrack && matchesLocalTrackUrl(loc, incomingUrl, baseHref)) {
      return {
        ignore: true,
        metadataOnly: true,
        preserveLocalPlaying: true,
        preserveProgress: true,
        reason: 'same_track_snapshot'
      };
    }

    return {
      ignore: false,
      metadataOnly: false,
      preserveLocalPlaying: false,
      preserveProgress: false,
      reason: 'new_track_snapshot'
    };
  }

  function shouldIgnorePageHideUnload(eventPersisted, opts) {
    if (Boolean(eventPersisted)) return true;
    const o = opts && typeof opts === 'object' ? opts : {};
    if (Boolean(o.isAudioPlaying) || Boolean(o.hasActiveTrack) || Boolean(o.keepAliveInBackground)) return true;
    return false;
  }

  function shouldAttemptBackgroundResume(state) {
    const s = state && typeof state === 'object' ? state : {};
    if (!s.wantPlaying) return false;
    if (s.explicitUserPause) return false;
    if (s.speakerOn === false) return false;
    if (s.ended) return false;
    const maxAttempts = Number.isFinite(Number(s.maxAttempts)) ? Math.max(1, Number(s.maxAttempts)) : 4;
    const attempts = Number.isFinite(Number(s.attempts)) ? Math.max(0, Number(s.attempts)) : 0;
    if (attempts < maxAttempts) return true;
    // Allow a fresh recovery attempt after a cooldown window instead of permanently giving up while screen is off
    const lastAttemptAt = Number(s.lastAttemptAt || 0);
    const nowMs = Number.isFinite(Number(s.nowMs)) ? Number(s.nowMs) : Date.now();
    const cooldownMs = Number.isFinite(Number(s.cooldownMs)) ? Math.max(2000, Number(s.cooldownMs)) : 15000;
    if (lastAttemptAt > 0 && nowMs - lastAttemptAt >= cooldownMs) {
      return true;
    }
    return false;
  }

  function shouldSkipStaleSelfEviction(opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    return Boolean(o.isHidden) || Boolean(o.isAudioPlaying) || Boolean(o.hasActiveTrack);
  }

  function buildSilentKeepAliveWavDataUri(durationSec) {
    const sampleRate = 8000;
    const secs = Number.isFinite(Number(durationSec)) ? Math.max(0.2, Math.min(2, Number(durationSec))) : 0.5;
    const dataSize = Math.floor(sampleRate * secs);
    const totalSize = 44 + dataSize;
    const bytes = new Uint8Array(totalSize);
    const writeStr = (off, str) => {
      for (let i = 0; i < str.length; i++) bytes[off + i] = str.charCodeAt(i);
    };
    const writeU32 = (off, val) => {
      bytes[off] = val & 0xff;
      bytes[off + 1] = (val >>> 8) & 0xff;
      bytes[off + 2] = (val >>> 16) & 0xff;
      bytes[off + 3] = (val >>> 24) & 0xff;
    };
    const writeU16 = (off, val) => {
      bytes[off] = val & 0xff;
      bytes[off + 1] = (val >>> 8) & 0xff;
    };
    writeStr(0, 'RIFF');
    writeU32(4, 36 + dataSize);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    writeU32(16, 16);
    writeU16(20, 1); // PCM
    writeU16(22, 1); // mono
    writeU32(24, sampleRate);
    writeU32(28, sampleRate);
    writeU16(32, 1); // block align
    writeU16(34, 8); // 8-bit unsigned PCM
    writeStr(36, 'data');
    writeU32(40, dataSize);
    bytes.fill(128, 44); // 0x80 = exact silence in 8-bit unsigned PCM
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    let b64 = '';
    for (let i = 0; i < bytes.length; i += 3) {
      const a = bytes[i];
      const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
      const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
      const triplet = (a << 16) | (b << 8) | c;
      b64 += alphabet[(triplet >>> 18) & 63];
      b64 += alphabet[(triplet >>> 12) & 63];
      b64 += i + 1 < bytes.length ? alphabet[(triplet >>> 6) & 63] : '=';
      b64 += i + 2 < bytes.length ? alphabet[triplet & 63] : '=';
    }
    return 'data:audio/wav;base64,' + b64;
  }

  const api = {
    resolveArtworkUrl,
    inferImageMimeType,
    buildMediaSessionMetadata,
    buildMediaMetadataSignature,
    computeMediaSessionPosition,
    clampSeekTarget,
    resolveMediaSessionPlaybackState,
    normalizeAudioSourceUrl,
    isSameAudioSource,
    matchesLocalTrackUrl,
    normalizeAudioSyncState,
    buildAudioSyncSignature,
    computeAudioTargetSec,
    resolveSafeAudioSyncState,
    shouldReloadAudioTrack,
    shouldIgnoreRoomAudioSync,
    shouldAutoAdvanceOnEnded,
    shouldIgnorePageHideUnload,
    shouldAttemptBackgroundResume,
    shouldSkipStaleSelfEviction,
    buildSilentKeepAliveWavDataUri
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (global) {
    global.BgAudioRules = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
