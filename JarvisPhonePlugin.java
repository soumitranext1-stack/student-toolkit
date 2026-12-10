package __APP_ID__;

import android.Manifest;
import android.app.Activity;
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
import android.provider.Settings;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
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
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;

import com.google.android.libraries.identity.googleid.GetGoogleIdOption;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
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
            char ch = (char) cp;
            if (ch == '*' || ch == '_' || ch == '`' || ch == '#' || ch == '~') continue;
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

    /** Devanagari Hindi speech output ko Roman Hinglish me badalta hai (e.g. "इंस्टा ओपन करो" -> "insta open karo"). */
    private static final Map<Character, String> DEVA_CONS = new HashMap<Character, String>();
    private static final Map<Character, String> DEVA_VOW = new HashMap<Character, String>();
    private static final Map<Character, String> DEVA_MATRA = new HashMap<Character, String>();
    static {
        DEVA_CONS.put('क', "k"); DEVA_CONS.put('ख', "kh"); DEVA_CONS.put('ग', "g"); DEVA_CONS.put('घ', "gh"); DEVA_CONS.put('ङ', "ng");
        DEVA_CONS.put('च', "ch"); DEVA_CONS.put('छ', "chh"); DEVA_CONS.put('ज', "j"); DEVA_CONS.put('झ', "jh"); DEVA_CONS.put('ञ', "n");
        DEVA_CONS.put('ट', "t"); DEVA_CONS.put('ठ', "th"); DEVA_CONS.put('ड', "d"); DEVA_CONS.put('ढ', "dh"); DEVA_CONS.put('ण', "n");
        DEVA_CONS.put('त', "t"); DEVA_CONS.put('थ', "th"); DEVA_CONS.put('द', "d"); DEVA_CONS.put('ध', "dh"); DEVA_CONS.put('न', "n");
        DEVA_CONS.put('प', "p"); DEVA_CONS.put('फ', "ph"); DEVA_CONS.put('ब', "b"); DEVA_CONS.put('भ', "bh"); DEVA_CONS.put('म', "m");
        DEVA_CONS.put('य', "y"); DEVA_CONS.put('र', "r"); DEVA_CONS.put('ल', "l"); DEVA_CONS.put('व', "v"); DEVA_CONS.put('श', "sh");
        DEVA_CONS.put('ष', "sh"); DEVA_CONS.put('स', "s"); DEVA_CONS.put('ह', "h");
        DEVA_CONS.put('\u0958', "q"); DEVA_CONS.put('\u0959', "kh"); DEVA_CONS.put('\u095A', "g"); DEVA_CONS.put('\u095B', "z");
        DEVA_CONS.put('\u095C', "r"); DEVA_CONS.put('\u095D', "rh"); DEVA_CONS.put('\u095E', "f"); DEVA_CONS.put('ळ', "l");

        DEVA_VOW.put('अ', "a"); DEVA_VOW.put('आ', "a"); DEVA_VOW.put('इ', "i"); DEVA_VOW.put('ई', "i");
        DEVA_VOW.put('उ', "u"); DEVA_VOW.put('ऊ', "u"); DEVA_VOW.put('ऋ', "ri"); DEVA_VOW.put('ए', "e");
        DEVA_VOW.put('ऐ', "ai"); DEVA_VOW.put('ओ', "o"); DEVA_VOW.put('औ', "au"); DEVA_VOW.put('ऑ', "o"); DEVA_VOW.put('ऍ', "e");

        DEVA_MATRA.put('ा', "a"); DEVA_MATRA.put('ि', "i"); DEVA_MATRA.put('ी', "i"); DEVA_MATRA.put('ु', "u");
        DEVA_MATRA.put('ू', "u"); DEVA_MATRA.put('ृ', "ri"); DEVA_MATRA.put('े', "e"); DEVA_MATRA.put('ै', "ai");
        DEVA_MATRA.put('ो', "o"); DEVA_MATRA.put('ौ', "au"); DEVA_MATRA.put('ॉ', "o"); DEVA_MATRA.put('ॅ', "e");
    }

    public static String devaToRoman(String text) {
        if (text == null || text.isEmpty()) return "";
        boolean hasDeva = false;
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            if (c >= '\u0900' && c <= '\u097F') {
                hasDeva = true;
                break;
            }
        }
        if (!hasDeva) return text.trim();
        StringBuilder out = new StringBuilder(text.length());
        int len = text.length();
        for (int i = 0; i < len; i++) {
            char ch = text.charAt(i);
            if (ch >= '०' && ch <= '९') {
                out.append((char) ('0' + (ch - '०')));
                continue;
            }
            if (DEVA_VOW.containsKey(ch)) {
                out.append(DEVA_VOW.get(ch));
                continue;
            }
            if (ch == 'ं' || ch == 'ँ') {
                out.append('n');
                continue;
            }
            if (ch == 'ः') {
                out.append('h');
                continue;
            }
            if (ch == '।' || ch == '॥') {
                out.append(' ');
                continue;
            }
            if (ch == '\u200c' || ch == '\u200d' || ch == '़') continue;
            if (DEVA_CONS.containsKey(ch)) {
                String r = DEVA_CONS.get(ch);
                int j = i + 1;
                if (j < len && text.charAt(j) == '़') {
                    if (ch == 'ज') r = "z";
                    else if (ch == 'फ') r = "f";
                    else if (ch == 'क') r = "q";
                    j++;
                }
                char next = j < len ? text.charAt(j) : 0;
                if (next == '्') {
                    out.append(r);
                    i = j;
                    continue;
                }
                if (next != 0 && DEVA_MATRA.containsKey(next)) {
                    out.append(r).append(DEVA_MATRA.get(next));
                    i = j;
                    continue;
                }
                boolean atEnd = (j >= len || !(text.charAt(j) >= '\u0900' && text.charAt(j) <= '\u097F')
                        || text.charAt(j) == 'ं' || text.charAt(j) == 'ँ' || text.charAt(j) == '।');
                out.append(r);
                if (!atEnd) out.append('a');
                i = j - 1;
                continue;
            }
            if (DEVA_MATRA.containsKey(ch)) {
                out.append(DEVA_MATRA.get(ch));
                continue;
            }
            out.append(ch);
        }
        return out.toString().replaceAll("\\s+", " ").trim();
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

    private boolean needService(PluginCall call, String what) {
        if (JarvisAccessibilityService.instance != null) return false;
        openAccessibilitySettings();
        done(call, false, "Iske liye Accessibility permission chahiye (" + what + "). Settings khol di hai: wahan ‘Jarvis’ ko ON kar do, phir dobara bolo ♿");
        return true;
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject r = new JSObject();
        r.put("native", true);
        r.put("accessibility", JarvisAccessibilityService.instance != null);
        r.put("ttsReady", ttsReady);
        r.put("assistantReady", JarvisInteractionService.activeInstance != null);
        boolean micGranted = false;
        try {
            micGranted = ContextCompat.checkSelfPermission(ctx(), Manifest.permission.RECORD_AUDIO)
                    == PackageManager.PERMISSION_GRANTED;
        } catch (Exception ignored) {
        }
        r.put("micGranted", micGranted);
        r.put("sdk", Build.VERSION.SDK_INT);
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
                    openAccessibilitySettings();
                    done(call, true, null);
                    return;
                default:
                    done(call, false, "Ye command mujhe samajh nahi aaya: " + cmd);
            }
        } catch (Exception e) {
            done(call, false, "Kaam mein error: " + e.getMessage());
        }
    }

    /* ---------------- Shared Static Phone Actions (Plugin + Floating Popup) ---------------- */

    public static ActionResult openYoutubeStatic(Context c, final Handler h, String query) {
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
        if (JarvisAccessibilityService.instance == null) {
            return new ActionResult(true, "YouTube khol diya. Video khud chalane ke liye accessibility chalu karo", "YouTube");
        }
        playFirstVideoLaterStatic(h, q.toLowerCase(Locale.ROOT), 0);
        return new ActionResult(true, null, "YouTube");
    }

    private static void playFirstVideoLaterStatic(final Handler h, final String query, final int attempt) {
        h.postDelayed(new Runnable() {
            @Override
            public void run() {
                JarvisAccessibilityService s = JarvisAccessibilityService.instance;
                if (s == null) return;
                boolean clicked = false;
                try {
                    clicked = s.clickFirstYoutubeVideo(query);
                } catch (Exception ignored) {
                }
                if (clicked) return;
                if (attempt < 9) {
                    playFirstVideoLaterStatic(h, query, attempt + 1);
                } else {
                    try {
                        s.tapRelativeIfYoutube(0.5f, 0.36f);
                    } catch (Exception ignored) {
                    }
                }
            }
        }, attempt == 0 ? 2500 : 1000);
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
                return "spotify";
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
            case "chrome": return "com.android.chrome";
            case "telegram": return "org.telegram.messenger";
            case "snapchat": return "com.snapchat.android";
            case "spotify": return "com.spotify.music";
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
            if (label.equals(n) || labelCompact.equals(nCompact)) score = 4;
            else if (label.startsWith(n) || labelCompact.startsWith(nCompact)) score = 3;
            else if (label.contains(n) || labelCompact.contains(nCompact)) score = 2;
            else if (n.length() >= 4 && ri.activityInfo.packageName.toLowerCase(Locale.ROOT).contains(nCompact)) score = 1;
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
        int code = "next".equals(what) ? KeyEvent.KEYCODE_MEDIA_NEXT
                : "prev".equals(what) ? KeyEvent.KEYCODE_MEDIA_PREVIOUS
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
            call.reject("Activity ready nahi hai");
            return;
        }
        act.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                runGoogleCredentialFlow(act, clientId, true, call);
            }
        });
    }

    private void runGoogleCredentialFlow(final Activity act, final String clientId, final boolean useExplicitButtonFlow, final PluginCall call) {
        try {
            CredentialManager cm = CredentialManager.create(act);
            GetCredentialRequest.Builder reqBuilder = new GetCredentialRequest.Builder();
            if (useExplicitButtonFlow) {
                GetSignInWithGoogleOption opt = new GetSignInWithGoogleOption.Builder(clientId).build();
                reqBuilder.addCredentialOption(opt);
            } else {
                GetGoogleIdOption opt = new GetGoogleIdOption.Builder()
                        .setFilterByAuthorizedAccounts(false)
                        .setServerClientId(clientId)
                        .setAutoSelectEnabled(false)
                        .build();
                reqBuilder.addCredentialOption(opt);
            }
            cm.getCredentialAsync(act, reqBuilder.build(), null, ContextCompat.getMainExecutor(act),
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
                            if (e instanceof GetCredentialCancellationException) {
                                call.reject("CANCELLED", "CANCELLED");
                                return;
                            }
                            if (useExplicitButtonFlow) {
                                runGoogleCredentialFlow(act, clientId, false, call);
                                return;
                            }
                            String m = e.getMessage();
                            call.reject(m == null || m.isEmpty() ? "Google login fail hua" : m);
                        }
                    });
        } catch (Exception e) {
            if (useExplicitButtonFlow) {
                runGoogleCredentialFlow(act, clientId, false, call);
                return;
            }
            call.reject("Google login shuru nahi hua: " + e.getMessage());
        }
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
}
