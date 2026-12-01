"use strict";
/* =====================================================================
   STUDY GAME — MODULAR PARTY MEDIA & VOICE ENGINE (v75)
   · PartyAudioPlayer: Clean persistent HTML5 <audio> background playback,
     GitHub Pages / mobile Chrome MediaSession, 2-device audioSync
   · PartyVideoSync: Anti-stutter HTML5/YouTube video sync, shared
     MediaSession, per-adder seek ownership, zero seek chat log spam
   · PartyWebRtcMesh: Rock-solid mic capture & immediate hardware stream
     release on mute/toggle-off/seat-change/room-exit (zero "Mic Busy")
   ===================================================================== */

/* ===== 1. Persistent Background Audio Player + MediaSession + 2-Device Sync ===== */
const PartyAudioPlayer = (() => {
  const SILENT_PRIME_WAV = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

  let audioEl = null;
  let ytPlayer = null;
  let ytApiLoading = false;
  let ytReadyCbs = [];
  let activeEngine = ''; // 'html5' | 'yt_audio'
  let currentUrl = '';
  let logicalUrl = '';
  let currentTrackId = '';
  let wantPlaying = false;
  let explicitUserPause = false;
  let speakerOn = true;
  let baseVolume = 0.75;
  let duckFactor = 1.0;
  let wantLoop = false;
  let expectedDurationSec = 0;
  let scrubbing = false;
  let html5Priming = false;
  let resolveToken = 0;
  let lastLocalActionAt = 0;
  let lastVisibleReturnAt = 0;
  let lastAppliedAudioSyncSeq = 0;
  let lastMetaSig = '';
  let lastPosSyncAt = 0;
  let progTimer = 0;
  let audioSyncBc = null;
  let wakeLockEnabled = false;
  let wakeLockSentinel = null;
  let currentMeta = { title: 'Study Game Audio', artist: 'Study Game Party', album: 'Study Game Party', artworkUrl: '' };

  let onEndedCb = null;
  let onErrorCb = null;
  let mediaHandlers = { onPlay: null, onPause: null, onPrev: null, onNext: null, onSeek: null };

  const BgRules = () => (typeof window !== 'undefined' && window.BgAudioRules ? window.BgAudioRules : null);
  const Cat = () => (typeof window !== 'undefined' && window.PartyMediaCatalog ? window.PartyMediaCatalog : null);

  function fmtClock(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  function extractYtAudioId(url) {
    const s = String(url || '').trim();
    const m = s.match(/^yt-audio:\/\/([a-zA-Z0-9_-]{11})$/i);
    if (m) return m[1];
    if (/youtube\.com|youtu\.be/i.test(s) && typeof parseYouTubeVideoId === 'function') {
      return parseYouTubeVideoId(s);
    }
    return '';
  }

  function extractYtSearchQuery(url) {
    const s = String(url || '').trim();
    const m = s.match(/^yt-audio-search:\/\/(.+)$/i);
    if (!m) return '';
    try { return decodeURIComponent(m[1]).trim(); } catch { return m[1].trim(); }
  }

  function isFakeAudioUrl(url) {
    const cat = Cat();
    if (cat && typeof cat.isFakeDemoAudioUrl === 'function') return cat.isFakeDemoAudioUrl(url);
    return !url || /^data:/i.test(String(url));
  }

  function ensureAudioElement() {
    if (audioEl && document.body && document.body.contains(audioEl)) return audioEl;
    let el = document.getElementById('bgAudioPlayer');
    if (!el) {
      el = document.createElement('audio');
      el.id = 'bgAudioPlayer';
      el.setAttribute('controls', '');
      el.setAttribute('aria-hidden', 'true');
      el.setAttribute('tabindex', '-1');
      el.setAttribute('playsinline', '');
      el.setAttribute('webkit-playsinline', '');
      el.preload = 'auto';
      el.style.cssText = 'display:block !important;position:fixed;left:0;bottom:0;width:1px;height:1px;opacity:0.001;pointer-events:none;z-index:-1';
      document.body.appendChild(el);
    }
    if (!el.dataset.sgCleanBound) {
      el.dataset.sgCleanBound = '1';
      el.addEventListener('play', () => {
        if (html5Priming) return;
        syncMediaSessionState(true);
        startProgressTicker();
        updateProgressDom();
      });
      el.addEventListener('playing', () => {
        if (html5Priming) return;
        syncMediaSessionState(true);
        updateProgressDom();
      });
      el.addEventListener('pause', () => {
        if (html5Priming) return;
        syncMediaSessionState(true);
        updateProgressDom();
      });
      el.addEventListener('loadedmetadata', () => {
        if (html5Priming) return;
        syncMediaSessionState(true);
        updateProgressDom();
      });
      el.addEventListener('timeupdate', () => {
        if (html5Priming) return;
        updateProgressDom();
        syncMediaSessionState(false);
      });
      el.addEventListener('ended', () => {
        if (html5Priming) return;
        if (wantLoop && activeEngine === 'html5') {
          try { el.currentTime = 0; el.play().catch(() => {}); } catch {}
          return;
        }
        if (typeof onEndedCb === 'function') onEndedCb();
      });
      el.addEventListener('error', () => {
        if (html5Priming || !currentUrl || activeEngine !== 'html5') return;
        if (typeof onErrorCb === 'function') {
          onErrorCb({ engine: 'html5', url: logicalUrl || currentUrl, trackId: currentTrackId });
        }
      });
    }
    audioEl = el;
    applyVolume();
    return el;
  }

  function primeHtml5AudioForUserGesture() {
    const el = ensureAudioElement();
    if (!el) return;
    if (el.src && !el.src.startsWith('data:') && !el.paused) return;
    html5Priming = true;
    try {
      el.muted = true;
      el.src = SILENT_PRIME_WAV;
      const p = el.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (html5Priming) {
            try { el.pause(); } catch {}
          }
          html5Priming = false;
          applyVolume();
        }).catch(() => {
          html5Priming = false;
          applyVolume();
        });
      } else {
        html5Priming = false;
        applyVolume();
      }
    } catch {
      html5Priming = false;
      applyVolume();
    }
  }

  function applyVolume() {
    const eff = speakerOn ? Math.max(0, Math.min(1, baseVolume * duckFactor)) : 0;
    if (audioEl && !html5Priming) {
      audioEl.muted = !speakerOn;
      audioEl.volume = eff;
    }
    if (ytPlayer) {
      try {
        if (!speakerOn) ytPlayer.mute();
        else {
          ytPlayer.unMute();
          ytPlayer.setVolume(Math.round(eff * 100));
        }
      } catch {}
    }
  }

  function getProgress() {
    if (activeEngine === 'html5' && audioEl && !html5Priming) {
      const cur = Number.isFinite(audioEl.currentTime) ? audioEl.currentTime : 0;
      const rawDur = Number.isFinite(audioEl.duration) && audioEl.duration > 0 ? audioEl.duration : expectedDurationSec;
      return { currentSec: Math.max(0, cur), durationSec: Math.max(0, rawDur || 0) };
    }
    if (activeEngine === 'yt_audio' && ytPlayer) {
      try {
        const cur = Number(ytPlayer.getCurrentTime ? ytPlayer.getCurrentTime() : 0) || 0;
        const dur = Number(ytPlayer.getDuration ? ytPlayer.getDuration() : 0) || expectedDurationSec;
        return { currentSec: Math.max(0, cur), durationSec: Math.max(0, dur || 0) };
      } catch {}
    }
    return { currentSec: 0, durationSec: Math.max(0, expectedDurationSec || 0) };
  }

  function isActuallyPlaying() {
    if (activeEngine === 'html5' && audioEl && !html5Priming) {
      return !audioEl.paused && !audioEl.ended && Boolean(audioEl.currentSrc || audioEl.src);
    }
    if (activeEngine === 'yt_audio' && ytPlayer && typeof ytPlayer.getPlayerState === 'function') {
      try { return ytPlayer.getPlayerState() === 1; } catch {}
    }
    return false;
  }

  function hasActiveTrackNow() {
    return Boolean(activeEngine && (logicalUrl || currentUrl));
  }

  function bindMediaSessionHandlers(force) {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    if (!force && window.__sgMediaSessionOwner === 'audio') return;
    window.__sgMediaSessionOwner = 'audio';
    const ms = navigator.mediaSession;
    const setH = (act, fn) => { try { ms.setActionHandler(act, fn); } catch {} };
    setH('play', () => {
      lastLocalActionAt = Date.now();
      explicitUserPause = false;
      if (typeof mediaHandlers.onPlay === 'function') mediaHandlers.onPlay();
      else setPlaying(true);
    });
    setH('pause', () => {
      lastLocalActionAt = Date.now();
      explicitUserPause = true;
      if (typeof mediaHandlers.onPause === 'function') mediaHandlers.onPause();
      else setPlaying(false);
    });
    setH('stop', () => {
      lastLocalActionAt = Date.now();
      explicitUserPause = true;
      if (typeof mediaHandlers.onPause === 'function') mediaHandlers.onPause();
      else setPlaying(false);
    });
    setH('previoustrack', () => {
      lastLocalActionAt = Date.now();
      if (typeof mediaHandlers.onPrev === 'function') mediaHandlers.onPrev();
    });
    setH('nexttrack', () => {
      lastLocalActionAt = Date.now();
      if (typeof mediaHandlers.onNext === 'function') mediaHandlers.onNext();
    });
    setH('seekbackward', (details) => {
      lastLocalActionAt = Date.now();
      const step = Number(details && details.seekOffset) || 10;
      const next = Math.max(0, getProgress().currentSec - step);
      seekTo(next);
      if (typeof mediaHandlers.onSeek === 'function') mediaHandlers.onSeek(next);
    });
    setH('seekforward', (details) => {
      lastLocalActionAt = Date.now();
      const step = Number(details && details.seekOffset) || 10;
      const prog = getProgress();
      const next = prog.durationSec > 0 ? Math.min(prog.durationSec, prog.currentSec + step) : prog.currentSec + step;
      seekTo(next);
      if (typeof mediaHandlers.onSeek === 'function') mediaHandlers.onSeek(next);
    });
    setH('seekto', (details) => {
      if (!details || !Number.isFinite(Number(details.seekTime))) return;
      lastLocalActionAt = Date.now();
      const next = Math.max(0, Number(details.seekTime));
      seekTo(next);
      if (typeof mediaHandlers.onSeek === 'function') mediaHandlers.onSeek(next);
    });
  }

  function syncMediaSessionMetadata(meta) {
    if (meta) currentMeta = { ...currentMeta, ...meta };
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
    bindMediaSessionHandlers(false);
    const rules = BgRules();
    const baseHref = typeof window !== 'undefined' && window.location ? window.location.href : '';
    const built = rules && typeof rules.buildMediaSessionMetadata === 'function'
      ? rules.buildMediaSessionMetadata(currentMeta, { baseHref })
      : {
          title: currentMeta.title || 'Study Game Audio',
          artist: currentMeta.artist || 'Study Game Party',
          album: currentMeta.album || 'Study Game Party',
          artwork: [
            { src: new URL('./icon-192.png', baseHref || 'https://localhost/').href, sizes: '192x192', type: 'image/png' },
            { src: new URL('./icon-512.png', baseHref || 'https://localhost/').href, sizes: '512x512', type: 'image/png' }
          ]
        };
    const sig = rules && typeof rules.buildMediaMetadataSignature === 'function'
      ? rules.buildMediaMetadataSignature(built)
      : JSON.stringify(built);
    if (sig !== lastMetaSig || window.__sgMediaSessionOwner !== 'audio') {
      lastMetaSig = sig;
      window.__sgMediaSessionOwner = 'audio';
      try { navigator.mediaSession.metadata = new MediaMetadata(built); } catch {}
    }
  }

  function syncMediaSessionState(forcePos) {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    if (window.__sgMediaSessionOwner && window.__sgMediaSessionOwner !== 'audio') return;
    const rules = BgRules();
    const hasTrack = hasActiveTrackNow();
    const playingNow = isActuallyPlaying();
    const pbState = rules && typeof rules.resolveMediaSessionPlaybackState === 'function'
      ? rules.resolveMediaSessionPlaybackState({ hasActiveTrack: hasTrack, isActuallyPlaying: playingNow })
      : (!hasTrack ? 'none' : (playingNow ? 'playing' : 'paused'));
    try { navigator.mediaSession.playbackState = pbState; } catch {}

    const now = Date.now();
    if (!forcePos && now - lastPosSyncAt < 900) return;
    lastPosSyncAt = now;
    if (!hasTrack || typeof navigator.mediaSession.setPositionState !== 'function') return;
    const prog = getProgress();
    const posState = rules && typeof rules.computeMediaSessionPosition === 'function'
      ? rules.computeMediaSessionPosition(prog.currentSec, prog.durationSec, 1, playingNow)
      : (prog.durationSec > 0 ? { duration: prog.durationSec, playbackRate: 1, position: Math.min(prog.durationSec, prog.currentSec) } : null);
    if (posState) {
      try { navigator.mediaSession.setPositionState(posState); } catch {}
    }
  }

  function updateProgressDom() {
    const root = document.getElementById('partyFsRoot');
    if (!root) return;
    const prog = getProgress();
    const scrub = root.querySelector('[data-audio-scrub]');
    if (scrub && !scrubbing) {
      const maxVal = prog.durationSec > 0 ? Math.max(1, Math.round(prog.durationSec)) : Number(scrub.max || 100);
      if (String(scrub.max) !== String(maxVal)) scrub.max = String(maxVal);
      scrub.value = String(Math.min(maxVal, Math.floor(prog.currentSec)));
    }
    const timeEl = root.querySelector('[data-audio-time]');
    if (timeEl && !scrubbing) {
      timeEl.textContent = `${fmtClock(prog.currentSec)} / ${fmtClock(prog.durationSec)}`;
    }
  }

  function startProgressTicker() {
    if (progTimer) return;
    progTimer = setInterval(() => {
      if (!hasActiveTrackNow()) {
        clearInterval(progTimer);
        progTimer = 0;
        return;
      }
      updateProgressDom();
    }, 500);
  }

  function destroyYtAudio() {
    if (ytPlayer) {
      try { ytPlayer.stopVideo(); } catch {}
      try { ytPlayer.destroy(); } catch {}
      ytPlayer = null;
    }
    const host = document.getElementById('sgYtAudioHost');
    if (host) host.innerHTML = '';
  }

  function loadYouTubeIframeApi(cb) {
    if (window.YT && window.YT.Player) { cb(); return; }
    ytReadyCbs.push(cb);
    if (ytApiLoading) return;
    ytApiLoading = true;
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === 'function') { try { prevReady(); } catch {} }
      const cbs = ytReadyCbs.splice(0);
      cbs.forEach(fn => { try { fn(); } catch {} });
    };
    if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
      const sc = document.createElement('script');
      sc.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(sc);
    }
  }

  function startYtAudioFallback(videoId, playNow, startAtSec) {
    destroyYtAudio();
    if (!videoId) return;
    activeEngine = 'yt_audio';
    let host = document.getElementById('sgYtAudioHost');
    if (!host) {
      host = document.createElement('div');
      host.id = 'sgYtAudioHost';
      host.style.cssText = 'position:fixed;left:0;bottom:0;width:1px;height:1px;opacity:0.001;pointer-events:none;z-index:-1;overflow:hidden';
      document.body.appendChild(host);
    }
    const slot = document.createElement('div');
    slot.id = 'sgYtAudioFrame_' + Date.now();
    host.appendChild(slot);
    loadYouTubeIframeApi(() => {
      if (activeEngine !== 'yt_audio') return;
      try {
        ytPlayer = new window.YT.Player(slot.id, {
          height: '1',
          width: '1',
          videoId,
          playerVars: { autoplay: playNow ? 1 : 0, controls: 0, playsinline: 1, rel: 0, start: Math.max(0, Math.floor(startAtSec || 0)) },
          events: {
            onReady: (ev) => {
              applyVolume();
              if (startAtSec > 1) { try { ev.target.seekTo(startAtSec, true); } catch {} }
              if (playNow) { try { ev.target.playVideo(); } catch {} }
              syncMediaSessionState(true);
              startProgressTicker();
            },
            onStateChange: (ev) => {
              syncMediaSessionState(true);
              if (ev.data === 0) {
                if (wantLoop) { try { ev.target.seekTo(0, true); ev.target.playVideo(); } catch {} }
                else if (typeof onEndedCb === 'function') onEndedCb();
              }
            },
            onError: () => {
              if (typeof onErrorCb === 'function') onErrorCb({ engine: 'yt_audio', url: logicalUrl || currentUrl, trackId: currentTrackId });
            }
          }
        });
      } catch {}
    });
  }

  function attachHtml5AndPlay(streamUrl, playNow, startAtSec) {
    destroyYtAudio();
    const el = ensureAudioElement();
    activeEngine = 'html5';
    currentUrl = streamUrl;
    html5Priming = false;
    el.loop = Boolean(wantLoop);
    el.src = streamUrl;
    applyVolume();
    const applySeek = () => {
      if (startAtSec > 0.5) {
        try { el.currentTime = startAtSec; } catch {}
      }
    };
    if (startAtSec > 0.5) {
      el.addEventListener('loadedmetadata', applySeek, { once: true });
    }
    if (playNow) {
      el.play().catch(() => {});
    }
    syncMediaSessionMetadata();
    syncMediaSessionState(true);
    startProgressTicker();
  }

  async function resolveAndPlayYtAudioHtml5First(url, playNow, startAtSec, fromGesture) {
    const myTok = ++resolveToken;
    logicalUrl = url;
    if (fromGesture && playNow) primeHtml5AudioForUserGesture();
    const cat = Cat();
    let ytId = extractYtAudioId(url);
    if (!ytId) {
      const q = extractYtSearchQuery(url);
      if (q && cat && typeof cat.searchYouTubeVideos === 'function') {
        try {
          const res = await cat.searchYouTubeVideos(q, { maxResults: 3 });
          if (myTok !== resolveToken) return;
          if (res && res.items && res.items[0] && res.items[0].videoId) {
            ytId = res.items[0].videoId;
          }
        } catch {}
      }
    }
    if (myTok !== resolveToken) return;
    if (!ytId) {
      if (typeof onErrorCb === 'function') onErrorCb({ engine: 'yt_audio', url, trackId: currentTrackId });
      return;
    }
    if (cat && typeof cat.resolveDirectHtml5AudioStream === 'function') {
      try {
        const res = await cat.resolveDirectHtml5AudioStream(`yt-audio://${ytId}`);
        if (myTok !== resolveToken) return;
        if (res && res.ok && res.url) {
          if (res.durationSec > 0) expectedDurationSec = res.durationSec;
          attachHtml5AndPlay(res.url, playNow, startAtSec);
          return;
        }
      } catch {}
    }
    if (myTok !== resolveToken) return;
    startYtAudioFallback(ytId, playNow, startAtSec);
  }

  function playUrl(url, opts) {
    const o = opts || {};
    const clean = String(url || '').trim();
    if (!clean || isFakeAudioUrl(clean)) return;
    const playNow = o.playNow !== false;
    const startAtSec = Math.max(0, Number(o.startAtSec || 0));
    logicalUrl = clean;
    currentTrackId = String(o.trackId || currentTrackId || '');
    wantPlaying = playNow;
    explicitUserPause = !playNow;
    if (o.meta) syncMediaSessionMetadata(o.meta);
    else bindMediaSessionHandlers(true);

    if (extractYtAudioId(clean) || extractYtSearchQuery(clean)) {
      resolveAndPlayYtAudioHtml5First(clean, playNow, startAtSec, Boolean(o.fromGesture));
    } else {
      attachHtml5AndPlay(clean, playNow, startAtSec);
    }
  }

  function setPlaying(play, opts) {
    const o = opts || {};
    const want = Boolean(play);
    wantPlaying = want;
    explicitUserPause = !want;
    if (!o.fromRemoteSync) lastLocalActionAt = Date.now();
    if (activeEngine === 'html5' && audioEl && !html5Priming) {
      if (want) audioEl.play().catch(() => {});
      else try { audioEl.pause(); } catch {}
    } else if (activeEngine === 'yt_audio' && ytPlayer) {
      try { want ? ytPlayer.playVideo() : ytPlayer.pauseVideo(); } catch {}
    }
    syncMediaSessionState(true);
  }

  function seekTo(sec, opts) {
    const o = opts || {};
    const rules = BgRules();
    const prog = getProgress();
    const target = rules && typeof rules.clampSeekTarget === 'function'
      ? rules.clampSeekTarget(sec, prog.durationSec)
      : Math.max(0, Number(sec) || 0);
    if (!o.fromRemoteSync) lastLocalActionAt = Date.now();
    if (activeEngine === 'html5' && audioEl && !html5Priming) {
      try { audioEl.currentTime = target; } catch {}
    } else if (activeEngine === 'yt_audio' && ytPlayer) {
      try { ytPlayer.seekTo(target, true); } catch {}
    }
    updateProgressDom();
    syncMediaSessionState(true);
    return target;
  }

  function stop() {
    resolveToken++;
    wantPlaying = false;
    explicitUserPause = true;
    activeEngine = '';
    currentUrl = '';
    logicalUrl = '';
    currentTrackId = '';
    expectedDurationSec = 0;
    if (progTimer) { clearInterval(progTimer); progTimer = 0; }
    destroyYtAudio();
    if (audioEl) {
      html5Priming = false;
      try { audioEl.pause(); } catch {}
      try { audioEl.removeAttribute('src'); audioEl.load(); } catch {}
    }
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      if (!window.__sgMediaSessionOwner || window.__sgMediaSessionOwner === 'audio') {
        window.__sgMediaSessionOwner = '';
        try { navigator.mediaSession.playbackState = 'none'; } catch {}
      }
    }
  }

  function recordAppliedSyncSeq(audioSync) {
    const seq = Number(audioSync && audioSync.seq || 0);
    if (seq > lastAppliedAudioSyncSeq) lastAppliedAudioSyncSeq = seq;
  }

  function initAudioCrossTabChannel() {
    if (!audioSyncBc && typeof BroadcastChannel !== 'undefined') {
      try {
        audioSyncBc = new BroadcastChannel('sg_party_audio_sync');
        audioSyncBc.onmessage = (ev) => handleIncomingCrossTabSync(ev && ev.data);
      } catch {}
    }
    if (typeof window !== 'undefined' && !window.__sgPartyAudioStorageBound) {
      window.__sgPartyAudioStorageBound = true;
      window.addEventListener('storage', (ev) => {
        if (ev.key !== 'sg_party_audio_sync_ping' || !ev.newValue) return;
        try { handleIncomingCrossTabSync(JSON.parse(ev.newValue)); } catch {}
      });
    }
  }

  function handleIncomingCrossTabSync(payload) {
    if (!payload || !payload.roomId || !payload.audioSync) return;
    if (payload.fromUid && typeof uid !== 'undefined' && payload.fromUid === uid) return;
    if (typeof partyRooms === 'undefined' || !Array.isArray(partyRooms)) return;
    const rm = partyRooms.find(r => r && r.id === payload.roomId);
    if (!rm) return;
    const rules = BgRules();
    const inc = rules && typeof rules.normalizeAudioSyncState === 'function'
      ? rules.normalizeAudioSyncState(payload.audioSync, payload)
      : payload.audioSync;
    const cur = rules && typeof rules.normalizeAudioSyncState === 'function'
      ? rules.normalizeAudioSyncState(rm.audioSync, rm)
      : (rm.audioSync || { seq: 0, updatedAt: 0 });
    if (inc.seq < cur.seq && inc.updatedAt <= cur.updatedAt) return;
    rm.audioSync = inc;
    if (payload.musicUrl != null) rm.musicUrl = String(payload.musicUrl);
    if (payload.musicTrackId != null) rm.musicTrackId = String(payload.musicTrackId);
    if (payload.musicTitle) rm.musicTitle = String(payload.musicTitle);
    if (payload.musicArtist) rm.musicArtist = String(payload.musicArtist);
    if (payload.musicThumb != null) rm.musicThumb = String(payload.musicThumb);
    if (payload.musicDurationSec) rm.musicDurationSec = Number(payload.musicDurationSec);
    rm.musicPlaying = Boolean(inc.playing);
    if (typeof savePartyRoomsLocal === 'function') savePartyRoomsLocal();
    const curVr = typeof getCurrentVrRoomId === 'function' ? getCurrentVrRoomId() : null;
    if (curVr === rm.id) {
      syncFromRoom(rm, { source: 'snapshot' });
      if (typeof activePartyRoomId !== 'undefined' && activePartyRoomId === rm.id && typeof renderFullScreenPartyRoom === 'function') {
        renderFullScreenPartyRoom();
      }
    }
  }

  function broadcastSyncUpdate(rm, patch, opts) {
    if (!rm || !rm.id) return null;
    const o = opts || {};
    const now = Date.now();
    const rules = BgRules();
    const prev = rules && typeof rules.normalizeAudioSyncState === 'function'
      ? rules.normalizeAudioSyncState(rm.audioSync, rm)
      : { url: String(rm.musicUrl || ''), trackId: String(rm.musicTrackId || ''), playing: Boolean(rm.musicPlaying), seekSec: 0, durationSec: Number(rm.musicDurationSec || 0), playbackRate: 1, updatedAt: now, updatedBy: '', seq: Number(rm.audioSync?.seq || 0) };
    const p = patch || {};
    const liveProg = getProgress();
    const activeItem = window.PartyQueueRules && typeof window.PartyQueueRules.getActiveQueueItem === 'function'
      ? window.PartyQueueRules.getActiveQueueItem(rm)
      : null;
    const nextRaw = {
      ...prev,
      ...p,
      url: p.url != null ? String(p.url) : String(rm.musicUrl || prev.url || ''),
      trackId: p.trackId != null ? String(p.trackId) : String(rm.musicTrackId || prev.trackId || ''),
      playing: p.playing != null ? Boolean(p.playing) : Boolean(rm.musicPlaying),
      seekSec: p.seekSec != null ? Math.max(0, Number(p.seekSec) || 0) : Math.max(0, Math.round((liveProg.currentSec || 0) * 10) / 10),
      durationSec: p.durationSec != null ? Math.max(0, Number(p.durationSec) || 0) : Math.max(0, Math.round(liveProg.durationSec || rm.musicDurationSec || prev.durationSec || 0)),
      addedByUid: p.addedByUid != null ? String(p.addedByUid) : String((activeItem && activeItem.addedByUid) || prev.addedByUid || ''),
      playbackRate: 1,
      updatedAt: now,
      updatedBy: typeof uid !== 'undefined' ? String(uid || '') : '',
      seq: (prev.seq || 0) + 1
    };
    const next = rules && typeof rules.normalizeAudioSyncState === 'function'
      ? { ...rules.normalizeAudioSyncState(nextRaw, rm), addedByUid: nextRaw.addedByUid }
      : nextRaw;

    rm.audioSync = next;
    rm.musicUrl = next.url;
    rm.musicTrackId = next.trackId;
    rm.musicPlaying = Boolean(next.playing);
    if (next.durationSec > 0) rm.musicDurationSec = next.durationSec;
    rm.updatedAt = now;
    recordAppliedSyncSeq(next);

    if (!o.fromLocalPlayer) syncFromRoom(rm, { source: 'local' });

    initAudioCrossTabChannel();
    try {
      const payload = {
        roomId: rm.id,
        audioSync: next,
        musicUrl: rm.musicUrl,
        musicTrackId: rm.musicTrackId,
        musicTitle: rm.musicTitle || '',
        musicArtist: rm.musicArtist || '',
        musicThumb: rm.musicThumb || '',
        musicPlaying: rm.musicPlaying,
        musicDurationSec: rm.musicDurationSec || 0,
        fromUid: typeof uid !== 'undefined' ? uid : '',
        ts: now
      };
      if (audioSyncBc) audioSyncBc.postMessage(payload);
      localStorage.setItem('sg_party_audio_sync_ping', JSON.stringify(payload));
    } catch {}

    if (!o.skipPersist) {
      if (typeof savePartyRoomsLocal === 'function') savePartyRoomsLocal();
      if (!String(rm.id).startsWith('pr_seed_') && typeof online !== 'undefined' && online && typeof db !== 'undefined' && db && typeof F !== 'undefined' && F && typeof F.updateDoc === 'function' && o.targetedOnly) {
        Promise.resolve(F.updateDoc(F.doc(db, 'party_rooms', rm.id), {
          audioSync: next,
          musicPlaying: rm.musicPlaying,
          musicUrl: rm.musicUrl,
          musicTrackId: rm.musicTrackId,
          updatedAt: now
        })).catch(() => {
          if (typeof persistPartyRoom === 'function') persistPartyRoom(rm, { silentRender: Boolean(o.silentRender) });
        });
        if (!o.silentRender && typeof activePartyRoomId !== 'undefined' && activePartyRoomId === rm.id && typeof renderFullScreenPartyRoom === 'function') {
          renderFullScreenPartyRoom();
        }
      } else if (typeof persistPartyRoom === 'function') {
        persistPartyRoom(rm, { silentRender: Boolean(o.silentRender) });
      }
    }
    return next;
  }

  function syncFromRoom(rm, opts) {
    initAudioCrossTabChannel();
    const o = opts || {};
    const source = String(o.source || 'local');
    const rules = BgRules();
    const baseHref = typeof window !== 'undefined' && window.location ? window.location.href : '';
    const isHidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
    const nowMs = Date.now();

    const guard = rules && typeof rules.shouldIgnoreRoomAudioSync === 'function'
      ? rules.shouldIgnoreRoomAudioSync(
          {
            url: currentUrl,
            logicalUrl: logicalUrl || currentUrl,
            trackId: currentTrackId,
            engine: activeEngine,
            hasActiveTrack: hasActiveTrackNow(),
            wantPlaying,
            isActuallyPlaying: isActuallyPlaying(),
            currentSec: getProgress().currentSec,
            lastLocalActionAt,
            lastVisibleReturnAt,
            lastAppliedAudioSyncSeq
          },
          rm || {},
          {
            source,
            localUid: typeof uid !== 'undefined' ? uid : '',
            isHidden,
            nowMs,
            returnGraceMs: 6000,
            localActionGraceMs: 8000,
            baseHref
          }
        )
      : { ignore: false, metadataOnly: false, isRemoteSyncCommand: false };

    if (guard && guard.ignore) {
      if (guard.metadataOnly && rm && rm.musicUrl) {
        syncMediaSessionMetadata({
          title: rm.musicTitle || currentMeta.title,
          artist: rm.musicArtist || currentMeta.artist,
          album: rm.title || currentMeta.album,
          artworkUrl: rm.musicThumb || currentMeta.artworkUrl
        });
      }
      return;
    }

    if (!rm || !rm.musicUrl || isFakeAudioUrl(rm.musicUrl) || (rm.mode === 'video' && rm.mediaPlayMode === 'video')) {
      if (source === 'local' || (guard && guard.isRemoteSyncCommand)) stop();
      return;
    }

    const qList = Array.isArray(rm.queue) && rm.queue.length ? rm.queue : (Array.isArray(rm.musicQueue) ? rm.musicQueue : []);
    const activeIdx = Number.isFinite(Number(rm.queueIndex)) ? Number(rm.queueIndex) : Number(rm.musicQueueIndex ?? 0);
    const activeTrack = qList[activeIdx] || null;
    const cat = Cat();
    const durSec = Number(rm.musicDurationSec || (activeTrack && activeTrack.durationSec) || 0)
      || (cat && typeof cat.parseDurationLabelToSec === 'function' ? cat.parseDurationLabelToSec(rm.musicDuration || (activeTrack && activeTrack.duration) || '') : 0);

    wantLoop = qList.length <= 1;
    expectedDurationSec = Math.max(0, durSec);
    const meta = {
      title: rm.musicTitle || (activeTrack && activeTrack.title) || 'Study Game Audio',
      artist: rm.musicArtist || (activeTrack && (activeTrack.artist || activeTrack.channel)) || 'Study Game Party',
      album: rm.title || 'Study Game Party',
      artworkUrl: rm.musicThumb || (activeTrack && (activeTrack.thumbnail || activeTrack.artworkUrl)) || ''
    };

    const incAs = rules && typeof rules.normalizeAudioSyncState === 'function' && rm.audioSync
      ? rules.normalizeAudioSyncState(rm.audioSync, rm)
      : (rm.audioSync || null);
    if (incAs && incAs.seq) recordAppliedSyncSeq(incAs);

    const targetSec = incAs && rules && typeof rules.computeAudioTargetSec === 'function'
      ? rules.computeAudioTargetSec(incAs, nowMs)
      : Math.max(0, Number((incAs && incAs.seekSec) || 0));

    const sameSource = rules && typeof rules.matchesLocalTrackUrl === 'function'
      ? rules.matchesLocalTrackUrl({ url: currentUrl, logicalUrl, trackId: currentTrackId }, rm.musicUrl, baseHref)
      : (logicalUrl === rm.musicUrl || currentUrl === rm.musicUrl);

    const targetPlaying = incAs ? Boolean(incAs.playing) : Boolean(rm.musicPlaying);

    if (sameSource && hasActiveTrackNow()) {
      syncMediaSessionMetadata(meta);
      if (guard && guard.isRemoteSyncCommand) {
        const curSec = getProgress().currentSec;
        if (Math.abs(curSec - targetSec) > 2.2) {
          seekTo(targetSec, { fromRemoteSync: true });
        }
        if (targetPlaying !== wantPlaying) {
          setPlaying(targetPlaying, { fromRemoteSync: true });
        }
      } else if (source === 'local' && targetPlaying !== wantPlaying) {
        setPlaying(targetPlaying);
      }
      return;
    }

    playUrl(rm.musicUrl, {
      trackId: rm.musicTrackId || (activeTrack && (activeTrack.songId || activeTrack.id)) || '',
      playNow: targetPlaying,
      startAtSec: targetSec,
      fromGesture: source === 'local',
      meta
    });
  }

  async function setWakeLockEnabled(enabled) {
    wakeLockEnabled = Boolean(enabled);
    if (!wakeLockEnabled && wakeLockSentinel) {
      try { await wakeLockSentinel.release(); } catch {}
      wakeLockSentinel = null;
      return;
    }
    if (wakeLockEnabled && typeof navigator !== 'undefined' && navigator.wakeLock && typeof navigator.wakeLock.request === 'function') {
      try { wakeLockSentinel = await navigator.wakeLock.request('screen'); } catch {}
    }
  }

  if (typeof document !== 'undefined' && !window.__sgCleanAudioVisBound) {
    window.__sgCleanAudioVisBound = true;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        lastVisibleReturnAt = Date.now();
        updateProgressDom();
        if (hasActiveTrackNow()) syncMediaSessionState(true);
      } else if (hasActiveTrackNow()) {
        // Keep MediaSession crisp when moving to background on GitHub Pages / mobile Chrome — NEVER pause!
        syncMediaSessionMetadata();
        syncMediaSessionState(true);
      }
    });
  }

  return {
    syncFromRoom,
    broadcastSyncUpdate,
    recordAppliedSyncSeq,
    playUrl,
    setPlaying,
    seekTo,
    stop,
    setVolume: (v) => { baseVolume = Math.max(0, Math.min(1, Number(v) || 0)); applyVolume(); },
    setVoiceDucking: (active) => { duckFactor = active ? 0.35 : 1.0; applyVolume(); },
    syncSpeaker: (on) => { speakerOn = Boolean(on); applyVolume(); },
    setScrubbing: (v) => { scrubbing = Boolean(v); },
    setWakeLockEnabled,
    setOnEnded: (fn) => { onEndedCb = fn; },
    setOnError: (fn) => { onErrorCb = fn; },
    setMediaHandlers: (h) => { mediaHandlers = { ...mediaHandlers, ...(h || {}) }; },
    updateProgressDom,
    getProgress,
    getAudioElement: ensureAudioElement,
    getEffectiveVolumePct: () => Math.round((speakerOn ? baseVolume * duckFactor : 0) * 100),
    getState: () => ({
      engine: activeEngine,
      url: currentUrl,
      logicalUrl,
      trackId: currentTrackId,
      playing: wantPlaying,
      actuallyPlaying: isActuallyPlaying(),
      hasActiveTrack: hasActiveTrackNow(),
      progress: getProgress(),
      lastLocalActionAt,
      lastVisibleReturnAt,
      lastAppliedAudioSyncSeq,
      wakeLockEnabled
    })
  };
})();
window.PartyAudioPlayer = PartyAudioPlayer;

/* ===== 2. Smooth Video Sync Engine + MediaSession + Per-Adder Seek Ownership ===== */
const PartyVideoSync = (() => {
  let mountedRoomId = '';
  let mountedSlot = null;
  let currentSyncState = null;
  let lastAppliedSig = '';
  let lastSourceKey = '';
  let videoEl = null;
  let ytPlayer = null;
  let speakerOn = true;
  let baseVolPct = 80;
  let duckFactor = 1.0;
  let driftIv = 0;
  let lastDriftFixAt = 0;
  let videoBc = null;
  let scrubbing = false;
  let localViewerStatus = 'ok';
  let lastEmbedNotice = '';

  const SGR = () => (typeof window !== 'undefined' && window.ShowGamesRules ? window.ShowGamesRules : null);
  const PQR = () => (typeof window !== 'undefined' && window.PartyQueueRules ? window.PartyQueueRules : null);
  const BgRules = () => (typeof window !== 'undefined' && window.BgAudioRules ? window.BgAudioRules : null);

  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  }

  function applyEffectiveVolume() {
    const pct = speakerOn ? Math.max(0, Math.min(100, Math.round(baseVolPct * duckFactor))) : 0;
    if (videoEl) {
      videoEl.muted = !speakerOn;
      videoEl.volume = pct / 100;
    }
    if (ytPlayer) {
      try {
        if (!speakerOn) ytPlayer.mute();
        else { ytPlayer.unMute(); ytPlayer.setVolume(pct); }
      } catch {}
    }
  }

  function getCurrentTimeSec() {
    if (videoEl && Number.isFinite(videoEl.currentTime)) return Math.max(0, videoEl.currentTime);
    if (ytPlayer && typeof ytPlayer.getCurrentTime === 'function') {
      try { return Math.max(0, Number(ytPlayer.getCurrentTime()) || 0); } catch {}
    }
    return currentSyncState ? Math.max(0, Number(currentSyncState.seekSec || 0)) : 0;
  }

  function getDurationSec() {
    if (videoEl && Number.isFinite(videoEl.duration) && videoEl.duration > 0) return videoEl.duration;
    if (ytPlayer && typeof ytPlayer.getDuration === 'function') {
      try {
        const d = Number(ytPlayer.getDuration()) || 0;
        if (d > 0) return d;
      } catch {}
    }
    return currentSyncState ? Math.max(0, Number(currentSyncState.durationSec || 0)) : 0;
  }

  function isPlaying() {
    if (videoEl) return !videoEl.paused && !videoEl.ended;
    if (ytPlayer && typeof ytPlayer.getPlayerState === 'function') {
      try { return ytPlayer.getPlayerState() === 1; } catch {}
    }
    return Boolean(currentSyncState && currentSyncState.playing);
  }

  function syncVideoMediaSession(rm) {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator) || !currentSyncState) return;
    const hasSrc = Boolean(currentSyncState.videoId || currentSyncState.videoUrl || currentSyncState.searchQuery);
    if (!hasSrc) return;
    window.__sgMediaSessionOwner = 'video';
    const ms = navigator.mediaSession;
    const rules = BgRules();
    const baseHref = typeof window !== 'undefined' && window.location ? window.location.href : '';
    const artUrl = currentSyncState.videoId ? `https://i.ytimg.com/vi/${currentSyncState.videoId}/hqdefault.jpg` : '';
    const built = rules && typeof rules.buildMediaSessionMetadata === 'function'
      ? rules.buildMediaSessionMetadata({
          title: (rm && rm.videoTitle) || 'Room Video',
          artist: (rm && rm.title) || 'Study Game Video Stage',
          album: 'Study Game Party',
          artworkUrl: artUrl
        }, { baseHref })
      : { title: (rm && rm.videoTitle) || 'Room Video', artist: 'Study Game', album: 'Study Game Party', artwork: [] };
    try {
      if (typeof MediaMetadata !== 'undefined') ms.metadata = new MediaMetadata(built);
      ms.playbackState = isPlaying() ? 'playing' : 'paused';
      const dur = getDurationSec();
      const cur = getCurrentTimeSec();
      const pos = rules && typeof rules.computeMediaSessionPosition === 'function'
        ? rules.computeMediaSessionPosition(cur, dur, 1, isPlaying())
        : (dur > 0 ? { duration: dur, playbackRate: 1, position: Math.min(dur, cur) } : null);
      if (pos && typeof ms.setPositionState === 'function') ms.setPositionState(pos);
    } catch {}
    const liveRm = () => (typeof partyRooms !== 'undefined' ? partyRooms.find(r => r && r.id === mountedRoomId) : rm);
    const setH = (a, fn) => { try { ms.setActionHandler(a, fn); } catch {} };
    setH('play', () => { const r = liveRm(); if (r) handleAction(r, 'play'); });
    setH('pause', () => { const r = liveRm(); if (r) handleAction(r, 'pause'); });
    setH('seekbackward', () => { const r = liveRm(); if (r) handleAction(r, 'back10'); });
    setH('seekforward', () => { const r = liveRm(); if (r) handleAction(r, 'fwd10'); });
    setH('seekto', (d) => { const r = liveRm(); if (r && d && Number.isFinite(Number(d.seekTime))) handleAction(r, 'seek', Number(d.seekTime)); });
  }

  function initVideoBc() {
    if (!videoBc && typeof BroadcastChannel !== 'undefined') {
      try {
        videoBc = new BroadcastChannel('sg_party_video_sync');
        videoBc.onmessage = (ev) => handleIncomingVideoBc(ev && ev.data);
      } catch {}
    }
    if (typeof window !== 'undefined' && !window.__sgPartyVideoStorageBound) {
      window.__sgPartyVideoStorageBound = true;
      window.addEventListener('storage', (ev) => {
        if (ev.key !== 'sg_party_video_sync_ping' || !ev.newValue) return;
        try { handleIncomingVideoBc(JSON.parse(ev.newValue)); } catch {}
      });
    }
  }

  function handleIncomingVideoBc(payload) {
    if (!payload || !payload.roomId || !payload.videoSync) return;
    if (payload.fromUid && typeof uid !== 'undefined' && payload.fromUid === uid) return;
    if (typeof partyRooms === 'undefined' || !Array.isArray(partyRooms)) return;
    const rm = partyRooms.find(r => r && r.id === payload.roomId);
    if (!rm) return;
    const sgr = SGR();
    const safe = sgr && typeof sgr.resolveSafeVideoSyncState === 'function'
      ? sgr.resolveSafeVideoSyncState(rm, { videoSync: payload.videoSync, youtubeId: payload.youtubeId || '' }, Date.now())
      : null;
    if (safe && safe.usePrev) return;
    rm.videoSync = payload.videoSync;
    if (payload.youtubeId != null) rm.youtubeId = payload.youtubeId;
    if (payload.videoTitle) rm.videoTitle = payload.videoTitle;
    if (typeof savePartyRoomsLocal === 'function') savePartyRoomsLocal();
    if (mountedRoomId === rm.id && mountedSlot) {
      syncRoom(rm, mountedSlot);
    }
  }

  function broadcastSyncUpdate(rm, patch, _ignoredChatNote) {
    if (!rm || !rm.id) return null;
    const now = Date.now();
    const prev = rm.videoSync || { kind: 'youtube', videoId: '', videoUrl: '', searchQuery: '', playing: false, seekSec: 0, durationSec: 0, playbackRate: 1, seq: 0, updatedAt: now };
    const p = patch || {};
    const activeItem = PQR() ? PQR().getActiveQueueItem(rm) : null;
    const next = {
      ...prev,
      ...p,
      playing: p.playing != null ? Boolean(p.playing) : Boolean(prev.playing),
      seekSec: p.seekSec != null ? Math.max(0, Number(p.seekSec) || 0) : Math.max(0, Math.round(getCurrentTimeSec() * 10) / 10),
      durationSec: p.durationSec != null ? Math.max(0, Number(p.durationSec) || 0) : Math.max(0, Math.round(getDurationSec() || prev.durationSec || 0)),
      addedByUid: p.addedByUid != null ? String(p.addedByUid) : String((activeItem && activeItem.addedByUid) || prev.addedByUid || ''),
      playbackRate: 1,
      updatedAt: now,
      updatedBy: typeof uid !== 'undefined' ? String(uid || '') : '',
      seq: Number(prev.seq || 0) + 1
    };
    rm.videoSync = next;
    rm.youtubeId = next.videoId || '';
    rm.updatedAt = now;
    currentSyncState = next;
    if (typeof savePartyRoomsLocal === 'function') savePartyRoomsLocal();

    initVideoBc();
    try {
      const msg = { roomId: rm.id, videoSync: next, youtubeId: rm.youtubeId, videoTitle: rm.videoTitle || '', fromUid: typeof uid !== 'undefined' ? uid : '', ts: now };
      if (videoBc) videoBc.postMessage(msg);
      localStorage.setItem('sg_party_video_sync_ping', JSON.stringify(msg));
    } catch {}

    // Targeted Firestore update (never overwrites members/seats, never logs seek spam!)
    if (!String(rm.id).startsWith('pr_seed_') && typeof online !== 'undefined' && online && typeof db !== 'undefined' && db && typeof F !== 'undefined' && F && typeof F.updateDoc === 'function') {
      Promise.resolve(F.updateDoc(F.doc(db, 'party_rooms', rm.id), {
        mode: rm.mode,
        mediaPlayMode: rm.mediaPlayMode,
        videoSync: next,
        youtubeId: rm.youtubeId,
        videoTitle: rm.videoTitle || '',
        updatedAt: now
      })).catch(() => {
        if (typeof persistPartyRoom === 'function') persistPartyRoom(rm, { silentRender: true });
      });
    } else if (typeof persistPartyRoom === 'function') {
      persistPartyRoom(rm, { silentRender: true });
    }

    if (mountedSlot && mountedRoomId === rm.id) {
      syncRoom(rm, mountedSlot);
    }
    return next;
  }

  function handleAction(rm, action, val) {
    if (!rm) return;
    const pqr = PQR();
    const myUid = typeof uid !== 'undefined' ? uid : '';
    const isSeekAction = action === 'back10' || action === 'fwd10' || action === 'seek';

    if (isSeekAction) {
      const perm = pqr ? pqr.canUserSeekTrack(rm, null, myUid) : { allowed: true };
      if (!perm.allowed) {
        if (typeof toast === 'function') toast(perm.reason || 'Only the track adder, Admin, or Owner can seek');
        return;
      }
      const cur = getCurrentTimeSec();
      const dur = getDurationSec();
      let target = cur;
      if (action === 'back10') target = Math.max(0, cur - 10);
      else if (action === 'fwd10') target = dur > 0 ? Math.min(dur, cur + 10) : cur + 10;
      else target = Math.max(0, Number(val) || 0);

      if (videoEl) { try { videoEl.currentTime = target; } catch {} }
      if (ytPlayer && typeof ytPlayer.seekTo === 'function') { try { ytPlayer.seekTo(target, true); } catch {} }
      broadcastSyncUpdate(rm, { seekSec: target, playing: isPlaying() });
      updateControlsUI(rm);
      return;
    }

    if (action === 'toggle' || action === 'play' || action === 'pause') {
      const perm = pqr ? pqr.canUserControlRoomPlayback(rm, myUid, action === 'pause' ? 'pause' : 'play') : { allowed: true };
      if (!perm.allowed) {
        if (typeof toast === 'function') toast(perm.reason || 'Only Room Owner or Admin can control video playback');
        return;
      }
      const nextPlay = action === 'toggle' ? !isPlaying() : (action === 'play');
      if (videoEl) { nextPlay ? videoEl.play().catch(() => {}) : videoEl.pause(); }
      if (ytPlayer) { try { nextPlay ? ytPlayer.playVideo() : ytPlayer.pauseVideo(); } catch {} }
      broadcastSyncUpdate(rm, { playing: nextPlay, seekSec: getCurrentTimeSec() });
      updateControlsUI(rm);
      return;
    }

    if (action === 'fullscreen') {
      const frame = mountedSlot && mountedSlot.querySelector('.pfs-vid-stage');
      if (frame && frame.requestFullscreen) {
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else frame.requestFullscreen().catch(() => {});
      }
    }
  }

  function updateControlsUI(rm) {
    if (!mountedSlot) return;
    const pqr = PQR();
    const myUid = typeof uid !== 'undefined' ? uid : '';
    const perms = pqr ? pqr.getActiveMediaPermissions(rm, myUid) : { canSeek: true, canPlay: true, canSkip: true };
    const cur = getCurrentTimeSec();
    const dur = getDurationSec();
    const playing = isPlaying();

    const playBtn = mountedSlot.querySelector('[data-vid-act="toggle"]');
    if (playBtn) {
      playBtn.textContent = playing ? '⏸' : '▶';
      playBtn.disabled = !perms.canPlay;
      playBtn.title = perms.canPlay ? (playing ? 'Pause video' : 'Play video') : 'Only Room Owner or Admin can play/pause';
    }
    const backBtn = mountedSlot.querySelector('[data-vid-act="back10"]');
    const fwdBtn = mountedSlot.querySelector('[data-vid-act="fwd10"]');
    if (backBtn) backBtn.disabled = !perms.canSeek;
    if (fwdBtn) fwdBtn.disabled = !perms.canSeek;

    const scrub = mountedSlot.querySelector('[data-vid-scrub]');
    if (scrub) {
      scrub.disabled = !perms.canSeek;
      if (!scrubbing) {
        const maxVal = dur > 0 ? Math.max(1, Math.round(dur)) : 100;
        if (String(scrub.max) !== String(maxVal)) scrub.max = String(maxVal);
        scrub.value = String(Math.min(maxVal, Math.floor(cur)));
      }
    }
    const clock = mountedSlot.querySelector('[data-vid-clock]');
    if (clock && !scrubbing) {
      clock.textContent = `${fmtTime(cur)} / ${fmtTime(dur)}`;
    }
  }

  function teardownPlayersOnly() {
    if (driftIv) { clearInterval(driftIv); driftIv = 0; }
    if (videoEl) {
      try { videoEl.pause(); videoEl.removeAttribute('src'); videoEl.load(); } catch {}
      videoEl = null;
    }
    if (ytPlayer) {
      try { ytPlayer.destroy(); } catch {}
      ytPlayer = null;
    }
    lastSourceKey = '';
  }

  function destroy() {
    teardownPlayersOnly();
    mountedRoomId = '';
    mountedSlot = null;
    currentSyncState = null;
    lastAppliedSig = '';
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator && window.__sgMediaSessionOwner === 'video') {
      window.__sgMediaSessionOwner = '';
      try { navigator.mediaSession.playbackState = 'none'; } catch {}
    }
  }

  function mountPlayerSource(rm, stageEl, vs) {
    teardownPlayersOnly();
    const sKey = `${vs.kind}:${vs.videoId}:${vs.videoUrl}:${vs.searchQuery}`;
    lastSourceKey = sKey;
    stageEl.innerHTML = '';

    if (vs.kind === 'direct' && vs.videoUrl) {
      const v = document.createElement('video');
      v.className = 'pfs-vid-el';
      v.src = vs.videoUrl;
      v.playsInline = true;
      v.preload = 'auto';
      v.controls = false;
      stageEl.appendChild(v);
      videoEl = v;
      applyEffectiveVolume();
      v.addEventListener('loadedmetadata', () => {
        if (vs.seekSec > 0.5) { try { v.currentTime = vs.seekSec; } catch {} }
        if (vs.playing) v.play().catch(() => {});
        syncVideoMediaSession(rm);
        updateControlsUI(rm);
      }, { once: true });
      v.addEventListener('timeupdate', () => updateControlsUI(rm));
      v.addEventListener('play', () => syncVideoMediaSession(rm));
      v.addEventListener('pause', () => syncVideoMediaSession(rm));
      v.addEventListener('ended', () => {
        if (typeof handleRoomTrackEnded === 'function') handleRoomTrackEnded(rm, 'video');
      });
    } else if (vs.videoId) {
      const wrap = document.createElement('div');
      wrap.id = 'pfsYtStage_' + Date.now();
      wrap.className = 'pfs-vid-el';
      stageEl.appendChild(wrap);
      const initYt = () => {
        if (lastSourceKey !== sKey || !document.body.contains(wrap)) return;
        try {
          ytPlayer = new window.YT.Player(wrap.id, {
            width: '100%',
            height: '100%',
            videoId: vs.videoId,
            playerVars: { autoplay: vs.playing ? 1 : 0, controls: 0, modestbranding: 1, rel: 0, playsinline: 1, start: Math.max(0, Math.floor(vs.seekSec || 0)) },
            events: {
              onReady: (ev) => {
                applyEffectiveVolume();
                if (vs.playing) { try { ev.target.playVideo(); } catch {} }
                syncVideoMediaSession(rm);
                updateControlsUI(rm);
              },
              onStateChange: (ev) => {
                syncVideoMediaSession(rm);
                updateControlsUI(rm);
                if (ev.data === 0 && typeof handleRoomTrackEnded === 'function') {
                  handleRoomTrackEnded(rm, 'video');
                }
              }
            }
          });
        } catch {}
      };
      if (window.YT && window.YT.Player) initYt();
      else {
        const prev = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => { if (typeof prev === 'function') { try { prev(); } catch {} } initYt(); };
        if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
          const sc = document.createElement('script');
          sc.src = 'https://www.youtube.com/iframe_api';
          document.head.appendChild(sc);
        }
      }
    } else if (vs.searchQuery) {
      const ifr = document.createElement('iframe');
      ifr.className = 'pfs-vid-el';
      ifr.src = `https://www.youtube.com/embed?listType=search&list=${encodeURIComponent(vs.searchQuery)}&autoplay=1&rel=0&playsinline=1`;
      ifr.allow = 'autoplay; encrypted-media; picture-in-picture';
      ifr.allowFullscreen = true;
      stageEl.appendChild(ifr);
    }

    driftIv = setInterval(() => {
      if (!mountedSlot || !currentSyncState) return;
      updateControlsUI(rm);
      const sgr = SGR();
      if (!sgr || typeof sgr.shouldAutoCorrectVideoDrift !== 'function') return;
      const now = Date.now();
      const target = typeof sgr.computeTargetSec === 'function' ? sgr.computeTargetSec(currentSyncState, now) : currentSyncState.seekSec;
      const isCtrl = currentSyncState.updatedBy && typeof uid !== 'undefined' && currentSyncState.updatedBy === uid;
      if (sgr.shouldAutoCorrectVideoDrift({
        localSec: getCurrentTimeSec(),
        targetSec: target,
        isPlaying: isPlaying(),
        isBuffering: false,
        isSeeking: scrubbing,
        isLocalController: Boolean(isCtrl),
        lastCorrectionAt: lastDriftFixAt,
        nowMs: now
      })) {
        lastDriftFixAt = now;
        if (videoEl) { try { videoEl.currentTime = target; } catch {} }
        if (ytPlayer && typeof ytPlayer.seekTo === 'function') { try { ytPlayer.seekTo(target, true); } catch {} }
      }
    }, 1000);
  }

  function syncRoom(rm, slotEl) {
    initVideoBc();
    if (!rm || !slotEl) return;
    mountedRoomId = rm.id;
    mountedSlot = slotEl;
    const vs = rm.videoSync || { kind: 'youtube', videoId: rm.youtubeId || '', videoUrl: '', searchQuery: '', playing: false, seekSec: 0, seq: 0, updatedAt: 0 };
    const hasSrc = Boolean(vs.videoId || vs.videoUrl || vs.searchQuery);
    const pqr = PQR();
    const myUid = typeof uid !== 'undefined' ? uid : '';
    const perms = pqr ? pqr.getActiveMediaPermissions(rm, myUid) : { canAdd: true, canSeek: true, canPlay: true, canSkip: true };
    const queueLen = Array.isArray(rm.queue) ? rm.queue.length : 0;

    if (!hasSrc) {
      teardownPlayersOnly();
      lastAppliedSig = '';
      currentSyncState = vs;
      slotEl.innerHTML = `
        <div class="pfs-vid-card empty" data-testid="vr-video-card">
          <div class="pfs-vid-empty-body">
            <b>Video Watch Stage</b>
            <small>Queue a YouTube video or direct MP4 link to watch together</small>
            <div class="row" style="gap:8px;margin-top:8px">
              <button type="button" class="btn sm ok" data-pfs-act="open-add-video" data-testid="vr-vid-add-btn">+ Add Video</button>
              ${perms.canPlay ? '<button type="button" class="btn sm ghost" data-pfs-act="open-playlist" data-testid="vr-vid-queue-btn">Playlist</button>' : ''}
            </div>
          </div>
        </div>
      `;
      return;
    }

    if (!slotEl.querySelector('.pfs-vid-stage')) {
      slotEl.innerHTML = `
        <div class="pfs-vid-card active" data-testid="vr-video-card">
          <div class="pfs-vid-top">
            <div class="pfs-vid-title-wrap">
              <b class="pfs-vid-title" data-vid-title>${esc(rm.videoTitle || 'Room Video')}</b>
              <small class="pfs-vid-owner-note" data-vid-owner></small>
            </div>
            <div class="pfs-vid-top-acts">
              <button type="button" class="pfs-vid-mini-btn" data-pfs-act="open-add-video" data-testid="vr-vid-add-btn">+ Video</button>
              <button type="button" class="pfs-vid-mini-btn" data-pfs-act="open-playlist" data-testid="vr-vid-queue-btn">☰ ${queueLen}</button>
            </div>
          </div>
          <div class="pfs-vid-stage"></div>
          <div class="pfs-vid-ctrl" data-testid="vr-video-controls">
            <button type="button" class="pfs-vid-btn" data-vid-act="toggle" data-testid="vr-vid-toggle" aria-label="Play or pause video">${vs.playing ? '⏸' : '▶'}</button>
            <button type="button" class="pfs-vid-btn" data-vid-act="back10" data-testid="vr-vid-back10" aria-label="Rewind 10 seconds">-10s</button>
            <button type="button" class="pfs-vid-btn" data-vid-act="fwd10" data-testid="vr-vid-fwd10" aria-label="Forward 10 seconds">+10s</button>
            <input type="range" class="pfs-vid-scrub" data-vid-scrub data-testid="vr-vid-scrub" min="0" max="100" value="0" step="1" aria-label="Video timeline">
            <span class="pfs-vid-clock tabular-nums" data-vid-clock>0:00 / 0:00</span>
            <button type="button" class="pfs-vid-btn" data-vid-act="fullscreen" aria-label="Fullscreen">⛶</button>
          </div>
        </div>
      `;
      slotEl.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-vid-act]');
        if (!btn) return;
        const live = typeof partyRooms !== 'undefined' ? partyRooms.find(r => r && r.id === mountedRoomId) : rm;
        if (live) handleAction(live, btn.dataset.vidAct);
      });
      slotEl.addEventListener('input', (e) => {
        const sc = e.target.closest('[data-vid-scrub]');
        if (!sc) return;
        scrubbing = true;
        const cl = slotEl.querySelector('[data-vid-clock]');
        if (cl) cl.textContent = `${fmtTime(sc.value)} / ${fmtTime(getDurationSec())}`;
      });
      slotEl.addEventListener('change', (e) => {
        const sc = e.target.closest('[data-vid-scrub]');
        if (!sc) return;
        scrubbing = false;
        const live = typeof partyRooms !== 'undefined' ? partyRooms.find(r => r && r.id === mountedRoomId) : rm;
        if (live) handleAction(live, 'seek', Number(sc.value) || 0);
      });
    }

    const titleEl = slotEl.querySelector('[data-vid-title]');
    if (titleEl && titleEl.textContent !== (rm.videoTitle || 'Room Video')) {
      titleEl.textContent = rm.videoTitle || 'Room Video';
    }
    const ownerEl = slotEl.querySelector('[data-vid-owner]');
    if (ownerEl) {
      const adderName = perms.activeTrack && perms.activeTrack.addedBy ? `Added by ${perms.activeTrack.addedBy}` : '';
      const roleHint = perms.isTrackOwner && !perms.isOwnerOrAdmin ? ' · You can seek' : '';
      ownerEl.textContent = `${adderName}${roleHint}`;
    }

    const sgr = SGR();
    const sig = sgr && typeof sgr.buildVideoSyncSignature === 'function'
      ? sgr.buildVideoSyncSignature(vs)
      : `${vs.kind}|${vs.videoId}|${vs.videoUrl}|${vs.seq}|${vs.playing ? 1 : 0}|${Math.round(vs.seekSec || 0)}`;
    const sKey = `${vs.kind}:${vs.videoId}:${vs.videoUrl}:${vs.searchQuery}`;
    currentSyncState = vs;

    if (sKey !== lastSourceKey) {
      lastAppliedSig = sig;
      mountPlayerSource(rm, slotEl.querySelector('.pfs-vid-stage'), vs);
    } else if (!sgr || typeof sgr.shouldApplyVideoSyncUpdate !== 'function' || sgr.shouldApplyVideoSyncUpdate(lastAppliedSig, sig, false)) {
      lastAppliedSig = sig;
      const targetSec = sgr && typeof sgr.computeTargetSec === 'function' ? sgr.computeTargetSec(vs, Date.now()) : Number(vs.seekSec || 0);
      if (Math.abs(getCurrentTimeSec() - targetSec) > 2.2) {
        if (videoEl) { try { videoEl.currentTime = targetSec; } catch {} }
        if (ytPlayer && typeof ytPlayer.seekTo === 'function') { try { ytPlayer.seekTo(targetSec, true); } catch {} }
      }
      if (vs.playing !== isPlaying()) {
        if (videoEl) { vs.playing ? videoEl.play().catch(() => {}) : videoEl.pause(); }
        if (ytPlayer) { try { vs.playing ? ytPlayer.playVideo() : ytPlayer.pauseVideo(); } catch {} }
      }
      syncVideoMediaSession(rm);
    }
    updateControlsUI(rm);
  }

  return {
    syncRoom,
    handleAction,
    broadcastSyncUpdate,
    syncSpeaker: (on) => { speakerOn = Boolean(on); applyEffectiveVolume(); },
    setVolume: (pct) => { baseVolPct = Math.max(0, Math.min(100, Number(pct) || 0)); applyEffectiveVolume(); },
    setVoiceDucking: (active) => { duckFactor = active ? 0.35 : 1.0; applyEffectiveVolume(); },
    destroy,
    updateControlsUI,
    isPlaying,
    getEffectiveVolumePct: () => Math.max(0, Math.min(100, Math.round((speakerOn ? baseVolPct * duckFactor : 0)))),
    getCurrentState: () => currentSyncState,
    getLocalViewerStatus: () => localViewerStatus,
    getLastEmbedNotice: () => lastEmbedNotice
  };
})();
window.PartyVideoSync = PartyVideoSync;

/* ===== 3. Clean WebRTC Voice Mic Mesh — Real Cross-Device Voice Transmission & Remote Playback ===== */
const PartyWebRtcMesh = (() => {
  const ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' }
  ];
  const SIGNAL_COLLECTION = 'webrtc_signals'; // Matches firestore.rules: match /webrtc_signals/{sigId}
  const OWNER_ID = 'party_vr_mic';

  let rawLocalStream = null;
  let processedLocalStream = null;
  let voiceCtx = null;
  let unlockCtx = null;
  let localSourceNode = null;
  let localAnalyser = null;
  let meterRaf = 0;
  let meterLevel01 = 0;
  let meterBars = [0.12, 0.12, 0.12, 0.12, 0.12];
  let isSpeakingNow = false;
  let desiredLive = false;
  let capturing = false;
  let recovering = false;
  let captureEpoch = 0;
  let recoveryAttempts = 0;
  let recoveryTimer = 0;
  let speakerOn = true;
  let selectedDeviceId = 'default';
  let activeDeviceLabel = '';
  let blockedInfo = null; // { code, shortLabel, message }
  let lastHqAudio = false;

  const peers = new Map(); // peerUid -> { pc, audioEl, pendingIce, makingOffer, remoteStream, remoteTrackLive, autoplayBlocked, connected }
  const seenSignalIds = new Set();
  let signalUnsub = null;
  let signalRoomId = '';
  let signalBc = null;

  const VMR = () => (typeof window !== 'undefined' && window.VoiceMicRules ? window.VoiceMicRules : null);

  function getActiveRoomObj(rm) {
    if (rm && rm.id) return rm;
    if (typeof partyRooms !== 'undefined' && Array.isArray(partyRooms)) {
      const targetId = (typeof activePartyRoomId !== 'undefined' && activePartyRoomId) || signalRoomId;
      if (targetId) return partyRooms.find(r => r && r.id === targetId) || null;
    }
    return null;
  }

  function ensureRemoteAudioPool() {
    if (typeof document === 'undefined' || !document.body) return null;
    let pool = document.getElementById('partyRemoteAudioPool');
    if (!pool) {
      pool = document.createElement('div');
      pool.id = 'partyRemoteAudioPool';
      pool.setAttribute('aria-hidden', 'true');
      pool.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0.001;pointer-events:none;overflow:hidden;';
      document.body.appendChild(pool);
    }
    return pool;
  }

  function resumeAudioContextsSafe() {
    if (voiceCtx && voiceCtx.state === 'suspended') {
      try { voiceCtx.resume().catch(() => {}); } catch {}
    }
    if (unlockCtx && unlockCtx.state === 'suspended') {
      try { unlockCtx.resume().catch(() => {}); } catch {}
    }
  }

  function unlockRemoteVoicePlayback() {
    // 1. Resume any suspended AudioContext on user tap (required on iOS Safari & mobile Chrome)
    const AudioCtx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (AudioCtx && !unlockCtx) {
      try { unlockCtx = new AudioCtx(); } catch {}
    }
    resumeAudioContextsSafe();

    // 2. Play/unmute every remote peer <audio autoplay playsinline> element
    let retried = 0;
    peers.forEach((entry) => {
      if (!entry || !entry.audioEl) return;
      entry.audioEl.muted = !speakerOn;
      entry.audioEl.volume = 1;
      if (entry.audioEl.srcObject && (entry.audioEl.paused || entry.autoplayBlocked)) {
        retried++;
        const p = entry.audioEl.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            entry.autoplayBlocked = false;
            syncMicUiDom();
          }).catch(() => {
            entry.autoplayBlocked = true;
            syncMicUiDom();
          });
        } else {
          entry.autoplayBlocked = false;
        }
      }
    });
    if (retried > 0) syncMicUiDom();
    return true;
  }

  function stopStreamSafe(stream) {
    const vmr = VMR();
    if (vmr && typeof vmr.stopMediaStreamCleanly === 'function') {
      return vmr.stopMediaStreamCleanly(stream);
    }
    if (!stream || typeof stream.getTracks !== 'function') return false;
    let stopped = false;
    stream.getTracks().forEach(t => {
      if (t.readyState === 'live') stopped = true;
      try { t.onended = null; t.onmute = null; t.onunmute = null; t.enabled = false; t.stop(); } catch {}
    });
    return stopped;
  }

  function ensureTracksEnabledFlag(stream, enabled) {
    const vmr = VMR();
    if (vmr && typeof vmr.ensureLocalAudioTracksEnabled === 'function') {
      return vmr.ensureLocalAudioTracksEnabled(stream, enabled);
    }
    if (!stream || typeof stream.getAudioTracks !== 'function') {
      return { totalCount: 0, liveCount: 0, enabledCount: 0, ok: false };
    }
    let liveCount = 0;
    let enabledCount = 0;
    stream.getAudioTracks().forEach(t => {
      if (t && t.readyState !== 'ended') {
        liveCount++;
        try { t.enabled = Boolean(enabled); } catch {}
        if (t.enabled === true) enabledCount++;
      }
    });
    return { totalCount: liveCount, liveCount, enabledCount, ok: Boolean(enabled) ? (liveCount > 0 && enabledCount === liveCount) : enabledCount === 0 };
  }

  function teardownVoiceNodes() {
    if (meterRaf) { cancelAnimationFrame(meterRaf); meterRaf = 0; }
    meterLevel01 = 0;
    meterBars = [0.12, 0.12, 0.12, 0.12, 0.12];
    isSpeakingNow = false;
    try { if (localSourceNode) localSourceNode.disconnect(); } catch {}
    try { if (localAnalyser) localAnalyser.disconnect(); } catch {}
    localSourceNode = null;
    localAnalyser = null;
    if (voiceCtx) {
      const ctx = voiceCtx;
      voiceCtx = null;
      try { if (ctx.state !== 'closed') ctx.close().catch(() => {}); } catch {}
    }
    PartyAudioPlayer.setVoiceDucking(false);
    PartyVideoSync.setVoiceDucking(false);
  }

  function detachLocalTracksFromPeers() {
    peers.forEach((entry) => {
      if (!entry || !entry.pc) return;
      try {
        entry.pc.getSenders().forEach(sender => {
          if (sender && sender.track && sender.track.kind === 'audio') {
            sender.replaceTrack(null).catch(() => {});
          }
        });
      } catch {}
    });
  }

  function releaseMicStream(opts) {
    const o = opts || {};
    captureEpoch++;
    if (recoveryTimer) { clearTimeout(recoveryTimer); recoveryTimer = 0; }
    desiredLive = false;
    capturing = false;
    recovering = false;
    recoveryAttempts = 0;
    if (o.clearBlocked !== false) blockedInfo = null;

    detachLocalTracksFromPeers();
    teardownVoiceNodes();

    let stoppedLive = false;
    if (rawLocalStream) {
      if (stopStreamSafe(rawLocalStream)) stoppedLive = true;
      rawLocalStream = null;
    }
    if (processedLocalStream) {
      if (stopStreamSafe(processedLocalStream)) stoppedLive = true;
      processedLocalStream = null;
    }
    activeDeviceLabel = '';
    syncMicUiDom();
    return stoppedLive;
  }

  if (VMR() && typeof VMR().registerActiveMicOwner === 'function') {
    VMR().registerActiveMicOwner(OWNER_ID, () => releaseMicStream({ clearBlocked: false }));
  }

  function getActiveStreamForPeers() {
    return processedLocalStream || rawLocalStream;
  }

  function startMeterLoop(stream) {
    teardownVoiceNodes();
    const AudioCtx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AudioCtx || !stream) return;
    try {
      voiceCtx = new AudioCtx();
      if (voiceCtx.state === 'suspended') {
        voiceCtx.resume().catch(() => {});
      }
      localSourceNode = voiceCtx.createMediaStreamSource(stream);
      localAnalyser = voiceCtx.createAnalyser();
      localAnalyser.fftSize = 256;
      localSourceNode.connect(localAnalyser);
      const buf = new Float32Array(localAnalyser.fftSize);
      const vmr = VMR();
      const tick = () => {
        if (!localAnalyser || !desiredLive) return;
        localAnalyser.getFloatTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
        const rms = Math.sqrt(sum / buf.length);
        const res = vmr && typeof vmr.computeSmoothedInputLevel === 'function'
          ? vmr.computeSmoothedInputLevel(rms, meterLevel01, isSpeakingNow)
          : { speaking: rms > 0.022, level01: Math.min(1, rms * 5), bars: [0.2, 0.3, 0.4, 0.3, 0.2] };
        const changed = res.speaking !== isSpeakingNow;
        meterLevel01 = res.level01;
        meterBars = res.bars;
        isSpeakingNow = res.speaking;
        if (changed) {
          PartyAudioPlayer.setVoiceDucking(isSpeakingNow);
          PartyVideoSync.setVoiceDucking(isSpeakingNow);
          syncMicUiDom();
        }
        updateMeterDom();
        meterRaf = requestAnimationFrame(tick);
      };
      meterRaf = requestAnimationFrame(tick);
    } catch {}
  }

  function updateMeterDom() {
    const root = document.getElementById('partyFsRoot');
    if (!root) return;
    const bars = root.querySelectorAll('[data-mic-meter-bar]');
    if (bars.length) {
      bars.forEach((b, i) => {
        const h = Math.max(18, Math.round((meterBars[i] || 0.14) * 100));
        b.style.height = `${h}%`;
      });
    }
    const myUid = typeof uid !== 'undefined' ? uid : '';
    const mySeatTile = myUid ? root.querySelector(`[data-seat-uid="${CSS.escape(myUid)}"]`) : null;
    if (mySeatTile) mySeatTile.classList.toggle('is-speaking', Boolean(desiredLive && isSpeakingNow));
  }

  function sendSignalMessage(roomId, toUid, payload) {
    if (!roomId || !toUid || !payload) return;
    const myUid = typeof uid !== 'undefined' ? String(uid || '') : '';
    if (!myUid || myUid === toUid) return;
    const now = Date.now();
    const sigId = `${myUid}_${toUid}_${payload.type || 'sig'}_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const docData = {
      sigId,
      roomId,
      from: myUid,
      to: toUid,
      ...payload,
      ts: now
    };

    // 1. Primary cross-device transport via Firestore webrtc_signals subcollection
    if (!String(roomId).startsWith('pr_seed_') && typeof online !== 'undefined' && online && typeof db !== 'undefined' && db && typeof F !== 'undefined' && F && typeof F.setDoc === 'function') {
      Promise.resolve(F.setDoc(F.doc(db, 'party_rooms', roomId, SIGNAL_COLLECTION, sigId), docData)).catch(() => {});
    }

    // 2. Local same-origin BroadcastChannel mirror for multi-tab / local verification
    try {
      if (signalBc) signalBc.postMessage(docData);
    } catch {}
  }

  async function negotiatePeer(roomId, peerUid) {
    const entry = peers.get(peerUid);
    if (!entry || !entry.pc || entry.makingOffer) return;
    const pc = entry.pc;
    if (pc.signalingState === 'closed') return;
    const vmr = VMR();
    try {
      entry.makingOffer = true;
      const offer = await pc.createOffer({ offerToReceiveAudio: true });
      if (pc.signalingState !== 'stable') return;
      const tunedSdp = vmr && typeof vmr.tuneOpusSdpForSmoothVoice === 'function'
        ? vmr.tuneOpusSdpForSmoothVoice(offer.sdp, lastHqAudio)
        : offer.sdp;
      await pc.setLocalDescription({ type: 'offer', sdp: tunedSdp });
      sendSignalMessage(roomId, peerUid, { type: 'offer', sdp: tunedSdp });
    } catch {} finally {
      entry.makingOffer = false;
    }
  }

  function attachTrackToExistingPeers() {
    const stream = getActiveStreamForPeers();
    const track = stream && stream.getAudioTracks ? stream.getAudioTracks().find(t => t && t.readyState !== 'ended') : null;
    if (!track) return;
    // Guarantee track.enabled === true before transmitting to any peer
    ensureTracksEnabledFlag(stream, true);

    const rm = getActiveRoomObj();
    const rmId = (rm && rm.id) || signalRoomId;

    peers.forEach((entry, peerUid) => {
      if (!entry || !entry.pc || entry.pc.signalingState === 'closed') return;
      const pc = entry.pc;
      try {
        let audioTransceiver = null;
        if (typeof pc.getTransceivers === 'function') {
          audioTransceiver = pc.getTransceivers().find(tr =>
            tr && ((tr.sender && tr.sender.track && tr.sender.track.kind === 'audio') || (tr.receiver && tr.receiver.track && tr.receiver.track.kind === 'audio'))
          ) || null;
        }
        const audioSender = (audioTransceiver && audioTransceiver.sender)
          || pc.getSenders().find(s => !s.track || s.track.kind === 'audio')
          || null;

        let needsRenegotiate = false;
        if (audioTransceiver && audioTransceiver.direction !== 'sendrecv' && audioTransceiver.direction !== 'sendonly') {
          try { audioTransceiver.direction = 'sendrecv'; } catch {}
          needsRenegotiate = true;
        }

        if (audioSender) {
          audioSender.replaceTrack(track).then(() => {
            if (needsRenegotiate && rmId) negotiatePeer(rmId, peerUid);
          }).catch(() => {
            try { pc.addTrack(track, stream); } catch {}
            if (rmId) negotiatePeer(rmId, peerUid);
          });
        } else {
          pc.addTrack(track, stream);
          if (rmId) negotiatePeer(rmId, peerUid);
        }
      } catch {}
    });
  }

  async function enableMic(wantOn, opts) {
    const o = opts || {};
    unlockRemoteVoicePlayback();
    if (!wantOn) {
      releaseMicStream({ clearBlocked: true });
      return true;
    }

    const myEpoch = ++captureEpoch;
    lastHqAudio = Boolean(o.hqAudio);
    desiredLive = true;
    capturing = true;
    recovering = false;
    blockedInfo = null;
    syncMicUiDom();

    const vmr = VMR();
    const acquireRes = vmr && typeof vmr.acquireMicStreamWithFallback === 'function'
      ? await vmr.acquireMicStreamWithFallback({
          ownerId: OWNER_ID,
          hqAudio: lastHqAudio,
          deviceId: selectedDeviceId,
          isCancelled: () => myEpoch !== captureEpoch || !desiredLive,
          beforeAcquire: () => {
            detachLocalTracksFromPeers();
            teardownVoiceNodes();
            let stopped = false;
            if (rawLocalStream) { if (stopStreamSafe(rawLocalStream)) stopped = true; rawLocalStream = null; }
            if (processedLocalStream) { if (stopStreamSafe(processedLocalStream)) stopped = true; processedLocalStream = null; }
            return stopped;
          }
        })
      : await (async () => {
          try {
            const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
            return { ok: true, cancelled: false, stream: s };
          } catch (err) {
            return { ok: false, cancelled: false, error: err, classified: { code: 'mic_error', shortLabel: 'Blocked', message: err?.message || 'Mic unavailable' } };
          }
        })();

    if (myEpoch !== captureEpoch || !desiredLive) {
      if (acquireRes && acquireRes.stream) stopStreamSafe(acquireRes.stream);
      capturing = false;
      syncMicUiDom();
      return false;
    }

    capturing = false;
    if (!acquireRes || !acquireRes.ok || !acquireRes.stream) {
      desiredLive = false;
      const cl = (acquireRes && acquireRes.classified) || { code: 'mic_error', shortLabel: 'Blocked', message: 'Could not start microphone — tap Retry Mic.' };
      blockedInfo = { code: cl.code, shortLabel: cl.shortLabel || 'Blocked', message: cl.message };
      if (cl.fallbackToDefaultDevice && selectedDeviceId !== 'default') {
        selectedDeviceId = 'default';
      }
      syncMicUiDom();
      if (!o.autoJoin && typeof toast === 'function') toast(cl.message);
      return false;
    }

    rawLocalStream = acquireRes.stream;
    processedLocalStream = null;
    recoveryAttempts = 0;
    blockedInfo = null;

    // Verify every live local audio track has track.enabled === true when unmuted
    ensureTracksEnabledFlag(rawLocalStream, true);

    const rawTrack = rawLocalStream.getAudioTracks()[0] || null;
    activeDeviceLabel = rawTrack && rawTrack.label ? rawTrack.label : 'System Microphone';

    if (rawTrack) {
      rawTrack.onended = () => {
        if (myEpoch !== captureEpoch || !desiredLive) return;
        scheduleAutoRecovery('track_ended');
      };
    }

    startMeterLoop(rawLocalStream);
    attachTrackToExistingPeers();
    const activeRm = getActiveRoomObj();
    if (activeRm) syncMicPeers(activeRm);
    syncMicUiDom(activeRm);
    return true;
  }

  function scheduleAutoRecovery(trigger) {
    const vmr = VMR();
    const rawTrack = rawLocalStream && rawLocalStream.getAudioTracks ? rawLocalStream.getAudioTracks()[0] : null;
    const check = vmr && typeof vmr.shouldAutoRecoverMic === 'function'
      ? vmr.shouldAutoRecoverMic({
          desiredLive,
          blockedCode: blockedInfo ? blockedInfo.code : '',
          recoveryAttempts,
          trigger,
          rawTrackState: rawTrack ? rawTrack.readyState : 'ended',
          rawTrackMuted: Boolean(rawTrack && rawTrack.muted)
        })
      : { recover: false };
    if (!check || !check.recover) return;
    recovering = true;
    syncMicUiDom();
    const delay = vmr && typeof vmr.computeRecoveryDelayMs === 'function'
      ? vmr.computeRecoveryDelayMs(recoveryAttempts)
      : 600;
    recoveryAttempts++;
    if (recoveryTimer) clearTimeout(recoveryTimer);
    recoveryTimer = setTimeout(() => {
      if (!desiredLive) return;
      enableMic(true, { hqAudio: lastHqAudio, forceRecapture: true });
    }, delay);
  }

  // Toggle OFF releases the hardware track cleanly so OS never gets stuck with "Mic Busy"
  function setMicMuted(muted) {
    if (muted) {
      releaseMicStream({ clearBlocked: true });
    } else {
      enableMic(true, { hqAudio: lastHqAudio, fromToggle: true });
    }
  }

  async function retryMic() {
    blockedInfo = null;
    const rm = getActiveRoomObj();
    const ok = await enableMic(true, { hqAudio: Boolean(rm && rm.hqAudio), fromToggle: true, forceRecapture: true });
    if (rm && typeof findUserSeatKeyInRoom === 'function') {
      const key = findUserSeatKeyInRoom(rm, typeof uid !== 'undefined' ? uid : '');
      if (key != null && rm.seats && rm.seats[key]) {
        rm.seats[key].muted = !ok;
        rm.seats[key].speaking = ok;
        if (typeof persistPartyMemberPatch === 'function') persistPartyMemberPatch(rm, { includeSeats: true });
      }
    }
    return ok;
  }

  function dismissMicError() {
    blockedInfo = null;
    syncMicUiDom();
  }

  async function listAudioInputs() {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices || typeof navigator.mediaDevices.enumerateDevices !== 'function') {
      return [{ deviceId: 'default', label: 'System Default Microphone' }];
    }
    try {
      const devs = await navigator.mediaDevices.enumerateDevices();
      const inputs = devs
        .filter(d => d && d.kind === 'audioinput')
        .map((d, i) => ({ deviceId: d.deviceId || 'default', label: d.label || `Microphone ${i + 1}` }));
      return inputs.length ? inputs : [{ deviceId: 'default', label: 'System Default Microphone' }];
    } catch {
      return [{ deviceId: 'default', label: 'System Default Microphone' }];
    }
  }

  async function switchAudioInput(deviceId) {
    selectedDeviceId = String(deviceId || 'default');
    const wasLive = desiredLive;
    releaseMicStream({ clearBlocked: true });
    if (wasLive) {
      await enableMic(true, { hqAudio: lastHqAudio, forceRecapture: true });
    }
  }

  function closePeer(peerUid) {
    const entry = peers.get(peerUid);
    if (!entry) return;
    try { entry.pc.close(); } catch {}
    try {
      if (entry.audioEl) {
        entry.audioEl.pause();
        entry.audioEl.srcObject = null;
        if (entry.audioEl.parentNode) entry.audioEl.parentNode.removeChild(entry.audioEl);
      }
    } catch {}
    peers.delete(peerUid);
    syncMicUiDom();
  }

  async function flushPendingIce(entry) {
    if (!entry || !entry.pc || !entry.pc.remoteDescription || !entry.pendingIce.length) return;
    const queue = entry.pendingIce.splice(0);
    for (const cand of queue) {
      try { await entry.pc.addIceCandidate(cand); } catch {}
    }
  }

  function createPeerConnection(roomId, peerUid) {
    closePeer(peerUid);
    if (typeof RTCPeerConnection === 'undefined') return null;

    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const pool = ensureRemoteAudioPool();
    const audioEl = document.createElement('audio');
    audioEl.autoplay = true;
    audioEl.playsInline = true;
    audioEl.setAttribute('autoplay', '');
    audioEl.setAttribute('playsinline', '');
    audioEl.setAttribute('data-remote-voice-uid', peerUid);
    audioEl.muted = !speakerOn;
    audioEl.volume = 1;
    (pool || document.body).appendChild(audioEl);

    const entry = {
      pc,
      audioEl,
      pendingIce: [],
      makingOffer: false,
      remoteStream: null,
      remoteTrackLive: false,
      autoplayBlocked: false,
      connected: false
    };
    peers.set(peerUid, entry);

    // Attach live local audio track(s) with track.enabled === true, OR pre-allocate a sendrecv
    // audio transceiver so unmuting later works seamlessly and listeners receive remote voice.
    const stream = getActiveStreamForPeers();
    const liveTracks = stream && stream.getAudioTracks
      ? stream.getAudioTracks().filter(t => t && t.readyState !== 'ended')
      : [];
    if (liveTracks.length > 0 && desiredLive) {
      ensureTracksEnabledFlag(stream, true);
      liveTracks.forEach(t => {
        try { pc.addTrack(t, stream); } catch {}
      });
    } else if (typeof pc.addTransceiver === 'function') {
      try { pc.addTransceiver('audio', { direction: 'sendrecv' }); } catch {}
    }

    pc.ontrack = (ev) => {
      const incomingStream = (ev.streams && ev.streams[0])
        ? ev.streams[0]
        : (ev.track ? new MediaStream([ev.track]) : null);
      if (!incomingStream) return;
      entry.remoteStream = incomingStream;
      entry.remoteTrackLive = !ev.track || ev.track.readyState === 'live';
      audioEl.srcObject = incomingStream;
      audioEl.autoplay = true;
      audioEl.playsInline = true;
      audioEl.muted = !speakerOn;
      audioEl.volume = 1;
      resumeAudioContextsSafe();

      if (ev.track) {
        ev.track.onunmute = () => {
          entry.remoteTrackLive = true;
          audioEl.muted = !speakerOn;
          audioEl.play().then(() => {
            entry.autoplayBlocked = false;
            syncMicUiDom();
          }).catch(() => {
            entry.autoplayBlocked = true;
            syncMicUiDom();
          });
        };
        ev.track.onended = () => {
          entry.remoteTrackLive = false;
          syncMicUiDom();
        };
      }

      const p = audioEl.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          entry.autoplayBlocked = false;
          syncMicUiDom();
        }).catch(() => {
          entry.autoplayBlocked = true;
          syncMicUiDom();
        });
      } else {
        entry.autoplayBlocked = false;
        syncMicUiDom();
      }
    };

    pc.onicecandidate = (ev) => {
      if (!ev.candidate || !roomId) return;
      sendSignalMessage(roomId, peerUid, { type: 'ice', candidate: ev.candidate.toJSON() });
    };

    const refreshConnState = () => {
      const cs = pc.connectionState || '';
      const ice = pc.iceConnectionState || '';
      entry.connected = cs === 'connected' || ice === 'connected' || ice === 'completed';
      if (cs === 'failed' || cs === 'closed') {
        closePeer(peerUid);
        // Auto-resync once if room is still active
        const liveRm = getActiveRoomObj();
        if (liveRm && liveRm.id === roomId) {
          setTimeout(() => {
            const cur = getActiveRoomObj();
            if (cur && cur.id === roomId && !peers.has(peerUid)) syncMicPeers(cur);
          }, 1200);
        }
        return;
      }
      syncMicUiDom();
    };
    pc.onconnectionstatechange = refreshConnState;
    pc.oniceconnectionstatechange = refreshConnState;

    return pc;
  }

  async function handleIncomingSignal(roomId, d, docRefToClean) {
    if (!d || !d.from || !roomId) return;
    const myUid = typeof uid !== 'undefined' ? String(uid || '') : '';
    if (!myUid || d.to !== myUid || d.from === myUid) return;
    if (d.roomId && d.roomId !== roomId) return;
    if (Date.now() - Number(d.ts || 0) > 35000) return;

    const dedupeKey = d.sigId || `${d.from}|${d.type}|${d.ts}`;
    if (seenSignalIds.has(dedupeKey)) return;
    seenSignalIds.add(dedupeKey);
    if (seenSignalIds.size > 300) {
      const first = seenSignalIds.values().next().value;
      if (first) seenSignalIds.delete(first);
    }

    const vmr = VMR();
    const polite = myUid < d.from;
    try {
      if (d.type === 'offer' && d.sdp) {
        let entry = peers.get(d.from);
        if (!entry || !entry.pc || entry.pc.signalingState === 'closed') {
          createPeerConnection(roomId, d.from);
          entry = peers.get(d.from);
        }
        if (!entry || !entry.pc) return;
        const pc = entry.pc;
        const offerCollision = entry.makingOffer || pc.signalingState !== 'stable';
        if (offerCollision && !polite) return; // Impolite peer ignores colliding offer
        if (offerCollision && polite) {
          try { await pc.setLocalDescription({ type: 'rollback' }); } catch {}
        }
        await pc.setRemoteDescription({ type: 'offer', sdp: d.sdp });
        await flushPendingIce(entry);

        // Attach local live mic track if unmuted before generating answer
        const stream = getActiveStreamForPeers();
        const liveTrack = desiredLive && stream && stream.getAudioTracks
          ? stream.getAudioTracks().find(t => t && t.readyState !== 'ended')
          : null;
        if (liveTrack) {
          ensureTracksEnabledFlag(stream, true);
          const audioSender = pc.getSenders().find(s => !s.track || s.track.kind === 'audio');
          if (audioSender) await audioSender.replaceTrack(liveTrack).catch(() => {});
          else { try { pc.addTrack(liveTrack, stream); } catch {} }
        }

        const ans = await pc.createAnswer();
        const tunedSdp = vmr && typeof vmr.tuneOpusSdpForSmoothVoice === 'function'
          ? vmr.tuneOpusSdpForSmoothVoice(ans.sdp, lastHqAudio)
          : ans.sdp;
        await pc.setLocalDescription({ type: 'answer', sdp: tunedSdp });
        sendSignalMessage(roomId, d.from, { type: 'answer', sdp: tunedSdp });
      } else if (d.type === 'answer' && d.sdp) {
        const entry = peers.get(d.from);
        if (entry && entry.pc && entry.pc.signalingState === 'have-local-offer') {
          await entry.pc.setRemoteDescription({ type: 'answer', sdp: d.sdp });
          await flushPendingIce(entry);
        }
      } else if (d.type === 'ice' && d.candidate) {
        let entry = peers.get(d.from);
        if (!entry || !entry.pc) {
          createPeerConnection(roomId, d.from);
          entry = peers.get(d.from);
        }
        if (entry && entry.pc) {
          if (entry.pc.remoteDescription && entry.pc.remoteDescription.type) {
            await entry.pc.addIceCandidate(d.candidate);
          } else {
            entry.pendingIce.push(d.candidate);
          }
        }
      }
    } catch {} finally {
      if (docRefToClean && typeof F !== 'undefined' && F && typeof F.deleteDoc === 'function') {
        Promise.resolve(F.deleteDoc(docRefToClean)).catch(() => {});
      }
    }
  }

  function subscribeSignals(roomId) {
    if (!roomId) return;
    if (signalRoomId === roomId && (signalUnsub || signalBc)) return;
    if (signalUnsub) { try { signalUnsub(); } catch {} signalUnsub = null; }
    if (signalBc) { try { signalBc.close(); } catch {} signalBc = null; }
    signalRoomId = roomId;

    // Local BroadcastChannel transport for same-browser multi-tab testing
    if (typeof BroadcastChannel !== 'undefined') {
      try {
        signalBc = new BroadcastChannel('sg_party_webrtc_sig');
        signalBc.onmessage = (ev) => {
          const d = ev && ev.data;
          if (d && d.roomId === signalRoomId) handleIncomingSignal(signalRoomId, d, null);
        };
      } catch {}
    }

    if (String(roomId).startsWith('pr_seed_') || typeof online === 'undefined' || !online || typeof db === 'undefined' || !db || typeof F === 'undefined' || !F || typeof F.onSnapshot !== 'function') {
      return;
    }

    try {
      signalUnsub = F.onSnapshot(F.collection(db, 'party_rooms', roomId, SIGNAL_COLLECTION), (snap) => {
        snap.docChanges().forEach((chg) => {
          if (chg.type !== 'added') return;
          const d = chg.doc.data() || {};
          handleIncomingSignal(roomId, { ...d, sigId: d.sigId || chg.doc.id }, chg.doc.ref);
        });
      }, () => {});
    } catch {}
  }

  function syncMicPeers(rm) {
    if (!rm || !rm.id) return;
    subscribeSignals(rm.id);
    const myUid = typeof uid !== 'undefined' ? String(uid || '') : '';
    const vmr = VMR();
    const peerList = vmr && typeof vmr.collectVoicePeerUids === 'function'
      ? vmr.collectVoicePeerUids(rm, myUid)
      : (() => {
          const out = new Set();
          Object.values(rm.seats || {}).forEach(s => { if (s && s.uid && s.uid !== myUid) out.add(s.uid); });
          Object.entries(rm.members || {}).forEach(([k, m]) => {
            const id = (m && m.uid) || k;
            if (id && id !== myUid) out.add(id);
          });
          return [...out];
        })();

    const activeRemoteUids = new Set(peerList);

    // Close peers who left the room
    [...peers.keys()].forEach(pUid => {
      if (!activeRemoteUids.has(pUid)) closePeer(pUid);
    });

    // Connect to EVERY active remote user in the room (listeners + seated + speakers)
    // Deterministic initiator: lower UID initiates offer so there is zero double-offer glare
    activeRemoteUids.forEach((peerUid) => {
      if (peers.has(peerUid)) return;
      if (myUid && myUid < peerUid) {
        const pc = createPeerConnection(rm.id, peerUid);
        if (pc) negotiatePeer(rm.id, peerUid);
      }
    });

    // Ensure local live mic track is attached if unmuted
    if (desiredLive && getActiveStreamForPeers()) {
      attachTrackToExistingPeers();
    }
    syncMicUiDom(rm);
  }

  function syncSpeaker(on) {
    speakerOn = Boolean(on);
    peers.forEach(entry => {
      if (entry && entry.audioEl) {
        entry.audioEl.muted = !speakerOn;
        if (speakerOn && entry.audioEl.srcObject && entry.audioEl.paused) {
          entry.audioEl.play().then(() => {
            entry.autoplayBlocked = false;
            syncMicUiDom();
          }).catch(() => {
            entry.autoplayBlocked = true;
            syncMicUiDom();
          });
        }
      }
    });
    syncMicUiDom();
  }

  function getVoiceTransportSummary(rm) {
    const room = getActiveRoomObj(rm);
    const myUid = typeof uid !== 'undefined' ? String(uid || '') : '';
    const vmr = VMR();
    const remoteUids = room
      ? (vmr && typeof vmr.collectVoicePeerUids === 'function'
          ? vmr.collectVoicePeerUids(room, myUid)
          : Object.keys(room.members || {}).filter(k => k && k !== myUid))
      : [];

    let connectedPeerCount = 0;
    let connectingPeerCount = 0;
    let remoteAudioCount = 0;
    let autoplayBlockedCount = 0;

    peers.forEach((entry) => {
      if (!entry || !entry.pc) return;
      const cs = entry.pc.connectionState || '';
      const ice = entry.pc.iceConnectionState || '';
      if (entry.connected || cs === 'connected' || ice === 'connected' || ice === 'completed') {
        connectedPeerCount++;
      } else if (cs !== 'closed' && cs !== 'failed') {
        connectingPeerCount++;
      }
      if (entry.remoteStream && entry.remoteTrackLive) remoteAudioCount++;
      if (entry.autoplayBlocked) autoplayBlockedCount++;
    });

    const rawTrack = rawLocalStream && rawLocalStream.getAudioTracks ? rawLocalStream.getAudioTracks()[0] : null;
    const trackEnabled = Boolean(rawTrack && rawTrack.readyState === 'live' && rawTrack.enabled === true);

    const seatKey = room && typeof findUserSeatKeyInRoom === 'function' ? findUserSeatKeyInRoom(room, myUid) : null;
    const onMicSeat = seatKey != null && (typeof isMicSeatIndex === 'function' ? isMicSeatIndex(Number(seatKey), room) : Number(seatKey) < 4);

    const status = vmr && typeof vmr.resolveVoiceTransportStatus === 'function'
      ? vmr.resolveVoiceTransportStatus({
          onMicSeat,
          desiredLive,
          capturing,
          recovering,
          blocked: Boolean(blockedInfo),
          blockedShortLabel: blockedInfo ? blockedInfo.shortLabel : '',
          speaking: isSpeakingNow,
          speakerOn,
          trackEnabled,
          remoteMemberCount: remoteUids.length,
          connectedPeerCount,
          connectingPeerCount,
          remoteAudioCount,
          autoplayBlockedCount
        })
      : { code: desiredLive ? 'waiting_peers' : 'muted', tone: desiredLive ? 'live' : 'muted', text: desiredLive ? 'Mic Live' : 'Mic Muted', showUnlockBtn: false };

    return {
      ...status,
      onMicSeat,
      trackEnabled,
      remoteMemberCount: remoteUids.length,
      connectedPeerCount,
      connectingPeerCount,
      remoteAudioCount,
      autoplayBlockedCount
    };
  }

  function getMicStatusSnapshot(rm) {
    const room = getActiveRoomObj(rm);
    const myUid = typeof uid !== 'undefined' ? uid : '';
    const seatKey = room && typeof findUserSeatKeyInRoom === 'function' ? findUserSeatKeyInRoom(room, myUid) : null;
    const onMicSeat = seatKey != null && (typeof isMicSeatIndex === 'function' ? isMicSeatIndex(Number(seatKey), room) : Number(seatKey) < 4);
    const rawTrack = rawLocalStream && rawLocalStream.getAudioTracks ? rawLocalStream.getAudioTracks()[0] : null;
    const vmr = VMR();
    if (vmr && typeof vmr.resolveMicUiState === 'function') {
      return vmr.resolveMicUiState({
        onMicSeat,
        desiredLive,
        capturing,
        recovering,
        blocked: Boolean(blockedInfo),
        blockedShortLabel: blockedInfo ? blockedInfo.shortLabel : '',
        blockedMessage: blockedInfo ? blockedInfo.message : '',
        speaking: isSpeakingNow,
        level01: meterLevel01,
        deviceLabel: activeDeviceLabel,
        rawTrackState: rawTrack ? rawTrack.readyState : 'none',
        rawTrackMuted: Boolean(rawTrack && rawTrack.muted),
        rawTrackEnabled: rawTrack ? rawTrack.enabled : false
      });
    }
    return {
      state: !onMicSeat ? 'listener' : (blockedInfo ? 'blocked' : (desiredLive ? 'live' : 'muted')),
      label: !onMicSeat ? 'Listener' : (blockedInfo ? 'Blocked' : (desiredLive ? 'Ready' : 'Muted')),
      subLabel: blockedInfo ? blockedInfo.message : '',
      icon: !onMicSeat ? '👂' : (desiredLive ? '🎙️' : '🔇'),
      dockClass: !onMicSeat ? 'listener' : (blockedInfo ? 'blocked' : (desiredLive ? 'live' : 'muted')),
      showMeter: Boolean(onMicSeat && desiredLive && !blockedInfo),
      showRetry: Boolean(blockedInfo),
      showDismiss: Boolean(blockedInfo)
    };
  }

  function syncMicUiDom(rm) {
    const root = document.getElementById('partyFsRoot');
    if (!root) return;
    const snap = getMicStatusSnapshot(rm);
    const transport = getVoiceTransportSummary(rm);

    const btn = root.querySelector('[data-pfs-act="toggle-mic"]');
    if (btn) {
      btn.className = `pfs-dock-ico ${snap.dockClass || ''}`;
      btn.setAttribute('aria-label', snap.ariaLabel || snap.label || 'Toggle Microphone');
      btn.title = transport.text || snap.subLabel || snap.label || 'Microphone';
      const ico = btn.querySelector('[data-mic-ico]');
      if (ico) ico.textContent = snap.icon || '🎙️';
    }

    const voiceBar = root.querySelector('[data-voice-status-bar]');
    if (voiceBar) {
      voiceBar.className = `pfs-voice-strip tone-${transport.tone || 'muted'}`;
      voiceBar.dataset.voiceState = transport.code || 'muted';
      const unlockHtml = transport.showUnlockBtn
        ? `<button type="button" class="pfs-voice-unlock-btn" data-pfs-act="unlock-voice" data-testid="vr-unlock-voice-btn">Tap to Hear</button>`
        : '';
      const nextHtml = `<span class="pfs-voice-dot" aria-hidden="true"></span><span class="pfs-voice-txt">${esc(transport.text || '')}</span>${unlockHtml}`;
      if (voiceBar.dataset.lastHtml !== nextHtml) {
        voiceBar.dataset.lastHtml = nextHtml;
        voiceBar.innerHTML = nextHtml;
      }
    }

    const statusBanner = root.querySelector('[data-mic-error-banner]');
    if (statusBanner) {
      if (snap.state === 'blocked' && snap.subLabel) {
        statusBanner.hidden = false;
        statusBanner.innerHTML = `
          <span>⚠️ ${esc(snap.subLabel)}</span>
          <div class="row" style="gap:5px">
            <button type="button" class="btn sm gold" data-pfs-act="retry-mic">Retry Mic</button>
            <button type="button" class="btn sm ghost" data-pfs-act="open-mic-device">Input</button>
            <button type="button" class="btn sm ghost" data-pfs-act="dismiss-mic-error" aria-label="Dismiss">✕</button>
          </div>
        `;
      } else {
        statusBanner.hidden = true;
        statusBanner.innerHTML = '';
      }
    }
  }

  function cleanup() {
    releaseMicStream({ clearBlocked: true });
    [...peers.keys()].forEach(closePeer);
    if (signalUnsub) { try { signalUnsub(); } catch {} signalUnsub = null; }
    if (signalBc) { try { signalBc.close(); } catch {} signalBc = null; }
    seenSignalIds.clear();
    signalRoomId = '';
  }

  return {
    SIGNAL_COLLECTION,
    enableMic,
    setMicMuted,
    releaseMicStream,
    retryMic,
    dismissMicError,
    listAudioInputs,
    switchAudioInput,
    syncMicPeers,
    syncSpeaker,
    syncMicUiDom,
    unlockRemoteVoicePlayback,
    getMicStatusSnapshot,
    getVoiceTransportSummary,
    getPeerEntries: () => [...peers.entries()].map(([peerUid, e]) => ({
      peerUid,
      connected: Boolean(e.connected),
      signalingState: e.pc ? e.pc.signalingState : 'closed',
      connectionState: e.pc ? e.pc.connectionState : 'closed',
      senderTrackEnabled: Boolean(e.pc && e.pc.getSenders().some(s => s.track && s.track.kind === 'audio' && s.track.enabled === true && s.track.readyState === 'live')),
      hasRemoteAudioEl: Boolean(e.audioEl && e.audioEl.tagName === 'AUDIO'),
      remoteAudioPlaying: Boolean(e.audioEl && e.audioEl.srcObject && !e.audioEl.paused && !e.audioEl.muted),
      autoplayBlocked: Boolean(e.autoplayBlocked)
    })),
    getAudioPipelineState: () => {
      const rawTrack = rawLocalStream && rawLocalStream.getAudioTracks ? rawLocalStream.getAudioTracks()[0] : null;
      return {
        signalCollection: SIGNAL_COLLECTION,
        desiredLive,
        capturing,
        recovering,
        selectedDeviceId,
        activeDeviceLabel,
        hasRawStream: Boolean(rawLocalStream),
        localTrackEnabled: Boolean(rawTrack && rawTrack.readyState === 'live' && rawTrack.enabled === true),
        peerCount: peers.size,
        blocked: Boolean(blockedInfo)
      };
    },
    cleanup
  };
})();
window.PartyWebRtcMesh = PartyWebRtcMesh;
