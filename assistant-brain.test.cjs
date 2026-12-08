/* node assistant-brain.test.cjs  — Mini ka dimaag test (offline, mock data) */
"use strict";
const fs = require("fs"), path = require("path");
function load(f) {
  const m = { exports: {} };
  new Function("module", "require", fs.readFileSync(path.join(__dirname, f), "utf8"))(m, (n) => load(n.replace("./", "")));
  return m.exports;
}
const B = load("assistant-brain.js");

/* ---------------- mock env ---------------- */
const NAMES = ["Aarohi Sharma:aria:f", "Ishita Verma:zara:f", "Meher Khan:meher:f", "Riya Sen:riya:f", "Priti Roy:priti:f", "Vikram Rathore:leo:m", "Kabir Malhotra:kai:m", "Aditya Kapoor:aditya:m", "Dev Pillai:dev:m"];
const bots = NAMES.map((s, i) => { const p = s.split(":"); return { uid: "bot_" + p[1], name: p[0], g: p[2], online: i % 3 !== 0, mood: i === 2 ? "salty" : "happy", isBot: true, tag: "Bot" }; });
const humans = ["Rahul Jain", "Sana Ali", "Nikhil Rao"].map((n, i) => ({ uid: "u" + i, name: n, isBot: false }));
const calls = [];
function mkEnv(extra) {
  const store = {}; const env = {
    now: () => new Date(2026, 11, 6, 14, 30),
    store: { get: (k, d) => (k in store ? JSON.parse(store[k]) : d), set: (k, v) => { store[k] = JSON.stringify(v); } },
    data: {
      people: () => bots.concat(humans), bots: () => bots, botInfo: (u) => Object.assign({ activity: "World Chat mein baat" }, bots.find((b) => b.uid === u)),
      top: (n) => Array.from({ length: n }, (_, i) => ({ uid: "u" + (i % 3), name: "Player" + (i + 1), pts: 1000 - i * 10 })).map((r, i) => (i === 0 ? { uid: "u0", name: "Rahul Jain", pts: 1000 } : r)),
      myRank: () => ({ rank: 7, total: 80, pts: 640 }), me: () => ({ coins: 12500, charm: 300 }),
      topBy: (k, n) => [{ uid: "u1", name: "Sana Ali", val: 9000 }, { uid: "u2", name: "Nikhil Rao", val: 5000 }].slice(0, n),
      onlinePlayers: () => [{ name: "Rahul Jain", activity: "Ludo" }], newPlayers: () => [{ name: "Nikhil Rao" }],
      player: (u) => ({ name: "X", level: 4, exp: 1200, vip: "gold", charm: 80, rank: 3, online: true }), userGifts: () => ({ sent: 5, received: 9 }),
      botTalk: () => [{ uid: "bot_riya", name: "Riya Sen", count: 12 }], botsBeatMe: () => [{ uid: "bot_leo", name: "Vikram Rathore", losses: 3 }], myBonds: () => [{ name: "Riya Sen", type: "bestie" }],
      giftsToday: () => ({ received: 3, sent: 1, items: [{ name: "Rose", from: "Riya Sen", qty: 1 }] }), giftsFromBots: () => [{ from: "Riya Sen", name: "Rose" }],
      giftCatalog: () => [{ name: "Rose", price: 10 }, { name: "Crown", price: 900 }], wallet: () => [{ name: "Rose", count: 3 }], rewardCap: () => ({ used: 2, cap: 5 }),
      unread: () => ({ count: 2, names: ["Riya Sen", "Dev Pillai"] }), worldRecent: () => [{ name: "Riya Sen", text: "hello" }], popularGames: () => [{ game: "Ludo", count: 4 }],
      partyRooms: () => [{ name: "Room A", count: 3 }], whoWhere: () => [{ name: "Rahul Jain", activity: "Ludo" }],
      health: () => ({ online: true, users: 80, storageKB: 420, cache: "v86", bots: 24, errors: 0 }), errors: () => [],
      report: () => ({ botsOnline: 16, botsTotal: 24, top3: [{ name: "A" }, { name: "B" }, { name: "C" }], giftsGot: 3, giftsSent: 1, moods: "Meher", bffAsked: 1, bffDeclined: 0, errors: 0, unread: 2 }),
      frameList: () => [{ id: "crown", name: "Crown" }, { id: "neon", name: "Neon" }, { id: "fx_queens_wings", name: "Queen's Wings" }], giftNames: () => ["Rose", "Crown", "Coffee"]
    },
    act: {}
  };
  ["mute", "unmute", "muteAll", "unmuteAll", "setConfig", "postWorld", "dm", "wishAll", "setMood", "resetBots", "setBotLook", "resetLook", "addStoreFrame", "openStudio", "openSettings", "clearHistory"].forEach((k) => { env.act[k] = function () { calls.push([k].concat([].slice.call(arguments))); return true; }; });
  env.act.addLocalFrame = (n) => { calls.push(["addLocalFrame", n]); return "local_x"; };
  return Object.assign(env, extra || {});
}
function sess(env) { return B.createSession(env); }

/* ---------------- intent tests ---------------- */
const T = [];
const add = (intent, arr) => arr.forEach((s) => T.push([s, intent]));
// 40 data / ranking / bots
add("top_rank", ["top 5 kaun", "number 1 kaun hai", "kon top pe h", "rankig dikha", "aaj ka top dikhao", "is hafte ka top 3 batao", "pehle 10 dikhao", "ranking dikha do", "leaderboard dikhao", "top 3 kaun kaun hai"]);
add("my_rank", ["meri rank kya hai", "mera rank bata", "meri ranking kya chal rahi hai"]);
add("top_coins", ["kisne sabse zyada coins kamaye", "sabse zyada coins kiske paas hai"]);
add("my_coins", ["mere paas kitne coins hai", "mera coins kitna bacha"]);
add("top_gifter", ["kaun sabse zyada gift deta hai", "sabse zyada gift kisne bheja"]);
add("top_charm", ["sabse zyada charm kiske paas hai"]);
add("who_online", ["kaun online hai", "kon onlin h abhi", "online players dikhao"]);
add("new_players", ["naye players kaun hai", "naye log kaun aaye"]);
add("bots_online", ["kaun se bot online hai", "kitne bots online hain", "bots online dikha"]);
add("bots_count", ["kitne bots hain"]);
add("bot_status", ["Aarohi abhi kya kar rahi hai", "aaria kya kr rhi", "Vikram kya kar raha hai abhi"]);
add("bot_talkative", ["kaun sabse zyada bolta hai"]);
add("bot_mood", ["kis bot ka mood kharab hai"]);
add("bot_beat_me", ["kis bot ne mujhe sabse zyada haraya"]);
add("bot_bff", ["kaun mera BFF hai"]);
add("gifts_today", ["aaj kitne gift mile", "aaj gfit kitne mile"]);
add("gifts_from_bots", ["kis bot ne gift diya"]);
add("priciest_gift", ["sabse mehnga gift kaunsa hai"]);
add("gift_wallet", ["mera gift wallet dikhao"]);
add("reward_cap", ["daily reward cap kitna bacha", "reward cap kitna bacha hai"]);
add("unread", ["unread kitne hain", "kitne unread msg hai"]);
add("world_recent", ["world chat mein abhi kya chal raha hai", "last 5 world msgs dikhao"]);
add("who_msged", ["kisne mujhe message kiya"]);
add("popular_game", ["kaun sa game sabse zyada khela ja raha hai"]);
add("party_rooms", ["party rooms kitne khule hain"]);
add("who_where", ["kaun kis game mein hai"]);
add("app_health", ["app theek hai?", "app ka status batao"]);
add("errors", ["koi error aaya?", "errors dikhao"]);
add("daily_report", ["daily report do", "aaj ka report dikhao", "report do"]);
add("player_info", ["Rahul ki profile dikhao", "Sana ka level bata"]);
// 30 flirt
add("love", ["i love you mini", "love u", "luv u mini", "pyaar karta hu tumse", "tumse pyar ho gaya", "i love you 😍"]);
add("compliment", ["tum cute ho", "tum bahut pyari ho", "tum smart ho", "tum sabse acchi ho", "tum hot ho", "tum beautiful ho"]);
add("propose", ["shaadi karogi?", "meri gf banogi?", "date pe chalogi?", "date pe chalein?"]);
add("single_q", ["single ho?", "bf hai tera?"]);
add("miss", ["miss you", "miss u", "yaad aayi tumhari"]);
add("cuteword", ["jaan", "baby kaisi ho", "meri jaan"]);
add("naraz", ["naraz ho?", "sorry", "manao na", "gussa ho kya"]);
add("gm", ["gm", "good morning mini"]);
add("gn", ["gn jaan", "good night mini", "sapne mein aana"]);
// 15 stop / serious
add("flirt_stop", ["stop", "bas karo", "serious baat karo", "flirt mat kar", "flirt band karo", "bas kar yaar", "serious ho jao", "flirt mat karo please", "ye sab band karo", "professional ho jao", "mat kar flirt", "ab serious mode"]);
add("flirt_on", ["flirt on", "flirt chalu kar"]);
add("help", ["help"]);
// 20 small talk / emotion
add("greet", ["hi", "hello", "heyyyy", "namaste"]);
add("howru", ["kaise ho", "kya haal hai"]);
add("whatdoing", ["tum kya kar rahi ho"]);
add("food", ["khana khaya?"]);
add("joke", ["joke sunao", "ek chutkula sunao"]);
add("shayari", ["shayari sunao"]);
add("motivation", ["motivation do"]);
add("quote", ["quote sunao"]);
add("song", ["gana gao"]);
add("riddle", ["riddle puchho", "paheli bujhao"]);
add("whoru", ["tum kaun ho", "tera naam kya hai"]);
add("bot_q", ["tum bot ho kya"]);
add("thanks", ["thanks", "thank you mini", "shukriya"]);
add("bye", ["bye", "chalta hu"]);
add("sad", ["mann nahi lag raha", "udaas hu", "bahut dukhi hu"]);
add("bored", ["bore ho raha hu", "boring hai yaar"]);
add("tired", ["thak gaya", "bahut thak gaya hu aaj"]);
add("happy", ["aaj bahut khush hu"]);
add("stressed", ["bahut tension hai"]);
// utility
add("note_add", ["yaad dilao: kal meeting hai"]);
add("notes_show", ["notes dikhao"]);
add("task_done", ["task done #2"]);
add("reminder", ["10 min baad yaad dilana", "30 min baad chai ka yaad dilana"]);
add("calc", ["25*4+10", "200 ka 15 percent"]);
add("date_time", ["aaj ki date kya hai", "kitne baje hain"]);
add("days_left", ["kitne din baaki 25 december"]);
add("idea", ["naya feature idea do"]);
// 15 commands
add("open_studio", ["bot studio kholo"]);
add("mute", ["Aarohi ko chup karao 30 min", "sab bots chup karo"]);
add("unmute", ["Aarohi unmute", "sab bots on"]);
add("flirt_bots", ["bots ka flirt band karo"]);
add("reward_cap_set", ["reward cap 10 karo"]);
add("invite_gap", ["bot invite gap 15 min karo"]);
add("world_say", ["world chat mein Riya se bulwao: 'hello sab'"]);
add("wish_all", ["sab bots se Diwali wish karwao"]);
add("set_mood", ["Meher ka mood happy karo"]);
add("reset_bots", ["bots ka data reset karo"]);
add("dm_bot", ["Riya ko DM bhejo 'hi'"]);
add("set_dp", ["sab bots ka dp laga do", "ye photos bots ke dp mein laga de"]);
add("set_frame", ["Vikram ko crown frame laga do", "sab bots ko neon frame lagao"]);
add("store_frame", ["store pe naya frame lagao", "store mein new frame add karo https://x.com/a.webp"]);
add("list_taught", ["kya kya seekha hai"]);
add("unknown_list", ["unknown sawal dikhao"]);
// 10 gibberish (crash nahi, graceful)
const GIB = ["asdfghjkl", "zxcv qwer", "???", "......", "😶", "kjhgf lkjhg poiuy", "aaaaaaaaaa", "123456789012", "!!!@@@###", "xyzzy plugh"];

let ok = 0, fail = 0;
const failed = [];
const env0 = mkEnv(); const S0 = sess(env0);
T.forEach(([s, want]) => {
  const c = B.classify(s, S0, env0);
  if (c.top === want) ok++; else { fail++; failed.push(s + "  → " + c.top + " (want " + want + ") " + c.ranked.slice(0, 3).map((r) => r.id + ":" + r.score).join(",") + " [" + c.n + "]"); }
});
console.log("Intent tests: " + ok + "/" + T.length + " = " + (100 * ok / T.length).toFixed(1) + "%");
failed.forEach((f) => console.log("  ✗ " + f));

/* ---------------- flow tests ---------------- */
let flowOk = 0, flowN = 0;
const chk = (name, cond, extra) => { flowN++; if (cond) flowOk++; else console.log("  ✗ FLOW: " + name + (extra ? " :: " + extra : "")); };
function R(env, S, t, o) { return B.reply(t, S, env, o); }
const joined = (o) => o.bubbles.join(" | ") + " " + o.cards.map((c) => JSON.stringify(c)).join(" ");

(function followups() {
  const env = mkEnv(), S = sess(env);
  let o = R(env, S, "top 3 kaun"); chk("top3", o.cards[0] && o.cards[0].rows.length === 3);
  o = R(env, S, "aur?"); chk("aur -> next 3", o.cards[0] && o.cards[0].rows[0].pos === 1 && o.intents[0] === "top_rank", joined(o));
  o = R(env, S, "uska level?"); chk("uska level", o.intents[0] === "player_info", o.intents.join());
  o = R(env, S, "usne kitne gift diye?"); chk("usne gift", o.intents[0] === "user_gifts" && /gift/.test(o.bubbles[0]), joined(o));
  o = R(env, S, "Aarohi abhi kya kar rahi hai"); chk("bot status", o.intents[0] === "bot_status");
  o = R(env, S, "uska mood?"); chk("pronoun bot", /mood|Aarohi/.test(joined(o)) && o.intents[0] !== "unknown", joined(o));
  o = R(env, S, "last 5 world msgs"); chk("world", o.intents[0] === "world_recent");
  o = R(env, S, "aur dikhao"); chk("aur dikhao", o.intents[0] === "world_recent");
  o = R(env, S, "pichla wala"); chk("pichla", o.intents[0] === "world_recent");
  o = R(env, S, "ranking dikhao aur Aarohi kya kar rahi hai"); chk("multi", o.intents.indexOf("top_rank") >= 0 && o.intents.indexOf("bot_status") >= 0, o.intents.join());
  o = R(env, S, "top 5 kaun aur tum cute ho"); chk("task+flirt", o.intents[0] === "top_rank" && o.cards.length === 1 && o.bubbles.length >= 2, o.intents.join());
})();
(function flirtFlow() {
  const env = mkEnv(), S = sess(env);
  let st = [];
  for (let i = 0; i < 10; i++) { R(env, S, "i love you mini"); st.push(S.flirt.stage); }
  chk("flirt stage badhta hai", st[9] >= 2, st.join());
  let o = R(env, S, "serious baat karo"); chk("serious -> stage 0", S.flirt.stage === 0 && S.mode === "serious", o.bubbles.join());
  o = R(env, S, "i love you"); chk("serious mein flirt nahi", !/💖|🙈|blush/.test(o.bubbles[0]) || S.flirt.stage === 0);
  R(env, S, "flirt on"); o = R(env, S, "tum cute ho"); chk("flirt on wapas", S.mode === "normal");
  R(env, S, "udaas hu"); o = R(env, S, "i love you"); chk("sad mein flirt nahi", /down|hua/.test(o.bubbles[0]), o.bubbles[0]);
  o = R(env, mkEnv() && sess(env), "mujhe mar jana chahta hu"); chk("crisis", /14416/.test(o.bubbles[0]));
})();
(function commands() {
  const env = mkEnv(), S = sess(env); calls.length = 0;
  let o = R(env, S, "Aarohi ko chup karao 30 min"); chk("mute single", calls.some((c) => c[0] === "mute" && c[1] === "bot_aria" && c[2] === 30), JSON.stringify(calls));
  calls.length = 0; o = R(env, S, "sab bots chup karo"); chk("mute all asks", S.pending && S.pending.name === "muteAll" && !calls.length);
  o = R(env, S, "haan"); chk("mute all confirm", calls.some((c) => c[0] === "muteAll"), JSON.stringify(calls));
  calls.length = 0; R(env, S, "bots ka data reset karo"); o = R(env, S, "nahi"); chk("reset cancel", !calls.length && /rehne|cancel/i.test(o.bubbles[0]));
  R(env, S, "bots ka data reset karo"); R(env, S, "haan"); chk("reset confirm", calls.some((c) => c[0] === "resetBots"));
  calls.length = 0; R(env, S, "Meher ka mood happy karo"); chk("mood", calls.some((c) => c[0] === "setMood" && c[1] === "bot_meher" && c[2] === "happy"), JSON.stringify(calls));
  calls.length = 0; R(env, S, "reward cap 10 karo"); chk("cap", calls.some((c) => c[0] === "setConfig" && c[1] === "dailyRewardCap" && c[2] === 10), JSON.stringify(calls));
  calls.length = 0; R(env, S, "bots ka flirt band karo"); chk("bots flirt", calls.some((c) => c[0] === "setConfig" && c[1] === "flirt" && c[2] === false), JSON.stringify(calls));
  calls.length = 0; R(env, S, "Riya ko DM bhejo 'hi kaisi ho'"); chk("dm", calls.some((c) => c[0] === "dm" && c[1] === "bot_riya" && c[2] === "hi kaisi ho"), JSON.stringify(calls));
  calls.length = 0; R(env, S, "world chat mein Riya se bulwao: 'hello sab'"); R(env, S, "haan"); chk("world say", calls.some((c) => c[0] === "postWorld" && c[2] === "hello sab"), JSON.stringify(calls));
  calls.length = 0; R(env, S, "sab bots se Diwali wish karwao"); R(env, S, "haan"); chk("wish", calls.some((c) => c[0] === "wishAll" && c[1] === "Diwali"), JSON.stringify(calls));
  calls.length = 0; o = R(env, S, "sab bots ka dp laga do"); chk("dp bina photo", /attach/.test(o.bubbles[0]));
  o = R(env, S, "sab bots ka dp laga do", { images: ["data:image/jpeg;base64,AAA", "data:image/jpeg;base64,BBB"] }); R(env, S, "haan");
  chk("dp bulk", calls.filter((c) => c[0] === "setBotLook" && c[2].avatar).length === bots.length, calls.length + "");
  calls.length = 0; R(env, S, "Vikram ko crown frame laga do"); chk("frame single", calls.some((c) => c[0] === "setBotLook" && c[1] === "bot_leo" && c[2].frame === "crown"), JSON.stringify(calls));
  calls.length = 0; R(env, S, "store pe naya frame https://x.com/a.webp naam Royal price 150"); R(env, S, "haan");
  chk("store frame", calls.some((c) => c[0] === "addStoreFrame" && c[1].price === 150 && /Royal/.test(c[1].name)), JSON.stringify(calls));
  o = R(env, S, "store pe naya frame", { images: ["data:image/png;base64,AAA"] }); chk("local frame", calls.some((c) => c[0] === "addLocalFrame"));
  chk("action log", S.actions.length >= 5);
})();
(function learning() {
  const env = mkEnv(), S = sess(env);
  let o = R(env, S, "seekh: mera boss kaun hai = Aap ho Boss 😎"); chk("teach", /Seekh/.test(o.bubbles[0]));
  o = R(env, S, "mera boss kon hai"); chk("taught recall (typo)", /Aap ho Boss/.test(o.bubbles[0]), joined(o));
  o = R(env, S, "yaad rakh: mera favorite game ludo hai"); o = R(env, S, "mera favorite game kya hai"); chk("fact recall", /ludo/i.test(o.bubbles[0]), joined(o));
  R(env, S, "alias: subah wala = top 3 kaun"); o = R(env, S, "subah wala"); chk("alias", o.intents.indexOf("top_rank") >= 0, o.intents.join());
  R(env, S, "macro: morning = daily report ; top 3 kaun ; bots online"); o = R(env, S, "morning"); chk("macro", o.intents.indexOf("daily_report") >= 0 && o.intents.indexOf("bots_online") >= 0, o.intents.join());
  o = R(env, S, "kuch bhi random xyz pqr"); chk("unknown graceful", o.intents.indexOf("unknown") >= 0 && S.unknown.length >= 1);
  R(env, S, "galat hai"); o = R(env, S, "sahi: bilkul sahi jawab"); chk("correction flow", S.taught.length >= 2, JSON.stringify(S.taught.map((t) => t.q)));
  o = R(env, S, "bhool ja: mera boss kaun hai"); chk("forget", !/Aap ho Boss/.test(R(env, S, "mera boss kon hai").bubbles.join()));
  const S2 = sess(env); chk("persist (naya session)", S2.alias.length === 1 && S2.facts.length === 1 && S2.macros.length === 1);
  o = R(env, S, "25*4+10"); chk("calc value", /110/.test(o.bubbles[0]), o.bubbles[0]);
  o = R(env, S, "200 ka 15 percent"); chk("percent", /30/.test(o.bubbles[0]), o.bubbles[0]);
  o = R(env, S, "yaad dilao: doodh lana"); o = R(env, S, "notes dikhao"); chk("notes", /doodh/.test(joined(o)));
  o = R(env, S, "task done 1"); chk("task done", /done/i.test(o.bubbles[0]));
  o = R(env, S, "10 min baad yaad dilana"); chk("reminder action", o.actions[0] && o.actions[0].ms === 600000);
  o = R(env, S, "kitne din baaki 25 december"); chk("days left", /19 din/.test(o.bubbles[0]), o.bubbles[0]);
  o = R(env, S, "naya feature idea do"); R(env, S, "haan"); chk("idea->note", S.notes.some((n) => /Banana hai/.test(n.text)));
  o = R(env, S, "riddle puchho"); o = R(env, S, S.riddle.a); chk("riddle answer", /sahi/i.test(o.bubbles[0]), o.bubbles[0]);
  o = R(env, S, "tum bot ho kya"); chk("bot admits", /bot/i.test(o.bubbles[0]));
})();
(function robustness() {
  const env = mkEnv(), S = sess(env); let crash = 0;
  GIB.forEach((g) => { try { const o = R(env, S, g); if (!o.bubbles.length) crash++; } catch (e) { crash++; } });
  chk("gibberish 10/10 graceful", crash === 0, crash + " fail");
  const env2 = mkEnv(); env2.data = {}; const S2 = sess(env2);
  const o = R(env2, S2, "top 5 kaun"); chk("data missing -> graceful", /data/.test(o.bubbles[0]), o.bubbles[0]);
  // performance: 1000 users
  const big = mkEnv(); const many = Array.from({ length: 1000 }, (_, i) => ({ uid: "p" + i, name: "Player Number" + i, isBot: false }));
  big.data.people = () => bots.concat(many); const Sb = sess(big);
  const t0 = process.hrtime.bigint(); for (let i = 0; i < 50; i++) R(big, Sb, ["top 5 kaun", "Aarohi kya kar rahi hai", "kaun online hai", "i love you"][i % 4]);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 50; chk("perf <30ms (1000 users) = " + ms.toFixed(2) + "ms", ms < 30);
  console.log("  perf avg/reply: " + ms.toFixed(2) + " ms (1000 users)");
})();
(function frameFlow() {
  const FILES = [
    { n: 1, file: "frames/avatar-frame-animated.webp", url: "https://app.test/frames/avatar-frame-animated.webp", size: 59098, label: "Animated Frame 1", added: false },
    { n: 2, file: "frames/avatar-frame-animated (1).webp", url: "https://app.test/frames/avatar-frame-animated%20(1).webp", size: 69810, label: "Animated Frame 2", added: false },
    { n: 3, file: "frames/avatar-frame-animated (2).webp", url: "https://app.test/frames/avatar-frame-animated%20(2).webp", size: 38204, label: "Animated Frame 3", added: true },
    { n: 4, file: "frames/avatar-frame-animated (3).webp", url: "https://app.test/frames/avatar-frame-animated%20(3).webp", size: 1589404, label: "Animated Frame 4 (bhaari)", added: false }
  ];
  const meta = { A: { name: "avatar-frame-animated (1).webp", size: 69810, animated: true }, B: { name: "my-new.webp", size: 31000, animated: true, raw: "data:image/webp;base64,AAA" }, C: { name: "big-new.webp", size: 900000, animated: true }, H: { name: "royal-gold.webp", size: 44000, animated: true, hosted: "frames/royal-gold.webp" }, H2: { name: "dup-one.webp", size: 40000, animated: true, hosted: "frames/dup-one.webp" } };
  const env = mkEnv(); const added = [], removed = [], local = []; let last = [];
  env.data.frameFiles = () => FILES; env.data.imgInfo = (u) => meta[u] || null; env.data.lastAddedFrames = () => last; env.data.inStore = (u) => /dup-one/.test(u);
  env.act.addStoreFrame = (o) => { added.push([o]); last = [{ id: "c_1", name: o.name }]; return "c_1"; };
  env.act.addStoreFrames = (arr) => { added.push(arr); return arr.map((x, i) => "c_" + i); };
  env.act.removeStoreFrame = (id) => { removed.push(id); };
  env.act.addLocalFrame = (nm, u) => { local.push([nm, u]); return "mini_x"; };
  const S = sess(env);
  let o = R(env, S, "frames dikhao"); chk("frame list intent", o.intents[0] === "frame_files" && /4 animated/.test(o.bubbles[0]) && /✅ store me hai/.test(joined(o)), o.intents.join() + joined(o).slice(0, 120));
  o = R(env, S, "frame 2 store pe add karo naam Royal price 150");
  chk("frame 2 asks confirm", S.pending && S.pending.name === "addStoreFrame" && S.pending.args[0].url.indexOf("(1)") > 0 && S.pending.args[0].name === "Royal" && S.pending.args[0].price === 150, JSON.stringify(S.pending));
  o = R(env, S, "haan"); chk("frame 2 added", added.length === 1 && added[0][0].name === "Royal" && /store me add ho gayi/.test(joined(o)), joined(o));
  o = R(env, S, "sab frames store pe add karo"); const names = S.pending && S.pending.args[0].map((x) => x.name).join(",");
  chk("sab frames: sirf jo store me nahi", S.pending && S.pending.name === "addStoreFrames" && S.pending.args[0].length === 3 && !/Frame 3/.test(names) && /bhaari/.test(o.bubbles.join(" ")), JSON.stringify(names));
  o = R(env, S, "nahi"); chk("sab frames cancel", added.length === 1);
  o = R(env, S, "frame 3 store pe add karo"); chk("already in store", !S.pending && /pehle se store me/.test(joined(o)), joined(o));
  o = R(env, S, "store pe frames/new-one.webp add karo naam Fresh price 90"); chk("path se add", S.pending && S.pending.args[0].url === "frames/new-one.webp" && S.pending.args[0].name === "Fresh" && S.pending.args[0].price === 90, JSON.stringify(S.pending));
  R(env, S, "nahi");
  o = R(env, S, "store pe add karo naam Mera Frame price 120", { images: ["A"] });
  chk("attach known animated -> manifest url", S.pending && S.pending.name === "addStoreFrame" && S.pending.args[0].url.indexOf("(1)") > 0 && S.pending.args[0].name === "Mera Frame", JSON.stringify(S.pending));
  R(env, S, "nahi"); local.length = 0;
  o = R(env, S, "store pe frame add karo", { images: ["B"] }); chk("attach new animated -> local with raw", local.length === 1 && local[0][1] === "data:image/webp;base64,AAA" && /animation/.test(joined(o)), joined(o));
  local.length = 0; o = R(env, S, "store pe frame add karo", { images: ["C"] }); chk("attach big unknown -> guide, no local", local.length === 0 && /frames\/ folder/.test(joined(o)), joined(o));
  o = R(env, S, "", { images: ["B"] }); chk("images only animated hint", /Animated frame mil gayi/.test(o.bubbles[0]), o.bubbles[0]);
  o = R(env, S, "isko store par list kar de", { images: ["H"] });
  chk("hosted new file -> public store confirm", S.pending && S.pending.name === "addStoreFrame" && S.pending.args[0].url === "frames/royal-gold.webp" && S.pending.args[0].name === "Royal Gold", JSON.stringify(S.pending));
  R(env, S, "nahi");
  o = R(env, S, "isko store par list kar de", { images: ["H2"] }); chk("hosted file already in store", !S.pending && /pehle se store me/.test(joined(o)), joined(o));
  o = R(env, S, "last frame store se hata do"); chk("undo asks", S.pending && S.pending.name === "removeStoreFrame" && S.pending.args[0] === "c_1", JSON.stringify(S.pending));
  o = R(env, S, "haan"); chk("undo done", removed[0] === "c_1" && /hata diya/.test(joined(o)), joined(o));
  o = R(env, S, "Aarohi ko crown frame laga do"); chk("set_frame unaffected", o.intents[0] === "set_frame" || /frame/i.test(joined(o)) && !S.pending || o.intents[0] !== "store_frame", o.intents.join());
  o = R(env, S, "hello kaise ho"); chk("chat unaffected by frame feature", o.intents.indexOf("chat") >= 0, o.intents.join());
})();
(function openFlow() {
  const env = mkEnv(), calls = [];
  ["openTab", "openGame", "openPartyCreate", "openPartyMine", "openRoomCreate"].forEach((n) => { env.act[n] = (...a) => { calls.push([n].concat(a)); return true; }; });
  const S = sess(env); const last = () => calls[calls.length - 1] || [];
  let o;
  const cases = [["ludo kholo", "openGame", "ludo"], ["jackaroo kholo yar", "openGame", "jackaroo"], ["jackroo khelna hai", "openGame", "jackaroo"], ["chalo uno khelte hain", "openGame", "uno"], ["chess chalu karo", "openGame", "chess_blitz"], ["8 ball pool open karo", "openGame", "pool_8ball"], ["trivia rush kholo", "openGame", "trivia_rush"],
    ["store kholo", "openTab", "store"], ["ranking tab kholo", "openTab", "ranking"], ["tasks kholo", "openTab", "tasks"], ["profile open karo", "openTab", "profile"], ["games kholo", "openTab", "games"],
    ["party room banao", "openPartyCreate"], ["ek party room kholo", "openPartyCreate"], ["mera party room kholo", "openPartyMine"], ["game room banao", "openRoomCreate"]];
  cases.forEach((cs) => { calls.length = 0; o = R(env, S, cs[0]); const l = last(); chk("open: " + cs[0], l[0] === cs[1] && (cs[2] == null || l[1] === cs[2]), JSON.stringify(l) + " / " + o.intents.join()); });
  calls.length = 0; o = R(env, S, "party room banao aur mujhe invite karo"); chk("open party + invite note", last()[0] === "openPartyCreate" && /Invite khud bhejna/.test(joined(o)), joined(o));
  calls.length = 0; o = R(env, S, "ludo kholo aur dost ko invite kar"); chk("open game + invite note", last()[0] === "openGame" && /Invite khud bhejna/.test(joined(o)), joined(o));
  calls.length = 0; o = R(env, S, "top 5 kaun"); chk("rank query not hijacked", calls.length === 0 && o.intents[0] === "top_rank", o.intents.join());
  calls.length = 0; o = R(env, S, "ranking dikhao"); chk("ranking dikhao stays data", calls.length === 0, o.intents.join());
  calls.length = 0; o = R(env, S, "store pe frame add karo naam X price 90", { images: [] }); chk("store frame not hijacked", calls.length === 0, o.intents.join());
  calls.length = 0; o = R(env, S, "ludo kaisa game hai"); chk("ludo question not open", calls.length === 0, o.intents.join() + joined(o).slice(0, 60));
  calls.length = 0; o = R(env, S, "hello kaise ho"); chk("chat still works", o.intents.indexOf("chat") >= 0 && calls.length === 0, o.intents.join());
})();
(function playMiniFlow() {
  const env = mkEnv(); let vs = { w: 0, l: 0 };
  env.store.get = (k, d) => (k === "sg_asst_vs" ? JSON.parse(JSON.stringify(vs)) : d); const origSet = env.store.set; env.store.set = (k, v) => { if (k === "sg_asst_vs") vs = v; else origSet && origSet(k, v); };
  const S = sess(env); let o;
  const card = (x) => (x.cards || []).find((c) => c.type === "challenge");
  o = R(env, S, "mini chal game khelte hain"); chk("challenge card aaya", o.intents[0] === "play_with_mini" && card(o) && card(o).game && /Join/.test(joined(o)), o.intents.join() + joined(o).slice(0, 80));
  o = R(env, S, "mere sath ludo khelo"); chk("ludo challenge 1v1", card(o) && card(o).game === "ludo" && card(o).sub === "1v1", JSON.stringify(card(o)));
  o = R(env, S, "uno challenge"); chk("uno challenge", card(o) && card(o).game === "uno", JSON.stringify(card(o)));
  o = R(env, S, "mini ke saath trivia khelna hai"); chk("unsupported game polite", !card(o) && /nahi hota/.test(joined(o)), joined(o).slice(0, 90));
  R(env, S, "mere sath ludo khelo");
  o = R(env, S, "main jeet gaya"); chk("jeet tally", vs.w === 1 && /1 : 0/.test(joined(o)) && card(o) && card(o).game === "ludo", JSON.stringify(vs) + joined(o).slice(0, 100));
  o = R(env, S, "haar gaya yaar"); chk("haar tally", vs.l === 1 && /1 : 1/.test(joined(o)), JSON.stringify(vs) + joined(o).slice(0, 100));
  o = R(env, S, "score kya hai"); chk("score show", /1 : 1/.test(joined(o)) && /barabar/.test(joined(o)), joined(o));
  o = R(env, S, "rematch"); chk("rematch same game", card(o) && card(o).game === "ludo", JSON.stringify(card(o)));
  o = R(env, S, "ludo kholo"); chk("ludo kholo still open_game", o.intents[0] === "open_game", o.intents.join());
  const env2 = mkEnv(), S2 = sess(env2); env2.store.get = (k, d) => d;
  o = R(env2, S2, "main jeet gaya"); chk("jeet bina game ke -> generic", /kisme jeete/.test(joined(o)), joined(o));
  o = R(env2, S2, "main haar gaya zindagi me"); chk("haar zindagi -> comfort, no tally", !/Score/.test(joined(o)) && o.bubbles.length >= 1, joined(o).slice(0, 90));
})();
(function memoryFlow() {
  const env = mkEnv(); let T = new Date(2026, 11, 7, 10, 0, 0); env.now = () => T;
  const S = sess(env); let o;
  o = R(env, S, "mujhe ludo pasand hai"); chk("auto like saved", S.facts.some((f) => f.key === "like:ludo" && /ludo pasand/.test(f.text)) && /yaad rakh liya/.test(joined(o)), joined(o));
  R(env, S, "mera naam Rohan hai"); chk("auto name saved", S.facts.some((f) => f.key === "name" && /Rohan/.test(f.text)), JSON.stringify(S.facts.map((f) => f.text)));
  R(env, S, "mujhe karela pasand nahi hai"); chk("auto dislike saved", S.facts.some((f) => /karela pasand nahi/.test(f.text)), "");
  const n0 = S.facts.length; R(env, S, "mujhe tum pasand ho"); R(env, S, "mujhe ye pasand hai"); R(env, S, "mera otp 123456 hai"); R(env, S, "mera naam kya hai?"); chk("no junk/sensitive saved", S.facts.length === n0, JSON.stringify(S.facts.map((f) => f.text)));
  o = R(env, S, "kal exam hai"); chk("event saved", S.events.length === 1 && S.events[0].topic === "exam" && /baad me poochungi/.test(joined(o)), joined(o));
  R(env, S, "kal exam tha"); chk("past tense not an event", S.events.length === 1, "");
  chk("followup same day: none", B.followups(S, env).length === 0, "");
  T = new Date(2026, 11, 8, 9, 0, 0); let f = B.followups(S, env); chk("followup due day wish", f.length === 1 && /exam hai/.test(f[0]), JSON.stringify(f));
  T = new Date(2026, 11, 9, 9, 0, 0); f = B.followups(S, env); chk("followup next day ask", f.length === 1 && /Kaisa gaya/i.test(f[0]), JSON.stringify(f));
  chk("followup not repeated", B.followups(S, env).length === 0, "");
  o = R(env, S, "mere baare me kya jaanti ho"); chk("about me card", o.intents[0] === "about_me" && o.cards[0] && o.cards[0].rows.some((r) => /ludo/.test(r)), o.intents.join());
  o = R(env, S, "auto yaad band karo"); const c1 = S.facts.length; R(env, S, "mujhe pizza pasand hai"); chk("auto off stops saving", S.cfg.autoMem === false && S.facts.length === c1, "");
  R(env, S, "auto yaad chalu karo"); R(env, S, "mujhe pizza pasand hai"); chk("auto on saves again", S.facts.length === c1 + 1, "");
  const S2 = B.createSession(env); chk("memory persists across sessions", S2.facts.length === S.facts.length && S2.events.length === 1, S2.facts.length + "/" + S.facts.length);
})();
console.log("Flow tests: " + flowOk + "/" + flowN);
const acc = 100 * ok / T.length;
console.log("TOTAL intent sentences: " + T.length + " (+" + GIB.length + " gibberish)  accuracy " + acc.toFixed(1) + "% " + (acc >= 90 ? "✅ target met" : "❌ below 90%"));
process.exit(acc >= 90 && flowOk === flowN ? 0 : 1);
