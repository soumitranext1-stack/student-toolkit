/* =====================================================================
   mini-personal-store.js — Pure offline JS mirror of MiniPersonalStore.java
   Used by web Mini Settings (browser fallback + validation) and Node tests:
   - Contacts/Nicknames: nickname -> Instagram username/display name
   - Routines: fixed action menu (torch_off, music_pause, set_alarm, set_timer, open_app, volume)
   - Two default routines: "good night" and "padhai mode" (25 min timer, music pause, torch off)
   ===================================================================== */
"use strict";
(function (w) {
  var VALID_ACTIONS = ["torch_off", "music_pause", "set_alarm", "set_timer", "open_app", "volume"];

  function normKey(s) {
    if (!s) return "";
    return String(s).toLowerCase().replace(/[^a-z0-9\s_.:]/g, " ").replace(/\s+/g, " ").trim();
  }

  function levenshtein(a, b) {
    a = String(a || "");
    b = String(b || "");
    var m = a.length, n = b.length;
    if (m === 0) return n;
    if (n === 0) return m;
    var prev = new Array(n + 1);
    var curr = new Array(n + 1);
    for (var j = 0; j <= n; j++) prev[j] = j;
    for (var i = 1; i <= m; i++) {
      curr[0] = i;
      for (var j2 = 1; j2 <= n; j2++) {
        var cost = a.charAt(i - 1) === b.charAt(j2 - 1) ? 0 : 1;
        curr[j2] = Math.min(curr[j2 - 1] + 1, prev[j2] + 1, prev[j2 - 1] + cost);
      }
      var tmp = prev; prev = curr; curr = tmp;
    }
    return prev[n];
  }

  function defaultRoutines() {
    return [
      {
        id: "good_night",
        name: "good night",
        actions: [
          { type: "torch_off", value: "" },
          { type: "music_pause", value: "" },
          { type: "volume", value: "15" }
        ]
      },
      {
        id: "padhai_mode",
        name: "padhai mode",
        actions: [
          { type: "set_timer", value: "25" },
          { type: "music_pause", value: "" },
          { type: "torch_off", value: "" }
        ]
      }
    ];
  }

  function sanitizeContacts(list) {
    if (!Array.isArray(list)) return [];
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (!c) continue;
      var nick = String(c.nickname || "").trim();
      var tgt = String(c.target || "").trim();
      if (nick && tgt) out.push({ nickname: nick, target: tgt });
    }
    return out;
  }

  function sanitizeRoutines(list) {
    if (!Array.isArray(list)) return defaultRoutines();
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (!r || !String(r.name || "").trim()) continue;
      var name = String(r.name).trim();
      var id = String(r.id || "").trim() || normKey(name).replace(/\s+/g, "_");
      var acts = [];
      var rawActs = Array.isArray(r.actions) ? r.actions : [];
      for (var j = 0; j < rawActs.length; j++) {
        var a = rawActs[j];
        if (!a) continue;
        var t = String(a.type || "").trim().toLowerCase();
        var v = String(a.value == null ? "" : a.value).trim();
        if (VALID_ACTIONS.indexOf(t) >= 0) acts.push({ type: t, value: v });
      }
      if (acts.length) out.push({ id: id, name: name, actions: acts });
    }
    return out.length ? out : defaultRoutines();
  }

  function resolveContact(contacts, spokenName) {
    var sp = String(spokenName || "").trim();
    var q = normKey(sp);
    if (!q || !Array.isArray(contacts)) {
      return { spoken: sp, target: sp, matchedNickname: "", resolvedFromSaved: false };
    }
    for (var i = 0; i < contacts.length; i++) {
      if (normKey(contacts[i].nickname) === q) {
        return { spoken: sp, target: contacts[i].target, matchedNickname: contacts[i].nickname, resolvedFromSaved: true };
      }
    }
    var best = null, bestDist = 99;
    for (var j = 0; j < contacts.length; j++) {
      var nk = normKey(contacts[j].nickname);
      if (nk.length < 3 || q.length < 3) continue;
      if (q.charAt(0) !== nk.charAt(0)) continue;
      if (Math.abs(q.length - nk.length) > 1) continue;
      var d = levenshtein(q, nk);
      var maxD = nk.length >= 6 ? 2 : 1;
      if (d <= maxD && d < bestDist) { bestDist = d; best = contacts[j]; }
    }
    if (best) {
      return { spoken: sp, target: best.target, matchedNickname: best.nickname, resolvedFromSaved: true };
    }
    return { spoken: sp, target: sp, matchedNickname: "", resolvedFromSaved: false };
  }

  function matchRoutineFromVoice(routines, spokenLow) {
    var s = normKey(spokenLow);
    if (!s || !Array.isArray(routines)) return null;
    var mentionsRoutine = /\b(routine|routin|rutin|rutine)\b/.test(s);
    var mentionsMode = /\b(mode)\b/.test(s);
    var hasRunVerb = /\b(chalao|chala\s*do|chala\s*de|start|shuru|on\s*karo|on\s*kar\s*do|laga\s*do|lagao|run)\b/.test(s);
    if (!mentionsRoutine && !mentionsMode && !hasRunVerb) return null;

    var stripped = s
      .replace(/\b(routine|routin|rutin|rutine|chalao|chala\s*do|chala\s*de|start\s*karo|start|shuru\s*karo|shuru|on\s*karo|on\s*kar\s*do|laga\s*do|lagao|run|karo|kar\s*do|kar|mera|meri|please|bhai|yaar|sir|mini)\b/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (!stripped) return null;

    for (var i = 0; i < routines.length; i++) {
      var rn = normKey(routines[i].name);
      if (rn && rn === stripped) {
        if (rn === "good night" && !mentionsRoutine && !hasRunVerb) continue;
        return routines[i];
      }
    }
    if (mentionsRoutine || mentionsMode) {
      var best = null, bestDist = 99;
      for (var j = 0; j < routines.length; j++) {
        var rn2 = normKey(routines[j].name);
        if (!rn2) continue;
        if (stripped.indexOf(rn2) >= 0 || rn2.indexOf(stripped) >= 0) return routines[j];
        var d = levenshtein(stripped, rn2);
        if (d <= 2 && d < bestDist) { bestDist = d; best = routines[j]; }
      }
      return best;
    }
    return null;
  }

  function formatActionLabel(a) {
    if (!a) return "";
    switch (a.type) {
      case "torch_off": return "🔦 Torch off";
      case "music_pause": return "⏸️ Music pause";
      case "set_alarm": return "⏰ Alarm " + (a.value || "07:00");
      case "set_timer": return "⏱️ Timer " + (a.value || "25") + " min";
      case "open_app": return "📱 Open " + (a.value || "App");
      case "volume": return "🔊 Volume " + (a.value || "20") + "%";
      default: return a.type;
    }
  }

  w.MiniPersonalStore = {
    VALID_ACTIONS: VALID_ACTIONS,
    defaultRoutines: defaultRoutines,
    sanitizeContacts: sanitizeContacts,
    sanitizeRoutines: sanitizeRoutines,
    resolveContact: resolveContact,
    matchRoutineFromVoice: matchRoutineFromVoice,
    formatActionLabel: formatActionLabel
  };
})(typeof window !== "undefined" ? window : globalThis);
