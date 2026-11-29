import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const FxFrameEngine = require('./fx-frames.js');

test('Signature animated frames exist and Store excludes rank/game exclusives', () => {
  const required = [
    ['fx_queens_wings', "Queen's Wings"],
    ['fx_fire_blaze', 'Fire'],
    ['fx_crescent_phoenix', 'Crescent Phoenix'],
    ['fx_swan_lake', 'Swan Lake'],
    ['fx_knight_love', 'Knight of Love'],
    ['fx_moonlight_sentinel', 'Moonlight Sentinel']
  ];
  for (const [id, name] of required) {
    const item = FxFrameEngine.FX_MAP[id];
    assert.ok(item, `Expected signature frame ${id} in FX_MAP`);
    assert.equal(item.name, name);
    assert.equal(FxFrameEngine.isFxFrame(id), true);
  }
  assert.ok(FxFrameEngine.FX_FRAMES.length >= 34, 'Should preserve all existing frames plus new signature frames');
  assert.equal(FxFrameEngine.isRankExclusiveKey('frame:fx_top1'), true);
  assert.equal(FxFrameEngine.isRankExclusiveKey('frame:fx_queens_wings'), false);
});

test('Every FX and classic frame has a tailored non-static motion profile', () => {
  const validMotionIds = new Set(['flame', 'wings', 'royal', 'cosmic']);
  for (const f of FxFrameEngine.FX_FRAMES) {
    const mp = FxFrameEngine.getFrameMotionProfile(f.id);
    assert.ok(validMotionIds.has(mp.primary), `Invalid motion profile for ${f.id}: ${mp.primary}`);
    assert.ok(mp.classes.includes(`motion-${mp.primary}`), `Missing motion class for ${f.id}`);
    assert.ok(mp.label.length > 3, `Missing motion label for ${f.id}`);
  }
  // Verify distinct theme-matched motion styles requested by user
  assert.equal(FxFrameEngine.getFrameMotionProfile('fx_fire_blaze').primary, 'flame');
  assert.equal(FxFrameEngine.getFrameMotionProfile('fx_crescent_phoenix').primary, 'flame');
  assert.ok(FxFrameEngine.getFrameMotionProfile('fx_crescent_phoenix').classes.includes('motion-wings'));
  assert.equal(FxFrameEngine.getFrameMotionProfile('fx_queens_wings').primary, 'wings');
  assert.equal(FxFrameEngine.getFrameMotionProfile('fx_swan_lake').primary, 'wings');
  assert.equal(FxFrameEngine.getFrameMotionProfile('fx_knight_love').primary, 'royal');
  assert.equal(FxFrameEngine.getFrameMotionProfile('fx_moonlight_sentinel').primary, 'royal');

  // Verify classic SVG frames also have motion profiles
  for (const cl of ['flame', 'wings', 'crown', 'star', 'neon', 'ice', 'rainbow', 'dev']) {
    const mp = FxFrameEngine.getFrameMotionProfile(cl);
    assert.ok(validMotionIds.has(mp.primary), `Classic frame ${cl} should be animated`);
  }
});

test('fxFrameHtml emits motion classes, SVG emblems, and preserves emblems in compact/lite sizes', () => {
  const htmlQueen = FxFrameEngine.fxFrameHtml('fx_queens_wings', 112);
  assert.ok(htmlQueen.includes('fx-queens-wings'));
  assert.ok(htmlQueen.includes('motion-wings'));
  assert.ok(htmlQueen.includes('wg-queen'));
  assert.ok(htmlQueen.includes('bd cr'));

  const htmlFire = FxFrameEngine.fxFrameHtml('fx_fire_blaze', 48);
  assert.ok(htmlFire.includes('motion-flame'));
  assert.ok(htmlFire.includes('fl-crest'));
  assert.equal(htmlFire.includes(' lite'), false);

  const htmlSmallSwan = FxFrameEngine.fxFrameHtml('fx_swan_lake', 36);
  assert.ok(htmlSmallSwan.includes(' lite'));
  assert.ok(htmlSmallSwan.includes('wg-swan'), 'Small avatars still keep swan wings markup');
  assert.ok(htmlSmallSwan.includes('motion-wings'));
});

test('syncFrameToRooms syncs equipped frame across seats/members/owner without touching other users', () => {
  const rooms = [
    {
      id: 'rm_owned',
      isOwnedRoom: true,
      ownerUid: 'u_owner',
      ownerFrame: 'fx_gold',
      seats: {
        '0': { uid: 'u_owner', name: 'Owner', frame: 'fx_gold' },
        '1': { uid: 'u_guest', name: 'Guest', frame: 'fx_fire_blaze' }
      },
      members: {
        u_owner: { uid: 'u_owner', frame: 'fx_gold' },
        u_guest: { uid: 'u_guest', frame: 'fx_fire_blaze' }
      }
    }
  ];

  // Guest equips Swan Lake -> only guest changes; owner stays untouched
  const touchedGuest = FxFrameEngine.syncFrameToRooms(rooms, 'u_guest', 'fx_swan_lake');
  assert.equal(touchedGuest, 1);
  assert.equal(rooms[0].seats['1'].frame, 'fx_swan_lake');
  assert.equal(rooms[0].members.u_guest.frame, 'fx_swan_lake');
  assert.equal(rooms[0].ownerUid, 'u_owner');
  assert.equal(rooms[0].ownerFrame, 'fx_gold');
  assert.equal(rooms[0].seats['0'].frame, 'fx_gold');

  // Owner equips Queen's Wings -> owner seat + ownerFrame + member update; guest stays untouched
  const touchedOwner = FxFrameEngine.syncFrameToRooms(rooms, 'u_owner', 'fx_queens_wings');
  assert.equal(touchedOwner, 1);
  assert.equal(rooms[0].ownerFrame, 'fx_queens_wings');
  assert.equal(rooms[0].seats['0'].frame, 'fx_queens_wings');
  assert.equal(rooms[0].members.u_owner.frame, 'fx_queens_wings');
  assert.equal(rooms[0].seats['1'].frame, 'fx_swan_lake');
});
