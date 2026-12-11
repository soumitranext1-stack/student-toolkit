package __APP_ID__;

import android.accessibilityservice.AccessibilityService;
import android.accessibilityservice.AccessibilityServiceInfo;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import android.accessibilityservice.GestureDescription;
import android.content.Intent;
import android.graphics.Path;
import android.graphics.Rect;
import android.os.Build;
import android.os.Bundle;
import android.view.accessibility.AccessibilityWindowInfo;
import java.util.List;
import android.util.DisplayMetrics;
import android.view.accessibility.AccessibilityEvent;
import android.view.accessibility.AccessibilityNodeInfo;

/**
 * Mini ke haath: screen par tap, scroll, back/home, screen lock.
 * User ko ise Settings > Accessibility me ek baar ON karna padta hai.
 */
public class JarvisAccessibilityService extends AccessibilityService {
    public static volatile JarvisAccessibilityService instance;
    /** Aakhri baar jo doosri app (Mini/systemui ke alawa) saamne aayi. Tree na padh paye tab bhi pata rehta hai. */
    public static volatile String lastExternalPkg = "";

    private static final String YT_PACKAGE = "com.google.android.youtube";

    @Override
    protected void onServiceConnected() {
        super.onServiceConnected();
        instance = this;
        try {
            AccessibilityServiceInfo info = getServiceInfo();
            if (info != null) {
                info.flags |= AccessibilityServiceInfo.FLAG_RETRIEVE_INTERACTIVE_WINDOWS
                        | AccessibilityServiceInfo.FLAG_REPORT_VIEW_IDS
                        | AccessibilityServiceInfo.FLAG_INCLUDE_NOT_IMPORTANT_VIEWS;
                setServiceInfo(info);
            }
        } catch (Exception ignored) {
        }
    }

    @Override
    public void onAccessibilityEvent(AccessibilityEvent event) {
        if (event == null) return;
        if (event.getEventType() == AccessibilityEvent.TYPE_WINDOW_STATE_CHANGED) {
            CharSequence p = event.getPackageName();
            if (p != null) {
                String sp = p.toString();
                String low = sp.toLowerCase();
                if (!sp.equals(getPackageName()) && !sp.equals("com.android.systemui")
                        && !low.contains("inputmethod") && !low.contains("keyboard") && !low.contains("swiftkey")) {
                    lastExternalPkg = sp;
                }
            }
        }
    }

    @Override
    public void onInterrupt() {
    }

    @Override
    public boolean onUnbind(Intent intent) {
        instance = null;
        return super.onUnbind(intent);
    }

    @Override
    public void onDestroy() {
        instance = null;
        super.onDestroy();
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

    /* ---------------- gestures ---------------- */

    /** up=true: upar scroll (finger upar se neeche), up=false: neeche scroll (finger neeche se upar). */
    public boolean scroll(boolean up) {
        if (Build.VERSION.SDK_INT < 24) return false;
        DisplayMetrics m = getResources().getDisplayMetrics();
        float x = m.widthPixels / 2f;
        float top = m.heightPixels * 0.30f;
        float bottom = m.heightPixels * 0.70f;
        Path p = new Path();
        if (up) {
            p.moveTo(x, top);
            p.lineTo(x, bottom);
        } else {
            p.moveTo(x, bottom);
            p.lineTo(x, top);
        }
        GestureDescription.Builder b = new GestureDescription.Builder();
        b.addStroke(new GestureDescription.StrokeDescription(p, 0, 350));
        return dispatchGesture(b.build(), null, null);
    }

    public boolean tap(float x, float y) {
        if (Build.VERSION.SDK_INT < 24) return false;
        Path p = new Path();
        p.moveTo(x, y);
        GestureDescription.Builder b = new GestureDescription.Builder();
        b.addStroke(new GestureDescription.StrokeDescription(p, 0, 60));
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
        if (root == null && !pkg.equals(lastExternalPkg)) return false;
        DisplayMetrics m = getResources().getDisplayMetrics();
        return tap(m.widthPixels * fx, m.heightPixels * fy);
    }

    /* ---------------- YouTube / Vanced / ReVanced / Music: pehla result ---------------- */

    /**
     * YouTube me search results khule hon (screen par query likhi dikhe) to pehla video dabata hai.
     */
    public boolean clickFirstYoutubeVideo(String query) {
        return clickFirstMediaItem(YT_PACKAGE, query);
    }

    /**
     * YouTube, YouTube Vanced, ReVanced, RVX ya kisi bhi media app me pehla search result play karta hai.
     */
    public boolean clickFirstMediaItem(String targetPackage, String query) {
        String pkg = (targetPackage == null || targetPackage.trim().isEmpty()) ? YT_PACKAGE : targetPackage;
        AccessibilityNodeInfo root = rootForPackage(pkg);
        if (root == null) return false;

        String q = query == null ? "" : query.trim().toLowerCase();
        if (!q.isEmpty() && !hasQueryMatch(root, q)) return false; // abhi results page nahi khula

        DisplayMetrics dm = getResources().getDisplayMetrics();
        AccessibilityNodeInfo hit = findVideo(root, 0);
        if (hit == null) {
            hit = findPlayableResultRow(root, 0, dm.widthPixels, dm.heightPixels);
        }
        if (hit == null) return false;

        AccessibilityNodeInfo n = hit;
        while (n != null && !n.isClickable()) n = n.getParent();
        if (n != null && n.performAction(AccessibilityNodeInfo.ACTION_CLICK)) return true;
        Rect r = new Rect();
        hit.getBoundsInScreen(r);
        if (r.width() > 0 && r.height() > 0) {
            return tap(r.centerX(), r.centerY());
        }
        return false;
    }

    private boolean hasQueryMatch(AccessibilityNodeInfo root, String q) {
        if (hasText(root, q, 0)) return true;
        String[] words = q.split("\\s+");
        for (String w : words) {
            if (w.length() >= 3 && hasText(root, w, 0)) {
                return true;
            }
        }
        return false;
    }

    private boolean hasText(AccessibilityNodeInfo node, String q, int depth) {
        if (node == null || depth > 40) return false;
        CharSequence t = node.getText();
        if (t != null && t.toString().toLowerCase().contains(q)) return true;
        CharSequence d = node.getContentDescription();
        if (d != null && d.toString().toLowerCase().contains(q)) return true;
        for (int i = 0; i < node.getChildCount(); i++) {
            if (hasText(node.getChild(i), q, depth + 1)) return true;
        }
        return false;
    }

    private AccessibilityNodeInfo findVideo(AccessibilityNodeInfo node, int depth) {
        if (node == null || depth > 40) return null;
        CharSequence d = node.getContentDescription();
        if (d != null) {
            String s = d.toString().toLowerCase();
            if (s.contains("play video")
                    || s.contains("वीडियो चलाएं")
                    || s.contains("play song")
                    || s.contains("play track")) {
                return node;
            }
        }
        for (int i = 0; i < node.getChildCount(); i++) {
            AccessibilityNodeInfo r = findVideo(node.getChild(i), depth + 1);
            if (r != null) return r;
        }
        return null;
    }

    /**
     * Fallback for Vanced/ReVanced/YT Music builds jahan "play video" label alag hota hai:
     * search bar ke neeche pehla clickable media card/row dhundta hai.
     */
    private AccessibilityNodeInfo findPlayableResultRow(AccessibilityNodeInfo node, int depth, int screenW, int screenH) {
        if (node == null || depth > 40) return null;
        CharSequence cls = node.getClassName();
        String clsName = cls == null ? "" : cls.toString().toLowerCase();
        if (!clsName.contains("edittext") && node.isVisibleToUser()) {
            CharSequence d = node.getContentDescription();
            if (d != null) {
                String s = d.toString().toLowerCase();
                boolean looksLikeMedia = (s.contains("minute") || s.contains("second")
                        || s.contains("views") || s.contains("ago") || s.contains("song"))
                        && !s.contains("search") && !s.contains("filter") && !s.contains("shorts");
                if (looksLikeMedia) {
                    Rect r = new Rect();
                    node.getBoundsInScreen(r);
                    if (r.top > screenH * 0.14f && r.top < screenH * 0.72f
                            && r.width() > screenW * 0.40f && r.height() > screenH * 0.05f) {
                        return node;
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

    /* ---------------- Generic app control (Instagram DM etc.) ---------------- */

    /**
     * Target app ki window ka root. Mini ka voice overlay upar ho to getRootInActiveWindow()
     * overlay ko de sakta hai, isliye pehle saari windows me target package dhundte hain.
     */
    public AccessibilityNodeInfo rootForPackage(String pkg) {
        try {
            List<AccessibilityWindowInfo> wins = getWindows();
            if (wins != null) {
                for (AccessibilityWindowInfo w : wins) {
                    AccessibilityNodeInfo r = w.getRoot();
                    if (r != null && pkg.contentEquals(String.valueOf(r.getPackageName()))) return r;
                }
            }
        } catch (Exception ignored) {
        }
        AccessibilityNodeInfo r = getRootInActiveWindow();
        if (r != null && pkg.contentEquals(String.valueOf(r.getPackageName()))) return r;
        return null;
    }

    private static String lower(CharSequence c) {
        return c == null ? "" : c.toString().toLowerCase();
    }

    private static String hintOf(AccessibilityNodeInfo n) {
        if (Build.VERSION.SDK_INT >= 26) {
            CharSequence h = n.getHintText();
            if (h != null) return h.toString().toLowerCase();
        }
        return "";
    }

    private boolean isEdit(AccessibilityNodeInfo n) {
        return n != null && (n.isEditable() || lower(n.getClassName()).contains("edittext"));
    }

    /** Pehla editable box (search / message). hintPart khali ho to koi bhi, warna hint/text me match. */
    private AccessibilityNodeInfo findEdit(AccessibilityNodeInfo node, String hintPart, int depth) {
        if (node == null || depth > 40) return null;
        if (isEdit(node) && node.isVisibleToUser()) {
            if (hintPart == null || hintPart.isEmpty()) return node;
            String all = hintOf(node) + " " + lower(node.getText()) + " " + lower(node.getContentDescription());
            if (all.contains(hintPart)) return node;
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
        if (!isEdit(node) && node.isVisibleToUser()) {
            String t = lower(node.getText()).trim();
            String d = lower(node.getContentDescription()).trim();
            boolean hit = exact ? (t.equals(label) || d.equals(label))
                    : ((!t.isEmpty() && t.contains(label)) || (!d.isEmpty() && d.contains(label)));
            if (hit) return node;
        }
        for (int i = 0; i < node.getChildCount(); i++) {
            AccessibilityNodeInfo r = findByLabel(node.getChild(i), label, exact, depth + 1);
            if (r != null) return r;
        }
        return null;
    }

    private boolean clickNode(AccessibilityNodeInfo hit) {
        if (hit == null) return false;
        AccessibilityNodeInfo n = hit;
        while (n != null && !n.isClickable()) n = n.getParent();
        if (n != null && n.performAction(AccessibilityNodeInfo.ACTION_CLICK)) return true;
        Rect r = new Rect();
        hit.getBoundsInScreen(r);
        if (r.width() > 0 && r.height() > 0) return tap(r.centerX(), r.centerY());
        return false;
    }

    /** Target app me kisi bhi label (exact pehle, phir contains) wala button dabata hai. */
    public boolean clickByLabel(String pkg, String[] labels) {
        AccessibilityNodeInfo root = rootForPackage(pkg);
        if (root == null) return false;
        for (String l : labels) {
            AccessibilityNodeInfo hit = findByLabel(root, l.toLowerCase(), true, 0);
            if (hit != null && clickNode(hit)) return true;
        }
        for (String l : labels) {
            AccessibilityNodeInfo hit = findByLabel(root, l.toLowerCase(), false, 0);
            if (hit != null && clickNode(hit)) return true;
        }
        return false;
    }

    /** Screen par label wala node hai ya nahi (click kiye bina). */
    public boolean hasLabel(String pkg, String label) {
        AccessibilityNodeInfo root = rootForPackage(pkg);
        return root != null && findByLabel(root, label.toLowerCase(), false, 0) != null;
    }

    /** Editable box dikh raha hai ya nahi (hintPart khali = koi bhi). */
    public boolean hasEdit(String pkg, String hintPart) {
        AccessibilityNodeInfo root = rootForPackage(pkg);
        return root != null && findEdit(root, hintPart == null ? "" : hintPart.toLowerCase(), 0) != null;
    }

    /** Editable box me text likhta hai (purana text replace). */
    public boolean typeInto(String pkg, String hintPart, String text) {
        AccessibilityNodeInfo root = rootForPackage(pkg);
        if (root == null) return false;
        AccessibilityNodeInfo e = findEdit(root, hintPart == null ? "" : hintPart.toLowerCase(), 0);
        if (e == null) return false;
        e.performAction(AccessibilityNodeInfo.ACTION_FOCUS);
        e.performAction(AccessibilityNodeInfo.ACTION_CLICK);
        Bundle b = new Bundle();
        b.putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, text);
        return e.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, b);
    }

    /** Search results me naam wali pehli row dabata hai (search box khud skip hota hai). */
    public boolean clickResultNamed(String pkg, String name) {
        AccessibilityNodeInfo root = rootForPackage(pkg);
        if (root == null) return false;
        String q = name.toLowerCase().trim();
        AccessibilityNodeInfo hit = findByLabel(root, q, false, 0);
        if (hit == null) {
            for (String w : q.split("\\s+")) {
                if (w.length() >= 3) {
                    hit = findByLabel(root, w, false, 0);
                    if (hit != null) break;
                }
            }
        }
        return hit != null && clickNode(hit);
    }

    /* ---------------- Result list: pehla/dusra/upar/neeche + options + debug ---------------- */

    private void collectRows(AccessibilityNodeInfo node, int depth, int w, int h, List<AccessibilityNodeInfo> out) {
        if (node == null || depth > 40) return;
        if (!isEdit(node) && node.isVisibleToUser()) {
            CharSequence d = node.getContentDescription();
            if (d != null) {
                String s = d.toString().toLowerCase();
                boolean play = s.contains("play video") || s.contains("वीडियो चलाएं")
                        || s.contains("play song") || s.contains("play track");
                boolean media = (s.contains("minute") || s.contains("second") || s.contains("views")
                        || s.contains("ago") || s.contains("lakh") || s.contains("crore") || s.contains("song"))
                        && !s.contains("search") && !s.contains("filter") && !s.contains("shorts");
                if (play || media) {
                    Rect r = new Rect();
                    node.getBoundsInScreen(r);
                    if (r.top > h * 0.10f && r.width() > w * 0.40f && r.height() > h * 0.05f) {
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

    /** Screen par dikhne wale video/gaane ki rows, upar se neeche ke order me. */
    public List<AccessibilityNodeInfo> mediaRows(String pkg) {
        List<AccessibilityNodeInfo> out = new ArrayList<AccessibilityNodeInfo>();
        AccessibilityNodeInfo root = rootForPackage(pkg);
        if (root == null) return out;
        DisplayMetrics dm = getResources().getDisplayMetrics();
        collectRows(root, 0, dm.widthPixels, dm.heightPixels, out);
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
        return out;
    }

    public boolean clickNthMedia(String pkg, int n) {
        List<AccessibilityNodeInfo> rows = mediaRows(pkg);
        if (n < 0 || n >= rows.size()) return false;
        return clickNode(rows.get(n));
    }

    public List<String> mediaTitles(String pkg, int max) {
        List<String> titles = new ArrayList<String>();
        for (AccessibilityNodeInfo n : mediaRows(pkg)) {
            CharSequence d = n.getContentDescription();
            if (d == null) continue;
            String t = d.toString();
            int cut = t.indexOf(" - ");
            if (cut > 8) t = t.substring(0, cut);
            if (t.length() > 70) t = t.substring(0, 70);
            titles.add(t.trim());
            if (titles.size() >= max) break;
        }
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

    /** Debug: screenshot me dikhane layak ek line. */
    public String diagnose(String pkg) {
        StringBuilder sb = new StringBuilder();
        sb.append("Accessibility ON, saamne app: ").append(lastExternalPkg.isEmpty() ? "pata nahi" : lastExternalPkg);
        try {
            List<AccessibilityWindowInfo> wins = getWindows();
            sb.append(", windows: ").append(wins == null ? 0 : wins.size());
        } catch (Exception e) {
            sb.append(", windows: error");
        }
        String target = (pkg == null || pkg.isEmpty()) ? lastExternalPkg : pkg;
        if (target == null || target.isEmpty()) return sb.toString();
        AccessibilityNodeInfo root = rootForPackage(target);
        sb.append(", ").append(target).append(root == null ? " screen padh nahi pa raha" : " screen padh raha hai");
        if (root != null) sb.append(", video rows: ").append(mediaRows(target).size());
        return sb.toString();
    }
}
