# Jarvis / Mini — Phone Setup & Reliability Guide (`mini-build-2026-12-11-p`)

Complete setup guide for installing **Jarvis** (`com.studygame.jarvis`), enabling **Android 13+ Restricted Settings** and **Accessibility**, setting **Battery = Unrestricted**, running the 5-step **First-Run Setup Wizard**, and optional **ADB auto-recovery** (`WRITE_SECURE_SETTINGS`).

---

## 1. Install the APK

1. Download the latest built APK from GitHub Actions (`.github/workflows/build-apk.yml` artifact) to your Android phone.
2. Tap the APK file to install. If Android asks, allow **Install unknown apps** for your browser / Files app.
3. Open **Jarvis** once after installing.
4. Set **Jarvis** as your default digital assistant if you want power-button / corner-swipe launch:
   - **Settings → Apps → Default apps → Digital assistant app → Jarvis**.

---

## 2. Allow Restricted Settings (Repeat After EVERY APK Install!)

Because Jarvis is installed as a **sideloaded APK** (outside Google Play), **Android 13, 14, and 15 automatically lock Restricted Settings** and may disable the Accessibility toggle after every new APK install.

1. Open **Jarvis → Setup Wizard** (or type `setup` in Mini chat) and tap **App Info (Restricted)**.
   - Or manually: **Settings → Apps → See all apps → Jarvis**.
2. Tap the **three dots (`⋮`)** in the top-right corner.
3. Tap **Allow restricted settings** and verify with your screen PIN / fingerprint.
   - *(Note: If you don't see "Allow restricted settings" in the `⋮` menu, first try turning on Accessibility once—Android will show the blocked dialog—then come back to App Info and the option will appear.)*

> **Important:** You must repeat this step + re-check Accessibility **after every new sideloaded APK update**.

---

## 3. Turn Accessibility ON (and Verify `CONNECTED`)

1. In Jarvis Setup Wizard tap **Accessibility Settings** (or go to **Settings → Accessibility → Downloaded apps → Jarvis**).
2. Switch **Use Jarvis = ON** → tap **Allow**.
3. Return to Jarvis and tap **🔄 Status Re-check** (or say **`"status"`** / **`"debug"`** to Mini).
4. Confirm you see:
   - Live badge: **`CONNECTED`**
   - Build tag: **`mini-build-2026-12-11-p`**
   - Details: `AccessState: CONNECTED, foreground: ..., windowReadable: YES, videoRows: ...`

### Understanding the 3 `AccessState` Values

| State | Meaning | What to Do |
| --- | --- | --- |
| `CONNECTED` | `JarvisAccessibilityService.instance != null` — fully active | Everything works: YouTube/Vanced autoplay, visible video picking, `"options batao"`, Instagram/WhatsApp DM, screen taps. |
| `ENABLED_BUT_NOT_CONNECTED` | Jarvis is enabled in `Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES`, but Android hasn't bound `onServiceConnected()` (common after OEM battery kill or APK update) | Mini automatically retries for ~3 seconds on session start. If still disconnected: open **Settings → Accessibility → Jarvis → turn OFF → wait 1 second → turn ON**, and set **Battery → Unrestricted**. |
| `DISABLED_OR_RESTRICTED` | Service is off or blocked by Android 13+ Restricted Settings | Follow **Step 2 (Allow restricted settings)** and **Step 3 (Accessibility ON)** above. |

---

## 4. Set Battery to Unrestricted (Strongly Recommended)

Motorola, Xiaomi, Realme, Vivo, Oppo, and Samsung battery managers aggressively kill background Accessibility services, leaving Jarvis stuck in `ENABLED_BUT_NOT_CONNECTED`.

1. Open Jarvis Setup Wizard → tap **🔋 Battery Unrestricted**
2. Or manually: **Settings → Apps → Jarvis → App battery usage → Unrestricted** (or **No restrictions** on MIUI/HyperOS).

---

## 5. Run the 5-Step First-Run Setup Wizard + Voice Test

Open Jarvis (or type `setup` in Mini chat) to complete all 5 live-checked steps:

1. **Mic Permission** — grant microphone access (`Granted` badge).
2. **Accessibility Service** — verify live `CONNECTED` badge.
3. **Restricted Settings Help** — 1-tap shortcut to App Info (`⋮` → Allow restricted settings).
4. **Battery Optimization** — confirm `Unrestricted` badge.
5. **Voice Test (`"bolo: hello mini"`)** — tap the test button and say `"hello mini"` to verify STT + TTS end to end.

You can also open **Mini Settings** inside the app to add **Instagram Nicknames** (e.g. `Riya → riya_sharma07`) and **Voice Routines** (`good night`, `padhai mode`, or your own custom routines).

---

## 6. Optional: ADB Auto-Enable (`WRITE_SECURE_SETTINGS`)

`patch_manifest.py` declares the optional `WRITE_SECURE_SETTINGS` permission, and `JarvisAccessibilityService.tryAutoRecoverAccessibility()` / `JarvisPhonePlugin.recoverAccessibility` implement safe automatic recovery when granted:

```bash
adb shell pm grant com.studygame.jarvis android.permission.WRITE_SECURE_SETTINGS
```

- **Is ADB required?** **No.** Normal APK installs do not grant `WRITE_SECURE_SETTINGS`, and Jarvis checks `checkSelfPermission()` first so it **never crashes** without it.
- **What happens if you grant it once over USB?**
  - Whenever Android puts Jarvis into `ENABLED_BUT_NOT_CONNECTED` (for example after an OEM background kill), Jarvis automatically toggles its `ENABLED_ACCESSIBILITY_SERVICES` entry on voice session start and waits ~3 seconds for `onServiceConnected()`.
  - A **⚡ Auto-Recover Accessibility** button also appears in Mini's overlay and Setup Wizard.

---

## 7. Quick Verification & Overlay Behavior

- Say **`"status"`** (or **`"debug"`** / **`"dibag"`**) → verifies `AccessState: CONNECTED`, foreground app, `windowReadable`, and `videoRows`.
- Say **`"xyz"`** → confirms exact installed build tag (`mini-build-2026-12-11-p`).
- Say **`"kya bol sakta hoon"`** → opens the scrollable command catalog grouped by category.
- **Overlay Hide & Re-Show**: Before clicking a YouTube/Vanced video or automating an Instagram/WhatsApp DM, Mini hides its `VoiceInteractionSession` overlay so the target app owns 100% of the interactive screen surface (zero blocked bottom bars or shifted bounds), then re-opens via `VoiceInteractionService.showSession(...)` for `"Aur kuch karna hai?"`. See `docs/AUDIT.md` for full rationale.
