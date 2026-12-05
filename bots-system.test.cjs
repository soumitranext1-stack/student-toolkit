// node bots-system.test.cjs  — bots ka dimaag (dialogue + game logic) check karta hai
const assert = require("assert");
const B = require("./bots-system.js");

// Gender tokens: {bot ladka|ladki}  [player ladka|ladki]
const aria = B.ROSTER.find((b) => b.uid === "bot_aria"), leo = B.ROSTER.find((b) => b.uid === "bot_leo");
assert.strictEqual(B.fmt("Main jeet{ta|ti} hoon", aria), "Main jeetti hoon");
assert.strictEqual(B.fmt("Main jeet{ta|ti} hoon", leo), "Main jeetta hoon");
assert.strictEqual(B.fmt("Tum [gaye|gayi]", leo, { playerGender: "female" }), "Tum gayi");
assert.strictEqual(B.fmt("Hi {naam}", leo, { naam: "Sam" }), "Hi Sam");

// Message samajhna
assert(B.understand("bhai 1v1 khelega?").includes("challenge"));
assert(B.understand("tu bot hai kya").includes("bot"));
assert(B.understand("bff bana le").includes("bff"));
assert(B.understand("haan chal").includes("yes"));
assert(!B.understand("haha").includes("yes"));

// Stone-Paper-Scissors: 0=stone 1=paper 2=scissors
assert.strictEqual(B.rpsRound(1, 0), 1);
assert.strictEqual(B.rpsRound(0, 1), -1);
assert.strictEqual(B.rpsRound(2, 1), 1);
assert.strictEqual(B.rpsRound(0, 2), 1);
assert.strictEqual(B.rpsRound(2, 2), 0);

// Math race
for (let i = 0; i < 200; i++) { const q = B.makeMathQ(1 + (i % 3)); assert(Number.isInteger(q.ans) && q.ans >= 0); }
assert.strictEqual(B.mathPoint(true, 1000, { right: true, ms: 3000 }), 1);
assert.strictEqual(B.mathPoint(true, 4000, { right: true, ms: 3000 }), -1);
assert.strictEqual(B.mathPoint(false, 1000, { right: false, ms: 3000 }), 0);

// Har bot ke har situation ke liye dialogue maujood hai
for (const bot of B.ROSTER) for (const k of ["greet", "win", "lose", "offer", "talk", "thanks", "bffAsk", "bot", "love"]) {
  const line = B.say(bot, k, { naam: "Sam", reward: "Rose" });
  assert(line && !/[{}\[\]]/.test(line), bot.uid + " / " + k + " -> " + line);
}
console.log("bots-system tests: OK (" + B.ROSTER.length + " bots)");
