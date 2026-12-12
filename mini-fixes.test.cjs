"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

function loadEnv() {
  const sandbox = { console, Object, String, RegExp, Date, Math, Array, Number, JSON, Error };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.runInNewContext(fs.readFileSync("./mini-nlu.js", "utf8"), sandbox, { filename: "mini-nlu.js" });
  vm.runInNewContext(fs.readFileSync("./mini-fixes.js", "utf8"), sandbox, { filename: "mini-fixes.js" });
  return { MiniNlu: sandbox.MiniNlu, MiniFixes: sandbox.MiniFixes };
}

function makeMemoryStorage() {
  const map = {};
  return {
    getItem(k) { return Object.prototype.hasOwnProperty.call(map, k) ? map[k] : null; },
    setItem(k, v) { map[k] = String(v); },
    removeItem(k) { delete map[k]; },
  };
}

const { MiniNlu, MiniFixes } = loadEnv();

test("Step 5 Done-When: 'ple' -> learn 'pal pal' -> asks confirmation once -> auto-applies later", () => {
  const storage = makeMemoryStorage();
  const fixes = MiniFixes.createStore(storage);

  // Turn 1: Phone mishears "ple" for "pal pal"
  fixes.recordLastHeard("ple");
  assert.equal(fixes.getLastHeardRaw(), "ple");

  // Turn 2: User corrects Mini: "nahi, maine pal pal bola tha"
  const parsed = MiniFixes.parseCorrectionUtterance("nahi, maine pal pal bola tha");
  assert.equal(parsed, "pal pal");
  const entry = fixes.learnCorrection(fixes.getLastHeardRaw(), parsed);
  assert.equal(entry.heard, "ple");
  assert.equal(entry.correct, "pal pal");
  assert.equal(entry.confirmedCount, 0);

  // Turn 3 (reload from persisted SharedPreferences): Phone hears "ple" again
  const reloaded = MiniFixes.createStore(storage);
  const res1 = reloaded.apply("ple");
  assert.equal(res1.changed, true);
  assert.equal(res1.fixed, "pal pal");
  assert.equal(res1.needsConfirmation, true); // Mini asks: "Kya aapne 'pal pal' bola? Haan ya nahi"

  // User replies "haan" -> markConfirmed
  reloaded.markConfirmed(res1.matchedKey);

  // Turn 4 (reload again): Phone hears "ple" or "gaana chalao ple" -> auto-applied!
  const reloaded2 = MiniFixes.createStore(storage);
  const res2 = reloaded2.apply("ple");
  assert.equal(res2.changed, true);
  assert.equal(res2.fixed, "pal pal");
  assert.equal(res2.needsConfirmation, false);

  const resSentence = reloaded2.apply("gaana chalao ple");
  assert.equal(resSentence.changed, true);
  assert.equal(resSentence.fixed, "gaana chalao pal pal");
  assert.equal(resSentence.needsConfirmation, false);
  const nlu = MiniNlu.classify(resSentence.fixed);
  assert.equal(nlu.type, "PLAY_SONG");
  assert.equal(nlu.slot("query"), "pal pal");
});

test("extractCoreDiffPair isolates differing words in full-sentence corrections", () => {
  const storage = makeMemoryStorage();
  const fixes = MiniFixes.createStore(storage);
  const e = fixes.learnCorrection("gaana chalao ple", "gaana chalao pal pal");
  assert.equal(e.heard, "ple");
  assert.equal(e.correct, "pal pal");
});

test("n-best selection runs every candidate through MiniNlu and picks highest intent confidence", () => {
  const fixes = MiniFixes.createStore(makeMemoryStorage());
  const choice = fixes.selectBestCandidate(
    ["xyz blabla", "instagram kholo", "insta gram"],
    [0.52, 0.88, 0.40],
    MiniNlu.classify
  );
  assert.equal(choice.intent.type, "OPEN_APP");
  assert.equal(choice.intent.slot("app"), "instagram");
  assert.ok(choice.effectiveConfidence >= 0.60);
});

test("low confidence (< 0.6) flags effectiveConfidence < 0.6 for Hinglish confirmation", () => {
  const fixes = MiniFixes.createStore(makeMemoryStorage());
  const choice = fixes.selectBestCandidate(
    ["arijit singh ka gaana chalao"],
    [0.48],
    MiniNlu.classify
  );
  assert.equal(choice.intent.type, "PLAY_SONG");
  assert.ok(choice.effectiveConfidence < MiniFixes.LOW_CONFIDENCE_THRESHOLD);
});

test("close intents trigger disambiguation prompt 'Gaana chalau ya search karun?'", () => {
  const fixes = MiniFixes.createStore(makeMemoryStorage());

  // Case A: Single utterance with both song and search signals
  const c1 = fixes.selectBestCandidate(["kesariya song search karo"], [0.92], MiniNlu.classify);
  assert.equal(c1.hasCloseAlternative, true);
  assert.equal(c1.disambigPrompt, "Gaana chalau ya search karun?");
  assert.equal(c1.disambigQuery, "kesariya");

  // Case B: Two competing n-best candidates within 0.12 confidence margin
  const c2 = fixes.selectBestCandidate(
    ["gaana chalao kesariya", "yahan search karo kesariya"],
    [0.86, 0.85],
    MiniNlu.classify
  );
  assert.equal(c2.hasCloseAlternative, true);
  assert.equal(c2.disambigPrompt, "Gaana chalau ya search karun?");
});

test("'galtiyan batao' and 'galtiyan hatao' commands parse and manage stored fixes", () => {
  assert.equal(MiniFixes.isListFixesCommand("galtiyan batao"), true);
  assert.equal(MiniFixes.isListFixesCommand("galtiyaan batao"), true);
  assert.equal(MiniFixes.isClearFixesCommand("galtiyan hatao"), true);
  assert.equal(MiniFixes.isClearFixesCommand("sab galtiyan hatao"), true);
  assert.equal(MiniFixes.isListFixesCommand("gaana chalao"), false);
  assert.equal(MiniFixes.isClearFixesCommand("gaana chalao"), false);

  const fixes = MiniFixes.createStore(makeMemoryStorage());
  assert.match(fixes.formatListHinglish("Sudip sir"), /koi galti save nahi hai/i);
  fixes.learnCorrection("ple", "pal pal");
  assert.match(fixes.formatListHinglish("Sudip sir"), /'ple' matlab 'pal pal'/);
  fixes.clear();
  assert.equal(fixes.size(), 0);
});
