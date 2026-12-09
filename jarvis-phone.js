/* =====================================================================
   jarvis-phone.js — Mini ko phone ki power dene wala bridge
   Sirf Jarvis APK (Capacitor, Android) me kaam karta hai. Browser me
   isNative() false hota hai aur kuch nahi bigadta.

   Native plugin ka naam: "JarvisPhone" (JarvisPhonePlugin.java)
   Commands: youtube, screenOff, back, home, recents, scroll, openApp,
             torch, volume, media, setup
   ===================================================================== */
"use strict";
(function (w) {
  var plugin = null;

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
      if (!d || !d.idToken || !want || d.state !== want) {
        note("Login ka jawab match nahi hua, dobara Sign In dabao");
        return;
      }
      try { w.localStorage.removeItem("jv_login_state"); } catch (e) {}
      whenLoginReady(function () { w.jarvisCompleteLogin({ idToken: d.idToken, accessToken: d.accessToken || "" }); });
    });
  }
  if (isNative()) { try { hookAuthResult(); } catch (e) {} }

  // ---- Bluetooth headphone ka long-press -> beep (native) -> Mini sunna shuru kare ----
  function whenMiniReady(fn, giveUp) {
    var n = 0;
    (function tick() {
      if (w.Assistant && typeof w.Assistant.listen === "function") return fn();
      if (++n > 240) { if (giveUp) giveUp(); return; }   // ~60 second (app abhi khul rahi ho ya login chal raha ho)
      setTimeout(tick, 250);
    })();
  }

  function hookVoiceTrigger() {
    var p = P();
    if (!p || typeof p.addListener !== "function") return;
    p.addListener("voiceTrigger", function () {
      whenMiniReady(function () { w.Assistant.listen(); }, function () { note("Mini abhi ready nahi hai (developer login chahiye)"); });
    });
  }
  if (isNative()) { try { hookVoiceTrigger(); } catch (e) {} }

  function status() {
    var p = P();
    return p ? Promise.resolve(p.status()) : Promise.resolve({ native: false });
  }

  w.JarvisPhone = { isNative: isNative, run: run, listen: listen, status: status, googleIdToken: googleIdToken, webLogin: webLogin };
})(window);
