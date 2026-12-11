"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const sandbox = { console, Object, String, RegExp, Math, Array, Set, Number, Date, JSON };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(fs.readFileSync("./mini-context.js", "utf8"), sandbox, { filename: "mini-context.js" });
vm.runInNewContext(fs.readFileSync("./mini-nlu.js", "utf8"), sandbox, { filename: "mini-nlu.js" });
const MiniContext = sandbox.MiniContext;
const MiniNlu = sandbox.MiniNlu;

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); },
    dump() { return Object.fromEntries(map.entries()); }
  };
}

test("MiniContext persists last 5 items and reloads state cleanly", () => {
  const store = makeMemoryStorage();
  let t = 1000;
  const ctx = MiniContext.createMiniContext(store, () => (t += 100));

  ctx.setForegroundPackage("com.google.android.youtube");
  ctx.recordOpenApp("Instagram", "com.instagram.android");
  ctx.recordPlaySong("com.google.android.youtube", "YouTube", "youtube", "arijit singh", "Arijit Singh");
  ctx.setLastPickedIndex(0);
  ctx.recordMessage("instagram", "riya", "hello");

  // Reload from SharedPreferences-like storage into a brand-new instance
  const reloaded = MiniContext.createMiniContext(store, () => (t += 100));
  const st = reloaded.getState();
  assert.equal(st.lastOpenedApp, "Instagram");
  assert.equal(st.lastMusicAppLabel, "YouTube");
  assert.equal(st.lastPlayedSong, "arijit singh");
  assert.equal(st.lastPickedIndex, 0);
  assert.equal(st.lastMessageContact, "riya");
  assert.equal(reloaded.getLastMessageText(), "hello");
  assert.equal(st.history.length, 3);
});

test("Privacy rule: message text is NEVER stored beyond the last 5 history items", () => {
  const store = makeMemoryStorage();
  let t = 1000;
  const ctx = MiniContext.createMiniContext(store, () => (t += 100));

  ctx.recordMessage("instagram", "riya", "secret otp 1234");
  assert.equal(ctx.getLastMessageText(), "secret otp 1234");

  // Push 4 more actions -> total 5 items, message is still the oldest of the 5
  ctx.recordOpenApp("Chrome", "com.android.chrome");
  ctx.recordSearch("com.google.android.youtube", "cricket", false);
  ctx.recordPickItem("com.google.android.youtube", 1);
  ctx.recordOpenApp("Spotify", "com.spotify.music");
  assert.equal(ctx.getState().history.length, 5);
  assert.equal(ctx.getLastMessageText(), "secret otp 1234");

  // Push 1 more (6th) action -> message drops out of last 5, text MUST be purged from memory AND storage!
  ctx.recordOpenApp("Settings", "com.android.settings");
  assert.equal(ctx.getState().history.length, 5);
  assert.equal(ctx.getLastMessageText(), "");

  const rawSaved = JSON.stringify(store.dump());
  assert.equal(rawSaved.includes("secret otp 1234"), false, "Persisted storage must not retain message text beyond last 5 items");
});

test("'neeche wala' returns 0 when nothing picked yet, then increments after each pick", () => {
  const store = makeMemoryStorage();
  const ctx = MiniContext.createMiniContext(store);

  assert.equal(ctx.nextBelowIndex(), 0);
  ctx.recordPickItem("com.google.android.youtube", 0);
  assert.equal(ctx.nextBelowIndex(), 1);
  ctx.recordPickItem("com.google.android.youtube", 1);
  assert.equal(ctx.nextBelowIndex(), 2);
  assert.equal(ctx.nextAboveIndex(), 0);
});

test("Done-When flow 1: 'gaana chalao arijit' -> 'wahi gaana dobara chalao' preserves PLAY_SONG", () => {
  const store = makeMemoryStorage();
  const ctx = MiniContext.createMiniContext(store);

  const i1 = MiniNlu.classify("gaana chalao arijit");
  assert.equal(i1.type, "PLAY_SONG");
  assert.equal(i1.slot("query"), "arijit");
  ctx.recordPlaySong("com.google.android.youtube", "YouTube", "youtube", i1.slot("query"), "Arijit");
  ctx.setLastPickedIndex(0);

  // Last action stays PLAY_SONG even after autoplay sets picked row 0
  assert.equal(ctx.getLastAction().action, MiniContext.ACTIONS.PLAY_SONG);

  const i2 = MiniNlu.classify("wahi gaana dobara chalao");
  assert.equal(i2.type, "PLAY_SONG");
  assert.equal(i2.slot("repeat"), "last");
  assert.equal(ctx.getState().lastPlayedSong, "arijit");
});

test("Done-When flow 2: 'Riya ko hello bhej do' -> 'Priya ko bhi bhej do' reuses 'hello'", () => {
  const store = makeMemoryStorage();
  const ctx = MiniContext.createMiniContext(store);

  const i1 = MiniNlu.classify("Riya ko hello bhej do");
  assert.equal(i1.type, "SEND_MESSAGE");
  ctx.recordMessage(i1.slot("platform"), i1.slot("contact"), i1.slot("text"));

  const i2 = MiniNlu.classify("Priya ko bhi bhej do");
  assert.equal(i2.type, "SEND_MESSAGE");
  assert.equal(i2.slot("contact"), "priya");
  assert.equal(i2.slot("reuse_last_text"), "true");
  assert.equal(ctx.getLastMessageText(), "hello");
  assert.equal(ctx.getState().lastMessagePlatform, "instagram");
});

test("'sab bhool jao' / 'reset context' clears both memory and persisted storage", () => {
  const store = makeMemoryStorage();
  const ctx = MiniContext.createMiniContext(store);

  ctx.recordPlaySong("com.google.android.youtube", "YouTube", "youtube", "kesariya", "Kesariya");
  ctx.recordMessage("whatsapp", "rahul", "aa raha hoon");
  assert.equal(ctx.getLastMessageText(), "aa raha hoon");

  const resetIntent = MiniNlu.classify("sab bhool jao");
  assert.equal(resetIntent.type, "RESET_CONTEXT");
  ctx.clear();

  assert.equal(ctx.getLastMessageText(), "");
  assert.equal(ctx.getState().lastPlayedSong, "");
  assert.equal(ctx.getState().lastPickedIndex, -1);
  assert.equal(ctx.getState().history.length, 0);
  assert.deepEqual(store.dump(), {});
});
