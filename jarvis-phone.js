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
  var WEB_CLIENT_ID = "1042366074383-c1rritd6r5oukle19agvla7oq4dee3su.apps.googleusercontent.com";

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

  function status() {
    var p = P();
    return p ? Promise.resolve(p.status()) : Promise.resolve({ native: false });
  }

  w.JarvisPhone = { isNative: isNative, run: run, listen: listen, status: status, googleIdToken: googleIdToken };
})(window);
