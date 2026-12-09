"use strict";
const firebaseConfig = {
  apiKey: "AIzaSyA5rrpi1fe6YCkLkBxUVz3vJNDlcUTiRHA",
  authDomain: "study-game-8ce0c.firebaseapp.com",
  projectId: "study-game-8ce0c",
  storageBucket: "study-game-8ce0c.firebasestorage.app",
  messagingSenderId: "1042366074383",
  appId: "1:1042366074383:web:a53806b5d7dcc621e89d7a",
  measurementId: "G-XKEH13E1DC"
};

let AUTH = null,
  auth = null,
  userUnsubs = [],
  devListening = !1,
  _fbReadySettled = !1,
  _fbReadyResolvers = [];

function _resolveFirebaseReady(e) {
  if (_fbReadySettled) return;
  _fbReadySettled = !0;
  const t = _fbReadyResolvers.slice();
  _fbReadyResolvers = [], t.forEach(a => {
    try {
      a(!!e)
    } catch {}
  })
}

function waitForFirebaseReady(e) {
  return _fbReadySettled ? Promise.resolve(!!(typeof online < "u" && online && typeof db < "u" && db)) : new Promise(t => {
    let a = !1;
    const c = l => {
        a || (a = !0, clearTimeout(r), t(!!l))
      },
      r = setTimeout(() => c(!1), Math.max(400, Number(e) || 4e3));
    _fbReadyResolvers.push(c)
  })
}
window.waitForFirebaseReady = waitForFirebaseReady;

function authMsg(e) {
  const t = String(e && e.code || "");
  return t.includes("popup-closed-by-user") || t.includes("cancelled-popup-request") ? "Google sign-in cancelled" : t.includes("popup-blocked") ? "Popup blocked \u2014 redirecting to Google Sign-In\u2026" : t.includes("credential-already-in-use") || t.includes("email-already-in-use") ? "Switching to your existing Google account\u2026" : t.includes("network") ? "No internet connection" : t.includes("operation-not-allowed") ? "Enable Google sign-in in Firebase Auth" : t.includes("unauthorized-domain") ? "Add this domain in Firebase > Auth > Authorized domains" : t.includes("too-many-requests") ? "Too many tries, wait a moment" : "Google sign-in failed"
}

function mergeAppearanceFromCloud(e) {
  if (!e) return;
  const t = Number(e.resetAt || 0),
    a = Number(me.resetAt || 0),
    c = t > a,
    r = a > t,
    l = Number(e.devStatsUpdatedAt || 0),
    y = Number(me.devStatsUpdatedAt || 0),
    f = l > y,
    b = Number(e.giftResetAt || 0),
    g = Number(me.giftResetAt || 0),
    s = f || b > g;
  if ((f || !r) && typeof e.coins == "number" && e._hasCoins !== !1 && (me.coins = clampCoins(e.coins)), (f || !r) && typeof e.exp == "number") {
    const o = clampExp(e.exp);
    me.exp = c || f ? o : Math.max(clampExp(me.exp), o)
  }
  if (c && (me.resetAt = t, me.lastRewardedLevel = calcLevel(me.exp)), f && (me.devStatsUpdatedAt = l), b > g && (me.giftResetAt = b), typeof e.name == "string" && e.name.trim() && (me.name = e.name.trim()), typeof e.bio == "string" && (me.bio = e.bio), typeof e.hobbies == "string" && (me.hobbies = e.hobbies), e.tempUnlocks && typeof e.tempUnlocks == "object" && !Array.isArray(e.tempUnlocks) && (me.tempUnlocks = f ? {
      ...e.tempUnlocks
    } : {
      ...me.tempUnlocks,
      ...e.tempUnlocks
    }), e.rankVerified && typeof e.rankVerified == "object" && !Array.isArray(e.rankVerified) && (me.rankVerified = f ? {
      ...e.rankVerified
    } : {
      ...me.rankVerified || {},
      ...e.rankVerified
    }), e.devGrants && typeof e.devGrants == "object" && !Array.isArray(e.devGrants) && (me.devGrants = {
      ...e.devGrants
    }), Array.isArray(e.tags) && e.tags.length && (me.tags = e.tags.slice(0, 3)), Array.isArray(e.friends) && (me.friends = e.friends), Array.isArray(e.activeDays) && e.activeDays.length && (me.activeDays = [...new Set([...me.activeDays || [], ...e.activeDays])].slice(-60)), typeof e.avatar == "string" && e.avatar && (me.avatar = e.avatar), typeof e.frame == "string" && e.frame && (isDevAccount(me) || e.frame !== "dev") && (me.frame = e.frame), typeof e.banner == "string" && e.banner && (isDevAccount(me) || e.banner !== "bn-dev") && (me.banner = e.banner), typeof e.posterUrl == "string" && (!e.posterUrl || /^data:image\//i.test(e.posterUrl) || /^https:\/\//i.test(e.posterUrl)) && (me.posterUrl = e.posterUrl.slice(0, 18e4)), typeof e.coupleBlessings == "number" && (me.coupleBlessings = Math.max(Number(me.coupleBlessings || 0), clampSafeInt(e.coupleBlessings, 0, MAX_COINS))), typeof e.textStyle == "string" && (me.textStyle = e.textStyle), typeof e.msgStyle == "string" && (me.msgStyle = e.msgStyle), typeof e.bioStyle == "string" && (me.bioStyle = e.bioStyle), (f || !r) && e.dailyCoinsByDay && typeof e.dailyCoinsByDay == "object")
    if (c || f) me.dailyCoinsByDay = sanitizeDailyMap(e.dailyCoinsByDay);
    else {
      const o = sanitizeDailyMap(e.dailyCoinsByDay);
      Object.entries(sanitizeDailyMap(me.dailyCoinsByDay)).forEach(([i, d]) => {
        o[i] = Math.max(Number(o[i] || 0), Number(d || 0))
      }), me.dailyCoinsByDay = o
    } if (e.claimedByDay && typeof e.claimedByDay == "object" && (me.claimedByDay = {
      ...e.claimedByDay,
      ...me.claimedByDay
    }), typeof e.charm == "number" && (me.charm = s ? clampSafeInt(e.charm, 0, MAX_COINS) : Math.max(clampSafeInt(me.charm || 0, 0, MAX_COINS), clampSafeInt(e.charm, 0, MAX_COINS))), typeof e.charmSent == "number" && (me.charmSent = s ? clampSafeInt(e.charmSent, 0, MAX_COINS) : Math.max(clampSafeInt(me.charmSent || 0, 0, MAX_COINS), clampSafeInt(e.charmSent, 0, MAX_COINS))), e.giftWallet && typeof e.giftWallet == "object" && !Array.isArray(e.giftWallet))
    if (s) {
      const o = {};
      Object.entries(e.giftWallet).forEach(([i, d]) => {
        const u = clampSafeInt(d, 0, MAX_COINS);
        u > 0 && (o[i] = u)
      }), me.giftWallet = o
    } else {
      const o = {
        ...me.giftWallet || {}
      };
      Object.entries(e.giftWallet).forEach(([i, d]) => {
        o[i] = Math.max(Number(o[i] || 0), clampSafeInt(d, 0, MAX_COINS))
      }), me.giftWallet = o
    } if (typeof e.gender == "string" && e.gender && (me.gender = e.gender), typeof e.moodTag == "string" && (me.moodTag = e.moodTag), typeof e.entryEffect == "string" && (me.entryEffect = e.entryEffect), typeof e.title == "string" && (me.title = e.title), Array.isArray(e.unlockedTitles) && (me.unlockedTitles = [...new Set([...me.unlockedTitles || [], ...e.unlockedTitles])]), typeof e.vipTier == "string" && (me.vipTier = e.vipTier), typeof e.vipUntil == "number" && (me.vipUntil = f ? e.vipUntil : Math.max(Number(me.vipUntil || 0), e.vipUntil)), typeof e.likesCount == "number" && (me.likesCount = Math.max(Number(me.likesCount || 0), clampSafeInt(e.likesCount, 0, MAX_COINS))), Array.isArray(e.likedBy) && (me.likedBy = e.likedBy.slice(-200)), Array.isArray(e.visitors) && (me.visitors = e.visitors.slice(-20)), Array.isArray(e.bonds) && (me.bonds = e.bonds.slice(-10)), Array.isArray(e.pendingProposals) && (me.pendingProposals = e.pendingProposals.slice(-15)), typeof e.clanId == "string" && (me.clanId = e.clanId), typeof e.clanTag == "string" && (me.clanTag = e.clanTag), e.ownedRoom && typeof e.ownedRoom == "object" && e.ownedRoom.unlocked) {
    const o = Number(me.ownedRoom && me.ownedRoom.updatedAt || 0),
      i = Number(e.ownedRoom.updatedAt || 0);
    (!me.ownedRoom || !me.ownedRoom.unlocked || i >= o) && (me.ownedRoom = {
      ...e.ownedRoom,
      unlocked: !0,
      isOwnedRoom: !0,
      isAdvanced: !0
    })
  }
  Array.isArray(e.warnings) && (me.warnings = e.warnings.slice(-20)), typeof e.mutedUntil == "number" && (me.mutedUntil = e.mutedUntil), typeof e.banReason == "string" && (me.banReason = e.banReason), typeof e.banUntil == "number" && (me.banUntil = e.banUntil), typeof e.banned == "boolean" && (me.banned = e.banned), e.activity && typeof e.activity == "object" && !Array.isArray(e.activity) && (!me.activity || Number(e.activity.updatedAt || 0) > Number(me.activity.updatedAt || 0)) && (me.activity = {
    ...e.activity
  }), me = normalizeProfile(me, uid), me.lastRewardedLevel = Math.max(Number(me.lastRewardedLevel || 1), calcLevel(me.exp)), refreshDevMode(), saveMe(), typeof checkPendingWarnings == "function" && checkPendingWarnings(), typeof checkPendingProposals == "function" && checkPendingProposals()
}

function isWebViewOrStandalone() {
  try {
    const e = navigator.userAgent || "",
      t = /; wv\)/i.test(e) || /Android/i.test(e) && /Version\/\d+\.\d+/i.test(e),
      a = window.matchMedia && window.matchMedia("(display-mode: standalone)").matches,
      c = !!(window.navigator && window.navigator.standalone);
    return t || a || c
  } catch {
    return !1
  }
}

async function signInWithGoogleReliable(e) {
  if (!AUTH || !auth) return toast("Connecting to Google Sign-In... please wait"), !1;
  const t = e ? e.textContent : "";
  if (e && (e.disabled = !0, e.textContent = "Connecting to Google..."), typeof getPendingRefCode == "function" && typeof savePendingRefCode == "function") {
    const r = getPendingRefCode();
    r && savePendingRefCode(r)
  }
  const a = new AUTH.GoogleAuthProvider;
  a.setCustomParameters({
    prompt: "select_account"
  });
  const c = async () => {
    try {
      sessionStorage.setItem("sg_google_redirect", "1")
    } catch {}
    toast("Opening Google Sign-In..."), await AUTH.signInWithRedirect(auth, a)
  };
  try {
    if (window.JarvisPhone && window.JarvisPhone.isNative && window.JarvisPhone.isNative()) {
      let useFallback = false;
      try {
        const idt = await window.JarvisPhone.googleIdToken();
        const rr = await AUTH.signInWithCredential(auth, AUTH.GoogleAuthProvider.credential(idt));
        if (rr && rr.user) {
          await adoptAuthUser(rr.user);
          toast("Signed in with Google ✓");
          typeof buildProfile == "function" && buildProfile();
          return !0
        }
        return !1
      } catch (ne) {
        const nm = String(ne && ne.message || ne || "");
        if (/use-redirect|no-plugin/i.test(nm)) {
          useFallback = true;
        } else {
          if (!/cancel/i.test(nm)) toast("Google login nahi hua: " + nm.slice(0, 90));
          return !1
        }
      }
      if (useFallback) {
        try {
          const r = await AUTH.signInWithPopup(auth, a);
          if (r && r.user) {
            await adoptAuthUser(r.user);
            toast("Signed in with Google ✓");
            typeof buildProfile == "function" && buildProfile();
            return !0
          }
        } catch (pe) {
          await c();
          return !1
        }
      }
    }
    if (isWebViewOrStandalone()) return await c(), !1;
    const r = await AUTH.signInWithPopup(auth, a);
    return r && r.user ? (await adoptAuthUser(r.user), toast("Signed in with Google \u2713"), typeof buildProfile == "function" && buildProfile(), !0) : !1
  } catch (r) {
    const l = String(r && r.code || "");
    if (l.includes("popup-blocked") || l.includes("operation-not-supported") || l.includes("cancelled-popup-request")) try {
      return await c(), !1
    } catch (y) {
      toast(authMsg(y))
    } else l.includes("popup-closed-by-user") ? toast("Google Sign-In cancelled") : toast(authMsg(r));
    return !1
  } finally {
    e && (e.disabled = !1, e.textContent = t || "Sign in with Google")
  }
}

async function adoptAuthUser(e) {
  const t = Array.isArray(e.providerData) && e.providerData.some(i => i && i.providerId === "google.com"),
    a = e.isAnonymous ? "" : String(e.email || "").trim().toLowerCase(),
    c = typeof DEV_OWNER_EMAILS < "u" && Array.isArray(DEV_OWNER_EMAILS) ? DEV_OWNER_EMAILS : [DEV_LOGIN_ID],
    r = !e.isAnonymous && c.includes(a),
    l = e.isAnonymous || !t && !r,
    y = t || r ? a : "",
    f = t || r ? "google.com" : "anonymous";
  if (e.uid === uid) {
    me.accountType = l ? "guest" : "account", me.accountId = y, me.authProvider = f, (t || r) && e.displayName && /^guest /i.test(me.name || "") && (me.name = e.displayName.slice(0, 24)), me = normalizeProfile(me, uid), refreshDevMode(), typeof applyPendingRefToMe == "function" && applyPendingRefToMe({
      silent: !0,
      skipSync: !0
    }), saveMe(), applyDevUI(), checkBan(), patchUser(uid, base()), dbOp(() => F.setDoc(userRef(uid), base(), {
      merge: !0
    })), typeof checkReferralPayout == "function" && checkReferralPayout(), renderAll();
    return
  }
  l && (guestUid = e.uid, localStorage.setItem("sg_guest_uid", e.uid));
  const b = ls.get("sg_profile_" + e.uid, null);
  let g = null;
  try {
    const i = await F.getDoc(F.doc(db, "users", e.uid));
    i.exists() && (g = i.data())
  } catch {}
  let s = b || g ? {
    ...b || {},
    ...g || {}
  } : null;
  !s && !localStorage.getItem("sg_migrated") && (s = JSON.parse(JSON.stringify(me)), delete s.banned), localStorage.setItem("sg_migrated", "1");
  const o = {
    ...s || {},
    uid: e.uid,
    accountType: l ? "guest" : "account",
    accountId: y,
    authProvider: f
  };
  t && e.displayName && (!o.name || /^guest /i.test(o.name)) && (o.name = e.displayName.slice(0, 24)), switchToIdentity(e.uid, o), typeof applyPendingRefToMe == "function" && applyPendingRefToMe({
    silent: !0
  }), g || dbOp(() => F.setDoc(userRef(e.uid), {
    ...base(),
    coins: clampCoins(me.coins),
    createdAt: Date.now()
  }, {
    merge: !0
  })), typeof checkReferralPayout == "function" && checkReferralPayout(), attachUserListeners(), attachDevListeners()
}

function attachUserListeners() {
  if (!F || !db) return;
  userUnsubs.forEach(c => {
    try {
      c()
    } catch {}
  }), userUnsubs = [];
  const e = F,
    t = {
      a: [],
      b: []
    },
    a = () => ingestRemoteDmDocs([...t.a, ...t.b]);
  userUnsubs.push(e.onSnapshot(e.query(e.collection(db, "dm_messages"), e.where("to", "==", uid)), c => {
    t.a = c.docs.map(r => ({
      id: r.id,
      ...r.data()
    })), a()
  }, () => {})), userUnsubs.push(e.onSnapshot(e.query(e.collection(db, "dm_messages"), e.where("from", "==", uid)), c => {
    t.b = c.docs.map(r => ({
      id: r.id,
      ...r.data()
    })), a()
  }, () => {})), devMode ? userUnsubs.push(e.onSnapshot(e.collection(db, "dev_inbox"), c => {
    const r = {};
    c.docs.forEach(l => {
      r[l.id] = {
        uid: l.id,
        ...l.data()
      }
    }), devInbox = r, ls.set("sg_dev_inbox", devInbox), cur || (typeof markTabsDirty == "function" ? markTabsDirty("chat") : renderChats())
  }, () => {})) : userUnsubs.push(e.onSnapshot(e.doc(db, "dev_inbox", uid), c => {
    devInbox = c.exists() ? {
      [uid]: {
        uid,
        ...c.data()
      }
    } : {}, ls.set("sg_dev_inbox", devInbox), cur || (typeof markTabsDirty == "function" ? markTabsDirty("chat") : renderChats())
  }, () => {}))
}

function attachDevListeners() {
  devListening || !devMode || !F || !db || (devListening = !0, F.onSnapshot(F.collection(db, "poem_requests"), e => {
    const t = e.docs.map(a => ({
      id: a.id,
      ...a.data()
    })).sort((a, c) => (c.ts || 0) - (a.ts || 0));
    poemRequests = t, ls.set("sg_poem_requests_cache", poemRequests), devMode && renderPoems()
  }, () => {}), F.onSnapshot(F.collection(db, "reports"), e => {
    const t = e.docs.map(a => ({
      id: a.id,
      ...a.data()
    })).sort((a, c) => (c.ts || 0) - (a.ts || 0));
    typeof ingestReports == "function" && ingestReports(t)
  }, () => {}))
}

async function initFirebase() {
  try {
    const e = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js"),
      t = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js"),
      a = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"),
      c = e.initializeApp(firebaseConfig);
    try {
      typeof t.setLogLevel == "function" && t.setLogLevel("silent")
    } catch {}
    try {
      db = typeof t.initializeFirestore == "function" ? t.initializeFirestore(c, {
        experimentalAutoDetectLongPolling: !0
      }) : t.getFirestore(c)
    } catch {
      db = t.getFirestore(c)
    }
    F = t, AUTH = a, auth = a.getAuth(c);
    let r = null;
    const l = !!sessionStorage.getItem("sg_google_redirect");
    l && toast("Completing Google Sign-In...");
    try {
      const s = await a.getRedirectResult(auth);
      s && s.user && (r = s.user)
    } catch (s) {
      l && toast(authMsg(s))
    } finally {
      try {
        sessionStorage.removeItem("sg_google_redirect")
      } catch {}
    }
    let y = r || await new Promise(s => {
      const o = a.onAuthStateChanged(auth, i => {
        o(), s(i)
      })
    });
    y || (y = (await a.signInAnonymously(auth)).user), await adoptAuthUser(y), online = !0, r && toast("Signed in with Google \u2713"), setStatus(!0), _resolveFirebaseReady(!0), a.onAuthStateChanged(auth, s => {
      s && s.uid !== uid && adoptAuthUser(s)
    }), t.getDoc(userRef(uid)).then(s => {
      if (!s.exists()) return t.setDoc(userRef(uid), {
        ...base(),
        coins: clampCoins(me.coins),
        createdAt: Date.now()
      }, {
        merge: !0
      });
      const o = s.data();
      mergeAppearanceFromCloud({
        ...o,
        _hasCoins: typeof o?.coins == "number"
      }), applyDevUI(), checkBan(), updateHud(), renderAll()
    }).catch(() => {});
    let f = 0;
    t.onSnapshot(t.collection(db, "users"), s => {
      const o = s.docs.map(n => sanitizeUserAppearance({
        uid: n.id,
        ...n.data()
      }));
      cleanupInactiveGuestUsers(o);
      const i = new Set(o.map(n => n.uid)),
        d = new Set(Array.isArray(me?.friends) ? me.friends : []),
        u = (users || []).filter(n => n && n.uid && !i.has(n.uid) && (d.has(n.uid) || String(n.uid).startsWith("demo_")));
      users = [...o, ...u], usersHydrated = !0, ls.set("sg_users_cache", users);
      const m = users.find(n => n.uid === uid);
      m && (mergeAppearanceFromCloud(m), applyDevUI(), checkBan()), setStatus(!0), claimRankReward(), checkReferralPayout(), updateHud(), clearTimeout(f), f = setTimeout(() => {
        f = 0, renderAll()
      }, 160)
    }, () => {}), t.onSnapshot(t.collection(db, "gift_events"), s => {
      const o = s.docs.map(i => ({
        id: i.id,
        ...i.data()
      })).sort((i, d) => (d.ts || 0) - (i.ts || 0));
      typeof ingestIncomingGiftEvents == "function" && ingestIncomingGiftEvents(o)
    }, () => {}), t.onSnapshot(t.collection(db, "store_items"), s => {
      customItems = s.docs.map(o => ({
        id: o.id,
        ...o.data()
      })).filter(o => !DEFAULT_ITEMS.some(i => i.id === o.id) && !(typeof isRankExclusiveKey == "function" && isRankExclusiveKey(`${o.kind}:${o.value}`))), ls.set("sg_store_custom", customItems), storeItems = [...DEFAULT_ITEMS, ...customItems], typeof registerUploadedFrames == "function" && registerUploadedFrames(customItems) && typeof renderAll == "function" && renderAll(), typeof markTabsDirty == "function" ? markTabsDirty("store") : renderStore()
    }, () => {}), t.onSnapshot(t.collection(db, "rank_rewards"), s => {
      s.docs.length && (rankRewards = s.docs.map(o => ({
        id: o.id,
        ...o.data()
      })), ls.set("sg_rank_rewards", rankRewards)), typeof markTabsDirty == "function" ? markTabsDirty("ranking") : renderRanking()
    }, () => {});
    let b = !1,
      g = new Set((worldMsgs || []).map(s => s.id));
    t.onSnapshot(t.collection(db, "world_chat"), s => {
      const o = Date.now();
      let i = s.docs.map(n => ({
        id: n.id,
        ...n.data()
      })).sort((n, p) => (n.ts || 0) - (p.ts || 0));
      const d = [];
      if (i.forEach(n => {
          o - Number(n.ts || 0) >= SEVEN_DAYS_MS ? dbOp(() => F.deleteDoc(F.doc(db, "world_chat", n.id))) : d.push(n)
        }), i = d, i.length > 150 && (i.slice(0, i.length - 150).forEach(n => dbOp(() => F.deleteDoc(F.doc(db, "world_chat", n.id)))), i = i.slice(-150)), b) {
        const n = i.filter(p => p && p.id && !g.has(p.id) && p.uid !== uid);
        if (n.length) {
          const p = n[n.length - 1];
          if (p.type === "red_packet") typeof playSfx == "function" && playSfx("redPacketDrop");
          else if (p.type === "gift") {
            const h = typeof GIFT_BY_ID < "u" && GIFT_BY_ID[p.giftId] || null;
            h && Number(h.price || 0) >= 5e3 && typeof showLuxuryGiftShowcase == "function" ? showLuxuryGiftShowcase(p, h) : typeof playSfx == "function" && playSfx("giftReceive")
          } else p.type === "flash_drop" ? typeof playSfx == "function" && playSfx("flashDrop") : cur === "world" && typeof playSfx == "function" && playSfx("chatRecv")
        }
      }
      const u = new Set(i.map(n => n.id)),
        m = (worldMsgs || []).filter(n => n && n.id && !u.has(n.id) && n.uid === uid && o - Number(n.ts || 0) < 6e5);
      m.length && (i = [...i, ...m].sort((n, p) => (n.ts || 0) - (p.ts || 0)).slice(-150)), b = !0, g = new Set(i.map(n => n.id)), worldMsgs = i, ls.set("sg_world_msgs", worldMsgs), cur === "world" ? renderThread() : typeof markTabsDirty == "function" ? markTabsDirty("chat") : renderChats(), typeof updateUnreadDots == "function" && updateUnreadDots()
    }, () => {}), t.onSnapshot(t.collection(db, "game_rooms"), s => {
      const o = Date.now(),
        i = [];
      s.docs.forEach(d => {
        const u = {
            id: d.id,
            ...d.data()
          },
          m = Number(u.updatedAt || u.createdAt || 0);
        m > 0 && o - m >= 72e5 ? dbOp(() => F.deleteDoc(F.doc(db, "game_rooms", d.id))) : i.push(u)
      }), typeof ingestMultiplayerRooms == "function" && ingestMultiplayerRooms(i)
    }, () => {}), t.onSnapshot(t.collection(db, "party_rooms"), s => {
      const o = Date.now(),
        i = [];
      s.docs.forEach(d => {
        const u = {
            id: d.id,
            ...d.data()
          },
          m = u.status === "closed",
          n = !!(u.expiresAt && Number(u.expiresAt) <= o);
        m || n ? dbOp(() => F.deleteDoc(F.doc(db, "party_rooms", d.id))) : i.push(u)
      }), typeof ingestPartyRooms == "function" && ingestPartyRooms(i)
    }, () => {}), t.onSnapshot(t.collection(db, "clans"), s => {
      const o = s.docs.map(i => ({
        id: i.id,
        ...i.data()
      }));
      typeof ingestClans == "function" && ingestClans(o)
    }, () => {}), attachUserListeners(), attachDevListeners(), t.onSnapshot(t.collection(db, "poems_wall"), s => {
      const o = s.docs.map(i => ({
        id: i.id,
        ...i.data()
      })).sort((i, d) => (d.ts || 0) - (i.ts || 0));
      poems = o, ls.set("sg_poems_cache", poems), renderPoems()
    }, () => {}), t.onSnapshot(t.collection(db, "dev_tasks"), s => {
      devTasks = s.docs.map(o => ({
        id: o.id,
        ...o.data()
      })), ls.set("sg_dev_tasks", devTasks), typeof markTabsDirty == "function" ? markTabsDirty("tasks") : renderTasks()
    }, () => {}), t.onSnapshot(t.doc(db, "config", "notice"), s => {
      notice = s.exists() ? s.data() : null, ls.set("sg_notice", notice), renderNotice()
    }, () => {}), t.onSnapshot(t.doc(db, "config", "game_slots"), s => {
      customGameSlots = s.exists() && Array.isArray(s.data().slots) ? s.data().slots : [], ls.set("sg_game_slots", customGameSlots), typeof markTabsDirty == "function" ? markTabsDirty("games") : renderGameSlots()
    }, () => {}), t.onSnapshot(t.collection(db, "referrals"), s => {
      const o = typeof getAllMyInviteCodes == "function" ? getAllMyInviteCodes() : [getInviteCode()].filter(Boolean);
      o.length && s.docs.forEach(i => {
        const d = i.data();
        o.includes(String(d.code || "").toUpperCase()) && !d.paid && i.id !== uid && !me.done["ref_" + i.id] && (me.done["ref_" + i.id] = 1, addReward(50, 10), saveMe(), dbOp(() => F.setDoc(F.doc(db, "referrals", i.id), {
          paid: !0
        }, {
          merge: !0
        })), toast("Referral bonus +50 coins!"))
      })
    }, () => {})
  } catch (e) {
    console.warn("firebase init", e), setStatus(!1), _resolveFirebaseReady(!1), e && e.code && toast(authMsg(e))
  }
}
