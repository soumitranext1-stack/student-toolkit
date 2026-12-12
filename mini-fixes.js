/* =====================================================================
   mini-fixes.js — Pure offline JS mirror of MiniFixes.java
   Used for deterministic Node unit testing of Step 5:
   - N-best candidate selection with MiniNlu + STT confidence scores
   - Low-confidence (< 0.6) confirmation trigger
   - Close-intent disambiguation ("Gaana chalau ya search karun?")
   - Corrections memory ("mini_fixes"): learn -> confirm once -> auto-apply
   - "galtiyan batao" & "galtiyan hatao" command parsers
   ===================================================================== */
"use strict";
(function (w) {
  var LOW_CONFIDENCE_THRESHOLD = 0.60;
  var CLOSE_INTENT_MARGIN = 0.12;
  var MAX_FIXES = 60;

  function normalizeKey(raw) {
    if (!raw) return "";
    if (w.MiniNlu && typeof w.MiniNlu.cleanRaw === "function") {
      return w.MiniNlu.cleanRaw(raw).replace(/\s+/g, " ").trim();
    }
    return String(raw).toLowerCase().replace(/[^a-z0-9\s+]/g, " ").replace(/\s+/g, " ").trim();
  }

  function escapeRegex(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function extractCoreDiffPair(heardNorm, correctNorm) {
    var hToks = heardNorm.split(/\s+/);
    var cToks = correctNorm.split(/\s+/);
    var prefix = 0;
    while (prefix < hToks.length && prefix < cToks.length && hToks[prefix] === cToks[prefix]) {
      prefix++;
    }
    var suffix = 0;
    while (
      suffix < hToks.length - prefix &&
      suffix < cToks.length - prefix &&
      hToks[hToks.length - 1 - suffix] === cToks[cToks.length - 1 - suffix]
    ) {
      suffix++;
    }
    var hEnd = hToks.length - suffix;
    var cEnd = cToks.length - suffix;
    if ((prefix > 0 || suffix > 0) && hEnd > prefix && cEnd > prefix) {
      return [hToks.slice(prefix, hEnd).join(" "), cToks.slice(prefix, cEnd).join(" ")];
    }
    return [heardNorm, correctNorm];
  }

  function isListFixesCommand(low) {
    var s = normalizeKey(low);
    if (!s) return false;
    return (
      /^(?:meri\s+|sab\s+|saari\s+|saved\s+)?(galtiyan|galtiyaan|galtiya|galti|mistakes|corrections|fixes|sudhar)\s*(batao|dikhao|sunao|padho|list|kya\s*hain)$/.test(s) ||
      /^(list|show)\s+(fixes|corrections|mistakes)$/.test(s)
    );
  }

  function isClearFixesCommand(low) {
    var s = normalizeKey(low);
    if (!s) return false;
    return (
      /^(?:meri\s+|sab\s+|saari\s+|saved\s+)?(galtiyan|galtiyaan|galtiya|galti|mistakes|corrections|fixes|sudhar)\s*(hatao|hata\s*do|mita\s*do|mitao|delete|delete\s*karo|clear|clear\s*karo|reset|reset\s*karo|saaf\s*karo)$/.test(s) ||
      /^(clear|delete|reset|remove)\s+(all\s+)?(fixes|corrections|mistakes)$/.test(s)
    );
  }

  function parseCorrectionUtterance(raw) {
    if (!raw || !String(raw).trim()) return null;
    var s = normalizeKey(raw);
    var patterns = [
      /^(?:nahi|nahin|nhi|no|nope|galat|arey\s+nahi|are\s+nahi|wo\s+nahi|woh\s+nahi)\s+(?:maine|mene|main|mein|humne)\s+(.+?)\s+(?:bola|kaha|bol\s+raha|bol\s+rahi|bolaa)(?:\s+(?:tha|thi|the|hai|hu|hoon))?$/,
      /^(?:maine|mene)\s+(.+?)\s+(?:bola|kaha)(?:\s+(?:tha|thi|the))$/,
      /^(?:nahi|nahin|nhi|no|galat)\s+(.+?)\s+(?:bola|kaha)\s+(?:tha|thi|the)$/,
      /^(?:nahi|nahin|nhi|no)\s+(?:mera\s+matlab|matlab)\s+(.+?)(?:\s+(?:tha|hai))?$/
    ];
    for (var i = 0; i < patterns.length; i++) {
      var m = patterns[i].exec(s);
      if (m) {
        var x = m[1].trim().replace(/^(?:ki|ke)\s+/, "").trim();
        if (x && x.length <= 80) return x;
      }
    }
    return null;
  }

  function detectSongVsSearchAmbiguity(normalizedText) {
    var s = normalizeKey(normalizedText);
    if (!s) return null;
    if (/\b(nahi|nahin|nhi|mat|kyun|kya|abhi\s+open|khula\s+hai|chal\s+raha)\b/.test(s)) return null;
    if (/^(?:yahan|yaha|isme|ismein|andar|in\s+app)\b/.test(s)) return null;
    var hasMusicWord = /\b(gaana|gana|gane|gaane|song|songs|music|geet)\b/.test(s);
    var hasSearchWord = /\b(search|sarch|serch|dhundo|dhundho|khojo|find)\b/.test(s);
    var hasPlayWord = /\b(chalao|chala|play|lagao|laga|baja|sunao)\b/.test(s);
    var explicitChoice =
      /\b(play|chalao|gaana|song)\s+ya\s+(search|khojo|dhundo)\b/.test(s) ||
      /\b(search|khojo|dhundo)\s+ya\s+(play|chalao|gaana|song)\b/.test(s);
    if ((hasMusicWord && hasSearchWord) || (hasPlayWord && hasSearchWord) || explicitChoice) {
      var q = s
        .replace(/\b(gaana|gana|gane|gaane|song|songs|music|geet|search|sarch|serch|dhundo|dhundho|khojo|find|chalao|chala|play|lagao|laga|baja|sunao|karo|kar|do|de|ya|youtube|par|pe|mein|me|ka|ki|ke)\b/g, " ")
        .replace(/\s+/g, " ")
        .trim();
      return q || null;
    }
    return null;
  }

  function intentLabelHinglish(intent) {
    if (!intent) return "ye kaam karun";
    switch (intent.type) {
      case "PLAY_SONG": return "Gaana chalau";
      case "SEARCH_IN_APP": return "search karun";
      case "OPEN_APP": return "app kholun";
      case "PLAY_VISIBLE_ITEM": return "screen wala video chalau";
      case "SEND_MESSAGE": return "message bhejun";
      case "CALL": return "call lagau";
      case "SCROLL": return "scroll karun";
      case "MEDIA_CONTROL": return "media control karun";
      case "TIMER_ALARM": return "timer ya alarm lagau";
      default: return "ye kaam karun";
    }
  }

  function buildDisambigPrompt(a, b) {
    if (!a || !b) return "Gaana chalau ya search karun?";
    var hasSong = a.type === "PLAY_SONG" || b.type === "PLAY_SONG";
    var hasSearch = a.type === "SEARCH_IN_APP" || b.type === "SEARCH_IN_APP";
    if (hasSong && hasSearch) return "Gaana chalau ya search karun?";
    return intentLabelHinglish(a) + " ya " + intentLabelHinglish(b) + "?";
  }

  function createStore(storage) {
    var store = storage || {
      _m: {},
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(this._m, k) ? this._m[k] : null; },
      setItem: function (k, v) { this._m[k] = String(v); },
      removeItem: function (k) { delete this._m[k]; }
    };
    var fixes = {};
    var order = [];
    var lastHeardRaw = "";
    var lastHeardTs = 0;

    function load() {
      try {
        lastHeardRaw = store.getItem("mini_fixes_last_heard") || "";
        lastHeardTs = Number(store.getItem("mini_fixes_last_ts") || 0);
        var raw = store.getItem("mini_fixes");
        if (!raw) return;
        var arr = JSON.parse(raw);
        fixes = {};
        order = [];
        for (var i = 0; i < arr.length; i++) {
          var o = arr[i];
          var h = normalizeKey(o && o.h);
          var c = o && o.c ? String(o.c).trim() : "";
          if (h && c && h.toLowerCase() !== c.toLowerCase()) {
            fixes[h] = { heard: h, correct: c, confirmedCount: Number(o.n || 0), updatedAt: Number(o.t || 0) };
            order.push(h);
          }
        }
      } catch (e) {}
    }

    function persist() {
      while (order.length > MAX_FIXES) {
        var old = order.shift();
        delete fixes[old];
      }
      var arr = [];
      for (var i = 0; i < order.length; i++) {
        var e = fixes[order[i]];
        if (e) arr.push({ h: e.heard, c: e.correct, n: e.confirmedCount, t: e.updatedAt });
      }
      store.setItem("mini_fixes", JSON.stringify(arr));
      store.setItem("mini_fixes_last_heard", lastHeardRaw);
      store.setItem("mini_fixes_last_ts", String(lastHeardTs));
    }

    load();

    return {
      recordLastHeard: function (raw) {
        var clean = normalizeKey(raw);
        if (!clean) return;
        lastHeardRaw = clean;
        lastHeardTs = Date.now();
        persist();
      },
      getLastHeardRaw: function () { return lastHeardRaw; },
      learnCorrection: function (heardRaw, correctRaw) {
        var hFull = normalizeKey(heardRaw);
        var cFull = normalizeKey(correctRaw);
        if (!hFull || !cFull || hFull === cFull) return null;
        var pair = extractCoreDiffPair(hFull, cFull);
        var hKey = pair[0] && pair[1] && pair[0] !== pair[1] ? pair[0] : hFull;
        var cVal = pair[0] && pair[1] && pair[0] !== pair[1] ? pair[1] : cFull;
        var existing = fixes[hKey];
        var prevConf = existing && existing.correct.toLowerCase() === cVal.toLowerCase() ? existing.confirmedCount : 0;
        fixes[hKey] = { heard: hKey, correct: cVal, confirmedCount: prevConf, updatedAt: Date.now() };
        order = order.filter(function (k) { return k !== hKey; });
        order.push(hKey);
        persist();
        return fixes[hKey];
      },
      markConfirmed: function (heardKey) {
        var k = normalizeKey(heardKey);
        if (fixes[k]) {
          fixes[k].confirmedCount++;
          fixes[k].updatedAt = Date.now();
          persist();
        }
      },
      apply: function (rawInput) {
        var clean = normalizeKey(rawInput);
        if (!clean || order.length === 0) {
          return { original: clean, fixed: clean, changed: false, needsConfirmation: false, matchedKey: "", matchedCorrect: "" };
        }
        if (fixes[clean]) {
          var ex = fixes[clean];
          return {
            original: clean,
            fixed: ex.correct,
            changed: true,
            needsConfirmation: ex.confirmedCount < 1,
            matchedKey: ex.heard,
            matchedCorrect: ex.correct
          };
        }
        var sorted = order.map(function (k) { return fixes[k]; }).filter(Boolean);
        sorted.sort(function (a, b) { return b.heard.length - a.heard.length; });
        var cur = clean;
        var changed = false;
        var needConfirm = false;
        var matchedKey = "";
        var matchedCorrect = "";
        for (var i = 0; i < sorted.length; i++) {
          var e = sorted[i];
          var rx = new RegExp("(^|\\s)" + escapeRegex(e.heard) + "(?=\\s|$)", "g");
          if (rx.test(cur)) {
            cur = cur.replace(rx, function (_, p1) { return p1 + e.correct; });
            changed = true;
            if (!matchedKey) {
              matchedKey = e.heard;
              matchedCorrect = e.correct;
            }
            if (e.confirmedCount < 1) needConfirm = true;
          }
        }
        return { original: clean, fixed: cur, changed: changed, needsConfirmation: needConfirm, matchedKey: matchedKey, matchedCorrect: matchedCorrect };
      },
      listAll: function () { return order.map(function (k) { return fixes[k]; }).filter(Boolean); },
      size: function () { return order.length; },
      clear: function () {
        fixes = {};
        order = [];
        lastHeardRaw = "";
        lastHeardTs = 0;
        persist();
      },
      formatListHinglish: function (callMe) {
        if (order.length === 0) return "Abhi koi galti save nahi hai " + (callMe || "Boss") + ".";
        var parts = [];
        for (var i = 0; i < Math.min(order.length, 8); i++) {
          var e = fixes[order[i]];
          parts.push((i + 1) + ". '" + e.heard + "' matlab '" + e.correct + "'" + (e.confirmedCount >= 1 ? " (auto)" : ""));
        }
        return "Saved galtiyan (" + order.length + "): " + parts.join("; ");
      },
      selectBestCandidate: function (rawCandidates, sttScores, classifyFn) {
        var classify = classifyFn || (w.MiniNlu && w.MiniNlu.classify);
        if (!rawCandidates || !rawCandidates.length || !classify) return null;
        var best = null;
        var secondIntent = null;
        var secondText = "";
        var secondScore = -1;
        var lim = Math.min(rawCandidates.length, 5);
        for (var i = 0; i < lim; i++) {
          var raw = rawCandidates[i];
          if (!raw || !String(raw).trim()) continue;
          var stt = sttScores && i < sttScores.length && sttScores[i] >= 0 && sttScores[i] <= 1 ? sttScores[i] : -1;
          var fixRes = this.apply(raw);
          var candText = fixRes.changed ? fixRes.fixed : normalizeKey(raw);
          var intent = classify(candText);
          var combined;
          var effConf;
          if (intent.type !== "UNKNOWN") {
            if (stt >= 0) {
              combined = 0.65 * intent.confidence + 0.35 * stt;
              effConf = Math.min(intent.confidence, stt);
            } else {
              combined = intent.confidence - i * 0.02;
              effConf = intent.confidence;
            }
            if (fixRes.changed) combined += 0.04;
          } else {
            combined = stt >= 0 ? 0.30 * stt : Math.max(0.05, 0.20 - i * 0.03);
            effConf = stt >= 0 ? stt : 0;
          }
          if (!best || combined > best.combinedScore) {
            if (best && best.intent.type !== "UNKNOWN" && intent.type !== best.intent.type) {
              secondIntent = best.intent;
              secondText = best.effectiveText;
              secondScore = best.combinedScore;
            }
            best = {
              rawText: raw,
              effectiveText: candText,
              intent: intent,
              sttConfidence: stt,
              combinedScore: combined,
              effectiveConfidence: effConf,
              fixApplied: fixRes,
              hasCloseAlternative: false,
              closeAltIntent: null,
              closeAltText: "",
              disambigPrompt: "",
              disambigQuery: ""
            };
          } else if (intent.type !== "UNKNOWN" && intent.type !== best.intent.type && combined > secondScore) {
            secondIntent = intent;
            secondText = candText;
            secondScore = combined;
          }
        }
        if (!best) return null;
        var songVsSearch = detectSongVsSearchAmbiguity(best.effectiveText);
        if (songVsSearch) {
          best.hasCloseAlternative = true;
          best.closeAltIntent = { type: "SEARCH_IN_APP", slots: { query: songVsSearch }, confidence: 0.85 };
          best.closeAltText = "yahan search karo " + songVsSearch;
          best.disambigPrompt = "Gaana chalau ya search karun?";
          best.disambigQuery = songVsSearch;
          return best;
        }
        if (
          best.intent.type !== "UNKNOWN" &&
          secondIntent &&
          secondIntent.type !== "UNKNOWN" &&
          secondIntent.type !== best.intent.type &&
          best.combinedScore - secondScore <= CLOSE_INTENT_MARGIN
        ) {
          best.hasCloseAlternative = true;
          best.closeAltIntent = secondIntent;
          best.closeAltText = secondText;
          best.disambigPrompt = buildDisambigPrompt(best.intent, secondIntent);
          best.disambigQuery =
            (best.intent.slot && best.intent.slot("query")) ||
            (secondIntent.slot && secondIntent.slot("query")) ||
            best.effectiveText;
        }
        return best;
      }
    };
  }

  w.MiniFixes = {
    LOW_CONFIDENCE_THRESHOLD: LOW_CONFIDENCE_THRESHOLD,
    CLOSE_INTENT_MARGIN: CLOSE_INTENT_MARGIN,
    normalizeKey: normalizeKey,
    extractCoreDiffPair: extractCoreDiffPair,
    isListFixesCommand: isListFixesCommand,
    isClearFixesCommand: isClearFixesCommand,
    parseCorrectionUtterance: parseCorrectionUtterance,
    detectSongVsSearchAmbiguity: detectSongVsSearchAmbiguity,
    buildDisambigPrompt: buildDisambigPrompt,
    createStore: createStore
  };
})(typeof window !== "undefined" ? window : globalThis);
