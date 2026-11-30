import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const CoupleHomeRules = require('./couple-home-rules.js');
const RingRules = require('./ring-rules.js');

test('CoupleHomeRules: resolves active CP partner, Love score, Blessings, Days, Rings Owned, and Recent gifts', () => {
  const now = Date.now();
  const me = {
    uid: 'u_me',
    name: 'Alex',
    equippedRing: 'g_wring_diamond',
    ownedRings: ['g_wring_diamond', 'g_wring_ruby'],
    coupleBlessings: 7,
    bonds: [
      {
        type: 'couple',
        partnerUid: 'u_partner',
        partnerName: 'Aria Nova',
        partnerAvatar: 'av_g2',
        giftId: 'g_wring_diamond',
        level: 3,
        since: now - 11 * 86400000
      }
    ],
    bffState: {
      coupleRings: [
        { ringId: 'g_wring_diamond', partnerUid: 'u_partner', acquiredAt: now - 11 * 86400000, count: 1 },
        { ringId: 'g_wring_ruby', partnerUid: 'u_partner', acquiredAt: now - 5 * 86400000, count: 1 },
        { ringId: 'g_wring_summer_night', partnerUid: 'u_partner', acquiredAt: now - 86400000, count: 2 }
      ]
    }
  };

  const users = [
    me,
    { uid: 'u_partner', name: 'Aria Nova', avatar: 'av_g2', frame: 'fx_gold' }
  ];

  const giftEvents = [
    { id: 'ev1', fromUid: 'u_me', toUid: 'u_partner', giftId: 'g_wring_summer_night', giftName: 'Summer Night Ring', charm: 2400, ts: now - 3600000 },
    { id: 'ev2', fromUid: 'u_partner', toUid: 'u_me', giftId: 'g01_rose', giftName: 'Rose', charm: 20, ts: now - 7200000 },
    { id: 'ev3', fromUid: 'u_stranger', toUid: 'u_me', giftId: 'g75_ferrari', giftName: 'Ferrari', charm: 20000, ts: now - 1000 }
  ];

  const summary = CoupleHomeRules.resolveCoupleHomeSummary(
    me,
    users,
    giftEvents,
    RingRules.getAllWeddingRings(),
    now
  );

  assert.equal(summary.hasPartner, true);
  assert.equal(summary.partner.uid, 'u_partner');
  assert.equal(summary.daysTogether, 12);
  assert.equal(summary.blessings, 7);
  assert.equal(summary.ringsOwnedCount, 3);
  assert.equal(summary.totalRingsCollected, 4);
  assert.ok(summary.loveScore > 0);
  assert.ok(summary.loveLevel >= 1);
  // Only couple events (ev1, ev2), not stranger ev3
  assert.equal(summary.recentGifts.length, 2);
  assert.equal(summary.recentGifts[0].id, 'ev1');
});

test('Unlimited CP rings for the same partner all appear in Ring Box & RingRules.getUserOwnedRingIds', () => {
  const allRings = RingRules.getAllWeddingRings();
  assert.equal(allRings.length, 32, 'All 32 wedding rings must remain intact');

  const user = {
    uid: 'u_cp1',
    ownedRings: ['g_wring_diamond'],
    bffState: {
      coupleRings: [
        { ringId: 'g_wring_diamond', partnerUid: 'u_cp2', count: 1 },
        { ringId: 'g_wring_ruby', partnerUid: 'u_cp2', count: 1 },
        { ringId: 'g_wring_rainbow', partnerUid: 'u_cp2', count: 1 },
        { ringId: 'g_wring_wolf_king', partnerUid: 'u_cp2', count: 2 }
      ]
    }
  };

  const ownedIds = RingRules.getUserOwnedRingIds(user);
  assert.equal(ownedIds.length, 4);
  assert.ok(ownedIds.includes('g_wring_wolf_king'));
  assert.ok(ownedIds.includes('g_wring_rainbow'));

  const detail = CoupleHomeRules.getRingDetailStats(RingRules.getRingById('g_wring_wolf_king'));
  assert.ok(detail.charm > 0);
  assert.ok(detail.protection > 0);
  assert.ok(detail.loveBonus > 0);
  assert.ok(detail.lore.length > 20);
});

test('Message Live Presence classifies In VR (+ Enter), In Game (+ Live Watch), Online, and Offline accurately', () => {
  const now = Date.now();
  const partyRooms = [
    {
      id: 'pr_live_1',
      title: 'Midnight Study Chill',
      status: 'open',
      seats: { '1': { uid: 'u_vr_friend', name: 'Riya' } },
      members: { u_vr_friend: { uid: 'u_vr_friend', lastSeen: now - 5000 } }
    }
  ];

  const vrFriend = { uid: 'u_vr_friend', name: 'Riya', online: true, lastSeen: now - 4000, activity: { type: 'online', updatedAt: now - 4000 } };
  const vrRes = CoupleHomeRules.resolveLiveFriendPresence(vrFriend, partyRooms, now);
  assert.equal(vrRes.status, 'vr');
  assert.equal(vrRes.label, 'In VR');
  assert.equal(vrRes.actionType, 'enter_vr');
  assert.equal(vrRes.actionLabel, 'Enter');
  assert.equal(vrRes.roomId, 'pr_live_1');

  const gameFriend = {
    uid: 'u_game_friend',
    name: 'Aria Nova',
    online: true,
    lastSeen: now - 10000,
    activity: { type: 'playing', gameId: 'ludo', gameName: 'Ludo', roomCode: 'LU1234', updatedAt: now - 10000 }
  };
  const gameRes = CoupleHomeRules.resolveLiveFriendPresence(gameFriend, partyRooms, now);
  assert.equal(gameRes.status, 'game');
  assert.equal(gameRes.label, 'In Game');
  assert.equal(gameRes.subLabel, 'Ludo');
  assert.equal(gameRes.actionType, 'live_watch');
  assert.equal(gameRes.actionLabel, 'Live Watch');

  const onlineFriend = {
    uid: 'u_online_friend',
    name: 'Kai',
    online: true,
    lastSeen: now - 20000,
    activity: { type: 'online', updatedAt: now - 20000 }
  };
  const onlineRes = CoupleHomeRules.resolveLiveFriendPresence(onlineFriend, partyRooms, now);
  assert.equal(onlineRes.status, 'online');
  assert.equal(onlineRes.label, 'Online');
  assert.equal(onlineRes.actionType, null);

  const offlineFriend = {
    uid: 'u_off_friend',
    name: 'Zara',
    online: false,
    lastSeen: now - 90 * 60 * 1000
  };
  const offRes = CoupleHomeRules.resolveLiveFriendPresence(offlineFriend, partyRooms, now);
  assert.equal(offRes.status, 'offline');
  assert.equal(offRes.label, 'Offline');
  assert.equal(offRes.actionType, null);
});

test('VR Mic Off/On refresh evaluator detects ended tracks, muted hardware tracks, and suspended AudioContext', () => {
  const mkStream = (readyState: string, muted = false) => ({
    getAudioTracks: () => [{ readyState, muted }]
  });

  // 1. Ended raw track after mute/unmute -> must re-capture & rebuild pipeline
  const ended = CoupleHomeRules.evaluateMicRefreshNeed({
    rawStream: mkStream('ended'),
    processedStream: mkStream('ended'),
    audioCtxState: 'suspended',
    fromToggle: true
  });
  assert.equal(ended.needsCapture, true);
  assert.equal(ended.needsPipelineRebuild, true);
  assert.equal(ended.needsContextResume, true);
  assert.equal(ended.needsPeerTrackSync, true);

  // 2. Live raw track, dead processed track -> rebuild pipeline without re-prompting mic
  const procDead = CoupleHomeRules.evaluateMicRefreshNeed({
    rawStream: mkStream('live', false),
    processedStream: mkStream('ended', false),
    audioCtxState: 'running',
    fromToggle: true
  });
  assert.equal(procDead.needsCapture, false);
  assert.equal(procDead.needsPipelineRebuild, true);
  assert.equal(procDead.needsPeerTrackSync, true);

  // 3. Healthy live tracks on toggle -> keep capture, still sync outbound peer senders
  const healthy = CoupleHomeRules.evaluateMicRefreshNeed({
    rawStream: mkStream('live', false),
    processedStream: mkStream('live', false),
    audioCtxState: 'running',
    fromToggle: true
  });
  assert.equal(healthy.needsCapture, false);
  assert.equal(healthy.needsPipelineRebuild, false);
  assert.equal(healthy.needsContextResume, false);
  assert.equal(healthy.needsPeerTrackSync, true);
});
