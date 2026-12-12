"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const sandbox = { console, Object, String, RegExp, Date, Math, Array, Number, JSON, Error };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.runInNewContext(fs.readFileSync("./mini-personal-store.js", "utf8"), sandbox, { filename: "mini-personal-store.js" });
const Store = sandbox.MiniPersonalStore;

test("Contact nickname resolves exact and fuzzy spoken names to Instagram username", () => {
  const contacts = Store.sanitizeContacts([
    { nickname: "Riya", target: "riya_sharma07" },
    { nickname: "Rahul", target: "rahul.verma99" },
  ]);
  const r1 = Store.resolveContact(contacts, "Riya");
  assert.equal(r1.resolvedFromSaved, true);
  assert.equal(r1.target, "riya_sharma07");

  const r2 = Store.resolveContact(contacts, "ria");
  assert.equal(r2.resolvedFromSaved, true);
  assert.equal(r2.target, "riya_sharma07");

  const r3 = Store.resolveContact(contacts, "Priya");
  assert.equal(r3.resolvedFromSaved, false);
  assert.equal(r3.target, "Priya");
});

test("Default routines include 'good night' and 'padhai mode' (25 min timer, music pause, torch off)", () => {
  const defs = Store.defaultRoutines();
  assert.equal(defs.length, 2);
  const gn = defs.find((r) => r.name === "good night");
  const pm = defs.find((r) => r.name === "padhai mode");
  assert.ok(gn, "Expected default 'good night' routine");
  assert.ok(pm, "Expected default 'padhai mode' routine");
  assert.deepEqual(JSON.parse(JSON.stringify(pm.actions)), [
    { type: "set_timer", value: "25" },
    { type: "music_pause", value: "" },
    { type: "torch_off", value: "" },
  ]);
});

test("Voice routine matcher matches 'good night routine chalao', 'padhai mode', and custom routines without hijacking plain 'good night'", () => {
  const routines = Store.sanitizeRoutines([
    ...Store.defaultRoutines(),
    {
      name: "gym",
      actions: [
        { type: "open_app", value: "Spotify" },
        { type: "volume", value: "80" },
      ],
    },
  ]);

  const m1 = Store.matchRoutineFromVoice(routines, "good night routine chalao");
  assert.equal(m1 && m1.name, "good night");

  const m2 = Store.matchRoutineFromVoice(routines, "padhai mode");
  assert.equal(m2 && m2.name, "padhai mode");

  const m3 = Store.matchRoutineFromVoice(routines, "padai mode chalao");
  assert.equal(m3 && m3.name, "padhai mode");

  const m4 = Store.matchRoutineFromVoice(routines, "gym routine chalao");
  assert.equal(m4 && m4.name, "gym");

  // Plain "good night" greeting without "routine" does NOT hijack Step 12 greeting
  const mPlain = Store.matchRoutineFromVoice(routines, "good night");
  assert.equal(mPlain, null);
});
