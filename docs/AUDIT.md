# Jarvis / Mini — Technical Root-Cause Audit (Phase 1 & Phase 2)

> Audited files: `JarvisSessionService.java`, `JarvisPhonePlugin.java`, `JarvisAccessibilityService.java`, `JarvisInteractionService.java`, `JarvisRecognitionService.java`, `MainActivity.java`, `jarvis_accessibility.xml`, `patch_manifest.py`, `.github/workflows/build-apk.yml`, `assistant-ui.js`, `assistant-brain.js`, `jarvis-phone.js`.

---

## Phase 1: Compile & Static Code Review Findings

All 6 Java files were audited for syntax, delimiter balance, Java string escapes, regex escaping, variable scope/shadowing, effectively-final inner-class captures, imports, Android API-level guards, and cross-file symbols.

1. **CRITICAL BUG — `JarvisSessionService.java:1636-1637` (Notes corrupted by literal `\\n`)**:
   - Line 1636: `nb.append(parts[i]).append("\\n");` writes literal backslash + `n` instead of a newline character `"\n"`.
   - Line 1637: `note.replace("\\n", " ")` searches for literal `\n` instead of `"\n"`.
   - Line 1633 & 1648: `old.split("\\n")` splits on the regex `\n` (actual newline), so saved notes never split back into separate entries and TTS reads `"backslash n"`.
   - **Fix**: Write `"\n"`, sanitize `"\n"` and `"\r"`, and split with `"\\r?\\n|\\\\n"` so legacy corrupted entries also read cleanly.
2. **BUG — `JarvisSessionService.java:2053` (Missing `BUILD_TAG` in "Samajh nahi aaya")**:
   - `BUILD_TAG` is only reported in Step 4E (`status`/`debug`), not in the Step 14 `"Samajh nahi aaya"` response when a single unknown word like `"xyz"` is spoken.
   - **Fix**: Centralize `BUILD_TAG` in `JarvisPhonePlugin.BUILD_TAG` (bumped per fix) and include it in `"Samajh nahi aaya"` and `"status"`.
3. **BUG — `JarvisSessionService.java:2062` (`normalizeSpeech` strips decimal points)**:
   - `.replaceAll("[^a-z0-9\\s+]", " ")` removes `.` even inside numbers (`2.5 plus 3.5` becomes `2 5 plus 3 5`), breaking decimal calculator & percent commands even though their regexes support `\\d+(?:\\.\\d+)?`.
   - **Fix**: Preserve `.` between digits (`(?<=\\d)\\.(?=\\d)` / placeholder or selective regex) while still stripping sentence punctuation.
4. **BUG — `JarvisPhonePlugin.java:436` (`cleanForSpeech` char cast truncation)**:
   - `char ch = (char) cp;` truncates supplementary Unicode code points to 16 bits. Compare `cp` directly against `'*'`, `'_'`, etc.
5. **SAFETY — Missing null guards**:
   - `JarvisPhonePlugin.java:1589` & `1610`: `AudioManager am` should be null-checked.
   - `JarvisPhonePlugin.java:1630`: `final Activity act = getActivity();` should be null-checked before `act.runOnUiThread(...)`.
   - `JarvisAccessibilityService.java:272`: `pkg` null-check before `pkg.contentEquals(...)`.
6. **Build Pipeline Check (`.github/workflows/build-apk.yml` + `patch_manifest.py`)**:
   - All 6 Java files use `package __APP_ID__;` and are substituted cleanly by `sed`.
   - No new Android permissions are needed for any of the fixes below.

---

## Phase 2: Root-Cause Analysis (Bugs A – G)

### Bug A: YouTube / Vanced / ReVanced / YT Music First Video Does NOT Auto-Play

**Root Causes Identified:**
1. **VoiceInteractionSession overlay blocks the target app window and intercepts taps**:
   - In `JarvisSessionService.executeMusicPlay()` (lines 2185–2214), Mini keeps its full-screen `VoiceInteractionSession` overlay OPEN (`rootLayout` is `MATCH_PARENT x MATCH_PARENT` with dim scrim `#44070514` and an `OnClickListener` calling `hide()`).
   - While this full-screen interactive overlay sits above YouTube/Vanced:
     - Android 11–15 marks occluded nodes behind the overlay as `isVisibleToUser() == false`, causing `findPlayableResultRow()` (line 236) and `collectRows()` (line 402) to skip every video row!
     - The coordinate tap fallback `tapRelativeIfPackage(targetPkg, 0.5f, 0.36f)` dispatches a screen gesture at `(50%, 36%)` which hits **Mini's own `rootLayout`**, dismissing Mini instead of tapping YouTube!
2. **`rootForPackage()` picks the wrong window or misses Vanced/ReVanced package redirects**:
   - `rootForPackage(pkg)` (lines 266–280) returns the *first* window matching `pkg` without preferring `AccessibilityWindowInfo.TYPE_APPLICATION` or the largest interactive window, and fails completely if a YouTube intent redirected to a sibling package (e.g. `com.google.android.youtube` vs `app.revanced.android.youtube` or `com.vanced.android.youtube`) or when `getWindows()` returns empty/overlay-only and `getRootInActiveWindow()` is still the Mini overlay.
3. **Fragile query gate & content-description matching**:
   - `clickFirstMediaItem()` (line 166) returns `false` if `!hasQueryMatch(root, q)` — when `q` is `"arijit singh hit song"`, YouTube's search results often show song titles like `"Tum Hi Ho"` or `"Kesariya"` whose nodes don't contain the literal word `"hit"` or even when the search bar text is ellipsized/collapsed, or Devanagari vs Roman spelling differs! Worse, `findVideo()` only matches `"play video"`, `"वीडियो चलाएं"`, `"play song"`, `"play track"` and `findPlayableResultRow()` requires English words (`minute`, `second`, `views`, `ago`, `song`) — missing localized Hindi UI (`मिनट`, `सेकंड`, `व्यू`, `पहले`), numeric duration strings (`3:45`), `lakh`/`crore`/`k views`/`m views`, and Vanced/ReVanced/YT Music RecyclerView rows where the title lives in child `TextView`s rather than the row's `contentDescription`!
4. **No verification step & `lastPickIndex` never updated**:
   - After tapping a result, there is no verification that playback/player opened (e.g., player controls visible, or `AudioManager.isMusicActive()`, or video-player view appeared). Also `lastPickIndex` stays `-1`, breaking `"neeche wala"`.

**Fix Architecture (Cleanest & Most Robust):**
- **Hide overlay during automation, re-show cleanly afterwards**: Add `JarvisInteractionService.triggerFollowUp(String msg, boolean askNext)` which calls `showSession(bundle, SHOW_WITH_ASSIST)` with follow-up args; `JarvisSession.onShow()` handles follow-up bundles directly (no "Hello Sudip sir" re-greeting). Before YouTube/Vanced/DM/in-app-search automation runs, `JarvisSession` sets `keepSpeakingOnHide = true` and calls `hide()`, leaving the target app 100% unobstructed and in the foreground.
- **Layered `rootForPackage()` & `resolveTargetRoot()`**: Prefer `TYPE_APPLICATION` windows with highest node/bounds area; support YouTube family package fallback (`youtube` / `vanced` / `revanced` / `rvx` / `lastExternalPkg`); fallback to `getRootInActiveWindow()` when not our own package.
- **Layered media row detection (`collectRows` / `findPlayableResultRow`)**:
  - Layer 1: Explicit Play descriptions (`play video`, `play song`, `play track`, Hindi equivalents).
  - Layer 2: Rich metadata matching (EN + HI + duration regex `\d{1,2}:\d{2}`, `views`/`lakh`/`crore`/`k`/`m`, `ago`/`पहले`/`मिनट`/`सेकंड`), skipping search bar, filter chips, ads (`sponsored`/`ad`), and Shorts shelves.
  - Layer 3: Structural RecyclerView/ListView child-bounds heuristic — clickable/large video card containers (`top` between `14%–78%` of screen height, width `> 55%`, height `8%–45%`) that contain text/description and are not search/filter/nav bars.
  - Layer 4: Coordinate tap fallback (only when overlay is hidden AND target app is verified foreground via `root` or `lastExternalPkg`), targeting safe first-result coordinates `(0.50f, 0.34f)` and `(0.50f, 0.44f)`.
- **Delayed verify step**: After clicking, check after 1.5s if the player opened (fullscreen/watch view, play/pause/subscribe/like controls, or `isMusicActive()`); if still on search results list, retry next strategy before reporting status via `triggerFollowUp` and updating `lastPickIndex = 0`.

---

### Bug B: Instagram DM Flow (`sendInstagramDmStatic`) Stalls / Fails

**Root Causes Identified:**
1. **Mini overlay covers Instagram's bottom navigation bar**:
   - Modern Instagram (2025–2026) moved the Messages/Direct entry to the **bottom navigation bar** (and/or top-right depending on A/B layout). Mini's floating card sits at `Gravity.BOTTOM` covering the bottom bar, and `rootLayout` intercepts touches and causes `isVisibleToUser() == false`.
2. **Incomplete label & ID detection for Instagram Messages/Inbox**:
   - Phase 0 only searches `"message"`, `"messages"`, `"messenger"`, `"direct"`, `"inbox"`, `"मैसेज"`, `"संदेश"`. Instagram's bottom tab / top button also uses `"direct"`, `"chats"`, `"send message"`, `"chat"`, `"unread"`, `"message"` with unread count (`"Messages, 2 unread"`), or view IDs like `action_bar_inbox_button`, `direct_tab`, `tab_direct`, `inbox`.
   - Worse: `findByLabel()` stops at the first matching node even if it's a post's "Send message" or a reel/comment button instead of the top bar / bottom navigation bar!
3. **Phase 1 & Phase 2 race / search box confusion**:
   - In Instagram's Direct inbox, tapping the "Search" bar (which is often a non-editable `TextView` or `Button` labeled `"Search"` / `"Ask Meta AI or Search"`!) is required BEFORE the real `EditText` appears! Currently `phase == 1` only calls `typeInto(IG_PKG, "search", name)` which fails if the search bar hasn't been tapped into edit mode yet!
   - In `phase == 2`, `clickResultNamed(IG_PKG, name)` searches the ENTIRE tree with `findByLabel()`, which can match a non-row header, "Search for <name>", Meta AI suggestion, or the search query itself instead of a clickable user/thread row below the search box!
4. **Phase 3 (`ACTION_SET_TEXT` & Send button) fragility**:
   - `hasEdit(IG_PKG, "message")` fails if the chat input hint is in Hindi (`"मैसेज लिखें..."`) or localized (`"Write a message..."`, `"Message..."`).
   - Some Instagram builds ignore `ACTION_SET_TEXT` unless focused/clicked first, or need a Clipboard (`ClipboardManager`) + `ACTION_PASTE` fallback when `ACTION_SET_TEXT` returns `false` or leaves the field empty!
   - Send button detection only checks `"send"` and `"भेजें"`, missing view ID `row_thread_composer_button_send` / `"send message"`.
5. **Vague error message**:
   - On timeout, `sendInstagramDmStatic` always says `"Instagram me message bhejna ho nahi paya"` without telling the user *which* step failed (Instagram open, Inbox/Messages tab, Search box, Contact row not found, Message input box, or Send button).

**Fix Architecture:**
- Hide Mini overlay during DM execution and re-show via `JarvisInteractionService.triggerFollowUp(...)` with the exact result/failure reason.
- **Phase 0 (Open Inbox)**: Detect already-in-inbox (`hasEdit("search")` or `"notes"`/`"messages"` header + search bar); otherwise click Messages/Direct button prioritizing bottom navigation bar (`y > 82%`) and top action bar (`y < 15%`) by viewId (`direct_tab`, `action_bar_inbox_button`, `tab_direct`, `inbox`) and multi-language labels (EN + HI + `"chats"`, `"direct"`, `"unread"`).
- **Phase 1 (Focus & Type in Search)**: If an `EditText` is visible, type `name` (with `ACTION_SET_TEXT` + clipboard `ACTION_PASTE` fallback); if not yet an `EditText`, click the Inbox search bar (`"search"`, `"ask meta ai"`, `"खोजें"`, viewId `search_edit_text` / `search_row`) first so it becomes editable!
- **Phase 2 (Pick Contact Row, NOT Search Box)**: Search only rows positioned strictly **below** the search `EditText` (`r.top >= searchBottom`), skipping `"search for ..."`, `"meta ai"`, `"see all"`, and `EditText` nodes; support fuzzy edit-distance match on contact name (e.g. `"riya"` matching `"Riya Sharma"` or slight STT typo `"ria"`).
- **Phase 3 (Type Message & Send)**: Locate composer `EditText` at the bottom of the screen (`y > 55%` or hint containing `message`/`मैसेज`/`write`/`लिखें`, or viewId `row_thread_composer_edittext`); use `ACTION_SET_TEXT` with `ACTION_PASTE` fallback; verify text entered; click Send by viewId (`row_thread_composer_button_send`) or label (`send`, `भेजें`, `send message`) or bottom-right button beside composer.
- **Precise Hinglish failure reporting** per phase (0–3).

---

### Bug C: Android 13+ "Restricted Setting" Accessibility Guidance & Status Visibility

**Root Causes Identified:**
1. On Android 13+ (API 33+), sideloaded APKs have Accessibility greyed out with "Restricted setting" until the user opens App Info -> 3-dot menu -> "Allow restricted settings" -> then returns to Settings -> Accessibility -> Jarvis.
2. Currently `JarvisSessionService.askAccessibility()` shows only ONE action button (`App info kholo`) on API 33+, leaving no quick button to jump directly to Accessibility settings once restricted settings are already allowed, and `onShow()` gives no subtle visual indicator when Accessibility is disconnected.
3. `status` command says `"Accessibility band hai ya Android ne roka hua hai"` without mentioning the Android 13+ Restricted Settings fix steps or SDK level.

**Fix:**
- In `JarvisSessionService`:
  - Show a clear non-intrusive status hint in the popup (`statusLabel` / chip when idle or when Accessibility-dependent action is requested) when Accessibility is OFF.
  - In `askAccessibility()`, on API 33+, provide clear numbered Hinglish guidance AND two quick action chips/buttons: **Step 1: App Info (Allow restricted settings)** and **Step 2: Accessibility (Jarvis ON)** so the user can do both steps seamlessly.
  - In `"status"` / `"debug"`, explicitly report `Accessibility: OFF (Android 13+ Restricted setting ho sakta hai — App info -> 3 dots -> Allow restricted settings -> Accessibility -> Jarvis ON)` when disconnected, and `Accessibility: ON` + foreground package + window readable + detected video rows when connected.
- Keep `JarvisPhonePlugin.status()` returning `accessibility`, `restrictedLikely`, `sdk`, `buildTag`, `foregroundPkg`, `targetReadable`, `videoRows`, `diagnose`.

---

### Bug D: Speech Recognition Quality for Hinglish ("pal pal" -> "ple", "debug" -> "dibag")

**Root Causes Identified:**
1. `EXTRA_MAX_RESULTS` is only `3`, and `handleVoiceCommand` only runs `low` (top-1 result `matches.get(0)`) against almost EVERY command! `normMatches` is ONLY used for `findMusicAppAcrossMatches`! So if n-best candidate #2 or #3 is `"debug"` or `"status"` or `"pal pal"` while #1 is `"dibag"` or `"ple"`, Mini completely ignores candidates #2–#5!
2. `buildRecognizerTargets()` currently puts on-device recognizers at Tier 4/5 and sets `useLang = onDevice ? "en-IN" : micLang` without setting `EXTRA_PREFER_OFFLINE` when appropriate or checking Indian English / Hindi model hints (`en-IN` / `hi-IN`). Note: For Hinglish, Google's online `hi-IN`/`en-IN` models generally have far better Hindi vocabulary than small offline packs, while preferring offline fallback cleanly when network fails — and requesting `EXTRA_MAX_RESULTS = 5` + `EXTRA_CONFIDENCE_SCORES` lets us inspect all n-best hypotheses and confidence scores!
3. Zero fuzzy matching (Levenshtein edit distance) for:
   - Command keywords (`debug` <-> `dibag`/`debag`, `status` <-> `stetas`, `instagram` <-> `instgram`)
   - App names in `JarvisPhonePlugin.findBestApp()` (currently only exact/startsWith/contains, so `"instgram"` or `"watsp"` or `"spotfy"` fails if not hardcoded!)
   - Music app names & contact names in Instagram DM (`clickResultNamed`).
4. No low-confidence handling: when STT confidence score is very low (`< 0.45`) and the utterance doesn't clearly match a command (or is an ambiguous short fragment), Mini jumps straight to `"Samajh nahi aaya"` or wrong action instead of asking a light Hinglish confirmation (`"Kya aapne '...' kaha? Haan ya nahi"`).

**Fix:**
- Increase `EXTRA_MAX_RESULTS` to `5`, read `SpeechRecognizer.CONFIDENCE_SCORES` from `results` Bundle.
- Add `levenshtein(a, b)` + `fuzzyKeywordMatch(...)` helper in `JarvisSessionService` and `JarvisPhonePlugin`.
- Add `pickBestCommandCandidate(matches, scores)`: scans all n-best normalized candidates (preferring any candidate that matches a known high-priority command like `status`/`debug`/`diagnose`/`help`/app/music/DM/controls before defaulting to candidate 0).
- Add common Hinglish phonetic normalizations (`dibag`/`debag`/`d bug` -> `debug`, `stetas`/`statas` -> `status`, `dayagnos` -> `diagnose`, etc.) + edit-distance matching for app names (`findBestApp` with normalized Levenshtein <= 2) and contact names in `clickResultNamed`.
- Add light confirmation state (`CONV_CONFIRM_HEARD`) when top confidence is low (`> 0f && < 0.45f`) and no strong exact command matched.

---

### Bug E: Music Playing While Listening Disturbs Mic / Music Left Paused

**Root Causes Identified:**
1. **`onShow()` does not pause active music before listening**: It requests `AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK`, then calls `abandonAudioFocus()` right before `startListening()`, restoring music to 100% volume right when the mic opens!
2. **`askNext()` pauses music too early / races with TTS & buffering**: If YouTube just started buffering, `isMusicActive()` is `false` during `askNext()` (so it doesn't pause), and then audio starts blasting 500ms later during `startListening()`.
3. **Multiple exit/error paths leak `pausedForListen = true` (leaving music permanently paused!)**:
   - `onError()` only calls `resumeIfPaused()` for `ERROR_NO_MATCH` and `ERROR_SPEECH_TIMEOUT`, NOT for `ERROR_NETWORK`, `ERROR_AUDIO`, `ERROR_CLIENT`, `ERROR_INSUFFICIENT_PERMISSIONS`, or when `activeTargets` is exhausted (`targetIndex >= activeTargets.size()`).
   - `onResults()` with empty matches (line 1022) forgets `resumeIfPaused()`.
   - `onOrbTapped()` when stopping listening (line 522) forgets `resumeIfPaused()`.
   - Step 1 dismiss (`bye`/`band karo`/`cancel`) runs BEFORE Step 1D (`CONV_ASK_NEXT`), so music stays paused until `onHide()` runs after TTS finishes.
   - If the user says `"pause"` or `"good night"` or plays a *new* song in response to `"Aur kuch karna hai?"`, line 1185 blindly sends `KEYCODE_MEDIA_PLAY` BEFORE running the new command — causing a brief audio burst or breaking `"pause"`!

**Fix:**
- Introduce clean helper `pauseMusicForListening()` (called right before `startListening()` if `audioManager.isMusicActive()` and not currently speaking TTS, using `AUDIOFOCUS_GAIN_TRANSIENT_EXCLUSIVE` + `KEYCODE_MEDIA_PAUSE` and setting `pausedForListen = true`).
- Guarantee `resumeIfPaused()` is called on ALL non-playing exit paths:
  - `onHide()`, `onDestroy()`
  - Every `onError()` terminal branch & `startListening()` failure branch
  - Empty `onResults()`
  - `onOrbTapped()` stop-listening
  - Step 1 dismiss & Step 1D `"nahi"/"bas"`
  - `replyAndStay()` / `replyAndDismiss()` when command is NOT pausing/stopping/starting new music
- When user explicitly asks to pause/stop music (`pause`/`roko`/`good night`) or starts a NEW song (`executeMusicPlay` / `pickMedia`), clear `pausedForListen = false` WITHOUT sending a spurious `KEYCODE_MEDIA_PLAY`!

---

### Bug F: In-App Web Chat ("Mini se kuch bhi bolo") Doesn't Understand `"debug"` / `"status"`

**Root Causes Identified:**
1. `assistant-ui.js` `send()` (line 361) only intercepts `mic test`. Everything else goes to `AssistantBrain.reply()`.
2. `assistant-brain.js` has no intent for bare `"debug"`, `"status"`, `"diagnose"`, `"build"`, `"build tag"`, or `"check karo"`, so it hits `unknown()` and replies with casual smalltalk (`"Haan Boss?"` / `"Bolo na 😌"` / `"Aur kuch? 💖"`).
3. `JarvisPhonePlugin.status()` only returns `{native, accessibility, ttsReady, assistantReady, micGranted, sdk}` — missing `buildTag`, `foregroundPkg`, `targetReadable`, `videoRows`, `diagnose`, `restrictedLikely`.

**Fix:**
- Enrich `JarvisPhonePlugin.status()` to return full native diagnostics (`buildTag`, `accessibility`, `restrictedLikely`, `ttsReady`, `assistantReady`, `micGranted`, `sdk`, `foregroundPkg`, `targetReadable`, `videoRows`, `diagnose`).
- Keep `jarvis-phone.js` synced with `status()` and a fallback `BUILD_TAG`.
- In `assistant-ui.js` (and helper module tested with Node unit tests), intercept safe diagnostic/meta commands (`status`, `debug`, `diagnose`, `build`, `build tag`, `version`, `check karo`, `voice help`, `phone help`) before `AssistantBrain.reply()`:
  - When native (`JarvisPhone.isNative()`), call `JarvisPhone.status()` and display a clear Hinglish diagnostic bubble (build tag, Accessibility ON/OFF + Android 13+ steps if OFF, Mic permission, TTS, Assistant service, foreground app, window readable, detected video rows).
  - When in browser mode, display web build tag + browser/mic/native-APK info cleanly without breaking any existing `AssistantBrain` intents or `assistant-brain.test.cjs` tests!

---

### Bug G: Observability (`Log.d("MiniVoice", ...)` + Complete `"status"` Report)

**Root Causes Identified:**
- Zero `Log.d("MiniVoice", ...)` calls exist across `JarvisAccessibilityService.java`, `JarvisPhonePlugin.java`, `JarvisSessionService.java`, and `JarvisInteractionService.java`, making on-device adb logcat debugging impossible.
- `JarvisAccessibilityService.diagnose()` doesn't report Accessibility disconnected state cleanly or detailed window list summary when root is unreadable.

**Fix:**
- Add structured `Log.d("MiniVoice", ...)` logs at every step of:
  - Music launch, overlay hide/re-show, `rootForPackage`, each row-detection layer, click/tap execution, verify step.
  - Instagram DM phases 0–3, label/viewId clicks, search typing/paste fallback, contact row filtering, composer input, Send button.
  - STT recognizer selection, n-best candidates, confidence scores, pause/resume audio state.
- Enhance `"status"` voice command & `diagnose()` to ALWAYS report:
  1. `BUILD_TAG`
  2. Accessibility connected (`ON` vs `OFF` + Android 13+ hint)
  3. Current foreground package (`lastExternalPkg` / `currentMediaPkg`)
  4. Whether target window is readable (`screen padh raha hai` vs `screen padh nahi pa raha` + window count)
  5. Number of detected video rows (`video rows: N`)

---

## Step 4: Overlay Strategy Decision & 6-Layer Video Playback Pipeline (`mini-build-2026-12-11-l`)

### 1. Chosen Overlay Strategy: **Hide-Before-Automate + Re-Open via `VoiceInteractionService.showSession()`**

We evaluated two possible strategies for interacting with YouTube / Vanced / ReVanced / YouTube Music while Mini's `VoiceInteractionSession` is active:

| Option | Pros | Cons / Risks on Android 12–15 |
| --- | --- | --- |
| **Option A (Chosen)**: Call `hide()` before automation (`keepSpeakingOnHide = true`), execute detection/click/1.5s verify on the unobstructed target window, then re-open Mini via `VoiceInteractionService.showSession(bundle, SHOW_WITH_ASSIST)` (`"Chala diya. Aur kuch karna hai?"` or `CONV_PICK_RESULT`) | 100% unobstructed target window; `isVisibleToUser()` is accurate for every feed/search row; `dispatchGesture()` taps NEVER collide with Mini's scrim/bottom-sheet; YouTube does not pause/dim or block touches (`FLAG_WINDOW_IS_OBSCURED`); works identically on MIUI/HyperOS, OneUI, ColorOS, and Pixel Android 12–15 | Brief ~260ms visual dismissal while clicking, then Mini cleanly slides back up with follow-up prompt |
| **Option B (Rejected)**: Make the `VoiceInteractionSession` window `FLAG_NOT_FOCUSABLE \| FLAG_NOT_TOUCH_MODAL` | Sheet stays on screen | On Android 12+ (`HIDE_NON_SYSTEM_OVERLAY_WINDOWS` / untrusted-touch protection), any visible overlay covering the bottom 30–40% still marks lower video cards as `isVisibleToUser() == false` or partially obscures row bounds; `dispatchGesture()` over the bottom sheet still hits Mini's own views; and removing focus breaks soft-back handling and scrim tap-to-dismiss |

**Decision**: **Option A (Hide-Before-Automate + `VoiceInteractionService.showSession()`)** is the single authoritative overlay strategy for `pickMedia()`, `executeMusicPlay()`, DM automation, in-app search, and `"options batao"` (when the immediate `getWindows()` read returns empty due to occlusion).

### 2. Six-Layer Visible-Video Detection, Clicking & Verification Pipeline
- **Layer (a) Window Root (`rootForPackage`)**: Scans `getWindows()`, skips Jarvis's own package, scores `TYPE_APPLICATION` + child count + screen area, and supports YouTube family packages (`com.google.android.youtube`, Vanced, ReVanced, RVX, YouTube Music `com.google.android.apps.youtube.music`) plus home-feed detection via live `detectForegroundPackage()`.
- **Layer (b) Semantic Content Descriptions (`collectRows`)**: Matches cards whose `contentDescription` / child snippet contains `video`, `views`, `ago`, `lakh`, `crore`, `minutes`, `play`, Hindi equivalents, or `MM:SS` duration. Short UI chrome (`search`, `create`, `account`, etc.) is filtered only when lacking rich video metadata (`< 40` chars), so real video titles containing `"create"` or `"search"` are never wrongly dropped.
- **Layer (c) Geometry + Thumbnail Heuristic (`collectStructuralRows` + `hasThumbnailSizedChild`)**: Runs whenever Layer (b) finds fewer than 6 rows (crucial for YouTube Home Feed, Vanced/ReVanced RecyclerView cards, and YouTube Music rows). Finds large clickable/container cards (`width > 55%`, `height 7%–62%`) containing a thumbnail-sized child (`ImageView` / wide `16:9` preview or square YT Music cover art), deduplicated by vertical overlap.
- **Ad / Sponsored Skip (`isAdOrSponsoredText` + `isNodeAdCard`)**: Inspects the row, its descendants, its parent description, and sibling badges to strictly skip any row containing `Sponsored`, `Ad`/`Ads`, `Visit advertiser`, `Shop`, `Learn more`, `Install`, `Sign up`, `Promoted`, `Advertisement`, `प्रायोजित`, or `विज्ञापन`.
- **Layer (d) & (e) Click + Gesture Tap (`clickNthMediaWithStrategy`)**:
  - Primary attempt: **Layer (d)** `ACTION_CLICK` on the row or its nearest clickable ancestor, falling back immediately to **Layer (e)** `dispatchGesture` tap at the row centre if no clickable node exists.
  - Retry attempt (when Layer (f) detects player did not open): flips strategy (`preferGesture = true` -> taps thumbnail/row centre via `dispatchGesture` / `tapRowBounds`, or `ACTION_CLICK` if attempt 1 used gesture).
- **Layer (f) 1.5 s Verification & Single Retry (`verifyPlayerOpened`)**: Captures `mediaScreenSignature(pkg)` before clicking, waits `1500 ms`, checks `AudioManager.isMusicActive()`, player controls (`SeekBar`, `time_bar`, `seek_bar`, `scrubber`, `minimize`, `collapse`, `player_view`, `player_page`), and screen signature change. Retries ONCE with the alternate strategy on failure, logs every step under `Log.d("MiniVoice", ...)`, updates `MiniContext` on success, and re-opens Mini via `JarvisInteractionService.triggerFollowUp(...)`.
- **Positions & `"options batao"`**: Supports `pehla`, `dusra`, `teesra`, `chautha`, `paanchva`, `last`, `upar wala`, `neeche wala`, and `"jo screen par dikh raha hai"` (`resolveScreenVisibleIndex` -> first fully visible non-ad row strictly below the previous pick). `"options batao"` reads up to 4 non-ad titles (hiding overlay to read unobstructed if needed) and enters `CONV_PICK_RESULT` listening for `pehla`/`dusra`/`teesra`/`chautha`.

