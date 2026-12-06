/* =====================================================================
   assistant-data.js  —  Mini ko app ka live data padhne/kaam karne ke helpers
   Sirf developer ke liye. Koi network call nahi, Firestore mein kuch nahi likhta
   (sirf store item add karte waqt, wo bhi tumhari confirm ke baad).
   ===================================================================== */
"use strict";
(function () {
  /* classic-script ke global let/const ko bina eval ke padhne ke getters */
  const GET = {
    me: () => (typeof me !== "undefined" ? me : undefined), uid: () => (typeof uid !== "undefined" ? uid : undefined),
    users: () => (typeof users !== "undefined" ? users : undefined), chats: () => (typeof chats !== "undefined" ? chats : undefined),
    worldMsgs: () => (typeof worldMsgs !== "undefined" ? worldMsgs : undefined), online: () => (typeof online !== "undefined" ? online : undefined),
    db: () => (typeof db !== "undefined" ? db : undefined), F: () => (typeof F !== "undefined" ? F : undefined), dbOp: () => (typeof dbOp !== "undefined" ? dbOp : undefined),
    customItems: () => (typeof customItems !== "undefined" ? customItems : undefined), storeItems: () => (typeof storeItems !== "undefined" ? storeItems : undefined),
    partyRooms: () => (typeof partyRooms !== "undefined" ? partyRooms : undefined), GIFT_CATALOG: () => (typeof GIFT_CATALOG !== "undefined" ? GIFT_CATALOG : undefined),
    GIFT_BY_ID: () => (typeof GIFT_BY_ID !== "undefined" ? GIFT_BY_ID : undefined), USER_FRAMES: () => (typeof USER_FRAMES !== "undefined" ? USER_FRAMES : undefined),
    FX_MAP: () => (typeof FX_MAP !== "undefined" ? FX_MAP : undefined), allUsers: () => (typeof allUsers === "function" ? allUsers : undefined),
    getUserTodayPts: () => (typeof getUserTodayPts === "function" ? getUserTodayPts : undefined), isUserOnline: () => (typeof isUserOnline === "function" ? isUserOnline : undefined),
    isDevAccount: () => (typeof isDevAccount === "function" ? isDevAccount : undefined), getLevelInfo: () => (typeof getLevelInfo === "function" ? getLevelInfo : undefined),
    registerUploadedFrames: () => (typeof registerUploadedFrames === "function" ? registerUploadedFrames : undefined), renderStore: () => (typeof renderStore === "function" ? renderStore : undefined)
  };
  const g = (name) => { try { return GET[name] ? GET[name]() : window[name]; } catch (e) { return undefined; } };
  const call = (name, a, b) => { const f = g(name); return typeof f === "function" ? f(a, b) : undefined; };
  const ls = {
    get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full */ } }
  };
  const BS = () => window.BotSystem || {};
  const first = (s) => String(s || "").split(" ")[0];

  /* ---------- error capture (memory mein, dev confirm hone par save) ---------- */
  const errBuf = [];
  window.addEventListener("error", (e) => { errBuf.push({ msg: String(e.message || "error") + (e.filename ? " @" + String(e.filename).split("/").pop() + ":" + e.lineno : ""), ts: Date.now() }); if (errBuf.length > 50) errBuf.shift(); });
  window.addEventListener("unhandledrejection", (e) => { errBuf.push({ msg: "promise: " + String((e.reason && e.reason.message) || e.reason || "rejected"), ts: Date.now() }); if (errBuf.length > 50) errBuf.shift(); });
  function errors(n) {
    const saved = ls.get("sg_asst_errors", []);
    const all = saved.concat(errBuf).slice(-50);
    ls.set("sg_asst_errors", all);
    return all.slice(-(n || 5)).reverse();
  }

  /* ---------------------------- helpers ---------------------------- */
  const isBotUid = (u) => /^bot_/.test(u || "");
  function allU() { const a = call("allUsers"); return Array.isArray(a) ? a : (g("users") || []); }
  function realPlayers() { return allU().filter((u) => u && !isBotUid(u.uid)); }
  function ptsOf(u, period) {
    if (period === "today") return Number(call("getUserTodayPts", u) || 0);
    if (period === "week") {
      const m = (u.uid === g("uid") ? g("me") : u).dailyCoinsByDay || {}; const keys = Object.keys(m).sort().slice(-7);
      return keys.reduce((a, k) => a + Number(m[k] || 0), 0);
    }
    return Number(u.exp || 0);
  }
  function levelOf(u) { const f = g("getLevelInfo"); if (typeof f === "function") { try { const r = f(u.exp || 0); return typeof r === "object" ? (r.level || r.lvl) : r; } catch (e) {} } return Math.max(1, Math.floor(Math.sqrt((u.exp || 0) / 100)) + 1); }

  function worldMsgsArr() { const w = g("worldMsgs"); return Array.isArray(w) ? w : []; }
  function chatsObj() { const c = g("chats"); return c && typeof c === "object" ? c : {}; }

  /* ----------------------------- DATA ------------------------------ */
  const data = {
    people: () => allU().filter((u) => u && u.uid && u.name).map((u) => ({ uid: u.uid, name: u.name, isBot: isBotUid(u.uid) })),
    bots: () => (BS().getBots ? BS().getBots() : []),
    botInfo: (u) => {
      const b = (BS().getBots ? BS().getBots() : []).find((x) => x.uid === u); if (!b) return null;
      const last = worldMsgs_by(u);
      return Object.assign({}, b, { activity: b.muted ? "chup karaya hua hai 🤫" : last ? "World Chat mein: “" + String(last.text).slice(0, 40) + "”" : b.online ? "idhar-udhar ghoom rahi/raha hai" : "so rahi/raha hai" });
    },
    top: (n, period) => {
      const rows = realPlayers().filter((u) => !call("isDevAccount", u)).map((u) => ({ uid: u.uid, name: u.name, pts: ptsOf(u, period) }));
      rows.sort((a, b) => b.pts - a.pts); return rows.slice(0, n || 5);
    },
    myRank: () => {
      const me = g("me"), u = g("uid"); if (!me) return null;
      const rows = realPlayers().map((x) => ({ uid: x.uid, pts: ptsOf(x, "today") })).sort((a, b) => b.pts - a.pts);
      const i = rows.findIndex((r) => r.uid === u); return { rank: i < 0 ? rows.length + 1 : i + 1, total: rows.length, pts: ptsOf(me, "today") };
    },
    me: () => { const m = g("me"); return m ? { coins: m.coins, charm: m.charm } : null; },
    topBy: (kind, n) => {
      const key = kind === "coins" ? "coins" : kind === "charm" ? "charm" : null;
      if (key) return realPlayers().map((u) => ({ uid: u.uid, name: u.name, val: Number(u[key] || 0) })).sort((a, b) => b.val - a.val).slice(0, n || 3);
      // gifts: World Chat ke gift-drop msgs se andaaza
      const cnt = {}; worldMsgsArr().forEach((m) => { if (m && m.type === "gift" && m.uid && !isBotUid(m.uid)) { cnt[m.uid] = (cnt[m.uid] || 0) + 1; } });
      const byId = {}; allU().forEach((u) => { byId[u.uid] = u; });
      return Object.keys(cnt).map((k) => ({ uid: k, name: (byId[k] || {}).name || k, val: cnt[k] })).sort((a, b) => b.val - a.val).slice(0, n || 3);
    },
    onlinePlayers: (n) => realPlayers().filter((u) => call("isUserOnline", u)).slice(0, n || 10).map((u) => ({ name: u.name, activity: u.activity && u.activity.label && u.activity.label !== "Online" ? u.activity.label : "" })),
    newPlayers: (n) => realPlayers().slice().sort((a, b) => Number(b.createdAt || b.joinedAt || 0) - Number(a.createdAt || a.joinedAt || 0)).slice(0, n || 5).map((u) => ({ name: u.name })),
    player: (u) => {
      const x = allU().find((p) => p.uid === u); if (!x) return null;
      const rows = realPlayers().map((p) => ({ uid: p.uid, pts: ptsOf(p, "today") })).sort((a, b) => b.pts - a.pts);
      const i = rows.findIndex((r) => r.uid === u);
      return { name: x.name, level: levelOf(x), exp: x.exp || 0, vip: x.vipTier || "", charm: x.charm || 0, rank: i >= 0 ? i + 1 : 0, online: !!call("isUserOnline", x), activity: x.activity && x.activity.label };
    },
    userGifts: (u) => {
      const x = allU().find((p) => p.uid === u) || {};
      const sent = worldMsgsArr().filter((m) => m && m.type === "gift" && m.uid === u).length;
      const received = Object.values(x.giftWallet || {}).reduce((a, b) => a + Number(b || 0), 0);
      return { sent, received };
    },
    botTalk: () => {
      const cnt = {}; worldMsgsArr().forEach((m) => { if (m && isBotUid(m.uid)) { cnt[m.uid] = (cnt[m.uid] || 0) + 1; } });
      return Object.keys(cnt).map((k) => ({ uid: k, name: ((data.bots().find((b) => b.uid === k)) || {}).name || k, count: cnt[k] })).sort((a, b) => b.count - a.count);
    },
    botsBeatMe: () => {
      const S = BS().getState ? BS().getState() : null; if (!S) return null;
      return data.bots().map((b) => ({ uid: b.uid, name: b.name, losses: Number((S.streakLoss || {})[b.uid] || 0), games: Number((S.games || {})[b.uid] || 0) }))
        .filter((r) => r.losses > 0 || r.games > 0).sort((a, b) => b.losses - a.losses || b.games - a.games);
    },
    myBonds: () => { const me = g("me"); return me ? (me.bonds || []).map((b) => ({ name: b.partnerName || b.name || b.partnerUid || "?", type: b.bondType || b.type || "bond" })) : null; },
    giftsToday: () => {
      const me = g("me"); if (!me) return null; const by = g("GIFT_BY_ID") || {}, day = new Date().toISOString().slice(0, 10);
      let snap = ls.get("sg_asst_walletsnap", null);
      if (!snap || snap.day !== day) { snap = { day, w: Object.assign({}, me.giftWallet || {}) }; ls.set("sg_asst_walletsnap", snap); }
      const items = []; let total = 0; const w = me.giftWallet || {};
      Object.keys(w).forEach((k) => { const d = Number(w[k] || 0) - Number(snap.w[k] || 0); if (d > 0) { total += d; items.push({ name: (by[k] && by[k].name) || k, qty: d }); } });
      return { received: total, sent: 0, items };
    },
    giftsFromBots: () => ls.get("sg_asst_giftlog", []).slice(-8).reverse(),
    giftCatalog: () => { const c = g("GIFT_CATALOG"); return Array.isArray(c) ? c.map((x) => ({ name: x.name, price: x.price || x.coins || x.cost || 0 })) : null; },
    wallet: () => { const me = g("me"), by = g("GIFT_BY_ID") || {}; if (!me) return null; return Object.keys(me.giftWallet || {}).filter((k) => me.giftWallet[k] > 0).map((k) => ({ name: (by[k] && by[k].name) || k, count: me.giftWallet[k] })); },
    giftNames: () => { const c = g("GIFT_CATALOG"); return Array.isArray(c) ? c.map((x) => x.name) : []; },
    rewardCap: () => (BS().rewardInfo ? BS().rewardInfo() : null),
    unread: () => {
      const me = g("me"); if (!me) return null; const u = me.unreadFrom || {}; const ks = Object.keys(u).filter((k) => u[k]);
      const names = ks.map((k) => (chatsObj()[k] && chatsObj()[k].name) || (allU().find((x) => x.uid === k) || {}).name || k);
      return { count: ks.length, names };
    },
    worldRecent: (n) => worldMsgsArr().slice(-(n || 5)).map((m) => ({ name: m.name, text: m.type === "gift" ? "🎁 gift" : m.text })),
    popularGames: () => {
      const cnt = {}; allU().forEach((u) => { const a = u.activity; if (a && a.type && !/^(online|offline)$/i.test(a.type) && u.online !== false) { const k = a.label || a.type; cnt[k] = (cnt[k] || 0) + 1; } });
      return Object.keys(cnt).map((k) => ({ game: k, count: cnt[k] })).sort((a, b) => b.count - a.count);
    },
    partyRooms: () => { const r = g("partyRooms"); const arr = Array.isArray(r) ? r : r && typeof r === "object" ? Object.values(r) : []; return arr.filter(Boolean).map((x) => ({ name: x.name || x.title || x.id || "Room", count: x.seats ? Object.keys(x.seats).length : (x.members ? x.members.length : 0) })); },
    whoWhere: () => allU().filter((u) => u.activity && u.activity.type && !/^(online|offline)$/i.test(u.activity.type)).slice(0, 10).map((u) => ({ name: u.name, activity: u.activity.label || u.activity.type })),
    health: () => {
      let kb = 0; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); kb += (k.length + (localStorage.getItem(k) || "").length) * 2; } } catch (e) {}
      const e = errBuf.length + (ls.get("sg_asst_errors", []).length);
      return { online: g("online") !== false, users: allU().length, storageKB: Math.round(kb / 1024), cache: window.__swVersion || "", bots: data.bots().length, errors: Math.min(e, 50) };
    },
    errors: errors,
    frameList: () => {
      const out = [], seen = {}; const add = (id, name) => { if (id && id !== "none" && !seen[id]) { seen[id] = 1; out.push({ id, name: name || id }); } };
      (g("USER_FRAMES") || []).forEach((p) => add(p[0], p[1]));
      const fx = g("FX_MAP"); if (fx) Object.keys(fx).forEach((k) => add(k, fx[k].name));
      (ls.get("sg_asst_frames", [])).forEach((f) => add(f.id, f.name));
      return out;
    },
    bigEvent: () => { const S = BS().getState ? BS().getState() : null; return !!(S && S.stats && (S.stats.won || 0) > 0 && Date.now() - (ls.get("sg_asst_lastbig", 0)) < 0); },
    report: () => {
      const bs = data.bots(), S = BS().getState ? BS().getState() : {}, day = Date.now() - 864e5;
      const bffA = Object.values(S.bffAsked || {}).filter((t) => t > day).length, bffD = Object.keys(S.bffDeclined || {}).length;
      const gl = data.giftsToday() || { received: 0, sent: 0 }; const un = data.unread() || { count: 0 };
      return { botsOnline: bs.filter((b) => b.online).length, botsTotal: bs.length, top3: data.top(3, "today"), giftsGot: gl.received, giftsSent: gl.sent,
        moods: bs.filter((b) => b.mood !== "happy").map((b) => first(b.name)).join(", "), bffAsked: bffA, bffDeclined: bffD, errors: errBuf.length + ls.get("sg_asst_errors", []).length, unread: un.count };
    }
  };
  function worldMsgs_by(u) { const a = worldMsgsArr(); for (let i = a.length - 1; i >= 0; i--) if (a[i] && a[i].uid === u) return a[i]; return null; }

  /* ------------------------------ ACT ------------------------------ */
  const act = {
    mute: (u, min) => BS().muteBot && BS().muteBot(u, min),
    unmute: (u) => BS().unmuteBot && BS().unmuteBot(u),
    muteAll: (min) => BS().muteAll && BS().muteAll(min),
    unmuteAll: () => BS().unmuteAll && BS().unmuteAll(),
    setConfig: (k, v) => BS().setConfig && BS().setConfig(k, v),
    postWorld: (u, t) => BS().postWorld && BS().postWorld(u, t),
    dm: (u, t) => BS().dm && BS().dm(u, t),
    setMood: (u, m) => BS().setMood && BS().setMood(u, m),
    wishAll: (f, lines) => BS().wishAll && BS().wishAll(f, lines),
    resetBots: () => BS().resetState && BS().resetState(),
    setBotLook: (u, patch) => BS().setBotLook && BS().setBotLook(u, patch),
    resetLook: (u) => BS().resetBotLook && BS().resetBotLook(u),
    openStudio: () => BS().openBotStudio && BS().openBotStudio(),
    openSettings: () => window.Assistant && window.Assistant.openSettings && window.Assistant.openSettings(),
    clearHistory: () => window.Assistant && window.Assistant.clearHistory && window.Assistant.clearHistory(),
    /* photo se local frame banana (sirf is phone mein; FX_MAP mein register) */
    addLocalFrame: (name, dataUrl) => {
      const id = "mini_" + String(name || "frame").toLowerCase().replace(/[^a-z0-9]+/g, "_").slice(0, 20) + "_" + Date.now().toString(36).slice(-4);
      const list = ls.get("sg_asst_frames", []); list.push({ id, name: String(name || "Frame").slice(0, 30), url: dataUrl }); ls.set("sg_asst_frames", list.slice(-12));
      registerLocalFrames(); return id;
    },
    /* PUBLIC store (Firestore store_items) — sirf https link ke saath, confirm ke baad */
    addStoreFrame: (o) => {
      if (!/^https:\/\//i.test(o.url)) throw new Error("https link chahiye");
      const id = "c_" + Date.now().toString(36), value = "up_" + Date.now().toString(36).slice(-6) + Math.floor(Math.random() * 99);
      const item = { id, kind: "frame", value, name: String(o.name || "New Frame").slice(0, 40), basePrice: Math.max(5, Math.min(10000, Number(o.price) || 100)), desc: "Animated frame", description: "Animated frame", fileUrl: o.url, fileInset: 0 };
      const ci = g("customItems"), si = g("storeItems");
      if (Array.isArray(ci)) ci.push(item);
      try { ls.set("sg_store_custom", Array.isArray(ci) ? ci : [item]); } catch (e) {}
      try { call("registerUploadedFrames", Array.isArray(ci) ? ci : [item]); } catch (e) {}
      const F = g("F"), db = g("db"), dbOp = g("dbOp");
      if (typeof dbOp === "function" && F && db) dbOp(() => F.setDoc(F.doc(db, "store_items", id), item));
      try { call("renderStore"); } catch (e) {}
      return id;
    },
    remind: (ms, text) => setTimeout(() => { if (window.Assistant && window.Assistant.say) window.Assistant.say("⏰ Yaad dila rahi hoon: " + text); }, ms)
  };
  function registerLocalFrames() {
    const fx = g("FX_MAP"); if (!fx) return;
    ls.get("sg_asst_frames", []).forEach((f) => { if (!fx[f.id]) fx[f.id] = { id: f.id, name: f.name, rarity: "epic", price: 0, motion: "none", mods: "", desc: "Mini frame", upload: f.url, inset: 0 }; });
  }

  /* ------------------------------ ENV ------------------------------ */
  function makeEnv() {
    registerLocalFrames();
    return { now: () => new Date(), store: ls, data, act };
  }
  window.AssistantData = { makeEnv, data, act, ls, registerLocalFrames, errBuf };
})();
