"use strict";
/* =====================================================================
   FULL-SCREEN VOICE / PARTY ROOMS (v36-autoreconnect)
   - Automatic WebRTC reconnection on room enter, ICE disconnect/fail & network back
   - Safe mic mute/unmute without dropping remote listener audio
   - Preserves existing music/video search modals, audio & video sync
   ===================================================================== */

const PARTY_MODES_META = {
  normal: { id: 'normal', name: 'Normal', badge: 'Voice', desc: 'Owner stage + mic seats & listener slots.' },
  acquaint: { id: 'acquaint', name: 'Acquaint', badge: 'Acquaint', desc: 'Spotlight pair + quick icebreaker prompts.' },
  auction: { id: 'auction', name: 'Auction', badge: 'Auction', desc: 'Spotlight stage, bidding tiers & TOP gifter.' },
  video: { id: 'video', name: 'Video', badge: 'Watch', desc: 'Synced YouTube watch-together stage + seats.' },
  games: { id: 'games', name: 'Games', badge: 'Games', desc: 'In-room party mini-games & Arena launches.' }
};

const PARTY_BG_META = (() => {
  const list = (typeof window !== 'undefined' && window.PartyRoomRules && Array.isArray(window.PartyRoomRules.ROOM_BACKGROUNDS))
    ? window.PartyRoomRules.ROOM_BACKGROUNDS
    : [
        { id: 'club', name: 'Club', minLevel: 1, ownedUnlock: true, category: 'Featured', accent: '#60a5fa', css: 'radial-gradient(ellipse 85% 42% at 50% 0%, rgba(56, 130, 246, .22), transparent 62%), linear-gradient(172deg, #070b14 0%, #0d1526 52%, #070a12 100%)' },
        { id: 'diamonden_party', name: 'Diamonden Party', minLevel: 2, ownedUnlock: true, category: 'Featured', accent: '#e2c275', css: 'radial-gradient(ellipse 80% 42% at 50% 0%, rgba(226, 194, 117, .24), transparent 60%), linear-gradient(170deg, #0d0c16 0%, #171426 48%, #0a0b13 100%)' },
        { id: 'stars_world', name: 'Stars of a different world', minLevel: 3, ownedUnlock: true, category: 'Featured', accent: '#a5b4fc', css: 'radial-gradient(ellipse 90% 46% at 50% 4%, rgba(99, 102, 241, .24), transparent 60%), linear-gradient(172deg, #050814 0%, #0d122b 50%, #060915 100%)' },
        { id: 'future_city', name: 'Future City', minLevel: 4, ownedUnlock: true, category: 'Featured', accent: '#38bdf8', css: 'radial-gradient(ellipse 85% 40% at 50% 0%, rgba(14, 165, 233, .22), transparent 58%), linear-gradient(172deg, #060d18 0%, #0a1929 52%, #050a13 100%)' },
        { id: 'custom', name: 'Custom background', minLevel: 5, ownedUnlock: true, category: 'Custom', accent: '#cbd5e1', css: 'radial-gradient(ellipse 80% 42% at 50% 0%, rgba(148, 163, 184, .18), transparent 60%), linear-gradient(172deg, #0a0f1a 0%, #11192a 54%, #070b13 100%)' },
        { id: 'stage', name: 'Royal Stage', minLevel: 1, ownedUnlock: true, category: 'Classic', accent: '#d9b366', css: 'radial-gradient(ellipse 80% 40% at 50% 2%, rgba(217, 179, 102, .2), transparent 58%), linear-gradient(172deg, #100d18 0%, #191326 52%, #090a12 100%)' },
        { id: 'grid', name: 'Cyber Grid', minLevel: 1, ownedUnlock: true, category: 'Classic', accent: '#38bdf8', css: 'radial-gradient(ellipse 80% 42% at 50% 4%, rgba(56, 189, 248, .18), transparent 58%), linear-gradient(172deg, #070e1b 0%, #0e1a30 54%, #060911 100%)' },
        { id: 'neon', name: 'Midnight Violet', minLevel: 1, ownedUnlock: true, category: 'Classic', accent: '#a78bfa', css: 'radial-gradient(ellipse 80% 42% at 24% 8%, rgba(139, 92, 246, .2), transparent 58%), linear-gradient(170deg, #0b1022 0%, #15122e 52%, #080b16 100%)' },
        { id: 'royal', name: 'Velvet Lounge', minLevel: 1, ownedUnlock: true, category: 'Classic', accent: '#eab308', css: 'radial-gradient(ellipse 80% 42% at 50% 8%, rgba(234, 179, 8, .18), transparent 58%), linear-gradient(170deg, #180c17 0%, #221124 52%, #0c0913 100%)' }
      ];
  const map = {};
  list.forEach((b) => { map[b.id] = b; });
  return map;
})();

const PARTY_COVERS = {
  cover_tensura: { name: 'Tensura Crest', bg: 'linear-gradient(135deg,#0ea5e9,#6366f1 55%,#a855f7)', glyph: '✦' },
  cover_crown: { name: 'Royal Crown', bg: 'linear-gradient(135deg,#f59e0b,#dc2626 60%,#7c2d12)', glyph: '👑' },
  cover_cyber: { name: 'Cyber Pulse', bg: 'linear-gradient(135deg,#06b6d4,#2563eb 55%,#1e1b4b)', glyph: '⚡' },
  cover_sakura: { name: 'Sakura Night', bg: 'linear-gradient(135deg,#f472b6,#db2777 55%,#581c87)', glyph: '🌸' },
  cover_emerald: { name: 'Emerald Club', bg: 'linear-gradient(135deg,#10b981,#0d9488 55%,#0f172a)', glyph: '💎' },
  cover_cinema: { name: 'Cinema Gold', bg: 'linear-gradient(135deg,#fbbf24,#7c3aed 60%,#0f172a)', glyph: '🎬' }
};

const PARTY_TAGS = ['Friends', 'Music', 'Game', 'Chats'];
const PARTY_LOBBY_CATEGORIES = ['All', 'Friends', 'Music', 'Video', 'Game', 'Chats'];
const MIC_SEAT_LIMIT = 4;
let partyLobbyCategory = 'All';
const unlockedRoomPasswords = new Set();

function PRR() {
  return window.PartyRoomRules || null;
}

function PMC() {
  return window.PartyMediaCatalog || null;
}

function isMicSeatIndex(idx, rm) {
  const n = Number(idx);
  if (!Number.isFinite(n)) return false;
  if (n >= 0 && n < MIC_SEAT_LIMIT) return true;
  if (n === 9) return !rm || Boolean(rm.ownerSideSeat);
  return false;
}

/* ===== Auto-Reconnecting WebRTC Audio Mesh ===== */
const PartyWebRtcMesh = (() => {
  let rawLocalStream = null;
  let processedLocalStream = null;
  let voiceCtx = null;
  let localAnalyser = null;
  let localSourceNode = null;
  let localVadBuf = null;

  let desiredMicOn = false;
  let localMicLive = false;
  let isCapturing = false;
  let isRecovering = false;
  let hardwareUnavailableFallback = false;
  let blockedInfo = null;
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
  const peerReconnectTimers = new Map();
  const remoteAudios = new Map();
  const remoteAnalysers = new Map();
  const speakingUsers = new Map();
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
          voiceCtx.resume().catch(() => scheduleAutoRecovery('audio_context_suspended'));
        }
        syncMicUiDom();
      };
      return voiceCtx;
    } catch {
      return null;
    }
  }

  function teardownLocalPipelineNodes() {
    try { if (localSourceNode) localSourceNode.disconnect(); } catch {}
    localSourceNode = null;
    localAnalyser = null;
    localVadBuf = null;
    processedLocalStream = null;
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
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = proc.highpassHz;
      hp.Q.value = 0.7;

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
    if (vmr && typeof vmr.resolveMicUiState === 'function') {
      const resolved = vmr.resolveMicUiState(mergedInput);
      return {
        ...resolved,
        bars: resolved.showMeter ? localMeterBars : [0.12, 0.12, 0.12, 0.12, 0.12],
        selectedDeviceId,
        availableDevicesCount: availableAudioInputs.length,
        errorCode: blockedInfo ? blockedInfo.code : ''
      };
    }
    return {
      state: !mergedInput.onMicSeat ? 'listener' : (!mergedInput.desiredLive ? 'muted' : 'live'),
      label: !mergedInput.onMicSeat ? 'Listener' : (!mergedInput.desiredLive ? 'Muted' : 'Mic Live'),
      subLabel: '',
      icon: !mergedInput.onMicSeat ? '👂' : (!mergedInput.desiredLive ? '🔇' : '🎙️'),
      dockClass: !mergedInput.onMicSeat ? 'listener' : (!mergedInput.desiredLive ? 'muted' : 'live'),
      ariaLabel: 'Toggle Microphone',
      showMeter: mergedInput.onMicSeat && mergedInput.desiredLive,
      showRetry: false,
      speaking: false,
      level01: 0,
      deviceLabel: '',
      bars: [0.12, 0.12, 0.12, 0.12, 0.12],
      selectedDeviceId,
      availableDevicesCount: availableAudioInputs.length,
      errorCode: ''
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
    if (typeof PartyAudioPlayer !== 'undefined' && PartyAudioPlayer && typeof PartyAudioPlayer.setVoiceDucking === 'function') {
      PartyAudioPlayer.setVoiceDucking(factor);
    }
    if (typeof PartyVideoSync !== 'undefined' && PartyVideoSync && typeof PartyVideoSync.setVoiceDucking === 'function') {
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
    if (!watchdogInterval && (desiredMicOn || peers.size > 0)) {
      watchdogInterval = setInterval(() => runHealthCheck('watchdog'), 2500);
    }
  }

  function stopVoiceMonitorIfIdle() {
    if (!localMicLive && remoteAnalysers.size === 0 && vadInterval) {
      clearInterval(vadInterval);
      vadInterval = 0;
    }
    if (!desiredMicOn && peers.size === 0 && watchdogInterval) {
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
    peerReconnectTimers.forEach(t => { try { clearTimeout(t); } catch {} });
    peerReconnectTimers.clear();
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

    if (!decision.recover) return;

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
      if (selectedDeviceRemoved) selectedDeviceId = 'default';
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
      } else {
        isRecovering = false;
        syncMicUiDom();
      }
    }, delayMs);
  }

  function runHealthCheck(trigger) {
    const seatInfo = getLocalSeatInfo();
    if (!seatInfo.onMicSeat && (localMicLive || desiredMicOn)) {
      setMicMuted(true);
    }

    // Keep remote audio playing and unmuted
    remoteAudios.forEach(a => {
      try {
        if (!a) return;
        a.muted = !partySpeakerOn;
        if (partySpeakerOn && a.srcObject && a.paused) {
          a.play().catch(() => {});
        }
      } catch {}
    });

    // Auto-reconnect any peer whose connection is disconnected/failed or stuck connecting
    peers.forEach((pc, remoteUid) => {
      if (!pc || pc.connectionState === 'closed') return;
      const st = pc.iceConnectionState || pc.connectionState;
      if (st === 'failed' || st === 'disconnected') {
        const rid = peerRoomMap.get(remoteUid) || roomKey;
        renegotiatePeer(remoteUid, pc, rid, true);
      }
    });

    if (desiredMicOn && !isCapturing && !hardwareUnavailableFallback) {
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
  }

  function bindEnvironmentListeners() {
    if (envListenersBound) return;
    envListenersBound = true;
    if (typeof navigator !== 'undefined' && navigator.mediaDevices && typeof navigator.mediaDevices.addEventListener === 'function') {
      navigator.mediaDevices.addEventListener('devicechange', async () => {
        await listAudioInputs();
        if (desiredMicOn) scheduleAutoRecovery('devicechange');
      });
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          runHealthCheck('visibility');
        }
      });
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        runHealthCheck('online');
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
      a.volume = 0.98;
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

  function schedulePeerReconnect(remoteUid, currentRoomId, delayMs = 1400) {
    if (!remoteUid || !currentRoomId) return;
    if (peerReconnectTimers.has(remoteUid)) return;
    const timer = setTimeout(() => {
      peerReconnectTimers.delete(remoteUid);
      const existing = peers.get(remoteUid);
      if (existing) {
        const st = existing.iceConnectionState || existing.connectionState;
        if (st === 'connected' || st === 'completed') return;
        try { existing.close(); } catch {}
        peers.delete(remoteUid);
      }
      const pc = createPeer(remoteUid, currentRoomId);
      renegotiatePeer(remoteUid, pc, currentRoomId, true);
    }, delayMs);
    peerReconnectTimers.set(remoteUid, timer);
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
        if (desiredMicOn) scheduleAutoRecovery('track_ended');
        else syncMicUiDom();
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
      const cfg = vmr && typeof vmr.buildPreferredMicConstraints === 'function'
        ? vmr.buildPreferredMicConstraints({ hqAudio: hqModeActive, deviceId: selectedDeviceId })
        : {
            hq: hqModeActive,
            primary: { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 }, video: false },
            safe: { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false },
            basic: { audio: true, video: false },
            attempts: [{ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false }, { audio: true, video: false }]
          };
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
        return true;
      }

      const ctx = ensureVoiceContext();
      const needsCapture = !rawLocalStream || !rawLocalStream.getAudioTracks().some(t => t && t.readyState === 'live') || hqChanged || deviceChanged || Boolean(opts.forceRecapture);

      if (ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted')) {
        try { await ctx.resume(); } catch {}
      }

      if (needsCapture) {
        isCapturing = true;
        if (!opts.fromRecovery) isRecovering = false;
        syncMicUiDom(activeRm);

        stopAndClearRawStream();
        const attempts = Array.isArray(cfg.attempts) && cfg.attempts.length ? cfg.attempts : [cfg.primary, cfg.safe, cfg.basic];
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
            if (classified && classified.code === 'permission_denied') break;
          }
        }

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
          blockedInfo = classified;
          desiredMicOn = false;
          localMicLive = false;
          isRecovering = false;
          syncVoiceMediaDucking();
          syncMicUiDom(activeRm);
          if (!opts.fromRecovery && typeof toast === 'function') {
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
      } else {
        if (!processedLocalStream || !localAnalyser) {
          setupLocalVoicePipeline(rawLocalStream, cfg);
        }
        attachOutboundTrackToExistingPeers();
        micRefreshCount++;
      }

      if (gen !== acquireGeneration || !desiredMicOn) return false;

      localMicLive = true;
      isRecovering = false;
      blockedInfo = null;
      if (rawLocalStream) rawLocalStream.getAudioTracks().forEach(t => { t.enabled = true; });
      if (processedLocalStream) processedLocalStream.getAudioTracks().forEach(t => { t.enabled = true; });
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

  // Mute only disables local audio track without breaking peer connection or remote audio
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
    if (recoveryTimer) { clearTimeout(recoveryTimer); recoveryTimer = 0; }
    if (hwMuteTimer) { clearTimeout(hwMuteTimer); hwMuteTimer = 0; }

    if (rawLocalStream) {
      rawLocalStream.getAudioTracks().forEach(t => { try { t.enabled = false; } catch {} });
    }
    if (processedLocalStream) {
      processedLocalStream.getAudioTracks().forEach(t => { try { t.enabled = false; } catch {} });
    }
    localInputLevel = 0;
    localMeterBars = [0.12, 0.12, 0.12, 0.12, 0.12];
    speakingUsers.delete(uid);
    updateSeatWaveClassDom(uid, false, 0);
    stopVoiceMonitorIfIdle();
    syncVoiceMediaDucking();
    syncMicUiDom();
  }

  function syncSpeaker(on) {
    remoteAudios.forEach(a => {
      try {
        a.muted = !on;
        if (on && a.srcObject && a.paused) a.play().catch(() => {});
      } catch {}
    });
  }

  function createPeer(remoteUid, currentRoomId) {
    if (peers.has(remoteUid)) {
      const existing = peers.get(remoteUid);
      if (existing && existing.connectionState !== 'closed') return existing;
      peers.delete(remoteUid);
    }
    const pc = new RTCPeerConnection(iceConfig);
    peerRoomMap.set(remoteUid, currentRoomId);
    const outStream = getActiveOutboundStream();
    if (outStream) {
      outStream.getTracks().forEach(track => {
        try { pc.addTrack(track, outStream); } catch {}
      });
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
      if (peerReconnectTimers.has(remoteUid)) {
        clearTimeout(peerReconnectTimers.get(remoteUid));
        peerReconnectTimers.delete(remoteUid);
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
      if (st === 'connected' || st === 'completed') {
        if (peerReconnectTimers.has(remoteUid)) {
          clearTimeout(peerReconnectTimers.get(remoteUid));
          peerReconnectTimers.delete(remoteUid);
        }
      } else if (st === 'failed') {
        schedulePeerReconnect(remoteUid, currentRoomId, 600);
      } else if (st === 'disconnected') {
        schedulePeerReconnect(remoteUid, currentRoomId, 1600);
      }
    };
    peers.set(remoteUid, pc);
    return pc;
  }

  async function syncMicPeers(rm) {
    if (!rm || !rm.id) return;
    hqModeActive = Boolean(rm.hqAudio);
    subscribeSignals(rm.id);
    ensureVoiceMonitorRunning();

    // Include seated room participants so peers connect reliably on enter & auto-reconnect
    const roomUids = [...new Set([
      ...Object.values(rm.seats || {}).filter(s => s && s.uid).map(s => s.uid),
      ...Object.keys(rm.members || {})
    ])].filter(u => u && u !== uid).slice(0, 8);

    const activeMicUids = Object.entries(rm.seats || {})
      .filter(([k, s]) => s && s.uid && isMicSeatIndex(k, rm) && !s.muted)
      .map(([, s]) => s.uid);

    if (!activeMicUids.includes(uid) && (localMicLive || desiredMicOn)) {
      const seatInfo = getLocalSeatInfo(rm);
      if (!seatInfo.onMicSeat) setMicMuted(true);
    }

    syncVoiceMediaDucking();
    syncMicUiDom(rm);

    [...peers.keys()].forEach(pUid => {
      if (!roomUids.includes(pUid)) {
        try { peers.get(pUid).close(); } catch {}
        peers.delete(pUid);
        peerRoomMap.delete(pUid);
        detachRemoteAnalyser(pUid);
        speakingUsers.delete(pUid);
        updateSeatWaveClassDom(pUid, false, 0);
      }
    });

    if (!online || !db || !F || String(rm.id).startsWith('pr_seed_')) return;

    for (const targetUid of roomUids) {
      if (targetUid === uid) continue;
      const existing = peers.get(targetUid);
      if (!existing) {
        if (String(uid) < String(targetUid)) {
          const pc = createPeer(targetUid, rm.id);
          await renegotiatePeer(targetUid, pc, rm.id, false);
          schedulePeerReconnect(targetUid, rm.id, 3500);
        }
      } else {
        const st = existing.iceConnectionState || existing.connectionState;
        if (st === 'failed' || st === 'disconnected') {
          await renegotiatePeer(targetUid, existing, rm.id, true);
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
        if (pc.signalingState !== 'stable') {
          try { await pc.setLocalDescription({ type: 'rollback' }); } catch {}
        }
        await pc.setRemoteDescription(new RTCSessionDescription(data));
        const ans = await pc.createAnswer();
        if (ans && ans.sdp) ans.sdp = enhanceOpusSdp(ans.sdp, hqModeActive);
        await pc.setLocalDescription(ans);
        const sigId = `${currentRoomId}_${uid}_${sig.from}_ans_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 4)}`;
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
    remoteAudios.forEach(a => { try { a.srcObject = null; a.remove(); } catch {} });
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
  }

  return {
    enableMic,
    setMicMuted,
    retryMic: () => enableMic(true, { hqAudio: hqModeActive, forceRecapture: true, fromToggle: true }),
    switchAudioInput: (id) => enableMic(true, { hqAudio: hqModeActive, deviceId: id, forceRecapture: true }),
    listAudioInputs,
    syncSpeaker,
    syncMicPeers,
    syncMicUiDom,
    getMicStatusSnapshot,
    subscribeMicState: (fn) => { micStateListeners.add(fn); return () => micStateListeners.delete(fn); },
    subscribeSignals,
    unsubscribeSignals,
    handleSignalDoc,
    isUserVoiceActive,
    setVoiceActivityForTest: (u, a, l = 0.85) => {
      if (a) speakingUsers.set(u, { active: true, level: l, forced: true });
      else speakingUsers.delete(u);
      updateSeatWaveClassDom(u, a, l);
      return true;
    },
    simulateMicStateForTest: (patch) => { testStateOverride = patch || null; return syncMicUiDom(); },
    syncVoiceMediaDucking,
    getAudioPipelineState: () => ({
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
      rawTrackState: getRawTrackInfo().readyState,
      rawTrackMuted: getRawTrackInfo().muted,
      processedTrackState: getProcessedTrackInfo().readyState,
      audioCtxState: voiceCtx ? voiceCtx.state : 'none',
      constraints: appliedAudioConstraints,
      activeSpeakers: [...speakingUsers.entries()].filter(([, v]) => v && v.active).map(([k]) => k)
    }),
    cleanup
  };
})();
window.PartyWebRtcMesh = PartyWebRtcMesh;
