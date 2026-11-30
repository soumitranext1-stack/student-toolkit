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

test('shouldIgnorePageHideUnload ignores persisted pagehide events so background audio stays alive', () => {
  assert.equal(BgAudioRules.shouldIgnorePageHideUnload(true), true);
  assert.equal(BgAudioRules.shouldIgnorePageHideUnload(false), false);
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

test('BgAudioRules.shouldReloadAudioTrack avoids interrupting active MP3 on routine snapshots and re-attaches if detached', () => {
  const baseHref = 'https://app.example.com/study-game/';
  assert.equal(
    BgAudioRules.isSameAudioSource('https://cdn.example.com/song.mp3', 'https://cdn.example.com/song.mp3', baseHref),
    true
  );
  // Same URL & attached source -> must NOT reload or reset currentTime
  assert.equal(
    BgAudioRules.shouldReloadAudioTrack(
      { url: 'https://cdn.example.com/song.mp3', trackId: 'trk_1', engine: 'html5', hasAttachedSrc: true, baseHref },
      { url: 'https://cdn.example.com/song.mp3', trackId: '', engine: 'html5', baseHref }
    ),
    false
  );
  // Detached source -> MUST re-attach
  assert.equal(
    BgAudioRules.shouldReloadAudioTrack(
      { url: 'https://cdn.example.com/song.mp3', trackId: 'trk_1', engine: 'html5', hasAttachedSrc: false, baseHref },
      { url: 'https://cdn.example.com/song.mp3', trackId: 'trk_1', engine: 'html5', baseHref }
    ),
    true
  );
  // Different URL -> MUST reload
  assert.equal(
    BgAudioRules.shouldReloadAudioTrack(
      { url: 'https://cdn.example.com/song1.mp3', trackId: 'trk_1', engine: 'html5', hasAttachedSrc: true, baseHref },
      { url: 'https://cdn.example.com/song2.mp3', trackId: 'trk_2', engine: 'html5', baseHref }
    ),
    true
  );
});

test('BgAudioRules.shouldAttemptBackgroundResume supports cooldown recovery and respects explicit user pause', () => {
  assert.equal(
    BgAudioRules.shouldAttemptBackgroundResume({ wantPlaying: true, explicitUserPause: true, speakerOn: true, attempts: 0 }),
    false
  );
  assert.equal(
    BgAudioRules.shouldAttemptBackgroundResume({
      wantPlaying: true,
      explicitUserPause: false,
      speakerOn: true,
      attempts: 4,
      maxAttempts: 4,
      lastAttemptAt: 10000,
      nowMs: 15000,
      cooldownMs: 15000
    }),
    false
  );
  // Once cooldown passes, recovery is allowed again while screen is off
  assert.equal(
    BgAudioRules.shouldAttemptBackgroundResume({
      wantPlaying: true,
      explicitUserPause: false,
      speakerOn: true,
      attempts: 4,
      maxAttempts: 4,
      lastAttemptAt: 10000,
      nowMs: 26000,
      cooldownMs: 15000
    }),
    true
  );
});

test('PartyMediaCatalog.filterPlayableVideoItems strictly omits embed-blocked, unavailable, private, and runtime-blocked titles', async () => {
  PartyMediaCatalog.clearUnplayableVideoCache();
  PartyMediaCatalog.markVideoUnplayable('BlockedId99', 'embed_disabled');

  const candidates = [
    { id: 'v_ok', videoId: 'ULEQb_l-N08', title: 'K.G.F Full Movie (Hindi Dubbed)', kind: 'youtube' },
    { id: 'v_401', videoId: 'NoEmbed1234', title: 'Embed Blocked Movie', kind: 'youtube' },
    { id: 'v_404', videoId: 'Deleted1234', title: 'Removed Anime Episode', kind: 'youtube' },
    { id: 'v_meta', videoId: 'PaidVid1234', title: 'Paid Only Movie', kind: 'youtube', isEmbeddable: false },
    { id: 'v_rt', videoId: 'BlockedId99', title: 'Previously Failed Video', kind: 'youtube' },
    { id: 'v_search', videoId: '', searchQuery: 'blind fallback', title: 'Play blind', kind: 'yt_search' },
    { id: 'v_mp4', videoId: '', videoUrl: 'https://archive.org/download/demo_hindi/movie.mp4', title: 'Archive Hindi Movie', kind: 'direct_video' }
  ];

  const fakeFetch = async (url: string) => {
    if (url.includes('ULEQb_l-N08')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ title: 'K.G.F Full Movie', author_name: 'Goldmines', html: '<iframe></iframe>' })
      };
    }
    if (url.includes('NoEmbed1234')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ error: '401 Unauthorized' })
      };
    }
    if (url.includes('Deleted1234')) {
      return {
        ok: false,
        status: 404,
        json: async () => ({ error: '404 Not Found' })
      };
    }
    return { ok: false, status: 404, json: async () => ({ error: 'Not Found' }) };
  };

  const kept = await PartyMediaCatalog.filterPlayableVideoItems(candidates, { fetchImpl: fakeFetch });
  assert.equal(kept.length, 2);
  assert.equal(kept[0].videoId, 'ULEQb_l-N08');
  assert.equal(kept[1].kind, 'direct_video');
  assert.equal(PartyMediaCatalog.isVideoUnplayable('NoEmbed1234'), true);
  assert.equal(PartyMediaCatalog.isVideoUnplayable('Deleted1234'), true);
  PartyMediaCatalog.clearUnplayableVideoCache();
});

test('PartyMediaCatalog.fetchHindiDubbedCatalog returns strictly playable Movies & Anime from available sources', async () => {
  PartyMediaCatalog.clearUnplayableVideoCache();
  assert.ok(PartyMediaCatalog.YOUTUBE_BROWSE_TOPICS.some((t: { id: string }) => t.id === 'hindi_dubbed'));
  assert.ok(PartyMediaCatalog.HINDI_DUBBED_MOVIES_CATALOG.length >= 6);
  assert.ok(PartyMediaCatalog.HINDI_DUBBED_ANIME_CATALOG.length >= 6);

  // Mock fetch where one anime ID fails with 401 embed-blocked and Internet Archive returns a direct MP4
  const blockedId = PartyMediaCatalog.HINDI_DUBBED_ANIME_CATALOG[0].videoId;
  const fakeFetch = async (url: string) => {
    if (url.includes('noembed.com')) {
      if (url.includes(blockedId)) {
        return { ok: true, status: 200, json: async () => ({ error: '401 Unauthorized' }) };
      }
      return { ok: true, status: 200, json: async () => ({ title: 'Verified Title', author_name: 'Muse Hindi Dub', html: '<iframe></iframe>' }) };
    }
    if (url.includes('archive.org/advancedsearch.php')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ response: { docs: [{ identifier: 'hindi_anime_demo', title: 'Hindi Dubbed Anime Film', creator: 'Archive', runtime: '01:10:00' }] } })
      };
    }
    if (url.includes('archive.org/metadata/hindi_anime_demo/files')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ result: [{ name: 'anime_hindi.mp4', size: 25000000 }] })
      };
    }
    throw new Error('Piped/Invidious offline');
  };

  const animeRes = await PartyMediaCatalog.fetchHindiDubbedCatalog('anime', {
    fetchImpl: fakeFetch,
    pipedInstances: ['https://offline.test'],
    invidiousInstances: [],
    maxResults: 16
  });
  assert.equal(animeRes.ok, true);
  assert.equal(animeRes.playableOnly, true);
  assert.ok(animeRes.items.length >= 6);
  // Blocked title must NOT appear in results!
  assert.equal(animeRes.items.some((it: { videoId?: string }) => it.videoId === blockedId), false);
  // Secondary direct MP4 source is included when available!
  assert.equal(animeRes.items.some((it: { kind?: string }) => it.kind === 'direct_video'), true);
  PartyMediaCatalog.clearUnplayableVideoCache();
});

test('computeMediaSessionPosition reports playbackRate 0 when paused and 1 when playing', () => {
  assert.deepEqual(BgAudioRules.computeMediaSessionPosition(64, 240, 1, false), {
    duration: 240,
    playbackRate: 0,
    position: 64
  });
  assert.deepEqual(BgAudioRules.computeMediaSessionPosition(64, 240, 1, true), {
    duration: 240,
    playbackRate: 1,
    position: 64
  });
});

test('resolveMediaSessionPlaybackState reflects real engine playback state without lying', () => {
  assert.equal(BgAudioRules.resolveMediaSessionPlaybackState({ hasActiveTrack: false, isActuallyPlaying: false }), 'none');
  assert.equal(BgAudioRules.resolveMediaSessionPlaybackState({ hasActiveTrack: true, isActuallyPlaying: false }), 'paused');
  assert.equal(BgAudioRules.resolveMediaSessionPlaybackState({ hasActiveTrack: true, isActuallyPlaying: true }), 'playing');
});

test('clampSeekTarget handles finite, unknown, and negative seek values cleanly', () => {
  assert.equal(BgAudioRules.clampSeekTarget(45, 200), 45);
  assert.equal(BgAudioRules.clampSeekTarget(300, 200), 200);
  assert.equal(BgAudioRules.clampSeekTarget(-12, 200), 0);
  // Unknown duration (metadata loading) still preserves requested non-negative seek time
  assert.equal(BgAudioRules.clampSeekTarget(72, 0), 72);
  assert.equal(BgAudioRules.clampSeekTarget(72, Number.NaN), 72);
});

test('shouldIgnoreRoomAudioSync protects local audio progress from background, return-to-app, local-action, and same-track room snapshots', () => {
  const baseHref = 'https://app.example.com/study-game/';
  const activeLocal = {
    url: 'https://cdn.example.com/tu-chahiye.mp3',
    trackId: 'hi_tu_chahiye',
    engine: 'html5',
    hasActiveTrack: true,
    wantPlaying: true,
    isActuallyPlaying: true,
    currentSec: 84,
    lastLocalActionAt: 0,
    lastVisibleReturnAt: 0
  };

  // 1. Background (screen off / another app like Gemini): NEVER overwrite, pause, or reset
  const bgSnap = BgAudioRules.shouldIgnoreRoomAudioSync(
    activeLocal,
    { musicUrl: 'https://cdn.example.com/other.mp3', musicPlaying: false },
    { source: 'snapshot', isHidden: true, nowMs: 20000, baseHref }
  );
  assert.equal(bgSnap.ignore, true);
  assert.equal(bgSnap.preserveLocalPlaying, true);
  assert.equal(bgSnap.preserveProgress, true);

  // 2. Returning to app (visibilitychange -> visible triggers presence write + Firestore snapshot): NEVER reset
  const returnSnap = BgAudioRules.shouldIgnoreRoomAudioSync(
    { ...activeLocal, lastVisibleReturnAt: 18000 },
    { musicUrl: 'https://cdn.example.com/tu-chahiye.mp3', musicPlaying: false },
    { source: 'snapshot', isHidden: false, nowMs: 20000, returnGraceMs: 6000, baseHref }
  );
  assert.equal(returnSnap.ignore, true);
  assert.equal(returnSnap.reason, 'visible_return_grace');

  // 3. Recent Media Session action (play/pause/seekto/next/prev): stale snapshot must NOT revert it
  const actionSnap = BgAudioRules.shouldIgnoreRoomAudioSync(
    { ...activeLocal, lastLocalActionAt: 17000 },
    { musicUrl: 'https://cdn.example.com/old-track.mp3', musicPlaying: false },
    { source: 'snapshot', isHidden: false, nowMs: 20000, localActionGraceMs: 8000, baseHref }
  );
  assert.equal(actionSnap.ignore, true);
  assert.equal(actionSnap.reason, 'local_action_grace');

  // 4. Routine 6s presence snapshot for SAME track with stale musicPlaying:false: NEVER force-pause or reset currentTime
  const sameTrackSnap = BgAudioRules.shouldIgnoreRoomAudioSync(
    activeLocal,
    { musicUrl: 'https://cdn.example.com/tu-chahiye.mp3', musicPlaying: false },
    { source: 'snapshot', isHidden: false, nowMs: 50000, baseHref }
  );
  assert.equal(sameTrackSnap.ignore, true);
  assert.equal(sameTrackSnap.metadataOnly, true);
  assert.equal(sameTrackSnap.preserveLocalPlaying, true);

  // 5. Partial snapshot with missing musicUrl while hidden must NOT stop active audio
  const emptyBgSnap = BgAudioRules.shouldIgnoreRoomAudioSync(
    activeLocal,
    { musicUrl: '', musicPlaying: false },
    { source: 'snapshot', isHidden: true, nowMs: 50000, baseHref }
  );
  assert.equal(emptyBgSnap.ignore, true);

  // 6. Genuinely NEW track from another user while visible & outside grace windows IS allowed
  const newTrackSnap = BgAudioRules.shouldIgnoreRoomAudioSync(
    activeLocal,
    { musicUrl: 'https://cdn.example.com/kesariya.mp3', musicPlaying: true },
    { source: 'snapshot', isHidden: false, nowMs: 50000, baseHref }
  );
  assert.equal(newTrackSnap.ignore, false);
  assert.equal(newTrackSnap.reason, 'new_track_snapshot');

  // 7. Direct local user click (source: 'local') always applies immediately
  const localClick = BgAudioRules.shouldIgnoreRoomAudioSync(
    activeLocal,
    { musicUrl: 'https://cdn.example.com/tu-chahiye.mp3', musicPlaying: false },
    { source: 'local', isHidden: false, nowMs: 50000, baseHref }
  );
  assert.equal(localClick.ignore, false);
});


