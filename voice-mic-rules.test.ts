import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const VoiceMicRules = require('./voice-mic-rules.js');

function makeFakeStream(id = 's1', readyState = 'live') {
  const track = {
    id: `${id}_t0`,
    kind: 'audio',
    readyState,
    enabled: true,
    muted: false,
    onended: () => {},
    onmute: () => {},
    onunmute: () => {},
    stoppedCount: 0,
    stop() {
      this.stoppedCount++;
      this.readyState = 'ended';
    }
  };
  return {
    id,
    track,
    getTracks: () => [track],
    getAudioTracks: () => [track]
  };
}

test('stopMediaStreamCleanly stops live tracks, disables them, and detaches lifecycle handlers', () => {
  const s = makeFakeStream('old');
  const stoppedLive = VoiceMicRules.stopMediaStreamCleanly(s);
  assert.equal(stoppedLive, true);
  assert.equal(s.track.readyState, 'ended');
  assert.equal(s.track.enabled, false);
  assert.equal(s.track.stoppedCount, 1);
  assert.equal(s.track.onended, null);
  assert.equal(s.track.onmute, null);
  assert.equal(s.track.onunmute, null);

  // Calling again on already-ended stream returns false cleanly
  assert.equal(VoiceMicRules.stopMediaStreamCleanly(s), false);
});

test('acquireMicStreamWithFallback stops old streams & other registered owners before starting a new stream', async () => {
  const events: string[] = [];
  const otherStream = makeFakeStream('jackaroo_old');
  const localOld = makeFakeStream('party_old');

  VoiceMicRules.registerActiveMicOwner('test_other_owner', () => {
    events.push('release_other');
    return VoiceMicRules.stopMediaStreamCleanly(otherStream);
  });

  try {
    const res = await VoiceMicRules.acquireMicStreamWithFallback({
      ownerId: 'test_party',
      releaseDelayMs: 0,
      busyRetryDelayMs: 0,
      beforeAcquire: () => {
        events.push('stop_local_old');
        return VoiceMicRules.stopMediaStreamCleanly(localOld);
      },
      getUserMedia: async () => {
        events.push('getUserMedia');
        assert.equal(otherStream.track.readyState, 'ended', 'Other owner stream must be stopped before getUserMedia');
        assert.equal(localOld.track.readyState, 'ended', 'Local old stream must be stopped before getUserMedia');
        return makeFakeStream('fresh');
      }
    });

    assert.equal(res.ok, true);
    assert.equal(res.stream.id, 'fresh');
    assert.deepEqual(events, ['release_other', 'stop_local_old', 'getUserMedia']);
  } finally {
    VoiceMicRules.unregisterActiveMicOwner('test_other_owner');
  }
});

test('acquireMicStreamWithFallback falls back cleanly through constraints on NotReadableError and AbortError', async () => {
  const tried: unknown[] = [];
  const res = await VoiceMicRules.acquireMicStreamWithFallback({
    deviceId: 'usb-mic-1',
    hqAudio: true,
    releaseDelayMs: 0,
    busyRetryDelayMs: 0,
    getUserMedia: async (constraints: unknown) => {
      tried.push(constraints);
      if (tried.length === 1) {
        const err = new Error('Device busy');
        err.name = 'NotReadableError';
        throw err;
      }
      if (tried.length === 2) {
        const err = new Error('Startup aborted');
        err.name = 'AbortError';
        throw err;
      }
      return makeFakeStream('recovered_default');
    }
  });

  assert.equal(res.ok, true);
  assert.equal(res.stream.id, 'recovered_default');
  assert.equal(tried.length, 3);
  assert.equal(res.attemptIndex, 2);
});

test('acquireMicStreamWithFallback fails fast on NotAllowedError without looping all fallback tiers', async () => {
  let calls = 0;
  const res = await VoiceMicRules.acquireMicStreamWithFallback({
    releaseDelayMs: 0,
    busyRetryDelayMs: 0,
    getUserMedia: async () => {
      calls++;
      const err = new Error('Permission denied');
      err.name = 'NotAllowedError';
      throw err;
    }
  });

  assert.equal(res.ok, false);
  assert.equal(calls, 1);
  assert.equal(res.classified.code, 'permission_denied');
  assert.equal(res.classified.blocked, true);
  assert.equal(res.classified.autoRetryable, false);
  assert.equal(res.classified.shortLabel, 'Blocked');
});

test('acquireMicStreamWithFallback stops captured stream immediately if cancelled while pending', async () => {
  let cancelled = false;
  const pendingStream = makeFakeStream('orphan');

  const res = await VoiceMicRules.acquireMicStreamWithFallback({
    releaseDelayMs: 0,
    busyRetryDelayMs: 0,
    isCancelled: () => cancelled,
    getUserMedia: async () => {
      cancelled = true;
      return pendingStream;
    }
  });

  assert.equal(res.ok, false);
  assert.equal(res.cancelled, true);
  assert.equal(pendingStream.track.readyState, 'ended', 'Orphan stream must be stopped immediately');
});

test('classifyMicError classifies NotAllowedError, NotReadableError, and AbortError distinctly', () => {
  const denied = VoiceMicRules.classifyMicError({ name: 'NotAllowedError' });
  assert.equal(denied.code, 'permission_denied');
  assert.equal(denied.autoRetryable, false);
  assert.equal(denied.shortLabel, 'Blocked');

  const busy = VoiceMicRules.classifyMicError({ name: 'NotReadableError' });
  assert.equal(busy.code, 'device_busy');
  assert.equal(busy.autoRetryable, true);
  assert.equal(busy.fallbackToDefaultDevice, true);
  assert.equal(busy.shortLabel, 'Blocked');

  const aborted = VoiceMicRules.classifyMicError({ name: 'AbortError' });
  assert.equal(aborted.code, 'mic_aborted');
  assert.equal(aborted.autoRetryable, true);
  assert.equal(aborted.fallbackToDefaultDevice, true);
  assert.equal(aborted.shortLabel, 'Blocked');
});

test('shouldAutoRecoverMic recovers on ended track and devicechange (default change or removed device)', () => {
  const ended = VoiceMicRules.shouldAutoRecoverMic({
    desiredLive: true,
    rawTrackState: 'ended',
    trigger: 'track_ended',
    recoveryAttempts: 0
  });
  assert.equal(ended.recover, true);
  assert.equal(ended.needsCapture, true);

  const defaultSwitched = VoiceMicRules.shouldAutoRecoverMic({
    desiredLive: true,
    rawTrackState: 'live',
    trigger: 'devicechange',
    defaultDeviceChanged: true,
    recoveryAttempts: 0
  });
  assert.equal(defaultSwitched.recover, true);
  assert.equal(defaultSwitched.needsCapture, true);

  const activeRemoved = VoiceMicRules.shouldAutoRecoverMic({
    desiredLive: true,
    rawTrackState: 'live',
    trigger: 'devicechange',
    activeTrackDeviceRemoved: true,
    recoveryAttempts: 0
  });
  assert.equal(activeRemoved.recover, true);
  assert.equal(activeRemoved.needsCapture, true);

  const unchanged = VoiceMicRules.shouldAutoRecoverMic({
    desiredLive: true,
    rawTrackState: 'live',
    trigger: 'devicechange',
    selectedDeviceRemoved: false,
    activeTrackDeviceRemoved: false,
    defaultDeviceChanged: false,
    recoveryAttempts: 0
  });
  assert.equal(unchanged.recover, false);

  const denied = VoiceMicRules.shouldAutoRecoverMic({
    desiredLive: true,
    blockedCode: 'permission_denied',
    rawTrackState: 'ended',
    recoveryAttempts: 0
  });
  assert.equal(denied.recover, false);
});

test('resolveMicUiState exposes Ready, Speaking, Muted, Reconnecting, and Blocked synced with track state', () => {
  const ready = VoiceMicRules.resolveMicUiState({
    onMicSeat: true,
    desiredLive: true,
    rawTrackState: 'live',
    rawTrackEnabled: true,
    speaking: false
  });
  assert.equal(ready.state, 'live');
  assert.equal(ready.label, 'Ready');
  assert.equal(ready.showMeter, true);

  const speaking = VoiceMicRules.resolveMicUiState({
    onMicSeat: true,
    desiredLive: true,
    rawTrackState: 'live',
    rawTrackEnabled: true,
    speaking: true,
    level01: 0.72
  });
  assert.equal(speaking.state, 'live');
  assert.equal(speaking.label, 'Speaking');

  const mutedByTrack = VoiceMicRules.resolveMicUiState({
    onMicSeat: true,
    desiredLive: true,
    rawTrackState: 'live',
    rawTrackEnabled: false
  });
  assert.equal(mutedByTrack.state, 'muted');
  assert.equal(mutedByTrack.label, 'Muted');

  const reconnecting = VoiceMicRules.resolveMicUiState({
    onMicSeat: true,
    desiredLive: true,
    recovering: true,
    blocked: true // recovering must take precedence over stale blocked flag
  });
  assert.equal(reconnecting.state, 'reconnecting');
  assert.equal(reconnecting.label, 'Reconnecting');

  const blocked = VoiceMicRules.resolveMicUiState({
    onMicSeat: true,
    desiredLive: false,
    blocked: true,
    blockedShortLabel: 'Blocked',
    blockedMessage: 'Mic permission blocked'
  });
  assert.equal(blocked.state, 'blocked');
  assert.equal(blocked.label, 'Blocked');
  assert.equal(blocked.showRetry, true);
  assert.equal(blocked.showDismiss, true);
});

test('collectVoicePeerUids includes listeners, muted seats, and speakers while excluding self, bots, and kicked users', () => {
  const now = Date.now();
  const room = {
    seats: {
      '0': { uid: 'u_me', muted: false, lastSeen: now },
      '1': { uid: 'u_muted_mic', muted: true, lastSeen: now },
      '4': { uid: 'u_seat_listener', muted: true, lastSeen: now }
    },
    members: {
      u_me: { uid: 'u_me', lastSeen: now },
      u_audience: { uid: 'u_audience', lastSeen: now },
      u_kicked: { uid: 'u_kicked', lastSeen: now },
      bot_1: { uid: 'bot_1', lastSeen: now },
      u_stale: { uid: 'u_stale', lastSeen: now - 400000 }
    },
    kickedUids: ['u_kicked']
  };
  const peers = VoiceMicRules.collectVoicePeerUids(room, 'u_me', { nowMs: now, staleMs: 180000 });
  assert.deepEqual(peers.sort(), ['u_audience', 'u_muted_mic', 'u_seat_listener']);
});

test('ensureLocalAudioTracksEnabled enforces track.enabled === true on live tracks', () => {
  const t1 = { kind: 'audio', readyState: 'live', enabled: false };
  const t2 = { kind: 'audio', readyState: 'ended', enabled: false };
  const stream = { getAudioTracks: () => [t1, t2] };
  const resOn = VoiceMicRules.ensureLocalAudioTracksEnabled(stream, true);
  assert.equal(resOn.ok, true);
  assert.equal(resOn.liveCount, 1);
  assert.equal(resOn.enabledCount, 1);
  assert.equal(t1.enabled, true);

  const resOff = VoiceMicRules.ensureLocalAudioTracksEnabled(stream, false);
  assert.equal(resOff.ok, true);
  assert.equal(t1.enabled, false);
});

test('resolveVoiceTransportStatus distinguishes live transmitting, waiting for peers, muted, and autoplay unlock', () => {
  const liveSending = VoiceMicRules.resolveVoiceTransportStatus({
    onMicSeat: true,
    desiredLive: true,
    trackEnabled: true,
    remoteMemberCount: 2,
    connectedPeerCount: 2,
    speaking: false
  });
  assert.equal(liveSending.code, 'transmitting');
  assert.equal(liveSending.tone, 'live');
  assert.match(liveSending.text, /Sending voice to 2 users/i);

  const waiting = VoiceMicRules.resolveVoiceTransportStatus({
    onMicSeat: true,
    desiredLive: true,
    trackEnabled: true,
    remoteMemberCount: 0,
    connectedPeerCount: 0
  });
  assert.equal(waiting.code, 'waiting_peers');
  assert.match(waiting.text, /Waiting for another user/i);

  const muted = VoiceMicRules.resolveVoiceTransportStatus({
    onMicSeat: true,
    desiredLive: false,
    trackEnabled: false,
    remoteMemberCount: 1
  });
  assert.equal(muted.code, 'muted');
  assert.match(muted.text, /Mic Muted/i);

  const unlock = VoiceMicRules.resolveVoiceTransportStatus({
    onMicSeat: false,
    desiredLive: false,
    speakerOn: true,
    autoplayBlockedCount: 1
  });
  assert.equal(unlock.code, 'unlock_audio');
  assert.equal(unlock.showUnlockBtn, true);
});
