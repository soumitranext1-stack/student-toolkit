import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const PartyQueueRules = require('./party-queue-rules.js');
const PartyMediaCatalog = require('./party-media-catalog.js');

const baseRoom = {
  id: 'pr_test_1',
  ownerUid: 'u_owner',
  hostUid: 'u_owner',
  activeHostUid: 'u_owner',
  isOwnedRoom: true,
  admins: ['u_admin'],
  kickedUids: ['u_kicked'],
  mode: 'normal',
  queueIndex: 0,
  queue: [
    { id: 't1', title: 'Member Song', url: 'https://cdn.test/1.mp3', addedBy: 'Alice', addedByUid: 'u_alice' },
    { id: 't2', title: 'Other Member Song', url: 'https://cdn.test/2.mp3', addedBy: 'Bob', addedByUid: 'u_bob' },
    { id: 't3', title: 'Owner Song', url: 'https://cdn.test/3.mp3', addedBy: 'Owner', addedByUid: 'u_owner' }
  ]
};

test('any non-kicked member can add songs/videos, while kicked users are blocked', () => {
  assert.equal(PartyQueueRules.canUserAddTrack(baseRoom, 'u_alice').allowed, true);
  assert.equal(PartyQueueRules.canUserAddTrack(baseRoom, 'u_bob').allowed, true);
  assert.equal(PartyQueueRules.canUserAddTrack(baseRoom, 'u_admin').allowed, true);
  assert.equal(PartyQueueRules.canUserAddTrack(baseRoom, 'u_owner').allowed, true);
  assert.equal(PartyQueueRules.canUserAddTrack(baseRoom, 'u_kicked').allowed, false);
});

test('track adder can seek their own added song/video but NOT another user track', () => {
  const aliceTrack = baseRoom.queue[0];
  const bobTrack = baseRoom.queue[1];

  // Alice added t1 -> Alice can seek t1, cannot seek Bob's t2
  assert.equal(PartyQueueRules.canUserSeekTrack(baseRoom, aliceTrack, 'u_alice').allowed, true);
  assert.equal(PartyQueueRules.canUserSeekTrack(baseRoom, bobTrack, 'u_alice').allowed, false);

  // When t1 is active (track omitted), Alice can seek active item; Bob cannot
  assert.equal(PartyQueueRules.canUserSeekTrack(baseRoom, null, 'u_alice').allowed, true);
  assert.equal(PartyQueueRules.canUserSeekTrack(baseRoom, null, 'u_bob').allowed, false);

  // Owner and Admin can seek any track
  assert.equal(PartyQueueRules.canUserSeekTrack(baseRoom, aliceTrack, 'u_owner').allowed, true);
  assert.equal(PartyQueueRules.canUserSeekTrack(baseRoom, bobTrack, 'u_admin').allowed, true);
});

test('only Room Owner or Admin can play/pause, skip, reorder, or remove another user track', () => {
  const aliceTrack = baseRoom.queue[0];
  const bobTrack = baseRoom.queue[1];

  // Play / Pause / Skip / Reorder / Clear -> strictly Owner or Admin
  for (const act of ['play', 'pause', 'skip', 'reorder', 'clear']) {
    assert.equal(PartyQueueRules.canUserControlRoomPlayback(baseRoom, 'u_owner', act).allowed, true);
    assert.equal(PartyQueueRules.canUserControlRoomPlayback(baseRoom, 'u_admin', act).allowed, true);
    assert.equal(PartyQueueRules.canUserControlRoomPlayback(baseRoom, 'u_alice', act).allowed, false);
    assert.equal(PartyQueueRules.canUserControlRoomPlayback(baseRoom, 'u_bob', act).allowed, false);
  }

  // Remove: Alice can remove her own track, CANNOT remove Bob's track; Owner/Admin can remove any
  assert.equal(PartyQueueRules.canUserRemoveTrack(baseRoom, aliceTrack, 'u_alice').allowed, true);
  assert.equal(PartyQueueRules.canUserRemoveTrack(baseRoom, bobTrack, 'u_alice').allowed, false);
  assert.equal(PartyQueueRules.canUserRemoveTrack(baseRoom, bobTrack, 'u_owner').allowed, true);
  assert.equal(PartyQueueRules.canUserRemoveTrack(baseRoom, aliceTrack, 'u_admin').allowed, true);
});

test('getTrackPermissions summarizes full permission matrix accurately', () => {
  const aliceOnOwn = PartyQueueRules.getTrackPermissions(baseRoom, baseRoom.queue[0], 'u_alice');
  assert.equal(aliceOnOwn.canAdd, true);
  assert.equal(aliceOnOwn.canSeek, true);
  assert.equal(aliceOnOwn.canRemove, true);
  assert.equal(aliceOnOwn.canPlay, false);
  assert.equal(aliceOnOwn.canSkip, false);
  assert.equal(aliceOnOwn.canReorder, false);

  const aliceOnBob = PartyQueueRules.getTrackPermissions(baseRoom, baseRoom.queue[1], 'u_alice');
  assert.equal(aliceOnBob.canSeek, false);
  assert.equal(aliceOnBob.canRemove, false);
  assert.equal(aliceOnBob.canPlay, false);

  const adminOnBob = PartyQueueRules.getTrackPermissions(baseRoom, baseRoom.queue[1], 'u_admin');
  assert.equal(adminOnBob.canSeek, true);
  assert.equal(adminOnBob.canRemove, true);
  assert.equal(adminOnBob.canPlay, true);
  assert.equal(adminOnBob.canSkip, true);
  assert.equal(adminOnBob.canReorder, true);
});

test('reorderQueueList preserves active queueIndex pointing at the same track', () => {
  const list = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  // Active track is index 1 ('b'). Move index 2 ('c') up to index 0.
  const r1 = PartyQueueRules.reorderQueueList(list, 1, 2, 0);
  assert.equal(r1.ok, true);
  assert.deepEqual(r1.queue.map((x: { id: string }) => x.id), ['c', 'a', 'b']);
  assert.equal(r1.queueIndex, 2);
  assert.equal(r1.queue[r1.queueIndex].id, 'b');

  // Move active track itself from 2 to 0
  const r2 = PartyQueueRules.reorderQueueList(r1.queue, r1.queueIndex, 2, 0);
  assert.equal(r2.ok, true);
  assert.equal(r2.queueIndex, 0);
  assert.equal(r2.queue[r2.queueIndex].id, 'b');
});

test('PartyMediaCatalog.enqueueTrack preserves addedByUid and respects allowAutoStart for non-moderators', () => {
  const emptyRm = { queue: [], musicQueue: [], queueIndex: 0, musicQueueIndex: 0 };
  const memberRes = PartyMediaCatalog.enqueueTrack(
    emptyRm,
    { id: 's1', title: 'Member Song', url: 'https://cdn.test/m.mp3', addedBy: 'Alice', addedByUid: 'u_alice' },
    { playNow: false, allowAutoStart: false, addedBy: 'Alice', addedByUid: 'u_alice' }
  );
  assert.equal(memberRes.ok, true);
  assert.equal(memberRes.startedNow, false);
  assert.equal(memberRes.track.addedByUid, 'u_alice');

  const ownerRes = PartyMediaCatalog.enqueueTrack(
    emptyRm,
    { id: 's2', title: 'Owner Song', url: 'https://cdn.test/o.mp3', addedBy: 'Owner', addedByUid: 'u_owner' },
    { playNow: true, allowAutoStart: true, addedBy: 'Owner', addedByUid: 'u_owner' }
  );
  assert.equal(ownerRes.ok, true);
  assert.equal(ownerRes.startedNow, true);
  assert.equal(ownerRes.track.addedByUid, 'u_owner');
});
