package __APP_ID__;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.media.AudioManager;
import android.media.ToneGenerator;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.speech.RecognizerIntent;
import android.view.KeyEvent;

import androidx.activity.result.ActivityResult;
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
import java.util.List;
import java.util.Locale;

/**
 * Web ki Mini (JavaScript) yahan se phone ko chalati hai.
 * JS side: window.JarvisPhone.run(cmd, arg) -> plugin.run({cmd, arg})
 */
@CapacitorPlugin(name = "JarvisPhone")
public class JarvisPhonePlugin extends Plugin {
    private final Handler main = new Handler(Looper.getMainLooper());

    private Context ctx() {
        return getContext();
    }

    /* ---------------- Web login ke baad deep link se wapas aana ---------------- */

    @Override
    public void load() {
        try {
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

    /**
     * Bluetooth headphone ka long-press ("voice command") aaye to ek chhoti beep bajata hai
     * aur JS ko "voiceTrigger" event bhejta hai (Mini sunna shuru karegi).
     */
    private void deliverVoice(Intent intent) {
        if (intent == null) return;
        String act = intent.getAction();
        if (!Intent.ACTION_VOICE_COMMAND.equals(act) && !Intent.ACTION_ASSIST.equals(act)) return;
        // recents se wapas khulne par purana intent dobara na chale
        if ((intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        intent.setAction(Intent.ACTION_MAIN);
        beep();
        JSObject r = new JSObject();
        r.put("source", "voice_command");
        notifyListeners("voiceTrigger", r, true);
    }

    private void beep() {
        try {
            final ToneGenerator tg = new ToneGenerator(AudioManager.STREAM_MUSIC, 80);
            tg.startTone(ToneGenerator.TONE_PROP_ACK, 220);
            main.postDelayed(new Runnable() {
                @Override
                public void run() {
                    tg.release();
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

    /** Browser me link kholta hai (web login page ke liye). */
    @PluginMethod
    public void openUrl(PluginCall call) {
        String url = call.getString("url", "");
        if (url == null || !url.startsWith("https://")) {
            call.reject("Link sahi nahi hai");
            return;
        }
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx().startActivity(i);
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

    /** Accessibility service ON nahi to settings khol deta hai aur true deta hai (kaam rok do). */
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
                case "youtube":
                    youtube(call, arg);
                    return;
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
                case "openApp":
                    openApp(call, arg);
                    return;
                case "torch":
                    torch(call, "on".equals(arg));
                    return;
                case "volume":
                    volume(call, arg);
                    return;
                case "media":
                    media(call, arg);
                    return;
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

    /* ---------------- YouTube ---------------- */

    private void youtube(PluginCall call, String query) {
        Context c = ctx();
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
                done(call, false, "YouTube nahi khul paya 😕");
                return;
            }
        }
        if (q.isEmpty()) {
            done(call, true, null);
            return;
        }
        if (JarvisAccessibilityService.instance == null) {
            done(call, true, "YouTube khol diya. Video khud chalane ke liye ‘accessibility chalu karo’ bolo, phir main pehla video khud chala dungi ♿");
            return;
        }
        playFirstVideoLater(q.toLowerCase(Locale.ROOT), 0);
        done(call, true, null);
    }

    private void playFirstVideoLater(final String query, final int attempt) {
        main.postDelayed(new Runnable() {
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
                    playFirstVideoLater(query, attempt + 1);
                } else {
                    try {
                        s.tapRelativeIfYoutube(0.5f, 0.36f); // aakhri koshish
                    } catch (Exception ignored) {
                    }
                }
            }
        }, attempt == 0 ? 2500 : 1000);
    }

    /* ---------------- apps ---------------- */

    private String alias(String n) {
        switch (n) {
            case "insta":
                return "instagram";
            case "fb":
                return "facebook";
            case "watsapp":
                return "whatsapp";
            case "gpay":
                return "google pay";
            case "message":
            case "messages":
                return "messages";
            default:
                return n;
        }
    }

    private String findApp(PackageManager pm, List<ResolveInfo> apps, String n) {
        String bestPkg = null;
        int bestScore = 0;
        for (ResolveInfo ri : apps) {
            String label = String.valueOf(ri.loadLabel(pm)).toLowerCase(Locale.ROOT);
            int score = label.equals(n) ? 3 : label.startsWith(n) ? 2 : label.contains(n) ? 1 : 0;
            if (score > bestScore) {
                bestScore = score;
                bestPkg = ri.activityInfo.packageName;
            }
        }
        return bestPkg;
    }

    private void openApp(PluginCall call, String name) {
        String n = alias(name.toLowerCase(Locale.ROOT).trim());
        if (n.isEmpty()) {
            done(call, false, "Kaun sa app kholun?");
            return;
        }
        PackageManager pm = ctx().getPackageManager();
        Intent q = new Intent(Intent.ACTION_MAIN);
        q.addCategory(Intent.CATEGORY_LAUNCHER);
        List<ResolveInfo> apps = pm.queryIntentActivities(q, 0);
        String pkg = findApp(pm, apps, n);
        if (pkg == null && "gallery".equals(n)) pkg = findApp(pm, apps, "photos");
        if (pkg == null) {
            done(call, false, "‘" + name + "’ naam ka app nahi mila 😕");
            return;
        }
        Intent launch = pm.getLaunchIntentForPackage(pkg);
        if (launch == null) {
            done(call, false, "‘" + name + "’ khul nahi paya 😕");
            return;
        }
        launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        ctx().startActivity(launch);
        done(call, true, null);
    }

    /* ---------------- torch / volume / media ---------------- */

    private void torch(PluginCall call, boolean on) {
        try {
            CameraManager cm = (CameraManager) ctx().getSystemService(Context.CAMERA_SERVICE);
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
                done(call, false, "Is phone mein torch nahi mili 🔦");
                return;
            }
            cm.setTorchMode(id, on);
            done(call, true, null);
        } catch (Exception e) {
            done(call, false, "Torch nahi chal paayi 😕");
        }
    }

    private void volume(PluginCall call, String how) {
        AudioManager am = (AudioManager) ctx().getSystemService(Context.AUDIO_SERVICE);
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
        done(call, true, null);
    }

    private void media(PluginCall call, String what) {
        AudioManager am = (AudioManager) ctx().getSystemService(Context.AUDIO_SERVICE);
        int code = "next".equals(what) ? KeyEvent.KEYCODE_MEDIA_NEXT
                : "prev".equals(what) ? KeyEvent.KEYCODE_MEDIA_PREVIOUS
                : KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE;
        am.dispatchMediaKeyEvent(new KeyEvent(KeyEvent.ACTION_DOWN, code));
        am.dispatchMediaKeyEvent(new KeyEvent(KeyEvent.ACTION_UP, code));
        done(call, true, null);
    }

    /* ---------------- Google login (native), WebView me browser wala login nahi chalta ---------------- */

    @PluginMethod
    public void googleSignIn(final PluginCall call) {
        final String clientId = call.getString("clientId", "");
        if (clientId == null || clientId.isEmpty()) {
            call.reject("Web client ID missing");
            return;
        }
        final Activity act = getActivity();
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
}
