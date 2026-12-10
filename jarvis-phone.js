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

  // Google login ke liye: manual Web client ID ho to wahi, warna Firebase se auto-discover ho jata hai
  var WEB_CLIENT_ID = "PASTE_WEB_CLIENT_ID_HERE";
  var FB_API_KEY = "AIzaSyA5rrpi1fe6YCkLkBxUVz3vJNDlcUTiRHA";
  var FB_AUTH_DOMAIN = "study-game-8ce0c.firebaseapp.com";

  function discoverWebClientId() {
    if (WEB_CLIENT_ID && WEB_CLIENT_ID.indexOf("PASTE") !== 0 && WEB_CLIENT_ID.indexOf(".apps.googleusercontent.com") > 0) {
      return Promise.resolve(WEB_CLIENT_ID);
    }
    try {
      var cached = w.localStorage.getItem("jv_web_client_id") || "";
      if (cached && cached.indexOf(".apps.googleusercontent.com") > 0) {
        return Promise.resolve(cached);
      }
    } catch (e) {}
    return fetch("https://identitytoolkit.googleapis.com/v1/accounts:createAuthUri?key=" + encodeURIComponent(FB_API_KEY), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        continueUri: "https://" + FB_AUTH_DOMAIN + "/__/auth/handler",
        providerId: "google.com"
      })
    }).then(function (res) {
      if (!res.ok) throw new Error("clientId lookup HTTP " + res.status);
      return res.json();
    }).then(function (data) {
      var authUri = (data && data.authUri) || "";
      var cid = "";
      try {
        cid = new URL(authUri).searchParams.get("client_id") || "";
      } catch (e) {
        var m = authUri.match(/[?&]client_id=([^&]+)/);
        cid = m ? decodeURIComponent(m[1]) : "";
      }
      if (!cid || cid.indexOf(".apps.googleusercontent.com") < 0) {
        throw new Error("Google Web client ID nahi mila");
      }
      try { w.localStorage.setItem("jv_web_client_id", cid); } catch (e) {}
      return cid;
    });
  }

  // Android ka native Google sign-in; Google ID token deta hai (bina browser khole seedha app ke andar)
  function googleIdToken() {
    var p = P();
    if (!p || typeof p.googleSignIn !== "function") return Promise.reject(new Error("no-plugin"));
    return discoverWebClientId().then(function (cid) {
      return Promise.resolve(p.googleSignIn({ clientId: cid }));
    }).then(function (r) {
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
      if (!d || !d.idToken || !want || d.state !== want) {
        note("Login ka jawab match nahi hua, dobara Sign In dabao");
        return;
      }
      try { w.localStorage.removeItem("jv_login_state"); } catch (e) {}
      whenLoginReady(function () { w.jarvisCompleteLogin({ idToken: d.idToken, accessToken: d.accessToken || "" }); });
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
    return p ? Promise.resolve(p.status()) : Promise.resolve({ native: false });
  }

  w.JarvisPhone = {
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
    webLogin: webLogin
  };
})(window);
