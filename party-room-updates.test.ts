import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const PRR = require('./party-room-rules.js');
const PRE = require('./party-room-extras-rules.js');

test('extractUserProfileBadges extracts CP and Bestie relationship tags with priority', () => {
  const userWithBoth = {
    uid: 'u1',
    name: 'Aarav',
    vipTier: 3,
    clanTag: 'PRO',
    bonds: [
      { type: 'couple', partnerUid: 'u2', partnerName: 'Maya', level: 4 },
      { type: 'bestie', partnerUid: 'u3', partnerName: 'Rohan', level: 2 }
    ]
  };
  const badges = PRR.extractUserProfileBadges(userWithBoth, { rankBadge: { badge: '👑 #1' } });
  const ids = badges.map((b: any) => b.id);
  assert.ok(ids.includes('cp'), 'Expected CP badge to be present');
  assert.ok(ids.includes('bestie'), 'Expected Bestie badge to be present');
  assert.equal(badges.find((b: any) => b.id === 'cp').tone, 'cp');
  assert.equal(badges.find((b: any) => b.id === 'bestie').tone, 'bestie');
  assert.match(badges.find((b: any) => b.id === 'cp').title, /Maya/);
  assert.match(badges.find((b: any) => b.id === 'bestie').title, /Rohan/);
  assert.ok(badges.length <= 3);
});

test('extractUserProfileBadges recognizes Bestie from bffState.extraSlots and compact snapshots', () => {
  const fromBffSlot = {
    uid: 'u4',
    bffState: {
      extraSlots: [{ slotIndex: 0, partnerUid: 'u5', partnerName: 'Zara', label: 'Soulmate' }]
    }
  };
  const b1 = PRR.extractUserProfileBadges(fromBffSlot);
  assert.ok(b1.some((b: any) => b.id === 'bestie' && b.tone === 'bestie'));

  const fromSeatSnap = {
    uid: 'u6',
    name: 'Kabir',
    hasCp: true,
    cpPartnerName: 'Ananya',
    hasBestie: false
  };
  const resolved = PRR.resolveSeatProfileAppearance(fromSeatSnap, { usersList: [] });
  assert.ok(resolved.badges.some((b: any) => b.id === 'cp'));
});

test('extractUserProfileBadges preserves original ordering and 2-badge limit when user has no bonds', () => {
  const plain = { uid: 'u7', vipTier: 2, clanTag: 'ACE', tags: ['Pro', 'Fast'] };
  const badges = PRR.extractUserProfileBadges(plain, { rankBadge: { badge: '👑 #1' } });
  assert.equal(badges.length, 2);
  assert.equal(badges[0].id, 'lb_rank');
  assert.equal(badges[1].id, 'vip');
});

test('Owner Side Extra Seat (Seat 9) permissions and sanitization work cleanly when toggled ON and OFF', () => {
  const roomOff = {
    id: 'r1',
    hostUid: 'owner_1',
    activeHostUid: 'owner_1',
    ownerSideSeat: false,
    lockedSeats: [],
    seats: {
      '0': { uid: 'owner_1', name: 'Owner' },
      '9': { uid: 'guest_1', name: 'Guest' }
    }
  };
  assert.equal(PRR.OWNER_SIDE_SEAT_IDX, 9);
  assert.equal(PRR.isMicEligibleSeat(9, roomOff), false);
  assert.equal(PRR.canUserTakeSeat(roomOff, 'guest_1', 9).allowed, false);

  const sanitizedOff = PRR.sanitizeRoomSeats(roomOff.seats, 'owner_1', { ownerSideSeat: false });
  assert.equal(sanitizedOff['9'], undefined, 'Seat 9 must be removed when ownerSideSeat is OFF');
  assert.equal(sanitizedOff['0'].uid, 'owner_1');

  const roomOn = {
    ...roomOff,
    ownerSideSeat: true
  };
  assert.equal(PRR.isMicEligibleSeat(9, roomOn), true);
  assert.equal(PRR.canUserTakeSeat(roomOn, 'guest_1', 9).allowed, true, 'Guest should be able to sit in Seat 9 when ON');
  assert.equal(PRR.canUserTakeSeat(roomOn, 'owner_1', 9).allowed, false, 'Room Owner stays strictly in Seat 0');

  const sanitizedOn = PRR.sanitizeRoomSeats(roomOn.seats, 'owner_1', { ownerSideSeat: true });
  assert.equal(sanitizedOn['9'].uid, 'guest_1', 'Seat 9 occupant preserved when ownerSideSeat is ON');
});

test('normalizeRoomSettings and getSeatTapActions support Owner Side Extra Seat cleanly', () => {
  const normOn = PRE.normalizeRoomSettings({ ownerSideSeat: true });
  const normOff = PRE.normalizeRoomSettings({});
  assert.equal(normOn.ownerSideSeat, true);
  assert.equal(normOff.ownerSideSeat, false);

  const roomOn = {
    id: 'r2',
    hostUid: 'owner_1',
    activeHostUid: 'owner_1',
    ownerSideSeat: true,
    lockedSeats: [],
    seats: {
      '0': { uid: 'owner_1', name: 'Owner' }
    }
  };
  const emptyGuestPlan = PRE.getSeatTapActions(roomOn, 'guest_2', 9);
  const sitAct = emptyGuestPlan.actions.find((a: any) => a.id === 'sit');
  assert.ok(sitAct && sitAct.allowed, 'Guest can sit on open Seat 9 when enabled');

  const occupiedRoom = {
    ...roomOn,
    seats: {
      ...roomOn.seats,
      '9': { uid: 'guest_2', name: 'Guest 2', muted: false }
    }
  };
  const selfOccupiedPlan = PRE.getSeatTapActions(occupiedRoom, 'guest_2', 9);
  const muteAct = selfOccupiedPlan.actions.find((a: any) => a.id === 'toggle_mute');
  const leaveAct = selfOccupiedPlan.actions.find((a: any) => a.id === 'leave_seat');
  assert.ok(muteAct && muteAct.allowed, 'Occupant on Seat 9 can mute/unmute mic');
  assert.ok(leaveAct && leaveAct.allowed, 'Occupant on Seat 9 can leave seat');

  const disabledPlan = PRE.getSeatTapActions({ ...roomOn, ownerSideSeat: false }, 'guest_2', 9);
  const disabledSit = disabledPlan.actions.find((a: any) => a.id === 'sit');
  assert.ok(disabledSit && !disabledSit.allowed, 'Guest cannot sit on Seat 9 when disabled');
});
