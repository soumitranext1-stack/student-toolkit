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
  try {
    if (window.JarvisPhone && window.JarvisPhone.isNative && window.JarvisPhone.isNative()) {
      try {
        const r = await AUTH.signInWithPopup(auth, a);
        if (r && r.user) {
          await adoptAuthUser(r.user);
          toast("Signed in with Google ✓");
          typeof buildProfile == "function" && buildProfile();
          return !0
        }
        return !1
      } catch (pe) {
        const pc = String(pe && pe.code || "");
        if (pc.includes("popup-closed-by-user") || pc.includes("cancelled-popup-request")) {
          toast("Google Sign-In cancelled");
        } else {
          toast("APK mein Google redirect kaam nahi karta. Browser mein soumitranext1-stack.github.io/student-toolkit khol kar login karein.");
        }
        return !1
      }
    }
    if (isWebViewOrStandalone()) {
      try {
        sessionStorage.setItem("sg_google_redirect", "1")
      } catch {}
      toast("Opening Google Sign-In..."), await AUTH.signInWithRedirect(auth, a);
      return !1
    }
    const r = await AUTH.signInWithPopup(auth, a);
    return r && r.user ? (await adoptAuthUser(r.user), toast("Signed in with Google \u2713"), typeof buildProfile == "function" && buildProfile(), !0) : !1
  } catch (r) {
    const l = String(r && r.code || "");
    l.includes("popup-closed-by-user") || l.includes("cancelled-popup-request") ? toast("Google Sign-In cancelled") : toast(authMsg(r));
    return !1
  } finally {
    e && (e.disabled = !1, e.textContent = t || "Sign in with Google")
  }
}
