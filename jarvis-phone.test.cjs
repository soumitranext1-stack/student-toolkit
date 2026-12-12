"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const sandbox = { console, Promise, setTimeout, Object, String, RegExp, Date, Math, Array, Uint8Array, Error };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(fs.readFileSync("./jarvis-phone.js", "utf8"), sandbox, { filename: "jarvis-phone.js" });
const JarvisPhone = sandbox.JarvisPhone;

test("matchChatDiagnostic matches bare and prefixed status/debug/diagnose commands", () => {
  const shouldMatch = [
    "debug",
    "status",
    "Status?",
    "diagnose",
    "build",
    "build tag",
    "check karo",
    "jarvis status",
    "mini debug",
    "phone status batao",
    "jarvis ka status kya hai",
    "dibag",
    "debag",
    "stetas",
    "dayagnos"
  ];
  for (const input of shouldMatch) {
    assert.equal(JarvisPhone.matchChatDiagnostic(input), "status", `Expected 'status' for: ${input}`);
  }
});

test("matchChatDiagnostic matches phone/voice/jarvis help without hijacking bare help", () => {
  assert.equal(JarvisPhone.matchChatDiagnostic("phone help"), "phone_help");
  assert.equal(JarvisPhone.matchChatDiagnostic("voice help"), "phone_help");
  assert.equal(JarvisPhone.matchChatDiagnostic("jarvis commands"), "phone_help");
  assert.equal(JarvisPhone.matchChatDiagnostic("help"), null);
});

test("matchChatDiagnostic matches setup wizard triggers without hijacking normal chat", () => {
  assert.equal(JarvisPhone.matchChatDiagnostic("setup"), "setup_wizard");
  assert.equal(JarvisPhone.matchChatDiagnostic("setup wizard"), "setup_wizard");
  assert.equal(JarvisPhone.matchChatDiagnostic("accessibility setup"), "setup_wizard");
  assert.equal(JarvisPhone.matchChatDiagnostic("restricted settings"), "setup_wizard");
  assert.equal(JarvisPhone.matchChatDiagnostic("jarvis setup kholo"), "setup_wizard");
});

test("matchChatDiagnostic does not hijack existing AssistantBrain intents", () => {
  const mustPassThrough = [
    "app ka status batao",
    "bots status",
    "relationship status",
    "mic test",
    "Aarohi abhi kya kar rahi hai",
    "hello",
    "top 5 kaun"
  ];
  for (const input of mustPassThrough) {
    assert.equal(JarvisPhone.matchChatDiagnostic(input), null, `Should not hijack: ${input}`);
  }
});

test("BUILD_TAG is bumped to mini-build-2026-12-11-p", () => {
  assert.equal(JarvisPhone.BUILD_TAG, "mini-build-2026-12-11-p");
});

test("formatStatusReport formats DISABLED_OR_RESTRICTED with 3-step Restricted Settings guide, repeat warning, and 2 buttons", () => {
  const res = JarvisPhone.formatStatusReport(
    {
      native: true,
      buildTag: "mini-build-2026-12-11-p",
      accessibility: false,
      accessState: "DISABLED_OR_RESTRICTED",
      restrictedLikely: true,
      sdk: 34,
      micGranted: true,
      ttsReady: true,
      assistantReady: true
    },
    { callMe: "Sudip sir" }
  );
  assert.equal(res.bubbles.length, 1);
  assert.match(res.bubbles[0], /mini-build-2026-12-11-p/);
  assert.match(res.bubbles[0], /DISABLED_OR_RESTRICTED/);
  assert.match(res.bubbles[0], /Allow restricted settings/i);
  assert.match(res.bubbles[0], /Har naya APK install karne ke baad ye dobara karna padta hai/i);
  assert.equal(res.cards.length, 1);
  const card = res.cards[0];
  assert.ok(card.rows.some((r) => /DISABLED_OR_RESTRICTED/.test(r)));
  assert.ok(card.rows.some((r) => /Foreground app: none/.test(r)));
  assert.ok(card.rows.some((r) => /Allow restricted settings/i.test(r)));
  assert.ok(card.rows.some((r) => /Har naya APK install karne ke baad ye dobara karna padta hai/i.test(r)));
  assert.equal(card.actions.length, 2);
  assert.equal(card.actions[0].arg, "appinfo");
  assert.equal(card.actions[1].arg, "accessibility");
});

test("formatStatusReport formats CONNECTED with foregroundPkg, windowReadable, and videoRows", () => {
  const res = JarvisPhone.formatStatusReport(
    {
      native: true,
      buildTag: "mini-build-2026-12-11-p",
      accessibility: true,
      accessState: "CONNECTED",
      sdk: 34,
      micGranted: true,
      ttsReady: true,
      assistantReady: true,
      foregroundPkg: "com.google.android.youtube",
      windowReadable: true,
      targetReadable: true,
      videoRows: 6,
      diagnose: "AccessState: CONNECTED, foreground: com.google.android.youtube, windowReadable: YES, videoRows: 6"
    },
    { callMe: "Boss" }
  );
  assert.match(res.bubbles[0], /CONNECTED/);
  assert.match(res.bubbles[0], /com\.google\.android\.youtube/);
  assert.match(res.bubbles[0], /Window readable: YES/);
  assert.match(res.bubbles[0], /videoRows: 6/);
  const rows = res.cards[0].rows;
  assert.ok(rows.some((r) => /com\.google\.android\.youtube/.test(r)));
  assert.ok(rows.some((r) => /Window readable: YES/.test(r)));
  assert.ok(rows.some((r) => /videoRows: 6/.test(r)));
  assert.equal(res.cards[0].actions.length, 0);
});

test("formatStatusReport formats browser fallback cleanly", () => {
  const res = JarvisPhone.formatStatusReport(
    { native: false, buildTag: JarvisPhone.BUILD_TAG },
    { callMe: "Boss", hasMic: true, secure: true }
  );
  assert.match(res.bubbles[0], new RegExp(JarvisPhone.BUILD_TAG));
  assert.ok(res.cards[0].rows.some((r) => /Web Browser/.test(r)));
});

test("formatStatusReport formats ENABLED_BUT_NOT_CONNECTED with OFF->ON guidance, Battery, and optional Auto-Recover button", () => {
  const res = JarvisPhone.formatStatusReport(
    {
      native: true,
      buildTag: "mini-build-2026-12-11-p",
      accessibility: false,
      accessState: "ENABLED_BUT_NOT_CONNECTED",
      accessibilityEnabledInSettings: true,
      hasWriteSecureSettings: true,
      batteryUnrestricted: false,
      sdk: 35,
      micGranted: true,
      ttsReady: true,
      assistantReady: true,
      foregroundPkg: "com.studygame.jarvis"
    },
    { callMe: "Sudip sir" }
  );
  assert.match(res.bubbles[0], /ENABLED_BUT_NOT_CONNECTED/);
  assert.match(res.bubbles[0], /Accessibility on dikh rahi hai par connect nahi hui\. Jarvis ko ek baar off karke phir on karo/i);
  assert.ok(res.cards[0].rows.some((r) => /ENABLED_BUT_NOT_CONNECTED/.test(r)));
  assert.ok(res.cards[0].rows.some((r) => /com\.studygame\.jarvis/.test(r)));
  assert.ok(res.cards[0].rows.some((r) => /Restricted/.test(r)));
  assert.equal(res.cards[0].actions.length, 3);
  assert.equal(res.cards[0].actions[0].arg, "accessibility");
  assert.equal(res.cards[0].actions[1].arg, "battery");
  assert.equal(res.cards[0].actions[2].cmd, "recoverAccessibility");
});

test("formatPhoneHelp includes build tag and key voice commands", () => {
  const res = JarvisPhone.formatPhoneHelp({ buildTag: JarvisPhone.BUILD_TAG }, "Boss");
  assert.match(res.bubbles[0], new RegExp(JarvisPhone.BUILD_TAG));
  assert.ok(res.cards[0].rows.length >= 5);
});

test("Step 6 contacts and routines bridge works with localStorage fallback and defaults", async () => {
  const store = new Map();
  sandbox.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k)
  };
  const savedOk = await JarvisPhone.saveContacts([{ nickname: "Riya", target: "riya_sharma07" }]);
  assert.equal(savedOk, true);
  const contacts = await JarvisPhone.getContacts();
  assert.equal(contacts.length, 1);
  assert.equal(contacts[0].nickname, "Riya");
  assert.equal(contacts[0].target, "riya_sharma07");

  const defaults = await JarvisPhone.getRoutines();
  assert.ok(defaults.some((r) => r.name === "good night"));
  assert.ok(defaults.some((r) => r.name === "padhai mode"));

  const runRes = await JarvisPhone.runRoutine("good night");
  assert.equal(runRes.ok, true);
  assert.match(runRes.message, /good night/i);
});

test("Step 7 'kya bol sakta hoon?' routes to command catalog built from NLU categories", () => {
  assert.equal(JarvisPhone.matchChatDiagnostic("Kya bol sakta hoon?"), "commands");
  assert.equal(JarvisPhone.matchChatDiagnostic("kya bol sakte hain"), "commands");
  assert.equal(JarvisPhone.matchChatDiagnostic("commands batao"), "commands");
  const cat = JarvisPhone.formatCommandCatalog({ buildTag: JarvisPhone.BUILD_TAG }, "Sudip sir");
  assert.equal(cat.cards.length, 1);
  assert.ok(cat.cards[0].rows.length >= 14, "Expected NLU intent categories");
  assert.match(cat.cards[0].title, /Kya bol sakta hoon/i);
});

test("Step 7 foreground-app suggestion chips adapt across YouTube, Instagram, and Home", () => {
  const yt = JarvisPhone.getSuggestionChipsForApp("com.google.android.youtube");
  assert.equal(yt.length, 3);
  assert.equal(yt[0].label, "dusra video chalao");
  assert.equal(yt[1].label, "options batao");
  assert.equal(yt[2].label, "gaana chalao ...");

  const ig = JarvisPhone.getSuggestionChipsForApp("com.instagram.android", "Riya");
  assert.equal(ig.length, 3);
  assert.equal(ig[0].label, "Riya ko message karo");
  assert.equal(ig[1].label, "yahan search karo ...");

  const home = JarvisPhone.getSuggestionChipsForApp("com.sec.android.app.launcher");
  assert.equal(home.length, 3);
  assert.equal(home[0].label, "Instagram kholo");
  assert.equal(home[1].label, "timer lagao");
  assert.equal(home[2].label, "status");
});
