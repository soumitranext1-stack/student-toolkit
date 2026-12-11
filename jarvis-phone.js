/* =====================================================================
   jarvis-phone.js — Mini ko phone ki power + native awaaz (TTS) dene wala bridge
   Sirf Jarvis APK (Capacitor, Android) me kaam karta hai. Browser me
   isNative() false hota hai aur kuch nahi bigadta.

   Native plugin ka naam: "JarvisPhone" (JarvisPhonePlugin.java)
   Commands: youtube, screenOff, back, home, recents, scroll, openApp,
             torch, volume, media, setup
   Voice/TTS: speak, stopSpeak, isSpeaking, savePrefs, openMiniPopup, requestMicPermission
   ===================================================================== */
"use strict";
(function (w) {
  var BUILD_TAG = "mini-build-2026-12-11-l";
  var plugin = null;
  var nativeSpeaking = false;

  function cap() { return w.Capacitor || null; }

  function isNative() {
    try {
      var C = cap();
      if (!C) return false;
      if (typeof C.isNativePlatform === "function") return !!C.isNativePlatform();
      return typeof C.getPlatform === "function" && C.getPlatform() === "android";
    } catch (e) { return false; }
  }

  function P() {
    if (plugin) return plugin;
    var C = cap();
    if (!C) return null;
    try {
      plugin = typeof C.registerPlugin === "function" ? C.registerPlugin("JarvisPhone") : (C.Plugins && C.Plugins.JarvisPhone) || null;
    } catch (e) {
      plugin = (C.Plugins && C.Plugins.JarvisPhone) || null;
    }
    return plugin;
  }

  function say(msg) {
    try { if (w.Assistant && typeof w.Assistant.say === "function") w.Assistant.say(msg); } catch (e) {}
  }

  // APK ke andar service worker ki zaroorat nahi (files phone me hi hain); purani cache se bachne ke liye band
  if (isNative() && w.navigator && w.navigator.serviceWorker) {
    try {
      w.navigator.serviceWorker.register = function () { return Promise.resolve({ unregister: function () { return Promise.resolve(true); } }); };
      if (typeof w.navigator.serviceWorker.getRegistrations === "function") {
        w.navigator.serviceWorker.getRegistrations().then(function (rs) { rs.forEach(function (r) { r.unregister(); }); }).catch(function () {});
      }
    } catch (e) {}
  }

  // phone ko command do. Result async aata hai; dikkat ho to Mini khud bata deti hai
  function run(cmd, arg) {
    var p = P();
    if (!p) { say("Phone-control plugin nahi mila 😕 (ye sirf Jarvis APK me chalta hai)"); return false; }
    Promise.resolve(p.run({ cmd: String(cmd), arg: arg == null ? "" : String(arg) }))
      .then(function (r) { if (r && r.message) say(r.message); })
      .catch(function (e) { say("Phone ne kaam nahi kiya 😕 " + String((e && e.message) || e).slice(0, 90)); });
    return true;
  }

  // ---- Native Android Text-to-Speech (APK WebView me speechSynthesis nahi chalta, isliye native TTS) ----
  function speak(text, opts) {
    var p = P();
    if (!p || typeof p.speak !== "function") return false;
    var o = opts || {};
    var clean = String(text || "").trim();
    if (!clean) return false;
    nativeSpeaking = true;
    Promise.resolve(p.speak({
      text: clean,
      lang: o.lang || "en-IN",
      queue: !!o.queue,
      pitch: typeof o.pitch === "number" ? o.pitch : 1.12,
      rate: typeof o.rate === "number" ? o.rate : 1.0
    })).catch(function () { nativeSpeaking = false; });
    return true;
  }

  function stopSpeak() {
    nativeSpeaking = false;
    var p = P();
    if (!p || typeof p.stopSpeak !== "function") return;
    try { Promise.resolve(p.stopSpeak()).catch(function () {}); } catch (e) {}
  }

  function isSpeaking() {
    return !!nativeSpeaking;
  }

  function savePrefs(prefs) {
    var p = P();
    if (!p || typeof p.saveAssistantPrefs !== "function") return Promise.resolve(false);
    var d = prefs || {};
    return Promise.resolve(p.saveAssistantPrefs({
      name: d.name || "Mini",
      callMe: d.callMe || "Sudip sir",
      greeting: typeof d.greeting === "string" ? d.greeting : "Hello Sudip sir",
      lang: d.lang || "en-IN",
      mic: d.mic || "hi-IN"
    })).then(function (r) { return !!(r && r.ok); }).catch(function () { return false; });
  }

  function openMiniPopup() {
    var p = P();
    if (!p || typeof p.openMiniPopup !== "function") return Promise.resolve({ ok: false, message: "APK update karke dobara install karo" });
    return Promise.resolve(p.openMiniPopup()).catch(function (e) {
      return { ok: false, message: String((e && e.message) || e) };
    });
  }

  function requestMicPermission() {
    var p = P();
    if (!p || typeof p.requestMicPermission !== "function") return Promise.resolve({ granted: false });
    return Promise.resolve(p.requestMicPermission()).catch(function () { return { granted: false }; });
  }

  function hookTtsState() {
    var p = P();
    if (!p || typeof p.addListener !== "function") return;
    p.addListener("ttsState", function (d) {
      nativeSpeaking = !!(d && d.speaking);
    });
  }
  if (isNative()) { try { hookTtsState(); } catch (e) {} }

  // bolkar text lo (Android ka speech dialog). Promise<string>
  function listen(lang) {
    var p = P();
    if (!p) return Promise.reject(new Error("no-plugin"));
    return Promise.resolve(p.listen({ lang: lang || "hi-IN" })).then(function (r) { return (r && r.text) || ""; });
  }

  // Google login ke liye: Firebase > Authentication > Sign-in method > Google > "Web client ID" yahan paste karo
  var WEB_CLIENT_ID = "PASTE_WEB_CLIENT_ID_HERE";

  // Android ka native Google sign-in; Google ID token deta hai (firebase.js is se login karta hai)
  function googleIdToken() {
    var p = P();
    if (!p) return Promise.reject(new Error("no-plugin"));
    if (!WEB_CLIENT_ID || WEB_CLIENT_ID.indexOf("PASTE") === 0) {
      return Promise.reject(new Error("Web client ID set nahi hai (jarvis-phone.js me)"));
    }
    return Promise.resolve(p.googleSignIn({ clientId: WEB_CLIENT_ID })).then(function (r) {
      if (!r || !r.idToken) throw new Error("Google token nahi mila");
      return r.idToken;
    });
  }

  // ---- Web app se login (browser me) -> deep link se APK wapas khulta hai ----
  // Ye aapki live site ka login page hai. Site ka link badle to yahan badal dena.
  var LOGIN_URL = "https://soumitranext1-stack.github.io/student-toolkit/google-login-bridge.html";

  function rnd() {
    try {
      var a = new Uint8Array(16);
      w.crypto.getRandomValues(a);
      return Array.prototype.map.call(a, function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
    } catch (e) {
      return String(Date.now()) + String(Math.random()).slice(2, 14) + "abcdef";
    }
  }

  function note(msg) {
    try { if (typeof w.toast === "function") w.toast(msg); } catch (e) {}
  }

  // Browser kholta hai (login page). Natija baad me "authResult" event se aata hai.
  function webLogin() {
    var p = P();
    if (!p) return Promise.reject(new Error("no-plugin"));
    var OLD = "Native hissa purana hai: naya build-apk.yml daalo, APK dobara banao";
    if (typeof p.openUrl !== "function") return Promise.reject(new Error(OLD));
    var st = rnd();
    try { w.localStorage.setItem("jv_login_state", st); } catch (e) {}
    var sep = LOGIN_URL.indexOf("?") < 0 ? "?" : "&";
    return Promise.resolve(p.openUrl({ url: LOGIN_URL + sep + "state=" + encodeURIComponent(st) })).catch(function (e) {
      if (/not implemented|not a function/i.test(String((e && e.message) || e))) throw new Error(OLD);
      throw e;
    });
  }

  function whenLoginReady(fn) {
    var n = 0;
    (function tick() {
      if (typeof w.jarvisCompleteLogin === "function") return fn();
      if (++n > 120) return;
      setTimeout(tick, 250);
    })();
  }

  function hookAuthResult() {
    var p = P();
    if (!p || typeof p.addListener !== "function") return;
    p.addListener("authResult", function (d) {
      var want = "";
      try { want = w.localStorage.getItem("jv_login_state") || ""; } catch (e) {}
      if (!d || (!d.idToken && !d.accessToken) || !want || d.state !== want) {
        note("Login ka jawab match nahi hua, dobara Sign In dabao");
        return;
      }
      try { w.localStorage.removeItem("jv_login_state"); } catch (e) {}
      whenLoginReady(function () { w.jarvisCompleteLogin({ idToken: d.idToken || "", accessToken: d.accessToken || "" }); });
    });
  }
  if (isNative()) { try { hookAuthResult(); } catch (e) {} }

  // ---- Bluetooth headphone ka long-press ya popup chat button -> Mini kholo ----
  function whenMiniReady(fn, giveUp) {
    var n = 0;
    (function tick() {
      if (w.Assistant && typeof w.Assistant.listen === "function") return fn();
      if (++n > 240) { if (giveUp) giveUp(); return; }
      setTimeout(tick, 250);
    })();
  }

  function hookVoiceTrigger() {
    var p = P();
    if (!p || typeof p.addListener !== "function") return;
    p.addListener("voiceTrigger", function (d) {
      whenMiniReady(function () {
        if (d && d.autoListen === false && typeof w.Assistant.open === "function") {
          w.Assistant.open();
        } else {
          w.Assistant.listen();
        }
      }, function () { note("Mini abhi ready nahi hai (developer login chahiye)"); });
    });
  }
  if (isNative()) { try { hookVoiceTrigger(); } catch (e) {} }

  function status() {
    var p = P();
    if (!p || typeof p.status !== "function") {
      return Promise.resolve({ native: false, buildTag: BUILD_TAG });
    }
    return Promise.resolve(p.status())
      .then(function (r) {
        var out = Object.assign({ native: true, buildTag: BUILD_TAG }, r || {});
        if (!out.buildTag) out.buildTag = BUILD_TAG;
        return out;
      })
      .catch(function (e) {
        return {
          native: isNative(),
          buildTag: BUILD_TAG,
          error: String((e && e.message) || e)
        };
      });
  }

  /* ---- Web chat diagnostic & phone-help routing (Bug F) ---- */
  function matchChatDiagnostic(rawText) {
    var s = String(rawText || "").trim().toLowerCase();
    if (!s) return null;
    // Do not hijack existing AssistantBrain intents ("app ka status", "bots status", "relationship status", "mic test")
    if (/\b(app\s+ka\s+status|bots?\s+status|relationship\s+status|mic\s*(test|check|kaam|diagnos))\b/.test(s)) {
      return null;
    }
    var clean = s.replace(/[?!.,।]+/g, " ").replace(/\s+/g, " ").trim();
    if (/^(?:(?:mini|jarvis|phone|voice|accessibility|system)\s+)?(debug|dibag|debag|status|stetas|stetus|diagnose|dayagnos|diagnostic|diagnostics|build|build\s*tag|version|check\s*karo|status\s+batao|debug\s+batao|status\s+dikhao|debug\s+dikhao|accessibility\s+check)$/.test(clean)) {
      return "status";
    }
    if (/^(?:jarvis|mini|phone|voice|system)\s+(?:ka\s+)?(status|debug|diagnose|build|version)(?:\s+(?:batao|dikhao|check|kya\s+hai))?$/.test(clean)) {
      return "status";
    }
    if (/^(?:(?:mini|jarvis|phone|voice|accessibility)\s+)?(setup|setup\s*wizard|wizard|restricted\s*settings?)(?:\s+(?:kholo|dikhao|batao|karo))?$/.test(clean)) {
      return "setup_wizard";
    }
    if (/^(?:phone|voice|jarvis|mini\s+voice)\s+(help|commands|madad)$/.test(clean)) {
      return "phone_help";
    }
    return null;
  }

  function resolveAccessState(info) {
    var raw = info && (info.accessState || info.accessibilityState);
    if (raw === "CONNECTED" || raw === "ENABLED_BUT_NOT_CONNECTED" || raw === "DISABLED_OR_RESTRICTED") {
      return raw;
    }
    if (info && info.accessibility) return "CONNECTED";
    if (raw === "disconnected" || (info && info.accessibilityEnabledInSettings)) {
      return "ENABLED_BUT_NOT_CONNECTED";
    }
    return "DISABLED_OR_RESTRICTED";
  }

  function formatStatusReport(st, opts) {
    var info = st || {};
    var o = opts || {};
    var callMe = o.callMe || "Boss";
    var tag = info.buildTag || BUILD_TAG;
    var rows = ["🏷️ Build: " + tag];
    var actions = [];

    if (info.native) {
      var state = resolveAccessState(info);
      var accOn = state === "CONNECTED";
      var isEnabledNotConn = state === "ENABLED_BUT_NOT_CONNECTED";
      var canAutoRecover = !!info.hasWriteSecureSettings;
      var sdk = typeof info.sdk === "number" ? info.sdk : 0;
      var accText = accOn
        ? "CONNECTED ✅"
        : (isEnabledNotConn
            ? "ENABLED_BUT_NOT_CONNECTED ⚠️ (Settings me ON hai par connect nahi hui)"
            : "DISABLED_OR_RESTRICTED ❌");
      rows.push("♿ AccessState: " + accText);
      if (typeof info.batteryUnrestricted === "boolean") {
        rows.push("🔋 Battery Optimization: " + (info.batteryUnrestricted ? "Unrestricted ✅" : "Restricted ⚠️ (Android service kill kar sakta hai)"));
      }
      rows.push("🎤 Mic permission: " + (info.micGranted ? "Granted ✅" : "Denied ❌"));
      rows.push("🗣️ Native TTS: " + (info.ttsReady ? "Ready ✅" : "Loading ⏳"));
      rows.push("🎙️ Default Assistant: " + (info.assistantReady ? "Ready ✅" : "Set nahi ⚠️"));
      if (sdk) rows.push("📱 Android SDK: " + sdk);
      var fgPkg = info.foregroundPkg ? String(info.foregroundPkg) : "none";
      var winReadable = typeof info.windowReadable === "boolean" ? info.windowReadable : !!info.targetReadable;
      var vRows = typeof info.videoRows === "number" ? info.videoRows : 0;
      rows.push("🪟 Foreground app: " + fgPkg);
      if (accOn) {
        rows.push("👁️ Window readable: " + (winReadable ? "YES ✅" : "NO ⚠️") + " • videoRows: " + vRows);
      }
      if (info.diagnose) rows.push("🔍 " + info.diagnose);
      if (info.error) rows.push("⚠️ Error: " + info.error);

      var bubbleText;
      if (accOn) {
        if (info.batteryUnrestricted === false) {
          actions.push({ label: "🔋 Battery Unrestricted karo", cmd: "setup", arg: "battery" });
        }
        bubbleText = "Build: " + tag + " • AccessState: CONNECTED ✅ • Foreground: " + fgPkg + " • Window readable: " + (winReadable ? "YES" : "NO") + " • videoRows: " + vRows + " (" + callMe + ", sab ready hai!)";
      } else if (isEnabledNotConn) {
        rows.push("🔧 Fix: Accessibility on dikh rahi hai par connect nahi hui. Jarvis ko ek baar off karke phir on karo.");
        actions.push({ label: "♿ Accessibility (OFF → ON karo)", cmd: "setup", arg: "accessibility" });
        actions.push({ label: "🔋 Battery Unrestricted karo", cmd: "setup", arg: "battery" });
        if (canAutoRecover) {
          actions.push({ label: "⚡ Auto-Recover Accessibility", cmd: "recoverAccessibility", arg: "" });
        }
        bubbleText = "Build: " + tag + " • AccessState: ENABLED_BUT_NOT_CONNECTED ⚠️ • Foreground: " + fgPkg + " — Accessibility on dikh rahi hai par connect nahi hui. Jarvis ko ek baar off karke phir on karo:";
      } else {
        rows.push("🔧 3-Step Guide: 1) App Info -> three dots (⋮) -> Allow restricted settings. 2) Accessibility -> Jarvis ON karo. 3) Wapas aakar Status check karo.");
        rows.push("⚠️ Note: Har naya APK install karne ke baad ye dobara karna padta hai.");
        actions.push({ label: "1️⃣ App Info (Restricted)", cmd: "setup", arg: "appinfo" });
        actions.push({ label: "2️⃣ Accessibility (Jarvis ON)", cmd: "setup", arg: "accessibility" });
        if (canAutoRecover) {
          actions.push({ label: "⚡ Auto-Enable (ADB)", cmd: "recoverAccessibility", arg: "" });
        }
        bubbleText = "Build: " + tag + " • AccessState: DISABLED_OR_RESTRICTED ❌ • Foreground: " + fgPkg + " — Step 1: App Info -> three dots -> Allow restricted settings, Step 2: Accessibility -> Jarvis ON karo. Har naya APK install karne ke baad ye dobara karna padta hai:";
      }

      return {
        bubbles: [bubbleText],
        cards: [{ type: "list", title: "🩺 Jarvis Status & Debug", rows: rows, actions: actions }],
        actions: []
      };
    }

    // Browser / web preview fallback
    rows.push("🌐 Mode: Web Browser (Jarvis Android APK nahi)");
    rows.push("🎤 Browser Speech API: " + (o.hasMic ? "Available ✅" : "Unavailable ❌"));
    rows.push("🔒 Secure Context: " + (o.secure ? "HTTPS / localhost ✅" : "HTTP ❌"));
    rows.push("ℹ️ Phone control (YouTube autoplay, Instagram/WhatsApp DM, Screen Tap, Accessibility) sirf Jarvis Android APK me kaam karta hai.");
    return {
      bubbles: ["Diagnostic report taiyaar hai " + callMe + " 🩺 (Build: " + tag + "). Abhi web browser mode chal raha hai."],
      cards: [{ type: "list", title: "🩺 Mini Status & Debug", rows: rows }],
      actions: []
    };
  }

  function formatPhoneHelp(st, callMe) {
    var tag = (st && st.buildTag) || BUILD_TAG;
    var who = callMe || "Boss";
    return {
      bubbles: ["Ye rahe mere full-phone voice commands " + who + " 🎙️ (Build: " + tag + "):"],
      cards: [{
        type: "list",
        title: "🎙️ Jarvis Full-Phone Commands (" + tag + ")",
        rows: [
          "👆 Screen Control: 'like dabao', 'skip ad', 'screen padho' -> 'pehla dabao', 'likho hello', 'send dabao'",
          "📱 Navigation: 'back', 'home', 'recent apps', 'pichla app', 'agla reel', 'left/right swipe', 'notification kholo', 'split screen'",
          "⚙️ Quick Toggles: 'wifi on/off', 'bluetooth on/off', 'mobile data on/off', 'silent mode', 'volume 50 percent', 'torch on'",
          "💬 Messaging & Calls: 'Riya ko message karo' (Insta), 'WhatsApp par Rahul ko hi bhej do', 'Mummy ko call karo'",
          "🎵 Music & Camera: 'Arijit Singh ka gaana chala do', 'dusra wala chalao', 'full screen karo', 'selfie lo', 'photo khicho'",
          "⏰ Tools & Debug: '5 minute ka timer', 'subah 7 baje ka alarm', 'yaad rakho ...', 'status', 'debug'"
        ]
      }],
      actions: []
    };
  }

  var api = {
    BUILD_TAG: BUILD_TAG,
    isNative: isNative,
    run: run,
    listen: listen,
    speak: speak,
    stopSpeak: stopSpeak,
    isSpeaking: isSpeaking,
    savePrefs: savePrefs,
    openMiniPopup: openMiniPopup,
    requestMicPermission: requestMicPermission,
    status: status,
    googleIdToken: googleIdToken,
    webLogin: webLogin,
    matchChatDiagnostic: matchChatDiagnostic,
    formatStatusReport: formatStatusReport,
    formatPhoneHelp: formatPhoneHelp
  };

  w.JarvisPhone = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
