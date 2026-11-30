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

  /**
   * Build tiered getUserMedia audio constraints with echoCancellation,
   * noiseSuppression, and autoGainControl enabled by default, plus optional
   * deviceId targeting and graceful fallback tiers.
   */
  function buildPreferredMicConstraints(opts) {
    const o = opts && typeof opts === 'object' ? opts : {};
    const hq = Boolean(o.hqAudio);
    const deviceId = cleanStr(o.deviceId || '', 128);
    const useExactDevice = Boolean(deviceId && deviceId !== 'default');

    const baseProcessing = {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true
    };

    const primaryAudio = {
      echoCancellation: { ideal: true },
      noiseSuppression: { ideal: true },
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
    // so OverconstrainedError / unplugged headset falls back cleanly without losing audio processing
    if (useExactDevice) {
      attempts.push({
        audio: { ...baseProcessing },
        video: false
      });
    }

    attempts.push({ audio: true, video: false });

    return {
      hq,
      deviceId: useExactDevice ? deviceId : 'default',
      primary: attempts[0],
      safe: attempts[1],
      basic: attempts[attempts.length - 1],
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
        fallbackToDefaultDevice: false,
        shortLabel: 'Mic Blocked',
        message: 'Microphone permission blocked. Allow mic access in browser settings, then tap Retry.'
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
        fallbackToDefaultDevice: true,
        shortLabel: 'No Mic Found',
        message: 'No microphone detected. Connect a mic or headset, then tap Retry.'
      };
    }

    if (
      lcName === 'notreadableerror' ||
      lcName === 'trackstarterror' ||
      lcName === 'aborterror'
    ) {
      return {
        code: 'device_busy',
        blocked: true,
        retryable: true,
        fallbackToDefaultDevice: true,
        shortLabel: 'Mic Busy',
        message: 'Microphone is in use by another app or failed to start. Tap Retry.'
      };
    }

    if (lcName === 'overconstrainederror' || lcName === 'constraintnotsatisfiederror') {
      return {
        code: 'device_unavailable',
        blocked: false,
        retryable: true,
        fallbackToDefaultDevice: true,
        shortLabel: 'Switching Mic',
        message: 'Selected microphone unavailable — switching to default microphone.'
      };
    }

    if (lcName === 'unsupported' || lcMsg.includes('unavailable')) {
      return {
        code: 'unsupported',
        blocked: true,
        retryable: false,
        fallbackToDefaultDevice: false,
        shortLabel: 'Mic Unavailable',
        message: 'Browser does not support live microphone access on this connection.'
      };
    }

    return {
      code: 'mic_error',
      blocked: true,
      retryable: true,
      fallbackToDefaultDevice: false,
      shortLabel: 'Mic Error',
      message: rawMsg || 'Could not start microphone. Tap Retry to reconnect.'
    };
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
      return { recover: true, reason: 'device_changed', needsCapture: Boolean(c.selectedDeviceRemoved || trackMuted) };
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
   */
  function resolveMicUiState(input) {
    const s = input && typeof input === 'object' ? input : {};
    const onMicSeat = Boolean(s.onMicSeat);
    const desiredLive = Boolean(s.desiredLive);
    const capturing = Boolean(s.capturing);
    const recovering = Boolean(s.recovering);
    const blocked = Boolean(s.blocked);
    const blockedShortLabel = cleanStr(s.blockedShortLabel || 'Mic Blocked', 28);
    const blockedMessage = cleanStr(s.blockedMessage || '', 160);
    const speaking = Boolean(s.speaking);
    const level01 = clamp01(s.level01);
    const deviceLabel = cleanStr(s.deviceLabel || '', 36);
    const rawTrackState = cleanStr(s.rawTrackState || 'none', 20).toLowerCase();
    const rawTrackMuted = Boolean(s.rawTrackMuted);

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
        speaking: false,
        level01: 0,
        deviceLabel: ''
      };
    }

    if (blocked) {
      return {
        state: MIC_STATES.BLOCKED,
        label: blockedShortLabel || 'Mic Blocked',
        subLabel: blockedMessage || 'Allow microphone access and tap Retry',
        icon: '⚠️',
        dockClass: 'blocked',
        ariaLabel: `${blockedShortLabel || 'Microphone blocked'} — tap to retry`,
        showMeter: false,
        showRetry: true,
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
        speaking: false,
        level01: 0,
        deviceLabel
      };
    }

    if (recovering) {
      return {
        state: MIC_STATES.RECONNECTING,
        label: 'Reconnecting…',
        subLabel: 'Restoring microphone stream cleanly',
        icon: '🔄',
        dockClass: 'reconnecting',
        ariaLabel: 'Reconnecting microphone',
        showMeter: false,
        showRetry: false,
        speaking: false,
        level01: 0,
        deviceLabel
      };
    }

    if (capturing || (rawTrackState !== 'live' && !s.hardwareUnavailableFallback)) {
      return {
        state: MIC_STATES.CONNECTING,
        label: 'Connecting…',
        subLabel: 'Starting voice processing',
        icon: '🎙️',
        dockClass: 'connecting',
        ariaLabel: 'Connecting microphone',
        showMeter: false,
        showRetry: false,
        speaking: false,
        level01: 0,
        deviceLabel
      };
    }

    if (rawTrackMuted) {
      return {
        state: MIC_STATES.RECONNECTING,
        label: 'Mic Paused',
        subLabel: 'Waiting for audio input device…',
        icon: '🔄',
        dockClass: 'reconnecting',
        ariaLabel: 'Microphone hardware paused — recovering',
        showMeter: false,
        showRetry: true,
        speaking: false,
        level01: 0,
        deviceLabel
      };
    }

    return {
      state: MIC_STATES.LIVE,
      label: speaking ? 'Speaking' : 'Mic Live',
      subLabel: deviceLabel || 'Echo & Noise Cancel ON',
      icon: '🎙️',
      dockClass: speaking ? 'live speaking' : 'live',
      ariaLabel: speaking ? 'Microphone live — voice detected, tap to mute' : 'Microphone live — tap to mute',
      showMeter: true,
      showRetry: false,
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

  return {
    MIC_STATES,
    RECOVERY_BACKOFF_MS,
    MAX_RECOVERY_ATTEMPTS,
    buildPreferredMicConstraints,
    classifyMicError,
    shouldAutoRecoverMic,
    computeRecoveryDelayMs,
    computeSmoothedInputLevel,
    resolveMicUiState,
    tuneOpusSdpForSmoothVoice
  };
});
