# Jarvis / Mini — Voice Command & Conversation State Inventory

> Generated before code fixes (Phase 1 baseline) from `JarvisSessionService.java` (`BUILD_TAG = "mini-build-2026-12-11-e"`).
> Purpose: guarantee zero feature/command regression across all bugfix phases.

## Baseline Java File Line Counts (Pre-Fix)

| File | Lines |
| --- | ---: |
| `JarvisSessionService.java` | 3022 |
| `JarvisPhonePlugin.java` | 1708 |
| `JarvisAccessibilityService.java` | 495 |
| `MainActivity.java` | 65 |
| `JarvisInteractionService.java` | 53 |
| `JarvisRecognitionService.java` | 29 |
| **Total** | **5372** |

---

## Conversation States (`CONV_*`)

| Constant | Value | Meaning / Prompt | Entry Point |
| --- | :---: | --- | --- |
| `CONV_NONE` | `0` | Idle / fresh command | `resetConversation()` |
| `CONV_ASK_MUSIC_APP` | `1` | Waiting for user to choose an installed music app ("Kaunse app par chalau?") | Step 8 Case C (multiple music apps installed) |
| `CONV_ASK_MUSIC_SONG` | `2` | Waiting for song/singer/mood name ("Kaunsa gaana chalau?") | `askWhichSongForApp()` |
| `CONV_ASK_DM_TARGET` | `3` | Waiting for Instagram recipient name ("Kisko message karna hai?") | `askDmTarget()` (after opening Instagram) |
| `CONV_ASK_DM_TEXT` | `4` | Waiting for Instagram DM message body ("... ko kya likhna hai?") | `startDmFlow()` when text is null/empty |
| `CONV_ASK_NEXT` | `5` | Follow-up loop ("Aur kuch karna hai?") | `askNext()` (after music/DM/in-app search/pickMedia) |
| `CONV_CONFIRM_DM` | `6` | Confirm sending DM ("... ko ... bhej doon? Haan ya nahi") | `confirmDm()` |
| `CONV_CONFIRM_SEARCH` | `7` | Fallback confirmation ("Google par search karun? Haan ya nahi") | Step 14 (unknown multi-word command) |
| `CONV_PICK_RESULT` | `8` | Waiting for ordinal after listing options ("Kaunsa chalau?") | Step 4C (`options batao`) |

---

## `handleVoiceCommand` Complete Step Inventory

| Step | Line | Condition / Regex | Action |
| --- | ---: | --- | --- |
| **Pre** | 1145-1159 | `devaToRoman(spokenRaw)` + `normalizeSpeech(roman)` + `normMatches` from `allMatches` | Transliterates Devanagari to Roman Hinglish, strips wake-word prefixes (`hey/ok/hi/hello/oye/suno mini/jarvis`), builds normalized candidate list. |
| **1** | 1164 | `^(bye\|band karo\|band kar\|close\|cancel\|chhodo\|chodo\|rehne do\|rahne do\|kuch nahi\|nothing\|exit\|hato\|niklo).*` | Exits any multi-turn state (`resetConversation()`), replies "Theek hai ..., phir milte hain", dismisses overlay. |
| **1B** | 1171 | `convState == CONV_ASK_MUSIC_APP` | `handleMusicAppSelectionReply(low, normMatches)`: matches music app name or ordinal (`pehla/doosra/teesra/chautha/kuch bhi`), else re-prompts with chips. |
| **1C** | 1177 | `convState == CONV_ASK_MUSIC_SONG` | `handleMusicSongSelectionReply(low, spokenRaw)`: extracts song/singer query or curated auto-pick song and calls `executeMusicPlay()`. |
| **1D** | 1183 | `convState == CONV_ASK_NEXT` | Resets conversation, resumes paused music. If `low.isEmpty()` or `^(nahi\|nahin\|nhi\|no\|nope\|bas\|bas\s*itna\|thanks?\|thank\s*you\|shukriya\|dhanyawad\|ho\s*gaya\|theek\s*hai\|ok\|okay)\b.*` -> dismisses; otherwise falls through to execute the new command. |
| **1E** | 1193 | `convState == CONV_ASK_DM_TARGET` | If `^(nahi\|nahin\|nhi\|no\|koi\s*nahi\|kisi\s*ko\s*nahi)\b.*` -> dismiss; else `tryDirectDm(low)` or `cleanDmName(low)` -> `startDmFlow(nm, null)`. |
| **1F** | 1211 | `convState == CONV_ASK_DM_TEXT` | `cleanDmText(spokenRaw)` -> if non-empty, `confirmDm(pendingDmName, txt)`; else re-asks "Kya likhna hai?". |
| **1F2** | 1222 | `convState == CONV_CONFIRM_DM` | Yes regex `^(haan\|han\|haa\|ha\|yes\|yep\|ok\|okay\|theek\|thik\|sahi\|bhej\|bhejo\|bhej\s*do\|kar\s*do\|karo\|send)\b.*` -> `executeInstagramDm()`; No regex `^(nahi\|nahin\|nhi\|no\|nope\|ruko\|cancel\|mat)\b.*` -> cancel & dismiss; else re-prompts. |
| **1F3** | 1237 | `convState == CONV_CONFIRM_SEARCH` | Yes regex `^(haan\|han\|haa\|ha\|yes\|yep\|ok\|okay\|kar\s*do\|karo\|theek\|thik\|search)\b.*` -> opens Google search for `pendingSearch`; No regex `^(nahi\|nahin\|nhi\|no\|nope\|rehne\|rahne\|cancel)\b.*` -> dismiss; else falls through as new command. |
| **1F4** | 1264 | `convState == CONV_PICK_RESULT` | If `ordinalIndex(low) != -1` -> `pickMedia(pi)`; if No regex `^(nahi\|nahin\|nhi\|no\|cancel\|rehne\|rahne)\b.*` -> dismiss; else falls through as new command. |
| **1G** | 1279 | `tryDirectDm(low)`: `.*\bko\b.*\b(message\|massage\|msage\|msg\|sms\|dm\|text\|bhej\w*\|vaj\|likh\w*)\b.*` | Rejects WhatsApp/Telegram/SMS with polite note; parses `<name> ko [<text>] <verb>` -> `startDmFlow(name, textOrNull)`. |
| **2** | 1282 | `.*\b(study\s*game\|mini\s*chat\|full\s*app\|poora\s*app\|pura\s*app\|jarvis\s*app)\b.*` | Opens full Study Game / Mini Chat (`openFullMiniChat()`). |
| **3** | 1293 | `.*\b(torch\|tourch\|torcha\|flashlight\|flash\s*light\|flash)\b.*` (off: `.*\b(off\|band\|bnd\|bujha\|stop\|close)\b.*`) | Toggles camera flashlight via `JarvisPhonePlugin.setTorchStatic()`. |
| **4** | 1305 | `.*\b(volume\|volyum\|awaaz\|awaz\|aawaz\|sound)\b.*` (mute/max/down/up sub-regexes) | Adjusts `STREAM_MUSIC` volume via `JarvisPhonePlugin.adjustVolumeStatic()`. |
| **4B** | 1325 | `lowN = numWords(low)`: `.*\d+\s*(minute\|min\|mint\|ghanta\|ghante\|hour)\s*(baad\|bad\|ke\s*baad)\b.*\b(band\|pause\|stop\|bandh)\b.*` | Schedules delayed `dispatchMediaStatic(appCtx, "pause")` sleep timer. |
| **4C** | 1342 | When `lastMusicApp != null \|\| !lastExternalPkg.isEmpty()`: (a) `.*\b(options\|option\|vikalp\|results\|result)\s*(batao\|bolo\|dikhao\|suna\|sunao)\b.*` or `^(kya\s*kya\s*mila\|list\s*batao\|konse\s*gaane\s*hain)$`; (b) `ordinalIndex(low)` (`pehla/dusra/teesra/chautha/paanchva/upar wala/neeche wala/agla result`); (c) `^(play\|chalao\|chalu\|chala\s*do\|chala)(\s*(karo\|kar\|kar\s*do\|do\|krdo))?$` | Reads top 4 media titles (`CONV_PICK_RESULT`) or clicks the requested media row (`pickMedia(oi)`). |
| **4D** | 1376, 1393 | `^(aage\s*jao\|aage\s*badho\|aage)$` and `^(peeche\s*jao\|piche\s*jao\|peeche)$` | If music is active & `lastMusicApp != null`: next/prev track; else for `aage jao`: scrolls down via Accessibility. |
| **4E** | 1401 | `^(debug\|diagnose\|status\|check\s*karo\|kya\s*problem\|kya\s*dikh\s*raha)$` | Speaks & shows `BUILD_TAG` + Accessibility diagnosis (`diagnose()`). |
| **4F** | 1415-1416 | `^(?:yahan\|yaha\|isme\|ismein\|andar)\s+search\s+(?:karo\s+)?(.+)$` or `^(?:yahan\|yaha\|isme\|ismein\|andar)\s+(.+?)\s+(?:search\|dhundo\|khojo)(?:\s+(?:karo\|kar))?$` | Runs in-app search in `currentMediaPkg()` via `JarvisPhonePlugin.searchInAppStatic()`. |
| **5** | 1445-1461 | Next (`next\|agla\|aage\|skip` + media word, or `^(next\|agla\s+gaana\|agla\s+song)$`), Prev (`previous\|prev\|pichla\|peeche` + media word), Pause/Resume (`pause\|roko\|ruko\|resume\|play\s*pause`) | Dispatches media key events (`next`, `prev`, `toggle`) via `JarvisPhonePlugin.dispatchMediaStatic()`. |
| **6** | 1464-1544 | Lock (`screen\s*(band\|off\|lock)\|phone\s*lock\|lock\s*(kar\|karo\|screen)`), Back (`^(back\|back\s+jao\|back\s+karo\|peeche\s+jao\|piche\s+jao\|wapas\s+jao)$`), Home (`home\s*(screen\|jao\|button\|par\|pe)\|ghar\s*screen`), Recents (`recent\|recents`), Scroll (`scroll\|swipe`, up: `up\|upar\|oopar\|ooper`) | Global Accessibility actions (`lockScreen`, `goBack`, `goHome`, `showRecents`, `scroll`). |
| **5F** | 1547 | `.*\b(mausam\|weather\|barish)\b.*` | Opens Google weather search (with optional `<city> ka mausam`). |
| **5G** | 1571-1573 | `^(.+?)\s+(?:ka\|ki\|ke)\s+(?:rasta\|route)...`, `^(?:navigate\|navigation)\s+(?:to\s+)?(.+)$`, `^(.+?)\s+(?:navigate\|navigation)...` | Launches Google Maps navigation (`google.navigation:q=...` with web Maps fallback). |
| **5H** | 1604, 1615, 1619 | Joke (`joke\|chutkula\|chutkule\|hasao`), Coin (`sikka\s*uchalo\|coin\s*flip\|toss\|heads\s*or\s*tails\|sikka`), Dice (`dice\|pasa\|pase\|ludo\s*roll`) | Tells Hinglish joke, flips coin (Heads/Tails), or rolls 1-6 die. |
| **5I** | 1627, 1643, 1656 | Save note (`^(yaad\s*rakho\|yaad\s*rakhna\|note\s*karo\|note\s*kar\s*lo)\b.*`), Read notes (`kya\s*yaad\s*rakha\|notes\s*sunao\|mere\s*notes\|yaad\s*dilao\|notes\s*batao`), Clear notes (`notes\s*(delete\|clear\|hatao\|mita)\|sab\s*notes\s*(hatao\|mita\|delete)`) | Stores/reads/clears local `SharedPreferences("mini_notes")` notes (max 20 kept, last 3 read). |
| **5J** | 1665 | `(\d{1,3})\s*(?:ka\|ki\|ke)\s*(?:table\|pahada)\|table\s*(?:of\s*)?(\d{1,3})` on `numWords(low)` | Recites multiplication table 1..10 in Hindi ("N guna i barabar ..."). |
| **5K** | 1679 | `(\d+(?:\.\d+)?)\s*(?:percent\|pratishat\|prtishat)\s*(?:of\|ka\|ki)\s*(\d+(?:\.\d+)?)` | Computes percentage calculation and speaks result. |
| **5L** | 1689 | `.*\b(pomodoro\|padhai\s*(timer\|shuru)\|study\s*(timer\|mode))\b.*` | Sets 25-minute `AlarmClock.ACTION_SET_TIMER` ("Padhai ka time khatam, 5 minute break lo"). |
| **5M** | 1706 | `^(.+?)\s+(?:ko\s+)?(english\|hindi\|angrezi)\s+(?:me\|mein)\s+(?:bolo\|batao\|translate\s*karo\|kya\s*hota\s*hai)$` | Opens Google Translate (`sl=auto&tl=hi/en`). |
| **5B** | 1728 | `.*\b(dobara\s*bol\|phir\s*se\s*bol\|repeat\|kya\s*bola\|ek\s*baar\s*aur\s*bol)\w*\b.*` && `!lastSpoken.isEmpty()` | Repeats `lastSpoken`. |
| **5C** | 1734 | `.*\b(kya\s*kya\s*kar\|kya\s*kar\s*sak\|help\|madad\|features\|kya\s*aata\|kaam\s*kya)\b.*` | Lists Mini's voice features in Hinglish. |
| **5D** | 1743 | `(\d+(?:\.\d+)?)\s*(plus\|jod\|add\|\+\|minus\|ghata\|ghatao\|guna\|into\|multiply\|times\|bhag\|divide\|divided\s*by)\s*(\d+(?:\.\d+)?)` on `numWords(low)` | Performs arithmetic (+, -, *, /) with divide-by-zero protection. |
| **5E** | 1767-1769 | Settings keywords (`wifi\|bluetooth\|location\|gps\|hotspot\|display\|brightness\|sound\|accessibility`) + action verbs, excluding media words | Opens matching Android Settings screen (`ACTION_WIFI_SETTINGS`, etc.). |
| **6B** | 1795 | `.*\b(screenshot\|screen\s*shot\|skrinshot)\b.*` | Takes screenshot via `JarvisAccessibilityService.takeScreenshot()` (Android 9+). |
| **6C** | 1812 | `.*\b(timer\|alarm)\b.*` -> `handleTimerOrAlarm(low)` | Sets Android Clock timer (sec/min/hr with Hindi numbers) or alarm (`HH[:MM]` with AM/PM/subah/shaam/raat). |
| **7** | 1815 | `\b(?:call\|dial\|phone)\b.*?(\+?\d[\d\s]{5,14})\|(\+?\d[\d\s]{5,14}).*?\b(?:call\|dial)\b` | Opens dialer (`ACTION_DIAL`, `tel:...`). |
| **8** | 1835-1919 | `hasSongWord` (`gaana\|gana\|gane\|gaane\|song\|songs\|music\|bhajan\|geet\|sangeet\|track`) or `hasYoutubeWord` (`youtube\|you\s*tube\|yt\|utube\|yutyub\|vanced\|vanished\|revanced\|rvx`) | Smart music flow: detects installed music apps, resolves singer/song/curated auto-pick, plays immediately (Case A), asks song or opens app (Case B), or shows app selection chips (Case C). |
| **9** | 1922-1923 | `.*\b(google\s*(par\|pe\|me\|mein)?\s*search\|search\s*(karo\|kar\|on\s*google))\b.*` or `startsWith("search ")` | Opens Google search in browser. |
| **10** | 1947, 1953, 1958 | Time (`time\|samay\|baje\|baj\s*rahe\|waqt\|vakt`), Date (`date\|tarikh\|tareekh\|kaun\s*sa\s*din\|today`), Battery (`battery\|baitri\|charge\|charging`) | Speaks current time, date, or battery percentage offline. |
| **11** | 1969 | `extractAppName(low)` (explicit open verb or known app name list) | Launches app via `JarvisPhonePlugin.openAppStatic()`; if Instagram, transitions to `askDmTarget()`. |
| **12** | 1997-2021 | Small talk: Hello/Hi/Mini, Kaise ho, Good morning, Good night (also pauses media), Thanks, Kaun ho | Friendly Hinglish voice reply. |
| **13** | 2024 | `low.split("\\s+").length <= 3` -> `openAppStatic(ctx, low)` | Direct fallback app launch (if Instagram -> `askDmTarget()`). |
| **14** | 2193-2199 | Fallback for unrecognized speech (`>= 2` words -> `CONV_CONFIRM_SEARCH`; `< 2` words -> "Samajh nahi aaya...") | Offers Google search confirmation or prompts user to repeat (now includes `BUILD_TAG` in both cases). |

---

## Post-Fix Verification (`BUILD_TAG = "mini-build-2026-12-11-h"`)

### Java File Line Count Comparison (Pre-Fix vs Post-Fix)

| File | Pre-Fix Lines | Post-Fix (`-h`) Lines | Delta |
| --- | ---: | ---: | ---: |
| `JarvisSessionService.java` | 3022 | 4039 | +1017 |
| `JarvisPhonePlugin.java` | 1708 | 2411 | +703 |
| `JarvisAccessibilityService.java` | 495 | 1775 | +1280 |
| `MiniNlu.java` *(new)* | 0 | 663 | +663 |
| `MainActivity.java` | 65 | 64 | -1 (trailing blank) |
| `JarvisInteractionService.java` | 53 | 96 | +43 |
| `JarvisRecognitionService.java` | 29 | 28 | -1 (trailing blank) |
| **Total** | **5372** | **9076** | **+3704** |

### Additions in `-h` (Zero Features Removed)
- **Accessibility Reliability (`AccessState` Enum + Bind Retry + Auto-Recovery + Setup Wizard)**:
  - `JarvisAccessibilityService`: `instance = this` is now the VERY FIRST line of `onServiceConnected()` with `try/catch (Throwable)` around all setup code; `android:isAccessibilityTool="true"` added in `jarvis_accessibility.xml`.
  - Explicit `AccessState` enum (`CONNECTED`, `ENABLED_BUT_NOT_CONNECTED`, `DISABLED_OR_RESTRICTED`) used across `JarvisAccessibilityService`, `JarvisPhonePlugin`, `JarvisSessionService`, `jarvis-phone.js`, and `assistant-ui.js`.
  - ~3s startup bind retry (`scheduleAccessBindRetry`) when `ENABLED_BUT_NOT_CONNECTED` + optional safe `WRITE_SECURE_SETTINGS` auto-recovery (never crashes if ungranted; ADB grant documented in `docs/SETUP.md`).
  - **First-Run Setup Wizard** (`#miniWiz` in `assistant-ui.js`) with live `AccessState` badge, 3-step Restricted Settings guide, 1-tap Settings buttons, repeat-after-APK-install warning, and auto-refresh on return from Settings.
- **Offline Hinglish NLU (`MiniNlu.java` + `mini-nlu.js` + `docs/NLU_EXAMPLES.md`)**:
  - Normalizes Hinglish phonetic variants, strips filler words, runs token-level fuzzy matching with no fixed word-count limit, and classifies `PLAY_VISIBLE_ITEM`, `PLAY_SONG`, `OPEN_APP`, `SEND_MESSAGE`, `SEARCH_IN_APP`, `SCROLL`, `MEDIA_CONTROL`, `STATUS`, `NONE`.
  - Strictly blocks garbled/negated chatter from triggering YouTube song searches or `"<phrase> naam ka app nahi mila"` responses (`MiniNlu.isSafeAppCandidate()`).
  - Verified with **125 Hinglish examples** (`mini-nlu.test.cjs`: 4/4 suites passing).
- **Visible Video Playback + Strict Ad Skipping**:
  - Works on YouTube, Vanced/ReVanced, and YT Music across both Search Results AND Home Feed, skipping Sponsored/Ad cards via both `contentDescription` and child descendant text (`isAdOrSponsoredText()`).
  - Supports `"neeche wala video jo screen par dikh raha hai usko chalao"`, `"pehla/dusra/teesra/aakhri wala chalao"`, `"options batao"`, and fallback center tap if `clickNode` fails.
- **Status Diagnostics & `MiniVoice` Logging**:
  - `"status"` / `"debug"` / `"dibag"` reports `BUILD_TAG`, `AccessState`, `foreground`, `targetReadable`, and `videoRows`; `Log.d("MiniVoice", ...)` added across NLU, music, and DM flows.
- **Confirmed Preserved**: All 9 original `CONV_*` states (`CONV_NONE`..`CONV_PICK_RESULT`), plus `CONV_CONFIRM_HEARD = 9` and `CONV_PICK_SCREEN_ITEM = 10`, and every single pre-fix command step (`1` through `14`) plus full-phone controls remain 100% intact.
- **Web Chat Routing (`jarvis-phone.js` + `assistant-ui.js`)**: Intercepts `status`, `debug`, `diagnose`, `build`, `check karo`, `setup` / `wizard`, and `phone help` (`10/10` unit tests passing in `jarvis-phone.test.cjs`, `4/4` suites / 125 phrases in `mini-nlu.test.cjs`, `173/173` `AssistantBrain` intents passing).

---

## Step 1 Verification (`BUILD_TAG = "mini-build-2026-12-11-i"`)

### Java File Line Count Comparison (`-h` vs `-i`)

| File | `-h` Lines | `-i` Lines | Delta |
| --- | ---: | ---: | ---: |
| `AccessState.java` *(new)* | 0 | 101 | +101 |
| `JarvisSessionService.java` | 4039 | 4074 | +35 |
| `JarvisPhonePlugin.java` | 2411 | 2417 | +6 |
| `JarvisAccessibilityService.java` | 1775 | 1775 | 0 |
| `MiniNlu.java` | 663 | 663 | 0 |
| `JarvisInteractionService.java` | 96 | 96 | 0 |
| `MainActivity.java` | 64 | 64 | 0 |
| `JarvisRecognitionService.java` | 28 | 28 | 0 |
| **Total** | **9076** | **9218** | **+142** |

### Changes in Step 1 (`-i`) — Zero Features Removed
- **Standalone `AccessState.java` Helper**: Added top-level `AccessState` class with `AccessState.State` enum (`CONNECTED`, `ENABLED_BUT_NOT_CONNECTED`, `DISABLED_OR_RESTRICTED`), `ComponentName` + `Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES` matching (`AccessibilityManager` fallback), `detect(Context)`, `isConnected(Context)`, and `messageForState(State)`. Added `AccessState.java` to `.github/workflows/build-apk.yml`.
- **Hardened `JarvisAccessibilityService`**: Kept `instance = this` as the first line of `onServiceConnected()` with `try/catch (Throwable)` logging to `Log.e("MiniVoice", ...)`, cleared `instance` in `onUnbind()` and `onDestroy()`, preserved `canRetrieveWindowContent`, interactive-windows flags, and `android:isAccessibilityTool="true"`. Added live foreground detection (`detectForegroundPackage`, `foregroundRootForStatus`, `countVideoRowsForStatus`) and updated `diagnose()` to always report `AccessState`, `foreground`, `windowReadable`, and `videoRows`.
- **Unified `AccessState` Checks Everywhere**: Replaced raw `instance == null` checks across `JarvisSessionService` (22+ call sites + `askAccessibility`, music play, DM, scroll, screenshot, screen tap, toggles, dialer) and `JarvisPhonePlugin` (`needService`, `status`, `run`, music play, YT Music verify, YouTube, Instagram/WhatsApp DM, in-app search, contact call, quick settings, camera).
- **State-Specific Hinglish UX & ~3s Startup Retry**:
  - `CONNECTED`: no warning.
  - `ENABLED_BUT_NOT_CONNECTED`: ~3s bind retry on session start (`onShow` / `scheduleAccessBindRetry`) before warning with `"Accessibility on dikh rahi hai par connect nahi hui. Jarvis ko ek baar off karke phir on karo"` + Accessibility Settings button.
  - `DISABLED_OR_RESTRICTED`: 3-step guide (`App Info -> three dots -> Allow restricted settings -> Accessibility -> Jarvis ON`), two buttons, plus `"Har naya APK install karne ke baad ye dobara karna padta hai"`.
- **Voice & Web Chat `"status"` Parity**: `"status"` / `"debug"` / `"dibag"` / `"debag"` / `"check karo"` in both native voice session and in-app web chat (`jarvis-phone.js` via `JarvisPhone.status()`) report `buildTag`, `AccessState`, `foreground` package, and (when `CONNECTED`) `windowReadable` + `videoRows`.
- **Confirmed Preserved**: All 11 `CONV_*` states (`CONV_NONE` = 0 through `CONV_PICK_SCREEN_ITEM` = 10) and every voice command step remain 100% intact. No new Android permissions added.

---

## Step 2 Verification (`BUILD_TAG = "mini-build-2026-12-11-j"`)

### Java File Line Count Comparison (`-i` vs `-j`)

| File | `-i` Lines | `-j` Lines | Delta |
| --- | ---: | ---: | ---: |
| `MiniNlu.java` | 663 | 1055 | +392 |
| `JarvisSessionService.java` | 4074 | 4165 | +91 |
| `JarvisPhonePlugin.java` | 2417 | 2329 | -88 (deduplicated `devaToRoman` tables into `MiniNlu.java`) |
| `JarvisAccessibilityService.java` | 1775 | 1775 | 0 |
| `AccessState.java` | 101 | 101 | 0 |
| `JarvisInteractionService.java` | 96 | 96 | 0 |
| `MainActivity.java` | 64 | 64 | 0 |
| `JarvisRecognitionService.java` | 28 | 28 | 0 |
| **Total** | **9218** | **9613** | **+395** |

### Changes in Step 2 (`-j`) — Zero Features Removed
- **Upgraded Pure-Java `MiniNlu.java` (zero Android deps) + JS Mirror `mini-nlu.js`**:
  - `devaToRoman(String)` consolidated into `MiniNlu.java` and reused by `JarvisPhonePlugin.devaToRoman()`.
  - `normalize(String)`: Devanagari -> Roman, lowercase, compound/action canonicalization (`chala do`/`laga do`/`play karo` -> `chalao`, `neeche`/`niche`/`nichay` -> `neeche`, `wala`/`vala`/`waala`/`vaala` -> `wala`, `video`/`vidiyo`/`vedio`/`vidio` -> `video`, `screen`/`skrin`/`scrin` -> `screen`, `upar`/`ooper` -> `upar`, `pehla`/`pahla`/`first` -> `pehla`, `dusra`/`doosra`/`second` -> `dusra`, `teesra`/`third` -> `teesra`, `message`/`msg`/`massage`/`msage` -> `message`, etc.), plus filler removal (`bhai`, `yaar`, `sir`, `jo`, `abhi`, `na`, `toh`, `please`, `mini`).
  - Fuzzy token match via `levenshtein`: edit distance `<= 1` for tokens of length 4–6 and `<= 2` for length `>= 7`, with no word-count limit.
  - `classify(String) -> Intent { type, slots, confidence (0..1), normalized }` supporting all 15 intent types: `PLAY_VISIBLE_ITEM`, `PLAY_SONG`, `OPEN_APP`, `SEND_MESSAGE`, `SEARCH_IN_APP`, `SCROLL`, `MEDIA_CONTROL`, `TIMER_ALARM`, `CALL`, `SETTINGS`, `CALC`, `NOTE`, `SMALL_TALK`, `STATUS`, `UNKNOWN` and structured slots (`position`, `app`, `contact`, `text`, `query`, `number`, `platform`, `direction`, `action`, `setting`).
- **NLU-First Routing in `JarvisSessionService.handleVoiceCommand`**:
  - Step 1G calls `MiniNlu.classify(low)` first and routes `STATUS`, `PLAY_VISIBLE_ITEM`, `SEARCH_IN_APP`, `SCROLL`, `MEDIA_CONTROL`, and `SEND_MESSAGE` directly to the existing handlers (`pickMedia`, `executeInAppSearch`, `executeScrollDirection`, `executeMediaControlAction`, `startDmFlow`).
  - All legacy regex steps (`1` through `14`) remain intact as fallbacks so zero existing commands break.
- **Strict Anti-False-Positive Safety Rules**:
  - Descriptive/negated chatter (e.g., `"bhai yah video hai abhi open hai"`, `"bhai yah video hai abhi open hai nahin hai hit song"`) is blocked by `hasNegationOrConfusion()` and `looksLikeStateStatement()` and NEVER launches a YouTube/music search. Song search only triggers on clear music intent (`PLAY_SONG`) or inside `CONV_ASK_MUSIC_SONG`.
  - `MiniNlu.isSafeAppCandidate()` enforces `<= 3` words and zero sentence verbs/noise in `JarvisSessionService` (Steps 11 & 13) and `JarvisPhonePlugin.openAppStatic()`, preventing `"<phrase> naam ka app nahi mila"` on chatter and routing cleanly to `"Samajh nahi aaya, kya karna hai?"` + Google-search confirmation.
- **Verified Example Corpus (`docs/NLU_EXAMPLES.md` + `mini-nlu.test.cjs`)**:
  - 165 Hinglish example sentences (including misspelled STT outputs and 16 anti-false-positive `UNKNOWN` guards) documented with expected intent + slots and verified by automated tests (`16/16` passing across `mini-nlu.test.cjs` and `jarvis-phone.test.cjs`).
- **Confirmed Preserved**: All 11 `CONV_*` states (`CONV_NONE` = 0 through `CONV_PICK_SCREEN_ITEM` = 10) and every voice command step remain 100% intact. No new Android permissions added.

---

## Step 3 Verification (`BUILD_TAG = "mini-build-2026-12-11-k"`)

### Java File Line Count Comparison (`-j` vs `-k`)

| File | `-j` Lines | `-k` Lines | Delta |
| --- | ---: | ---: | ---: |
| `MiniContext.java` *(new)* | 0 | 522 | +522 |
| `MiniNlu.java` | 1055 | 1133 | +78 |
| `JarvisSessionService.java` | 4165 | 4382 | +217 |
| `JarvisPhonePlugin.java` | 2329 | 2329 | 0 |
| `JarvisAccessibilityService.java` | 1775 | 1775 | 0 |
| `AccessState.java` | 101 | 101 | 0 |
| `JarvisInteractionService.java` | 96 | 96 | 0 |
| `MainActivity.java` | 64 | 64 | 0 |
| `JarvisRecognitionService.java` | 28 | 28 | 0 |
| **Total** | **9613** | **10430** | **+817** |

### Changes in Step 3 (`-k`) — Zero Features Removed
- **Short-Term Memory (`MiniContext.java` + `mini-context.js` + `.github/workflows/build-apk.yml`)**:
  - Tracks in memory and persists the last 5 actions in `SharedPreferences("mini_context")`: `currentForegroundPkg`, `lastOpenedApp`, `lastMusicApp` (`pkg`/`label`/`kind`), `lastSearchQuery`, `lastPlayedSong`/`lastPlayedSongLabel`, `lastPickedIndex`, `lastMessageContact`/`lastMessageText`/`lastMessagePlatform`, `lastIntent`, and per-field timestamps.
  - **Privacy Cap**: `lastMessageText` is derived strictly from the capped 5-item `history` array and is NEVER persisted outside those last 5 items; once message entries scroll past 5 actions, message text is automatically purged from both memory and SharedPreferences.
- **Context Updated at Every Action**:
  - App open (Steps 11, 13, `executeMusicOpenOnly`, `reopenAppFromContext`), song play (`executeMusicPlay` + `setLastPickedIndex(0)` on autoplay without clobbering `lastAction = PLAY_SONG`), visible row pick (`pickMedia`), DM (`executeInstagramDm`, `executeWhatsAppDm`), in-app search (`executeInAppSearch`), and Google web search (Steps 1F3 & 9), plus live foreground sync in `onShow()` and `handleVoiceCommand()`.
- **Context-Aware NLU & Handlers (`MiniNlu.java` + `JarvisSessionService.java`)**:
  - `"usko chalao"` / `"isko chalao"` / `"wahi chalao"` (`PLAY_VISIBLE_ITEM`, `position=last_ref`) -> plays last item / replays last song / reopens last app / picks first visible item.
  - `"dobara"` / `"dobara karo"` / `"phir se karo"` (`REPEAT_ACTION`) -> repeats the last recorded action (without hijacking Step 5B `"dobara bolo"` TTS repeat).
  - `"wahi gaana dobara chalao"` / `"wahi gaana phir se"` (`PLAY_SONG`, `repeat=last`) -> replays `lastPlayedSong` on `lastMusicApp`.
  - `"Riya ko bhi bhej do"` / `"Priya ko bhi bhej do"` (`SEND_MESSAGE`, `reuse_last_text=true`) -> reuses `lastMessageText` (and last platform unless overridden) for the new contact.
  - `"neeche wala"` with nothing picked yet (`lastPickedIndex < 0`) -> row `0` (first visible row); else `lastPickedIndex + 1` (row after last picked one).
  - `"reset context"` / `"sab bhool jao"` (`RESET_CONTEXT`) -> wipes `MiniContext` (memory + `SharedPreferences("mini_context")`) and resets session memory.
- **Verified Automated Suite**: `23/23` tests passing across `mini-nlu.test.cjs` (180 Hinglish phrases in `docs/NLU_EXAMPLES.md`), `mini-context.test.cjs`, and `jarvis-phone.test.cjs`.
- **Confirmed Preserved**: All 11 `CONV_*` states (`CONV_NONE` = 0 through `CONV_PICK_SCREEN_ITEM` = 10) and every existing voice command step remain 100% intact. No new Android permissions added.

---

## Step 4 Verification (`BUILD_TAG = "mini-build-2026-12-11-l"`)

### Java File Line Count Comparison (`-k` vs `-l`)

| File | `-k` Lines | `-l` Lines | Delta |
| --- | ---: | ---: | ---: |
| `JarvisAccessibilityService.java` | 1775 | 2044 | +269 |
| `JarvisSessionService.java` | 4382 | 4533 | +151 |
| `JarvisPhonePlugin.java` | 2329 | 2329 | 0 |
| `MiniNlu.java` | 1133 | 1133 | 0 |
| `MiniContext.java` | 522 | 522 | 0 |
| `AccessState.java` | 101 | 101 | 0 |
| `JarvisInteractionService.java` | 96 | 96 | 0 |
| `MainActivity.java` | 64 | 64 | 0 |
| `JarvisRecognitionService.java` | 28 | 28 | 0 |
| **Total** | **10430** | **10850** | **+420** |

### Changes in Step 4 (`-l`) — Zero Features Removed
- **Authoritative Overlay Strategy (`docs/AUDIT.md` + `JarvisSessionService.java`)**:
  - Standardized on **Hide-Before-Automate + Re-Open via `VoiceInteractionService.showSession()`** (rationale vs non-focusable overlay documented in `docs/AUDIT.md`).
- **6-Layer Visible Video Detection, Ad Skip & Verification (`JarvisAccessibilityService.java` + `JarvisSessionService.java`)**:
  - Layer (a) `rootForPackage()` via `getWindows()` with live foreground package preference in `currentMediaPkg()` (works on YouTube, Vanced, ReVanced, YouTube Music, and YouTube Home Feed).
  - Layer (b) content-description matching (`video`, `views`, `ago`, `lakh`, `crore`, `minutes`, `play`, Hindi equivalents, `MM:SS`) without false-rejecting real video titles containing `"create"`/`"search"`.
  - Layer (c) geometry + thumbnail-sized child heuristic (`hasThumbnailSizedChild()`) up to 6 non-ad rows with overlap deduplication.
  - Strict ad filter (`isAdOrSponsoredText()` + `isNodeAdCard()`) skipping `Sponsored`, `Ad`/`Ads`, `Visit advertiser`, `Shop`, `Learn more`, `Install`, `Sign up`, `Promoted`, `Advertisement`, `प्रायोजित`, `विज्ञापन`.
  - Layer (d) `ACTION_CLICK` on row/nearest clickable parent + Layer (e) gesture tap at row/thumbnail centre (`clickNthMediaWithStrategy()`, `tapRowBounds()`).
  - Layer (f) 1.5 s post-click player-open verification (`verifyPlayerOpened()` checking `AudioManager.isMusicActive()`, SeekBar/minimize/player controls, and screen signature change) with single automatic alternate-strategy retry.
- **Positions & `"options batao"` Flow**:
  - Positions: `pehla`, `dusra`, `teesra`, `chautha`, `paanchva`, `last`, `upar wala`, `neeche wala`, and `"jo screen par dikh raha hai"` (`resolveScreenVisibleIndex()` -> first fully visible non-ad row strictly below the previous pick).
  - `"options batao"` (`readMediaOptionsAndAsk()`) reads up to 4 non-ad titles (hiding overlay to read unobstructed if empty while overlay visible) and enters `CONV_PICK_RESULT` listening for `pehla`/`dusra`/`teesra`/`chautha` (and NLU visible-item replies).
- **Observability**: Every detection, click, verify, retry, and options step logged with `Log.d("MiniVoice", ...)`; `"status"` reports `videoRows: N (non-ad)`.
- **Confirmed Preserved**: All 11 `CONV_*` states (`CONV_NONE` = 0 through `CONV_PICK_SCREEN_ITEM` = 10) and every existing voice command step remain 100% intact. No new Android permissions added.

---

## Step 5 Verification (`BUILD_TAG = "mini-build-2026-12-11-m"`)

### Java File Line Count Comparison (`-l` vs `-m`)

| File | `-l` Lines | `-m` Lines | Delta |
| --- | ---: | ---: | ---: |
| `MiniFixes.java` *(new)* | 0 | 579 | +579 |
| `JarvisSessionService.java` | 4533 | 4806 | +273 |
| `JarvisPhonePlugin.java` | 2329 | 2329 | 0 |
| `JarvisAccessibilityService.java` | 2044 | 2044 | 0 |
| `MiniNlu.java` | 1133 | 1133 | 0 |
| `MiniContext.java` | 522 | 522 | 0 |
| `AccessState.java` | 101 | 101 | 0 |
| `JarvisInteractionService.java` | 96 | 96 | 0 |
| `MainActivity.java` | 64 | 64 | 0 |
| `JarvisRecognitionService.java` | 28 | 28 | 0 |
| **Total** | **10850** | **11702** | **+852** |

### Changes in Step 5 (`-m`) — Zero Features Removed
- **SpeechRecognizer N-Best + Language & Offline Preference (`JarvisSessionService.java` + `MiniFixes.java`)**:
  - `EXTRA_MAX_RESULTS = 5` + full `SpeechRecognizer.CONFIDENCE_SCORES` array passed into `handleVoiceCommand()`.
  - `MiniFixes.selectBestCandidate()` runs every candidate through stored fixes + `MiniNlu.classify()` and picks the highest combined intent + STT confidence candidate.
  - Language fallback order updated to `en-IN` -> `hi-IN` -> `en-US` (`pickLangForStep()` + `langStep < 2`), and on-device offline speech recognition (`SpeechRecognizer.isOnDeviceRecognitionAvailable`) is preferred first when available (with automatic fallback to Google App / Speech Services).
- **Low-Confidence Confirmation (`< 0.6`) (`CONV_CONFIRM_HEARD = 9`)**:
  - Whenever effective confidence `< 0.60` (or a newly learned correction triggers for the first time), Mini asks `"Kya aapne '<best guess>' bola? Haan ya nahi"`.
  - On `"haan"`, runs it (and promotes any pending stored fix to automatic mode); on `"nahi"`, asks `"Phir se bolo"`.
- **Close-Intent Disambiguation (`CONV_DISAMBIGUATE = 11`, new conversation state)**:
  - When two distinct n-best intents are within `0.12` confidence margin, or a single utterance combines song + search cues (or a confirmed/corrected short phrase like `"pal pal"`), Mini asks `"Gaana chalau ya search karun?"` (or Hinglish choice between the two intents).
- **On-Device Correction Learning (`MiniFixes.java` + `SharedPreferences("mini_fixes")` + `.github/workflows/build-apk.yml`)**:
  - Saying `"nahi, maine <X> bola tha"` right after a mishear/wrong action stores `(heard -> X)` locally in `SharedPreferences("mini_fixes")` (with core diff extraction for full-sentence corrections).
  - First time `<heard>` repeats -> Mini confirms `"Kya aapne '<X>' bola? Haan ya nahi"`; after confirmation -> applies automatically before `MiniNlu`.
  - New voice commands: `"galtiyan batao"` (lists stored corrections) and `"galtiyan hatao"` (clears `mini_fixes`).
- **Verified Automated Suite**: `31/31` Node unit tests passing across `mini-nlu.test.cjs`, `mini-context.test.cjs`, `mini-fixes.test.cjs`, and `jarvis-phone.test.cjs`.
- **Confirmed Preserved**: All 11 previous `CONV_*` states (`0..10`) plus new `CONV_DISAMBIGUATE` (`11`) and every existing voice command remain 100% intact. 100% on-device offline; no new Android permissions added.

---

## Step 6 Verification (`BUILD_TAG = "mini-build-2026-12-11-n"`)

### Java File Line Count Comparison (`-m` vs `-n`)

| File | `-m` Lines | `-n` Lines | Delta |
| --- | ---: | ---: | ---: |
| `MiniPersonalStore.java` *(new)* | 0 | 395 | +395 |
| `JarvisPhonePlugin.java` | 2329 | 2530 | +201 |
| `JarvisSessionService.java` | 4806 | 4837 | +31 |
| `JarvisAccessibilityService.java` | 2044 | 2051 | +7 |
| `MiniNlu.java` | 1133 | 1133 | 0 |
| `MiniFixes.java` | 579 | 579 | 0 |
| `MiniContext.java` | 522 | 522 | 0 |
| `AccessState.java` | 101 | 101 | 0 |
| `JarvisInteractionService.java` | 96 | 96 | 0 |
| `MainActivity.java` | 64 | 64 | 0 |
| `JarvisRecognitionService.java` | 28 | 28 | 0 |
| **Total** | **11702** | **12336** | **+634** |

### Changes in Step 6 (`-n`) — Zero Features Removed
- **Nicknames / Instagram Contacts (`MiniPersonalStore.java` + `SharedPreferences("mini_contacts")` + `JarvisPhonePlugin.java` + `jarvis-phone.js` + `assistant-ui.js`)**:
  - Added **👥 Instagram Contacts (Nicknames)** manager directly inside in-app Mini Settings (`openSettings()` in `assistant-ui.js`), synced to Android `SharedPreferences("mini_contacts")` via `JarvisPhone.getContacts()` / `saveContacts()` (with `localStorage` browser preview fallback).
  - `MiniPersonalStore.resolveContact()` resolves exact + safe first-letter fuzzy spoken nicknames (e.g. `"Riya"` / `"ria"` -> `"riya_sharma07"`) without falsely matching distinct names (`"Priya"` != `"Riya"`).
  - `confirmDm()` displays the resolved target handle while keeping the `CONV_CONFIRM_DM` (`haan`/`nahi`) confirmation intact.
- **Instagram DM Hardening (`JarvisPhonePlugin.sendInstagramDmStatic()` + `JarvisAccessibilityService.clickResultNamed()` + `JarvisSessionService.executeInstagramDm()`)**:
  - Hides Mini overlay before launching automation (`hide()`), uses resolved `searchTarget` in inbox search (bottom bar `Messages/Message/Direct/Inbox/संदेश/मैसेज` or top bar icon), picks contact row below search box with gesture-tap fallback (`tap(centerX, centerY)`) when `clickNode()` returns false, uses `ACTION_SET_TEXT` + clipboard paste fallback (`typeIntoMessageBox()`), retries `clickInstagramSend()` once after `600ms`, and re-opens Mini via `notifyFollowUp("Message bhej diya.")` -> `"Message bhej diya. Aur kuch karna hai ...?"`.
  - On any failure, speaks the exact failed step in Hinglish (`Step 1 fail` .. `Step 6 fail`).
- **Voice Routines (`MiniPersonalStore.java` + `SharedPreferences("mini_routines")` + `JarvisPhonePlugin.executeRoutineStatic()` + `JarvisSessionService.java` + `assistant-ui.js`)**:
  - Added **⚡ Voice Routines** builder & list inside Mini Settings with fixed action menu: `torch_off`, `music_pause`, `set_alarm` (`HH:MM`), `set_timer` (minutes), `open_app`, `volume` (`0-100`).
  - Ships with two built-in defaults: **`"good night"`** (`torch_off`, `music_pause`, `volume 15%`) and **`"padhai mode"`** (`25 min timer`, `music_pause`, `torch_off`).
  - Voice triggers (`Step 1F6` in `handleVoiceCommand()`): `"good night routine chalao"`, `"padhai mode"`, `"<custom> routine chalao"` (without hijacking plain `"good night"` greeting).
- **Workflow & Verification**:
  - Registered `MiniPersonalStore.java` in `.github/workflows/build-apk.yml` (both root check and `sed` package copy loop).
  - `35/35` Node unit tests passing across `mini-nlu.test.cjs`, `mini-context.test.cjs`, `mini-fixes.test.cjs`, `mini-personal-store.test.cjs`, and `jarvis-phone.test.cjs`.
- **Confirmed Preserved**: All 12 `CONV_*` states (`0..11`) and every existing voice command remain 100% intact. 100% offline on-device; no new Android permissions added.

---

## Step 7 Verification (`BUILD_TAG = "mini-build-2026-12-11-o"`)

### Java File Line Count Comparison (`-n` vs `-o`)

| File | `-n` Lines | `-o` Lines | Delta |
| --- | ---: | ---: | ---: |
| `JarvisSessionService.java` | 4837 | 5257 | +420 |
| `MiniNlu.java` | 1133 | 1279 | +146 |
| `JarvisPhonePlugin.java` | 2530 | 2530 | 0 |
| `JarvisAccessibilityService.java` | 2051 | 2051 | 0 |
| `MiniFixes.java` | 579 | 579 | 0 |
| `MiniContext.java` | 522 | 522 | 0 |
| `MiniPersonalStore.java` | 395 | 395 | 0 |
| `AccessState.java` | 101 | 101 | 0 |
| `JarvisInteractionService.java` | 96 | 96 | 0 |
| `MainActivity.java` | 64 | 64 | 0 |
| `JarvisRecognitionService.java` | 28 | 28 | 0 |
| **Total** | **12336** | **12902** | **+566** |

### Changes in Step 7 (`-o`) — Zero Features Removed
- **First-Run Setup Wizard (`assistant-ui.js`)**:
  - Rebuilt `renderSetupWizard()` into 5 clear steps with live status badges:
    1. **Mic Permission** (live `Granted` / `Not Granted` badge + 1-tap `requestMicPermission()`).
    2. **Accessibility Service** (live `CONNECTED` / `NOT CONNECTED` badge from Step 1 `AccessState`, OFF→ON guidance when `ENABLED_BUT_NOT_CONNECTED`, + optional ADB auto-recover button).
    3. **Restricted Settings Help (Android 13+)** (App Info → `⋮` → `Allow restricted settings` shortcut + repeat-after-install warning).
    4. **Battery Optimization** (live `Unrestricted` / `Restricted` badge + 1-tap `setup/battery` shortcut).
    5. **Tiny Voice Test (`"bolo: hello mini"`)** — interactive voice test right inside the wizard using `MiniVoice.listen` + instant Hinglish transcript/pass feedback + TTS confirmation.
- **3 Foreground-App Suggestion Chips on Mini Card (`JarvisSessionService.java` + `jarvis-phone.js`)**:
  - `showContextSuggestionChips()` dynamically renders 3 tappable chips based on live foreground package:
    - **YouTube / Vanced / YT Music**: `"dusra video chalao"`, `"options batao"`, `"gaana chalao ..."`
    - **Instagram**: `"<savedNickname or Riya> ko message karo"`, `"yahan search karo ..."`, `"neeche scroll karo"`
    - **Home / Default**: `"Instagram kholo"`, `"timer lagao"`, `"status"`
  - Tapping a chip runs the command immediately (or opens the natural voice prompt for `...` / `timer lagao` via new `CONV_ASK_SEARCH_QUERY = 13` and `CONV_ASK_TIMER_DURATION = 14`).
- **Scrollable `"Kya bol sakta hoon?"` Command Catalog (`MiniNlu.java` + `mini-nlu.js` + `JarvisSessionService.java` + `jarvis-phone.js` + `assistant-ui.js`)**:
  - `MiniNlu.commandCatalog()` builds 16 categorized command groups directly from `MiniNlu.IntentType`.
  - Saying `"Kya bol sakta hoon?"` (or tapping `"📋 Kya bol sakta hoon?"` on the Mini card) opens a scrollable in-card list where every example is tappable; works in web chat as well.
- **`"Galat samjha?"` Correction Button (`JarvisSessionService.java`, `CONV_CORRECTION_INPUT = 12`)**:
  - Shown at the bottom of the Mini card after each voice action whenever `fixesMem().getLastHeardRaw()` is non-empty.
  - Tapping it asks `"Aapne kya bola tha?"`, listens, saves `(heard -> corrected)` in `SharedPreferences("mini_fixes")` (Step 5 `MiniFixes`), and immediately executes the corrected command.
- **Exact Hinglish Error Reasons (`JarvisSessionService.java` + `JarvisPhonePlugin.java`)**:
  - Replaced vague error fallbacks with exact Hinglish causes (`"Search box nahi mila"`, `"Accessibility connect nahi hai"`, `"Phone ka Clock app nahi mila"`, `"Camera flash nahi mila ya kisi aur app me busy hai"`, `"Quick Settings panel me ... toggle nahi mila"`, plus `describeSttError()` for SpeechRecognizer error codes).
- **Verified Automated Suite**: `38/38` Node unit tests passing across all 5 test suites (`mini-nlu`, `mini-context`, `mini-fixes`, `mini-personal-store`, `jarvis-phone`).
- **Confirmed Preserved**: All 15 `CONV_*` states (`0..14`) and every existing voice command remain 100% intact. 100% offline on-device; no new Android permissions added.

---

## Step 8 Final Audit Verification (`BUILD_TAG = "mini-build-2026-12-11-p"`)

### Java File Line Count Comparison (`-o` vs `-p` and Original Pre-Fix Baseline vs Final `-p`)

| File | Baseline (`-e`) | Step 7 (`-o`) | Final (`-p`) | Step 8 Delta |
| --- | ---: | ---: | ---: | ---: |
| `JarvisSessionService.java` | 3022 | 5257 | 5257 | 0 |
| `JarvisPhonePlugin.java` | 1708 | 2530 | 2530 | 0 |
| `JarvisAccessibilityService.java` | 495 | 2051 | 2051 | 0 |
| `MiniNlu.java` | 0 | 1279 | 1296 | +17 |
| `MiniFixes.java` | 0 | 579 | 579 | 0 |
| `MiniContext.java` | 0 | 522 | 522 | 0 |
| `MiniPersonalStore.java` | 0 | 395 | 395 | 0 |
| `AccessState.java` | 0 | 101 | 101 | 0 |
| `JarvisInteractionService.java` | 53 | 96 | 96 | 0 |
| `MainActivity.java` | 65 | 64 | 64 | 0 |
| `JarvisRecognitionService.java` | 29 | 28 | 28 | 0 |
| **Total (11 Java files)** | **5372** | **12902** | **12919** | **+17** |

### Complete Final Conversation States (`CONV_*` 0..14 — Zero Removed, 6 Added Since Baseline)

| Constant | Value | Status vs Baseline | Purpose |
| --- | :---: | --- | --- |
| `CONV_NONE` | `0` | Preserved | Idle / fresh command |
| `CONV_ASK_MUSIC_APP` | `1` | Preserved | Choose installed music app |
| `CONV_ASK_MUSIC_SONG` | `2` | Preserved | Ask song / singer / mood name |
| `CONV_ASK_DM_TARGET` | `3` | Preserved | Ask Instagram recipient name |
| `CONV_ASK_DM_TEXT` | `4` | Preserved | Ask DM message body |
| `CONV_ASK_NEXT` | `5` | Preserved | Follow-up loop ("Aur kuch karna hai?") |
| `CONV_CONFIRM_DM` | `6` | Preserved | Confirm DM before sending ("Haan ya nahi") |
| `CONV_CONFIRM_SEARCH` | `7` | Preserved | Confirm Google search fallback |
| `CONV_PICK_RESULT` | `8` | Preserved | Pick ordinal after `"options batao"` |
| `CONV_CONFIRM_HEARD` | `9` | Added (Step 5) | Low-confidence `< 0.6` / first-time fix confirmation |
| `CONV_PICK_SCREEN_ITEM` | `10` | Added (Phase 2) | Pick visible screen item |
| `CONV_DISAMBIGUATE` | `11` | Added (Step 5) | Close-intent choice ("Gaana chalau ya search karun?") |
| `CONV_CORRECTION_INPUT` | `12` | Added (Step 7) | `"Galat samjha?"` correction capture -> `mini_fixes` |
| `CONV_ASK_SEARCH_QUERY` | `13` | Added (Step 7) | Prompt for in-app search query from chip |
| `CONV_ASK_TIMER_DURATION` | `14` | Added (Step 7) | Prompt for timer duration from chip |

### Final Audit Checklist & Findings (`-p`)
- **Static Java & JS Audit (All 11 Java files + 6 JS modules)**:
  - All 11 Java files verified in `package __APP_ID__;` and registered in BOTH validation and `sed` copy loops of `.github/workflows/build-apk.yml` (`APP_ID = com.studygame.jarvis`).
  - Zero syntax errors, zero brace/paren/string-escape errors, zero missing imports, zero broken regexes, zero unresolved cross-class static references, and all JS modules pass `node --check`.
- **NLU Corpus Expanded to 230 Examples (`docs/NLU_EXAMPLES.md` + `mini-nlu.test.cjs`)**:
  - Added **50 real Indian English / Hinglish STT-mistake examples** (`#181`..`#230`), including `pal pal -> ple`, `debug -> dibag`, `neeche -> niche`, `video -> vidiyo`, `Instagram -> insta gram`, `Riya -> reeya`, split app/setting names (`you tube`, `what s app`, `snap chat`, `tele gram`, `face book`, `pay tm`, `phone pe`, `g pay`, `blue tooth`, `hot spot`, `flash light`), and phonetic spellings (`blututh`, `paws`, `vhatsapp`, `taimar`, `alaram`, `volyum`, `tourch`, `skrol`, `sarch`).
  - Strengthened `MiniNlu.java` and `mini-nlu.js` identically for compound STT splits, `bluetooth`/`hotspot`/`brightness`/`accessibility` canonical settings matching, STT platform/verb stripping in `SEND_MESSAGE`, and phonetic `pause`/`resume` matching in `MEDIA_CONTROL`.
- **Documentation Updated (`docs/SETUP.md` + `docs/FEATURE_INVENTORY.md`)**:
  - `docs/SETUP.md` updated for `mini-build-2026-12-11-p` with APK install steps, repeat-after-install Android 13+ Allow restricted settings guide, Accessibility ON, Battery Unrestricted, 5-step First-Run Wizard, and optional `adb shell pm grant com.studygame.jarvis android.permission.WRITE_SECURE_SETTINGS` auto-enable note (verified implemented in `JarvisAccessibilityService.tryAutoRecoverAccessibility()` and `JarvisPhonePlugin.recoverAccessibility`).
- **Zero Regression Confirmed**: Every baseline voice command (Steps `1` through `14`), all 9 baseline `CONV_*` states (`0..8`), and all Steps 1–7 enhancements (`AccessState`, 17-intent offline `MiniNlu`, `MiniContext`, 6-layer ad-skipping visible video playback, `MiniFixes` + n-best disambiguation, `MiniPersonalStore` nicknames + hardened Instagram DM + routines, 5-step Setup Wizard + foreground chips + `"Kya bol sakta hoon?"` + `"Galat samjha?"`) remain 100% intact and passing all 5 automated test suites.


