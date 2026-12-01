import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const BgAudioRules = require('./bg-audio-rules.js');
const PartyMediaCatalog = require('./party-media-catalog.js');

test('buildMediaSessionMetadata produces complete metadata with track artwork', () => {
  const meta = BgAudioRules.buildMediaSessionMetadata(
    {
      title: 'Kesariya (Full Song)',
      artist: 'Arijit Singh',
      album: 'Party Room Playlist',
      artworkUrl: 'https://cdn.example.com/covers/kesariya.jpg'
    },
    { baseHref: 'https://app.example.com/study-game/' }
  );
  assert.equal(meta.title, 'Kesariya (Full Song)');
  assert.equal(meta.artist, 'Arijit Singh');
  assert.equal(meta.album, 'Party Room Playlist');
  assert.equal(meta.artwork.length, 1);
  assert.equal(meta.artwork[0].src, 'https://cdn.example.com/covers/kesariya.jpg');
  assert.equal(meta.artwork[0].type, 'image/jpeg');
});

test('buildMediaSessionMetadata falls back to resolved app icon artwork when track cover missing', () => {
  const meta = BgAudioRules.buildMediaSessionMetadata(
    { title: 'Lo-Fi Study Beats', artist: '' },
    { baseHref: 'https://app.example.com/study-game/index.html' }
  );
  assert.equal(meta.title, 'Lo-Fi Study Beats');
  assert.equal(meta.artist, 'Study Game Party');
  assert.equal(meta.album, 'Study Game MP3 Player');
  assert.equal(meta.artwork.length, 2);
  assert.equal(meta.artwork[0].src, 'https://app.example.com/study-game/icon-192.png');
  assert.equal(meta.artwork[1].src, 'https://app.example.com/study-game/icon-512.png');
});

test('computeMediaSessionPosition clamps position within duration and rejects invalid duration', () => {
  assert.equal(BgAudioRules.computeMediaSessionPosition(10, 0), null);
  assert.equal(BgAudioRules.computeMediaSessionPosition(10, Number.NaN), null);
  assert.deepEqual(BgAudioRules.computeMediaSessionPosition(250, 180, 1), {
    duration: 180,
    playbackRate: 1,
    position: 180
  });
  assert.deepEqual(BgAudioRules.computeMediaSessionPosition(-5, 180, 0), {
    duration: 180,
    playbackRate: 1,
    position: 0
  });
});

test('shouldAutoAdvanceOnEnded only auto-advances multi-track playlists when not single-track looping', () => {
  assert.equal(BgAudioRules.shouldAutoAdvanceOnEnded(0, false), false);
  assert.equal(BgAudioRules.shouldAutoAdvanceOnEnded(1, false), false);
  assert.equal(BgAudioRules.shouldAutoAdvanceOnEnded(2, false), true);
  assert.equal(BgAudioRules.shouldAutoAdvanceOnEnded(3, true), false);
});

test('shouldIgnorePageHideUnload ignores persisted pagehide and active background audio events', () => {
  assert.equal(BgAudioRules.shouldIgnorePageHideUnload(true), true);
  assert.equal(BgAudioRules.shouldIgnorePageHideUnload(false), false);
  assert.equal(BgAudioRules.shouldIgnorePageHideUnload(false, { isAudioPlaying: true }), true);
  assert.equal(BgAudioRules.shouldIgnorePageHideUnload(false, { keepAliveInBackground: true }), true);
  assert.equal(BgAudioRules.shouldIgnorePageHideUnload(false, { isAudioPlaying: false, keepAliveInBackground: false }), false);
});

test('shouldAttemptBackgroundResume recovers OS interruptions while respecting explicit user pause', () => {
  assert.equal(BgAudioRules.shouldAttemptBackgroundResume({
    wantPlaying: true,
    explicitUserPause: false,
    speakerOn: true,
    ended: false,
    attempts: 0
  }), true);
  assert.equal(BgAudioRules.shouldAttemptBackgroundResume({
    wantPlaying: true,
    explicitUserPause: true,
    speakerOn: true,
    ended: false,
    attempts: 0
  }), false);
  assert.equal(BgAudioRules.shouldAttemptBackgroundResume({
    wantPlaying: true,
    explicitUserPause: false,
    speakerOn: true,
    ended: false,
    attempts: 4,
    maxAttempts: 4
  }), false);
});

test('shouldSkipStaleSelfEviction protects backgrounded or audio-playing sessions from stale timer kicks', () => {
  assert.equal(BgAudioRules.shouldSkipStaleSelfEviction({ isHidden: true, isAudioPlaying: false }), true);
  assert.equal(BgAudioRules.shouldSkipStaleSelfEviction({ isHidden: false, isAudioPlaying: true }), true);
  assert.equal(BgAudioRules.shouldSkipStaleSelfEviction({ isHidden: false, isAudioPlaying: false }), false);
});

test('buildSilentKeepAliveWavDataUri generates a valid RIFF WAVE PCM data URI', () => {
  const uri = BgAudioRules.buildSilentKeepAliveWavDataUri(0.5);
  assert.ok(uri.startsWith('data:audio/wav;base64,'));
  const raw = Buffer.from(uri.slice('data:audio/wav;base64,'.length), 'base64');
  assert.equal(raw.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(raw.subarray(8, 12).toString('ascii'), 'WAVE');
  assert.ok(raw.length > 44);
});

test('PartyMediaCatalog.skipPrevInQueue and skipNextInQueue wrap around cleanly', () => {
  const queue = [
    { id: 'q1', title: 'Track One', artist: 'Artist A', url: 'https://example.com/1.mp3', kind: 'audio' },
    { id: 'q2', title: 'Track Two', artist: 'Artist B', url: 'https://example.com/2.mp3', kind: 'audio' },
    { id: 'q3', title: 'Track Three', artist: 'Artist C', url: 'https://example.com/3.mp3', kind: 'audio' }
  ];
  const rm = { queue, musicQueue: queue, queueIndex: 0, musicQueueIndex: 0, mediaPlayMode: 'audio' };

  const prevFromFirst = PartyMediaCatalog.skipPrevInQueue(rm);
  assert.equal(prevFromFirst.ok, true);
  assert.equal(prevFromFirst.track.title, 'Track Three');
  assert.equal(prevFromFirst.patch.queueIndex, 2);

  const nextFromFirst = PartyMediaCatalog.skipNextInQueue(rm);
  assert.equal(nextFromFirst.ok, true);
  assert.equal(nextFromFirst.track.title, 'Track Two');
  assert.equal(nextFromFirst.patch.queueIndex, 1);

  const prevFromSecond = PartyMediaCatalog.skipPrevInQueue({ ...rm, queueIndex: 1, musicQueueIndex: 1 });
  assert.equal(prevFromSecond.ok, true);
  assert.equal(prevFromSecond.track.title, 'Track One');
  assert.equal(prevFromSecond.patch.queueIndex, 0);
});
