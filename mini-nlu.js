/* =====================================================================
   mini-nlu.js — Exact JS mirror of MiniNlu.java for automated Node unit testing
   of all 150+ Hinglish phrases in docs/NLU_EXAMPLES.md (JVM-free CI check).
   ===================================================================== */
"use strict";
(function (w) {

const DEVA_CONS = {
  "\u0915": "k", "\u0916": "kh", "\u0917": "g", "\u0918": "gh", "\u0919": "ng",
  "\u091A": "ch", "\u091B": "chh", "\u091C": "j", "\u091D": "jh", "\u091E": "n",
  "\u091F": "t", "\u0920": "th", "\u0921": "d", "\u0922": "dh", "\u0923": "n",
  "\u0924": "t", "\u0925": "th", "\u0926": "d", "\u0927": "dh", "\u0928": "n",
  "\u092A": "p", "\u092B": "ph", "\u092C": "b", "\u092D": "bh", "\u092E": "m",
  "\u092F": "y", "\u0930": "r", "\u0932": "l", "\u0935": "v", "\u0936": "sh",
  "\u0937": "sh", "\u0938": "s", "\u0939": "h",
  "\u0958": "q", "\u0959": "kh", "\u095A": "g", "\u095B": "z",
  "\u095C": "r", "\u095D": "rh", "\u095E": "f", "\u0933": "l"
};
const DEVA_VOW = {
  "\u0905": "a", "\u0906": "a", "\u0907": "i", "\u0908": "i",
  "\u0909": "u", "\u090A": "u", "\u090B": "ri", "\u090F": "e",
  "\u0910": "ai", "\u0913": "o", "\u0914": "au", "\u0911": "o", "\u090D": "e"
};
const DEVA_MATRA = {
  "\u093E": "a", "\u093F": "i", "\u0940": "i", "\u0941": "u",
  "\u0942": "u", "\u0943": "ri", "\u0947": "e", "\u0948": "ai",
  "\u094B": "o", "\u094C": "au", "\u0949": "o", "\u0945": "e"
};

function devaToRoman(text) {
  if (!text) return "";
  const s = String(text);
  let hasDeva = false;
  for (let i = 0; i < s.length; i++) {
    const code = s.charCodeAt(i);
    if (code >= 0x0900 && code <= 0x097F) { hasDeva = true; break; }
  }
  if (!hasDeva) return s.trim();
  let out = "";
  const len = s.length;
  for (let i = 0; i < len; i++) {
    const ch = s[i];
    const code = s.charCodeAt(i);
    if (code >= 0x0966 && code <= 0x096F) {
      out += String(code - 0x0966);
      continue;
    }
    if (DEVA_VOW[ch]) { out += DEVA_VOW[ch]; continue; }
    if (ch === "\u0902" || ch === "\u0901") { out += "n"; continue; }
    if (ch === "\u0903") { out += "h"; continue; }
    if (ch === "\u0964" || ch === "\u0965") { out += " "; continue; }
    if (ch === "\u200c" || ch === "\u200d" || ch === "\u093C") continue;
    if (DEVA_CONS[ch]) {
      let r = DEVA_CONS[ch];
      let j = i + 1;
      if (j < len && s[j] === "\u093C") {
        if (ch === "\u091C") r = "z";
        else if (ch === "\u092B") r = "f";
        else if (ch === "\u0915") r = "q";
        j++;
      }
      const next = j < len ? s[j] : "";
      if (next === "\u094D") { out += r; i = j; continue; }
      if (next && DEVA_MATRA[next]) { out += r + DEVA_MATRA[next]; i = j; continue; }
      const nextCode = j < len ? s.charCodeAt(j) : 0;
      const atEnd = j >= len || !(nextCode >= 0x0900 && nextCode <= 0x097F)
        || next === "\u0902" || next === "\u0901" || next === "\u0964";
      out += r;
      if (!atEnd) out += "a";
      i = j - 1;
      continue;
    }
    if (DEVA_MATRA[ch]) { out += DEVA_MATRA[ch]; continue; }
    out += ch;
  }
  return out.replace(/\s+/g, " ").trim();
}

const SPELLING_MAP = {};
function putAll(canonical, variants) {
  for (const v of variants) SPELLING_MAP[v] = canonical;
}

putAll("neeche", ["niche", "neeche", "nichay", "neche", "nichhe", "neechay", "nichey", "below"]);
putAll("upar", ["upar", "ooper", "oopar", "upper", "uppar", "uper"]);
putAll("wala", ["wala", "vala", "waala", "vaala", "wali", "vali", "waali", "vaali", "wale", "vale", "waale"]);
putAll("video", ["video", "vidiyo", "vedio", "vidio", "vido", "vedeo", "videos", "vidyos", "vidyo", "vdo"]);
putAll("screen", ["screen", "skrin", "scrin", "iskrin", "skreen", "scren", "iscreen"]);
putAll("dikh", ["dikh", "deekh", "dikha", "dikhai", "dikhayi", "visible", "nazar"]);
putAll("saamne", ["saamne", "samne", "saamane", "samane"]);
putAll("result", ["result", "results", "rizalt"]);

putAll("pehla", ["pehla", "pahla", "pehle", "pahle", "pehela", "first", "1st"]);
putAll("dusra", ["dusra", "doosra", "dusre", "doosre", "dusara", "second", "2nd"]);
putAll("teesra", ["teesra", "tisra", "teesre", "tisre", "third", "3rd"]);
putAll("chautha", ["chautha", "chotha", "chauthe", "fourth", "4th"]);
putAll("paanchva", ["paanchva", "panchva", "paanchwa", "panchwa", "fifth", "5th"]);
putAll("last", ["last", "aakhri", "akhri", "aakhiri", "akhiri"]);

putAll("chalao", ["chalao", "chalau", "chalu", "chaloo", "chala", "chla", "play", "lagao", "laga", "bajao", "baja", "sunao", "suna"]);
putAll("kholo", ["kholo", "khol", "kholdo", "kholde", "kholna", "open", "launch"]);
putAll("bhejo", ["bhejo", "bhej", "bhejna", "vaj", "vej", "bhaj", "send"]);
putAll("message", ["message", "massage", "msage", "masage", "mesage", "messege", "messej", "mesaj", "msg", "dm", "text"]);
putAll("search", ["search", "sarch", "serch", "dhundo", "khojo"]);
putAll("scroll", ["scroll", "skrol", "scrol", "skroll"]);
putAll("swipe", ["swipe", "swaip", "svaip"]);

putAll("gaana", ["gaana", "gana", "gane", "gaane", "song", "songs", "geet", "sangeet", "bhajan", "track", "music", "myuzik"]);
putAll("youtube", ["youtube", "utube", "yutyub", "yt"]);
putAll("vanced", ["vanced", "vanished", "vanish", "vance", "banced", "bance", "vansh"]);
putAll("revanced", ["revanced", "revanished", "rvx"]);
putAll("spotify", ["spotify", "spotifi", "spotfy", "ispotify"]);
putAll("instagram", ["instagram", "insta", "instgram", "instagrm", "instagaram"]);
putAll("whatsapp", ["whatsapp", "watsapp", "whatsap", "watsap", "whatsp", "vhatsapp", "vhatsaep", "watsp"]);
putAll("pause", ["pause", "paws", "paush", "paus"]);
putAll("resume", ["resume", "rezyum", "rijyum", "resum"]);

putAll("debug", ["debug", "dibag", "debag", "deebag", "diagnose", "dayagnos", "diagnos"]);
putAll("status", ["status", "stetas", "statas", "stetus"]);
putAll("torch", ["torch", "tourch", "torcha", "flashlight"]);
putAll("volume", ["volume", "volyum", "awaaz", "awaz", "aawaz"]);
putAll("bluetooth", ["bluetooth", "blutooth", "blututh", "blutoth"]);
putAll("battery", ["battery", "baitri", "batry"]);
putAll("timer", ["timer", "taimar"]);
putAll("alarm", ["alarm", "alaram"]);
putAll("wahi", ["wahi", "wohi", "vahi", "vohi", "same"]);
putAll("dobara", ["dobara", "dubara", "phirse", "again"]);
putAll("bhool", ["bhool", "bhul", "forget"]);

const FUZZY_KEYWORDS = [
  "neeche", "upar", "wala", "video", "screen", "chalao", "pehla", "dusra",
  "teesra", "chautha", "paanchva", "aakhri", "dikh", "gaana", "music",
  "youtube", "vanced", "revanced", "spotify", "instagram", "whatsapp",
  "message", "search", "scroll", "swipe", "status", "debug", "diagnose",
  "pause", "resume", "previous", "agla", "pichla", "kholo", "bhejo",
  "timer", "alarm", "bluetooth", "brightness", "hotspot", "flashlight",
  "volume", "battery", "weather", "mausam", "calculator", "accessibility"
];

const KNOWN_APPS = [
  "youtube vanced", "youtube revanced", "youtube music", "google pay", "play store",
  "instagram", "insta", "whatsapp", "youtube", "vanced", "revanced", "rvx",
  "spotify", "jiosaavn", "saavn", "wynk", "facebook", "chrome", "telegram",
  "snapchat", "pinterest", "railone", "paytm", "phonepe", "gpay", "settings",
  "calculator", "camera", "gallery", "photos", "maps", "gmail", "netflix",
  "hotstar", "twitter", "linkedin", "bgmi", "clock", "contacts", "messages"
];

const FILLER_WORDS = new Set([
  "bhai", "bhaiya", "yaar", "yar", "sir", "boss", "mini", "jarvis",
  "please", "pls", "plz", "zara", "jara", "jo", "abhi", "na", "to", "toh"
]);

const SENTENCE_VERBS_AND_NOISE = new Set([
  "hai", "hain", "ho", "tha", "thi", "the", "nahi", "nahin", "nhi", "mat", "not", "no", "yes", "haan",
  "raha", "rahi", "rahe", "dikh", "chalao", "chala", "chalu", "play", "lagao", "laga", "bajao", "sunao",
  "kholo", "khol", "open", "launch", "start", "bhejo", "bhej", "send", "likho", "likh", "karo", "kar", "karna",
  "jao", "aao", "dekho", "batao", "bolo", "suno", "ruko", "roko", "band", "hatao", "mitao", "padho", "dabao",
  "search", "dhundo", "khojo", "video", "screen", "wala", "usko", "usako", "isko", "jo", "abhi", "bhai", "yaar",
  "kya", "kyun", "kaise", "kab", "kahan", "kaun", "gaana", "song", "music", "result", "scroll", "swipe", "pause",
  "resume", "next", "neeche", "upar", "pehla", "dusra", "teesra", "chautha", "last", "aakhri", "hit", "this", "that",
  "dobara", "wahi", "bhool", "context", "reset"
]);

function levenshtein(a, b) {
  a = a || "";
  b = b || "";
  const la = a.length;
  const lb = b.length;
  if (la === 0) return lb;
  if (lb === 0) return la;
  let prev = new Array(lb + 1);
  let curr = new Array(lb + 1);
  for (let j = 0; j <= lb; j++) prev[j] = j;
  for (let i = 1; i <= la; i++) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= lb; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }
  return prev[lb];
}

function cleanRaw(raw) {
  if (!raw) return "";
  let s = devaToRoman(raw)
    .toLowerCase()
    .replace(/(\d)\.(\d)/g, "$1dotnumx$2")
    .replace(/(\d):(\d{2})/g, "$1colonx$2")
    .replace(/[^a-z0-9\s+]/g, " ")
    .replace(/dotnumx/g, ".")
    .replace(/colonx/g, ":")
    .replace(/\s+/g, " ")
    .trim();
  s = s.replace(/^(?:hey|ok|okay|hi|hello|oye|suno)\s+(?:mini|jarvis)\s+/, "");
  s = s.replace(/^(?:mini|jarvis)\s+/, "").trim();
  s = s.replace(/\byou\s+tube\b/g, "youtube");
  s = s.replace(/\binsta\s+gram\b/g, "instagram");
  s = s.replace(/\bwhats\s+app\b/g, "whatsapp");
  s = s.replace(/\bwhat\s+s\s+app\b/g, "whatsapp");
  s = s.replace(/\bsnap\s+chat\b/g, "snapchat");
  s = s.replace(/\btele\s+gram\b/g, "telegram");
  s = s.replace(/\bface\s+book\b/g, "facebook");
  s = s.replace(/\bpay\s+tm\b/g, "paytm");
  s = s.replace(/\bphone\s+pe\b/g, "phonepe");
  s = s.replace(/\bg\s+pay\b/g, "gpay");
  s = s.replace(/\bre\s+vanced\b/g, "revanced");
  s = s.replace(/\bre\s+vanished\b/g, "revanced");
  s = s.replace(/\bwi\s+fi\b/g, "wifi");
  s = s.replace(/\bwai\s+fai\b/g, "wifi");
  s = s.replace(/\bblue\s+tooth\b/g, "bluetooth");
  s = s.replace(/\bhot\s+spot\b/g, "hotspot");
  s = s.replace(/\bflash\s+light\b/g, "flashlight");
  s = s.replace(/\bd\s+bug\b/g, "debug");
  s = s.replace(/\bde\s+bug\b/g, "debug");
  s = s.replace(/\bupar\s*wala\b/g, "upar wala");
  s = s.replace(/\bneeche\s*wala\b/g, "neeche wala");
  s = s.replace(/\bniche\s*vala\b/g, "neeche wala");
  s = s.replace(/\bniche\s*wala\b/g, "neeche wala");
  return s.replace(/\s+/g, " ").trim();
}

function canonicalToken(tok) {
  if (!tok) return "";
  if (SPELLING_MAP[tok]) return SPELLING_MAP[tok];
  const len = tok.length;
  if (len < 4) return tok;
  const maxDist = len <= 6 ? 1 : 2;
  let best = null;
  let bestDist = maxDist + 1;
  for (const kw of FUZZY_KEYWORDS) {
    if (Math.abs(kw.length - len) > maxDist) continue;
    const d = levenshtein(tok, kw);
    if (d < bestDist) {
      bestDist = d;
      best = kw;
    }
  }
  return best || tok;
}

function normalize(raw) {
  let s = cleanRaw(raw);
  if (!s) return "";
  s = s.replace(/\b(?:chala\s+do|chala\s+de|chala\s+dena|laga\s+do|laga\s+de|play\s+karo|play\s+kar\s+do|baja\s+do|suna\s+do)\b/g, "chalao");
  s = s.replace(/\b(?:khol\s+do|khol\s+de|open\s+karo|open\s+kar\s+do)\b/g, "kholo");
  s = s.replace(/\b(?:bhej\s+do|bhej\s+de|send\s+karo|send\s+kar\s+do)\b/g, "bhejo");
  const out = [];
  for (const tok of s.split(/\s+/)) {
    if (!tok || FILLER_WORDS.has(tok)) continue;
    const canon = canonicalToken(tok);
    if (!canon || FILLER_WORDS.has(canon)) continue;
    out.push(canon);
  }
  return out.join(" ");
}

function isSafeAppCandidate(rawPhrase) {
  const clean = cleanRaw(rawPhrase);
  if (!clean) return false;
  if (KNOWN_APPS.includes(clean)) return true;
  const rawTokens = clean.split(/\s+/);
  if (rawTokens.length > 3) return false;
  for (const rt of rawTokens) {
    const ct = canonicalToken(rt);
    if (SENTENCE_VERBS_AND_NOISE.has(rt) || SENTENCE_VERBS_AND_NOISE.has(ct)) return false;
  }
  return true;
}

function isExtraStopword(t) {
  return (
    t === "ka" || t === "ki" || t === "ke" || t === "ko" ||
    t === "par" || t === "pe" || t === "me" || t === "mein" ||
    t === "hai" || t === "hain" || t === "ho" || t === "se" ||
    t === "ek" || t === "bhi" || t === "kar" || t === "karo" ||
    t === "do" || t === "de" || t === "raha" || t === "rahi" ||
    t === "rahe" || t === "ye" || t === "yeh" || t === "yah" ||
    t === "wo" || t === "woh" || t === "usko" || t === "usako" ||
    t === "isko" || t === "isako" || t === "use" || t === "ise"
  );
}

function hasNegationOrConfusion(clean) {
  return /\b(nahi\s*hai|nahin\s*hai|nhi\s*hai|open\s*hai\s*nahi|open\s*hai\s*nahin|khula\s*nahi|khula\s*nahin|kaam\s*nahi|samajh\s*nahi|nahi\s*chal|nahin\s*chal|mat\s*chala|mat\s*khol)\b/.test(clean);
}

function looksLikeStateStatement(clean) {
  return /\b(open\s+hai|khula\s+hai|band\s+hai|chal\s+raha\s+hai|chal\s+rahi\s+hai|video\s+hai|kya\s+hai|kyun\s+nahi|kaisa\s+hai|kya\s+hua)\b/.test(clean);
}

function makeIntent(type, slots, confidence, normalized) {
  const cleanSlots = {};
  if (slots) {
    for (const k of Object.keys(slots)) {
      if (slots[k]) cleanSlots[k] = String(slots[k]);
    }
  }
  return {
    type: type || "UNKNOWN",
    slots: cleanSlots,
    confidence: Math.max(0, Math.min(1, Number(confidence) || 0)),
    normalized: normalized || "",
    slot(k) { return cleanSlots[k] || ""; }
  };
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function classify(rawInput) {
  const clean = cleanRaw(rawInput);
  const norm = normalize(rawInput);
  if (!clean) return makeIntent("UNKNOWN", {}, 0, "");

  const rawTokens = clean.split(/\s+/);
  const normTokens = norm ? norm.split(/\s+/) : [];
  const canonSet = new Set(normTokens);
  const core = normTokens.filter((t) => !isExtraStopword(t));

  // 1. STATUS
  if (
    /^(status|debug|check\s*karo|kya\s*problem|kya\s*dikh\s*raha|build\s*tag|mini\s*status|mini\s*debug|jarvis\s*status|jarvis\s*debug|phone\s*status|accessibility\s*status)$/.test(norm) ||
    (normTokens.length === 1 && (normTokens[0] === "status" || normTokens[0] === "debug")) ||
    (normTokens.length <= 4 && (norm.includes("status") || norm.includes("debug")) && !clean.includes("whatsapp") && !clean.includes("relationship") && !clean.includes("bots"))
  ) {
    return makeIntent("STATUS", {}, 0.98, norm);
  }

  // 1B. RESET_CONTEXT
  if (/\b(reset\s*context|context\s*reset|context\s*clear|clear\s*context|sab\s*(kuch\s*)?(bhool|bhul)\s*jao|yaadasht\s*(mitao|clear|saaf|reset)|memory\s*(clear|reset)|forget\s*(everything|all|context))\b/.test(clean)) {
    return makeIntent("RESET_CONTEXT", {}, 0.98, norm);
  }

  // 1C. CONTEXT REPEAT SONG ("wahi gaana dobara chalao", "wahi gaana phir se")
  if (!hasNegationOrConfusion(clean) && canonSet.has("gaana")) {
    const hasRepeatWord = /\b(dobara|dubara|phir\s*se|fir\s*se|phirse|again|ek\s*baar\s*aur)\b/.test(clean);
    const hasSameWord = /\b(wahi|wohi|vahi|vohi|same)\b/.test(clean);
    const hasPlay = canonSet.has("chalao");
    if (
      (hasSameWord && (hasRepeatWord || hasPlay || /\b(wahi|wohi|vahi|vohi|same)\s+(gaana|gana|song|music|track)\b/.test(clean))) ||
      (hasRepeatWord && (hasPlay || /\b(gaana|gana|song|music|track)\s+(dobara|dubara|phir\s*se|fir\s*se|again)\b/.test(clean)))
    ) {
      let repApp = "";
      if (canonSet.has("revanced")) repApp = "revanced";
      else if (canonSet.has("vanced")) repApp = "vanced";
      else if (/\b(youtube\s*music|yt\s*music|vanced\s*music|revanced\s*music)\b/.test(clean)) repApp = "yt_music";
      else if (canonSet.has("spotify")) repApp = "spotify";
      else if (/\b(jiosaavn|saavn|savan)\b/.test(clean)) repApp = "jiosaavn";
      else if (/\b(wynk|wink)\b/.test(clean)) repApp = "wynk";
      else if (canonSet.has("youtube")) repApp = "youtube";
      const slots = { repeat: "last" };
      if (repApp) slots.app = repApp;
      return makeIntent("PLAY_SONG", slots, 0.96, norm);
    }
  }

  // 1D. CONTEXT REPEAT ACTION ("dobara", "dobara karo", "phir se karo")
  if (!hasNegationOrConfusion(clean) && !/\b(bol|bolo|bola|kaha|suna)\b/.test(clean)) {
    if (
      /^(dobara|dubara|phir\s*se|fir\s*se|phirse|again|ek\s*baar\s*aur)(\s+(karo|kar\s*do|kar\s*de|chalao|chala\s*do))?$/.test(clean) ||
      /^(wahi|wohi|vahi|vohi|same)(\s+(kaam|action|cheez|chiz))?\s+(dobara|dubara|phir\s*se|fir\s*se|phirse|again)(\s+(karo|kar\s*do|kar\s*de|chalao|chala\s*do))?$/.test(clean) ||
      /^(repeat\s*(last\s*)?(action|command)|last\s*(action|command)\s*(dobara|repeat|phir\s*se)(\s*karo)?)$/.test(clean)
    ) {
      return makeIntent("REPEAT_ACTION", { target: "last" }, 0.95, norm);
    }
  }

  // 2. TIMER_ALARM
  if (/\b(pomodoro|padhai\s*timer|study\s*timer|study\s*mode)\b/.test(clean)) {
    return makeIntent("TIMER_ALARM", { action: "timer", number: "25 min" }, 0.95, norm);
  }
  if (/\b(minute|min|mint|ghanta|ghante|hour)\s*(baad|bad|ke\s*baad)\b.*\b(band|pause|stop|bandh)\b/.test(clean)) {
    const dm = /(\d+|ek|do|teen|char|chaar|paanch|panch|das|pandrah|bees|tees)\s*(minute|min|mint|ghanta|ghante|hour)/.exec(clean);
    return makeIntent("TIMER_ALARM", { action: "timer", number: dm ? `${dm[1]} ${dm[2]}` : "" }, 0.92, norm);
  }
  if (canonSet.has("timer") && !hasNegationOrConfusion(clean)) {
    const m = /(\d+|ek|do|teen|char|chaar|paanch|panch|das|pandrah|bees|tees|pachas|saath)\s*(second|sec|minute|min|mint|ghanta|ghante|hour|hr)/.exec(clean);
    return makeIntent("TIMER_ALARM", { action: "timer", number: m ? `${m[1]} ${m[2]}` : "" }, 0.94, norm);
  }
  if (canonSet.has("alarm") && !hasNegationOrConfusion(clean)) {
    const m = /(\d{1,2}(?::\d{2})?|ek|do|teen|char|chaar|paanch|panch|chhe|saat|aath|nau|das|gyarah|barah)\s*(?:baje|am|pm)?/.exec(clean);
    return makeIntent("TIMER_ALARM", { action: "alarm", number: m ? m[1] : "" }, 0.94, norm);
  }

  // 3. CALC
  const arith = /(\d+(?:\.\d+)?|ek|do|teen|char|chaar|paanch|panch|chhe|saat|aath|nau|das|bees|pachas|sau)\s*(plus|jod|add|\+|minus|ghata|ghatao|guna|into|multiply|times|bhag|divide|divided\s*by)\s*(\d+(?:\.\d+)?|ek|do|teen|char|chaar|paanch|panch|chhe|saat|aath|nau|das|bees|pachas|sau)/.exec(clean);
  if (arith) {
    return makeIntent("CALC", { query: arith[0].trim(), number: arith[1] }, 0.96, norm);
  }
  const pct = /(\d+(?:\.\d+)?)\s*(?:percent|pratishat|prtishat)\s*(?:of|ka|ki)\s*(\d+(?:\.\d+)?)/.exec(clean);
  if (pct) {
    return makeIntent("CALC", { query: pct[0].trim(), number: pct[1] }, 0.95, norm);
  }
  const tbl = /(\d{1,3}|ek|do|teen|char|chaar|paanch|panch|chhe|saat|aath|nau|das|barah|pandrah|bees)\s*(?:ka|ki|ke)\s*(?:table|pahada)|table\s*(?:of\s*)?(\d{1,3})/.exec(clean);
  if (tbl) {
    const num = tbl[1] || tbl[2];
    return makeIntent("CALC", { query: `${num} ka table`, number: num }, 0.94, norm);
  }

  // 4. NOTE
  const saveNote = /^(?:yaad\s*rakho|yaad\s*rakhna|note\s*karo|note\s*kar\s*lo|note\s*likho)\s+(?:ki\s+)?(.+)$/.exec(clean);
  if (saveNote) {
    return makeIntent("NOTE", { action: "save", text: saveNote[1].trim() }, 0.95, norm);
  }
  if (/\b(kya\s*yaad\s*rakha|notes\s*sunao|mere\s*notes|yaad\s*dilao|notes\s*batao|note\s*batao|note\s*sunao)\b/.test(clean)) {
    return makeIntent("NOTE", { action: "read" }, 0.94, norm);
  }
  if (/\b(notes\s*(delete|clear|hatao|mita)|sab\s*notes\s*(hatao|mita|delete)|note\s*delete)\b/.test(clean)) {
    return makeIntent("NOTE", { action: "clear" }, 0.94, norm);
  }

  // 5. CALL
  if (!hasNegationOrConfusion(clean)) {
    const numCall = /\b(?:call|dial|phone)\b.*?(\+?\d[\d\s]{5,14})|(\+?\d[\d\s]{5,14}).*?\b(?:call|dial)\b/.exec(clean);
    if (numCall) {
      const digits = (numCall[1] || numCall[2]).replace(/\s+/g, "");
      return makeIntent("CALL", { number: digits }, 0.96, norm);
    }
    const cn1 = /^(.+?)\s+ko\s+(?:call|phone)\s*(?:karo|kar\s*do|lagao|laga\s*do|milao)?$/.exec(clean);
    const cn2 = /^(?:call|phone\s*lagao|dial)\s+([a-z][a-z\s]{1,24})$/.exec(clean);
    let cName = cn1 ? cn1[1].trim() : (cn2 ? cn2[1].trim() : null);
    if (cName && !/\b(volume|silent|lock|off|band|settings|slow|me|mein|par|pe|ka|ki|ke|hai)\b/.test(cName)) {
      cName = cName.replace(/\b(bhai|yaar|sir|please|zara|ek)\b/g, " ").replace(/\s+/g, " ").trim();
      if (cName && cName.split(/\s+/).length <= 3) {
        return makeIntent("CALL", { contact: cName }, 0.93, norm);
      }
    }
  }

  // 6. SETTINGS
  if (!hasNegationOrConfusion(clean)) {
    if (canonSet.has("torch") || /\b(flash\s*light|flash)\b/.test(clean)) {
      const off = /\b(off|band|bnd|bujha|stop|close)\b/.test(clean);
      return makeIntent("SETTINGS", { setting: "torch", action: off ? "off" : "on" }, 0.95, norm);
    }
    if (canonSet.has("volume") || /\b(sound)\b.*\b(badhao|kam|up|down|full|max|mute|zero|percent|\d+)\b/.test(clean)) {
      const slots = { setting: "volume" };
      const pctV = /(\d{1,3})\s*(?:percent|%)?/.exec(clean);
      if (pctV) { slots.number = pctV[1]; slots.action = "set"; }
      else if (/\b(mute|silent|zero|band|chup)\b/.test(clean)) slots.action = "mute";
      else if (/\b(full|max|sabse\s*tez|poora|pura)\b/.test(clean)) slots.action = "max";
      else if (/\b(kam|low|down|ghatao|ghata|neeche|dheema|dhima)\b/.test(clean)) slots.action = "down";
      else slots.action = "up";
      return makeIntent("SETTINGS", slots, 0.94, norm);
    }
    if (/\b(silent\s*mode|phone\s*silent|vibrate\s*mode|phone\s*vibrate|ring\s*mode|normal\s*mode|general\s*mode|unmute\s*phone)\b/.test(clean)) {
      let setting = "silent";
      if (clean.includes("vibrate")) setting = "vibrate";
      else if (clean.includes("ring") || clean.includes("normal") || clean.includes("general") || clean.includes("unmute")) setting = "normal";
      return makeIntent("SETTINGS", { setting, action: "on" }, 0.94, norm);
    }
    if (
      (canonSet.has("bluetooth") || canonSet.has("hotspot") || canonSet.has("brightness") || canonSet.has("accessibility") ||
        /\b(wifi|bluetooth|blutooth|blututh|blutoth|mobile\s*data|hotspot|airplane|flight\s*mode|auto\s*rotate|dark\s*mode|location|gps|display|brightness|accessibility|assessibility|accesibility)\b/.test(clean)) &&
      /\b(kholo|khol|open|settings|setting|on|off|chalu|band|karo|kar|toggle|badhao|kam)\b/.test(clean) &&
      !canonSet.has("gaana")
    ) {
      let setting = "network";
      if (clean.includes("wifi")) setting = "wifi";
      else if (canonSet.has("bluetooth") || clean.includes("bluetooth")) setting = "bluetooth";
      else if (clean.includes("mobile data")) setting = "mobile_data";
      else if (canonSet.has("hotspot") || clean.includes("hotspot")) setting = "hotspot";
      else if (clean.includes("airplane") || clean.includes("flight")) setting = "airplane";
      else if (clean.includes("rotate")) setting = "auto_rotate";
      else if (clean.includes("dark")) setting = "dark_mode";
      else if (clean.includes("location") || clean.includes("gps")) setting = "location";
      else if (canonSet.has("brightness") || clean.includes("display") || clean.includes("brightness")) setting = "display";
      else if (canonSet.has("accessibility") || clean.includes("access")) setting = "accessibility";
      let action = "open";
      if (/\b(off|band)\b/.test(clean)) action = "off";
      else if (/\b(on|chalu)\b/.test(clean)) action = "on";
      else if (/\b(toggle)\b/.test(clean)) action = "toggle";
      return makeIntent("SETTINGS", { setting, action }, 0.93, norm);
    }
  }

  // 7. SEND_MESSAGE
  if (!hasNegationOrConfusion(clean)) {
    const hasKo = clean.includes(" ko ");
    const hasMsgVerb = canonSet.has("message") || canonSet.has("bhejo") || /\b(likho|likh\s*do|likhna)\b/.test(clean);
    const isWa = canonSet.has("whatsapp");
    if (hasKo && (hasMsgVerb || isWa)) {
      if (!isWa && /\b(telegram|sms)\b/.test(clean)) {
        return makeIntent("UNKNOWN", {}, 0, norm);
      }
      const idx = clean.indexOf(" ko ");
      if (idx > 0) {
        const namePart = clean.slice(0, idx)
          .replace(/\b(whatsapp|watsapp|whatsap|watsap|whatsp|vhatsapp|vhatsaep|watsp|whats\s*app|insta|instagram|instgram|instagrm|instagaram|par|pe|me|mein|bhai|yaar|sir|please|zara|ek)\b/g, " ")
          .replace(/\b(ko|ka|ke|ki|message|massage|msage|masage|mesage|messege|messej|mesaj|msg|dm|text|karo|kar|do|bhejo|bhej|send)\b/g, " ")
          .replace(/\s+/g, " ").trim();
        if (namePart && !/\b(video|vidiyo|screen|skrin|gaana|gana|song|app|phone|wala|vala|kitab|book|english|hindi)\b/.test(namePart)) {
          const rest = clean.slice(idx + 4)
            .replace(/\b(message|massage|msage|masage|mesage|messege|messej|mesaj|msg|dm|text|insta|instagram|instgram|instagrm|instagaram|whatsapp|watsapp|whatsap|watsap|whatsp|vhatsapp|vhatsaep|watsp|whats\s*app|par|pe|me|mein)\b/g, " ")
            .replace(/\s+/g, " ").trim();
          const hasBhiOrSame = /\b(bhi|wahi|wohi|vahi|vohi|same)\b/.test(rest)
            || /\b(wahi|wohi|same)\b/.test(clean.slice(0, idx));
          let body = rest
            .replace(/\s*\b(?:bh?e+j|vaj|vej|bhaj)\s*(?:do|de|dena|o|na)?\s*$/, "")
            .replace(/\s*\b(?:likh\s*do|likho|bol\s*do|bolo|send\s*(?:it|karo|kar\s*do)?|kar\s*do|karo)\s*$/, "")
            .replace(/^(?:bhejo|bhej\s*do|bhej\s*de|bhej|bhaj|vaj|vej|send|karo|kar\s*do)\s+/, "")
            .replace(/^(?:karo|kar|do|bhejo|bhej|send)\s*$/, "")
            .replace(/\s+/g, " ").trim();
          const bodyNoReuse = body.replace(/\b(bhi|wahi|wohi|vahi|vohi|same)\b/g, " ").replace(/\s+/g, " ").trim();
          const reuseLastText = hasBhiOrSame && !bodyNoReuse;
          if (hasBhiOrSame && bodyNoReuse) body = bodyNoReuse;
          const isInstaExplicit = /\b(insta|instagram)\b/.test(clean);
          const plat = isWa ? "whatsapp" : (isInstaExplicit ? "instagram" : (reuseLastText ? "last" : "instagram"));
          const slots = { platform: plat, contact: namePart };
          if (reuseLastText) slots.reuse_last_text = "true";
          else if (body) slots.text = body;
          return makeIntent("SEND_MESSAGE", slots, 0.94, norm);
        }
      }
    }
    const mEnDm = /^(?:(?:on|in)\s+(whatsapp|instagram|insta)\s+)?(?:send\s+)?(?:a\s+)?(?:message|msg|dm|text)\s+(?:to\s+)?([a-z][a-z0-9]{1,20})(?:\s+(?:saying|that|on\s+(?:whatsapp|instagram|insta))?\s*(.+))?$/.exec(clean);
    if (mEnDm) {
      const contact = mEnDm[2].trim();
      if (!/^(me|my|open|kholo|karo|app|box)$/.test(contact)) {
        const plat = (isWa || mEnDm[1] === "whatsapp") ? "whatsapp" : "instagram";
        const body = mEnDm[3] ? mEnDm[3].replace(/\b(on|in|whatsapp|instagram|insta)\b/g, " ").replace(/\s+/g, " ").trim() : "";
        return makeIntent("SEND_MESSAGE", { platform: plat, contact, text: body }, 0.92, norm);
      }
    }
  }

  // 8. SEARCH_IN_APP
  if (!hasNegationOrConfusion(clean)) {
    const im1 = /^(?:yahan|yaha|isme|ismein|andar|is\s+app\s+me|is\s+app\s+mein|in\s+app)\s+(?:search|sarch|serch|dhundo|khojo)\s+(?:karo\s+|kar\s+do\s+)?(.+)$/.exec(clean);
    if (im1) {
      const q = im1[1].replace(/\b(karo|kar\s*do|kar)\s*$/, "").trim();
      if (q) return makeIntent("SEARCH_IN_APP", { query: q }, 0.94, norm);
    }
    const im2 = /^(?:yahan|yaha|isme|ismein|andar|is\s+app\s+me|is\s+app\s+mein)\s+(.+?)\s+(?:search|sarch|serch|dhundo|khojo)(?:\s+(?:karo|kar\s*do|kar))?$/.exec(clean);
    if (im2) {
      const q = im2[1].trim();
      if (q) return makeIntent("SEARCH_IN_APP", { query: q }, 0.94, norm);
    }
  }

  // 9. PLAY_VISIBLE_ITEM
  if (
    !hasNegationOrConfusion(clean) &&
    !(looksLikeStateStatement(clean) && !canonSet.has("chalao")) &&
    !clean.includes("pehla nasha") && !clean.includes("dusra app") && !clean.includes("doosra app") &&
    !clean.includes("last app") && !clean.includes("screen padho") && !clean.includes("full screen") &&
    !clean.includes("fullscreen") && !clean.includes("screenshot") && !clean.includes("screen shot") &&
    !clean.includes("lock screen") && !clean.includes("screen lock") && !clean.includes("split screen") &&
    !clean.includes("home screen") &&
    !canonSet.has("scroll") && !canonSet.has("swipe")
  ) {
    const hasVideoOrItemRef =
      canonSet.has("video") || canonSet.has("wala") || canonSet.has("screen") ||
      canonSet.has("dikh") || canonSet.has("saamne") ||
      /\b(result|item|gaana|gana|song|clip|thumbnail)\b/.test(clean);
    const hasExplicitPlayCmd =
      canonSet.has("chalao") || /\b(tap|click|dabao|select|watch|dekho|dekhao)\b/.test(clean);
    const hasDeicticPlay =
      hasExplicitPlayCmd ||
      (canonSet.has("kholo") && !looksLikeStateStatement(clean)) ||
      /\b(usako|usko|isko)\b/.test(clean);

    if (
      (canonSet.has("last") && (hasVideoOrItemRef || hasDeicticPlay || core.length <= 2)) ||
      /\bsabse\s+neeche\s+wala\b/.test(norm) ||
      /\bsabse\s+neeche\b.*\b(video|gaana|chalao|wala)\b/.test(norm)
    ) {
      return makeIntent("PLAY_VISIBLE_ITEM", { position: "last" }, hasExplicitPlayCmd ? 0.96 : 0.88, norm);
    }

    let ordinalPos = null;
    if (canonSet.has("pehla")) ordinalPos = "pehla";
    else if (canonSet.has("dusra")) ordinalPos = "dusra";
    else if (canonSet.has("teesra")) ordinalPos = "teesra";
    else if (canonSet.has("chautha")) ordinalPos = "chautha";
    else if (canonSet.has("paanchva")) ordinalPos = "paanchva";

    if (ordinalPos && (hasVideoOrItemRef || hasDeicticPlay || core.length <= 2)) {
      return makeIntent("PLAY_VISIBLE_ITEM", { position: ordinalPos }, hasExplicitPlayCmd ? 0.96 : 0.88, norm);
    }

    if (
      (canonSet.has("upar") && (canonSet.has("wala") || canonSet.has("video") || canonSet.has("dikh") || canonSet.has("screen") || canonSet.has("chalao"))) ||
      /\bpichla\s+(result|video|wala)\b/.test(norm)
    ) {
      return makeIntent("PLAY_VISIBLE_ITEM", { position: "upar" }, hasExplicitPlayCmd ? 0.95 : 0.87, norm);
    }

    if (
      (canonSet.has("neeche") && (canonSet.has("wala") || canonSet.has("video") || canonSet.has("dikh") || canonSet.has("screen") || canonSet.has("chalao"))) ||
      /\b(agla|next)\s+(result|wala)\b/.test(norm)
    ) {
      return makeIntent("PLAY_VISIBLE_ITEM", { position: "neeche" }, hasExplicitPlayCmd ? 0.95 : 0.87, norm);
    }

    const refersVisible =
      (canonSet.has("dikh") && (canonSet.has("screen") || canonSet.has("video") || canonSet.has("wala") || hasExplicitPlayCmd)) ||
      (canonSet.has("screen") && (canonSet.has("video") || canonSet.has("wala")) && hasDeicticPlay) ||
      (canonSet.has("saamne") && (canonSet.has("video") || canonSet.has("wala") || hasExplicitPlayCmd)) ||
      (canonSet.has("video") && hasExplicitPlayCmd && (/\b(ye|yeh|yah|wo|woh|is|us|usko|usako|isko|wala|vala)\b/.test(clean) || core.length <= 2));
    if (refersVisible) {
      return makeIntent("PLAY_VISIBLE_ITEM", { position: "screen" }, hasExplicitPlayCmd ? 0.92 : 0.84, norm);
    }

    if (
      /^(usko|usako|isko|isako|use|ise|wahi|wohi|vahi|vohi|ye|yeh|wo|woh)\s+(chalao|chala\s*do|chala\s*de|play|play\s*karo|laga\s*do|lagao|open\s*karo|kholo|khol\s*do)$/.test(clean) ||
      /^(usko|usako|isko|isako|wahi)\s+(chalao|kholo)$/.test(norm)
    ) {
      return makeIntent("PLAY_VISIBLE_ITEM", { position: "last_ref" }, 0.93, norm);
    }
  }

  // 10. SCROLL
  if (!hasNegationOrConfusion(clean)) {
    const isScroll =
      canonSet.has("scroll") || canonSet.has("swipe") ||
      /\b(agla|next|nayi|naya|pichla|pichli|previous)\s+(reel|reels|short|shorts|page)\b/.test(clean) ||
      /^(sabse\s+upar\s+jao|upar\s+jao|neeche\s+jao|thoda\s+neeche|thoda\s+upar)$/.test(norm);
    if (isScroll) {
      let dir = "down";
      if (clean.includes("sabse upar")) dir = "top";
      else if (/\b(left|baayein|bayein|baye|agla\s+page|next\s+page)\b/.test(clean)) dir = "left";
      else if (/\b(right|daayein|dayein|daye|pichla\s+page|previous\s+page)\b/.test(clean)) dir = "right";
      else if (canonSet.has("upar") || /\b(up|pichla\s+reel|pichli\s+reel|previous\s+reel|pichla\s+short|previous\s+short)\b/.test(clean)) dir = "up";
      return makeIntent("SCROLL", { direction: dir }, 0.94, norm);
    }
  }

  // 11. MEDIA_CONTROL
  if (!hasNegationOrConfusion(clean) && !/\bskip\s*ad\b/.test(clean)) {
    if (/\b(next|agla|skip)\b.*\b(gaana|gana|song|music|video|track)\b/.test(clean) || /^(next|agla\s+gaana|agla\s+song|next\s+track)$/.test(clean)) {
      return makeIntent("MEDIA_CONTROL", { action: "next" }, 0.95, norm);
    }
    if (/\b(previous|prev|pichla)\b.*\b(gaana|gana|song|music|video|track)\b/.test(clean) || /^(previous|prev|pichla\s+gaana|pichla\s+song)$/.test(clean)) {
      return makeIntent("MEDIA_CONTROL", { action: "prev" }, 0.95, norm);
    }
    if (/^(pause|gaana\s+roko|gaana\s+pause(\s+karo)?|song\s+pause(\s+karo)?|music\s+pause(\s+karo)?|video\s+pause(\s+karo)?|pause\s+(song|gaana|music|video|karo)|gaana\s+band\s+karo|music\s+band\s+karo)$/.test(clean)
      || /^(pause|gaana\s+roko|gaana\s+pause(\s+karo)?|video\s+pause(\s+karo)?|pause\s+(gaana|video|karo)|gaana\s+band\s+karo)$/.test(norm)) {
      return makeIntent("MEDIA_CONTROL", { action: "pause" }, 0.95, norm);
    }
    if (/^(resume|gaana\s+resume(\s+karo)?|song\s+resume(\s+karo)?|music\s+resume(\s+karo)?|video\s+resume(\s+karo)?|resume\s+(song|gaana|music|video|karo))$/.test(clean)
      || /^(resume|gaana\s+resume(\s+karo)?|video\s+resume(\s+karo)?|resume\s+(gaana|video|karo))$/.test(norm)) {
      return makeIntent("MEDIA_CONTROL", { action: "resume" }, 0.95, norm);
    }
  }

  // 12. PLAY_SONG
  if (!hasNegationOrConfusion(clean) && !looksLikeStateStatement(clean)) {
    let appHint = "";
    if (canonSet.has("revanced")) appHint = "revanced";
    else if (canonSet.has("vanced")) appHint = "vanced";
    else if (/\b(youtube\s*music|yt\s*music|vanced\s*music|revanced\s*music)\b/.test(clean)) appHint = "yt_music";
    else if (canonSet.has("spotify")) appHint = "spotify";
    else if (/\b(jiosaavn|saavn|savan)\b/.test(clean)) appHint = "jiosaavn";
    else if (/\b(wynk|wink)\b/.test(clean)) appHint = "wynk";
    else if (canonSet.has("youtube")) appHint = "youtube";

    const hasMusicWord = canonSet.has("gaana");
    const hasPlayVerb = canonSet.has("chalao");
    const hasPossessive = /\b(ka|ke|ki)\b/.test(clean);

    if (!(appHint && !hasMusicWord && !hasPlayVerb && canonSet.has("kholo"))) {
      let query = clean
        .replace(/\b(youtube|yt|utube|yutyub|vanced|vanished|vanish|vance|banced|vansh|revanced|rvx|spotify|spotifi|spotfy|jiosaavn|saavn|savan|wynk|wink|amazon|apple|soundcloud|resso|hungama)\b/g, " ")
        .replace(/\b(par|pe|me|mein|app|open|kholo|khol|karo|kar|do|de|dijiye|chalu|chalao|chala|play|lagao|laga|bajao|baja|sunao|suna|dekhao|search|dhundo|on|start|please|pls|plz|zara|jara|bhai|yaar|sir|boss|ek|koi|koie|wala|wali|wale|gaana|gana|gane|gaane|song|songs|video|videos|music|track|geet|sangeet|ke|ka|ki|se|to|toh|bhi|v|abhi|hai|hain|yah|yeh|ye|wo|woh)\b/g, " ")
        .replace(/\s+/g, " ").trim();

      const queryIsGarbage = /^(nahi|nahin|nhi|hit|best|new|open|video|hai|kya|bhai|yaar)(\s+(nahi|nahin|nhi|hit|best|new|open|video|hai|kya|bhai|yaar))*$/.test(query);
      const isExplicitAutoPick = /\b(kuch\s*bhi|koi\s*bhi|apne\s*hisab|hindi|punjabi|bengali|bangla|romantic|sad|party|lofi|bhajan|90s|retro|old)\b/.test(clean);

      let validMusicIntent = false;
      if (hasPlayVerb && hasMusicWord) validMusicIntent = true;
      else if (hasPlayVerb && appHint && ((query && !queryIsGarbage) || isExplicitAutoPick)) validMusicIntent = true;
      else if (hasPossessive && hasMusicWord && query && !queryIsGarbage && rawTokens.length <= 7) validMusicIntent = true;
      else if (hasPlayVerb && isExplicitAutoPick && (hasMusicWord || appHint)) validMusicIntent = true;
      else if (hasMusicWord && appHint && query && !queryIsGarbage && rawTokens.length <= 7) validMusicIntent = true;
      else if (hasPlayVerb && /\b(bhajan|lofi|aarti|chalisa)\b/.test(clean)) validMusicIntent = true;

      if (validMusicIntent) {
        if (queryIsGarbage) query = "";
        if (!query || query.split(/\s+/).length <= 7) {
          const slots = {};
          if (query) slots.query = query;
          if (appHint) slots.app = appHint;
          return makeIntent("PLAY_SONG", slots, (query && hasPlayVerb) ? 0.96 : 0.89, norm);
        }
      }
    }
  }

  // 13. OPEN_APP
  if (!hasNegationOrConfusion(clean) && !looksLikeStateStatement(clean)) {
    const hasOpenVerb = canonSet.has("kholo") || /\b(start|on\s*karo)\b/.test(clean);
    let matchedKnown = null;
    for (const app of KNOWN_APPS) {
      const rx = new RegExp("\\b" + escapeRegExp(app) + "\\b");
      if (rx.test(clean) || rx.test(norm)) {
        matchedKnown = app;
        break;
      }
    }
    if (matchedKnown) {
      if (!(matchedKnown === "camera" && /\b(photo|selfie|video)\b/.test(clean) && !hasOpenVerb)) {
        if (hasOpenVerb && rawTokens.length <= 6) {
          return makeIntent("OPEN_APP", { app: matchedKnown }, 0.96, norm);
        }
        if (rawTokens.length <= 3 && !clean.includes(" ko ") && !canonSet.has("dikh")) {
          return makeIntent("OPEN_APP", { app: matchedKnown }, 0.88, norm);
        }
      }
    }
    if (hasOpenVerb) {
      const candidate = clean
        .replace(/\b(please|pls|plz|zara|jara|bhai|yaar|sir|boss|mera|meri|mere|app|aap|application|ko|me|mein|par|pe|open|kholo|khol|kholna|kholde|kholdo|launch|start|karo|kar|do|de|dijiye|kijiye|on)\b/g, " ")
        .replace(/\s+/g, " ").trim();
      if (candidate && isSafeAppCandidate(candidate)) {
        return makeIntent("OPEN_APP", { app: candidate }, 0.85, norm);
      }
    }
  }

  // 14. SMALL_TALK
  if (/^(bye|band\s*karo|close|cancel|chhodo|chodo|rehne\s*do|rahne\s*do|kuch\s*nahi|nothing|exit|hato|niklo)$/.test(clean)) {
    return makeIntent("SMALL_TALK", { action: "bye" }, 0.95, norm);
  }
  if (/\b(hello|hi|hey|namaste|hlo|oye)\b/.test(clean) && clean.length < 26 && !hasNegationOrConfusion(clean)) {
    return makeIntent("SMALL_TALK", { action: "greeting" }, 0.92, norm);
  }
  if (/\b(kaise\s*ho|kaisi\s*ho|kya\s*haal|how\s*are\s*you|haal\s*chal)\b/.test(clean)) {
    return makeIntent("SMALL_TALK", { action: "how_are_you" }, 0.95, norm);
  }
  if (/\b(good\s*morning|suprabhat)\b/.test(clean)) {
    return makeIntent("SMALL_TALK", { action: "good_morning" }, 0.95, norm);
  }
  if (/\b(good\s*night|shubh\s*ratri)\b/.test(clean)) {
    return makeIntent("SMALL_TALK", { action: "good_night" }, 0.95, norm);
  }
  if (/\b(thank|thanks|shukriya|dhanyawad)\b/.test(clean)) {
    return makeIntent("SMALL_TALK", { action: "thanks" }, 0.95, norm);
  }
  if (/\b(kaun\s*ho|who\s*are\s*you|apna\s*naam|tumhara\s*naam)\b/.test(clean)) {
    return makeIntent("SMALL_TALK", { action: "identity" }, 0.94, norm);
  }
  if (/\b(joke|chutkula|chutkule|hasao)\b/.test(clean)) {
    return makeIntent("SMALL_TALK", { action: "joke" }, 0.94, norm);
  }
  if (/\b(time\s*(kya|batao|kitna)|kitne\s*baje|kya\s*samay|samay\s*batao)\b/.test(clean) || clean === "time") {
    return makeIntent("SMALL_TALK", { action: "time" }, 0.93, norm);
  }
  if (/\b(aaj\s*(ki\s*)?(date|tarikh|tareekh)|kaun\s*sa\s*din|today\s*date)\b/.test(clean) || clean === "date") {
    return makeIntent("SMALL_TALK", { action: "date" }, 0.93, norm);
  }
  if (canonSet.has("battery") && !hasNegationOrConfusion(clean)) {
    return makeIntent("SMALL_TALK", { action: "battery" }, 0.92, norm);
  }
  if (isCommandHelpQuery(clean)) {
    return makeIntent("SMALL_TALK", { action: "help" }, 0.94, norm);
  }

  return makeIntent("UNKNOWN", {}, 0, norm);
}

  function isCommandHelpQuery(raw) {
    const clean = cleanRaw(raw);
    if (!clean) return false;
    return /\b(kya\s*(?:kya\s*)?bol\s*sak(?:ta|ti|te)(?:\s*(?:hoon|hu|hun|hain|hai))?|kya\s*kya\s*kar(?:\w*)?|kya\s*kar\s*sak(?:ta|ti|te)?|commands?\s*(?:batao|dikhao|list)|all\s*commands|help|madad|features|kya\s*aata|kaam\s*kya)\b/.test(clean);
  }

  function commandCatalog() {
    return [
      { intentType: "PLAY_VISIBLE_ITEM", title: "📺 Screen Video & Feed", examples: ["dusra video chalao", "neeche wala video chalao", "options batao", "jo screen par dikh raha hai chalao"] },
      { intentType: "PLAY_SONG", title: "🎵 Music & Songs", examples: ["Arijit Singh ka gaana chalao", "wahi gaana dobara chalao", "Spotify par romantic song chalao"] },
      { intentType: "OPEN_APP", title: "📱 Apps Kholo", examples: ["Instagram kholo", "YouTube kholo", "WhatsApp kholo"] },
      { intentType: "SEND_MESSAGE", title: "💬 Instagram & WhatsApp DM", examples: ["Riya ko message karo", "Riya ko hello bhej do", "Priya ko bhi bhej do", "WhatsApp par Rahul ko hi bhej do"] },
      { intentType: "SEARCH_IN_APP", title: "🔍 App Ke Andar Search", examples: ["yahan search karo lofi beats", "andar Arijit search karo"] },
      { intentType: "SCROLL", title: "📜 Scroll & Reels", examples: ["neeche scroll karo", "upar scroll karo", "agla reel"] },
      { intentType: "MEDIA_CONTROL", title: "⏯️ Media Control", examples: ["gaana pause karo", "resume karo", "agla gaana", "skip ad"] },
      { intentType: "TIMER_ALARM", title: "⏰ Timer & Alarm", examples: ["5 minute ka timer lagao", "subah 7 baje ka alarm lagao", "padhai mode"] },
      { intentType: "CALL", title: "📞 Phone Calls", examples: ["Mummy ko call karo", "9876543210 par call karo"] },
      { intentType: "SETTINGS", title: "⚙️ Phone Controls & Routines", examples: ["torch on karo", "volume 50 percent", "wifi settings kholo", "good night routine chalao"] },
      { intentType: "CALC", title: "🧮 Calculator", examples: ["25 guna 4", "20 percent of 500"] },
      { intentType: "NOTE", title: "📝 Notes & Yaad", examples: ["yaad rakho kal physics test hai", "mere notes batao"] },
      { intentType: "REPEAT_ACTION", title: "🔁 Repeat & Context", examples: ["dobara chalao", "usko chalao"] },
      { intentType: "RESET_CONTEXT", title: "🧹 Memory & Corrections", examples: ["sab bhool jao", "galtiyan batao", "galtiyan hatao"] },
      { intentType: "STATUS", title: "🩺 Status & Diagnostics", examples: ["status", "debug"] },
      { intentType: "SMALL_TALK", title: "💬 Baat-Cheet & Info", examples: ["hello mini", "time kya hua", "battery kitni hai", "joke sunao"] }
    ];
  }

  const api = { classify, normalize, devaToRoman, cleanRaw, canonicalToken, isSafeAppCandidate, levenshtein, isCommandHelpQuery, commandCatalog };
  w.MiniNlu = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
