import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const CharmRules = require('./charm-rules.js');

test('CHARM_TIERS has 21 strictly ascending milestones from 1,000 to 360m', () => {
  assert.equal(CharmRules.CHARM_TIERS.length, 21);
  assert.equal(CharmRules.CHARM_TIERS[0].threshold, 1000);
  assert.equal(CharmRules.CHARM_TIERS[0].label, '1,000');
  assert.equal(CharmRules.CHARM_TIERS[20].threshold, 360000000);
  assert.equal(CharmRules.CHARM_TIERS[20].label, '360m');

  for (let i = 1; i < CharmRules.CHARM_TIERS.length; i++) {
    assert.ok(
      CharmRules.CHARM_TIERS[i].threshold > CharmRules.CHARM_TIERS[i - 1].threshold,
      `Tier ${i + 1} must be strictly higher than Tier ${i}`
    );
    assert.equal(CharmRules.CHARM_TIERS[i].level, i + 1);
  }
});

test('resolveCharmStatus matches exact WePlay reference calculation (54895 -> Lv.4 Diamond, need 25105 for Lv.5)', () => {
  const st = CharmRules.resolveCharmStatus(54895);
  assert.equal(st.charm, 54895);
  assert.equal(st.level, 4);
  assert.equal(st.currentTier.family, 'diamond');
  assert.equal(st.nextTier.level, 5);
  assert.equal(st.nextTier.threshold, 80000);
  assert.equal(st.neededForNext, 25105);
  assert.equal(st.isMax, false);
  assert.ok(st.progressPct > 49 && st.progressPct < 50);
});

test('resolveCharmStatus handles below-first-tier players cleanly', () => {
  const zero = CharmRules.resolveCharmStatus(0);
  assert.equal(zero.level, 0);
  assert.equal(zero.currentTier, null);
  assert.equal(zero.nextTier.level, 1);
  assert.equal(zero.neededForNext, 1000);
  assert.equal(zero.progressPct, 0);

  const almost = CharmRules.resolveCharmStatus(999);
  assert.equal(almost.level, 0);
  assert.equal(almost.neededForNext, 1);
  assert.equal(almost.progressPct, 99.9);
});

test('resolveCharmStatus handles boundary & max tier (360m+) cleanly', () => {
  const exact1m = CharmRules.resolveCharmStatus(1000000);
  assert.equal(exact1m.level, 9);
  assert.equal(exact1m.currentTier.family, 'gold_crown');
  assert.equal(exact1m.nextTier.level, 10);
  assert.equal(exact1m.neededForNext, 1000000);

  const maxSt = CharmRules.resolveCharmStatus(420000000);
  assert.equal(maxSt.level, 21);
  assert.equal(maxSt.currentTier.family, 'mythic_crest');
  assert.equal(maxSt.nextTier, null);
  assert.equal(maxSt.neededForNext, 0);
  assert.equal(maxSt.progressPct, 100);
  assert.equal(maxSt.isMax, true);
});

test('5 Gold coins = 1 Charm conversion math', () => {
  assert.equal(CharmRules.GOLD_PER_CHARM, 5);
  assert.equal(CharmRules.calcCharmFromGold(0), 0);
  assert.equal(CharmRules.calcCharmFromGold(4), 0);
  assert.equal(CharmRules.calcCharmFromGold(5), 1);
  assert.equal(CharmRules.calcCharmFromGold(2500), 500);
  assert.equal(CharmRules.calcGoldForCharm(1000), 5000);
});

test('resolveActiveLevelStatus computes Active Level & progress accurately', () => {
  const st = CharmRules.resolveActiveLevelStatus(1945, 7, 100);
  assert.equal(st.level, 20);
  assert.equal(st.expInLevel, 45);
  assert.equal(st.neededForNext, 55);
  assert.equal(st.currentMilestone.badge, 'Arena Pro');
  assert.equal(st.nextMilestone.level, 35);
  assert.equal(st.streakDays, 7);
});
