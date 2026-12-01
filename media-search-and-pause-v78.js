"use strict";
/* =====================================================================
   STUDY GAME — AUDIO/MP3 & VIDEO/YOUTUBE SEARCH + PAUSE FIX (v78)
   · Fixes MP3 pause getting overridden by room sync/snapshot loops
   · Adds live/catalog search + direct URL/YouTube/MP4 support for both
     Audio (MP3/Music) and Video (YouTube/MP4) modals
   · Respects PartyQueueRules (any member can add; adder/admin/owner can
     seek; owner/admin can play/pause/skip/reorder/remove)
   ===================================================================== */

(() => {
  const getCat = () => (typeof window !== 'undefined' && window.PartyMediaCatalog ? window.PartyMediaCatalog : null);
  const getPqr = () => (typeof window !== 'undefined' && window.PartyQueueRules ? window.PartyQueueRules : null);
  const getRooms = () => (typeof partyRooms !== 'undefined' && Array.isArray(partyRooms) ? partyRooms : []);
  const getUid = () => (typeof uid !== 'undefined' ? String(uid || '') : '');
  const getMeName = () => ((typeof me !== 'undefined' && me && me.name) ? String(me.name) : 'Player');
  const escSafe = (s) => (typeof esc === 'function' ? esc(s) : String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const toastSafe = (msg) => { if (typeof toast === 'function') toast(msg); };

  function canMod(rm) {
    if (!rm) return false;
    if (typeof canModerateRoom === 'function') return Boolean(canModerateRoom(rm));
    const u = getUid();
    const ownerId = String(rm.ownerUid || rm.hostUid || rm.activeHostUid || '');
    const admins = Array.isArray(rm.admins) ? rm.admins : [];
    return Boolean(u && (u === ownerId || admins.includes(u)));
  }

  function parseYtId(raw) {
    if (typeof parseYouTubeVideoId === 'function') {
      const id = parseYouTubeVideoId(raw);
      if (id) return id;
    }
    const s = String(raw || '').trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
    const m1 = s.match(/^yt-audio:\/\/([a-zA-Z0-9_-]{11})$/i);
    if (m1) return m1[1];
    const m2 = s.match(/(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i);
    return m2 ? m2[1] : '';
  }

  /* 1. Patch PartyAudioPlayer.syncFromRoom so pausing is NEVER fought by sync loops */
  if (typeof window.PartyAudioPlayer !== 'undefined' && typeof window.PartyAudioPlayer.syncFromRoom === 'function') {
    const origSyncFromRoom = window.PartyAudioPlayer.syncFromRoom.bind(window.PartyAudioPlayer);
    const origSetPlaying = typeof window.PartyAudioPlayer.setPlaying === 'function'
      ? window.PartyAudioPlayer.setPlaying.bind(window.PartyAudioPlayer)
      : null;

    let lastManualPauseAt = 0;

    if (origSetPlaying) {
      window.PartyAudioPlayer.setPlaying = function patchedSetPlaying(play, opts) {
        const o = opts || {};
        if (!play && !o.fromRemoteSync) {
          lastManualPauseAt = Date.now();
        } else if (play && !o.fromRemoteSync) {
          lastManualPauseAt = 0;
        }
        return origSetPlaying(play, opts);
      };
    }

    window.PartyAudioPlayer.syncFromRoom = function patchedSyncFromRoom(rm, opts) {
      const o = opts || {};
      const src = String(o.source || 'local');
      // If user manually paused recently, ignore non-explicit snapshot/local loops trying to force play=true
      if (src !== 'remote_pause' && lastManualPauseAt > 0 && (Date.now() - lastManualPauseAt) < 12000) {
        const copyRm = rm ? { ...rm, musicPlaying: false, audioSync: rm.audioSync ? { ...rm.audioSync, playing: false } : null } : rm;
        return origSyncFromRoom(copyRm, opts);
      }
      return origSyncFromRoom(rm, opts);
    };
  }

  /* 2. Upgrade handleRoomAudioControl so pause immediately pauses local player & room state */
  if (typeof window.handleRoomAudioControl === 'function') {
    const origAudioCtrl = window.handleRoomAudioControl;
    window.handleRoomAudioControl = function patchedHandleRoomAudioControl(rm, act, val) {
      if (act === 'audio-toggle' && rm) {
        const pqr = getPqr();
        const myUid = getUid();
        const wantPause = Boolean(rm.musicPlaying);
        const perm = pqr && typeof pqr.canUserControlRoomPlayback === 'function'
          ? pqr.canUserControlRoomPlayback(rm, myUid, wantPause ? 'pause' : 'play')
          : { allowed: canMod(rm) };
        if (!perm.allowed) {
          toastSafe(`🔒 ${perm.reason || 'Only Room Owner or Admin can control playback'}`);
          return;
        }
        const nextPlay = !rm.musicPlaying;
        rm.musicPlaying = nextPlay;
        if (rm.audioSync && typeof rm.audioSync === 'object') {
          rm.audioSync = { ...rm.audioSync, playing: nextPlay, updatedAt: Date.now(), seq: Number(rm.audioSync.seq || 0) + 1 };
        }
        if (typeof window.PartyAudioPlayer !== 'undefined') {
          window.PartyAudioPlayer.setPlaying(nextPlay);
          if (typeof window.PartyAudioPlayer.broadcastSyncUpdate === 'function') {
            window.PartyAudioPlayer.broadcastSyncUpdate(rm, { playing: nextPlay }, { fromLocalPlayer: true, targetedOnly: true });
          }
        }
        if (typeof persistPartyRoom === 'function') persistPartyRoom(rm, { silentRender: false });
        return;
      }
      return origAudioCtrl(rm, act, val);
    };
  }

  /* 3. Audio / MP3 Search Modal */
  async function searchAudioItems(query) {
    const q = String(query || '').trim().toLowerCase();
    const cat = getCat();
    let results = [];

    if (cat && typeof cat.searchAudioSongsLive === 'function') {
      try {
        const live = await cat.searchAudioSongsLive(query);
        if (Array.isArray(live)) results = live;
        else if (live && Array.isArray(live.items)) results = live.items;
      } catch {}
    }
    if (!results.length && cat && typeof cat.searchYouTubeVideos === 'function' && q) {
      try {
        const yt = await cat.searchYouTubeVideos(`${query} song audio`, { maxResults: 8 });
        if (yt && Array.isArray(yt.items)) {
          results = yt.items.map(it => ({
            id: 'yta_' + (it.videoId || Math.random().toString(36).slice(2, 7)),
            songId: it.videoId || '',
            title: it.title || query,
            artist: it.channel || 'YouTube Audio',
            duration: it.duration || '',
            thumbnail: it.thumbnail || (it.videoId ? `https://i.ytimg.com/vi/${it.videoId}/hqdefault.jpg` : ''),
            url: it.videoId ? `yt-audio://${it.videoId}` : `yt-audio-search://${encodeURIComponent(query)}`,
            kind: 'audio'
          }));
        }
      } catch {}
    }
    if (!results.length && cat) {
      const pool = Array.isArray(cat.SONGS_CATALOG) && cat.SONGS_CATALOG.length
        ? cat.SONGS_CATALOG
        : (Array.isArray(cat.FREE_SONG_CATALOG) ? cat.FREE_SONG_CATALOG : []);
      results = q
        ? pool.filter(s => `${s.title || ''} ${s.artist || ''} ${s.lang || ''}`.toLowerCase().includes(q))
        : pool;
      if (!results.length && q) {
        results = [{
          id: 'mp3q_' + Date.now().toString(36),
          title: query,
          artist: 'Audio Search',
          duration: '',
          url: `yt-audio-search://${encodeURIComponent(query)}`,
          kind: 'audio'
        }];
      }
    }
    return results.slice(0, 20);
  }

  function openUpgradedMusicModal(rm) {
    if (!rm) return;
    const isMod = canMod(rm);
    const m = modal('♪ MP3 & Music Search', `
      <div class="pm-shell" data-testid="vr-music-modal">
        <div class="row" style="gap:6px;margin-bottom:8px">
          <input id="sgAudioSearchIn" type="text" placeholder="Search song, artist, or paste MP3 / YouTube link..." style="flex:1" data-testid="vr-music-search-input">
          <button type="button" class="btn sm" id="sgAudioFindBtn" data-testid="vr-music-find-btn">Search</button>
          <button type="button" class="btn sm ok" id="sgAudioAddLinkBtn" data-testid="vr-music-add-btn">${isMod ? 'Play/Add' : '+ Queue'}</button>
        </div>
        <small style="display:block;color:var(--mu);margin-bottom:8px">
          ${isMod ? 'Owner/Admin: tap ▶ to play now or + Queue to add.' : 'Member: tap + Queue to add songs (you can seek songs you add).'}
        </small>
        <div id="sgAudioResults" class="list" style="gap:6px;max-height:52vh;overflow:auto"></div>
      </div>
    `);

    const listEl = $('#sgAudioResults', m);
    const inputEl = $('#sgAudioSearchIn', m);

    const renderRows = (items) => {
      if (!listEl) return;
      if (!items.length) {
        listEl.innerHTML = `<div class="mp-empty">No matching songs found. Try another keyword or paste an MP3/YouTube link above.</div>`;
        return;
      }
      listEl.innerHTML = items.map((t, idx) => `
        <div class="pfs-q-row">
          <div class="pfs-q-info">
            <b>${escSafe(t.title || 'Track')}</b>
            <small>${escSafe(t.artist || 'Audio')}${t.duration ? ` · ${escSafe(t.duration)}` : ''}</small>
          </div>
          <div class="row" style="gap:4px">
            ${isMod ? `<button type="button" class="btn sm ok" data-aud-play="${idx}">▶</button>` : ''}
            <button type="button" class="btn sm ghost" data-aud-q="${idx}" data-testid="vr-music-preset-${idx}">+ Queue</button>
          </div>
        </div>
      `).join('');
    };

    let currentItems = [];
    const runSearch = async () => {
      const q = (inputEl && inputEl.value) ? inputEl.value.trim() : '';
      if (listEl) listEl.innerHTML = `<div class="mp-empty"><span class="pm-spin-dot"></span>Searching songs...</div>`;
      currentItems = await searchAudioItems(q);
      renderRows(currentItems);
    };

    const addCustomLinkOrQuery = () => {
      const raw = (inputEl && inputEl.value) ? inputEl.value.trim() : '';
      if (!raw) return toastSafe('Enter a song name or paste an MP3/YouTube URL');
      const ytId = parseYtId(raw);
      const isDirectAudio = /^https?:\/\/.+/i.test(raw) && !ytId;
      const track = ytId
        ? { id: 'yta_' + ytId, songId: 'yta_' + ytId, title: `YouTube Audio (${ytId})`, artist: 'YouTube', url: `yt-audio://${ytId}`, kind: 'audio', thumbnail: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` }
        : (isDirectAudio
            ? { id: 'aud_' + Date.now().toString(36), title: raw.split('/').pop().split('?')[0].slice(0, 40) || 'MP3 Audio', artist: 'Direct Stream', url: raw, kind: 'audio' }
            : { id: 'sr_' + Date.now().toString(36), title: raw, artist: 'Audio Search', url: `yt-audio-search://${encodeURIComponent(raw)}`, kind: 'audio' });
      const live = getRooms().find(r => r && r.id === rm.id) || rm;
      if (typeof window.addTrackToRoomQueue === 'function') {
        window.addTrackToRoomQueue(live, track, { playNow: isMod, mediaType: 'audio' });
      }
      m.close();
    };

    $('#sgAudioFindBtn', m).onclick = runSearch;
    $('#sgAudioAddLinkBtn', m).onclick = addCustomLinkOrQuery;
    inputEl.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (/^https?:\/\//i.test(inputEl.value.trim())) addCustomLinkOrQuery();
        else runSearch();
      }
    };

    m.addEventListener('click', (e) => {
      const pBtn = e.target.closest('[data-aud-play]');
      const qBtn = e.target.closest('[data-aud-q]');
      const idx = pBtn ? Number(pBtn.dataset.audPlay) : (qBtn ? Number(qBtn.dataset.audQ) : -1);
      if (idx < 0 || !currentItems[idx]) return;
      const live = getRooms().find(r => r && r.id === rm.id) || rm;
      if (typeof window.addTrackToRoomQueue === 'function') {
        window.addTrackToRoomQueue(live, currentItems[idx], { playNow: Boolean(pBtn && isMod), mediaType: 'audio' });
      }
      if (pBtn) m.close();
    });

    runSearch();
  }

  /* 4. Video / YouTube Search Modal */
  async function searchVideoItems(query) {
    const q = String(query || '').trim();
    const cat = getCat();
    let items = [];

    if (q && cat && typeof cat.searchYouTubeVideos === 'function') {
      try {
        const res = await cat.searchYouTubeVideos(q, { maxResults: 10 });
        if (res && Array.isArray(res.items)) items = res.items;
      } catch {}
    } else if (!q && cat && typeof cat.searchYouTubeLive === 'function') {
      try {
        const res = await cat.searchYouTubeLive('');
        if (Array.isArray(res)) items = res;
        else if (res && Array.isArray(res.items)) items = res.items;
      } catch {}
    }

    if (!items.length && cat && Array.isArray(cat.HINDI_DUBBED_MOVIES_CATALOG)) {
      const ql = q.toLowerCase();
      items = ql
        ? cat.HINDI_DUBBED_MOVIES_CATALOG.filter(v => `${v.title || ''} ${v.channel || ''} ${v.category || ''}`.toLowerCase().includes(ql))
        : cat.HINDI_DUBBED_MOVIES_CATALOG;
    }

    return items.slice(0, 16).map(v => {
      const vid = v.videoId || parseYtId(v.url || v.videoUrl || '');
      const isDirect = Boolean(v.videoUrl || (v.url && /\.(mp4|webm|m3u8)(\?.*)?$/i.test(v.url)));
      return {
        id: v.id || (vid ? 'vid_' + vid : 'v_' + Math.random().toString(36).slice(2, 7)),
        title: v.title || q || 'Video',
        channel: v.channel || v.category || 'YouTube',
        duration: v.duration || '',
        kind: isDirect ? 'direct_video' : (vid ? 'youtube' : 'yt_search'),
        videoId: vid || '',
        videoUrl: isDirect ? (v.videoUrl || v.url) : '',
        searchQuery: (!vid && !isDirect) ? (v.searchQuery || v.title || q) : '',
        url: v.url || (vid ? `https://www.youtube.com/watch?v=${vid}` : ''),
        thumbnail: v.thumbnail || (vid ? `https://i.ytimg.com/vi/${vid}/hqdefault.jpg` : '')
      };
    });
  }

  function openUpgradedVideoModal(rm) {
    if (!rm) return;
    const isMod = canMod(rm);
    const m = modal('🎬 YouTube & Video Search', `
      <div class="pm-shell" data-testid="vr-video-modal">
        <div class="row" style="gap:6px;margin-bottom:8px">
          <input id="sgVidSearchIn" type="text" placeholder="Search YouTube video or paste YT / MP4 URL..." style="flex:1" data-testid="vr-video-url-input">
          <button type="button" class="btn sm" id="sgVidFindBtn" data-testid="vr-video-find-btn">Search</button>
          <button type="button" class="btn sm ok" id="sgVidAddBtn" data-testid="vr-video-add-btn">${isMod ? 'Play/Add' : '+ Queue'}</button>
        </div>
        <div id="sgVidResults" class="list" style="gap:6px;max-height:52vh;overflow:auto"></div>
      </div>
    `);

    const listEl = $('#sgVidResults', m);
    const inputEl = $('#sgVidSearchIn', m);
    let currentVideos = [];

    const renderVideos = (vids) => {
      if (!listEl) return;
      if (!vids.length) {
        listEl.innerHTML = `<div class="mp-empty">No videos found. Search a title or paste a YouTube / MP4 link above.</div>`;
        return;
      }
      listEl.innerHTML = vids.map((v, idx) => `
        <div class="pfs-q-row">
          <div class="pfs-q-info">
            <b>${escSafe(v.title)}</b>
            <small>${escSafe(v.channel)}${v.duration ? ` · ${escSafe(v.duration)}` : ''}</small>
          </div>
          <div class="row" style="gap:4px">
            ${isMod ? `<button type="button" class="btn sm ok" data-vid-play="${idx}">▶</button>` : ''}
            <button type="button" class="btn sm ghost" data-vid-q="${idx}">+ Queue</button>
          </div>
        </div>
      `).join('');
    };

    const runVideoSearch = async () => {
      const q = (inputEl && inputEl.value) ? inputEl.value.trim() : '';
      if (listEl) listEl.innerHTML = `<div class="mp-empty"><span class="pm-spin-dot"></span>Searching videos...</div>`;
      currentVideos = await searchVideoItems(q);
      renderVideos(currentVideos);
    };

    const addVideoUrlOrQuery = () => {
      const raw = (inputEl && inputEl.value) ? inputEl.value.trim() : '';
      if (!raw) return toastSafe('Enter a video search query or paste a YouTube / MP4 URL');
      const vid = parseYtId(raw);
      const isMp4 = /^https?:\/\/.+\.(mp4|webm|m3u8)(\?.*)?$/i.test(raw);
      const item = vid
        ? { id: 'vid_' + vid, videoId: vid, title: `YouTube Video (${vid})`, channel: 'YouTube', kind: 'youtube', url: raw, thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg` }
        : (isMp4
            ? { id: 'mp4_' + Date.now().toString(36), title: raw.split('/').pop().split('?')[0].slice(0, 40) || 'Direct Video', channel: 'Direct MP4', kind: 'direct_video', videoUrl: raw, url: raw }
            : { id: 'vsq_' + Date.now().toString(36), title: raw, channel: 'YouTube Search', kind: 'yt_search', searchQuery: raw, url: '' });
      const live = getRooms().find(r => r && r.id === rm.id) || rm;
      if (typeof window.addTrackToRoomQueue === 'function') {
        window.addTrackToRoomQueue(live, item, { playNow: isMod, mediaType: 'video' });
      }
      m.close();
    };

    $('#sgVidFindBtn', m).onclick = runVideoSearch;
    $('#sgVidAddBtn', m).onclick = addVideoUrlOrQuery;
    inputEl.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (/^https?:\/\//i.test(inputEl.value.trim()) || parseYtId(inputEl.value.trim())) addVideoUrlOrQuery();
        else runVideoSearch();
      }
    };

    m.addEventListener('click', (e) => {
      const pBtn = e.target.closest('[data-vid-play]');
      const qBtn = e.target.closest('[data-vid-q]');
      const idx = pBtn ? Number(pBtn.dataset.vidPlay) : (qBtn ? Number(qBtn.dataset.vidQ) : -1);
      if (idx < 0 || !currentVideos[idx]) return;
      const live = getRooms().find(r => r && r.id === rm.id) || rm;
      if (typeof window.addTrackToRoomQueue === 'function') {
        window.addTrackToRoomQueue(live, currentVideos[idx], { playNow: Boolean(pBtn && isMod), mediaType: 'video' });
      }
      if (pBtn) m.close();
    });

    runVideoSearch();
  }

  window.openPartyMusicModal = openUpgradedMusicModal;
  window.openPartyVideoModal = openUpgradedVideoModal;
  if (window.PartyRoomController) {
    window.PartyRoomController.openMusicModal = openUpgradedMusicModal;
    window.PartyRoomController.openVideoModal = openUpgradedVideoModal;
  }
})();
