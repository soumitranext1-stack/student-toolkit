# Jarvis / Mini — Setup & Reliability Guide (`mini-build-2026-12-11-h`)

This guide explains how to set up **Jarvis Accessibility** cleanly on Android 13+, why Accessibility can show `ENABLED_BUT_NOT_CONNECTED` or `DISABLED_OR_RESTRICTED`, how optional ADB auto-recovery works, and how the voice overlay interacts with YouTube/Instagram automation.

---

## 1. First-Time Setup on Android 13+ (3 Steps)

Because Jarvis is installed as a **sideloaded APK** (not from Google Play), Android 13+ enables **Restricted Settings** protection on Accessibility services.

1. **Allow Restricted Settings**:
   - Open Jarvis → Setup Wizard (or type `setup` in Mini chat) → tap **1️⃣ App Info (Restricted)**
   - Or manually: **Settings → Apps → Jarvis → top-right three dots (`⋮`) → Allow restricted settings** (verify with PIN/fingerprint).
2. **Enable Jarvis Accessibility**:
   - Tap **2️⃣ Accessibility (Jarvis ON)**
   - Or manually: **Settings → Accessibility → Downloaded apps → Jarvis → Use Jarvis = ON → Allow**.
3. **Verify `CONNECTED` State**:
   - Return to Jarvis and tap **🔄 Status Re-check** (or say `"status"` / `"debug"` to Mini).
   - You should see:
     `mini-build-2026-12-11-h. AccessState: CONNECTED, foreground: ..., targetReadable: YES, videoRows: ...`

> **Important (Repeat After Every APK Update):**  
> On Android 13+, every time you install a newly built sideloaded APK over the previous one, Android may re-lock Restricted Settings or pause binding the Accessibility service. Repeat the 2-step toggle above after every APK install.

---

## 2. Understanding the 3 `AccessState` Values

| State | Meaning | What to Do |
|---|---|---|
| `CONNECTED` | `JarvisAccessibilityService.instance != null` — fully active | Everything works: YouTube/Vanced autoplay, visible video picking, Instagram/WhatsApp DM, screen taps. |
| `ENABLED_BUT_NOT_CONNECTED` | Jarvis is listed in `Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES`, but Android hasn't bound `onServiceConnected()` (common after OEM battery kill or APK update) | Mini retries for ~3 seconds automatically on session start. If still disconnected: open **Accessibility → Jarvis → turn OFF → wait 1 second → turn ON**, and set **Battery → Unrestricted**. |
| `DISABLED_OR_RESTRICTED` | Service is off or blocked by Android 13+ Restricted Settings | Follow the 3-step Restricted Settings guide above (and repeat after every new APK install). |

---

## 3. Recommended: Battery Optimization = Unrestricted

Motorola / Xiaomi / Realme / Samsung battery managers frequently terminate background Accessibility services, leaving them in `ENABLED_BUT_NOT_CONNECTED`.

- Open **Settings → Apps → Jarvis → App battery usage → Unrestricted** (or tap **🔋 Battery Unrestricted** inside the Setup Wizard).

---

## 4. Optional ADB Auto-Recovery (`WRITE_SECURE_SETTINGS`)

`patch_manifest.py` declares one optional permission:
```xml
<uses-permission android:name="android.permission.WRITE_SECURE_SETTINGS" />
```

- **Does normal APK install grant it?** No — Android never grants `WRITE_SECURE_SETTINGS` to regular apps automatically, and Jarvis **never crashes** when it is not granted (it checks `checkSelfPermission` before touching `Settings.Secure`).
- **Why is it declared?** If you want Jarvis to automatically re-toggle and recover its own Accessibility binding whenever Android puts it in `ENABLED_BUT_NOT_CONNECTED`, you can grant it **once** from a computer over USB debugging:

```bash
adb shell pm grant com.studygame.jarvis android.permission.WRITE_SECURE_SETTINGS
```

Once granted:
- On voice session start, if `AccessState` is `ENABLED_BUT_NOT_CONNECTED`, Jarvis automatically cycles its `ENABLED_ACCESSIBILITY_SERVICES` entry and waits ~3 seconds for `onServiceConnected()`.
- A **⚡ Auto-Recover Accessibility** button also appears in Mini's overlay and Setup Wizard.

---

## 5. Overlay Hide & Re-Show Behavior (Why We Don't Use a Non-Focusable Overlay)

When Mini clicks a YouTube/Vanced video or automates an Instagram/WhatsApp DM:
- **Design choice**: Mini hides its `VoiceInteractionSession` overlay right before dispatching the Accessibility click/type, and then re-opens the follow-up prompt via `VoiceInteractionService.showSession(...)` (`"Aur kuch karna hai?"`).
- **Why this is better than keeping a non-focusable overlay visible**:
  1. On Android 12+, an active `VoiceInteractionSession` window sitting over the bottom of YouTube/Instagram can intercept or shift `AccessibilityNodeInfo.getBoundsInScreen()` and block bottom navigation bars (such as Instagram's DM / Send bar or YouTube's lower result rows).
  2. Hiding the overlay guarantees the target app owns 100% of the interactive screen surface (`TYPE_APPLICATION` window unobstructed) so `clickNode` and `dispatchGesture` taps hit the exact intended video/button every time.
  3. Re-showing via `VoiceInteractionService.showSession` keeps the `"Aur kuch karna hai?"` follow-up loop seamless without leaving a dead overlay on screen.
