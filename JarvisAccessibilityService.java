package __APP_ID__;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.AccessibilityServiceInfo;
import android.accessibilityservice.GestureDescription;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Path;
import android.graphics.Rect;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.provider.Settings;
import android.util.DisplayMetrics;
import android.util.Log;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;
import android.view.accessibility.AccessibilityWindowInfo;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Mini ke haath: screen par tap, scroll, back/home, screen lock, YouTube/Vanced autoplay, Instagram DM.
 * User ko ise Settings > Accessibility me ek baar ON karna padta hai.
 */
public class JarvisAccessibilityService extends AccessibilityService {
    private static final String TAG = "MiniVoice";
    public static volatile JarvisAccessibilityService instance;
    /** Aakhri baar jo doosri app (Mini/systemui ke alawa) saamne aayi. Tree na padh paye tab bhi pata rehta hai. */
    public static volatile String lastExternalPkg = "";

    private static final String YT_PACKAGE = "com.google.android.youtube";
    private static final Pattern DURATION_PATTERN = Pattern.compile(".*\\b\\d{1,2}:\\d{2}\\b.*");
    private static final Pattern AD_WORD_PATTERN = Pattern.compile(
            "(^|[\\s·•|,:-])(ad|ads|shop|install)([\\s·•|,:-]|$)|\\b(sponsored|advertisement|visit\\s+advertiser|promoted|learn\\s+more|sign\\s*up)\\b");

    @Override
    public void onCreate() {
        super.onCreate();
        Log.d(TAG, "AccessibilityService onCreate (pid=" + android.os.Process.myPid() + ")");
    }

    @Override
    protected void onServiceConnected() {
        instance = this;
        try {
            super.onServiceConnected();
            AccessibilityServiceInfo info = getServiceInfo();
            if (info != null) {
                info.eventTypes |= AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED
                        | AccessibilityEvent.TYPE_WINDOW_CONTENT_CHANGED
                        | AccessibilityEvent.TYPE_WINDOWS_CHANGED;
                info.flags |= AccessibilityServiceInfo.FLAG_RETRIEVE_INTERACTIVE_WINDOWS
                        | AccessibilityServiceInfo.FLAG_REPORT_VIEW_IDS
                        | AccessibilityServiceInfo.FLAG_INCLUDE_NOT_IMPORTANT_VIEWS;
                setServiceInfo(info);
            }
            Log.d(TAG, "AccessibilityService connected (SDK " + Build.VERSION.SDK_INT
                    + ", pid=" + android.os.Process.myPid() + ")");
        } catch (Throwable t) {
            Log.e(TAG, "onServiceConnected error", t);
        }
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        if (instance == null) {
            instance = this;
        }
        if (event == null) return;
        int type = event.getEventType();
        if (type == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED
                || type == AccessibilityEvent.TYPE_WINDOWS_CHANGED) {
            CharSequence p = event.getPackageName();
            if (p != null) {
                String sp = p.toString();
                String low = sp.toLowerCase(Locale.ROOT);
                if (!sp.equals(getPackageName())
                        && !sp.equals("com.android.systemui")
                        && !sp.equals("android")
                        && !low.contains("inputmethod")
                        && !low.contains("keyboard")
                        && !low.contains("swiftkey")
                        && !low.contains("gboard")) {
                    if (!sp.equals(lastExternalPkg)) {
                        lastExternalPkg = sp;
                        Log.d(TAG, "Foreground app updated: " + sp);
                    }
                }
            }
        }
    }

    @Override
    public void onInterrupt() {
        Log.d(TAG, "AccessibilityService interrupted");
    }

    @Override
    public boolean onUnbind(Intent intent) {
        Log.d(TAG, "AccessibilityService unbound");
        if (instance == this) instance = null;
        return super.onUnbind(intent);
    }

    @Override
    public void onDestroy() {
        Log.d(TAG, "AccessibilityService destroyed");
        if (instance == this) instance = null;
        super.onDestroy();
    }

    /* ---------------- Accessibility & Battery health detection ---------------- */

    /**
     * Check karta hai ki Android Settings me Jarvis Accessibility ON hai ya nahi —
     * bhale hi Android/APK update/battery optimizer ne service ko disconnect kar diya ho.
     */
    public static boolean isEnabledInSettings(Context ctx) {
        return AccessState.isEnabledInSettings(ctx);
    }

    /**
     * Returns exact AccessState.State via AccessState helper:
     * - CONNECTED: service instance is live and bound
     * - ENABLED_BUT_NOT_CONNECTED: listed in Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES, but instance == null
     * - DISABLED_OR_RESTRICTED: not enabled in Settings (or disabled by Android 13+ Restricted Settings)
     */
    public static AccessState.State getAccessState(Context ctx) {
        return AccessState.detect(ctx);
    }

    /** Returns AccessState name: CONNECTED, ENABLED_BUT_NOT_CONNECTED, or DISABLED_OR_RESTRICTED. */
    public static String getStateCode(Context ctx) {
        return AccessState.detect(ctx).name();
    }

    /** Optional ADB permission check: android.permission.WRITE_SECURE_SETTINGS */
    public static boolean hasWriteSecureSettings(Context ctx) {
        if (ctx == null) return false;
        try {
            return ctx.checkSelfPermission("android.permission.WRITE_SECURE_SETTINGS")
                    == PackageManager.PERMISSION_GRANTED;
        } catch (Throwable t) {
            return false;
        }
    }

    /**
     * Optional auto-recovery: agar user ne ADB se WRITE_SECURE_SETTINGS diya hai,
     * to Jarvis ki Accessibility entry ko safely remove + re-add karke Android ko re-bind trigger karta hai.
     * Permission na hone par kuch nahi karta aur kabhi crash nahi hota.
     */
    public static boolean tryAutoRecoverAccessibility(Context ctx) {
        if (ctx == null || instance != null) return false;
        if (!hasWriteSecureSettings(ctx)) return false;
        try {
            String pkg = ctx.getPackageName();
            String full = pkg + "/" + JarvisAccessibilityService.class.getName();
            String shortName = pkg + "/.JarvisAccessibilityService";
            String current = Settings.Secure.getString(
                    ctx.getContentResolver(), Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
            List<String> others = new ArrayList<String>();
            if (current != null && !current.trim().isEmpty()) {
                String[] parts = current.split(":");
                for (String p : parts) {
                    String trimmed = p.trim();
                    if (trimmed.isEmpty()) continue;
                    String low = trimmed.toLowerCase(Locale.ROOT);
                    if (low.equals(full.toLowerCase(Locale.ROOT))
                            || low.equals(shortName.toLowerCase(Locale.ROOT))
                            || (low.contains(pkg.toLowerCase(Locale.ROOT)) && low.contains("jarvisaccessibilityservice"))) {
                        continue;
                    }
                    others.add(trimmed);
                }
            }
            StringBuilder withoutUs = new StringBuilder();
            for (int i = 0; i < others.size(); i++) {
                if (i > 0) withoutUs.append(':');
                withoutUs.append(others.get(i));
            }
            // Step 1: Temporarily remove our entry so Android drops any stale bind
            Settings.Secure.putString(ctx.getContentResolver(),
                    Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES, withoutUs.toString());
            // Step 2: Re-add our entry and ensure accessibility master switch is ON
            if (withoutUs.length() > 0) withoutUs.append(':');
            withoutUs.append(full);
            Settings.Secure.putString(ctx.getContentResolver(),
                    Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES, withoutUs.toString());
            Settings.Secure.putInt(ctx.getContentResolver(), Settings.Secure.ACCESSIBILITY_ENABLED, 1);
            Log.d(TAG, "tryAutoRecoverAccessibility: toggled own entry via WRITE_SECURE_SETTINGS");
            return true;
        } catch (Throwable t) {
            Log.e(TAG, "tryAutoRecoverAccessibility failed", t);
            return false;
        }
    }

    public static boolean isBatteryUnrestricted(Context ctx) {
        if (ctx == null || Build.VERSION.SDK_INT < 23) return true;
        try {
            PowerManager pm = (PowerManager) ctx.getSystemService(Context.POWER_SERVICE);
            return pm == null || pm.isIgnoringBatteryOptimizations(ctx.getPackageName());
        } catch (Exception e) {
            return true;
        }
    }

    /* ---------------- global buttons ---------------- */

    public boolean lockScreen() {
        if (Build.VERSION.SDK_INT < 28) return false; // Android 9+ chahiye
        return performGlobalAction(GLOBAL_ACTION_LOCK_SCREEN);
    }

    public boolean goBack() {
        return performGlobalAction(GLOBAL_ACTION_BACK);
    }

    public boolean goHome() {
        return performGlobalAction(GLOBAL_ACTION_HOME);
    }

    public boolean takeScreenshot() {
        if (Build.VERSION.SDK_INT < 28) return false;
        return performGlobalAction(GLOBAL_ACTION_TAKE_SCREENSHOT);
    }

    public boolean showRecents() {
        return performGlobalAction(GLOBAL_ACTION_RECENTS);
    }

    public boolean openNotifications() {
        return performGlobalAction(GLOBAL_ACTION_NOTIFICATIONS);
    }

    public boolean openQuickSettings() {
        return performGlobalAction(GLOBAL_ACTION_QUICK_SETTINGS);
    }

    public boolean openPowerDialog() {
        return performGlobalAction(GLOBAL_ACTION_POWER_DIALOG);
    }

    public boolean toggleSplitScreen() {
        if (Build.VERSION.SDK_INT < 24) return false;
        return performGlobalAction(GLOBAL_ACTION_TOGGLE_SPLIT_SCREEN);
    }

    /* ---------------- gestures ---------------- */

    /** up=true: upar scroll (finger upar se neeche), up=false: neeche scroll (finger neeche se upar). */
    public boolean scroll(boolean up) {
        return scrollDistance(up, 0.30f, 0.70f, 350);
    }

    /** Tez aur lamba swipe (Reels/Shorts ya fast scroll ke liye). */
    public boolean scrollFast(boolean up) {
        return scrollDistance(up, 0.20f, 0.82f, 220);
    }

    private boolean scrollDistance(boolean up, float topFrac, float bottomFrac, long durationMs) {
        if (Build.VERSION.SDK_INT < 24) return false;
        DisplayMetrics m = getResources().getDisplayMetrics();
        float x = m.widthPixels / 2f;
        float top = m.heightPixels * topFrac;
        float bottom = m.heightPixels * bottomFrac;
        Path p = new Path();
        if (up) {
            p.moveTo(x, top);
            p.lineTo(x, bottom);
        } else {
            p.moveTo(x, bottom);
            p.lineTo(x, top);
        }
        GestureDescription.Builder b = new GestureDescription.Builder();
        b.addStroke(new GestureDescription.StrokeDescription(p, 0, durationMs));
        return dispatchGesture(b.build(), null, null);
    }

    /** left=true: right-to-left swipe (agla page/photo), left=false: left-to-right swipe (pichla page/photo). */
    public boolean swipeHorizontal(boolean left) {
        if (Build.VERSION.SDK_INT < 24) return false;
        DisplayMetrics m = getResources().getDisplayMetrics();
        float y = m.heightPixels * 0.50f;
        float leftX = m.widthPixels * 0.16f;
        float rightX = m.widthPixels * 0.84f;
        Path p = new Path();
        if (left) {
            p.moveTo(rightX, y);
            p.lineTo(leftX, y);
        } else {
            p.moveTo(leftX, y);
            p.lineTo(rightX, y);
        }
        GestureDescription.Builder b = new GestureDescription.Builder();
        b.addStroke(new GestureDescription.StrokeDescription(p, 0, 260));
        return dispatchGesture(b.build(), null, null);
    }

    public boolean tap(float x, float y) {
        if (Build.VERSION.SDK_INT < 24) return false;
        Log.d(TAG, "dispatchGesture tap at (" + (int) x + ", " + (int) y + ")");
        Path p = new Path();
        p.moveTo(x, y);
        GestureDescription.Builder b = new GestureDescription.Builder();
        b.addStroke(new GestureDescription.StrokeDescription(p, 0, 60));
        return dispatchGesture(b.build(), null, null);
    }

    /** Double-tap at relative coordinates (e.g., YouTube 10s forward/rewind). */
    public boolean doubleTapRelative(float fx, float fy) {
        if (Build.VERSION.SDK_INT < 24) return false;
        DisplayMetrics m = getResources().getDisplayMetrics();
        float x = m.widthPixels * fx;
        float y = m.heightPixels * fy;
        Path p1 = new Path();
        p1.moveTo(x, y);
        Path p2 = new Path();
        p2.moveTo(x, y);
        GestureDescription.Builder b = new GestureDescription.Builder();
        b.addStroke(new GestureDescription.StrokeDescription(p1, 0, 45));
        b.addStroke(new GestureDescription.StrokeDescription(p2, 110, 45));
        return dispatchGesture(b.build(), null, null);
    }

    /** Screen ke (fx, fy) hisse par tap, sirf tab jab YouTube saamne ho. */
    public boolean tapRelativeIfYoutube(float fx, float fy) {
        return tapRelativeIfPackage(YT_PACKAGE, fx, fy);
    }

    /** Screen ke (fx, fy) hisse par tap, sirf tab jab target app saamne ho. */
    public boolean tapRelativeIfPackage(String targetPackage, float fx, float fy) {
        String pkg = (targetPackage == null || targetPackage.trim().isEmpty()) ? YT_PACKAGE : targetPackage;
        AccessibilityNodeInfo root = rootForPackage(pkg);
        boolean pkgMatchesLast = matchesPackageOrFamily(lastExternalPkg, pkg);
        if (root == null && !pkgMatchesLast) {
            Log.d(TAG, "tapRelativeIfPackage skipped: target=" + pkg + " lastExternal=" + lastExternalPkg);
            return false;
        }
        DisplayMetrics m = getResources().getDisplayMetrics();
        Log.d(TAG, "tapRelativeIfPackage firing for " + pkg + " at (" + fx + "," + fy + ") rootFound=" + (root != null));
        return tap(m.widthPixels * fx, m.heightPixels * fy);
    }

    /* ---------------- YouTube / Vanced / ReVanced / Music: pehla result ---------------- */

    private static boolean isYoutubeFamily(String pkg) {
        if (pkg == null) return false;
        String p = pkg.toLowerCase(Locale.ROOT);
        return p.contains("youtube") || p.contains("vanced") || p.contains("revanced")
                || p.contains("rvx") || p.contains("newpipe") || p.contains("tubular")
                || p.contains("libretube");
    }

    private static boolean matchesPackageOrFamily(String actualPkg, String wantedPkg) {
        if (actualPkg == null || actualPkg.isEmpty() || wantedPkg == null || wantedPkg.isEmpty()) return false;
        if (actualPkg.equals(wantedPkg)) return true;
        return isYoutubeFamily(actualPkg) && isYoutubeFamily(wantedPkg);
    }

    /**
     * YouTube me search results khule hon (screen par query likhi dikhe) to pehla video dabata hai.
     */
    public boolean clickFirstYoutubeVideo(String query) {
        return clickFirstMediaItem(YT_PACKAGE, query);
    }

    /**
     * YouTube, YouTube Vanced, ReVanced, RVX ya kisi bhi media app me pehla search result play karta hai.
     * Layered strategy:
     * 1) Explicit "play video"/"play song" description match
     * 2) Rich metadata row match (EN/HI views, duration, ago, lakh, crore)
     * 3) Structural RecyclerView/card bounds heuristic (child text + large card below search bar)
     */
    public boolean clickFirstMediaItem(String targetPackage, String query) {
        return clickFirstMediaItem(targetPackage, query, 0);
    }

    public boolean clickFirstMediaItem(String targetPackage, String query, int attempt) {
        String pkg = (targetPackage == null || targetPackage.trim().isEmpty()) ? YT_PACKAGE : targetPackage;
        AccessibilityNodeInfo root = rootForPackage(pkg);
        if (root == null) {
            Log.d(TAG, "clickFirstMediaItem[att=" + attempt + "]: root is NULL for " + pkg
                    + " (lastExternal=" + lastExternalPkg + ")");
            return false;
        }

        String q = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        boolean queryMatched = q.isEmpty() || hasQueryMatch(root, q);
        List<AccessibilityNodeInfo> rows = mediaRowsFromRoot(root);
        Log.d(TAG, "clickFirstMediaItem[att=" + attempt + "]: pkg=" + root.getPackageName()
                + " queryMatched=" + queryMatched + " rows=" + rows.size());

        // Pehle 2 attempts me results load hone ka wait karo agar query text abhi screen par nahi aaya
        if (!queryMatched && attempt < 2 && rows.size() < 2) {
            Log.d(TAG, "clickFirstMediaItem: waiting for search results to load (query not on screen yet)");
            return false;
        }

        // Strategy 1: Explicit Play Video / Play Song description
        AccessibilityNodeInfo hit = findVideo(root, 0);
        String strategy = "explicit_play_desc";

        // Strategy 2 & 3: Sorted mediaRows (rich metadata + structural video cards)
        if (hit == null && !rows.isEmpty()) {
            hit = rows.get(0);
            strategy = "media_rows_0";
        }

        // Strategy 4: Fallback single-row scan
        if (hit == null) {
            DisplayMetrics dm = getResources().getDisplayMetrics();
            hit = findPlayableResultRow(root, 0, dm.widthPixels, dm.heightPixels);
            strategy = "playable_row_fallback";
        }

        if (hit == null) {
            Log.d(TAG, "clickFirstMediaItem[att=" + attempt + "]: no clickable media item found");
            return false;
        }

        Rect r = new Rect();
        hit.getBoundsInScreen(r);
        Log.d(TAG, "clickFirstMediaItem[att=" + attempt + "]: clicking via " + strategy
                + " bounds=" + r.toShortString() + " desc=" + truncate(String.valueOf(hit.getContentDescription()), 60));
        return clickNode(hit);
    }

    /**
     * Verify karta hai ki video player khul gaya hai ya audio bajne laga hai.
     */
    public boolean isMediaPlayingOrPlayerOpen(String targetPackage) {
        boolean audioActive = false;
        try {
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am != null && am.isMusicActive()) {
                audioActive = true;
                Log.d(TAG, "verifyMedia: AudioManager.isMusicActive() == true");
                return true;
            }
        } catch (Exception ignored) {
        }
        String pkg = (targetPackage == null || targetPackage.trim().isEmpty()) ? YT_PACKAGE : targetPackage;
        AccessibilityNodeInfo root = rootForPackage(pkg);
        if (root == null) {
            Log.d(TAG, "verifyMedia: audioActive=" + audioActive + " root=null pkg=" + pkg);
            return false;
        }
        boolean hasPlayer = hasPlayerControls(root, 0);
        Log.d(TAG, "verifyMedia: audioActive=" + audioActive + " hasPlayerControls=" + hasPlayer + " pkg=" + root.getPackageName());
        return hasPlayer;
    }

    /**
     * Compact screen signature (top 2 titles + row count) captured BEFORE clicking so 1.5s verify
     * can also detect title/screen change when player opened.
     */
    public String mediaScreenSignature(String targetPackage) {
        String pkg = (targetPackage == null || targetPackage.trim().isEmpty()) ? detectForegroundPackage() : targetPackage;
        AccessibilityNodeInfo root = rootForPackage(pkg);
        if (root == null) return "";
        List<AccessibilityNodeInfo> rows = mediaRowsFromRoot(root);
        StringBuilder sb = new StringBuilder();
        sb.append(rows.size()).append('|');
        int limit = Math.min(2, rows.size());
        for (int i = 0; i < limit; i++) {
            AccessibilityNodeInfo n = rows.get(i);
            String t = lower(n.getContentDescription());
            if (t.isEmpty()) t = collectSnippetText(n, 0).toLowerCase(Locale.ROOT);
            sb.append(truncate(t, 40)).append('|');
        }
        return sb.toString();
    }

    /**
     * Layer (f) verification: checks after ~1.5s whether the player opened
     * (AudioManager active, SeekBar / minimize / player controls visible, or screen title/list changed).
     */
    public boolean verifyPlayerOpened(String targetPackage, String beforeSig) {
        boolean audioActive = false;
        try {
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am != null && am.isMusicActive()) audioActive = true;
        } catch (Exception ignored) {
        }
        String pkg = (targetPackage == null || targetPackage.trim().isEmpty()) ? detectForegroundPackage() : targetPackage;
        AccessibilityNodeInfo root = rootForPackage(pkg);
        boolean hasControls = root != null && hasPlayerControls(root, 0);
        String afterSig = mediaScreenSignature(pkg);
        boolean sigChanged = beforeSig != null && !beforeSig.isEmpty()
                && !afterSig.isEmpty() && !beforeSig.equals(afterSig);
        boolean ok = audioActive || hasControls || sigChanged;
        Log.d(TAG, "Layer(f) verifyPlayerOpened: pkg=" + pkg
                + " audioActive=" + audioActive
                + " hasPlayerControls=" + hasControls
                + " sigChanged=" + sigChanged
                + " -> ok=" + ok);
        return ok;
    }

    private boolean hasPlayerControls(AccessibilityNodeInfo node, int depth) {
        if (node == null || depth > 35) return false;
        String cls = lower(node.getClassName());
        if (cls.contains("seekbar")) {
            Rect r = new Rect();
            node.getBoundsInScreen(r);
            if (r.width() > 100) return true;
        }
        String id = lower(node.getViewIdResourceName());
        if (id.contains("player_view") || id.contains("watch_player") || id.contains("player_control")
                || id.contains("time_bar") || id.contains("seek_bar") || id.contains("scrubber")
                || id.contains("fullscreen_button") || id.contains("play_pause")
                || id.contains("player_page") || id.contains("watch_while_time_bar")) {
            return true;
        }
        String d = lower(node.getContentDescription());
        if (d.contains("pause video") || (d.contains("play video") && d.length() < 20)
                || d.contains("enter fullscreen") || d.contains("exit fullscreen")
                || d.contains("collapse") || d.contains("minimize")
                || d.contains("video player") || d.contains("seek slider")
                || d.contains("वीडियो रोकें") || d.contains("फ़ुलस्क्रीन")) {
            return true;
        }
        for (int i = 0; i < node.getChildCount(); i++) {
            if (hasPlayerControls(node.getChild(i), depth + 1)) return true;
        }
        return false;
    }

    private boolean hasQueryMatch(AccessibilityNodeInfo root, String q) {
        if (hasText(root, q, 0)) return true;
        String[] words = q.split("\\s+");
        for (String w : words) {
            if (w.length() >= 3 && !isStopMediaWord(w) && hasText(root, w, 0)) {
                return true;
            }
        }
        return false;
    }

    private static boolean isStopMediaWord(String w) {
        return "song".equals(w) || "songs".equals(w) || "hit".equals(w) || "hits".equals(w)
                || "video".equals(w) || "gaana".equals(w) || "gana".equals(w) || "music".equals(w)
                || "the".equals(w) || "and".equals(w) || "new".equals(w);
    }

    private boolean hasText(AccessibilityNodeInfo node, String q, int depth) {
        if (node == null || depth > 40) return false;
        CharSequence t = node.getText();
        if (t != null && t.toString().toLowerCase(Locale.ROOT).contains(q)) return true;
        CharSequence d = node.getContentDescription();
        if (d != null && d.toString().toLowerCase(Locale.ROOT).contains(q)) return true;
        for (int i = 0; i < node.getChildCount(); i++) {
            if (hasText(node.getChild(i), q, depth + 1)) return true;
        }
        return false;
    }

    private AccessibilityNodeInfo findVideo(AccessibilityNodeInfo node, int depth) {
        if (node == null || depth > 40) return null;
        if (!isEdit(node)) {
            CharSequence d = node.getContentDescription();
            if (d != null) {
                String s = d.toString().toLowerCase(Locale.ROOT);
                boolean explicit = s.contains("play video")
                        || s.contains("वीडियो चलाएं")
                        || s.contains("play song")
                        || s.contains("play track")
                        || s.contains("गाना चलाएं");
                if (explicit && !isExcludedMediaText(s)) {
                    DisplayMetrics dm = getResources().getDisplayMetrics();
                    Rect r = new Rect();
                    node.getBoundsInScreen(r);
                    if (r.top > dm.heightPixels * 0.08f && r.width() > dm.widthPixels * 0.25f && r.height() > 24) {
                        return node;
                    }
                }
            }
        }
        for (int i = 0; i < node.getChildCount(); i++) {
            AccessibilityNodeInfo r = findVideo(node.getChild(i), depth + 1);
            if (r != null) return r;
        }
        return null;
    }

    public static boolean isAdOrSponsoredText(String s) {
        if (s == null || s.isEmpty()) return false;
        String low = s.toLowerCase(Locale.ROOT);
        if (low.contains("sponsored") || low.contains("advertisement")
                || low.contains("visit advertiser") || low.contains("promoted")
                || low.contains("shop now") || low.contains("learn more")
                || low.contains("install app") || low.contains("download app")
                || low.contains("sign up") || low.contains("signup")
                || low.contains("ad ·") || low.contains("· ad")
                || low.contains("ad •") || low.contains("• ad")
                || low.contains("प्रायोजित") || low.contains("विज्ञापन")) {
            return true;
        }
        return AD_WORD_PATTERN.matcher(low).find();
    }

    private static boolean hasRichVideoMeta(String low) {
        if (low == null || low.isEmpty()) return false;
        if (low.contains("views") || low.contains("ago") || low.contains("lakh")
                || low.contains("crore") || low.contains("minutes") || low.contains("minute")
                || low.contains("second") || low.contains("hour")
                || low.contains("streamed") || low.contains("premiered")
                || low.contains("मिनट") || low.contains("सेकंड") || low.contains("व्यू")
                || low.contains("पहले") || low.contains("लाख") || low.contains("करोड़")) {
            return true;
        }
        return DURATION_PATTERN.matcher(low).matches();
    }

    private static boolean isExcludedMediaText(String s) {
        if (s == null || s.isEmpty()) return true;
        String low = s.toLowerCase(Locale.ROOT).trim();
        // Ads / Sponsored are ALWAYS excluded regardless of length
        if (isAdOrSponsoredText(low)) return true;
        // Shorts shelf header or pure action buttons
        if (low.equals("shorts") || low.startsWith("shorts ") || low.contains("shorts shelf")
                || low.equals("action menu") || low.equals("more options")
                || low.equals("voice search") || low.equals("navigate up")) {
            return true;
        }
        // Short UI chrome labels (do NOT reject real video titles like "How to create a website - 10 minutes - 2 lakh views")
        if (!hasRichVideoMeta(low) && low.length() < 40) {
            return low.contains("search") || low.contains("filter")
                    || low.contains("cast") || low.contains("notifications")
                    || low.contains("create") || low.contains("subscriptions")
                    || low.contains("account") || low.contains("action menu")
                    || low.contains("more options") || low.contains("home")
                    || low.equals("library") || low.equals("you");
        }
        return false;
    }

    /**
     * Fallback for Vanced/ReVanced/YT Music builds jahan "play video" label alag hota hai:
     * search bar ke neeche pehla clickable media card/row dhundta hai.
     */
    private AccessibilityNodeInfo findPlayableResultRow(AccessibilityNodeInfo node, int depth, int screenW, int screenH) {
        if (node == null || depth > 40) return null;
        if (!isEdit(node)) {
            CharSequence d = node.getContentDescription();
            if (d != null) {
                String s = d.toString().toLowerCase(Locale.ROOT);
                boolean looksLikeMedia = looksLikeMediaDescription(s);
                if (looksLikeMedia) {
                    String snippet = collectSnippetText(node, 0).toLowerCase(Locale.ROOT);
                    if (!isAdOrSponsoredText(snippet)) {
                        Rect r = new Rect();
                        node.getBoundsInScreen(r);
                        if (r.top > screenH * 0.10f && r.top < screenH * 0.84f
                                && r.width() > screenW * 0.35f && r.height() > screenH * 0.05f) {
                            return node;
                        }
                    }
                }
            }
        }
        for (int i = 0; i < node.getChildCount(); i++) {
            AccessibilityNodeInfo r = findPlayableResultRow(node.getChild(i), depth + 1, screenW, screenH);
            if (r != null) return r;
        }
        return null;
    }

    private static boolean looksLikeMediaDescription(String s) {
        if (s == null || s.length() < 6) return false;
        String low = s.toLowerCase(Locale.ROOT);
        if (isExcludedMediaText(low)) return false;
        if (low.contains("play video") || low.contains("वीडियो चलाएं")
                || low.contains("play song") || low.contains("play track")
                || low.contains("गाना चलाएं") || low.contains("go to video")
                || low.contains("video")) {
            return true;
        }
        if (hasRichVideoMeta(low) || low.contains("song") || low.contains("play")) {
            return true;
        }
        return false;
    }

    /* ---------------- Generic app control (Instagram DM etc.) ---------------- */

    /**
     * Target app ki window ka root. Mini ka voice overlay upar ho ya multiple windows hon
     * to sabhi windows me TYPE_APPLICATION + sabse bade bounds wali target window chunta hai.
     */
    public AccessibilityNodeInfo rootForPackage(String pkg) {
        if (pkg == null || pkg.trim().isEmpty()) {
            pkg = lastExternalPkg;
        }
        if (pkg == null || pkg.trim().isEmpty()) {
            return null;
        }
        String myPkg = getPackageName();
        AccessibilityNodeInfo bestExact = null;
        long bestExactScore = -1;
        AccessibilityNodeInfo bestFamily = null;
        long bestFamilyScore = -1;

        try {
            List<AccessibilityWindowInfo> wins = getWindows();
            if (wins != null) {
                for (AccessibilityWindowInfo w : wins) {
                    if (w == null) continue;
                    AccessibilityNodeInfo r = w.getRoot();
                    if (r == null) continue;
                    CharSequence rp = r.getPackageName();
                    if (rp == null) continue;
                    String rPkg = rp.toString();
                    if (rPkg.equals(myPkg)) continue;

                    Rect b = new Rect();
                    w.getBoundsInScreen(b);
                    long area = (long) Math.max(1, b.width()) * (long) Math.max(1, b.height());
                    long typeBonus = (w.getType() == AccessibilityWindowInfo.TYPE_APPLICATION) ? 1_000_000_000L : 0L;
                    long childBonus = r.getChildCount() > 0 ? 100_000_000L : 0L;
                    long score = typeBonus + childBonus + area;

                    if (pkg.equals(rPkg)) {
                        if (score > bestExactScore) {
                            bestExactScore = score;
                            bestExact = r;
                        }
                    } else if (matchesPackageOrFamily(rPkg, pkg)) {
                        if (score > bestFamilyScore) {
                            bestFamilyScore = score;
                            bestFamily = r;
                        }
                    }
                }
            }
        } catch (Exception e) {
            Log.d(TAG, "rootForPackage getWindows error: " + e.getMessage());
        }

        if (bestExact != null) {
            Log.d(TAG, "Layer(a) rootForPackage: exact match pkg=" + bestExact.getPackageName());
            return bestExact;
        }
        if (bestFamily != null) {
            Log.d(TAG, "Layer(a) rootForPackage: family match pkg=" + bestFamily.getPackageName() + " for wanted=" + pkg);
            return bestFamily;
        }

        try {
            AccessibilityNodeInfo active = getRootInActiveWindow();
            if (active != null && active.getPackageName() != null) {
                String aPkg = active.getPackageName().toString();
                if (!aPkg.equals(myPkg) && matchesPackageOrFamily(aPkg, pkg)) {
                    Log.d(TAG, "Layer(a) rootForPackage: activeWindow fallback pkg=" + aPkg);
                    return active;
                }
            }
        } catch (Exception e) {
            Log.d(TAG, "rootForPackage activeWindow error: " + e.getMessage());
        }
        Log.d(TAG, "Layer(a) rootForPackage: NULL for wanted=" + pkg + " lastExternal=" + lastExternalPkg);
        return null;
    }

    private static String lower(CharSequence c) {
        return c == null ? "" : c.toString().toLowerCase(Locale.ROOT);
    }

    private static String truncate(String s, int max) {
        if (s == null) return "";
        return s.length() <= max ? s : s.substring(0, max) + "...";
    }

    private static String hintOf(AccessibilityNodeInfo n) {
        if (Build.VERSION.SDK_INT >= 26) {
            CharSequence h = n.getHintText();
            if (h != null) return h.toString().toLowerCase(Locale.ROOT);
        }
        return "";
    }

    private boolean isEdit(AccessibilityNodeInfo n) {
        return n != null && (n.isEditable() || lower(n.getClassName()).contains("edittext"));
    }

    /** Pehla editable box (search / message). hintPart khali ho to koi bhi, warna hint/text/id me match. */
    private AccessibilityNodeInfo findEdit(AccessibilityNodeInfo node, String hintPart, int depth) {
        if (node == null || depth > 40) return null;
        if (isEdit(node)) {
            Rect r = new Rect();
            node.getBoundsInScreen(r);
            if (r.width() > 20 && r.height() > 12) {
                if (hintPart == null || hintPart.isEmpty()) return node;
                String all = hintOf(node) + " " + lower(node.getText()) + " "
                        + lower(node.getContentDescription()) + " " + lower(node.getViewIdResourceName());
                if (all.contains(hintPart)) return node;
            }
        }
        for (int i = 0; i < node.getChildCount(); i++) {
            AccessibilityNodeInfo r = findEdit(node.getChild(i), hintPart, depth + 1);
            if (r != null) return r;
        }
        return null;
    }

    /** Text / content-description se node dhundta hai. exact=true: poora match, warna contains. Edit box skip. */
    private AccessibilityNodeInfo findByLabel(AccessibilityNodeInfo node, String label, boolean exact, int depth) {
        if (node == null || depth > 40) return null;
        if (!isEdit(node)) {
            Rect r = new Rect();
            node.getBoundsInScreen(r);
            if (r.width() > 4 && r.height() > 4) {
                String t = lower(node.getText()).trim();
                String d = lower(node.getContentDescription()).trim();
                boolean hit = exact ? (t.equals(label) || d.equals(label))
                        : ((!t.isEmpty() && t.contains(label)) || (!d.isEmpty() && d.contains(label)));
                if (hit) return node;
            }
        }
        for (int i = 0; i < node.getChildCount(); i++) {
            AccessibilityNodeInfo r = findByLabel(node.getChild(i), label, exact, depth + 1);
            if (r != null) return r;
        }
        return null;
    }

    private AccessibilityNodeInfo findByViewId(AccessibilityNodeInfo node, String idPart, int depth) {
        if (node == null || depth > 40) return null;
        String id = lower(node.getViewIdResourceName());
        if (!id.isEmpty() && id.contains(idPart)) {
            Rect r = new Rect();
            node.getBoundsInScreen(r);
            if (r.width() > 8 && r.height() > 8) return node;
        }
        for (int i = 0; i < node.getChildCount(); i++) {
            AccessibilityNodeInfo r = findByViewId(node.getChild(i), idPart, depth + 1);
            if (r != null) return r;
        }
        return null;
    }

    private boolean clickNode(AccessibilityNodeInfo hit) {
        if (hit == null) return false;
        AccessibilityNodeInfo n = hit;
        while (n != null && !n.isClickable()) n = n.getParent();
        if (n != null && n.performAction(AccessibilityNodeInfo.ACTION_CLICK)) {
            Log.d(TAG, "clickNode: ACTION_CLICK succeeded");
            return true;
        }
        Rect r = new Rect();
        hit.getBoundsInScreen(r);
        if (r.width() > 0 && r.height() > 0) {
            Log.d(TAG, "clickNode: ACTION_CLICK unavailable, gesture tap center " + r.toShortString());
            return tap(r.centerX(), r.centerY());
        }
        return false;
    }

    /** Target app me kisi bhi view ID substring wala node dabata hai. */
    public boolean clickByViewId(String pkg, String[] idParts) {
        AccessibilityNodeInfo root = rootForPackage(pkg);
        if (root == null) return false;
        for (String idPart : idParts) {
            AccessibilityNodeInfo hit = findByViewId(root, idPart.toLowerCase(Locale.ROOT), 0);
            if (hit != null && clickNode(hit)) {
                Log.d(TAG, "clickByViewId matched: " + idPart);
                return true;
            }
        }
        return false;
    }

    /** Target app me kisi bhi label (exact pehle, phir contains) wala button dabata hai. */
    public boolean clickByLabel(String pkg, String[] labels) {
        AccessibilityNodeInfo root = rootForPackage(pkg);
        if (root == null) return false;
        for (String l : labels) {
            AccessibilityNodeInfo hit = findByLabel(root, l.toLowerCase(Locale.ROOT), true, 0);
            if (hit != null && clickNode(hit)) {
                Log.d(TAG, "clickByLabel exact matched: " + l);
                return true;
            }
        }
        for (String l : labels) {
            AccessibilityNodeInfo hit = findByLabel(root, l.toLowerCase(Locale.ROOT), false, 0);
            if (hit != null && clickNode(hit)) {
                Log.d(TAG, "clickByLabel contains matched: " + l);
                return true;
            }
        }
        return false;
    }

    /**
     * Instagram ke Messages/Direct tab ya top-right icon ko dhoondh kar dabata hai.
     * Bottom nav bar (y > 80%) aur top bar (y < 16%) ko priority deta hai taaki feed posts par click na ho.
     */
    public boolean clickInstagramInbox(String pkg) {
        AccessibilityNodeInfo root = rootForPackage(pkg);
        if (root == null) return false;

        // Layer 1: Known Instagram view IDs (bottom tab + top action bar)
        String[] inboxIds = new String[]{
                "direct_tab", "tab_direct", "action_bar_inbox_button",
                "inbox_button", "direct_inbox", "messenger_tab"
        };
        for (String id : inboxIds) {
            AccessibilityNodeInfo hit = findByViewId(root, id, 0);
            if (hit != null && clickNode(hit)) {
                Log.d(TAG, "clickInstagramInbox: clicked viewId=" + id);
                return true;
            }
        }

        // Layer 2: Label match strictly in bottom bar (y > 80%) or top bar (y < 16%)
        DisplayMetrics dm = getResources().getDisplayMetrics();
        List<AccessibilityNodeInfo> barHits = new ArrayList<AccessibilityNodeInfo>();
        collectBarNodes(root, 0, dm.heightPixels, barHits);
        String[] labels = new String[]{
                "messages", "message", "direct", "messenger", "inbox", "chats", "chat",
                "मैसेज", "संदेश", "चैट", "इनबॉक्स"
        };
        for (String lbl : labels) {
            for (AccessibilityNodeInfo n : barHits) {
                String t = lower(n.getText()).trim();
                String d = lower(n.getContentDescription()).trim();
                if (t.equals(lbl) || d.equals(lbl)
                        || d.startsWith(lbl + ",") || d.startsWith(lbl + " ")
                        || t.contains(lbl) || d.contains(lbl)) {
                    // Feed "send message" ya "comment" ko skip karo
                    if (d.contains("comment") || d.contains("share post") || d.contains("send post")) continue;
                    if (clickNode(n)) {
                        Log.d(TAG, "clickInstagramInbox: clicked bar label=" + lbl + " desc=" + truncate(d, 40));
                        return true;
                    }
                }
            }
        }

        // Layer 3: Generic fallback label search
        return clickByLabel(pkg, labels);
    }

    private void collectBarNodes(AccessibilityNodeInfo node, int depth, int screenH, List<AccessibilityNodeInfo> out) {
        if (node == null || depth > 35) return;
        if (!isEdit(node)) {
            Rect r = new Rect();
            node.getBoundsInScreen(r);
            if (r.width() > 12 && r.height() > 12) {
                int cy = r.centerY();
                if (cy >= screenH * 0.80f || cy <= screenH * 0.16f) {
                    if (node.getText() != null || node.getContentDescription() != null) {
                        out.add(node);
                    }
                }
            }
        }
        for (int i = 0; i < node.getChildCount(); i++) {
            collectBarNodes(node.getChild(i), depth + 1, screenH, out);
        }
    }

    /** Instagram inbox ya kisi bhi app me search bar (chahe TextView/Button ho ya EditText) ko tap karke active karta hai. */
    public boolean clickSearchBar(String pkg) {
        AccessibilityNodeInfo root = rootForPackage(pkg);
        if (root == null) return false;
        String[] searchIds = new String[]{
                "search_edit_text", "row_search_edit_text", "action_bar_search_edit_text",
                "search_bar", "search_row", "meta_ai_search"
        };
        for (String id : searchIds) {
            AccessibilityNodeInfo hit = findByViewId(root, id, 0);
            if (hit != null && clickNode(hit)) {
                Log.d(TAG, "clickSearchBar: clicked viewId=" + id);
                return true;
            }
        }
        return clickByLabel(pkg, new String[]{
                "ask meta ai or search", "search", "search or ask meta ai", "खोजें", "सर्च"
        });
    }

    /** Screen par label wala node hai ya nahi (click kiye bina). */
    public boolean hasLabel(String pkg, String label) {
        AccessibilityNodeInfo root = rootForPackage(pkg);
        return root != null && findByLabel(root, label.toLowerCase(Locale.ROOT), false, 0) != null;
    }

    /** Editable box dikh raha hai ya nahi (hintPart khali = koi bhi). */
    public boolean hasEdit(String pkg, String hintPart) {
        AccessibilityNodeInfo root = rootForPackage(pkg);
        return root != null && findEdit(root, hintPart == null ? "" : hintPart.toLowerCase(Locale.ROOT), 0) != null;
    }

    /** Editable box me text likhta hai (ACTION_SET_TEXT + Clipboard ACTION_PASTE fallback). */
    public boolean typeInto(String pkg, String hintPart, String text) {
        AccessibilityNodeInfo root = rootForPackage(pkg);
        if (root == null) return false;
        AccessibilityNodeInfo e = findEdit(root, hintPart == null ? "" : hintPart.toLowerCase(Locale.ROOT), 0);
        if (e == null) return false;
        return setTextOnEditNode(e, text);
    }

    /** Chat composer EditText (screen ke neeche wala box) me message likhta hai. */
    public boolean typeIntoMessageBox(String pkg, String text) {
        AccessibilityNodeInfo root = rootForPackage(pkg);
        if (root == null) return false;

        // 1. Known composer view IDs
        String[] ids = new String[]{"row_thread_composer_edittext", "composer_edittext", "message_edit_text"};
        for (String id : ids) {
            AccessibilityNodeInfo e = findByViewId(root, id, 0);
            if (e != null && isEdit(e)) {
                Log.d(TAG, "typeIntoMessageBox: matched viewId=" + id);
                return setTextOnEditNode(e, text);
            }
        }

        // 2. Hint match (English + Hindi)
        String[] hints = new String[]{"message", "मैसेज", "संदेश", "write", "लिखें"};
        for (String h : hints) {
            AccessibilityNodeInfo e = findEdit(root, h, 0);
            if (e != null) {
                Log.d(TAG, "typeIntoMessageBox: matched hint=" + h);
                return setTextOnEditNode(e, text);
            }
        }

        // 3. Any EditText located in bottom half of screen (composer position)
        DisplayMetrics dm = getResources().getDisplayMetrics();
        AccessibilityNodeInfo bottomEdit = findBottomEdit(root, 0, dm.heightPixels);
        if (bottomEdit != null) {
            Log.d(TAG, "typeIntoMessageBox: matched bottom-half EditText");
            return setTextOnEditNode(bottomEdit, text);
        }
        return false;
    }

    public boolean hasMessageComposer(String pkg) {
        AccessibilityNodeInfo root = rootForPackage(pkg);
        if (root == null) return false;
        if (findByViewId(root, "row_thread_composer_edittext", 0) != null) return true;
        if (findEdit(root, "message", 0) != null || findEdit(root, "मैसेज", 0) != null) return true;
        DisplayMetrics dm = getResources().getDisplayMetrics();
        return findBottomEdit(root, 0, dm.heightPixels) != null;
    }

    private AccessibilityNodeInfo findBottomEdit(AccessibilityNodeInfo node, int depth, int screenH) {
        if (node == null || depth > 40) return null;
        if (isEdit(node)) {
            Rect r = new Rect();
            node.getBoundsInScreen(r);
            if (r.top > screenH * 0.45f && r.width() > 40 && r.height() > 16) {
                return node;
            }
        }
        for (int i = 0; i < node.getChildCount(); i++) {
            AccessibilityNodeInfo r = findBottomEdit(node.getChild(i), depth + 1, screenH);
            if (r != null) return r;
        }
        return null;
    }

    private boolean setTextOnEditNode(AccessibilityNodeInfo e, String text) {
        if (e == null) return false;
        e.performAction(AccessibilityNodeInfo.ACTION_FOCUS);
        e.performAction(AccessibilityNodeInfo.ACTION_CLICK);
        Bundle b = new Bundle();
        b.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, text);
        boolean ok = e.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, b);
        Log.d(TAG, "setTextOnEditNode ACTION_SET_TEXT=" + ok + " len=" + (text == null ? 0 : text.length()));
        if (ok) return true;

        // Fallback: ClipboardManager + ACTION_PASTE (for apps that reject ACTION_SET_TEXT)
        try {
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm != null) {
                cm.setPrimaryClip(ClipData.newPlainText("mini_text", text));
                e.performAction(AccessibilityNodeInfo.ACTION_FOCUS);
                boolean pasted = e.performAction(AccessibilityNodeInfo.ACTION_PASTE);
                Log.d(TAG, "setTextOnEditNode ACTION_PASTE fallback=" + pasted);
                return pasted;
            }
        } catch (Exception ex) {
            Log.d(TAG, "setTextOnEditNode paste error: " + ex.getMessage());
        }
        return false;
    }

    /** Instagram chat ka Send button dabata hai (viewId -> label EN/HI -> bottom-right button). */
    public boolean clickInstagramSend(String pkg) {
        AccessibilityNodeInfo root = rootForPackage(pkg);
        if (root == null) return false;

        String[] sendIds = new String[]{
                "row_thread_composer_button_send", "direct_send_button", "send_button"
        };
        for (String id : sendIds) {
            AccessibilityNodeInfo hit = findByViewId(root, id, 0);
            if (hit != null && clickNode(hit)) {
                Log.d(TAG, "clickInstagramSend: clicked viewId=" + id);
                return true;
            }
        }

        if (clickByLabel(pkg, new String[]{"send", "send message", "भेजें", "सेंड"})) {
            Log.d(TAG, "clickInstagramSend: clicked by label");
            return true;
        }

        // Last resort: clickable button right next to the composer EditText on bottom-right
        DisplayMetrics dm = getResources().getDisplayMetrics();
        AccessibilityNodeInfo edit = findBottomEdit(root, 0, dm.heightPixels);
        if (edit != null) {
            Rect er = new Rect();
            edit.getBoundsInScreen(er);
            AccessibilityNodeInfo btn = findRightOfComposer(root, 0, er, dm.widthPixels);
            if (btn != null && clickNode(btn)) {
                Log.d(TAG, "clickInstagramSend: clicked right-of-composer button");
                return true;
            }
        }
        return false;
    }

    private AccessibilityNodeInfo findRightOfComposer(AccessibilityNodeInfo node, int depth, Rect composerRect, int screenW) {
        if (node == null || depth > 40) return null;
        if (!isEdit(node) && node.isClickable()) {
            Rect r = new Rect();
            node.getBoundsInScreen(r);
            boolean sameRow = Math.abs(r.centerY() - composerRect.centerY()) < Math.max(80, composerRect.height());
            boolean onRight = r.left >= composerRect.right - 20 && r.left > screenW * 0.68f;
            if (sameRow && onRight && r.width() > 24 && r.height() > 24) {
                return node;
            }
        }
        for (int i = 0; i < node.getChildCount(); i++) {
            AccessibilityNodeInfo res = findRightOfComposer(node.getChild(i), depth + 1, composerRect, screenW);
            if (res != null) return res;
        }
        return null;
    }

    /**
     * Search results me naam wali best contact row dabata hai:
     * search box aur uske upar ke elements skip hote hain, "Search for ..." / Meta AI skip hota hai,
     * aur fuzzy edit-distance match bhi support karta hai.
     */
    public boolean clickResultNamed(String pkg, String name) {
        AccessibilityNodeInfo root = rootForPackage(pkg);
        if (root == null || name == null || name.trim().isEmpty()) return false;

        int searchBottom = 0;
        AccessibilityNodeInfo searchBox = findEdit(root, "search", 0);
        if (searchBox == null) searchBox = findEdit(root, "", 0);
        if (searchBox != null) {
            Rect sr = new Rect();
            searchBox.getBoundsInScreen(sr);
            searchBottom = sr.bottom;
        }

        String q = name.toLowerCase(Locale.ROOT).trim();
        String[] words = q.split("\\s+");

        List<AccessibilityNodeInfo> candidates = new ArrayList<AccessibilityNodeInfo>();
        collectResultNodes(root, 0, searchBottom, candidates);

        AccessibilityNodeInfo best = null;
        int bestScore = 0;
        int bestTop = Integer.MAX_VALUE;

        for (AccessibilityNodeInfo n : candidates) {
            String t = lower(n.getText()).trim();
            String d = lower(n.getContentDescription()).trim();
            String combined = (t + " " + d).trim();
            if (combined.isEmpty()) continue;
            if (combined.startsWith("search for") || combined.contains("ask meta ai")
                    || combined.equals("meta ai") || combined.equals("see all")
                    || combined.equals("clear") || combined.equals("cancel")
                    || combined.equals("messages") || combined.equals("channels")
                    || combined.equals("more") || combined.equals("accounts")) {
                continue;
            }

            int score = scoreContactMatch(t, d, q, words);
            if (score <= 0) continue;

            Rect r = new Rect();
            n.getBoundsInScreen(r);
            if (score > bestScore || (score == bestScore && r.top < bestTop)) {
                bestScore = score;
                bestTop = r.top;
                best = n;
            }
        }

        if (best != null) {
            Log.d(TAG, "clickResultNamed: matched '" + q + "' score=" + bestScore
                    + " text=" + truncate(String.valueOf(best.getText()), 40)
                    + " top=" + bestTop + " (searchBottom=" + searchBottom + ")");
            if (clickNode(best)) return true;
            Rect br = new Rect();
            best.getBoundsInScreen(br);
            if (br.width() > 8 && br.height() > 8) {
                Log.d(TAG, "clickResultNamed: clickNode failed, falling back to gesture tap at (" + br.centerX() + "," + br.centerY() + ")");
                return tap(br.centerX(), br.centerY());
            }
            return false;
        }
        Log.d(TAG, "clickResultNamed: no matching row for '" + q + "' (candidates=" + candidates.size()
                + ", searchBottom=" + searchBottom + ")");
        return false;
    }

    private void collectResultNodes(AccessibilityNodeInfo node, int depth, int minTop, List<AccessibilityNodeInfo> out) {
        if (node == null || depth > 40) return;
        if (!isEdit(node)) {
            Rect r = new Rect();
            node.getBoundsInScreen(r);
            if (r.top >= minTop && r.width() > 12 && r.height() > 12) {
                CharSequence t = node.getText();
                CharSequence d = node.getContentDescription();
                if ((t != null && t.length() > 0) || (d != null && d.length() > 0)) {
                    out.add(node);
                }
            }
        }
        for (int i = 0; i < node.getChildCount(); i++) {
            collectResultNodes(node.getChild(i), depth + 1, minTop, out);
        }
    }

    private static int scoreContactMatch(String t, String d, String q, String[] words) {
        if (t.equals(q) || d.equals(q)) return 100;
        if (t.startsWith(q + " ") || t.startsWith(q + "_") || t.startsWith(q + ".") || d.startsWith(q + " ")) return 85;
        if ((!t.isEmpty() && t.contains(q)) || (!d.isEmpty() && d.contains(q))) return 70;
        // Word match
        for (String w : words) {
            if (w.length() >= 3 && ((!t.isEmpty() && t.contains(w)) || (!d.isEmpty() && d.contains(w)))) {
                return 55;
            }
        }
        // Fuzzy Levenshtein match against tokens in t/d (for slight STT mishearings like "ria" -> "riya")
        String combined = (t + " " + d).replaceAll("[^a-z0-9\\s]", " ").trim();
        if (!combined.isEmpty() && q.length() >= 3) {
            String[] tokens = combined.split("\\s+");
            for (String tok : tokens) {
                if (tok.length() < 3) continue;
                int maxDist = q.length() <= 4 ? 1 : 2;
                int dist = levenshtein(q, tok);
                if (dist <= maxDist) {
                    return 45 - dist * 10;
                }
            }
        }
        return 0;
    }

    public static int levenshtein(String a, String b) {
        if (a == null) a = "";
        if (b == null) b = "";
        int la = a.length();
        int lb = b.length();
        if (la == 0) return lb;
        if (lb == 0) return la;
        int[] prev = new int[lb + 1];
        int[] curr = new int[lb + 1];
        for (int j = 0; j <= lb; j++) prev[j] = j;
        for (int i = 1; i <= la; i++) {
            curr[0] = i;
            char ca = a.charAt(i - 1);
            for (int j = 1; j <= lb; j++) {
                int cost = (ca == b.charAt(j - 1)) ? 0 : 1;
                curr[j] = Math.min(Math.min(curr[j - 1] + 1, prev[j] + 1), prev[j - 1] + cost);
            }
            int[] tmp = prev;
            prev = curr;
            curr = tmp;
        }
        return prev[lb];
    }

    /* ---------------- Result list: pehla/dusra/upar/neeche + options + debug ---------------- */

    /** Checks whether the node itself, its descendants, or an immediate card parent carries an Ad/Sponsored marker. */
    private boolean isNodeAdCard(AccessibilityNodeInfo node, String ownText, String childSnippet) {
        if (isAdOrSponsoredText(ownText) || isAdOrSponsoredText(childSnippet)) return true;
        try {
            AccessibilityNodeInfo p = node.getParent();
            if (p != null) {
                String pDesc = lower(p.getContentDescription());
                if (isAdOrSponsoredText(pDesc)) return true;
                // Check sibling badges inside the same card (e.g. "Sponsored" / "Visit advertiser" / "Shop" / "Install" / "Sign up")
                Rect nr = new Rect();
                Rect pr = new Rect();
                node.getBoundsInScreen(nr);
                p.getBoundsInScreen(pr);
                if (pr.height() > 0 && pr.height() <= Math.max(nr.height() * 2, 700)) {
                    int cc = Math.min(p.getChildCount(), 10);
                    for (int i = 0; i < cc; i++) {
                        AccessibilityNodeInfo sib = p.getChild(i);
                        if (sib == null || sib.equals(node)) continue;
                        String st = lower(sib.getText()) + " " + lower(sib.getContentDescription());
                        if (isAdOrSponsoredText(st)) return true;
                    }
                }
            }
        } catch (Exception ignored) {
        }
        return false;
    }

    /**
     * Layer (b): Content-description row collector matching video/views/ago/lakh/crore/minutes/play.
     */
    private void collectRows(AccessibilityNodeInfo node, int depth, int w, int h, List<AccessibilityNodeInfo> out) {
        if (node == null || depth > 40) return;
        if (!isEdit(node)) {
            CharSequence d = node.getContentDescription();
            if (d != null) {
                String s = d.toString().toLowerCase(Locale.ROOT);
                if (looksLikeMediaDescription(s)) {
                    Rect r = new Rect();
                    node.getBoundsInScreen(r);
                    if (r.top > h * 0.08f && r.bottom <= h * 0.96f
                            && r.width() > w * 0.35f && r.height() > h * 0.05f) {
                        String childSnippet = collectSnippetText(node, 0).toLowerCase(Locale.ROOT);
                        if (isNodeAdCard(node, s, childSnippet)) {
                            Log.d(TAG, "Layer(b) skipped Ad/Sponsored row: " + truncate(s, 55));
                            return;
                        }
                        out.add(node);
                        return; // row ke andar mat jao
                    }
                }
            }
        }
        for (int i = 0; i < node.getChildCount(); i++) {
            collectRows(node.getChild(i), depth + 1, w, h, out);
        }
    }

    /**
     * Checks whether a candidate row has a thumbnail-sized child (YouTube 16:9 video thumbnail or
     * YT Music square album-art thumbnail) for Layer (c) geometry detection.
     */
    private boolean hasThumbnailSizedChild(AccessibilityNodeInfo node, int depth, int w, int h) {
        if (node == null || depth > 5) return false;
        int cc = node.getChildCount();
        for (int i = 0; i < cc; i++) {
            AccessibilityNodeInfo ch = node.getChild(i);
            if (ch == null) continue;
            Rect cr = new Rect();
            ch.getBoundsInScreen(cr);
            int cw = cr.width();
            int chH = cr.height();
            // Wide YouTube / Vanced / Home Feed thumbnail (full-width or split-row thumbnail)
            boolean wideThumb = cw >= w * 0.22f && chH >= h * 0.055f && chH <= h * 0.42f;
            // Square YT Music / compact search thumbnail (album art)
            boolean squareThumb = cw >= w * 0.10f && chH >= h * 0.042f && cw <= w * 0.40f
                    && chH <= h * 0.20f && Math.abs(cw - chH) <= Math.max(cw, chH) * 0.45f;
            if (wideThumb || squareThumb) {
                String cls = lower(ch.getClassName());
                String id = lower(ch.getViewIdResourceName());
                if (cls.contains("image") || cls.contains("view") || cls.contains("frame")
                        || id.contains("thumb") || id.contains("artwork") || id.contains("image")) {
                    return true;
                }
            }
            if (hasThumbnailSizedChild(ch, depth + 1, w, h)) return true;
        }
        return false;
    }

    /**
     * Layer (c) geometry row collector: large clickable rows with a thumbnail-sized child
     * (handles YouTube Home Feed, Vanced, ReVanced, and YT Music cards even without rich contentDescription).
     */
    private void collectStructuralRows(AccessibilityNodeInfo node, int depth, int w, int h, List<AccessibilityNodeInfo> out) {
        if (node == null || depth > 32) return;
        if (!isEdit(node) && node.isClickable()) {
            Rect r = new Rect();
            node.getBoundsInScreen(r);
            boolean cardSize = r.top >= h * 0.09f && r.bottom <= h * 0.95f
                    && r.width() >= w * 0.52f
                    && r.height() >= Math.max(85, (int) (h * 0.065f)) && r.height() <= h * 0.62f;
            if (cardSize) {
                String desc = lower(node.getContentDescription());
                String txt = collectSnippetText(node, 0).toLowerCase(Locale.ROOT);
                String combined = (desc + " " + txt).trim();
                if (isNodeAdCard(node, desc, txt)) {
                    Log.d(TAG, "Layer(c) skipped Ad/Sponsored card: " + truncate(combined, 55));
                    return;
                }
                boolean hasThumb = hasThumbnailSizedChild(node, 0, w, h);
                if (combined.length() >= 8 && !isExcludedMediaText(combined) && (hasThumb || hasRichVideoMeta(combined))) {
                    out.add(node);
                    return;
                }
            }
        }
        for (int i = 0; i < node.getChildCount(); i++) {
            collectStructuralRows(node.getChild(i), depth + 1, w, h, out);
        }
    }

    private String collectSnippetText(AccessibilityNodeInfo node, int depth) {
        if (node == null || depth > 8) return "";
        StringBuilder sb = new StringBuilder();
        CharSequence d = node.getContentDescription();
        CharSequence t = node.getText();
        if (t != null && t.length() > 0) sb.append(t).append(" ");
        if (d != null && d.length() > 0 && (t == null || !d.toString().equals(t.toString()))) {
            sb.append(d).append(" ");
        }
        if (sb.length() < 160) {
            for (int i = 0; i < node.getChildCount(); i++) {
                String c = collectSnippetText(node.getChild(i), depth + 1);
                if (!c.isEmpty()) {
                    sb.append(c).append(" ");
                    if (sb.length() >= 160) break;
                }
            }
        }
        return sb.toString().replaceAll("\\s+", " ").trim();
    }

    private List<AccessibilityNodeInfo> mediaRowsFromRoot(AccessibilityNodeInfo root) {
        List<AccessibilityNodeInfo> out = new ArrayList<AccessibilityNodeInfo>();
        if (root == null) return out;
        DisplayMetrics dm = getResources().getDisplayMetrics();
        collectRows(root, 0, dm.widthPixels, dm.heightPixels, out);
        int countB = out.size();
        int addedC = 0;
        if (out.size() < 6) {
            List<AccessibilityNodeInfo> structural = new ArrayList<AccessibilityNodeInfo>();
            collectStructuralRows(root, 0, dm.widthPixels, dm.heightPixels, structural);
            for (AccessibilityNodeInfo cand : structural) {
                Rect rc = new Rect();
                cand.getBoundsInScreen(rc);
                boolean overlapsExisting = false;
                for (AccessibilityNodeInfo ex : out) {
                    Rect re = new Rect();
                    ex.getBoundsInScreen(re);
                    if (Math.abs(rc.centerY() - re.centerY()) < Math.max(48, Math.min(rc.height(), re.height()) / 2)) {
                        overlapsExisting = true;
                        break;
                    }
                }
                if (!overlapsExisting) {
                    out.add(cand);
                    addedC++;
                }
            }
        }
        Collections.sort(out, new Comparator<AccessibilityNodeInfo>() {
            @Override
            public int compare(AccessibilityNodeInfo a, AccessibilityNodeInfo b) {
                Rect ra = new Rect();
                Rect rb = new Rect();
                a.getBoundsInScreen(ra);
                b.getBoundsInScreen(rb);
                return ra.top - rb.top;
            }
        });
        Log.d(TAG, "mediaRowsFromRoot: pkg=" + root.getPackageName()
                + " layerB=" + countB + " layerC_added=" + addedC + " totalNonAd=" + out.size());
        return out;
    }

    /** Screen par dikhne wale non-ad video/gaane ki rows, upar se neeche ke order me. */
    public List<AccessibilityNodeInfo> mediaRows(String pkg) {
        AccessibilityNodeInfo root = rootForPackage(pkg);
        return mediaRowsFromRoot(root);
    }

    /**
     * Resolves "jo screen par dikh raha hai" = first FULLY VISIBLE non-ad row below the previous pick.
     */
    public int resolveScreenVisibleIndex(String pkg, int prevPickedIdx) {
        List<AccessibilityNodeInfo> rows = mediaRows(pkg);
        if (rows.isEmpty()) return 0;
        DisplayMetrics dm = getResources().getDisplayMetrics();
        int minTop = (int) (dm.heightPixels * 0.09f);
        int maxBottom = (int) (dm.heightPixels * 0.91f);
        int start = (prevPickedIdx >= 0) ? (prevPickedIdx + 1) : 0;
        for (int i = start; i < rows.size(); i++) {
            Rect r = new Rect();
            rows.get(i).getBoundsInScreen(r);
            if (r.top >= minTop && r.bottom <= maxBottom && r.height() >= 48) {
                Log.d(TAG, "resolveScreenVisibleIndex: prev=" + prevPickedIdx + " rows=" + rows.size()
                        + " -> fully-visible below idx=" + i + " bounds=" + r.toShortString());
                return i;
            }
        }
        for (int i = 0; i < rows.size(); i++) {
            Rect r = new Rect();
            rows.get(i).getBoundsInScreen(r);
            if (r.top >= minTop && r.bottom <= maxBottom && r.height() >= 48) {
                Log.d(TAG, "resolveScreenVisibleIndex: fallback first fully-visible idx=" + i);
                return i;
            }
        }
        int fallback = Math.min(Math.max(0, start), rows.size() - 1);
        Log.d(TAG, "resolveScreenVisibleIndex: fallback idx=" + fallback);
        return fallback;
    }

    public static final class MediaClickResult {
        public final boolean dispatched;
        public final int resolvedIdx;
        public final int totalRows;
        public final String strategyUsed;
        public final Rect bounds;
        public final String title;

        public MediaClickResult(boolean dispatched, int resolvedIdx, int totalRows,
                                String strategyUsed, Rect bounds, String title) {
            this.dispatched = dispatched;
            this.resolvedIdx = resolvedIdx;
            this.totalRows = totalRows;
            this.strategyUsed = strategyUsed != null ? strategyUsed : "none";
            this.bounds = bounds != null ? bounds : new Rect();
            this.title = title != null ? title : "";
        }
    }

    /**
     * Layer (d) & (e): Clicks non-ad media row `n` (n == -2 means LAST).
     * When preferGesture == false: tries ACTION_CLICK on row or nearest clickable parent first, then gesture tap at row centre.
     * When preferGesture == true (used on 1.5s retry): tries gesture tap at row/thumbnail centre first, then ACTION_CLICK.
     */
    public MediaClickResult clickNthMediaWithStrategy(String pkg, int n, boolean preferGesture) {
        List<AccessibilityNodeInfo> rows = mediaRows(pkg);
        int targetIdx = (n == -2) ? (rows.size() - 1) : n;
        Log.d(TAG, "clickNthMediaWithStrategy: pkg=" + pkg + " req=" + n
                + " resolvedIdx=" + targetIdx + " rows=" + rows.size() + " preferGesture=" + preferGesture);
        if (targetIdx < 0 || targetIdx >= rows.size()) {
            return new MediaClickResult(false, -1, rows.size(), "out_of_range", null, "");
        }
        AccessibilityNodeInfo row = rows.get(targetIdx);
        Rect r = new Rect();
        row.getBoundsInScreen(r);
        String title = truncate(
                row.getContentDescription() != null && row.getContentDescription().length() > 0
                        ? row.getContentDescription().toString()
                        : collectSnippetText(row, 0),
                60);
        Log.d(TAG, "clickNthMediaWithStrategy: target bounds=" + r.toShortString() + " title='" + title + "'");

        if (!preferGesture) {
            // Layer (d): ACTION_CLICK on row or nearest clickable parent
            AccessibilityNodeInfo clickable = row;
            while (clickable != null && !clickable.isClickable()) clickable = clickable.getParent();
            if (clickable != null && clickable.performAction(AccessibilityNodeInfo.ACTION_CLICK)) {
                Log.d(TAG, "Layer(d) ACTION_CLICK succeeded on idx=" + targetIdx);
                return new MediaClickResult(true, targetIdx, rows.size(), "action_click", r, title);
            }
            // Fallback to Layer (e): gesture tap at row centre
            if (r.width() > 8 && r.height() > 8) {
                Log.d(TAG, "Layer(d) ACTION_CLICK unavailable, falling back to Layer(e) gesture centre tap");
                boolean ok = tap(r.centerX(), r.centerY());
                return new MediaClickResult(ok, targetIdx, rows.size(), "gesture_center", r, title);
            }
            return new MediaClickResult(false, targetIdx, rows.size(), "none", r, title);
        } else {
            // Retry alternate strategy: Layer (e) gesture tap (thumbnail upper-centre on tall home-feed cards, centre on compact rows)
            if (r.width() > 8 && r.height() > 8) {
                DisplayMetrics dm = getResources().getDisplayMetrics();
                float tapY = (r.height() > dm.heightPixels * 0.22f)
                        ? (r.top + r.height() * 0.36f)
                        : r.centerY();
                Log.d(TAG, "Layer(e) retry gesture tap at (" + r.centerX() + ", " + (int) tapY + ") for idx=" + targetIdx);
                boolean ok = tap(r.centerX(), tapY);
                if (ok) {
                    return new MediaClickResult(true, targetIdx, rows.size(), "gesture_center", r, title);
                }
            }
            AccessibilityNodeInfo clickable = row;
            while (clickable != null && !clickable.isClickable()) clickable = clickable.getParent();
            if (clickable != null && clickable.performAction(AccessibilityNodeInfo.ACTION_CLICK)) {
                Log.d(TAG, "Layer(d) retry ACTION_CLICK succeeded on idx=" + targetIdx);
                return new MediaClickResult(true, targetIdx, rows.size(), "action_click", r, title);
            }
            return new MediaClickResult(false, targetIdx, rows.size(), "none", r, title);
        }
    }

    /** Direct gesture tap on a saved row bounding box (centre / thumbnail area). */
    public boolean tapRowBounds(Rect r, boolean upperThumbnailArea) {
        if (r == null || r.width() <= 8 || r.height() <= 8) return false;
        float tapY = upperThumbnailArea ? (r.top + r.height() * 0.36f) : r.centerY();
        Log.d(TAG, "Layer(e) tapRowBounds at (" + r.centerX() + ", " + (int) tapY + ") rect=" + r.toShortString());
        return tap(r.centerX(), tapY);
    }

    /**
     * Index n ke hisaab se visible non-ad media row click karta hai:
     * n >= 0: exact row index
     * n == -2: LAST visible non-ad row
     * ACTION_CLICK fail hone par bounds ke center par dispatchGesture tap fallback karta hai.
     */
    public boolean clickNthMedia(String pkg, int n) {
        return clickNthMediaWithStrategy(pkg, n, false).dispatched;
    }

    public List<String> mediaTitles(String pkg, int max) {
        List<String> titles = new ArrayList<String>();
        for (AccessibilityNodeInfo n : mediaRows(pkg)) {
            CharSequence d = n.getContentDescription();
            String t = (d != null && d.length() > 0) ? d.toString() : collectSnippetText(n, 0);
            if (t == null || t.trim().isEmpty()) continue;
            if (isAdOrSponsoredText(t)) continue;
            int cut = t.indexOf(" - ");
            if (cut > 8) t = t.substring(0, cut);
            if (t.length() > 70) t = t.substring(0, 70);
            titles.add(t.trim());
            if (titles.size() >= max) break;
        }
        Log.d(TAG, "mediaTitles: pkg=" + pkg + " returning " + titles.size() + " non-ad titles");
        return titles;
    }

    /** Editable box me text likh kar Enter/Search dabata hai (API 30+). */
    public boolean pressEnterInEdit(String pkg) {
        if (Build.VERSION.SDK_INT < 30) return false;
        AccessibilityNodeInfo root = rootForPackage(pkg);
        if (root == null) return false;
        AccessibilityNodeInfo e = findEdit(root, "", 0);
        if (e == null) return false;
        return e.performAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_IME_ENTER.getId());
    }

    /** Live foreground package nikalta hai (active external window -> lastExternalPkg -> active window). */
    public String detectForegroundPackage() {
        try {
            AccessibilityNodeInfo ext = activeExternalRoot(false);
            if (ext != null && ext.getPackageName() != null) {
                String ep = ext.getPackageName().toString();
                if (!ep.isEmpty() && !ep.equals(getPackageName()) && !ep.equals("com.android.systemui")) {
                    lastExternalPkg = ep;
                    return ep;
                }
            }
        } catch (Exception ignored) {
        }
        if (lastExternalPkg != null && !lastExternalPkg.isEmpty()) {
            return lastExternalPkg;
        }
        try {
            AccessibilityNodeInfo active = getRootInActiveWindow();
            if (active != null && active.getPackageName() != null) {
                return active.getPackageName().toString();
            }
        } catch (Exception ignored) {
        }
        return "";
    }

    /** Foreground window ka readable root nikalta hai (preferred pkg -> live external window -> active window). */
    public AccessibilityNodeInfo foregroundRootForStatus(String preferredPkg) {
        if (preferredPkg != null && !preferredPkg.trim().isEmpty()) {
            AccessibilityNodeInfo byPref = rootForPackage(preferredPkg);
            if (byPref != null) return byPref;
        }
        AccessibilityNodeInfo ext = activeExternalRoot(false);
        if (ext != null) return ext;
        try {
            return getRootInActiveWindow();
        } catch (Exception ignored) {
            return null;
        }
    }

    public int countVideoRowsForStatus(String preferredPkg) {
        AccessibilityNodeInfo root = foregroundRootForStatus(preferredPkg);
        return root != null ? mediaRowsFromRoot(root).size() : 0;
    }

    /** Debug: status command & web diagnostic ke liye poori report. */
    public String diagnose(String pkg) {
        String liveFg = detectForegroundPackage();
        String target = (pkg == null || pkg.trim().isEmpty()) ? liveFg : pkg.trim();
        AccessibilityNodeInfo root = foregroundRootForStatus(target);
        String shownFg = (target != null && !target.isEmpty())
                ? target
                : (root != null && root.getPackageName() != null ? root.getPackageName().toString() : "none");
        boolean readable = root != null;
        int rowCount = readable ? mediaRowsFromRoot(root).size() : 0;

        StringBuilder sb = new StringBuilder();
        sb.append("AccessState: CONNECTED, foreground: ").append(shownFg);
        sb.append(", windowReadable: ").append(readable ? "YES" : "NO");
        sb.append(", videoRows: ").append(rowCount).append(" (non-ad)");
        try {
            List<AccessibilityWindowInfo> wins = getWindows();
            int winCount = wins == null ? 0 : wins.size();
            sb.append(", windows: ").append(winCount);
        } catch (Exception e) {
            sb.append(", windows: error");
        }
        sb.append(", battery: ").append(isBatteryUnrestricted(this) ? "unrestricted" : "restricted");
        Log.d(TAG, "diagnose: " + sb.toString());
        return sb.toString();
    }

    /* ---------------- Universal Full-Phone Voice Control Engine ---------------- */

    /** Current foreground screen ka sabse best non-Jarvis window root return karta hai (SystemUI panels include). */
    public AccessibilityNodeInfo activeExternalRoot(boolean includeSystemUi) {
        String ownPkg = getPackageName();
        if (Build.VERSION.SDK_INT >= 21) {
            try {
                List<AccessibilityWindowInfo> wins = getWindows();
                if (wins != null) {
                    AccessibilityNodeInfo best = null;
                    int bestArea = -1;
                    for (AccessibilityWindowInfo w : wins) {
                        if (w == null) continue;
                        int wType = w.getType();
                        if (wType == AccessibilityWindowInfo.TYPE_INPUT_METHOD) continue;
                        if (!includeSystemUi && wType == AccessibilityWindowInfo.TYPE_SYSTEM) continue;
                        AccessibilityNodeInfo r = w.getRoot();
                        if (r == null) continue;
                        CharSequence p = r.getPackageName();
                        String ps = p == null ? "" : p.toString();
                        if (ps.equals(ownPkg)) continue;
                        if (!includeSystemUi && ps.equals("com.android.systemui")) continue;
                        Rect b = new Rect();
                        w.getBoundsInScreen(b);
                        int area = Math.max(0, b.width()) * Math.max(0, b.height());
                        if (includeSystemUi && ps.equals("com.android.systemui") && area > 200000) {
                            return r; // Notification / Quick Settings shade khula hai
                        }
                        if (area > bestArea && r.getChildCount() > 0) {
                            bestArea = area;
                            best = r;
                        }
                    }
                    if (best != null) return best;
                }
            } catch (Exception ignored) {
            }
        }
        if (lastExternalPkg != null && !lastExternalPkg.isEmpty()) {
            AccessibilityNodeInfo byLast = rootForPackage(lastExternalPkg);
            if (byLast != null) return byLast;
        }
        AccessibilityNodeInfo active = getRootInActiveWindow();
        if (active != null && active.getPackageName() != null && !active.getPackageName().toString().equals(ownPkg)) {
            return active;
        }
        return null;
    }

    /** Kisi bhi screen par visible button / text / icon ko naam se dhoondh kar click/tap karta hai. */
    public boolean clickAnythingOnScreen(String query) {
        if (query == null || query.trim().isEmpty()) return false;
        String q = query.toLowerCase(Locale.ROOT).replaceAll("\\s+", " ").trim();
        AccessibilityNodeInfo root = activeExternalRoot(true);
        if (root == null) {
            Log.d(TAG, "clickAnythingOnScreen: no external root for '" + q + "'");
            return false;
        }
        List<AccessibilityNodeInfo> candidates = new ArrayList<AccessibilityNodeInfo>();
        collectLabeledNodes(root, 0, candidates);
        AccessibilityNodeInfo best = null;
        int bestScore = 0;
        for (AccessibilityNodeInfo n : candidates) {
            String lbl = nodeLabel(n);
            if (lbl.isEmpty()) continue;
            int sc = scoreScreenLabel(lbl, q);
            if (sc > 0 && n.isClickable()) sc += 8;
            if (sc > bestScore) {
                bestScore = sc;
                best = n;
            }
        }
        if (best != null && bestScore >= 55) {
            Log.d(TAG, "clickAnythingOnScreen: matched '" + nodeLabel(best) + "' score=" + bestScore + " for q='" + q + "'");
            if (clickNode(best)) return true;
            Rect r = new Rect();
            best.getBoundsInScreen(r);
            if (r.width() > 4 && r.height() > 4) {
                return tap(r.centerX(), r.centerY());
            }
        }
        Log.d(TAG, "clickAnythingOnScreen: no match for '" + q + "' (checked " + candidates.size() + " nodes)");
        return false;
    }

    private void collectLabeledNodes(AccessibilityNodeInfo n, int depth, List<AccessibilityNodeInfo> out) {
        if (n == null || depth > 22 || out.size() >= 180) return;
        if (n.isVisibleToUser()) {
            String lbl = nodeLabel(n);
            if (!lbl.isEmpty()) {
                Rect r = new Rect();
                n.getBoundsInScreen(r);
                if (r.width() > 8 && r.height() > 8 && r.top >= 0) {
                    out.add(n);
                }
            }
        }
        for (int i = 0; i < n.getChildCount(); i++) {
            collectLabeledNodes(n.getChild(i), depth + 1, out);
        }
    }

    private String nodeLabel(AccessibilityNodeInfo n) {
        if (n == null) return "";
        CharSequence t = n.getText();
        CharSequence d = n.getContentDescription();
        String s = "";
        if (t != null && t.length() > 0) s = t.toString();
        else if (d != null && d.length() > 0) s = d.toString();
        return s.replaceAll("\\s+", " ").trim();
    }

    private int scoreScreenLabel(String rawLabel, String q) {
        String low = rawLabel.toLowerCase(Locale.ROOT).trim();
        if (low.equals(q)) return 100;
        if (low.startsWith(q + " ") || low.endsWith(" " + q) || low.contains(" " + q + " ")) return 88;
        if (low.contains(q)) return Math.max(70, 84 - Math.min(14, low.length() - q.length()));
        if (q.length() >= 4 && q.contains(low) && low.length() >= 3) return 68;
        String[] words = low.split("[^a-z0-9]+");
        String[] qWords = q.split("[^a-z0-9]+");
        int hits = 0;
        for (String qw : qWords) {
            if (qw.length() < 2) continue;
            for (String w : words) {
                if (w.isEmpty()) continue;
                if (w.equals(qw)) {
                    hits += 2;
                    break;
                }
                if (qw.length() >= 4 && w.length() >= 4 && levenshtein(w, qw) <= 1) {
                    hits += 1;
                    break;
                }
            }
        }
        if (hits >= qWords.length * 2 && qWords.length > 0) return 82;
        if (hits > 0 && qWords.length > 0) return 55 + Math.min(20, hits * 8);
        return 0;
    }

    /** Screen ke top visible clickable buttons/items ki list (numbered tap ke liye). */
    public List<AccessibilityNodeInfo> screenInteractiveNodes(int max) {
        List<AccessibilityNodeInfo> out = new ArrayList<AccessibilityNodeInfo>();
        AccessibilityNodeInfo root = activeExternalRoot(true);
        if (root == null) return out;
        List<AccessibilityNodeInfo> all = new ArrayList<AccessibilityNodeInfo>();
        collectClickableScreenNodes(root, 0, all);
        Collections.sort(all, new Comparator<AccessibilityNodeInfo>() {
            @Override
            public int compare(AccessibilityNodeInfo a, AccessibilityNodeInfo b) {
                Rect ra = new Rect();
                Rect rb = new Rect();
                a.getBoundsInScreen(ra);
                b.getBoundsInScreen(rb);
                if (Math.abs(ra.top - rb.top) > 25) return ra.top - rb.top;
                return ra.left - rb.left;
            }
        });
        List<String> seen = new ArrayList<String>();
        for (AccessibilityNodeInfo n : all) {
            String lbl = nodeLabel(n);
            if (lbl.isEmpty()) lbl = collectSnippetText(n, 0);
            if (lbl.isEmpty() || lbl.length() < 2) continue;
            String key = lbl.toLowerCase(Locale.ROOT);
            if (seen.contains(key)) continue;
            seen.add(key);
            out.add(n);
            if (out.size() >= max) break;
        }
        return out;
    }

    private void collectClickableScreenNodes(AccessibilityNodeInfo n, int depth, List<AccessibilityNodeInfo> out) {
        if (n == null || depth > 20 || out.size() >= 80) return;
        if (n.isVisibleToUser() && n.isClickable()) {
            Rect r = new Rect();
            n.getBoundsInScreen(r);
            if (r.width() > 24 && r.height() > 24 && r.top >= 40) {
                String lbl = nodeLabel(n);
                if (lbl.isEmpty()) lbl = collectSnippetText(n, 0);
                if (!lbl.isEmpty()) {
                    out.add(n);
                    return;
                }
            }
        }
        for (int i = 0; i < n.getChildCount(); i++) {
            collectClickableScreenNodes(n.getChild(i), depth + 1, out);
        }
    }

    public List<String> screenInteractiveLabels(int max) {
        List<String> out = new ArrayList<String>();
        for (AccessibilityNodeInfo n : screenInteractiveNodes(max)) {
            String lbl = nodeLabel(n);
            if (lbl.isEmpty()) lbl = collectSnippetText(n, 0);
            if (lbl.length() > 48) lbl = lbl.substring(0, 48);
            out.add(lbl.trim());
        }
        return out;
    }

    public boolean clickScreenItem(int index) {
        List<AccessibilityNodeInfo> items = screenInteractiveNodes(10);
        if (index < 0 || index >= items.size()) return false;
        AccessibilityNodeInfo target = items.get(index);
        if (clickNode(target)) return true;
        Rect r = new Rect();
        target.getBoundsInScreen(r);
        return r.width() > 4 && r.height() > 4 && tap(r.centerX(), r.centerY());
    }

    /** Helper: tries exact match first, then substring match across multiple labels on a root node. */
    private AccessibilityNodeInfo findByLabel(AccessibilityNodeInfo root, String[] labels, int depth) {
        if (root == null || labels == null) return null;
        for (String lbl : labels) {
            if (lbl == null || lbl.isEmpty()) continue;
            AccessibilityNodeInfo hit = findByLabel(root, lbl, true, depth);
            if (hit != null) return hit;
        }
        for (String lbl : labels) {
            if (lbl == null || lbl.isEmpty()) continue;
            AccessibilityNodeInfo hit = findByLabel(root, lbl, false, depth);
            if (hit != null) return hit;
        }
        return null;
    }

    /** Quick Settings panel me Wi-Fi / Bluetooth / Data / Hotspot / Airplane / Rotate / Dark Mode tile click karta hai. */
    public boolean clickQuickSettingTile(String[] labels) {
        if (labels == null || labels.length == 0) return false;
        AccessibilityNodeInfo root = rootForPackage("com.android.systemui");
        if (root == null) root = activeExternalRoot(true);
        if (root == null) return false;
        AccessibilityNodeInfo hit = findByLabel(root, labels, 0);
        if (hit != null) {
            Log.d(TAG, "clickQuickSettingTile matched: " + nodeLabel(hit));
            if (clickNode(hit)) return true;
            Rect r = new Rect();
            hit.getBoundsInScreen(r);
            return r.width() > 4 && r.height() > 4 && tap(r.centerX(), r.centerY());
        }
        return false;
    }

    /** Kisi bhi app ke focused/visible EditText me text likhta hai (ACTION_SET_TEXT + paste fallback). */
    public boolean typeIntoActiveField(String text, boolean appendIfExisting) {
        if (text == null) return false;
        AccessibilityNodeInfo root = activeExternalRoot(false);
        if (root == null) return false;
        AccessibilityNodeInfo edit = root.findFocus(AccessibilityNodeInfo.FOCUS_INPUT);
        if (edit == null || !edit.isEditable()) {
            edit = findEdit(root, "", 0);
        }
        if (edit == null) {
            Log.d(TAG, "typeIntoActiveField: no EditText found");
            return false;
        }
        String finalText = text;
        if (appendIfExisting && edit.getText() != null && edit.getText().length() > 0) {
            String prev = edit.getText().toString().trim();
            CharSequence hint = Build.VERSION.SDK_INT >= 26 ? edit.getHintText() : null;
            if (!prev.isEmpty() && (hint == null || !prev.equalsIgnoreCase(hint.toString().trim()))) {
                finalText = prev + " " + text;
            }
        }
        return setTextOnEditNode(edit, finalText);
    }

    public boolean clearActiveField() {
        AccessibilityNodeInfo root = activeExternalRoot(false);
        if (root == null) return false;
        AccessibilityNodeInfo edit = root.findFocus(AccessibilityNodeInfo.FOCUS_INPUT);
        if (edit == null || !edit.isEditable()) edit = findEdit(root, "", 0);
        if (edit == null) return false;
        Bundle args = new Bundle();
        args.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, "");
        return edit.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args);
    }

    public boolean copyOrPasteActiveField(boolean paste) {
        AccessibilityNodeInfo root = activeExternalRoot(false);
        if (root == null) return false;
        AccessibilityNodeInfo edit = root.findFocus(AccessibilityNodeInfo.FOCUS_INPUT);
        if (edit == null || !edit.isEditable()) edit = findEdit(root, "", 0);
        if (edit == null) return false;
        edit.performAction(AccessibilityNodeInfo.ACTION_FOCUS);
        return edit.performAction(paste ? AccessibilityNodeInfo.ACTION_PASTE : AccessibilityNodeInfo.ACTION_COPY);
    }

    public boolean pressSubmitOrSend() {
        AccessibilityNodeInfo root = activeExternalRoot(false);
        if (root == null) return false;
        if (Build.VERSION.SDK_INT >= 30) {
            AccessibilityNodeInfo edit = root.findFocus(AccessibilityNodeInfo.FOCUS_INPUT);
            if (edit == null || !edit.isEditable()) edit = findEdit(root, "", 0);
            if (edit != null && edit.performAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_IME_ENTER.getId())) {
                return true;
            }
        }
        AccessibilityNodeInfo sendBtn = findByLabel(root, new String[]{
                "send", "bhejo", "भेजें", "post", "search", "खोजें", "submit", "done", "go"
        }, 0);
        return sendBtn != null && clickNode(sendBtn);
    }

    /** Camera screen par Shutter / Capture button dabata hai. */
    public boolean clickCameraShutter() {
        AccessibilityNodeInfo root = activeExternalRoot(false);
        if (root != null) {
            AccessibilityNodeInfo btn = findByLabel(root, new String[]{
                    "shutter", "take photo", "take picture", "capture", "record video",
                    "start recording", "photo", "कैप्चर", "फोटो लें"
            }, 0);
            if (btn != null && clickNode(btn)) return true;
        }
        DisplayMetrics dm = getResources().getDisplayMetrics();
        return tap(dm.widthPixels * 0.50f, dm.heightPixels * 0.87f);
    }

    /** WhatsApp chat me Send button dabata hai. */
    public boolean clickWhatsAppSend(String pkg) {
        if (clickByViewId(pkg, new String[]{
                pkg + ":id/send", "com.whatsapp:id/send", "com.whatsapp.w4b:id/send"
        })) {
            return true;
        }
        if (clickByLabel(pkg, new String[]{"send", "भेजें", "bhejo"})) {
            return true;
        }
        return clickInstagramSend(pkg);
    }
}
