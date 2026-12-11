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
      rows.push({
        num: Number(m[1]),
        phrase: m[2],
        intent: m[3],
        slot: m[4] !== undefined ? m[4] : ""
      });
    }
  }
  return rows;
}

const examples = parseMarkdownExamples("./docs/NLU_EXAMPLES.md");

test("docs/NLU_EXAMPLES.md contains at least 120 test phrases", () => {
  assert.ok(examples.length >= 120, `Expected >= 120 examples, got ${examples.length}`);
});

test("All 125 Hinglish phrases in docs/NLU_EXAMPLES.md match expected intent and key slot", () => {
  for (const ex of examples) {
    const res = MiniNlu.parse(ex.phrase);
    assert.equal(
      res.intent,
      ex.intent,
      `#${ex.num} "${ex.phrase}": expected intent ${ex.intent}, got ${res.intent} (norm="${res.normalized}")`
    );
    if (ex.intent === "PLAY_VISIBLE_ITEM" && ex.slot) {
      assert.equal(res.position, ex.slot, `#${ex.num} "${ex.phrase}": expected position ${ex.slot}, got ${res.position}`);
    } else if (ex.intent === "PLAY_SONG" && ex.slot) {
      assert.equal(res.appHint, ex.slot, `#${ex.num} "${ex.phrase}": expected appHint ${ex.slot}, got ${res.appHint}`);
    } else if (ex.intent === "OPEN_APP" && ex.slot) {
      assert.equal(res.appName, ex.slot, `#${ex.num} "${ex.phrase}": expected appName ${ex.slot}, got ${res.appName}`);
    } else if (ex.intent === "SEND_MESSAGE" && ex.slot) {
      assert.equal(res.platform, ex.slot, `#${ex.num} "${ex.phrase}": expected platform ${ex.slot}, got ${res.platform}`);
    } else if (ex.intent === "SEARCH_IN_APP" && ex.slot) {
      assert.equal(res.query, ex.slot, `#${ex.num} "${ex.phrase}": expected query ${ex.slot}, got ${res.query}`);
    } else if (ex.intent === "SCROLL" && ex.slot) {
      assert.equal(res.direction, ex.slot, `#${ex.num} "${ex.phrase}": expected direction ${ex.slot}, got ${res.direction}`);
    } else if (ex.intent === "MEDIA_CONTROL" && ex.slot) {
      assert.equal(res.action, ex.slot, `#${ex.num} "${ex.phrase}": expected action ${ex.slot}, got ${res.action}`);
    }
  }
});

test("Real-world failing STT phrases parse accurately without false fallbacks", () => {
  const r1 = MiniNlu.parse("niche vala vidiyo jo dikh raha hai skrin usako");
  assert.equal(r1.intent, "PLAY_VISIBLE_ITEM");
  assert.equal(r1.position, "BELOW");

  const r2 = MiniNlu.parse("neeche wala video jo screen par dikh raha hai usko chalao");
  assert.equal(r2.intent, "PLAY_VISIBLE_ITEM");
  assert.equal(r2.position, "BELOW");

  const r3 = MiniNlu.parse("bhai yah video hai abhi open hai nahin hai hit song");
  assert.equal(r3.intent, "NONE");
});

test("isSafeAppCandidate blocks sentences > 3 words or containing verbs", () => {
  assert.equal(MiniNlu.isSafeAppCandidate("instagram"), true);
  assert.equal(MiniNlu.isSafeAppCandidate("play store"), true);
  assert.equal(MiniNlu.isSafeAppCandidate("rail one"), true);
  assert.equal(MiniNlu.isSafeAppCandidate("niche vala vidiyo jo dikh raha hai skrin usako"), false);
  assert.equal(MiniNlu.isSafeAppCandidate("bhai yah video hai"), false);
  assert.equal(MiniNlu.isSafeAppCandidate("video chalao"), false);
  assert.equal(MiniNlu.isSafeAppCandidate("a b c d"), false);
});
