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

test("formatStatusReport formats native Android 13+ Accessibility OFF with Restricted Settings steps and actions", () => {
  const res = JarvisPhone.formatStatusReport(
    {
      native: true,
      buildTag: "mini-build-2026-12-11-f",
      accessibility: false,
      restrictedLikely: true,
      sdk: 34,
      micGranted: true,
      ttsReady: true,
      assistantReady: true
    },
    { callMe: "Sudip sir" }
  );
  assert.equal(res.bubbles.length, 1);
  assert.match(res.bubbles[0], /mini-build-2026-12-11-f/);
  assert.match(res.bubbles[0], /Restricted Settings/i);
  assert.equal(res.cards.length, 1);
  const card = res.cards[0];
  assert.ok(card.rows.some((r) => /Accessibility: OFF/.test(r)));
  assert.ok(card.rows.some((r) => /Allow restricted settings/i.test(r)));
  assert.equal(card.actions.length, 2);
  assert.equal(card.actions[0].arg, "appinfo");
  assert.equal(card.actions[1].arg, "accessibility");
});

test("formatStatusReport formats native Accessibility ON with screen readability and video rows", () => {
  const res = JarvisPhone.formatStatusReport(
    {
      native: true,
      buildTag: "mini-build-2026-12-11-f",
      accessibility: true,
      sdk: 34,
      micGranted: true,
      ttsReady: true,
      assistantReady: true,
      foregroundPkg: "com.google.android.youtube",
      targetReadable: true,
      videoRows: 6,
      diagnose: "Accessibility ON. App: youtube. 6 videos dikh rahe hain."
    },
    { callMe: "Boss" }
  );
  assert.match(res.bubbles[0], /Accessibility ON/);
  const rows = res.cards[0].rows;
  assert.ok(rows.some((r) => /com\.google\.android\.youtube/.test(r)));
  assert.ok(rows.some((r) => /Video rows: 6/.test(r)));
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

test("formatStatusReport detects Accessibility enabled-but-disconnected state and offers OFF->ON + Battery buttons", () => {
  const res = JarvisPhone.formatStatusReport(
    {
      native: true,
      buildTag: "mini-build-2026-12-11-g",
      accessibility: false,
      accessibilityState: "disconnected",
      accessibilityEnabledInSettings: true,
      batteryUnrestricted: false,
      sdk: 35,
      micGranted: true,
      ttsReady: true,
      assistantReady: true
    },
    { callMe: "Sudip sir" }
  );
  assert.match(res.bubbles[0], /disconnect/i);
  assert.ok(res.cards[0].rows.some((r) => /PAUSED/.test(r)));
  assert.ok(res.cards[0].rows.some((r) => /Restricted/.test(r)));
  assert.equal(res.cards[0].actions.length, 2);
  assert.equal(res.cards[0].actions[0].arg, "accessibility");
  assert.equal(res.cards[0].actions[1].arg, "battery");
});

test("formatPhoneHelp includes build tag and key voice commands", () => {
  const res = JarvisPhone.formatPhoneHelp({ buildTag: JarvisPhone.BUILD_TAG }, "Boss");
  assert.match(res.bubbles[0], new RegExp(JarvisPhone.BUILD_TAG));
  assert.ok(res.cards[0].rows.length >= 5);
});
