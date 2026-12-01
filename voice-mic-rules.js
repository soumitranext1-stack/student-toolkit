(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = factory();
  }
  if (root) {
    root.VoiceMicRules = factory();
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const MIC_STATES = Object.freeze({
    LISTENER: 'listener',
    MUTED: 'muted',
    CONNECTING: 'connecting',
    LIVE: 'live',
    RECONNECTING: 'reconnecting',
    BLOCKED: 'blocked'
  });

  const RECOVERY_BACKOFF_MS = Object.freeze([350, 800, 1500, 2800]);
  const MAX_RECOVERY_ATTEMPTS = RECOVERY_BACKOFF_MS.length;

  // Shared cross-module active mic owner registry & acquisition serializer
  // so old streams in any view (Voice Room, Jackaroo, UNO, etc.) are always
  // stopped cleanly before a new getUserMedia stream is opened.
  const activeMicOwners = new Map();
  let acquisitionTail = Promise.resolve();

  function clamp01(n) {
    const v = Number(n);
    if (!Number.isFinite(v) || v <= 0) return 0;
    if (v >= 1) return 1;
    return v;
  }

  function cleanStr(val, maxLen) {
    const s = String(val == null ? '' : val).trim();
    return maxLen && s.length > maxLen ? s.slice(0, maxLen) : s;
  }

  function sleepMs(ms) {
    const wait = Math.max(0, Number(ms) || 0);
    if (!wait) return Promise.resolve();
    return new Promise(resolve => setTimeout(resolve, wait));
  }

  /**
   * Stop every track on a MediaStream cleanly, detaching event listeners first
   * so stale ended/mute callbacks never fire during deliberate teardown.
   * Returns true if at least one track was live before stopping.
   */
  function stopMediaStreamCleanly(stream) {
    if (!stream || typeof stream.getTracks !== 'function') return false;
    let stoppedLive = false;
    try {
      const tracks = stream.getTracks() || [];
      for (let i = 0; i < tracks.length; i++) {
        const t = tracks[i];
        if (!t) continue;
        if (t.readyState === 'live') stoppedLive = true;
        try { t.onended = null; } catch {}
        try { t.onmute = null; } catch {}
        try { t.onunmute = null; } catch {}
        try { t.enabled = false; } catch {}
        try { t.stop(); } catch {}
      }
    } catch {}
    return stoppedLive;
  }

  /**
   * Register a cleanup handler for a module that holds a live mic stream.
   */
  function registerActiveMicOwner(ownerId, releaseFn) {
    const key = cleanStr(ownerId, 48);
    if (!key || typeof releaseFn !== 'function') return;
    activeMicOwners.set(key, releaseFn);
  }

  function unregisterActiveMicOwner(ownerId) {
    const key = cleanStr(ownerId, 48);
    if (!key) return;
    activeMicOwners.delete(key);
  }

  /**
   * Release active mic streams held by any other owner (or all owners if exceptOwnerId omitted).
   * Returns true if any owner reported stopping a live hardware track.
   */
  async function releaseOtherMicOwners(exceptOwnerId) {
    const skip = cleanStr(exceptOwnerId || '', 48);
    let releasedAny = false;
    const entries = [...activeMicOwners.entries()];
    for (let i = 0; i < entries.length; i++) {
      const [id, fn] = entries[i];
      if (skip && id === skip) continue;
      try {
        const res = await fn();
        if (res === true) releasedAny = true;
      } catch {}
    }
    return releasedAny;
  }

  /**
   * Build tiered getUserMedia audio constraints with echoCancellation,
   * noiseSuppression, and autoGainControl enabled by default, plus optional
   * deviceId targeting and graceful fallback tiers for NotReadableError / AbortError.
   */
  function buildPreferredMicConstraints(opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const hq = Boolean(o.hqAudio);
    const deviceId = cleanStr(o.deviceId || '', 128);
    const useExactDevice = Boolean(deviceId && deviceId !== 'default');
    const noiseSuppression = o.noiseSuppression !== false;

    const baseProcessing = {
      echoCancellation: true,
      noiseSuppression,
      autoGainControl: true
    };

    const primaryAudio = {
      echoCancellation: { ideal: true },
      noiseSuppression: { ideal: noiseSuppression },
      autoGainControl: { ideal: true },
      channelCount: { ideal: 1 },
      sampleRate: { ideal: hq ? 48000 : 44100 },
      sampleSize: { ideal: 16 },
      latency: { ideal: hq ? 0.015 : 0.025 }
    };

    const safeAudio = {
      ...baseProcessing
    };

    if (useExactDevice) {
      primaryAudio.deviceId = { exact: deviceId };
      safeAudio.deviceId = { ideal: deviceId };
    }

    const attempts = [
      { audio: primaryAudio, video: false },
      { audio: safeAudio, video: false }
    ];

    // If a specific device was requested, include a default-device processing fallback
    // so OverconstrainedError / NotReadableError / unplugged headset falls back cleanly
    if (useExactDevice) {
      attempts.push({
        audio: { ...baseProcessing },
        video: false
      });
    }

    // Minimal constraint tier (lets browser/OS pick native sample rate & pipeline)
    attempts.push({ audio: true, video: false });

    // Final raw fallback for hardware drivers that fail when browser DSP/AEC opens
    attempts.push({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false
      },
      video: false
    });

    return {
      hq,
      deviceId: useExactDevice ? deviceId : 'default',
      primary: attempts[0],
      safe: attempts[1],
      basic: attempts[attempts.length - 2],
      rawFallback: attempts[attempts.length - 1],
      attempts,
      processing: {
        highpassHz: hq ? 80 : 95,
        compressorThresholdDb: hq ? -20 : -18,
        compressorKneeDb: 18,
        compressorRatio: hq ? 3.2 : 3.8,
        compressorAttackSec: 0.008,
        compressorReleaseSec: 0.18,
        outputGain: hq ? 1.08 : 1.04
      }
    };
  }

  /**
   * Classify getUserMedia / hardware microphone errors into clear user-facing states.
   */
  function classifyMicError(err) {
    const name = cleanStr((err && err.name) || (typeof err === 'string' ? err : ''), 64);
    const rawMsg = cleanStr((err && err.message) || '', 160);
    const lcName = name.toLowerCase();
    const lcMsg = rawMsg.toLowerCase();

    if (
      lcName === 'notallowederror' ||
      lcName === 'permissiondeniederror' ||
      lcName === 'securityerror' ||
      lcMsg.includes('permission denied') ||
      lcMsg.includes('not allowed')
    ) {
      return {
        code: 'permission_denied',
        blocked: true,
        retryable: true,
        autoRetryable: false,
        fallbackToDefaultDevice: false,
        shortLabel: 'Blocked',
        message: 'Mic permission blocked — allow microphone access, then tap Retry Mic.'
      };
    }

    if (
      lcName === 'notfounderror' ||
      lcName === 'devicesnotfounderror' ||
      lcMsg.includes('requested device not found')
    ) {
      return {
        code: 'no_device',
        blocked: true,
        retryable: true,
        autoRetryable: false,
        fallbackToDefaultDevice: true,
        shortLabel: 'Blocked',
        message: 'No microphone found — connect a mic or choose Mic Input, then tap Retry.'
      };
    }

    if (lcName === 'notreadableerror' || lcName === 'trackstarterror') {
      return {
        code: 'device_busy',
        blocked: true,
        retryable: true,
        autoRetryable: true,
        fallbackToDefaultDevice: true,
        shortLabel: 'Blocked',
        message: 'Mic is busy in another app — tap Retry Mic or pick another Mic Input.'
      };
    }

    if (lcName === 'aborterror') {
      return {
        code: 'mic_aborted',
        blocked: true,
        retryable: true,
        autoRetryable: true,
        fallbackToDefaultDevice: true,
        shortLabel: 'Blocked',
        message: 'Mic startup was interrupted — tap Retry Mic or pick another Mic Input.'
      };
    }

    if (lcName === 'overconstrainederror' || lcName === 'constraintnotsatisfiederror') {
      return {
        code: 'device_unavailable',
        blocked: false,
        retryable: true,
        autoRetryable: true,
        fallbackToDefaultDevice: true,
        shortLabel: 'Reconnecting',
        message: 'Selected microphone unavailable — switching to default microphone.'
      };
    }

    if (lcName === 'unsupported' || lcMsg.includes('unavailable')) {
      return {
        code: 'unsupported',
        blocked: true,
        retryable: false,
        autoRetryable: false,
        fallbackToDefaultDevice: false,
        shortLabel: 'Blocked',
        message: 'Browser does not support live microphone access on this connection.'
      };
    }

    return {
      code: 'mic_error',
      blocked: true,
      retryable: true,
      autoRetryable: true,
      fallbackToDefaultDevice: false,
      shortLabel: 'Blocked',
      message: rawMsg || 'Could not start microphone — tap Retry Mic to reconnect.'
    };
  }

  /**
   * Serialized microphone capture that:
   * 1) Cleanly stops any old streams (local + other registered app owners) first
   * 2) Waits briefly for OS audio hardware release if an active track was stopped
   * 3) Steps through fallback audio constraints, pausing briefly on NotReadableError / AbortError
   * 4) Immediately stops any captured stream if the request was cancelled while pending
   */
  function acquireMicStreamWithFallback(opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const run = async () => {
      const ownerId = cleanStr(o.ownerId || '', 48);
      const isCancelled = typeof o.isCancelled === 'function' ? o.isCancelled : () => false;
      const getUserMediaFn = typeof o.getUserMedia === 'function'
        ? o.getUserMedia
        : (typeof navigator !== 'undefined' && navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function'
            ? (c) => navigator.mediaDevices.getUserMedia(c)
            : null);

      const releaseDelayMs = Number.isFinite(Number(o.releaseDelayMs)) ? Number(o.releaseDelayMs) : 90;
      const busyRetryDelayMs = Number.isFinite(Number(o.busyRetryDelayMs)) ? Number(o.busyRetryDelayMs) : 220;

      // Step 1: Cleanly release any streams held by other modules and the caller
      let releasedAny = false;
      if (ownerId) {
        if (await releaseOtherMicOwners(ownerId)) releasedAny = true;
      }
      if (typeof o.beforeAcquire === 'function') {
        try {
          const stopped = await o.beforeAcquire();
          if (stopped === true) releasedAny = true;
        } catch {}
      }
      if (Array.isArray(o.previousStreams)) {
        for (let i = 0; i < o.previousStreams.length; i++) {
          if (stopMediaStreamCleanly(o.previousStreams[i])) releasedAny = true;
        }
      }

      if (isCancelled()) {
        return { ok: false, cancelled: true, stream: null, error: null, classified: null, attemptIndex: -1 };
      }

      if (!getUserMediaFn) {
        const err = { name: 'Unsupported', message: 'Microphone API unavailable' };
        return { ok: false, cancelled: false, stream: null, error: err, classified: classifyMicError(err), attemptIndex: -1 };
      }

      // Allow OS audio driver to finish releasing previous capture handle so Mic Busy does not occur
      if (releasedAny && releaseDelayMs > 0) {
        await sleepMs(releaseDelayMs);
        if (isCancelled()) {
          return { ok: false, cancelled: true, stream: null, error: null, classified: null, attemptIndex: -1 };
        }
      }

      const cfg = o.constraintsConfig || buildPreferredMicConstraints({
        hqAudio: Boolean(o.hqAudio),
        deviceId: o.deviceId || 'default',
        noiseSuppression: o.noiseSuppression !== false
      });
      const attempts = Array.isArray(o.attempts) && o.attempts.length
        ? o.attempts
        : (Array.isArray(cfg.attempts) && cfg.attempts.length ? cfg.attempts : [cfg.primary, cfg.safe, cfg.basic]);

      let lastErr = null;
      let lastClassified = null;

      for (let i = 0; i < attempts.length; i++) {
        if (isCancelled()) {
          return { ok: false, cancelled: true, stream: null, error: null, classified: null, attemptIndex: i };
        }
        try {
          const stream = await getUserMediaFn(attempts[i]);
          if (isCancelled()) {
            stopMediaStreamCleanly(stream);
            return { ok: false, cancelled: true, stream: null, error: null, classified: null, attemptIndex: i };
          }
          if (stream) {
            const tracks = typeof stream.getAudioTracks === 'function' ? stream.getAudioTracks() : [];
            const hasLive = !tracks.length || tracks.some(t => !t || t.readyState !== 'ended');
            if (hasLive) {
              return {
                ok: true,
                cancelled: false,
                stream,
                error: null,
                classified: null,
                attemptIndex: i,
                usedConstraints: attempts[i]
              };
            }
            stopMediaStreamCleanly(stream);
            lastErr = { name: 'AbortError', message: 'Captured microphone track ended immediately' };
            lastClassified = classifyMicError(lastErr);
          }
        } catch (err) {
          lastErr = err;
          lastClassified = classifyMicError(err);
          // Permission denied or unsupported will not succeed with fallback constraints; fail fast
          if (lastClassified.code === 'permission_denied' || lastClassified.code === 'unsupported') {
            break;
          }
          // On NotReadableError / AbortError, give hardware a short release window before fallback attempt
          if ((lastClassified.code === 'device_busy' || lastClassified.code === 'mic_aborted') && i < attempts.length - 1 && busyRetryDelayMs > 0) {
            await sleepMs(busyRetryDelayMs);
          }
        }
      }

      return {
        ok: false,
        cancelled: false,
        stream: null,
        error: lastErr,
        classified: lastClassified || classifyMicError(lastErr),
        attemptIndex: attempts.length - 1
      };
    };

    const next = acquisitionTail.then(run, run);
    acquisitionTail = next.catch(() => {});
    return next;
  }

  /**
   * Decide whether active mic transmission needs automatic stream recovery.
   */
  function shouldAutoRecoverMic(ctx) {
    const c = ctx && typeof ctx === 'object' ? ctx : {};
    if (!c.desiredLive) return { recover: false, reason: 'mic_intentionally_off' };
    if (c.blockedCode === 'permission_denied' || c.blockedCode === 'unsupported') {
      return { recover: false, reason: 'blocked_requires_user_action' };
    }
    const attempts = Math.max(0, Number(c.recoveryAttempts || 0));
    if (attempts >= MAX_RECOVERY_ATTEMPTS) {
      return { recover: false, reason: 'max_attempts_reached' };
    }

    const trigger = cleanStr(c.trigger || '', 32);
    const rawState = cleanStr(c.rawTrackState || 'none', 24).toLowerCase();
    const procState = cleanStr(c.processedTrackState || 'none', 24).toLowerCase();
    const audioCtxState = cleanStr(c.audioCtxState || 'none', 24).toLowerCase();
    const trackMuted = Boolean(c.rawTrackMuted);

    if (rawState !== 'live') {
      return { recover: true, reason: trigger || 'track_ended', needsCapture: true };
    }
    if (trackMuted && (trigger === 'track_muted_timeout' || trigger === 'watchdog' || trigger === 'devicechange' || trigger === 'visibility')) {
      return { recover: true, reason: trigger || 'hardware_muted', needsCapture: true };
    }
    if (trigger === 'devicechange') {
      const needsRecapture = Boolean(
        c.selectedDeviceRemoved ||
        c.activeTrackDeviceRemoved ||
        c.defaultDeviceChanged ||
        trackMuted
      );
      if (needsRecapture) {
        return { recover: true, reason: 'device_changed', needsCapture: true };
      }
      return { recover: false, reason: 'device_unchanged' };
    }
    if (procState !== 'live' && procState !== 'none') {
      return { recover: true, reason: 'pipeline_ended', needsCapture: false, needsPipelineRebuild: true };
    }
    if (audioCtxState === 'suspended' || audioCtxState === 'interrupted') {
      return { recover: true, reason: 'audio_context_suspended', needsCapture: false, needsContextResume: true };
    }
    if (trigger === 'online' || trigger === 'ice_failed') {
      return { recover: true, reason: trigger, needsCapture: false, needsPeerResync: true };
    }
    return { recover: false, reason: 'healthy' };
  }

  function computeRecoveryDelayMs(attemptIndex) {
    const idx = Math.max(0, Math.min(RECOVERY_BACKOFF_MS.length - 1, Math.floor(Number(attemptIndex) || 0)));
    return RECOVERY_BACKOFF_MS[idx];
  }

  /**
   * Smooth input-level envelope + 5-bar meter calculation with fast attack
   * and natural release so users clearly see when their voice is picked up.
   */
  function computeSmoothedInputLevel(rms, prevLevel, prevSpeaking, opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const attackThresh = Number.isFinite(Number(o.attackThreshold)) ? Number(o.attackThreshold) : 0.022;
    const releaseThresh = Number.isFinite(Number(o.releaseThreshold)) ? Number(o.releaseThreshold) : 0.011;
    const rawRms = Number.isFinite(Number(rms)) ? Math.max(0, Number(rms)) : 0;
    const prevLvl = clamp01(prevLevel);

    // Map human speech RMS (~0.01 to ~0.20) onto a responsive 0..1 visual meter curve
    const normalized = rawRms <= 0.004 ? 0 : Math.min(1, Math.pow((rawRms - 0.004) / 0.16, 0.72));
    const smooth = normalized >= prevLvl
      ? (prevLvl * 0.25 + normalized * 0.75) // fast attack
      : (prevLvl * 0.68 + normalized * 0.32); // smooth decay
    const level01 = smooth < 0.02 ? 0 : Math.round(smooth * 1000) / 1000;
    const speaking = prevSpeaking ? (rawRms >= releaseThresh || level01 >= 0.18) : (rawRms >= attackThresh);

    // 5 balanced frequency-style meter bars driven by live voice level
    const weights = [0.62, 0.92, 1.0, 0.86, 0.56];
    const bars = weights.map((w, i) => {
      if (level01 <= 0.02) return 0.12;
      const threshold = i * 0.06;
      const active = Math.max(0, (level01 - threshold * 0.45) * w);
      return Math.round(Math.max(0.14, Math.min(1, active * 1.15)) * 100) / 100;
    });

    return {
      speaking,
      level01,
      rms: rawRms,
      bars
    };
  }

  /**
   * Single authoritative mic UI state resolver synced with actual audio track health.
   * Produces clear live states: Ready / Speaking, Muted, Reconnecting, Blocked (and Listener).
   */
  function resolveMicUiState(input) {
    const s = input && typeof input === 'object' ? input : {};
    const onMicSeat = Boolean(s.onMicSeat);
    const desiredLive = Boolean(s.desiredLive);
    const capturing = Boolean(s.capturing);
    const recovering = Boolean(s.recovering);
    const blocked = Boolean(s.blocked);
    const blockedShortLabel = cleanStr(s.blockedShortLabel || 'Blocked', 28);
    const blockedMessage = cleanStr(s.blockedMessage || '', 160);
    const speaking = Boolean(s.speaking);
    const level01 = clamp01(s.level01);
    const deviceLabel = cleanStr(s.deviceLabel || '', 36);
    const rawTrackState = cleanStr(s.rawTrackState || 'none', 20).toLowerCase();
    const rawTrackMuted = Boolean(s.rawTrackMuted);
    const rawTrackEnabled = s.rawTrackEnabled === undefined ? true : Boolean(s.rawTrackEnabled);

    if (!onMicSeat) {
      return {
        state: MIC_STATES.LISTENER,
        label: 'Listener',
        subLabel: 'Sit on a Mic Seat to speak',
        icon: '👂',
        dockClass: 'listener',
        ariaLabel: 'Listener seat — sit on a mic seat to speak',
        showMeter: false,
        showRetry: false,
        showDismiss: false,
        speaking: false,
        level01: 0,
        deviceLabel: ''
      };
    }

    if (recovering) {
      return {
        state: MIC_STATES.RECONNECTING,
        label: 'Reconnecting',
        subLabel: 'Restoring microphone stream…',
        icon: '🔄',
        dockClass: 'reconnecting',
        ariaLabel: 'Reconnecting microphone',
        showMeter: false,
        showRetry: false,
        showDismiss: false,
        speaking: false,
        level01: 0,
        deviceLabel
      };
    }

    if (blocked) {
      return {
        state: MIC_STATES.BLOCKED,
        label: blockedShortLabel || 'Blocked',
        subLabel: blockedMessage || 'Allow microphone access and tap Retry Mic',
        icon: '⚠️',
        dockClass: 'blocked',
        ariaLabel: `${blockedShortLabel || 'Microphone blocked'} — tap to retry`,
        showMeter: false,
        showRetry: true,
        showDismiss: true,
        speaking: false,
        level01: 0,
        deviceLabel
      };
    }

    if (!desiredLive) {
      return {
        state: MIC_STATES.MUTED,
        label: 'Muted',
        subLabel: deviceLabel ? `${deviceLabel} · Tap mic to speak` : 'Tap mic to unmute',
        icon: '🔇',
        dockClass: 'muted',
        ariaLabel: 'Microphone muted — tap to unmute',
        showMeter: false,
        showRetry: false,
        showDismiss: false,
        speaking: false,
        level01: 0,
        deviceLabel
      };
    }

    if (capturing || (rawTrackState !== 'live' && !s.hardwareUnavailableFallback)) {
      return {
        state: MIC_STATES.RECONNECTING,
        label: 'Reconnecting',
        subLabel: 'Starting microphone…',
        icon: '🔄',
        dockClass: 'reconnecting',
        ariaLabel: 'Starting microphone',
        showMeter: false,
        showRetry: false,
        showDismiss: false,
        speaking: false,
        level01: 0,
        deviceLabel
      };
    }

    if (rawTrackMuted) {
      return {
        state: MIC_STATES.RECONNECTING,
        label: 'Reconnecting',
        subLabel: 'Waiting for audio input device…',
        icon: '🔄',
        dockClass: 'reconnecting',
        ariaLabel: 'Microphone hardware paused — recovering',
        showMeter: false,
        showRetry: true,
        showDismiss: false,
        speaking: false,
        level01: 0,
        deviceLabel
      };
    }

    if (!rawTrackEnabled && !s.hardwareUnavailableFallback) {
      return {
        state: MIC_STATES.MUTED,
        label: 'Muted',
        subLabel: deviceLabel ? `${deviceLabel} · Tap mic to speak` : 'Tap mic to unmute',
        icon: '🔇',
        dockClass: 'muted',
        ariaLabel: 'Microphone muted — tap to unmute',
        showMeter: false,
        showRetry: false,
        showDismiss: false,
        speaking: false,
        level01: 0,
        deviceLabel
      };
    }

    return {
      state: MIC_STATES.LIVE,
      label: speaking ? 'Speaking' : 'Ready',
      subLabel: deviceLabel || 'Echo & Noise Cancel ON',
      icon: '🎙️',
      dockClass: speaking ? 'live speaking' : 'live',
      ariaLabel: speaking ? 'Microphone speaking — tap to mute' : 'Microphone ready — tap to mute',
      showMeter: true,
      showRetry: false,
      showDismiss: false,
      speaking,
      level01,
      deviceLabel
    };
  }

  /**
   * Tune Opus SDP for smooth, continuous voice without DTX choppiness,
   * while enabling in-band FEC to conceal minor packet loss.
   */
  function tuneOpusSdpForSmoothVoice(sdp, hq) {
    if (!sdp || typeof sdp !== 'string') return sdp;
    const m = sdp.match(/a=rtpmap:(\d+) opus\/48000\/2/i);
    if (!m) return sdp;
    const pt = m[1];
    const bitrate = hq ? 64000 : 40000;
    const desiredParams = [
      'minptime=10',
      'useinbandfec=1',
      'usedtx=0',
      'stereo=0',
      `maxaveragebitrate=${bitrate}`
    ];
    const fmtpRe = new RegExp(`a=fmtp:${pt} ([^\\r\\n]+)`, 'i');
    if (fmtpRe.test(sdp)) {
      return sdp.replace(fmtpRe, (_, existing) => {
        const parts = String(existing || '')
          .split(';')
          .map(p => p.trim())
          .filter(Boolean)
          .filter(p => !/^(useinbandfec|usedtx|stereo|maxaveragebitrate|minptime)=/i.test(p));
        return `a=fmtp:${pt} ${[...parts, ...desiredParams].join(';')}`;
      });
    }
    return sdp.replace(m[0], `${m[0]}\r\na=fmtp:${pt} ${desiredParams.join(';')}`);
  }

  /**
   * Collect all active remote user UIDs in a room (both seated speakers/listeners and
   * room members) so voice reaches every user in the room, not only unmuted mic seats.
   */
  function collectVoicePeerUids(room, localUid, opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const meId = cleanStr(localUid || '', 120);
    if (!room || typeof room !== 'object') return [];
    const now = Number(o.nowMs || Date.now());
    const staleMs = Number.isFinite(Number(o.staleMs)) ? Number(o.staleMs) : 180000;
    const kicked = new Set(Array.isArray(room.kickedUids) ? room.kickedUids.map(String) : []);
    const out = new Set();

    const maybeAdd = (uidRaw, entry) => {
      const id = cleanStr(uidRaw || (entry && entry.uid) || '', 120);
      if (!id || id === meId || kicked.has(id)) return;
      if (/^(bot_|seed_|demo_)/i.test(id)) return;
      const lastSeen = Number(entry && (entry.lastSeen || entry.joinedAt || 0));
      if (lastSeen > 0 && staleMs > 0 && (now - lastSeen) > staleMs) return;
      out.add(id);
    };

    if (room.seats && typeof room.seats === 'object') {
      Object.values(room.seats).forEach((s) => {
        if (s && typeof s === 'object' && s.uid) maybeAdd(s.uid, s);
      });
    }
    if (room.members && typeof room.members === 'object') {
      Object.entries(room.members).forEach(([k, m]) => {
        if (m && typeof m === 'object') maybeAdd(m.uid || k, m);
      });
    }
    return [...out];
  }

  /**
   * Ensure all live audio tracks on a local MediaStream have track.enabled set explicitly.
   */
  function ensureLocalAudioTracksEnabled(stream, enabled) {
    if (!stream || typeof stream.getAudioTracks !== 'function') {
      return { totalCount: 0, liveCount: 0, enabledCount: 0, ok: false };
    }
    const want = Boolean(enabled);
    const tracks = stream.getAudioTracks() || [];
    let liveCount = 0;
    let enabledCount = 0;
    tracks.forEach((t) => {
      if (!t) return;
      if (t.readyState !== 'ended') {
        liveCount++;
        try { t.enabled = want; } catch {}
        if (t.enabled === true) enabledCount++;
      }
    });
    return {
      totalCount: tracks.length,
      liveCount,
      enabledCount,
      ok: want ? (liveCount > 0 && enabledCount === liveCount) : (enabledCount === 0)
    };
  }

  /**
   * Resolve clear, user-facing voice transmission & remote playback status text.
   */
  function resolveVoiceTransportStatus(ctx) {
    const c = ctx && typeof ctx === 'object' ? ctx : {};
    const onMicSeat = Boolean(c.onMicSeat);
    const desiredLive = Boolean(c.desiredLive);
    const capturing = Boolean(c.capturing);
    const recovering = Boolean(c.recovering);
    const blocked = Boolean(c.blocked);
    const speaking = Boolean(c.speaking);
    const speakerOn = c.speakerOn !== false;
    const trackEnabled = Boolean(c.trackEnabled);
    const remoteMemberCount = Math.max(0, Number(c.remoteMemberCount || 0));
    const connectedPeerCount = Math.max(0, Number(c.connectedPeerCount || 0));
    const connectingPeerCount = Math.max(0, Number(c.connectingPeerCount || 0));
    const remoteAudioCount = Math.max(0, Number(c.remoteAudioCount || 0));
    const autoplayBlockedCount = Math.max(0, Number(c.autoplayBlockedCount || 0));

    if (autoplayBlockedCount > 0 && speakerOn) {
      return {
        code: 'unlock_audio',
        tone: 'warn',
        text: 'Incoming voice ready · Tap to hear audio',
        showUnlockBtn: true
      };
    }

    if (blocked) {
      return {
        code: 'blocked',
        tone: 'error',
        text: cleanStr(c.blockedShortLabel || 'Mic blocked', 36) + ' · Tap Retry Mic',
        showUnlockBtn: false
      };
    }

    if (capturing || recovering) {
      return {
        code: 'connecting_mic',
        tone: 'warn',
        text: recovering ? 'Reconnecting microphone…' : 'Starting microphone…',
        showUnlockBtn: false
      };
    }

    if (desiredLive && trackEnabled) {
      if (remoteMemberCount === 0) {
        return {
          code: 'waiting_peers',
          tone: 'waiting',
          text: speaking ? 'Mic Live · Speaking (waiting for others to join)' : 'Mic Live · Waiting for another user in room',
          showUnlockBtn: false
        };
      }
      if (connectedPeerCount > 0) {
        const peerWord = connectedPeerCount === 1 ? '1 user' : `${connectedPeerCount} users`;
        return {
          code: 'transmitting',
          tone: 'live',
          text: speaking ? `Speaking · Sending voice to ${peerWord}` : `Mic Live · Sending voice to ${peerWord}`,
          showUnlockBtn: false
        };
      }
      const waitWord = (connectingPeerCount || remoteMemberCount) === 1 ? '1 user' : `${connectingPeerCount || remoteMemberCount} users`;
      return {
        code: 'connecting_peers',
        tone: 'warn',
        text: `Mic Live · Connecting voice to ${waitWord}…`,
        showUnlockBtn: false
      };
    }

    if (!speakerOn) {
      return {
        code: 'speaker_muted',
        tone: 'muted',
        text: onMicSeat ? 'Mic Muted · Room speaker off' : 'Listener · Room speaker off',
        showUnlockBtn: false
      };
    }

    if (remoteAudioCount > 0) {
      const spkWord = remoteAudioCount === 1 ? '1 speaker' : `${remoteAudioCount} speakers`;
      return {
        code: 'listening',
        tone: 'muted',
        text: onMicSeat ? `Mic Muted · Hearing ${spkWord}` : `Listening · Hearing ${spkWord}`,
        showUnlockBtn: false
      };
    }

    if (!onMicSeat) {
      return {
        code: 'listener',
        tone: 'muted',
        text: remoteMemberCount > 0 ? 'Listening · Tap a Mic seat to talk' : 'Listening · Waiting for speakers',
        showUnlockBtn: false
      };
    }

    return {
      code: 'muted',
      tone: 'muted',
      text: remoteMemberCount > 0 ? 'Mic Muted · Tap mic to talk' : 'Mic Muted · Waiting for others or tap mic',
      showUnlockBtn: false
    };
  }

  return {
    MIC_STATES,
    RECOVERY_BACKOFF_MS,
    MAX_RECOVERY_ATTEMPTS,
    stopMediaStreamCleanly,
    registerActiveMicOwner,
    unregisterActiveMicOwner,
    releaseOtherMicOwners,
    acquireMicStreamWithFallback,
    buildPreferredMicConstraints,
    classifyMicError,
    shouldAutoRecoverMic,
    computeRecoveryDelayMs,
    computeSmoothedInputLevel,
    resolveMicUiState,
    tuneOpusSdpForSmoothVoice,
    collectVoicePeerUids,
    ensureLocalAudioTracksEnabled,
    resolveVoiceTransportStatus
  };
});
