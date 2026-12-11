package __APP_ID__;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * MiniContext — Short-term conversation memory for Mini (in-memory + last 5 items in SharedPreferences "mini_context").
 * Tracks:
 * - current foreground package
 * - last opened app
 * - last music app
 * - last search query
 * - last played song title/query
 * - last picked list index
 * - last message contact and text (privacy rule: NEVER stored beyond the last 5 history items)
 * - last intent & timestamps
 */
public final class MiniContext {

    private static final String TAG = "MiniVoice";
    public static final String PREFS_NAME = "mini_context";
    private static final String KEY_STATE = "state_json";
    public static final int MAX_HISTORY = 5;

    public static final String ACTION_OPEN_APP = "OPEN_APP";
    public static final String ACTION_PLAY_SONG = "PLAY_SONG";
    public static final String ACTION_PICK_ITEM = "PICK_ITEM";
    public static final String ACTION_SEND_MESSAGE = "SEND_MESSAGE";
    public static final String ACTION_SEARCH_IN_APP = "SEARCH_IN_APP";
    public static final String ACTION_WEB_SEARCH = "WEB_SEARCH";

    public static final class HistoryItem {
        public final String action;
        public final String app;
        public final String appPkg;
        public final String query;
        public final String label;
        public final String contact;
        public final String text;
        public final String platform;
        public final int index;
        public final long timestamp;

        public HistoryItem(
                String action,
                String app,
                String appPkg,
                String query,
                String label,
                String contact,
                String text,
                String platform,
                int index,
                long timestamp) {
            this.action = safe(action);
            this.app = safe(app);
            this.appPkg = safe(appPkg);
            this.query = safe(query);
            this.label = safe(label);
            this.contact = safe(contact);
            this.text = safe(text);
            this.platform = safe(platform);
            this.index = index;
            this.timestamp = timestamp;
        }

        public JSONObject toJson() {
            JSONObject o = new JSONObject();
            try {
                o.put("action", action);
                if (!app.isEmpty()) o.put("app", app);
                if (!appPkg.isEmpty()) o.put("appPkg", appPkg);
                if (!query.isEmpty()) o.put("query", query);
                if (!label.isEmpty()) o.put("label", label);
                if (!contact.isEmpty()) o.put("contact", contact);
                if (!text.isEmpty()) o.put("text", text);
                if (!platform.isEmpty()) o.put("platform", platform);
                if (index >= 0) o.put("index", index);
                o.put("ts", timestamp);
            } catch (Exception ignored) {
            }
            return o;
        }

        public static HistoryItem fromJson(JSONObject o) {
            if (o == null) return null;
            String act = o.optString("action", "");
            if (act.isEmpty()) return null;
            return new HistoryItem(
                    act,
                    o.optString("app", ""),
                    o.optString("appPkg", ""),
                    o.optString("query", ""),
                    o.optString("label", ""),
                    o.optString("contact", ""),
                    o.optString("text", ""),
                    o.optString("platform", ""),
                    o.optInt("index", -1),
                    o.optLong("ts", 0L)
            );
        }
    }

    private static MiniContext instance;

    private boolean loaded = false;
    private String currentForegroundPkg = "";
    private String lastOpenedApp = "";
    private String lastOpenedAppPkg = "";
    private String lastMusicAppPkg = "";
    private String lastMusicAppLabel = "";
    private String lastMusicAppKind = "";
    private String lastSearchQuery = "";
    private String lastSearchPkg = "";
    private String lastPlayedSong = "";
    private String lastPlayedSongLabel = "";
    private int lastPickedIndex = -1;
    private String lastMessageContact = "";
    private String lastMessageText = "";
    private String lastMessagePlatform = "instagram";
    private String lastIntent = "";

    private long updatedAt = 0L;
    private long lastForegroundTs = 0L;
    private long lastOpenedAppTs = 0L;
    private long lastMusicTs = 0L;
    private long lastSearchTs = 0L;
    private long lastPickTs = 0L;
    private long lastMessageTs = 0L;
    private long lastIntentTs = 0L;

    private final List<HistoryItem> history = new ArrayList<HistoryItem>();

    private MiniContext() {
    }

    public static synchronized MiniContext get(Context ctx) {
        if (instance == null) {
            instance = new MiniContext();
        }
        if (ctx != null && !instance.loaded) {
            instance.load(ctx);
        }
        return instance;
    }

    private static String safe(String s) {
        return s == null ? "" : s.trim();
    }

    public synchronized void load(Context ctx) {
        if (ctx == null) return;
        loaded = true;
        try {
            SharedPreferences sp = ctx.getApplicationContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String raw = sp.getString(KEY_STATE, "");
            if (raw == null || raw.isEmpty()) return;
            JSONObject root = new JSONObject(raw);
            currentForegroundPkg = safe(root.optString("fgPkg", ""));
            lastOpenedApp = safe(root.optString("lastApp", ""));
            lastOpenedAppPkg = safe(root.optString("lastAppPkg", ""));
            lastMusicAppPkg = safe(root.optString("lastMusicPkg", ""));
            lastMusicAppLabel = safe(root.optString("lastMusicLabel", ""));
            lastMusicAppKind = safe(root.optString("lastMusicKind", ""));
            lastSearchQuery = safe(root.optString("lastSearch", ""));
            lastSearchPkg = safe(root.optString("lastSearchPkg", ""));
            lastPlayedSong = safe(root.optString("lastSong", ""));
            lastPlayedSongLabel = safe(root.optString("lastSongLabel", ""));
            lastPickedIndex = root.optInt("lastPickIdx", -1);
            lastMessageContact = safe(root.optString("lastMsgContact", ""));
            lastMessagePlatform = safe(root.optString("lastMsgPlatform", "instagram"));
            if (lastMessagePlatform.isEmpty()) lastMessagePlatform = "instagram";
            lastIntent = safe(root.optString("lastIntent", ""));

            updatedAt = root.optLong("updatedAt", 0L);
            lastForegroundTs = root.optLong("fgTs", 0L);
            lastOpenedAppTs = root.optLong("appTs", 0L);
            lastMusicTs = root.optLong("musicTs", 0L);
            lastSearchTs = root.optLong("searchTs", 0L);
            lastPickTs = root.optLong("pickTs", 0L);
            lastMessageTs = root.optLong("msgTs", 0L);
            lastIntentTs = root.optLong("intentTs", 0L);

            history.clear();
            JSONArray arr = root.optJSONArray("history");
            if (arr != null) {
                int start = Math.max(0, arr.length() - MAX_HISTORY);
                for (int i = start; i < arr.length(); i++) {
                    HistoryItem item = HistoryItem.fromJson(arr.optJSONObject(i));
                    if (item != null) history.add(item);
                }
            }
            // Privacy rule: derive lastMessageText strictly from the capped last 5 items
            syncMessageTextFromHistory();
        } catch (Exception e) {
            Log.e(TAG, "MiniContext load error: " + e.getMessage());
        }
    }

    private void save(Context ctx) {
        if (ctx == null) return;
        try {
            trimHistoryAndSyncPrivacy();
            JSONObject root = new JSONObject();
            root.put("fgPkg", currentForegroundPkg);
            root.put("lastApp", lastOpenedApp);
            root.put("lastAppPkg", lastOpenedAppPkg);
            root.put("lastMusicPkg", lastMusicAppPkg);
            root.put("lastMusicLabel", lastMusicAppLabel);
            root.put("lastMusicKind", lastMusicAppKind);
            root.put("lastSearch", lastSearchQuery);
            root.put("lastSearchPkg", lastSearchPkg);
            root.put("lastSong", lastPlayedSong);
            root.put("lastSongLabel", lastPlayedSongLabel);
            root.put("lastPickIdx", lastPickedIndex);
            root.put("lastMsgContact", lastMessageContact);
            root.put("lastMsgPlatform", lastMessagePlatform);
            // Note: lastMessageText is intentionally NOT stored outside the capped 5-item history!
            root.put("lastIntent", lastIntent);

            root.put("updatedAt", updatedAt);
            root.put("fgTs", lastForegroundTs);
            root.put("appTs", lastOpenedAppTs);
            root.put("musicTs", lastMusicTs);
            root.put("searchTs", lastSearchTs);
            root.put("pickTs", lastPickTs);
            root.put("msgTs", lastMessageTs);
            root.put("intentTs", lastIntentTs);

            JSONArray arr = new JSONArray();
            for (int i = 0; i < history.size(); i++) {
                arr.put(history.get(i).toJson());
            }
            root.put("history", arr);

            SharedPreferences sp = ctx.getApplicationContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            sp.edit().putString(KEY_STATE, root.toString()).apply();
        } catch (Exception e) {
            Log.e(TAG, "MiniContext save error: " + e.getMessage());
        }
    }

    private void pushHistory(HistoryItem item) {
        if (item == null) return;
        history.add(item);
        trimHistoryAndSyncPrivacy();
    }

    private void trimHistoryAndSyncPrivacy() {
        while (history.size() > MAX_HISTORY) {
            history.remove(0);
        }
        syncMessageTextFromHistory();
    }

    /**
     * Privacy guard: message text is NEVER retained beyond the last 5 history items.
     * Once all SEND_MESSAGE entries scroll out of the last 5 items, lastMessageText is cleared.
     */
    private void syncMessageTextFromHistory() {
        String latestText = "";
        for (int i = history.size() - 1; i >= 0; i--) {
            HistoryItem it = history.get(i);
            if (ACTION_SEND_MESSAGE.equals(it.action) && !it.text.isEmpty()) {
                latestText = it.text;
                break;
            }
        }
        lastMessageText = latestText;
    }

    public synchronized void setForegroundPackage(Context ctx, String pkg) {
        String p = safe(pkg);
        if (p.isEmpty() || p.equals(currentForegroundPkg)) return;
        currentForegroundPkg = p;
        long now = System.currentTimeMillis();
        lastForegroundTs = now;
        updatedAt = now;
        save(ctx);
    }

    public synchronized void recordIntent(Context ctx, String intentType) {
        String it = safe(intentType);
        if (it.isEmpty()) return;
        lastIntent = it;
        long now = System.currentTimeMillis();
        lastIntentTs = now;
        updatedAt = now;
        save(ctx);
    }

    public synchronized void recordOpenApp(Context ctx, String appName, String pkg) {
        String a = safe(appName);
        String p = safe(pkg);
        if (a.isEmpty() && p.isEmpty()) return;
        long now = System.currentTimeMillis();
        if (!a.isEmpty()) lastOpenedApp = a;
        if (!p.isEmpty()) {
            lastOpenedAppPkg = p;
            currentForegroundPkg = p;
            lastForegroundTs = now;
        }
        lastOpenedAppTs = now;
        lastIntent = "OPEN_APP";
        lastIntentTs = now;
        updatedAt = now;
        pushHistory(new HistoryItem(ACTION_OPEN_APP, a, p, "", a, "", "", "", -1, now));
        save(ctx);
    }

    public synchronized void recordPlaySong(
            Context ctx,
            String musicPkg,
            String musicLabel,
            String musicKind,
            String query,
            String songLabel) {
        long now = System.currentTimeMillis();
        String pkg = safe(musicPkg);
        String mLbl = safe(musicLabel);
        String mKind = safe(musicKind);
        String q = safe(query);
        String sLbl = safe(songLabel);
        if (sLbl.isEmpty()) sLbl = q;

        if (!pkg.isEmpty()) {
            lastMusicAppPkg = pkg;
            currentForegroundPkg = pkg;
            lastForegroundTs = now;
        }
        if (!mLbl.isEmpty()) lastMusicAppLabel = mLbl;
        if (!mKind.isEmpty()) lastMusicAppKind = mKind;
        if (!q.isEmpty()) lastPlayedSong = q;
        if (!sLbl.isEmpty()) lastPlayedSongLabel = sLbl;
        lastPickedIndex = -1;
        lastMusicTs = now;
        lastIntent = "PLAY_SONG";
        lastIntentTs = now;
        updatedAt = now;
        pushHistory(new HistoryItem(ACTION_PLAY_SONG, mLbl, pkg, q, sLbl, "", "", mKind, -1, now));
        save(ctx);
    }

    public synchronized void recordMusicAppOpen(Context ctx, String musicPkg, String musicLabel, String musicKind) {
        long now = System.currentTimeMillis();
        String pkg = safe(musicPkg);
        String mLbl = safe(musicLabel);
        String mKind = safe(musicKind);
        if (!pkg.isEmpty()) {
            lastMusicAppPkg = pkg;
            lastOpenedAppPkg = pkg;
            currentForegroundPkg = pkg;
            lastForegroundTs = now;
        }
        if (!mLbl.isEmpty()) {
            lastMusicAppLabel = mLbl;
            lastOpenedApp = mLbl;
        }
        if (!mKind.isEmpty()) lastMusicAppKind = mKind;
        lastOpenedAppTs = now;
        lastMusicTs = now;
        lastIntent = "OPEN_APP";
        lastIntentTs = now;
        updatedAt = now;
        pushHistory(new HistoryItem(ACTION_OPEN_APP, mLbl, pkg, "", mLbl, "", "", mKind, -1, now));
        save(ctx);
    }

    public synchronized void recordPickItem(Context ctx, String pkg, int index) {
        long now = System.currentTimeMillis();
        String p = safe(pkg);
        if (!p.isEmpty()) {
            currentForegroundPkg = p;
            lastForegroundTs = now;
        }
        lastPickedIndex = Math.max(0, index);
        lastPickTs = now;
        lastIntent = "PLAY_VISIBLE_ITEM";
        lastIntentTs = now;
        updatedAt = now;
        pushHistory(new HistoryItem(ACTION_PICK_ITEM, "", p, "", "", "", "", "", lastPickedIndex, now));
        save(ctx);
    }

    /** Updates lastPickedIndex (e.g. after song autoplay lands on row 0) without pushing a separate PICK_ITEM history entry. */
    public synchronized void setLastPickedIndex(Context ctx, int index) {
        lastPickedIndex = index;
        long now = System.currentTimeMillis();
        lastPickTs = now;
        updatedAt = now;
        save(ctx);
    }

    public synchronized void recordMessage(Context ctx, String platform, String contact, String text) {
        long now = System.currentTimeMillis();
        String plat = "whatsapp".equalsIgnoreCase(safe(platform)) ? "whatsapp" : "instagram";
        String c = safe(contact);
        String t = safe(text);
        if (c.isEmpty() && t.isEmpty()) return;
        lastMessagePlatform = plat;
        if (!c.isEmpty()) lastMessageContact = c;
        lastMessageText = t;
        lastMessageTs = now;
        lastIntent = "SEND_MESSAGE";
        lastIntentTs = now;
        updatedAt = now;
        pushHistory(new HistoryItem(ACTION_SEND_MESSAGE, "", "", "", "", c, t, plat, -1, now));
        save(ctx);
    }

    public synchronized void recordSearch(Context ctx, String pkg, String query, boolean isWebSearch) {
        long now = System.currentTimeMillis();
        String q = safe(query);
        String p = safe(pkg);
        if (q.isEmpty()) return;
        lastSearchQuery = q;
        if (!p.isEmpty()) lastSearchPkg = p;
        lastPickedIndex = -1;
        lastSearchTs = now;
        lastIntent = isWebSearch ? "WEB_SEARCH" : "SEARCH_IN_APP";
        lastIntentTs = now;
        updatedAt = now;
        pushHistory(new HistoryItem(
                isWebSearch ? ACTION_WEB_SEARCH : ACTION_SEARCH_IN_APP,
                "", p, q, q, "", "", "", -1, now));
        save(ctx);
    }

    public synchronized void clear(Context ctx) {
        currentForegroundPkg = "";
        lastOpenedApp = "";
        lastOpenedAppPkg = "";
        lastMusicAppPkg = "";
        lastMusicAppLabel = "";
        lastMusicAppKind = "";
        lastSearchQuery = "";
        lastSearchPkg = "";
        lastPlayedSong = "";
        lastPlayedSongLabel = "";
        lastPickedIndex = -1;
        lastMessageContact = "";
        lastMessageText = "";
        lastMessagePlatform = "instagram";
        lastIntent = "";
        updatedAt = 0L;
        lastForegroundTs = 0L;
        lastOpenedAppTs = 0L;
        lastMusicTs = 0L;
        lastSearchTs = 0L;
        lastPickTs = 0L;
        lastMessageTs = 0L;
        lastIntentTs = 0L;
        history.clear();
        if (ctx != null) {
            try {
                SharedPreferences sp = ctx.getApplicationContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
                sp.edit().clear().apply();
            } catch (Exception e) {
                Log.e(TAG, "MiniContext clear error: " + e.getMessage());
            }
        }
    }

    public synchronized String getCurrentForegroundPkg() { return currentForegroundPkg; }
    public synchronized String getLastOpenedApp() { return lastOpenedApp; }
    public synchronized String getLastOpenedAppPkg() { return lastOpenedAppPkg; }
    public synchronized String getLastMusicAppPkg() { return lastMusicAppPkg; }
    public synchronized String getLastMusicAppLabel() { return lastMusicAppLabel; }
    public synchronized String getLastMusicAppKind() { return lastMusicAppKind; }
    public synchronized String getLastSearchQuery() { return lastSearchQuery; }
    public synchronized String getLastSearchPkg() { return lastSearchPkg; }
    public synchronized String getLastPlayedSong() { return lastPlayedSong; }
    public synchronized String getLastPlayedSongLabel() { return lastPlayedSongLabel; }
    public synchronized int getLastPickedIndex() { return lastPickedIndex; }
    public synchronized String getLastMessageContact() { return lastMessageContact; }
    public synchronized String getLastMessagePlatform() { return lastMessagePlatform; }
    public synchronized String getLastIntent() { return lastIntent; }
    public synchronized long getUpdatedAt() { return updatedAt; }
    public synchronized long getLastMessageTs() { return lastMessageTs; }

    public synchronized String getLastMessageText() {
        syncMessageTextFromHistory();
        return lastMessageText;
    }

    public synchronized HistoryItem getLastAction() {
        if (history.isEmpty()) return null;
        return history.get(history.size() - 1);
    }

    public synchronized List<HistoryItem> getHistory() {
        return Collections.unmodifiableList(new ArrayList<HistoryItem>(history));
    }

    /** "neeche wala" with nothing picked yet -> 0 (first visible row), else row after last picked one. */
    public synchronized int nextBelowIndex() {
        return lastPickedIndex < 0 ? 0 : (lastPickedIndex + 1);
    }

    /** "upar wala" -> row before last picked one, clamped at 0. */
    public synchronized int nextAboveIndex() {
        return lastPickedIndex > 0 ? (lastPickedIndex - 1) : 0;
    }

    public synchronized String summaryForDebug() {
        return "ctx{items=" + history.size()
                + ", app=" + (lastOpenedApp.isEmpty() ? "-" : lastOpenedApp)
                + ", song=" + (lastPlayedSong.isEmpty() ? "-" : lastPlayedSong)
                + ", pick=" + lastPickedIndex
                + ", msgTo=" + (lastMessageContact.isEmpty() ? "-" : lastMessageContact)
                + ", hasMsgTxt=" + (!getLastMessageText().isEmpty())
                + "}";
    }
}
