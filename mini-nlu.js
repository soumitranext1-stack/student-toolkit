/* =====================================================================
   mini-nlu.js — Exact JS mirror of MiniNlu.java for automated Node unit testing
   of all 125 Hinglish phrases in docs/NLU_EXAMPLES.md (JVM-free CI check).
   ===================================================================== */
"use strict";
(function (w) {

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
putAll("last", ["last", "aakhri", "akhri", "aakhiri", "akhiri", "end"]);

putAll("chalao", ["chalao", "chalau", "chalu", "chaloo", "chala", "chla", "play", "lagao", "laga", "bajao", "baja", "sunao", "suna"]);
putAll("kholo", ["kholo", "khol", "kholdo", "kholde", "kholna", "open", "launch"]);
putAll("bhejo", ["bhejo", "bhej", "bhejna", "vaj", "vej", "bhaj", "send"]);
putAll("message", ["message", "massage", "msage", "masage", "msg", "dm", "text"]);
putAll("search", ["search", "sarch", "serch", "dhundo", "khojo"]);
putAll("scroll", ["scroll", "skrol", "scrol", "skroll"]);
putAll("swipe", ["swipe", "swaip", "svaip"]);

putAll("gaana", ["gaana", "gana", "gane", "gaane", "song", "songs", "geet", "sangeet", "bhajan", "track", "music", "myuzik"]);
putAll("youtube", ["youtube", "utube", "yutyub", "yt"]);
putAll("vanced", ["vanced", "vanished", "vanish", "vance", "banced", "bance", "vansh"]);
putAll("revanced", ["revanced", "revanished", "rvx"]);
putAll("spotify", ["spotify", "spotifi", "spotfy", "ispotify"]);
putAll("instagram", ["instagram", "insta", "instgram", "instagrm"]);
putAll("whatsapp", ["whatsapp", "watsapp", "whatsap", "vhatsapp", "vhatsaep", "watsp"]);

putAll("debug", ["debug", "dibag", "debag", "deebag", "diagnose", "dayagnos", "diagnos"]);
putAll("status", ["status", "stetas", "statas", "stetus"]);

const FUZZY_KEYWORDS = [
  "neeche", "upar", "wala", "video", "screen", "chalao", "pehla", "dusra",
  "teesra", "chautha", "paanchva", "aakhri", "dikh", "gaana", "music",
  "youtube", "vanced", "revanced", "spotify", "instagram", "whatsapp",
  "message", "search", "scroll", "swipe", "status", "debug", "diagnose",
  "pause", "resume", "previous", "agla", "pichla", "kholo", "bhejo"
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
  "bhai", "bhaiya", "yaar", "yar", "sir", "boss", "please", "pls", "plz",
  "zara", "jara", "jo", "ka", "ki", "ke", "ko", "abhi", "usako", "usko",
  "isko", "isako", "use", "ise", "wo", "woh", "ye", "yeh", "yah", "par",
  "pe", "me", "mein", "hai", "hain", "ho", "na", "to", "toh", "bhi", "ek",
  "kar", "karo", "do", "de", "dijiye", "dena", "raha", "rahi", "rahe", "se", "tha", "thi"
]);

const SENTENCE_VERBS_AND_NOISE = new Set([
  "hai", "hain", "nahi", "nahin", "nhi", "mat", "raha", "rahi", "rahe",
  "dikh", "chalao", "chala", "play", "bhejo", "bhej", "likho", "likh",
  "video", "screen", "wala", "usko", "usako", "isko", "jo", "abhi",
  "bhai", "yaar", "kya", "kyun", "kaise", "kab", "kahan", "kaun",
  "gaana", "song", "music", "result", "scroll", "swipe", "pause", "next",
  "neeche", "upar", "pehla", "dusra", "teesra", "last", "aakhri", "hit"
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
  let s = String(raw)
    .toLowerCase()
    .replace(/(\d)\.(\d)/g, "$1dotnumx$2")
    .replace(/[^a-z0-9\s+]/g, " ")
    .replace(/dotnumx/g, ".")
    .replace(/\s+/g, " ")
    .trim();
  s = s.replace(/^(?:hey|ok|okay|hi|hello|oye|suno)\s+(?:mini|jarvis)\s+/, "");
  s = s.replace(/^(?:mini|jarvis)\s+/, "").trim();
  s = s.replace(/\byou\s+tube\b/g, "youtube");
  s = s.replace(/\bwhats\s+app\b/g, "whatsapp");
  s = s.replace(/\bre\s+vanced\b/g, "revanced");
  s = s.replace(/\bre\s+vanished\b/g, "revanced");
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
  const maxDist = len <= 5 ? 1 : 2;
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

function hasNegationOrConfusion(clean) {
  return /\b(nahi\s*hai|nahin\s*hai|nhi\s*hai|open\s*hai\s*nahi|open\s*hai\s*nahin|khula\s*nahi|khula\s*nahin|kaam\s*nahi|samajh\s*nahi|nahi\s*chal|nahin\s*chal|mat\s*chala|mat\s*khol)\b/.test(clean);
}

function isSpecializedUtilityCommand(clean) {
  if (/\b(timer|alarm|pomodoro|padhai\s*timer|study\s*timer|screenshot|screen\s*shot|skrinshot|torch|tourch|flashlight|volume|volyum|awaaz|awaz|battery|baitri|mausam|weather|barish|rasta|route|navigate|navigation|table|pahada|percent|pratishat|translate|yaad\s*rakho|note\s*karo|notes|joke|chutkula|sikka|coin|dice|pasa|silent\s*mode|vibrate\s*mode|ring\s*mode|selfie|photo\s*lo|photo\s*khicho|screen\s*padho|buttons\s*batao|skip\s*ad|full\s*screen|fullscreen|10\s*second|das\s*second|notification|quick\s*settings|power\s*menu|split\s*screen|pichla\s*app|last\s*app|back\s*jao|home\s*screen|recent|recents|lock\s*screen|phone\s*lock|screen\s*lock|dobara\s*bol|repeat|help|madad|options\s*batao|results\s*batao|list\s*batao|kya\s*kya\s*mila)\b/.test(clean)) {
    return true;
  }
  if (/\b(plus|minus|guna|multiply|divide|bhag|google\s*par\s*search|google\s*search|wifi|wi\s*fi|bluetooth|hotspot|airplane|flight\s*mode|dark\s*mode|auto\s*rotate|location|gps|brightness|accessibility|call|dial)\b/.test(clean)) {
    return true;
  }
  if (/^(back|home|time|date|today|bye|cancel|exit|close|band\s*karo|stop|likho\s+.+|type\s+.+|.+\s+dabao|.+\s+click\s*karo|like\s*karo|subscribe\s*karo)$/.test(clean)) {
    return true;
  }
  return false;
}

function makeResult(intent, fields, norm) {
  return Object.assign({
    intent,
    position: "",
    query: "",
    appHint: "",
    appName: "",
    platform: "",
    contact: "",
    text: "",
    direction: "",
    action: "",
    normalized: norm || ""
  }, fields || {});
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parse(rawInput) {
  const clean = cleanRaw(rawInput);
  if (!clean) return makeResult("NONE", {}, "");

  const rawTokens = clean.split(/\s+/);
  const canonTokens = rawTokens.map(canonicalToken);
  const canonSet = new Set(canonTokens);
  const norm = canonTokens.join(" ");
  const core = canonTokens.filter((t) => t && !FILLER_WORDS.has(t));

  if (isSpecializedUtilityCommand(clean)) {
    return makeResult("NONE", {}, norm);
  }

  // 1. STATUS
  if (
    /^(status|debug|check\s*karo|kya\s*problem|kya\s*dikh\s*raha|build\s*tag|mini\s*status|mini\s*debug|jarvis\s*status|jarvis\s*debug|phone\s*status|accessibility\s*status)$/.test(norm) ||
    (canonTokens.length === 1 && (canonTokens[0] === "status" || canonTokens[0] === "debug")) ||
    (canonTokens.length <= 4 && (norm.includes("status") || norm.includes("debug")) && !clean.includes("whatsapp") && !clean.includes("relationship") && !clean.includes("bots"))
  ) {
    return makeResult("STATUS", {}, norm);
  }

  // 2. SEND_MESSAGE
  const hasKo = clean.includes(" ko ");
  const hasMsgVerb = canonSet.has("message") || canonSet.has("bhejo") || /\b(likho|likh\s*do|likhna)\b/.test(clean);
  const isWa = canonSet.has("whatsapp");
  if (hasKo && (hasMsgVerb || isWa)) {
    if (!isWa && /\b(telegram|sms)\b/.test(clean)) {
      return makeResult("NONE", {}, norm);
    }
    const idx = clean.indexOf(" ko ");
    if (idx > 0) {
      const namePart = clean.slice(0, idx)
        .replace(/\b(whatsapp|watsapp|whats\s*app|insta|instagram|par|pe|me|mein|bhai|yaar|sir|please|zara|ek)\b/g, " ")
        .replace(/\b(ko|ka|ke|ki|message|massage|msg|dm|text|karo|kar|do|bhejo|bhej|send)\b/g, " ")
        .replace(/\s+/g, " ").trim();
      if (namePart && !/\b(video|vidiyo|screen|skrin|gaana|gana|song|app|phone|wala|vala)\b/.test(namePart)) {
        const rest = clean.slice(idx + 4)
          .replace(/\b(message|massage|msage|msg|dm|text|insta|instagram|whatsapp|watsapp|whats\s*app|par|pe|me|mein)\b/g, " ")
          .replace(/\s+/g, " ").trim();
        const body = rest
          .replace(/\s*\b(?:bh?e+j|vaj|vej|bhaj)\s*(?:do|de|dena|o|na)?\s*$/, "")
          .replace(/\s*\b(?:likh\s*do|likho|bol\s*do|bolo|send\s*(?:it|karo|kar\s*do)?|kar\s*do|karo)\s*$/, "")
          .replace(/\b(karo|kar|do|bhejo|bhej|send)\b/g, " ")
          .replace(/\s+/g, " ").trim();
        return makeResult("SEND_MESSAGE", { platform: isWa ? "whatsapp" : "instagram", contact: namePart, text: body }, norm);
      }
    }
  }
  const mEnDm = /^(?:(?:on|in)\s+(whatsapp|instagram|insta)\s+)?(?:send\s+)?(?:a\s+)?(?:message|msg|dm|text)\s+(?:to\s+)?([a-z][a-z0-9]{1,20})(?:\s+(?:saying|that|on\s+(?:whatsapp|instagram|insta))?\s*(.+))?$/.exec(clean);
  if (mEnDm) {
    const contact = mEnDm[2].trim();
    if (!/^(me|my|open|kholo|karo|app|box)$/.test(contact)) {
      const plat = (isWa || mEnDm[1] === "whatsapp") ? "whatsapp" : "instagram";
      const body = mEnDm[3] ? mEnDm[3].replace(/\b(on|in|whatsapp|instagram|insta)\b/g, " ").replace(/\s+/g, " ").trim() : "";
      return makeResult("SEND_MESSAGE", { platform: plat, contact, text: body }, norm);
    }
  }

  // 3. SEARCH_IN_APP
  const im1 = /^(?:yahan|yaha|isme|ismein|andar|is\s+app\s+me|is\s+app\s+mein|in\s+app)\s+(?:search|sarch|dhundo|khojo)\s+(?:karo\s+|kar\s+do\s+)?(.+)$/.exec(clean);
  if (im1) {
    const q = im1[1].replace(/\b(karo|kar\s*do|kar)\s*$/, "").trim();
    if (q) return makeResult("SEARCH_IN_APP", { query: q }, norm);
  }
  const im2 = /^(?:yahan|yaha|isme|ismein|andar|is\s+app\s+me|is\s+app\s+mein)\s+(.+?)\s+(?:search|sarch|dhundo|khojo)(?:\s+(?:karo|kar\s*do|kar))?$/.exec(clean);
  if (im2) {
    const q = im2[1].trim();
    if (q) return makeResult("SEARCH_IN_APP", { query: q }, norm);
  }

  // 4. PLAY_VISIBLE_ITEM
  if (
    !hasNegationOrConfusion(clean) &&
    !clean.includes("pehla nasha") &&
    !clean.includes("dusra app") &&
    !clean.includes("doosra app") &&
    !canonSet.has("scroll") &&
    !canonSet.has("swipe")
  ) {
    const hasVideoOrItemRef =
      canonSet.has("video") || canonSet.has("wala") || canonSet.has("screen") ||
      canonSet.has("dikh") || canonSet.has("saamne") ||
      /\b(result|item|gaana|gana|song|clip|thumbnail)\b/.test(clean);
    const hasPlayAction =
      canonSet.has("chalao") || canonSet.has("kholo") ||
      /\b(tap|click|dabao|select|chalu|play|watch|dekho|dekhao|usako|usko|isko)\b/.test(clean);

    if (
      (canonSet.has("last") && (hasVideoOrItemRef || hasPlayAction || core.length <= 2)) ||
      /\bsabse\s+neeche\s+wala\b/.test(norm) ||
      /\bsabse\s+neeche\b.*\b(video|gaana|chalao|wala)\b/.test(norm)
    ) {
      return makeResult("PLAY_VISIBLE_ITEM", { position: "LAST" }, norm);
    }

    let ordinalPos = null;
    if (canonSet.has("pehla")) ordinalPos = "FIRST";
    else if (canonSet.has("dusra")) ordinalPos = "SECOND";
    else if (canonSet.has("teesra")) ordinalPos = "THIRD";
    else if (canonSet.has("chautha")) ordinalPos = "FOURTH";
    else if (canonSet.has("paanchva")) ordinalPos = "FIFTH";

    if (ordinalPos && (hasVideoOrItemRef || hasPlayAction || core.length <= 2)) {
      return makeResult("PLAY_VISIBLE_ITEM", { position: ordinalPos }, norm);
    }

    if (
      (canonSet.has("upar") && (canonSet.has("wala") || canonSet.has("video") || canonSet.has("dikh") || canonSet.has("screen") || canonSet.has("chalao"))) ||
      /\bpichla\s+(result|video|wala)\b/.test(norm)
    ) {
      return makeResult("PLAY_VISIBLE_ITEM", { position: "ABOVE" }, norm);
    }

    if (
      (canonSet.has("neeche") && (canonSet.has("wala") || canonSet.has("video") || canonSet.has("dikh") || canonSet.has("screen") || canonSet.has("chalao"))) ||
      /\b(agla|next)\s+(result|wala)\b/.test(norm)
    ) {
      return makeResult("PLAY_VISIBLE_ITEM", { position: "BELOW" }, norm);
    }

    const refersVisible =
      (canonSet.has("dikh") && (canonSet.has("screen") || canonSet.has("video") || canonSet.has("wala") || hasPlayAction || clean.includes("jo dikh"))) ||
      (canonSet.has("screen") && (canonSet.has("video") || canonSet.has("wala") || hasPlayAction)) ||
      (canonSet.has("saamne") && (canonSet.has("video") || canonSet.has("wala") || hasPlayAction)) ||
      (canonSet.has("video") && hasPlayAction && (/\b(ye|yeh|yah|wo|woh|is|us|usko|usako|isko|wala|vala)\b/.test(clean) || core.length <= 2));
    if (refersVisible) {
      return makeResult("PLAY_VISIBLE_ITEM", { position: "ON_SCREEN" }, norm);
    }
  }

  // 5. SCROLL
  const isScroll =
    canonSet.has("scroll") || canonSet.has("swipe") ||
    /\b(agla|next|nayi|naya|pichla|pichli|previous)\s+(reel|reels|short|shorts|page)\b/.test(clean) ||
    /^(sabse\s+upar\s+jao|upar\s+jao|neeche\s+jao|thoda\s+neeche|thoda\s+upar)$/.test(norm);
  if (isScroll) {
    let dir = "DOWN";
    if (clean.includes("sabse upar")) dir = "TOP";
    else if (/\b(left|baayein|bayein|baye|agla\s+page|next\s+page)\b/.test(clean)) dir = "LEFT";
    else if (/\b(right|daayein|dayein|daye|pichla\s+page|previous\s+page)\b/.test(clean)) dir = "RIGHT";
    else if (canonSet.has("upar") || /\b(up|pichla\s+reel|pichli\s+reel|previous\s+reel|pichla\s+short|previous\s+short)\b/.test(clean)) dir = "UP";
    return makeResult("SCROLL", { direction: dir }, norm);
  }

  // 6. MEDIA_CONTROL
  if (/\b(next|agla|skip)\b.*\b(gaana|gana|song|music|video|track)\b/.test(clean) || /^(next|agla\s+gaana|agla\s+song|next\s+track)$/.test(clean)) {
    return makeResult("MEDIA_CONTROL", { action: "NEXT" }, norm);
  }
  if (/\b(previous|prev|pichla)\b.*\b(gaana|gana|song|music|video|track)\b/.test(clean) || /^(previous|prev|pichla\s+gaana|pichla\s+song)$/.test(clean)) {
    return makeResult("MEDIA_CONTROL", { action: "PREV" }, norm);
  }
  if (/^(pause|gaana\s+roko|gaana\s+pause(\s+karo)?|song\s+pause(\s+karo)?|music\s+pause(\s+karo)?|video\s+pause(\s+karo)?|pause\s+(song|gaana|music|video|karo))$/.test(clean)) {
    return makeResult("MEDIA_CONTROL", { action: "PAUSE" }, norm);
  }
  if (/^(resume|gaana\s+resume(\s+karo)?|song\s+resume(\s+karo)?|music\s+resume(\s+karo)?|video\s+resume(\s+karo)?|resume\s+(song|gaana|music|video|karo))$/.test(clean)) {
    return makeResult("MEDIA_CONTROL", { action: "RESUME" }, norm);
  }

  // 7. PLAY_SONG
  if (!hasNegationOrConfusion(clean) && !/\b(open\s+hai|khula\s+hai|band\s+hai|chal\s+raha\s+hai|kya\s+hai|kyun\s+nahi)\b/.test(clean)) {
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
        .replace(/\b(par|pe|me|mein|app|open|kholo|khol|karo|kar|do|de|dijiye|chalu|chalao|chala|play|lagao|laga|bajao|baja|sunao|suna|dekhao|search|dhundo|on|start|please|pls|plz|zara|jara|bhai|yaar|sir|boss|ek|koi|koie|wala|wali|wale|gaana|gana|gane|gaane|song|songs|video|videos|music|track|geet|sangeet|ke|ka|ki|se|to|bhi|v|abhi|hai|hain|yah|yeh|ye|wo|woh)\b/g, " ")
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
          return makeResult("PLAY_SONG", { query, appHint }, norm);
        }
      }
    }
  }

  // 8. OPEN_APP
  if (!hasNegationOrConfusion(clean)) {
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
      if (hasOpenVerb && rawTokens.length <= 6) {
        return makeResult("OPEN_APP", { appName: matchedKnown }, norm);
      }
      if (rawTokens.length <= 3 && !clean.includes(" ko ") && !canonSet.has("dikh")) {
        return makeResult("OPEN_APP", { appName: matchedKnown }, norm);
      }
    }
    if (hasOpenVerb) {
      const candidate = clean
        .replace(/\b(please|pls|plz|zara|jara|bhai|yaar|sir|boss|mera|meri|mere|app|aap|application|ko|me|mein|par|pe|open|kholo|khol|kholna|kholde|kholdo|launch|start|karo|kar|do|de|dijiye|kijiye|on)\b/g, " ")
        .replace(/\s+/g, " ").trim();
      if (candidate && isSafeAppCandidate(candidate)) {
        return makeResult("OPEN_APP", { appName: candidate }, norm);
      }
    }
  }

  return makeResult("NONE", {}, norm);
}

  const api = { parse, cleanRaw, canonicalToken, isSafeAppCandidate, levenshtein };
  w.MiniNlu = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
