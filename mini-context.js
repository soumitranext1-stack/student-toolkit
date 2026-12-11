/**
 * MiniContext — Pure-JS mirror of MiniContext.java (in-memory + last 5 items persisted).
 * Enforces identical privacy cap: message text is NEVER stored beyond the last 5 history items.
 */
(function (root) {
  'use strict';

  var PREFS_NAME = 'mini_context';
  var KEY_STATE = 'state_json';
  var MAX_HISTORY = 5;

  var ACTIONS = {
    OPEN_APP: 'OPEN_APP',
    PLAY_SONG: 'PLAY_SONG',
    PICK_ITEM: 'PICK_ITEM',
    SEND_MESSAGE: 'SEND_MESSAGE',
    SEARCH_IN_APP: 'SEARCH_IN_APP',
    WEB_SEARCH: 'WEB_SEARCH'
  };

  function safe(s) {
    return s == null ? '' : String(s).trim();
  }

  function createMiniContext(storage, nowFn) {
    var clock = typeof nowFn === 'function' ? nowFn : function () { return Date.now(); };
    var state = freshState();

    function freshState() {
      return {
        currentForegroundPkg: '',
        lastOpenedApp: '',
        lastOpenedAppPkg: '',
        lastMusicAppPkg: '',
        lastMusicAppLabel: '',
        lastMusicAppKind: '',
        lastSearchQuery: '',
        lastSearchPkg: '',
        lastPlayedSong: '',
        lastPlayedSongLabel: '',
        lastPickedIndex: -1,
        lastMessageContact: '',
        lastMessageText: '',
        lastMessagePlatform: 'instagram',
        lastIntent: '',
        updatedAt: 0,
        lastForegroundTs: 0,
        lastOpenedAppTs: 0,
        lastMusicTs: 0,
        lastSearchTs: 0,
        lastPickTs: 0,
        lastMessageTs: 0,
        lastIntentTs: 0,
        history: []
      };
    }

    function syncMessageTextFromHistory() {
      var latest = '';
      for (var i = state.history.length - 1; i >= 0; i--) {
        var it = state.history[i];
        if (it && it.action === ACTIONS.SEND_MESSAGE && it.text) {
          latest = it.text;
          break;
        }
      }
      state.lastMessageText = latest;
    }

    function trimHistoryAndSyncPrivacy() {
      while (state.history.length > MAX_HISTORY) {
        state.history.shift();
      }
      syncMessageTextFromHistory();
    }

    function pushHistory(item) {
      if (!item || !item.action) return;
      state.history.push(item);
      trimHistoryAndSyncPrivacy();
    }

    function save() {
      trimHistoryAndSyncPrivacy();
      if (!storage || typeof storage.setItem !== 'function') return;
      var payload = {
        fgPkg: state.currentForegroundPkg,
        lastApp: state.lastOpenedApp,
        lastAppPkg: state.lastOpenedAppPkg,
        lastMusicPkg: state.lastMusicAppPkg,
        lastMusicLabel: state.lastMusicAppLabel,
        lastMusicKind: state.lastMusicAppKind,
        lastSearch: state.lastSearchQuery,
        lastSearchPkg: state.lastSearchPkg,
        lastSong: state.lastPlayedSong,
        lastSongLabel: state.lastPlayedSongLabel,
        lastPickIdx: state.lastPickedIndex,
        lastMsgContact: state.lastMessageContact,
        lastMsgPlatform: state.lastMessagePlatform,
        // lastMessageText is intentionally NOT stored outside the capped 5-item history
        lastIntent: state.lastIntent,
        updatedAt: state.updatedAt,
        fgTs: state.lastForegroundTs,
        appTs: state.lastOpenedAppTs,
        musicTs: state.lastMusicTs,
        searchTs: state.lastSearchTs,
        pickTs: state.lastPickTs,
        msgTs: state.lastMessageTs,
        intentTs: state.lastIntentTs,
        history: state.history.slice(-MAX_HISTORY)
      };
      storage.setItem(PREFS_NAME + ':' + KEY_STATE, JSON.stringify(payload));
    }

    function load() {
      if (!storage || typeof storage.getItem !== 'function') return;
      var raw = storage.getItem(PREFS_NAME + ':' + KEY_STATE);
      if (!raw) return;
      try {
        var o = JSON.parse(raw);
        state.currentForegroundPkg = safe(o.fgPkg);
        state.lastOpenedApp = safe(o.lastApp);
        state.lastOpenedAppPkg = safe(o.lastAppPkg);
        state.lastMusicAppPkg = safe(o.lastMusicPkg);
        state.lastMusicAppLabel = safe(o.lastMusicLabel);
        state.lastMusicAppKind = safe(o.lastMusicKind);
        state.lastSearchQuery = safe(o.lastSearch);
        state.lastSearchPkg = safe(o.lastSearchPkg);
        state.lastPlayedSong = safe(o.lastSong);
        state.lastPlayedSongLabel = safe(o.lastSongLabel);
        state.lastPickedIndex = typeof o.lastPickIdx === 'number' ? o.lastPickIdx : -1;
        state.lastMessageContact = safe(o.lastMsgContact);
        state.lastMessagePlatform = safe(o.lastMsgPlatform) || 'instagram';
        state.lastIntent = safe(o.lastIntent);
        state.updatedAt = Number(o.updatedAt) || 0;
        state.lastForegroundTs = Number(o.fgTs) || 0;
        state.lastOpenedAppTs = Number(o.appTs) || 0;
        state.lastMusicTs = Number(o.musicTs) || 0;
        state.lastSearchTs = Number(o.searchTs) || 0;
        state.lastPickTs = Number(o.pickTs) || 0;
        state.lastMessageTs = Number(o.msgTs) || 0;
        state.lastIntentTs = Number(o.intentTs) || 0;
        state.history = Array.isArray(o.history) ? o.history.slice(-MAX_HISTORY) : [];
        syncMessageTextFromHistory();
      } catch (e) {
        // Ignore corrupt JSON
      }
    }

    load();

    return {
      MAX_HISTORY: MAX_HISTORY,
      ACTIONS: ACTIONS,
      load: load,
      setForegroundPackage: function (pkg) {
        var p = safe(pkg);
        if (!p || p === state.currentForegroundPkg) return;
        state.currentForegroundPkg = p;
        var now = clock();
        state.lastForegroundTs = now;
        state.updatedAt = now;
        save();
      },
      recordIntent: function (intentType) {
        var it = safe(intentType);
        if (!it) return;
        state.lastIntent = it;
        var now = clock();
        state.lastIntentTs = now;
        state.updatedAt = now;
        save();
      },
      recordOpenApp: function (appName, pkg) {
        var a = safe(appName);
        var p = safe(pkg);
        if (!a && !p) return;
        var now = clock();
        if (a) state.lastOpenedApp = a;
        if (p) {
          state.lastOpenedAppPkg = p;
          state.currentForegroundPkg = p;
          state.lastForegroundTs = now;
        }
        state.lastOpenedAppTs = now;
        state.lastIntent = 'OPEN_APP';
        state.lastIntentTs = now;
        state.updatedAt = now;
        pushHistory({ action: ACTIONS.OPEN_APP, app: a, appPkg: p, query: '', label: a, contact: '', text: '', platform: '', index: -1, ts: now });
        save();
      },
      recordPlaySong: function (musicPkg, musicLabel, musicKind, query, songLabel) {
        var now = clock();
        var pkg = safe(musicPkg);
        var mLbl = safe(musicLabel);
        var mKind = safe(musicKind);
        var q = safe(query);
        var sLbl = safe(songLabel) || q;
        if (pkg) {
          state.lastMusicAppPkg = pkg;
          state.currentForegroundPkg = pkg;
          state.lastForegroundTs = now;
        }
        if (mLbl) state.lastMusicAppLabel = mLbl;
        if (mKind) state.lastMusicAppKind = mKind;
        if (q) state.lastPlayedSong = q;
        if (sLbl) state.lastPlayedSongLabel = sLbl;
        state.lastPickedIndex = -1;
        state.lastMusicTs = now;
        state.lastIntent = 'PLAY_SONG';
        state.lastIntentTs = now;
        state.updatedAt = now;
        pushHistory({ action: ACTIONS.PLAY_SONG, app: mLbl, appPkg: pkg, query: q, label: sLbl, contact: '', text: '', platform: mKind, index: -1, ts: now });
        save();
      },
      recordPickItem: function (pkg, index) {
        var now = clock();
        var p = safe(pkg);
        if (p) {
          state.currentForegroundPkg = p;
          state.lastForegroundTs = now;
        }
        state.lastPickedIndex = Math.max(0, Number(index) || 0);
        state.lastPickTs = now;
        state.lastIntent = 'PLAY_VISIBLE_ITEM';
        state.lastIntentTs = now;
        state.updatedAt = now;
        pushHistory({ action: ACTIONS.PICK_ITEM, app: '', appPkg: p, query: '', label: '', contact: '', text: '', platform: '', index: state.lastPickedIndex, ts: now });
        save();
      },
      setLastPickedIndex: function (index) {
        var now = clock();
        state.lastPickedIndex = Number(index);
        state.lastPickTs = now;
        state.updatedAt = now;
        save();
      },
      recordMessage: function (platform, contact, text) {
        var now = clock();
        var plat = safe(platform).toLowerCase() === 'whatsapp' ? 'whatsapp' : 'instagram';
        var c = safe(contact);
        var t = safe(text);
        if (!c && !t) return;
        state.lastMessagePlatform = plat;
        if (c) state.lastMessageContact = c;
        state.lastMessageText = t;
        state.lastMessageTs = now;
        state.lastIntent = 'SEND_MESSAGE';
        state.lastIntentTs = now;
        state.updatedAt = now;
        pushHistory({ action: ACTIONS.SEND_MESSAGE, app: '', appPkg: '', query: '', label: '', contact: c, text: t, platform: plat, index: -1, ts: now });
        save();
      },
      recordSearch: function (pkg, query, isWebSearch) {
        var now = clock();
        var q = safe(query);
        var p = safe(pkg);
        if (!q) return;
        state.lastSearchQuery = q;
        if (p) state.lastSearchPkg = p;
        state.lastPickedIndex = -1;
        state.lastSearchTs = now;
        state.lastIntent = isWebSearch ? 'WEB_SEARCH' : 'SEARCH_IN_APP';
        state.lastIntentTs = now;
        state.updatedAt = now;
        pushHistory({ action: isWebSearch ? ACTIONS.WEB_SEARCH : ACTIONS.SEARCH_IN_APP, app: '', appPkg: p, query: q, label: q, contact: '', text: '', platform: '', index: -1, ts: now });
        save();
      },
      clear: function () {
        state = freshState();
        if (storage && typeof storage.removeItem === 'function') {
          storage.removeItem(PREFS_NAME + ':' + KEY_STATE);
        }
      },
      getState: function () {
        syncMessageTextFromHistory();
        return Object.assign({}, state, { history: state.history.slice() });
      },
      getLastAction: function () {
        return state.history.length ? state.history[state.history.length - 1] : null;
      },
      getLastMessageText: function () {
        syncMessageTextFromHistory();
        return state.lastMessageText;
      },
      nextBelowIndex: function () {
        return state.lastPickedIndex < 0 ? 0 : state.lastPickedIndex + 1;
      },
      nextAboveIndex: function () {
        return state.lastPickedIndex > 0 ? state.lastPickedIndex - 1 : 0;
      }
    };
  }

  var api = {
    PREFS_NAME: PREFS_NAME,
    MAX_HISTORY: MAX_HISTORY,
    ACTIONS: ACTIONS,
    createMiniContext: createMiniContext
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.MiniContext = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
