'use strict';
const assert = require('node:assert/strict');
require('./party-queue-rules.js');
const Q = globalThis.PartyQueueRules;
let n = 0; const t = (name, fn) => { fn(); n++; console.log('  ok  ' + name); };
const NOW = 1_000_000;
const mk = (playing, at, by, key = 'trk1') => ({ musicTrackId: key, musicUrl: 'u', musicPlaying: playing,
  musicSync: at ? { key, basePos: 10, baseAt: at, playing, by } : null });

t('my fresh pause beats an older snapshot that says playing', () => {
  const prev = mk(false, NOW - 2000, 'me'), inc = mk(true, NOW - 9000, 'me');
  assert.equal(Q.shouldKeepLocalMusicState(prev, inc, NOW, 'me'), true);
});
t('snapshot with unstamped/older state (no musicSync) is also blocked', () => {
  assert.equal(Q.shouldKeepLocalMusicState(mk(false, NOW - 1000, 'me'), mk(true, 0, ''), NOW, 'me'), true);
});
t('newer remote stamp (other mod) always wins', () => {
  const prev = mk(false, NOW - 5000, 'me'), inc = mk(true, NOW - 1000, 'modB');
  assert.equal(Q.shouldKeepLocalMusicState(prev, inc, NOW, 'me'), false);
});
t('stamp older than 15s is no longer protected (no permanent lock)', () => {
  assert.equal(Q.shouldKeepLocalMusicState(mk(false, NOW - 16000, 'me'), mk(true, 0, ''), NOW, 'me'), false);
});
t('someone elses stamp in my local copy is never protected', () => {
  assert.equal(Q.shouldKeepLocalMusicState(mk(false, NOW - 1000, 'other'), mk(true, 0, ''), NOW, 'me'), false);
});
t('different track (skip/new song) is never blocked', () => {
  assert.equal(Q.shouldKeepLocalMusicState(mk(false, NOW - 1000, 'me', 'a'), mk(true, 0, '', 'b'), NOW, 'me'), false);
});
t('adder seek stamp (non-mod) is protected the same way', () => {
  const prev = mk(true, NOW - 500, 'adder'), inc = mk(true, NOW - 8000, 'owner');
  assert.equal(Q.shouldKeepLocalMusicState(prev, inc, NOW, 'adder'), true);
});
t('safe on null / junk input', () => {
  assert.equal(Q.shouldKeepLocalMusicState(null, null, NOW, 'me'), false);
  assert.equal(Q.shouldKeepLocalMusicState({}, {}, NOW, 'me'), false);
  assert.equal(Q.shouldKeepLocalMusicState(mk(false, NOW, 'me'), mk(true, 0, ''), NOW, ''), false);
});
console.log('\n' + n + ' checks passed');
