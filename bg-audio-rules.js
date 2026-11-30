/* Background MP3 Audio, Media Session & Playlist Helper Rules
 * Pure, framework-free helpers shared by PartyAudioPlayer (party.js) and unit tests.
 */
(function (global) {
  'use strict';

  function cleanText(val, fallback, maxLen) {
    const s = String(val == null ? '' : val).trim();
    if (!s) return fallback || '';
    return maxLen && s.length > maxLen ? s.slice(0, maxLen) : s;
  }

  function resolveArtworkUrl(src, baseHref) {
    const raw = String(src || '').trim();
    if (!raw) return '';
    if (/^(https?:|data:|blob:)/i.test(raw)) return raw;
    if (baseHref) {
      try {
        return new URL(raw, baseHref).href;
      } catch {
        return raw;
      }
    }
    return raw;
  }

  function inferImageMimeType(url) {
    const u = String(url || '').toLowerCase().split('?')[0];
    if (u.endsWith('.jpg') || u.endsWith('.jpeg')) return 'image/jpeg';
    if (u.endsWith('.webp')) return 'image/webp';
    if (u.endsWith('.svg')) return 'image/svg+xml';
    return 'image/png';
  }

  function buildMediaSessionMetadata(track, opts) {
    const t = track || {};
    const o = opts || {};
    const baseHref = o.baseHref || (typeof location !== 'undefined' && location && location.href ? location.href : '');
    const title = cleanText(t.title, 'Study Game Audio', 120);
    const artist = cleanText(t.artist, 'Study Game Party', 120);
    const album = cleanText(t.album || o.album, 'Study Game MP3 Player', 120);

    const artwork = [];
    const customArt = resolveArtworkUrl(t.artworkUrl || t.thumbnail || t.artwork, baseHref);
    if (customArt) {
      artwork.push({
        src: customArt,
        sizes: '512x512',
        type: inferImageMimeType(customArt)
      });
    } else {
      const icon192 = resolveArtworkUrl(o.fallbackIcon192 || 'icon-192.png', baseHref);
      const icon512 = resolveArtworkUrl(o.fallbackIcon512 || 'icon-512.png', baseHref);
      if (icon192) artwork.push({ src: icon192, sizes: '192x192', type: 'image/png' });
      if (icon512) artwork.push({ src: icon512, sizes: '512x512', type: 'image/png' });
    }

    return { title, artist, album, artwork };
  }

  function computeMediaSessionPosition(currentSec, durationSec, playbackRate) {
    const dur = Number(durationSec);
    if (!Number.isFinite(dur) || dur <= 0) return null;
    const rawPos = Number(currentSec);
    const pos = Number.isFinite(rawPos) ? Math.max(0, Math.min(dur, rawPos)) : 0;
    const rate = Number(playbackRate);
    return {
      duration: dur,
      playbackRate: Number.isFinite(rate) && rate > 0 ? rate : 1,
      position: pos
    };
  }

  function shouldAutoAdvanceOnEnded(queueLength, singleTrackLoop) {
    const len = Number(queueLength) || 0;
    if (len <= 1) return false;
    return !singleTrackLoop;
  }

  function shouldIgnorePageHideUnload(eventPersisted) {
    return Boolean(eventPersisted);
  }

  const api = {
    resolveArtworkUrl,
    inferImageMimeType,
    buildMediaSessionMetadata,
    computeMediaSessionPosition,
    shouldAutoAdvanceOnEnded,
    shouldIgnorePageHideUnload
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (global) {
    global.BgAudioRules = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
