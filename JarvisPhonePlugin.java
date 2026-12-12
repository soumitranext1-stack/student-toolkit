package __APP_ID__;

import android.Manifest;
import android.app.Activity;
import android.app.SearchManager;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.ToneGenerator;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.MediaStore;
import android.provider.Settings;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.util.Log;
import android.view.KeyEvent;

import androidx.activity.result.ActivityResult;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialException;

import com.google.android.libraries.identity.googleid.GetGoogleIdOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.net.URLEncoder;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Web ki Mini (JavaScript) yahan se phone ko chalati hai aur native Android voice (TTS) bolti hai.
 * JS side: window.JarvisPhone.run(cmd, arg), speak(text, opts), stopSpeak(), listen(lang), savePrefs(...)
 */
@CapacitorPlugin(name = "JarvisPhone")
public class JarvisPhonePlugin extends Plugin {
    private static final String TAG = "MiniVoice";
    public static final String BUILD_TAG = "mini-build-2026-12-11-p";
    public static final String PREFS_NAME = "jarvis_mini_prefs";
    public static final String KEY_NAME = "assistant_name";
    public static final String KEY_CALL_ME = "call_me";
    public static final String KEY_GREETING = "greeting";
    public static final String KEY_TTS_LANG = "tts_lang";
    public static final String KEY_MIC_LANG = "mic_lang";

    private final Handler main = new Handler(Looper.getMainLooper());
    private final AtomicInteger uttCounter = new AtomicInteger(1);

    private TextToSpeech tts;
    private volatile boolean ttsReady = false;
    private volatile boolean ttsInitializing = false;
    private volatile boolean ttsSpeaking = false;

    private String pendingText = null;
    private String pendingLang = "en-IN";
    private float pendingPitch = 1.12f;
    private float pendingRate = 1.0f;
    private boolean pendingQueue = false;

    public static class ActionResult {
        public final boolean ok;
        public final String message;
        public final String label;

        public ActionResult(boolean ok, String message, String label) {
            this.ok = ok;
            this.message = message;
            this.label = label;
        }
    }

    private Context ctx() {
        return getContext();
    }

    /* ---------------- Lifecycle & Deep Links ---------------- */

    @Override
    public void load() {
        try {
            initTts();
            Activity a = getActivity();
            if (a != null) {
                deliverAuth(a.getIntent());
                deliverVoice(a.getIntent());
            }
        } catch (Exception ignored) {
        }
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        deliverAuth(intent);
        deliverVoice(intent);
    }

    @Override
    protected void handleOnDestroy() {
        super.handleOnDestroy();
        try {
            if (tts != null) {
                tts.stop();
                tts.shutdown();
                tts = null;
            }
        } catch (Exception ignored) {
        }
        ttsReady = false;
        ttsInitializing = false;
        ttsSpeaking = false;
    }

    /**
     * Bluetooth headphone ka long-press ("voice command") ya explicit Mini open aaye
     * to JS ko "voiceTrigger" event bhejta hai.
     */
    private void deliverVoice(Intent intent) {
        if (intent == null) return;
        String act = intent.getAction();
        boolean openChat = intent.getBooleanExtra("open_mini_chat", false);
        if (!openChat && !Intent.ACTION_VOICE_COMMAND.equals(act) && !Intent.ACTION_ASSIST.equals(act)) return;
        if ((intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        intent.setAction(Intent.ACTION_MAIN);
        intent.removeExtra("open_mini_chat");
        if (!openChat) {
            beep();
        }
        JSObject r = new JSObject();
        r.put("source", openChat ? "popup_chat" : "voice_command");
        r.put("autoListen", !openChat);
        notifyListeners("voiceTrigger", r, true);
    }

    private void beep() {
        try {
            final ToneGenerator tg = new ToneGenerator(AudioManager.STREAM_MUSIC, 80);
            tg.startTone(ToneGenerator.TONE_PROP_ACK, 220);
            main.postDelayed(new Runnable() {
                @Override
                public void run() {
                    try {
                        tg.release();
                    } catch (Exception ignored) {
                    }
                }
            }, 600);
        } catch (Exception ignored) {
        }
    }

    /** studygamejarvis://auth?idToken=..&accessToken=..&state=.. aaye to JS ko "authResult" event bhejta hai. */
    private void deliverAuth(Intent intent) {
        if (intent == null) return;
        Uri u = intent.getData();
        if (u == null || !"studygamejarvis".equals(u.getScheme()) || !"auth".equals(u.getHost())) return;
        JSObject r = new JSObject();
        r.put("idToken", u.getQueryParameter("idToken"));
        r.put("accessToken", u.getQueryParameter("accessToken"));
        r.put("state", u.getQueryParameter("state"));
        notifyListeners("authResult", r, true);
        intent.setData(null);
    }

    /* ---------------- Native Android TextToSpeech (Mini ki awaaz) ---------------- */

    private void initTts() {
        if (ttsReady || ttsInitializing) return;
        final Context appCtx = ctx() != null ? ctx().getApplicationContext() : null;
        if (appCtx == null) return;
        ttsInitializing = true;
        main.post(new Runnable() {
            @Override
            public void run() {
                try {
                    tts = new TextToSpeech(appCtx, new TextToSpeech.OnInitListener() {
                        @Override
                        public void onInit(int status) {
                            ttsInitializing = false;
                            if (status == TextToSpeech.SUCCESS && tts != null) {
                                ttsReady = true;
                                try {
                                    if (Build.VERSION.SDK_INT >= 21) {
                                        AudioAttributes attrs = new AudioAttributes.Builder()
                                                .setUsage(AudioAttributes.USAGE_ASSISTANT)
                                                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                                                .build();
                                        tts.setAudioAttributes(attrs);
                                    }
                                } catch (Exception ignored) {
                                }
                                configureTtsVoice(tts, pendingLang);
                                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                                    @Override
                                    public void onStart(String utteranceId) {
                                        ttsSpeaking = true;
                                        emitTtsState(true);
                                    }

                                    @Override
                                    public void onDone(String utteranceId) {
                                        ttsSpeaking = false;
                                        emitTtsState(false);
                                    }

                                    @Override
                                    public void onError(String utteranceId) {
                                        ttsSpeaking = false;
                                        emitTtsState(false);
                                    }

                                    @Override
                                    public void onStop(String utteranceId, boolean interrupted) {
                                        ttsSpeaking = false;
                                        emitTtsState(false);
                                    }
                                });

                                // Agar init ke dauran koi text bolne ke liye aaya tha to ab bol do
                                final String textToSpeak = pendingText;
                                pendingText = null;
                                if (textToSpeak != null && !textToSpeak.isEmpty()) {
                                    speakNow(textToSpeak, pendingLang, pendingPitch, pendingRate, pendingQueue);
                                }
                            } else {
                                ttsReady = false;
                                ttsSpeaking = false;
                                emitTtsState(false);
                            }
                        }
                    });
                } catch (Exception e) {
                    ttsInitializing = false;
                    ttsReady = false;
                }
            }
        });
    }

    private void emitTtsState(final boolean speaking) {
        main.post(new Runnable() {
            @Override
            public void run() {
                try {
                    JSObject r = new JSObject();
                    r.put("speaking", speaking);
                    notifyListeners("ttsState", r, false);
                } catch (Exception ignored) {
                }
            }
        });
    }

    private void speakNow(final String text, final String lang, final float pitch, final float rate, final boolean queue) {
        main.post(new Runnable() {
            @Override
            public void run() {
                if (tts == null || !ttsReady) return;
                try {
                    configureTtsVoice(tts, lang);
                    tts.setPitch(Math.max(0.6f, Math.min(1.6f, pitch)));
                    tts.setSpeechRate(Math.max(0.6f, Math.min(1.6f, rate)));
                    String uid = "mini_" + uttCounter.incrementAndGet();
                    int mode = queue ? TextToSpeech.QUEUE_ADD : TextToSpeech.QUEUE_FLUSH;
                    if (Build.VERSION.SDK_INT >= 21) {
                        Bundle params = new Bundle();
                        params.putInt(TextToSpeech.Engine.KEY_PARAM_STREAM, AudioManager.STREAM_MUSIC);
                        params.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, 1.0f);
                        tts.speak(text, mode, params, uid);
                    } else {
                        HashMap<String, String> params = new HashMap<String, String>();
                        params.put(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, uid);
                        params.put(TextToSpeech.Engine.KEY_PARAM_STREAM, String.valueOf(AudioManager.STREAM_MUSIC));
                        tts.speak(text, mode, params);
                    }
                    ttsSpeaking = true;
                    emitTtsState(true);
                } catch (Exception ignored) {
                    ttsSpeaking = false;
                    emitTtsState(false);
                }
            }
        });
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String raw = call.getString("text", "");
        String clean = cleanForSpeech(raw);
        if (clean.isEmpty()) {
            done(call, true, null);
            return;
        }
        String lang = call.getString("lang", "en-IN");
        if (lang == null || lang.isEmpty()) lang = "en-IN";
        boolean queue = Boolean.TRUE.equals(call.getBoolean("queue", false));
        Float pObj = call.getFloat("pitch");
        Float rObj = call.getFloat("rate");
        float pitch = pObj != null ? pObj : 1.12f;
        float rate = rObj != null ? rObj : 1.0f;

        if (!ttsReady) {
            pendingText = clean;
            pendingLang = lang;
            pendingPitch = pitch;
            pendingRate = rate;
            pendingQueue = queue;
            initTts();
            done(call, true, null);
            return;
        }
        speakNow(clean, lang, pitch, rate, queue);
        done(call, true, null);
    }

    @PluginMethod
    public void stopSpeak(PluginCall call) {
        pendingText = null;
        ttsSpeaking = false;
        main.post(new Runnable() {
            @Override
            public void run() {
                try {
                    if (tts != null) tts.stop();
                } catch (Exception ignored) {
                }
                emitTtsState(false);
            }
        });
        done(call, true, null);
    }

    @PluginMethod
    public void isSpeaking(PluginCall call) {
        boolean sp = ttsSpeaking;
        try {
            if (tts != null && ttsReady) sp = sp || tts.isSpeaking();
        } catch (Exception ignored) {
        }
        JSObject r = new JSObject();
        r.put("speaking", sp);
        call.resolve(r);
    }

    @PluginMethod
    public void saveAssistantPrefs(PluginCall call) {
        try {
            SharedPreferences sp = ctx().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            SharedPreferences.Editor ed = sp.edit();
            String name = call.getString("name", null);
            String callMe = call.getString("callMe", null);
            String greeting = call.getString("greeting", null);
            String lang = call.getString("lang", null);
            String mic = call.getString("mic", null);
            if (name != null && !name.trim().isEmpty()) ed.putString(KEY_NAME, name.trim());
            if (callMe != null && !callMe.trim().isEmpty()) ed.putString(KEY_CALL_ME, callMe.trim());
            if (greeting != null) ed.putString(KEY_GREETING, greeting.trim());
            if (lang != null && !lang.trim().isEmpty()) ed.putString(KEY_TTS_LANG, lang.trim());
            if (mic != null && !mic.trim().isEmpty()) ed.putString(KEY_MIC_LANG, mic.trim());
            ed.apply();
            done(call, true, null);
        } catch (Exception e) {
            done(call, false, e.getMessage());
        }
    }

    @PluginMethod
    public void openMiniPopup(PluginCall call) {
        boolean ok = JarvisInteractionService.triggerPopup();
        if (ok) {
            done(call, true, null);
        } else {
            done(call, false, "Pehle Settings > Default apps > Digital assistant app me 'Jarvis' ko select karo");
        }
    }

    @PluginMethod
    public void requestMicPermission(PluginCall call) {
        Activity act = getActivity();
        if (act == null) {
            done(call, false, "Activity nahi mili");
            return;
        }
        boolean granted = ContextCompat.checkSelfPermission(act, Manifest.permission.RECORD_AUDIO)
                == PackageManager.PERMISSION_GRANTED;
        if (!granted) {
            ActivityCompat.requestPermissions(act, new String[]{Manifest.permission.RECORD_AUDIO}, 1001);
        }
        JSObject r = new JSObject();
        r.put("granted", granted);
        call.resolve(r);
    }

    /* ---------------- Shared static TTS & text helpers ---------------- */

    public static String cleanForSpeech(String text) {
        if (text == null) return "";
        StringBuilder sb = new StringBuilder(text.length());
        for (int i = 0; i < text.length(); ) {
            int cp = text.codePointAt(i);
            i += Character.charCount(cp);
            // Skip emojis & pictographs so TTS doesn't read out "smiling face with heart eyes"
            if ((cp >= 0x1F000 && cp <= 0x1FAFF)
                    || (cp >= 0x2600 && cp <= 0x27BF)
                    || cp == 0xFE0F || cp == 0x200D) {
                continue;
            }
            if (cp == '*' || cp == '_' || cp == '`' || cp == '#' || cp == '~') continue;
            sb.appendCodePoint(cp);
        }
        return sb.toString().replaceAll("\\s+", " ").trim();
    }

    public static void configureTtsVoice(TextToSpeech engine, String langCode) {
        if (engine == null) return;
        Locale want = "hi-IN".equalsIgnoreCase(langCode)
                ? new Locale("hi", "IN")
                : new Locale("en", "IN");
        try {
            if (Build.VERSION.SDK_INT >= 21) {
                Set<Voice> voices = engine.getVoices();
                if (voices != null && !voices.isEmpty()) {
                    Voice best = null;
                    int bestScore = -1;
                    String wantLang = want.getLanguage().toLowerCase(Locale.ROOT);
                    String wantCountry = want.getCountry().toLowerCase(Locale.ROOT);
                    for (Voice v : voices) {
                        if (v == null || v.getLocale() == null) continue;
                        if (v.isNetworkConnectionRequired()) continue;
                        Locale vl = v.getLocale();
                        String l = vl.getLanguage().toLowerCase(Locale.ROOT);
                        String c = vl.getCountry().toLowerCase(Locale.ROOT);
                        if (!l.equals(wantLang)) continue;
                        int sc = 10;
                        if (c.equals(wantCountry)) sc += 20;
                        String vn = v.getName() != null ? v.getName().toLowerCase(Locale.ROOT) : "";
                        // Prefer female / clear Indian voices (Google TTS uses ene/end/enc for en-IN female, hia/hid for hi-IN female)
                        if (vn.contains("female") || vn.contains("woman")
                                || vn.contains("ene") || vn.contains("enc")
                                || vn.contains("hia") || vn.contains("hid")
                                || vn.contains("sfb")) {
                            sc += 15;
                        }
                        if (v.getQuality() >= Voice.QUALITY_HIGH) sc += 5;
                        if (sc > bestScore) {
                            bestScore = sc;
                            best = v;
                        }
                    }
                    if (best != null) {
                        engine.setVoice(best);
                        return;
                    }
                }
            }
        } catch (Exception ignored) {
        }
        try {
            int res = engine.setLanguage(want);
            if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
                res = engine.setLanguage(new Locale("en", "IN"));
                if (res == TextToSpeech.LANG_MISSING_DATA || res == TextToSpeech.LANG_NOT_SUPPORTED) {
                    engine.setLanguage(Locale.US);
                }
            }
        } catch (Exception ignored) {
        }
    }

    /** Devanagari Hindi speech output ko Roman Hinglish me badalta hai (reuses MiniNlu.devaToRoman). */
    public static String devaToRoman(String text) {
        return MiniNlu.devaToRoman(text);
    }

    /* ---------------- Browser URL ---------------- */

    @PluginMethod
    public void openUrl(PluginCall call) {
        String url = call.getString("url", "");
        if (url == null || !url.startsWith("https://")) {
            call.reject("Link sahi nahi hai");
            return;
        }
        try {
            // Seedha Chrome browser me kholo taaki installed Study Game PWA (WebAPK) URL ko hijack na kare
            // (WebAPK ke andar Google login popup ruk jata hai aur loop ban jata hai).
            String[] browsers = new String[]{
                    "com.android.chrome",
                    "com.chrome.beta",
                    "com.brave.browser",
                    "com.microsoft.emmx",
                    "org.mozilla.firefox"
            };
            boolean opened = false;
            for (String pkg : browsers) {
                try {
                    Intent bi = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    bi.setPackage(pkg);
                    bi.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    ctx().startActivity(bi);
                    opened = true;
                    break;
                } catch (ActivityNotFoundException ignored) {
                }
            }
            if (!opened) {
                Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx().startActivity(i);
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("Browser nahi khula: " + e.getMessage());
        }
    }

    private void done(PluginCall call, boolean ok, String message) {
        JSObject r = new JSObject();
        r.put("ok", ok);
        if (message != null) r.put("message", message);
        call.resolve(r);
    }

    private void openAccessibilitySettings() {
        try {
            Intent i = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx().startActivity(i);
        } catch (Exception ignored) {
        }
    }

    private void openAppInfoSettings() {
        try {
            Intent i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                    Uri.parse("package:" + ctx().getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx().startActivity(i);
        } catch (Exception ignored) {
            openAccessibilitySettings();
        }
    }

    private void openBatterySettings() {
        try {
            Intent i;
            if (Build.VERSION.SDK_INT >= 23) {
                i = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
            } else {
                i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                        Uri.parse("package:" + ctx().getPackageName()));
            }
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx().startActivity(i);
        } catch (Exception ignored) {
            openAppInfoSettings();
        }
    }

    private boolean needService(PluginCall call, String what) {
        AccessState.State st = AccessState.detect(ctx());
        if (st == AccessState.State.CONNECTED) return false;
        if (st == AccessState.State.ENABLED_BUT_NOT_CONNECTED) {
            JarvisAccessibilityService.tryAutoRecoverAccessibility(ctx());
            openAccessibilitySettings();
            done(call, false, "Accessibility on dikh rahi hai par connect nahi hui (" + what + "). Jarvis ko ek baar off karke phir on karo ♿");
        } else {
            openAppInfoSettings();
            done(call, false, "Accessibility OFF hai (" + what + "). Step 1: App Info -> three dots -> Allow restricted settings. Step 2: Accessibility -> Jarvis ON karo. Har naya APK install karne ke baad ye dobara karna padta hai ♿");
        }
        return true;
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject r = new JSObject();
        JarvisAccessibilityService acc = JarvisAccessibilityService.instance;
        AccessState.State stateEnum = AccessState.detect(ctx());
        boolean accOn = stateEnum == AccessState.State.CONNECTED && acc != null;
        String accState = stateEnum.name();
        boolean accEnabledInSettings = AccessState.isEnabledInSettings(ctx());
        boolean batteryOk = JarvisAccessibilityService.isBatteryUnrestricted(ctx());
        boolean hasWriteSecure = JarvisAccessibilityService.hasWriteSecureSettings(ctx());
        String fgPkg = JarvisAccessibilityService.lastExternalPkg != null
                ? JarvisAccessibilityService.lastExternalPkg : "";
        boolean targetReadable = false;
        int videoRows = 0;
        String diag;
        if (accOn) {
            try {
                String liveFg = acc.detectForegroundPackage();
                if (liveFg != null && !liveFg.isEmpty()) {
                    fgPkg = liveFg;
                }
                android.view.accessibility.AccessibilityNodeInfo root = acc.foregroundRootForStatus(fgPkg);
                targetReadable = root != null;
                if (targetReadable) {
                    if (fgPkg.isEmpty() && root.getPackageName() != null) {
                        fgPkg = root.getPackageName().toString();
                    }
                    videoRows = acc.countVideoRowsForStatus(fgPkg);
                }
                diag = BUILD_TAG + ". " + acc.diagnose(fgPkg);
            } catch (Exception e) {
                diag = BUILD_TAG + ". AccessState: CONNECTED, foreground: " + (fgPkg.isEmpty() ? "none" : fgPkg)
                        + " (diagnose error: " + e.getMessage() + ")";
            }
        } else if (stateEnum == AccessState.State.ENABLED_BUT_NOT_CONNECTED) {
            diag = BUILD_TAG + ". AccessState: ENABLED_BUT_NOT_CONNECTED, foreground: " + (fgPkg.isEmpty() ? "none" : fgPkg)
                    + ". Accessibility on dikh rahi hai par connect nahi hui. Jarvis ko ek baar off karke phir on karo.";
        } else {
            diag = BUILD_TAG + ". AccessState: DISABLED_OR_RESTRICTED, foreground: " + (fgPkg.isEmpty() ? "none" : fgPkg)
                    + ". Step 1: App Info -> three dots -> Allow restricted settings. Step 2: Accessibility -> Jarvis ON karo. Har naya APK install karne ke baad ye dobara karna padta hai.";
        }
        r.put("native", true);
        r.put("buildTag", BUILD_TAG);
        r.put("accessibility", accOn);
        r.put("accessState", accState);
        r.put("accessibilityState", accState);
        r.put("accessibilityEnabledInSettings", accEnabledInSettings);
        r.put("hasWriteSecureSettings", hasWriteSecure);
        r.put("batteryUnrestricted", batteryOk);
        r.put("restrictedLikely", Build.VERSION.SDK_INT >= 33 && stateEnum == AccessState.State.DISABLED_OR_RESTRICTED);
        r.put("ttsReady", ttsReady);
        r.put("assistantReady", JarvisInteractionService.activeInstance != null);
        r.put("foregroundPkg", fgPkg);
        r.put("windowReadable", targetReadable);
        r.put("targetReadable", targetReadable);
        r.put("videoRows", videoRows);
        r.put("diagnose", diag);
        r.put("pid", android.os.Process.myPid());
        boolean micGranted = false;
        try {
            micGranted = ContextCompat.checkSelfPermission(ctx(), Manifest.permission.RECORD_AUDIO)
                    == PackageManager.PERMISSION_GRANTED;
        } catch (Exception ignored) {
        }
        r.put("micGranted", micGranted);
        r.put("sdk", Build.VERSION.SDK_INT);
        Log.d(TAG, "Plugin.status: " + diag);
        call.resolve(r);
    }

    @PluginMethod
    public void run(PluginCall call) {
        String cmd = call.getString("cmd", "");
        String arg = call.getString("arg", "");
        if (cmd == null) cmd = "";
        if (arg == null) arg = "";
        try {
            switch (cmd) {
                case "youtube": {
                    ActionResult res = openYoutubeStatic(ctx(), main, arg);
                    done(call, res.ok, res.message);
                    return;
                }
                case "screenOff": {
                    if (needService(call, "screen lock")) return;
                    boolean ok = JarvisAccessibilityService.instance.lockScreen();
                    done(call, ok, ok ? null : "Screen lock nahi ho paya (Android 9 ya usse naya chahiye) 😕");
                    return;
                }
                case "back": {
                    if (needService(call, "back")) return;
                    done(call, JarvisAccessibilityService.instance.goBack(), null);
                    return;
                }
                case "home": {
                    if (needService(call, "home")) return;
                    done(call, JarvisAccessibilityService.instance.goHome(), null);
                    return;
                }
                case "recents": {
                    if (needService(call, "recent apps")) return;
                    done(call, JarvisAccessibilityService.instance.showRecents(), null);
                    return;
                }
                case "scroll": {
                    if (needService(call, "scroll")) return;
                    done(call, JarvisAccessibilityService.instance.scroll("up".equals(arg)), null);
                    return;
                }
                case "openApp": {
                    ActionResult res = openAppStatic(ctx(), arg);
                    done(call, res.ok, res.message);
                    return;
                }
                case "torch": {
                    ActionResult res = setTorchStatic(ctx(), "on".equals(arg));
                    done(call, res.ok, res.message);
                    return;
                }
                case "volume": {
                    ActionResult res = adjustVolumeStatic(ctx(), arg);
                    done(call, res.ok, res.message);
                    return;
                }
                case "media": {
                    ActionResult res = dispatchMediaStatic(ctx(), arg);
                    done(call, res.ok, res.message);
                    return;
                }
                case "setup":
                    if ("appinfo".equalsIgnoreCase(arg)) {
                        openAppInfoSettings();
                    } else if ("battery".equalsIgnoreCase(arg)) {
                        openBatterySettings();
                    } else {
                        openAccessibilitySettings();
                    }
                    done(call, true, null);
                    return;
                case "recoverAccessibility": {
                    boolean attempted = JarvisAccessibilityService.tryAutoRecoverAccessibility(ctx());
                    done(call, attempted, attempted
                            ? "Auto-recovery try kiya, 2 second baad status check karo"
                            : "Auto-recovery ke liye ADB se WRITE_SECURE_SETTINGS permission chahiye (optional)");
                    return;
                }
                case "status":
                case "debug": {
                    JarvisAccessibilityService acc = JarvisAccessibilityService.instance;
                    AccessState.State st = AccessState.detect(ctx());
                    String fg = JarvisAccessibilityService.lastExternalPkg != null && !JarvisAccessibilityService.lastExternalPkg.isEmpty()
                            ? JarvisAccessibilityService.lastExternalPkg : "none";
                    String msg;
                    if (st == AccessState.State.CONNECTED && acc != null) {
                        msg = BUILD_TAG + ". " + acc.diagnose(null);
                    } else if (st == AccessState.State.ENABLED_BUT_NOT_CONNECTED) {
                        msg = BUILD_TAG + ". AccessState: ENABLED_BUT_NOT_CONNECTED, foreground: " + fg
                                + ". Accessibility on dikh rahi hai par connect nahi hui. Jarvis ko ek baar off karke phir on karo.";
                    } else {
                        msg = BUILD_TAG + ". AccessState: DISABLED_OR_RESTRICTED, foreground: " + fg
                                + ". Step 1: App Info -> three dots -> Allow restricted settings. Step 2: Accessibility -> Jarvis ON karo. Har naya APK install karne ke baad ye dobara karna padta hai.";
                    }
                    done(call, true, msg);
                    return;
                }
                default:
                    done(call, false, "Ye command mujhe samajh nahi aaya: " + cmd);
            }
        } catch (Exception e) {
            done(call, false, "Kaam mein error: " + e.getMessage());
        }
    }

    /* ---------------- Installed Music App Discovery & Multi-App Playback ---------------- */

    public static class MusicApp {
        public final String packageName;
        public final String label;
        public final String kind; // "youtube", "yt_music", "spotify", "music"

        public MusicApp(String packageName, String label, String kind) {
            this.packageName = packageName;
            this.label = label;
            this.kind = kind;
        }
    }

    /**
     * Phone mein installed sabhi music / YouTube / Vanced / ReVanced / Spotify / JioSaavn / Wynk apps scan karta hai.
     */
    public static List<MusicApp> findInstalledMusicApps(Context c) {
        LinkedHashMap<String, MusicApp> found = new LinkedHashMap<String, MusicApp>();
        try {
            PackageManager pm = c.getPackageManager();
            Intent q = new Intent(Intent.ACTION_MAIN);
            q.addCategory(Intent.CATEGORY_LAUNCHER);
            List<ResolveInfo> launcherApps = pm.queryIntentActivities(q, 0);
            HashMap<String, String> installedLabels = new HashMap<String, String>();
            for (ResolveInfo ri : launcherApps) {
                if (ri == null || ri.activityInfo == null || ri.activityInfo.packageName == null) continue;
                String pkg = ri.activityInfo.packageName;
                if (!installedLabels.containsKey(pkg)) {
                    String lbl = "";
                    try {
                        lbl = String.valueOf(ri.loadLabel(pm)).trim();
                    } catch (Exception ignored) {
                    }
                    installedLabels.put(pkg, lbl);
                }
            }

            // Priority 1: Known popular music & YouTube / Vanced / ReVanced packages
            String[][] known = new String[][]{
                    {"com.google.android.youtube", "YouTube", "youtube"},
                    {"com.vanced.android.youtube", "YouTube Vanced", "youtube"},
                    {"app.revanced.android.youtube", "YouTube ReVanced", "youtube"},
                    {"app.rvx.android.youtube", "YouTube RVX", "youtube"},
                    {"com.google.android.apps.youtube.music", "YouTube Music", "yt_music"},
                    {"com.vanced.android.apps.youtube.music", "Vanced Music", "yt_music"},
                    {"app.revanced.android.apps.youtube.music", "ReVanced Music", "yt_music"},
                    {"app.rvx.android.apps.youtube.music", "RVX Music", "yt_music"},
                    {"com.spotify.music", "Spotify", "spotify"},
                    {"com.spotify.lite", "Spotify Lite", "spotify"},
                    {"com.jio.media.jiobeats", "JioSaavn", "music"},
                    {"com.bsbportal.music", "Wynk Music", "music"},
                    {"com.gaana", "Gaana", "music"},
                    {"com.amazon.mp3", "Amazon Music", "music"},
                    {"com.apple.android.music", "Apple Music", "music"},
                    {"com.soundcloud.android", "SoundCloud", "music"},
                    {"com.moonvideo.android.resso", "Resso", "music"},
                    {"com.hungama.myplay.activity", "Hungama Music", "music"},
                    {"com.zionhuang.music", "InnerTune", "music"},
                    {"it.fast4x.rimusic", "RiMusic", "music"},
                    {"it.vfsfitvnm.vimusic", "ViMusic", "music"},
                    {"com.shadow.blackhole", "BlackHole", "music"},
                    {"oss.krtirtho.spotube", "Spotube", "music"},
                    {"org.schabi.newpipe", "NewPipe", "youtube"},
                    {"org.polymorphicshade.tubular", "Tubular", "youtube"},
                    {"com.github.libretube", "LibreTube", "youtube"}
            };

            for (String[] row : known) {
                String pkg = row[0];
                if (installedLabels.containsKey(pkg) || pm.getLaunchIntentForPackage(pkg) != null) {
                    if (!found.containsKey(pkg)) {
                        found.put(pkg, new MusicApp(pkg, row[1], row[2]));
                    }
                }
            }

            // Priority 2: Dynamic scan for custom/renamed Vanced, ReVanced, RVX, or music players
            for (Map.Entry<String, String> entry : installedLabels.entrySet()) {
                String pkg = entry.getKey();
                if (found.containsKey(pkg)) continue;
                String pkgLow = pkg.toLowerCase(Locale.ROOT);
                String lbl = entry.getValue();
                String lblLow = lbl.toLowerCase(Locale.ROOT);

                // Skip creator/studio/kids/system utility apps
                if (pkgLow.contains("studio") || pkgLow.contains("kids") || pkgLow.contains("manager")
                        || pkgLow.contains("microg") || lblLow.contains("studio") || lblLow.contains("manager")) {
                    continue;
                }

                if (pkgLow.contains("vanced") || pkgLow.contains("revanced") || pkgLow.contains("rvx")
                        || lblLow.contains("vanced") || lblLow.contains("revanced") || lblLow.contains("rvx")) {
                    boolean isMusicVariant = pkgLow.contains("music") || lblLow.contains("music");
                    String niceLabel = lbl;
                    if (niceLabel.isEmpty() || niceLabel.equalsIgnoreCase("youtube")) {
                        niceLabel = pkgLow.contains("revanced") ? "YouTube ReVanced"
                                : (pkgLow.contains("rvx") ? "YouTube RVX" : "YouTube Vanced");
                    }
                    found.put(pkg, new MusicApp(pkg, niceLabel, isMusicVariant ? "yt_music" : "youtube"));
                } else if (lblLow.contains("saavn") || lblLow.contains("wynk") || lblLow.contains("gaana")
                        || lblLow.contains("spotify") || lblLow.contains("soundcloud")
                        || lblLow.contains("innertune") || lblLow.contains("rimusic")
                        || lblLow.contains("vimusic") || lblLow.contains("blackhole")
                        || lblLow.contains("spotube") || lblLow.equals("music")
                        || lblLow.endsWith(" music") || lblLow.startsWith("music ")) {
                    found.put(pkg, new MusicApp(pkg, lbl.isEmpty() ? pkg : lbl, "music"));
                }
            }
        } catch (Exception ignored) {
        }
        return new ArrayList<MusicApp>(found.values());
    }

    /**
     * User ki voice se installed music app match karta hai.
     * "youtube vanished", "youtube vance", "revanced", "rvx" sab Vanced/ReVanced par map hote hain!
     */
    public static MusicApp matchMusicAppInSpeech(String low, List<MusicApp> installed, boolean appSelectionMode) {
        if (low == null || low.trim().isEmpty() || installed == null || installed.isEmpty()) return null;
        String s = low.toLowerCase(Locale.ROOT).trim();

        // 1. Vanced / ReVanced / RVX / NewPipe (check BEFORE plain YouTube!)
        if (s.matches(".*\\b(vanced|vanished|vanish|vance|banced|bance|vansh|vans|revanced|re\\s*vanced|re\\s*vanished|rvx|newpipe|tubular|libretube)\\b.*")) {
            boolean wantMusic = s.matches(".*\\b(music|myuzik)\\b.*");
            MusicApp fallbackVanced = null;
            for (MusicApp a : installed) {
                String p = a.packageName.toLowerCase(Locale.ROOT);
                String l = a.label.toLowerCase(Locale.ROOT);
                boolean isV = p.contains("vanced") || p.contains("revanced") || p.contains("rvx")
                        || p.contains("newpipe") || p.contains("tubular") || p.contains("libretube")
                        || l.contains("vanced") || l.contains("revanced") || l.contains("rvx");
                if (isV) {
                    if (wantMusic && "yt_music".equals(a.kind)) return a;
                    if (!wantMusic && "youtube".equals(a.kind)) return a;
                    if (fallbackVanced == null) fallbackVanced = a;
                }
            }
            if (fallbackVanced != null) return fallbackVanced;
        }

        // 2. YouTube Music
        if (s.matches(".*\\b(youtube\\s*music|you\\s*tube\\s*music|yt\\s*music|vanced\\s*music|revanced\\s*music)\\b.*")) {
            for (MusicApp a : installed) {
                if ("yt_music".equals(a.kind)) return a;
            }
        }

        // 3. Spotify
        if (s.matches(".*\\b(spotify|spotifi|spotfy|ispotify)\\b.*")) {
            for (MusicApp a : installed) {
                if ("spotify".equals(a.kind) || a.label.toLowerCase(Locale.ROOT).contains("spotify")) return a;
            }
        }

        // 4. JioSaavn
        if (s.matches(".*\\b(jiosaavn|jio\\s*saavn|saavn|savan|jio\\s*savan|jio\\s*music)\\b.*")) {
            for (MusicApp a : installed) {
                if (a.label.toLowerCase(Locale.ROOT).contains("saavn") || a.packageName.contains("jiobeats")) return a;
            }
        }

        // 5. Wynk
        if (s.matches(".*\\b(wynk|wink|vink)\\b.*")) {
            for (MusicApp a : installed) {
                if (a.label.toLowerCase(Locale.ROOT).contains("wynk") || a.packageName.contains("bsbportal")) return a;
            }
        }

        // 6. Gaana app (only match bare "gaana" when Mini specifically asked which app!)
        if (s.matches(".*\\b(gaana\\s*app|gana\\s*app)\\b.*")
                || (appSelectionMode && s.matches(".*\\b(gaana|gana)\\b.*"))) {
            for (MusicApp a : installed) {
                if (a.label.equalsIgnoreCase("gaana") || a.packageName.contains("gaana")) return a;
            }
        }

        // 7. Amazon / Apple / SoundCloud / Resso / Hungama / Open-source players
        String[][] extraKeys = new String[][]{
                {"amazon", "amazon"},
                {"apple", "apple"},
                {"soundcloud", "soundcloud"},
                {"sound cloud", "soundcloud"},
                {"resso", "resso"},
                {"hungama", "hungama"},
                {"innertune", "innertune"},
                {"rimusic", "rimusic"},
                {"vimusic", "vimusic"},
                {"blackhole", "blackhole"},
                {"spotube", "spotube"}
        };
        for (String[] ek : extraKeys) {
            if (s.contains(ek[0])) {
                for (MusicApp a : installed) {
                    if (a.label.toLowerCase(Locale.ROOT).contains(ek[1])
                            || a.packageName.toLowerCase(Locale.ROOT).contains(ek[1])) {
                        return a;
                    }
                }
            }
        }

        // 8. Official YouTube (or fallback to Vanced/ReVanced if official YouTube isn't installed)
        if (s.matches(".*\\b(youtube|you\\s*tube|yt|utube|yutyub)\\b.*")) {
            for (MusicApp a : installed) {
                if ("com.google.android.youtube".equals(a.packageName)) return a;
            }
            for (MusicApp a : installed) {
                if ("youtube".equals(a.kind)) return a;
            }
        }

        // 9. Fuzzy label match during app selection (substring + Levenshtein edit distance)
        if (appSelectionMode) {
            String compact = s.replace(" ", "");
            MusicApp fuzzyBest = null;
            int bestDist = 3;
            for (MusicApp a : installed) {
                String lbl = a.label.toLowerCase(Locale.ROOT).trim();
                String lblCompact = lbl.replace(" ", "");
                if (!lbl.isEmpty() && (s.contains(lbl) || compact.contains(lblCompact)
                        || (compact.length() >= 4 && lblCompact.contains(compact)))) {
                    return a;
                }
                if (compact.length() >= 4 && lblCompact.length() >= 4) {
                    int dist = JarvisAccessibilityService.levenshtein(compact, lblCompact);
                    if (dist < bestDist) {
                        bestDist = dist;
                        fuzzyBest = a;
                    }
                    for (String word : lbl.split("\\s+")) {
                        if (word.length() >= 4) {
                            int wd = JarvisAccessibilityService.levenshtein(compact, word);
                            if (wd < bestDist) {
                                bestDist = wd;
                                fuzzyBest = a;
                            }
                        }
                    }
                }
            }
            if (fuzzyBest != null) return fuzzyBest;
        }
        return null;
    }

    /**
     * Kisi bhi installed music/video app (YouTube, Vanced, ReVanced, Spotify, YT Music, JioSaavn, etc.)
     * mein song/query play karta hai.
     */
    public static ActionResult playInMusicAppStatic(Context c, final Handler h, MusicApp app, String query) {
        return playInMusicAppStatic(c, h, app, query, null);
    }

    public static ActionResult playInMusicAppStatic(Context c, final Handler h, MusicApp app, String query,
                                                    final DmCallback onPlayResult) {
        if (app == null) {
            return openYoutubeStatic(c, h, query, onPlayResult);
        }
        String q = query == null ? "" : query.trim();
        Log.d(TAG, "playInMusicAppStatic: app=" + app.label + " (" + app.packageName + ", kind=" + app.kind + ") q='" + q + "'");
        PackageManager pm = c.getPackageManager();
        if (q.isEmpty()) {
            Intent launch = pm.getLaunchIntentForPackage(app.packageName);
            if (launch != null) {
                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                try {
                    c.startActivity(launch);
                    if (onPlayResult != null) {
                        h.postDelayed(new Runnable() {
                            @Override
                            public void run() {
                                onPlayResult.done(true, null);
                            }
                        }, 1800);
                    }
                    return new ActionResult(true, null, app.label);
                } catch (Exception ignored) {
                }
            }
            return new ActionResult(false, app.label + " nahi khul paya", app.label);
        }

        String enc;
        try {
            enc = URLEncoder.encode(q, "UTF-8");
        } catch (Exception e) {
            enc = q;
        }

        // YouTube / YouTube Vanced / ReVanced / RVX
        if ("youtube".equals(app.kind)) {
            boolean launched = false;
            // Attempt 1: YouTube search results URL directly targeted to this package
            try {
                Intent i = new Intent(Intent.ACTION_VIEW,
                        Uri.parse("https://www.youtube.com/results?search_query=" + enc));
                i.setPackage(app.packageName);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                c.startActivity(i);
                launched = true;
                Log.d(TAG, "YouTube search intent launched via ACTION_VIEW for " + app.packageName);
            } catch (Exception e) {
                Log.d(TAG, "YouTube ACTION_VIEW failed for " + app.packageName + ": " + e.getMessage());
            }
            // Attempt 2: MEDIA_PLAY_FROM_SEARCH targeted to this package
            if (!launched) {
                try {
                    Intent i = new Intent(MediaStore.INTENT_ACTION_MEDIA_PLAY_FROM_SEARCH);
                    i.setPackage(app.packageName);
                    i.putExtra(MediaStore.EXTRA_MEDIA_FOCUS, "vnd.android.cursor.item/*");
                    i.putExtra(SearchManager.QUERY, q);
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    c.startActivity(i);
                    launched = true;
                    Log.d(TAG, "YouTube launched via MEDIA_PLAY_FROM_SEARCH for " + app.packageName);
                } catch (Exception ignored) {
                }
            }
            // Attempt 3: ACTION_SEARCH targeted to this package
            if (!launched) {
                try {
                    Intent i = new Intent(Intent.ACTION_SEARCH);
                    i.setPackage(app.packageName);
                    i.putExtra(SearchManager.QUERY, q);
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    c.startActivity(i);
                    launched = true;
                    Log.d(TAG, "YouTube launched via ACTION_SEARCH for " + app.packageName);
                } catch (Exception ignored) {
                }
            }
            if (!launched) {
                return openYoutubeStatic(c, h, q, onPlayResult);
            }
            AccessState.State ytPlayState = AccessState.detect(c);
            if (ytPlayState == AccessState.State.CONNECTED) {
                playFirstMediaLaterStatic(h, app.packageName, q.toLowerCase(Locale.ROOT), 0, onPlayResult);
            } else if (onPlayResult != null) {
                onPlayResult.done(false, AccessState.messageForState(ytPlayState));
            }
            return new ActionResult(true, null, app.label);
        }

        // Spotify / YouTube Music / JioSaavn / Wynk / Gaana / Amazon Music / Apple Music / etc.
        // Attempt 1: Android standard direct voice play intent (auto-plays on Spotify, YT Music, Amazon, etc.)
        try {
            Intent i = new Intent(MediaStore.INTENT_ACTION_MEDIA_PLAY_FROM_SEARCH);
            i.setPackage(app.packageName);
            i.putExtra(MediaStore.EXTRA_MEDIA_FOCUS, "vnd.android.cursor.item/*");
            i.putExtra(SearchManager.QUERY, q);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            c.startActivity(i);
            Log.d(TAG, "Music app launched via MEDIA_PLAY_FROM_SEARCH: " + app.packageName);
            if ("yt_music".equals(app.kind) && AccessState.isConnected(c)) {
                // YT Music kabhi-kabhi search screen par ruk jata hai -> verify & autoplay fallback
                verifyOrClickYtMusicStatic(c, h, app.packageName, q.toLowerCase(Locale.ROOT), onPlayResult);
            } else if (onPlayResult != null) {
                h.postDelayed(new Runnable() {
                    @Override
                    public void run() {
                        onPlayResult.done(true, null);
                    }
                }, 3200);
            }
            return new ActionResult(true, null, app.label);
        } catch (Exception ignored) {
        }

        // Attempt 2: App-specific search deep link
        if ("spotify".equals(app.kind)) {
            try {
                Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("spotify:search:" + enc));
                i.setPackage(app.packageName);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                c.startActivity(i);
                if (onPlayResult != null) {
                    h.postDelayed(new Runnable() {
                        @Override
                        public void run() {
                            onPlayResult.done(true, null);
                        }
                    }, 3000);
                }
                return new ActionResult(true, null, app.label);
            } catch (Exception ignored) {
            }
        } else if ("yt_music".equals(app.kind)) {
            try {
                Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://music.youtube.com/search?q=" + enc));
                i.setPackage(app.packageName);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                c.startActivity(i);
                AccessState.State ytmState = AccessState.detect(c);
                if (ytmState == AccessState.State.CONNECTED) {
                    playFirstMediaLaterStatic(h, app.packageName, q.toLowerCase(Locale.ROOT), 0, onPlayResult);
                } else if (onPlayResult != null) {
                    onPlayResult.done(false, AccessState.messageForState(ytmState));
                }
                return new ActionResult(true, null, app.label);
            } catch (Exception ignored) {
            }
        }

        // Attempt 3: Generic ACTION_SEARCH in that package
        try {
            Intent i = new Intent(Intent.ACTION_SEARCH);
            i.setPackage(app.packageName);
            i.putExtra(SearchManager.QUERY, q);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            c.startActivity(i);
            if (onPlayResult != null) {
                h.postDelayed(new Runnable() {
                    @Override
                    public void run() {
                        onPlayResult.done(true, null);
                    }
                }, 2800);
            }
            return new ActionResult(true, null, app.label);
        } catch (Exception ignored) {
        }

        // Attempt 4: Just launch the app
        try {
            Intent launch = pm.getLaunchIntentForPackage(app.packageName);
            if (launch != null) {
                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                c.startActivity(launch);
                if (onPlayResult != null) {
                    h.postDelayed(new Runnable() {
                        @Override
                        public void run() {
                            onPlayResult.done(true, null);
                        }
                    }, 2200);
                }
                return new ActionResult(true, null, app.label);
            }
        } catch (Exception ignored) {
        }
        return new ActionResult(false, app.label + " mein gaana nahi chal paya", app.label);
    }

    private static void verifyOrClickYtMusicStatic(final Context c, final Handler h, final String targetPkg,
                                                   final String query, final DmCallback onPlayResult) {
        h.postDelayed(new Runnable() {
            @Override
            public void run() {
                AccessState.State st = AccessState.detect(c);
                JarvisAccessibilityService s = JarvisAccessibilityService.instance;
                if (st != AccessState.State.CONNECTED || s == null) {
                    if (onPlayResult != null) onPlayResult.done(false, AccessState.messageForState(st));
                    return;
                }
                if (s.isMediaPlayingOrPlayerOpen(targetPkg)) {
                    Log.d(TAG, "YT Music already playing after MEDIA_PLAY_FROM_SEARCH");
                    if (onPlayResult != null) onPlayResult.done(true, null);
                    return;
                }
                Log.d(TAG, "YT Music did not auto-start, triggering playFirstMediaLaterStatic");
                playFirstMediaLaterStatic(h, targetPkg, query, 1, onPlayResult);
            }
        }, 2800);
    }

    /* ---------------- Shared Static Phone Actions (Plugin + Floating Popup) ---------------- */

    public static ActionResult openYoutubeStatic(Context c, final Handler h, String query) {
        return openYoutubeStatic(c, h, query, null);
    }

    public static ActionResult openYoutubeStatic(Context c, final Handler h, String query, final DmCallback onPlayResult) {
        String q = query == null ? "" : query.trim();
        Intent i;
        if (q.isEmpty()) {
            i = c.getPackageManager().getLaunchIntentForPackage("com.google.android.youtube");
            if (i == null) i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://www.youtube.com"));
        } else {
            String enc;
            try {
                enc = URLEncoder.encode(q, "UTF-8");
            } catch (Exception e) {
                enc = q;
            }
            i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://www.youtube.com/results?search_query=" + enc));
            i.setPackage("com.google.android.youtube");
        }
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            c.startActivity(i);
        } catch (ActivityNotFoundException e) {
            i.setPackage(null);
            try {
                c.startActivity(i);
            } catch (Exception e2) {
                return new ActionResult(false, "YouTube nahi khul paya", "YouTube");
            }
        }
        if (q.isEmpty()) {
            return new ActionResult(true, null, "YouTube");
        }
        AccessState.State ytAcc = AccessState.detect(c);
        if (ytAcc != AccessState.State.CONNECTED) {
            String msg = "YouTube khol diya. " + AccessState.messageForState(ytAcc);
            return new ActionResult(true, msg, "YouTube");
        }
        playFirstMediaLaterStatic(h, "com.google.android.youtube", q.toLowerCase(Locale.ROOT), 0, onPlayResult);
        return new ActionResult(true, null, "YouTube");
    }

    private static void playFirstMediaLaterStatic(final Handler h, final String targetPkg,
                                                  final String query, final int attempt,
                                                  final DmCallback onPlayResult) {
        long delayMs = attempt == 0 ? 2200L : 950L;
        h.postDelayed(new Runnable() {
            @Override
            public void run() {
                JarvisAccessibilityService s = JarvisAccessibilityService.instance;
                if (s == null) {
                    Log.d(TAG, "playFirstMediaLaterStatic[att=" + attempt + "]: accessibility null");
                    if (onPlayResult != null) onPlayResult.done(false, "Accessibility band hai");
                    return;
                }
                // Agar player pehle se khul gaya ya audio chal pada hai to seedha done
                if (attempt >= 1 && s.isMediaPlayingOrPlayerOpen(targetPkg)) {
                    Log.d(TAG, "playFirstMediaLaterStatic[att=" + attempt + "]: media already playing");
                    if (onPlayResult != null) onPlayResult.done(true, null);
                    return;
                }

                boolean clicked = false;
                try {
                    clicked = s.clickFirstMediaItem(targetPkg, query, attempt);
                } catch (Exception e) {
                    Log.d(TAG, "playFirstMediaLaterStatic[att=" + attempt + "] click error: " + e.getMessage());
                }

                if (clicked) {
                    // Delayed verify step: 1.5s baad check karo ki video sach me chala ya nahi
                    Log.d(TAG, "playFirstMediaLaterStatic[att=" + attempt + "]: clicked, scheduling verify");
                    h.postDelayed(new Runnable() {
                        @Override
                        public void run() {
                            JarvisAccessibilityService sv = JarvisAccessibilityService.instance;
                            if (sv == null) {
                                if (onPlayResult != null) onPlayResult.done(true, null);
                                return;
                            }
                            boolean playing = sv.isMediaPlayingOrPlayerOpen(targetPkg);
                            Log.d(TAG, "playFirstMediaLaterStatic verify[att=" + attempt + "]: playing=" + playing);
                            if (playing || attempt >= 6) {
                                if (onPlayResult != null) onPlayResult.done(true, null);
                            } else {
                                // Click ne ad/chip dabaya hoga — dubara try karo
                                playFirstMediaLaterStatic(h, targetPkg, query, attempt + 1, onPlayResult);
                            }
                        }
                    }, 1500L);
                    return;
                }

                if (attempt < 7) {
                    playFirstMediaLaterStatic(h, targetPkg, query, attempt + 1, onPlayResult);
                } else {
                    // Final layered fallback: coordinate tap on first result card (overlay is hidden!)
                    Log.d(TAG, "playFirstMediaLaterStatic: row detection exhausted, trying coordinate tap fallback");
                    boolean tapped = false;
                    try {
                        tapped = s.tapRelativeIfPackage(targetPkg, 0.50f, 0.34f);
                    } catch (Exception ignored) {
                    }
                    h.postDelayed(new Runnable() {
                        @Override
                        public void run() {
                            JarvisAccessibilityService sv = JarvisAccessibilityService.instance;
                            boolean playing = sv != null && sv.isMediaPlayingOrPlayerOpen(targetPkg);
                            if (!playing && sv != null) {
                                Log.d(TAG, "playFirstMediaLaterStatic: 1st coord tap did not start player, trying 2nd coord (0.50, 0.44)");
                                sv.tapRelativeIfPackage(targetPkg, 0.50f, 0.44f);
                                h.postDelayed(new Runnable() {
                                    @Override
                                    public void run() {
                                        JarvisAccessibilityService sv2 = JarvisAccessibilityService.instance;
                                        boolean p2 = sv2 != null && sv2.isMediaPlayingOrPlayerOpen(targetPkg);
                                        Log.d(TAG, "playFirstMediaLaterStatic: final verify playing=" + p2);
                                        if (onPlayResult != null) {
                                            onPlayResult.done(p2, p2 ? null : "Video search khul gaya, par pehla result auto-tap nahi ho paya");
                                        }
                                    }
                                }, 1300L);
                            } else if (onPlayResult != null) {
                                onPlayResult.done(true, null);
                            }
                        }
                    }, tapped ? 1400L : 500L);
                }
            }
        }, delayMs);
    }


    /* ---------------- Instagram DM (accessibility se step-by-step) ---------------- */

    public interface DmCallback {
        void done(boolean ok, String message);
    }

    private static final String IG_PKG = "com.instagram.android";

    /**
     * Instagram kholta hai, inbox (bottom tab ya top icon) -> search -> contact row -> chat -> text + Send.
     * Har step MiniVoice log karta hai aur fail hone par exact step ka Hinglish reason deta hai.
     */
    public static void sendInstagramDmStatic(final Context c, final Handler h, final String name,
                                             final String text, final DmCallback cb) {
        final MiniPersonalStore.ContactResolution resolved = MiniPersonalStore.resolveContact(c, name);
        final String searchTarget = (resolved.target != null && !resolved.target.isEmpty()) ? resolved.target : name;
        final String displayTarget = resolved.resolvedFromSaved
                ? (name + " (" + searchTarget + ")")
                : searchTarget;
        Log.d(TAG, "sendInstagramDmStatic START: spoken='" + name + "' searchTarget='" + searchTarget
                + "' resolvedFromSaved=" + resolved.resolvedFromSaved
                + " textLen=" + (text == null ? 0 : text.length()));
        AccessState.State accSt = AccessState.detect(c);
        if (accSt != AccessState.State.CONNECTED || JarvisAccessibilityService.instance == null) {
            String reason = AccessState.messageForState(accSt);
            Log.d(TAG, "sendInstagramDmStatic ABORT: accessState=" + accSt.name());
            cb.done(false, reason);
            return;
        }
        ActionResult open = openAppStatic(c, "instagram");
        if (!open.ok) {
            Log.d(TAG, "sendInstagramDmStatic: Step 1 Instagram launch failed");
            cb.done(false, open.message != null ? ("Step 1 fail: " + open.message) : "Step 1 fail: Instagram app nahi khul paya");
            return;
        }
        final int[] phase = {0};   // 0=inbox kholo, 1=search bar open+type, 2=contact row dabao, 3=composer text+send
        final int[] tries = {0};
        final int[] searchTapTries = {0};
        final long[] phaseSince = {System.currentTimeMillis()};
        final boolean[] finished = {false};

        final Runnable[] tick = new Runnable[1];
        tick[0] = new Runnable() {
            @Override
            public void run() {
                if (finished[0]) return;
                JarvisAccessibilityService s = JarvisAccessibilityService.instance;
                tries[0]++;
                if (s == null) {
                    finished[0] = true;
                    cb.done(false, "Accessibility service disconnect ho gayi");
                    return;
                }
                if (tries[0] > 42) {
                    finished[0] = true;
                    boolean readable = s.rootForPackage(IG_PKG) != null;
                    String reason;
                    if (!readable) {
                        reason = "Step 1 fail: Instagram ki screen Accessibility se padh nahi pa rahi (saamne app: "
                                + (JarvisAccessibilityService.lastExternalPkg.isEmpty() ? "pata nahi" : JarvisAccessibilityService.lastExternalPkg) + ")";
                    } else if (phase[0] == 0) {
                        reason = "Step 2 fail: Instagram me Messages ya Inbox button nahi mila";
                    } else if (phase[0] == 1) {
                        reason = "Step 3 fail: Instagram inbox me Search box nahi mila ya '" + searchTarget + "' type nahi ho paya";
                    } else if (phase[0] == 2) {
                        reason = "Step 4 fail: Instagram search me '" + displayTarget + "' naam ka contact nahi mila";
                    } else {
                        reason = "Step 5 fail: Chat khul gayi par message box me text nahi likha gaya";
                    }
                    Log.d(TAG, "sendInstagramDmStatic TIMEOUT at phase=" + phase[0] + " readable=" + readable + " reason=" + reason);
                    cb.done(false, reason);
                    return;
                }

                boolean advanced = false;
                try {
                    if (phase[0] == 0) {
                        // Already inside DM inbox?
                        if (s.hasEdit(IG_PKG, "search")
                                || (s.hasLabel(IG_PKG, "ask meta ai or search"))
                                || (s.hasLabel(IG_PKG, "messages") && s.hasLabel(IG_PKG, "search"))) {
                            Log.d(TAG, "DM phase 0: already in Inbox");
                            advanced = true;
                        } else if (s.clickInstagramInbox(IG_PKG)) {
                            Log.d(TAG, "DM phase 0: clicked Instagram Inbox/Messages");
                            advanced = true;
                        } else {
                            Log.d(TAG, "DM phase 0[try=" + tries[0] + "]: inbox button not found yet (root="
                                    + (s.rootForPackage(IG_PKG) != null) + ")");
                        }
                    } else if (phase[0] == 1) {
                        boolean hasSearchEdit = s.hasEdit(IG_PKG, "search");
                        boolean hasAnyEdit = hasSearchEdit || s.hasEdit(IG_PKG, "");
                        if (hasAnyEdit) {
                            String hint = hasSearchEdit ? "search" : "";
                            if (s.typeInto(IG_PKG, hint, searchTarget)) {
                                Log.d(TAG, "DM phase 1: typed '" + searchTarget + "' into search box");
                                advanced = true;
                            }
                        } else {
                            // Instagram inbox ka search bar pehle non-editable hota hai -> tap karo
                            searchTapTries[0]++;
                            boolean tappedBar = s.clickSearchBar(IG_PKG);
                            Log.d(TAG, "DM phase 1[try=" + tries[0] + "]: activating search bar tapped=" + tappedBar
                                    + " (searchTapTries=" + searchTapTries[0] + ")");
                            if (!tappedBar && searchTapTries[0] == 3) {
                                // Agar shayad inbox click miss hua tha to ek baar phir inbox try karo
                                s.clickInstagramInbox(IG_PKG);
                            }
                        }
                    } else if (phase[0] == 2) {
                        // Search results load hone ke liye 1.6s ruko
                        if (System.currentTimeMillis() - phaseSince[0] > 1600) {
                            boolean clickedRow = s.clickResultNamed(IG_PKG, searchTarget);
                            if (!clickedRow && resolved.resolvedFromSaved && name != null && !name.equalsIgnoreCase(searchTarget)) {
                                clickedRow = s.clickResultNamed(IG_PKG, name);
                            }
                            if (clickedRow) {
                                Log.d(TAG, "DM phase 2: clicked contact row for '" + displayTarget + "'");
                                advanced = true;
                            } else {
                                Log.d(TAG, "DM phase 2[try=" + tries[0] + "]: contact row '" + displayTarget + "' not found yet");
                            }
                        }
                    } else if (phase[0] == 3) {
                        if (System.currentTimeMillis() - phaseSince[0] > 1300
                                && s.hasMessageComposer(IG_PKG)) {
                            if (s.typeIntoMessageBox(IG_PKG, text)) {
                                Log.d(TAG, "DM phase 3: typed message text, waiting for Send button");
                                h.postDelayed(new Runnable() {
                                    @Override
                                    public void run() {
                                        JarvisAccessibilityService s2 = JarvisAccessibilityService.instance;
                                        boolean sent = s2 != null && s2.clickInstagramSend(IG_PKG);
                                        Log.d(TAG, "DM phase 3: send attempt1=" + sent);
                                        if (sent) {
                                            finished[0] = true;
                                            cb.done(true, null);
                                            return;
                                        }
                                        // Retry Send button once after 600ms (some IG builds enable Send slightly later)
                                        h.postDelayed(new Runnable() {
                                            @Override
                                            public void run() {
                                                JarvisAccessibilityService s3 = JarvisAccessibilityService.instance;
                                                boolean sent2 = s3 != null && s3.clickInstagramSend(IG_PKG);
                                                Log.d(TAG, "DM phase 3: send attempt2=" + sent2);
                                                finished[0] = true;
                                                cb.done(sent2, sent2 ? null : "Step 6 fail: Message likh diya par Send button nahi mila");
                                            }
                                        }, 600L);
                                    }
                                }, 800L);
                                return;
                            } else {
                                Log.d(TAG, "DM phase 3[try=" + tries[0] + "]: typeIntoMessageBox returned false");
                            }
                        }
                    }
                } catch (Exception e) {
                    Log.d(TAG, "DM phase " + phase[0] + " exception: " + e.getMessage());
                }
                if (advanced) {
                    phase[0]++;
                    phaseSince[0] = System.currentTimeMillis();
                    h.postDelayed(tick[0], 1100L);
                } else {
                    h.postDelayed(tick[0], 850L);
                }
            }
        };
        h.postDelayed(tick[0], 2400L); // Instagram ko khulne do
    }


    /* ---------------- Kisi bhi app ke andar search ---------------- */

    /** Saamne wali app me search icon dabata hai, text likhta hai, Enter dabata hai. */
    public static void searchInAppStatic(final Context c, final Handler h, final String pkg,
                                         final String text, final DmCallback cb) {
        Log.d(TAG, "searchInAppStatic START: pkg=" + pkg + " q='" + text + "'");
        AccessState.State searchAcc = AccessState.detect(c);
        if (searchAcc != AccessState.State.CONNECTED) {
            cb.done(false, AccessState.messageForState(searchAcc));
            return;
        }
        final int[] tries = {0};
        final boolean[] finished = {false};
        final Runnable[] tick = new Runnable[1];
        tick[0] = new Runnable() {
            @Override
            public void run() {
                if (finished[0]) return;
                JarvisAccessibilityService s = JarvisAccessibilityService.instance;
                tries[0]++;
                if (s == null || tries[0] > 12) {
                    finished[0] = true;
                    Log.d(TAG, "searchInAppStatic TIMEOUT for pkg=" + pkg);
                    cb.done(false, "Search box nahi mila");
                    return;
                }
                try {
                    boolean hasBox = s.hasEdit(pkg, "search") || s.hasEdit(pkg, "");
                    if (hasBox) {
                        String hint = s.hasEdit(pkg, "search") ? "search" : "";
                        if (s.typeInto(pkg, hint, text)) {
                            Log.d(TAG, "searchInAppStatic typed query, pressing enter");
                            h.postDelayed(new Runnable() {
                                @Override
                                public void run() {
                                    JarvisAccessibilityService s2 = JarvisAccessibilityService.instance;
                                    boolean ok = false;
                                    if (s2 != null) {
                                        ok = s2.pressEnterInEdit(pkg);
                                        if (!ok) {
                                            ok = s2.clickByLabel(pkg, new String[]{"search", "खोजें"});
                                        }
                                    }
                                    Log.d(TAG, "searchInAppStatic submit ok=" + ok);
                                    finished[0] = true;
                                    cb.done(ok, ok ? null : "Text likh diya, Enter nahi dab paya");
                                }
                            }, 850L);
                            return;
                        }
                    } else {
                        if (!s.clickSearchBar(pkg)) {
                            s.clickByLabel(pkg, new String[]{"search", "search and explore", "search youtube", "खोजें"});
                        }
                    }
                } catch (Exception e) {
                    Log.d(TAG, "searchInAppStatic error: " + e.getMessage());
                }
                h.postDelayed(tick[0], 950L);
            }
        };
        h.postDelayed(tick[0], 450L);
    }

    public static String normalizeAppAlias(String raw) {
        String n = raw == null ? "" : raw.toLowerCase(Locale.ROOT).trim();
        n = n.replaceAll("[^a-z0-9 ]", " ").replaceAll("\\s+", " ").trim();
        switch (n) {
            case "insta":
            case "instaa":
            case "instagrm":
            case "instagraam":
            case "instagramm":
            case "ig":
                return "instagram";
            case "fb":
            case "fesbuk":
            case "faisbuk":
            case "face book":
                return "facebook";
            case "watsapp":
            case "whatsap":
            case "vhatsapp":
            case "vhatsaep":
            case "vhatsap":
            case "whats app":
            case "wa":
                return "whatsapp";
            case "yt":
            case "utube":
            case "yutyub":
            case "you tube":
                return "youtube";
            case "youtube vanced":
            case "youtube vanished":
            case "youtube vanish":
            case "youtube vance":
            case "youtube banced":
            case "youtube vansh":
            case "youtube revanced":
            case "youtube re vanced":
            case "youtube re vanished":
            case "youtube rvx":
            case "vanced":
            case "vanished":
            case "revanced":
            case "rvx":
                return "youtube vanced";
            case "yt music":
            case "you tube music":
                return "youtube music";
            case "saavn":
            case "savan":
            case "jio saavn":
            case "jio savan":
                return "jiosaavn";
            case "wink":
            case "vink":
            case "wynk":
                return "wynk music";
            case "gpay":
            case "g pay":
            case "gugal pe":
            case "googlepay":
                return "google pay";
            case "fonpe":
            case "phone pay":
            case "phone pe":
                return "phonepe";
            case "petiem":
            case "pay tm":
                return "paytm";
            case "krom":
            case "crome":
            case "google chrome":
                return "chrome";
            case "kaimra":
            case "camra":
                return "camera";
            case "gaileri":
            case "galery":
            case "photo":
                return "gallery";
            case "setings":
            case "setting":
                return "settings";
            case "playstore":
            case "ple stor":
                return "play store";
            case "message":
            case "messages":
            case "sms":
                return "messages";
            case "dialer":
            case "call":
            case "caller":
                return "phone";
            case "snap":
            case "snap chat":
                return "snapchat";
            case "tele":
            case "tg":
                return "telegram";
            case "spotifi":
            case "spotfy":
                return "spotify";
            case "pintrest":
            case "pin trest":
                return "pinterest";
            case "rail one":
                return "railone";
            case "calc":
            case "calci":
                return "calculator";
            case "map":
            case "google maps":
                return "maps";
            case "mail":
            case "email":
                return "gmail";
            case "twitter":
            case "x":
                return "x";
            default:
                return n;
        }
    }

    private static String knownPackageFor(String n) {
        switch (n) {
            case "instagram": return "com.instagram.android";
            case "whatsapp": return "com.whatsapp";
            case "facebook": return "com.facebook.katana";
            case "youtube": return "com.google.android.youtube";
            case "youtube music": return "com.google.android.apps.youtube.music";
            case "chrome": return "com.android.chrome";
            case "telegram": return "org.telegram.messenger";
            case "snapchat": return "com.snapchat.android";
            case "spotify": return "com.spotify.music";
            case "jiosaavn": return "com.jio.media.jiobeats";
            case "wynk music": return "com.bsbportal.music";
            case "gaana": return "com.gaana";
            case "pinterest": return "com.pinterest";
            case "gmail": return "com.google.android.gm";
            case "maps": return "com.google.android.apps.maps";
            case "play store": return "com.android.vending";
            case "google pay": return "com.google.android.apps.nbu.paisa.user";
            case "phonepe": return "com.phonepe.app";
            case "paytm": return "net.one97.paytm";
            case "netflix": return "com.netflix.mediaclient";
            case "x": return "com.twitter.android";
            default: return null;
        }
    }

    private static ResolveInfo findBestApp(PackageManager pm, List<ResolveInfo> apps, String n) {
        ResolveInfo best = null;
        int bestScore = 0;
        String nCompact = n.replace(" ", "");
        for (ResolveInfo ri : apps) {
            if (ri == null || ri.activityInfo == null) continue;
            String label = String.valueOf(ri.loadLabel(pm)).toLowerCase(Locale.ROOT).trim();
            String labelCompact = label.replace(" ", "");
            int score = 0;
            if (label.equals(n) || labelCompact.equals(nCompact)) score = 6;
            else if (label.startsWith(n) || labelCompact.startsWith(nCompact)) score = 5;
            else if (label.contains(n) || labelCompact.contains(nCompact)) score = 4;
            else if (n.length() >= 4 && ri.activityInfo.packageName.toLowerCase(Locale.ROOT).contains(nCompact)) score = 3;
            else if (nCompact.length() >= 4 && labelCompact.length() >= 4) {
                int maxDist = nCompact.length() <= 5 ? 1 : 2;
                int dist = JarvisAccessibilityService.levenshtein(nCompact, labelCompact);
                if (dist <= maxDist) {
                    score = 3 - dist;
                } else {
                    for (String word : label.split("\\s+")) {
                        if (word.length() >= 4 && JarvisAccessibilityService.levenshtein(nCompact, word) <= maxDist) {
                            score = 2;
                            break;
                        }
                    }
                }
            }
            if (score > bestScore) {
                bestScore = score;
                best = ri;
            }
        }
        return best;
    }

    public static ActionResult openAppStatic(Context c, String name) {
        String n = normalizeAppAlias(name);
        if (n.isEmpty()) {
            return new ActionResult(false, "Kaun sa app kholun?", "");
        }
        if ("settings".equals(n)) {
            try {
                Intent i = new Intent(Settings.ACTION_SETTINGS);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                c.startActivity(i);
                return new ActionResult(true, null, "Settings");
            } catch (Exception ignored) {
            }
        }
        PackageManager pm = c.getPackageManager();
        // Fast path for YouTube Vanced / ReVanced / RVX
        if ("youtube vanced".equals(n)) {
            String[] vancedPkgs = {
                    "com.vanced.android.youtube",
                    "app.revanced.android.youtube",
                    "app.rvx.android.youtube"
            };
            for (String vp : vancedPkgs) {
                Intent launch = pm.getLaunchIntentForPackage(vp);
                if (launch != null) {
                    launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    c.startActivity(launch);
                    return new ActionResult(true, null, "YouTube Vanced");
                }
            }
        }
        // Fast path: direct package launch for popular apps
        String directPkg = knownPackageFor(n);
        if (directPkg != null) {
            Intent launch = pm.getLaunchIntentForPackage(directPkg);
            if (launch != null) {
                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                c.startActivity(launch);
                String nice = Character.toUpperCase(n.charAt(0)) + n.substring(1);
                return new ActionResult(true, null, nice);
            }
        }
        Intent q = new Intent(Intent.ACTION_MAIN);
        q.addCategory(Intent.CATEGORY_LAUNCHER);
        List<ResolveInfo> apps = pm.queryIntentActivities(q, 0);
        ResolveInfo hit = findBestApp(pm, apps, n);
        if (hit == null && "gallery".equals(n)) hit = findBestApp(pm, apps, "photos");
        if (hit == null && "x".equals(n)) hit = findBestApp(pm, apps, "twitter");
        if (hit == null && "facebook".equals(n)) hit = findBestApp(pm, apps, "lite");
        if (hit == null) {
            if (!MiniNlu.isSafeAppCandidate(name)) {
                return new ActionResult(false, "Samajh nahi aaya, kya karna hai?", name);
            }
            return new ActionResult(false, "'" + name + "' naam ka app nahi mila", name);
        }
        String pkg = hit.activityInfo.packageName;
        String label = String.valueOf(hit.loadLabel(pm));
        Intent launch = pm.getLaunchIntentForPackage(pkg);
        if (launch == null) {
            return new ActionResult(false, "'" + label + "' khul nahi paya", label);
        }
        launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        c.startActivity(launch);
        return new ActionResult(true, null, label);
    }

    public static ActionResult setTorchStatic(Context c, boolean on) {
        try {
            CameraManager cm = (CameraManager) c.getSystemService(Context.CAMERA_SERVICE);
            String id = null;
            for (String cid : cm.getCameraIdList()) {
                CameraCharacteristics ch = cm.getCameraCharacteristics(cid);
                Boolean flash = ch.get(CameraCharacteristics.FLASH_INFO_AVAILABLE);
                Integer facing = ch.get(CameraCharacteristics.LENS_FACING);
                if (flash != null && flash && facing != null && facing == CameraCharacteristics.LENS_FACING_BACK) {
                    id = cid;
                    break;
                }
            }
            if (id == null) {
                return new ActionResult(false, "Is phone mein torch nahi mili", "Torch");
            }
            cm.setTorchMode(id, on);
            return new ActionResult(true, null, on ? "Torch on" : "Torch off");
        } catch (Exception e) {
            return new ActionResult(false, "Torch nahi chal paayi", "Torch");
        }
    }

    public static ActionResult adjustVolumeStatic(Context c, String how) {
        AudioManager am = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
        if (am == null) return new ActionResult(false, "Volume control nahi mila", "Volume");
        int max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
        switch (how) {
            case "mute":
                am.setStreamVolume(AudioManager.STREAM_MUSIC, 0, AudioManager.FLAG_SHOW_UI);
                break;
            case "max":
                am.setStreamVolume(AudioManager.STREAM_MUSIC, max, AudioManager.FLAG_SHOW_UI);
                break;
            case "down":
                am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_LOWER, 0);
                am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_LOWER, AudioManager.FLAG_SHOW_UI);
                break;
            default:
                am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_RAISE, 0);
                am.adjustStreamVolume(AudioManager.STREAM_MUSIC, AudioManager.ADJUST_RAISE, AudioManager.FLAG_SHOW_UI);
        }
        return new ActionResult(true, null, "Volume");
    }

    public static ActionResult dispatchMediaStatic(Context c, String what) {
        AudioManager am = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
        if (am == null) return new ActionResult(false, "Media control nahi mila", "Media");
        int code = "next".equals(what) ? KeyEvent.KEYCODE_MEDIA_NEXT
                : "prev".equals(what) ? KeyEvent.KEYCODE_MEDIA_PREVIOUS
                : "pause".equals(what) ? KeyEvent.KEYCODE_MEDIA_PAUSE
                : "play".equals(what) ? KeyEvent.KEYCODE_MEDIA_PLAY
                : KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE;
        am.dispatchMediaKeyEvent(new KeyEvent(KeyEvent.ACTION_DOWN, code));
        am.dispatchMediaKeyEvent(new KeyEvent(KeyEvent.ACTION_UP, code));
        return new ActionResult(true, null, "Media");
    }

    /* ---------------- Google login (native) ---------------- */

    @PluginMethod
    public void googleSignIn(final PluginCall call) {
        final String clientId = call.getString("clientId", "");
        if (clientId == null || clientId.isEmpty()) {
            call.reject("Web client ID missing");
            return;
        }
        final Activity act = getActivity();
        if (act == null) {
            call.reject("Activity nahi mili");
            return;
        }
        act.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                try {
                    CredentialManager cm = CredentialManager.create(act);
                    GetGoogleIdOption opt = new GetGoogleIdOption.Builder()
                            .setFilterByAuthorizedAccounts(false)
                            .setServerClientId(clientId)
                            .setAutoSelectEnabled(false)
                            .build();
                    GetCredentialRequest req = new GetCredentialRequest.Builder()
                            .addCredentialOption(opt)
                            .build();
                    cm.getCredentialAsync(act, req, null, ContextCompat.getMainExecutor(act),
                            new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                                @Override
                                public void onResult(GetCredentialResponse result) {
                                    Credential cred = result.getCredential();
                                    if (cred instanceof CustomCredential
                                            && GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(cred.getType())) {
                                        try {
                                            GoogleIdTokenCredential g = GoogleIdTokenCredential.createFrom(((CustomCredential) cred).getData());
                                            JSObject r = new JSObject();
                                            r.put("idToken", g.getIdToken());
                                            r.put("email", g.getId());
                                            call.resolve(r);
                                        } catch (Exception e) {
                                            call.reject("Google token padh nahi paya: " + e.getMessage());
                                        }
                                    } else {
                                        call.reject("Google credential nahi mila");
                                    }
                                }

                                @Override
                                public void onError(GetCredentialException e) {
                                    String m = e.getMessage();
                                    call.reject(m == null || m.isEmpty() ? "Google login cancel ya fail hua" : m);
                                }
                            });
                } catch (Exception e) {
                    call.reject("Google login shuru nahi hua: " + e.getMessage());
                }
            }
        });
    }

    /* ---------------- bolkar text lena (Android ka speech dialog) ---------------- */

    @PluginMethod
    public void listen(PluginCall call) {
        String lang = call.getString("lang", "hi-IN");
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        i.putExtra(RecognizerIntent.EXTRA_PROMPT, "Bolo…");
        try {
            startActivityForResult(call, i, "speechResult");
        } catch (ActivityNotFoundException e) {
            call.reject("Is phone mein speech service nahi mili");
        }
    }

    @ActivityCallback
    private void speechResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        String text = "";
        if (result.getResultCode() == Activity.RESULT_OK && result.getData() != null) {
            ArrayList<String> list = result.getData().getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (list != null && !list.isEmpty()) text = list.get(0);
        }
        JSObject r = new JSObject();
        r.put("text", text);
        call.resolve(r);
    }

    /* ---------------- Step 6: Nicknames (mini_contacts) & Routines (mini_routines) ---------------- */

    @PluginMethod
    public void getContacts(PluginCall call) {
        JSObject r = new JSObject();
        r.put("json", MiniPersonalStore.getContactsJson(ctx()));
        call.resolve(r);
    }

    @PluginMethod
    public void saveContacts(PluginCall call) {
        String json = call.getString("json", "[]");
        boolean ok = MiniPersonalStore.saveContactsJson(ctx(), json);
        JSObject r = new JSObject();
        r.put("ok", ok);
        r.put("json", MiniPersonalStore.getContactsJson(ctx()));
        call.resolve(r);
    }

    @PluginMethod
    public void getRoutines(PluginCall call) {
        JSObject r = new JSObject();
        r.put("json", MiniPersonalStore.getRoutinesJson(ctx()));
        call.resolve(r);
    }

    @PluginMethod
    public void saveRoutines(PluginCall call) {
        String json = call.getString("json", "[]");
        boolean ok = MiniPersonalStore.saveRoutinesJson(ctx(), json);
        JSObject r = new JSObject();
        r.put("ok", ok);
        r.put("json", MiniPersonalStore.getRoutinesJson(ctx()));
        call.resolve(r);
    }

    @PluginMethod
    public void runRoutine(PluginCall call) {
        String name = call.getString("name", "");
        MiniPersonalStore.Routine found = null;
        for (MiniPersonalStore.Routine rt : MiniPersonalStore.loadRoutines(ctx())) {
            if (rt.name.equalsIgnoreCase(name.trim())) {
                found = rt;
                break;
            }
        }
        if (found == null) {
            done(call, false, "Routine '" + name + "' nahi mila");
            return;
        }
        String summary = executeRoutineStatic(ctx(), main, found);
        done(call, true, summary);
    }

    /**
     * Executes every action in a MiniPersonalStore.Routine in order
     * (torch_off, music_pause, set_alarm HH:MM, set_timer N, open_app X, volume N).
     */
    public static String executeRoutineStatic(final Context c, final Handler h, final MiniPersonalStore.Routine routine) {
        if (c == null || routine == null || routine.actions.isEmpty()) {
            return "Routine me koi action nahi hai.";
        }
        final Context appCtx = c.getApplicationContext();
        List<String> doneSteps = new ArrayList<String>();
        long intentDelayMs = 0L;

        for (final MiniPersonalStore.RoutineAction act : routine.actions) {
            if (act == null || act.type == null) continue;
            Log.d(TAG, "executeRoutineStatic[" + routine.name + "]: type=" + act.type + " val='" + act.value + "'");
            try {
                if (MiniPersonalStore.ACT_TORCH_OFF.equals(act.type)) {
                    setTorchStatic(appCtx, false);
                    doneSteps.add("torch off");
                } else if (MiniPersonalStore.ACT_MUSIC_PAUSE.equals(act.type)) {
                    dispatchMediaStatic(appCtx, "pause");
                    doneSteps.add("music pause");
                } else if (MiniPersonalStore.ACT_VOLUME.equals(act.type)) {
                    int pct = 20;
                    try {
                        pct = Integer.parseInt(act.value.replaceAll("[^0-9]", ""));
                    } catch (Exception ignored) {
                    }
                    if (pct < 0) pct = 0;
                    if (pct > 100) pct = 100;
                    setVolumePercentStatic(appCtx, pct, AudioManager.STREAM_MUSIC);
                    doneSteps.add("volume " + pct + "%");
                } else if (MiniPersonalStore.ACT_SET_TIMER.equals(act.type)) {
                    int mins = 25;
                    try {
                        mins = Integer.parseInt(act.value.replaceAll("[^0-9]", ""));
                    } catch (Exception ignored) {
                    }
                    if (mins <= 0) mins = 25;
                    final int secs = mins * 60;
                    final long d = intentDelayMs;
                    intentDelayMs += 450L;
                    Runnable runTimer = new Runnable() {
                        @Override
                        public void run() {
                            try {
                                Intent ti = new Intent(android.provider.AlarmClock.ACTION_SET_TIMER);
                                ti.putExtra(android.provider.AlarmClock.EXTRA_LENGTH, secs);
                                ti.putExtra(android.provider.AlarmClock.EXTRA_SKIP_UI, true);
                                ti.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                                appCtx.startActivity(ti);
                            } catch (Exception e) {
                                Log.d(TAG, "routine set_timer error: " + e.getMessage());
                            }
                        }
                    };
                    if (h != null && d > 0L) h.postDelayed(runTimer, d);
                    else runTimer.run();
                    doneSteps.add(mins + " min timer");
                } else if (MiniPersonalStore.ACT_SET_ALARM.equals(act.type)) {
                    int hh = 7;
                    int mm = 0;
                    try {
                        String[] parts = act.value.split(":");
                        if (parts.length >= 1) hh = Integer.parseInt(parts[0].replaceAll("[^0-9]", ""));
                        if (parts.length >= 2) mm = Integer.parseInt(parts[1].replaceAll("[^0-9]", ""));
                    } catch (Exception ignored) {
                    }
                    if (hh < 0 || hh > 23) hh = 7;
                    if (mm < 0 || mm > 59) mm = 0;
                    final int fH = hh;
                    final int fM = mm;
                    final long d = intentDelayMs;
                    intentDelayMs += 450L;
                    Runnable runAlarm = new Runnable() {
                        @Override
                        public void run() {
                            try {
                                Intent ai = new Intent(android.provider.AlarmClock.ACTION_SET_ALARM);
                                ai.putExtra(android.provider.AlarmClock.EXTRA_HOUR, fH);
                                ai.putExtra(android.provider.AlarmClock.EXTRA_MINUTES, fM);
                                ai.putExtra(android.provider.AlarmClock.EXTRA_SKIP_UI, true);
                                ai.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                                appCtx.startActivity(ai);
                            } catch (Exception e) {
                                Log.d(TAG, "routine set_alarm error: " + e.getMessage());
                            }
                        }
                    };
                    if (h != null && d > 0L) h.postDelayed(runAlarm, d);
                    else runAlarm.run();
                    doneSteps.add(String.format(Locale.ENGLISH, "alarm %02d:%02d", fH, fM));
                } else if (MiniPersonalStore.ACT_OPEN_APP.equals(act.type) && !act.value.isEmpty()) {
                    final String appNm = act.value;
                    final long d = intentDelayMs + 250L;
                    intentDelayMs += 550L;
                    Runnable runApp = new Runnable() {
                        @Override
                        public void run() {
                            openAppStatic(appCtx, appNm);
                        }
                    };
                    if (h != null) h.postDelayed(runApp, d);
                    else runApp.run();
                    doneSteps.add(appNm + " open");
                }
            } catch (Exception e) {
                Log.d(TAG, "executeRoutineStatic action error: " + e.getMessage());
            }
        }

        if (doneSteps.isEmpty()) {
            return routine.name + " routine me koi valid action nahi mila.";
        }
        StringBuilder sb = new StringBuilder();
        sb.append(routine.name).append(" routine chala diya: ");
        for (int i = 0; i < doneSteps.size(); i++) {
            if (i > 0) sb.append(", ");
            sb.append(doneSteps.get(i));
        }
        sb.append(".");
        Log.d(TAG, "executeRoutineStatic DONE: " + sb.toString());
        return sb.toString();
    }

    /* ---------------- Full-Phone Voice Control Static Automations ---------------- */

    /** WhatsApp (normal ya Business) khol kar contact dhoondh kar message bhejta hai. */
    public static void sendWhatsAppDmStatic(final Context c, final Handler h, final String name,
                                            final String text, final DmCallback cb) {
        Log.d(TAG, "sendWhatsAppDmStatic START: name='" + name + "'");
        AccessState.State waAcc = AccessState.detect(c);
        if (waAcc != AccessState.State.CONNECTED) {
            cb.done(false, AccessState.messageForState(waAcc));
            return;
        }
        PackageManager pm = c.getPackageManager();
        String pkg = "com.whatsapp";
        Intent launch = pm.getLaunchIntentForPackage(pkg);
        if (launch == null) {
            pkg = "com.whatsapp.w4b";
            launch = pm.getLaunchIntentForPackage(pkg);
        }
        if (launch == null) {
            cb.done(false, "WhatsApp is phone me install nahi mila");
            return;
        }
        final String waPkg = pkg;
        try {
            launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            c.startActivity(launch);
        } catch (Exception e) {
            cb.done(false, "WhatsApp nahi khul paya");
            return;
        }

        final int[] phase = {0}; // 0=search bar open+type, 1=click contact row, 2=type message + send
        final int[] tries = {0};
        final long[] phaseSince = {System.currentTimeMillis()};
        final boolean[] finished = {false};
        final Runnable[] tick = new Runnable[1];
        tick[0] = new Runnable() {
            @Override
            public void run() {
                if (finished[0]) return;
                JarvisAccessibilityService s = JarvisAccessibilityService.instance;
                tries[0]++;
                if (s == null) {
                    finished[0] = true;
                    cb.done(false, "Accessibility service disconnect ho gayi");
                    return;
                }
                if (tries[0] > 38) {
                    finished[0] = true;
                    String reason;
                    if (s.rootForPackage(waPkg) == null) {
                        reason = "WhatsApp ki screen Accessibility se padh nahi pa rahi";
                    } else if (phase[0] == 0) {
                        reason = "WhatsApp me Search box nahi mila";
                    } else if (phase[0] == 1) {
                        reason = "WhatsApp me '" + name + "' naam ka contact nahi mila";
                    } else {
                        reason = "WhatsApp chat me message box nahi mila";
                    }
                    cb.done(false, reason);
                    return;
                }
                boolean advanced = false;
                try {
                    if (phase[0] == 0) {
                        if (s.hasEdit(waPkg, "search") || s.hasEdit(waPkg, "ask meta") || s.hasEdit(waPkg, "")) {
                            String hint = s.hasEdit(waPkg, "search") ? "search" : "";
                            if (s.typeInto(waPkg, hint, name)) {
                                Log.d(TAG, "WA phase 0: typed '" + name + "'");
                                advanced = true;
                            }
                        } else {
                            if (!s.clickByViewId(waPkg, new String[]{
                                    waPkg + ":id/menuitem_search", waPkg + ":id/my_search_bar", waPkg + ":id/search_src_text"
                            })) {
                                s.clickSearchBar(waPkg);
                            }
                        }
                    } else if (phase[0] == 1) {
                        if (System.currentTimeMillis() - phaseSince[0] > 1400) {
                            if (s.clickResultNamed(waPkg, name)) {
                                Log.d(TAG, "WA phase 1: clicked contact '" + name + "'");
                                advanced = true;
                            }
                        }
                    } else if (phase[0] == 2) {
                        if (System.currentTimeMillis() - phaseSince[0] > 1200 && s.hasMessageComposer(waPkg)) {
                            if (s.typeIntoMessageBox(waPkg, text)) {
                                Log.d(TAG, "WA phase 2: typed message, clicking Send");
                                h.postDelayed(new Runnable() {
                                    @Override
                                    public void run() {
                                        JarvisAccessibilityService s2 = JarvisAccessibilityService.instance;
                                        boolean sent = s2 != null && s2.clickWhatsAppSend(waPkg);
                                        finished[0] = true;
                                        cb.done(sent, sent ? null : "WhatsApp par text likh diya par Send button nahi mila");
                                    }
                                }, 750L);
                                return;
                            }
                        }
                    }
                } catch (Exception e) {
                    Log.d(TAG, "WA phase " + phase[0] + " error: " + e.getMessage());
                }
                if (advanced) {
                    phase[0]++;
                    phaseSince[0] = System.currentTimeMillis();
                    h.postDelayed(tick[0], 1050L);
                } else {
                    h.postDelayed(tick[0], 850L);
                }
            }
        };
        h.postDelayed(tick[0], 2000L);
    }

    /** Phone/Dialer app khol kar contact naam search karke Call button dabata hai (bina READ_CONTACTS permission ke). */
    public static void callContactByNameStatic(final Context c, final Handler h, final String contactName,
                                               final DmCallback cb) {
        Log.d(TAG, "callContactByNameStatic START: name='" + contactName + "'");
        AccessState.State callAcc = AccessState.detect(c);
        if (callAcc != AccessState.State.CONNECTED) {
            cb.done(false, AccessState.messageForState(callAcc));
            return;
        }
        try {
            Intent i = new Intent(Intent.ACTION_DIAL);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            c.startActivity(i);
        } catch (Exception e) {
            cb.done(false, "Phone dialer nahi khul paya");
            return;
        }
        final int[] phase = {0}; // 0=search contact, 1=click result, 2=click call button
        final int[] tries = {0};
        final long[] phaseSince = {System.currentTimeMillis()};
        final boolean[] finished = {false};
        final Runnable[] tick = new Runnable[1];
        tick[0] = new Runnable() {
            @Override
            public void run() {
                if (finished[0]) return;
                JarvisAccessibilityService s = JarvisAccessibilityService.instance;
                tries[0]++;
                if (s == null || tries[0] > 26) {
                    finished[0] = true;
                    cb.done(false, phase[0] == 0
                            ? "Phone app me contact search box nahi mila"
                            : contactName + " naam ka contact dialer me nahi mila");
                    return;
                }
                String curPkg = JarvisAccessibilityService.lastExternalPkg;
                boolean advanced = false;
                try {
                    if (phase[0] == 0) {
                        if (s.typeIntoActiveField(contactName, false)) {
                            advanced = true;
                        } else {
                            if (!s.clickSearchBar(curPkg)) {
                                s.clickAnythingOnScreen("search contacts");
                            }
                        }
                    } else if (phase[0] == 1) {
                        if (System.currentTimeMillis() - phaseSince[0] > 1200) {
                            if (s.clickResultNamed(curPkg, contactName) || s.clickAnythingOnScreen(contactName)) {
                                advanced = true;
                            }
                        }
                    } else if (phase[0] == 2) {
                        if (System.currentTimeMillis() - phaseSince[0] > 900) {
                            boolean dialed = s.clickAnythingOnScreen("call")
                                    || s.clickByLabel(curPkg, new String[]{"call", "phone", "dial", "कॉल"});
                            finished[0] = true;
                            cb.done(dialed, dialed ? null : contactName + " ka contact khul gaya, Call button dabao");
                            return;
                        }
                    }
                } catch (Exception e) {
                    Log.d(TAG, "callContact phase " + phase[0] + " error: " + e.getMessage());
                }
                if (advanced) {
                    phase[0]++;
                    phaseSince[0] = System.currentTimeMillis();
                    h.postDelayed(tick[0], 1000L);
                } else {
                    h.postDelayed(tick[0], 800L);
                }
            }
        };
        h.postDelayed(tick[0], 1600L);
    }

    /** Quick Settings panel neeche khinch kar Wi-Fi / Bluetooth / Data / Hotspot / Airplane tile toggle karta hai. */
    public static void toggleQuickSettingStatic(final Context c, final Handler h, final String[] tileLabels,
                                                final String fallbackAction, final DmCallback cb) {
        AccessState.State qsAcc = AccessState.detect(c);
        JarvisAccessibilityService s = JarvisAccessibilityService.instance;
        if (qsAcc != AccessState.State.CONNECTED || s == null) {
            if (fallbackAction != null) {
                try {
                    Intent i = new Intent(fallbackAction);
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    c.startActivity(i);
                } catch (Exception ignored) {
                }
            }
            cb.done(false, AccessState.messageForState(qsAcc));
            return;
        }
        s.openQuickSettings();
        h.postDelayed(new Runnable() {
            @Override
            public void run() {
                JarvisAccessibilityService s2 = JarvisAccessibilityService.instance;
                boolean ok = s2 != null && s2.clickQuickSettingTile(tileLabels);
                if (ok) {
                    h.postDelayed(new Runnable() {
                        @Override
                        public void run() {
                            JarvisAccessibilityService s3 = JarvisAccessibilityService.instance;
                            if (s3 != null) s3.goBack();
                            cb.done(true, null);
                        }
                    }, 550L);
                } else {
                    if (s2 != null) s2.goBack();
                    if (fallbackAction != null) {
                        try {
                            Intent i = new Intent(fallbackAction);
                            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            c.startActivity(i);
                            cb.done(true, "Settings khol di hai");
                            return;
                        } catch (Exception ignored) {
                        }
                    }
                    cb.done(false, "Quick Settings me ye button nahi mila");
                }
            }
        }, 780L);
    }

    /** Phone ka Ringer Mode (silent / vibrate / normal) set karta hai. */
    public static ActionResult setRingerModeStatic(Context c, String mode) {
        try {
            AudioManager am = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
            if (am == null) return new ActionResult(false, "Audio service nahi mili", null);
            if ("vibrate".equals(mode)) {
                am.setRingerMode(AudioManager.RINGER_MODE_VIBRATE);
                return new ActionResult(true, "Phone vibrate mode par kar diya", null);
            } else if ("normal".equals(mode)) {
                am.setRingerMode(AudioManager.RINGER_MODE_NORMAL);
                return new ActionResult(true, "Phone ring mode par kar diya", null);
            } else {
                am.setRingerMode(AudioManager.RINGER_MODE_SILENT);
                return new ActionResult(true, "Phone silent kar diya", null);
            }
        } catch (SecurityException se) {
            // Android DND policy restriction -> fallback to Vibrate or Sound Settings
            try {
                AudioManager am = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
                if (am != null && "silent".equals(mode)) {
                    am.setRingerMode(AudioManager.RINGER_MODE_VIBRATE);
                    return new ActionResult(true, "Silent ke liye DND permission lagti hai, isliye vibrate mode kar diya", null);
                }
            } catch (Exception ignored) {
            }
            try {
                Intent i = new Intent(Settings.ACTION_SOUND_SETTINGS);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                c.startActivity(i);
            } catch (Exception ignored) {
            }
            return new ActionResult(false, "Sound settings khol di hai, wahan se silent kar lo", null);
        } catch (Exception e) {
            return new ActionResult(false, "Do Not Disturb permission ke bina ringer mode nahi badal paya", null);
        }
    }

    /** Exact percentage (0..100) par kisi bhi audio stream ka volume set karta hai. */
    public static ActionResult setVolumePercentStatic(Context c, int percent, int streamType) {
        try {
            AudioManager am = (AudioManager) c.getSystemService(Context.AUDIO_SERVICE);
            if (am == null) return new ActionResult(false, "Audio service nahi mili", null);
            int p = Math.max(0, Math.min(100, percent));
            int max = am.getStreamMaxVolume(streamType);
            int target = Math.round((max * p) / 100f);
            am.setStreamVolume(streamType, target, AudioManager.FLAG_SHOW_UI);
            return new ActionResult(true, "Volume " + p + " percent kar diya", null);
        } catch (Exception e) {
            return new ActionResult(false, "Audio service busy hai — volume set nahi ho paya", null);
        }
    }

    /** Camera kholta hai (photo / selfie / video) aur autoCapture=true hone par shutter dabata hai. */
    public static void openCameraStatic(final Context c, final Handler h, boolean video, boolean front,
                                        final boolean autoCapture, final DmCallback cb) {
        try {
            Intent i = new Intent(video
                    ? MediaStore.INTENT_ACTION_VIDEO_CAMERA
                    : MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA);
            if (front) {
                i.putExtra("android.intent.extras.CAMERA_FACING", 1);
                i.putExtra("android.intent.extras.LENS_FACING_FRONT", 1);
                i.putExtra("android.intent.extra.USE_FRONT_CAMERA", true);
            }
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            c.startActivity(i);
        } catch (Exception e) {
            cb.done(false, "Camera nahi khul paya");
            return;
        }
        if (!autoCapture) {
            cb.done(true, null);
            return;
        }
        h.postDelayed(new Runnable() {
            @Override
            public void run() {
                AccessState.State camAcc = AccessState.detect(c);
                JarvisAccessibilityService s = JarvisAccessibilityService.instance;
                if (camAcc != AccessState.State.CONNECTED || s == null) {
                    cb.done(true, "Camera khol diya, photo khinchne ke liye button dabao");
                    return;
                }
                boolean clicked = s.clickCameraShutter();
                cb.done(clicked, clicked ? null : "Camera khul gaya, shutter button dabao");
            }
        }, 2300L);
    }
}
