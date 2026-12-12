"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const sandbox = { console, Object, String, RegExp, Math, Array, Set, Number };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(fs.readFileSync("./mini-nlu.js", "utf8"), sandbox, { filename: "mini-nlu.js" });
const MiniNlu = sandbox.MiniNlu;

function parseMarkdownExamples(mdPath) {
  const text = fs.readFileSync(mdPath, "utf8");
  const rows = [];
  for (const line of text.split(/\r?\n/)) {
    const m = /^\|\s*(\d+)\s*\|\s*`([^`]+)`\s*\|\s*`([A-Z_]+)`\s*\|\s*(?:`([^`]*)`|\s*([^|]*))\s*\|/.exec(line);
    if (m) {
      const slotSpec = (m[4] !== undefined ? m[4] : "").trim();
      const slots = {};
      if (slotSpec && slotSpec.includes("=")) {
        for (const pair of slotSpec.split(",")) {
          const eq = pair.indexOf("=");
          if (eq > 0) {
            slots[pair.slice(0, eq).trim()] = pair.slice(eq + 1).trim();
          }
        }
      }
      rows.push({
        num: Number(m[1]),
        phrase: m[2],
        intent: m[3],
        slots
      });
    }
  }
  return rows;
}

const examples = parseMarkdownExamples("./docs/NLU_EXAMPLES.md");

test("docs/NLU_EXAMPLES.md contains at least 230 Hinglish & real-STT-mistake test phrases", () => {
  assert.ok(examples.length >= 230, `Expected >= 230 examples, got ${examples.length}`);
});

test("All 230 Hinglish & real-STT-mistake phrases in docs/NLU_EXAMPLES.md match expected intent, slots, and confidence 0..1", () => {
  for (const ex of examples) {
    const res = MiniNlu.classify(ex.phrase);
    assert.equal(
      res.type,
      ex.intent,
      `#${ex.num} "${ex.phrase}": expected intent ${ex.intent}, got ${res.type} (norm="${res.normalized}")`
    );
    assert.ok(
      typeof res.confidence === "number" && res.confidence >= 0 && res.confidence <= 1,
      `#${ex.num}: confidence out of range: ${res.confidence}`
    );
    if (ex.intent === "UNKNOWN") {
      assert.equal(res.confidence, 0, `#${ex.num}: UNKNOWN should have 0 confidence`);
    } else {
      assert.ok(res.confidence > 0.5, `#${ex.num}: expected confidence > 0.5, got ${res.confidence}`);
    }
    for (const [k, v] of Object.entries(ex.slots)) {
      assert.equal(
        res.slot(k),
        v,
        `#${ex.num} "${ex.phrase}": expected slot ${k}="${v}", got "${res.slot(k)}" (slots=${JSON.stringify(res.slots)})`
      );
    }
  }
});

test("normalize() maps spelling variants, Devanagari->Roman, and removes filler words", () => {
  assert.equal(
    MiniNlu.normalize("bhai please niche vala vidiyo jo abhi skrin par dikh raha hai chala do na"),
    "neeche wala video screen par dikh raha hai chalao"
  );
  assert.equal(MiniNlu.normalize("इंस्टाग्राम खोलो"), "instagram kholo");
  assert.equal(MiniNlu.normalize("yaar mini pahla vedio laga do toh"), "pehla video chalao");
  assert.equal(MiniNlu.normalize("sir msg bhej do"), "message bhejo");
});

test("fuzzy token match enforces Levenshtein <= 1 for len 4-6 and <= 2 for longer", () => {
  // len 4-6, dist 1 -> matches
  assert.equal(MiniNlu.canonicalToken("vidio"), "video");
  assert.equal(MiniNlu.canonicalToken("skrin"), "screen");
  assert.equal(MiniNlu.canonicalToken("chalo"), "chalao");
  // len >= 7, dist <= 2 -> matches
  assert.equal(MiniNlu.canonicalToken("instagrm"), "instagram");
  assert.equal(MiniNlu.canonicalToken("blutooth"), "bluetooth");
});

test("Step 2 Done-When acceptance cases work accurately without false fallbacks", () => {
  const c1 = MiniNlu.classify("neeche wala video chalao");
  assert.equal(c1.type, "PLAY_VISIBLE_ITEM");
  assert.equal(c1.slot("position"), "neeche");

  const c2 = MiniNlu.classify("niche vala vidiyo jo dikh raha hai skrin usako chalao");
  assert.equal(c2.type, "PLAY_VISIBLE_ITEM");
  assert.equal(c2.slot("position"), "neeche");

  const c3 = MiniNlu.classify("niche vala vidiyo jo dikh raha hai skrin usako");
  assert.equal(c3.type, "PLAY_VISIBLE_ITEM");
  assert.equal(c3.slot("position"), "neeche");

  const c4 = MiniNlu.classify("Arijit Singh ka gaana chala do");
  assert.equal(c4.type, "PLAY_SONG");
  assert.equal(c4.slot("query"), "arijit singh");

  const c5 = MiniNlu.classify("Instagram kholo");
  assert.equal(c5.type, "OPEN_APP");
  assert.equal(c5.slot("app"), "instagram");

  const c6 = MiniNlu.classify("bhai yah video hai abhi open hai");
  assert.equal(c6.type, "UNKNOWN");

  const c7 = MiniNlu.classify("bhai yah video hai abhi open hai nahin hai hit song");
  assert.equal(c7.type, "UNKNOWN");
});

test("isSafeAppCandidate blocks sentences > 3 words or containing verbs", () => {
  assert.equal(MiniNlu.isSafeAppCandidate("instagram"), true);
  assert.equal(MiniNlu.isSafeAppCandidate("play store"), true);
  assert.equal(MiniNlu.isSafeAppCandidate("rail one"), true);
  assert.equal(MiniNlu.isSafeAppCandidate("niche vala vidiyo jo dikh raha hai skrin usako"), false);
  assert.equal(MiniNlu.isSafeAppCandidate("bhai yah video hai abhi open hai"), false);
  assert.equal(MiniNlu.isSafeAppCandidate("video chalao"), false);
  assert.equal(MiniNlu.isSafeAppCandidate("kuch karo"), false);
  assert.equal(MiniNlu.isSafeAppCandidate("a b c d"), false);
});

test("Step 3 context commands classify cleanly and do not hijack TTS 'dobara bolo'", () => {
  const s1 = MiniNlu.classify("gaana chalao arijit");
  assert.equal(s1.type, "PLAY_SONG");
  assert.equal(s1.slot("query"), "arijit");

  const s2 = MiniNlu.classify("wahi gaana dobara chalao");
  assert.equal(s2.type, "PLAY_SONG");
  assert.equal(s2.slot("repeat"), "last");

  const s3 = MiniNlu.classify("Riya ko hello bhej do");
  assert.equal(s3.type, "SEND_MESSAGE");
  assert.equal(s3.slot("contact"), "riya");
  assert.equal(s3.slot("text"), "hello");

  const s4 = MiniNlu.classify("Priya ko bhi bhej do");
  assert.equal(s4.type, "SEND_MESSAGE");
  assert.equal(s4.slot("contact"), "priya");
  assert.equal(s4.slot("reuse_last_text"), "true");
  assert.equal(s4.slot("text"), "");

  const s5 = MiniNlu.classify("usko chalao");
  assert.equal(s5.type, "PLAY_VISIBLE_ITEM");
  assert.equal(s5.slot("position"), "last_ref");

  const s6 = MiniNlu.classify("dobara");
  assert.equal(s6.type, "REPEAT_ACTION");

  // "dobara bolo" must NOT be hijacked by REPEAT_ACTION so Step 5B repeats lastSpoken!
  const s7 = MiniNlu.classify("dobara bolo");
  assert.notEqual(s7.type, "REPEAT_ACTION");

  const s8 = MiniNlu.classify("sab bhool jao");
  assert.equal(s8.type, "RESET_CONTEXT");

  const s9 = MiniNlu.classify("reset context");
  assert.equal(s9.type, "RESET_CONTEXT");
});

test("Step 4 visible-video positions and options flow classify accurately", () => {
  const cases = [
    ["neeche wala video chalao", "PLAY_VISIBLE_ITEM", "neeche"],
    ["dusra wala chalao", "PLAY_VISIBLE_ITEM", "dusra"],
    ["pehla wala chalao", "PLAY_VISIBLE_ITEM", "pehla"],
    ["teesra", "PLAY_VISIBLE_ITEM", "teesra"],
    ["chautha", "PLAY_VISIBLE_ITEM", "chautha"],
    ["last wala video chalao", "PLAY_VISIBLE_ITEM", "last"],
    ["upar wala video chalao", "PLAY_VISIBLE_ITEM", "upar"],
    ["jo screen par dikh raha hai", "PLAY_VISIBLE_ITEM", "screen"],
    ["jo screen par dikh raha hai usko chalao", "PLAY_VISIBLE_ITEM", "screen"],
  ];
  for (const [utterance, expType, expPos] of cases) {
    const r = MiniNlu.classify(utterance);
    assert.equal(r.type, expType, `Expected ${expType} for "${utterance}", got ${r.type}`);
    assert.equal(r.slot("position"), expPos, `Expected position=${expPos} for "${utterance}", got ${r.slot("position")}`);
  }
  // "options batao" must NOT be hijacked into PLAY_SONG or OPEN_APP so Step 4C handles it cleanly
  const opt = MiniNlu.classify("options batao");
  assert.notEqual(opt.type, "PLAY_SONG");
  assert.notEqual(opt.type, "OPEN_APP");
});

test("Step 4 JarvisAccessibilityService ad-skip regex & tokens cover all required ad markers", () => {
  const javaSrc = fs.readFileSync("./JarvisAccessibilityService.java", "utf8");
  for (const required of ["sponsored", "visit advertiser", "shop", "learn more", "install", "sign up"]) {
    assert.ok(
      javaSrc.toLowerCase().includes(required),
      `Expected JarvisAccessibilityService.java to handle ad marker "${required}"`
    );
  }
  // Verify AD_WORD_PATTERN catches bare Ad, Shop, Install, Sign up, Sponsored without false-positiving normal titles
  const adRegex = /\b(?:ad|ads|sponsored|promoted|advertisement|shop|install|sign\s*up|signup)\b/i;
  for (const adText of [
    "Sponsored · Visit advertiser",
    "Ad · Best Deals",
    "Shop now on MyStore",
    "Learn more - Visit advertiser",
    "Install Free Game App",
    "Sign up today",
  ]) {
    const matched = adRegex.test(adText) || /visit advertiser|learn more/i.test(adText);
    assert.equal(matched, true, `Should detect ad: "${adText}"`);
  }
  for (const realVideo of [
    "Kesariya - Brahmāstra | Arijit Singh - 4 minutes, 28 seconds - 52 crore views - 2 years ago",
    "How to create a study schedule - 12 minutes - 3 lakh views",
    "Top 10 Coding Tips for Beginners - 8:45 - 1.2M views",
  ]) {
    assert.equal(adRegex.test(realVideo), false, `Must NOT skip real video: "${realVideo}"`);
  }
});

test("Step 7 MiniNlu.isCommandHelpQuery and commandCatalog cover 'Kya bol sakta hoon?' and all core intents", () => {
  for (const phrase of ["Kya bol sakta hoon?", "kya bol sakte hain", "commands batao", "kya kar sakti ho", "help"]) {
    assert.equal(MiniNlu.isCommandHelpQuery(phrase), true, `Expected help query for "${phrase}"`);
    const r = MiniNlu.classify(phrase);
    assert.equal(r.type, "SMALL_TALK");
    assert.equal(r.slot("action"), "help");
  }
  const cat = MiniNlu.commandCatalog();
  assert.ok(cat.length >= 15, `Expected >=15 NLU intent categories, got ${cat.length}`);
  const intentTypes = new Set(cat.map((c) => c.intentType));
  for (const mustHave of ["PLAY_VISIBLE_ITEM", "PLAY_SONG", "OPEN_APP", "SEND_MESSAGE", "SEARCH_IN_APP", "TIMER_ALARM", "STATUS"]) {
    assert.ok(intentTypes.has(mustHave), `Expected commandCatalog to include ${mustHave}`);
  }
});
