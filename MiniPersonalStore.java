package __APP_ID__;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Offline on-device store for:
 * 1. Contacts / Nicknames -> Instagram username/display name in SharedPreferences("mini_contacts")
 * 2. Voice Routines (with defaults "good night" and "padhai mode") in SharedPreferences("mini_routines")
 *
 * Synced cleanly with the in-app Mini Settings screen via JarvisPhonePlugin.
 */
public final class MiniPersonalStore {
    private static final String TAG = "MiniVoice";
    public static final String PREFS_CONTACTS = "mini_contacts";
    public static final String PREFS_ROUTINES = "mini_routines";
    private static final String KEY_CONTACTS_JSON = "contacts_json_v1";
    private static final String KEY_ROUTINES_JSON = "routines_json_v1";

    public static final String ACT_TORCH_OFF = "torch_off";
    public static final String ACT_MUSIC_PAUSE = "music_pause";
    public static final String ACT_SET_ALARM = "set_alarm";
    public static final String ACT_SET_TIMER = "set_timer";
    public static final String ACT_OPEN_APP = "open_app";
    public static final String ACT_VOLUME = "volume";

    public static final class ContactEntry {
        public final String nickname;
        public final String target;

        public ContactEntry(String nickname, String target) {
            this.nickname = nickname != null ? nickname.trim() : "";
            this.target = target != null ? target.trim() : "";
        }
    }

    public static final class ContactResolution {
        public final String spoken;
        public final String target;
        public final String matchedNickname;
        public final boolean resolvedFromSaved;

        public ContactResolution(String spoken, String target, String matchedNickname, boolean resolvedFromSaved) {
            this.spoken = spoken != null ? spoken : "";
            this.target = target != null ? target : "";
            this.matchedNickname = matchedNickname != null ? matchedNickname : "";
            this.resolvedFromSaved = resolvedFromSaved;
        }
    }

    public static final class RoutineAction {
        public final String type;
        public final String value;

        public RoutineAction(String type, String value) {
            this.type = type != null ? type.trim().toLowerCase(Locale.ROOT) : "";
            this.value = value != null ? value.trim() : "";
        }
    }

    public static final class Routine {
        public final String id;
        public final String name;
        public final List<RoutineAction> actions;

        public Routine(String id, String name, List<RoutineAction> actions) {
            this.id = id != null ? id.trim() : "";
            this.name = name != null ? name.trim() : "";
            this.actions = actions != null ? actions : new ArrayList<RoutineAction>();
        }
    }

    private MiniPersonalStore() {}

    public static String normKey(String s) {
        if (s == null) return "";
        return MiniNlu.cleanRaw(s).replaceAll("\\s+", " ").trim();
    }

    /* ==================== CONTACTS (mini_contacts) ==================== */

    public static List<ContactEntry> loadContacts(Context ctx) {
        List<ContactEntry> out = new ArrayList<ContactEntry>();
        if (ctx == null) return out;
        try {
            SharedPreferences sp = ctx.getApplicationContext()
                    .getSharedPreferences(PREFS_CONTACTS, Context.MODE_PRIVATE);
            String json = sp.getString(KEY_CONTACTS_JSON, "");
            if (json == null || json.trim().isEmpty()) return out;
            JSONArray arr = new JSONArray(json);
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.optJSONObject(i);
                if (o == null) continue;
                String nick = o.optString("nickname", "").trim();
                String tgt = o.optString("target", "").trim();
                if (!nick.isEmpty() && !tgt.isEmpty()) {
                    out.add(new ContactEntry(nick, tgt));
                }
            }
        } catch (Exception e) {
            Log.d(TAG, "MiniPersonalStore loadContacts error: " + e.getMessage());
        }
        return out;
    }

    public static String getContactsJson(Context ctx) {
        return contactsToJson(loadContacts(ctx));
    }

    public static String contactsToJson(List<ContactEntry> list) {
        JSONArray arr = new JSONArray();
        if (list != null) {
            for (ContactEntry c : list) {
                if (c == null || c.nickname.isEmpty() || c.target.isEmpty()) continue;
                try {
                    JSONObject o = new JSONObject();
                    o.put("nickname", c.nickname);
                    o.put("target", c.target);
                    arr.put(o);
                } catch (Exception ignored) {
                }
            }
        }
        return arr.toString();
    }

    public static boolean saveContactsJson(Context ctx, String rawJson) {
        if (ctx == null) return false;
        try {
            List<ContactEntry> clean = new ArrayList<ContactEntry>();
            if (rawJson != null && !rawJson.trim().isEmpty()) {
                JSONArray arr = new JSONArray(rawJson);
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject o = arr.optJSONObject(i);
                    if (o == null) continue;
                    String nick = o.optString("nickname", "").trim();
                    String tgt = o.optString("target", "").trim();
                    if (!nick.isEmpty() && !tgt.isEmpty()) {
                        clean.add(new ContactEntry(nick, tgt));
                    }
                }
            }
            SharedPreferences sp = ctx.getApplicationContext()
                    .getSharedPreferences(PREFS_CONTACTS, Context.MODE_PRIVATE);
            sp.edit().putString(KEY_CONTACTS_JSON, contactsToJson(clean)).apply();
            Log.d(TAG, "MiniPersonalStore saved " + clean.size() + " contacts to mini_contacts");
            return true;
        } catch (Exception e) {
            Log.d(TAG, "MiniPersonalStore saveContactsJson error: " + e.getMessage());
            return false;
        }
    }

    /**
     * Resolves a spoken contact nickname (e.g. "Riya") to its saved Instagram username/display name
     * (e.g. "riya_sharma07"). Supports exact match and fuzzy Levenshtein <= 1 match.
     */
    public static ContactResolution resolveContact(Context ctx, String spokenName) {
        String sp = spokenName != null ? spokenName.trim() : "";
        String q = normKey(sp);
        if (q.isEmpty() || ctx == null) {
            return new ContactResolution(sp, sp, "", false);
        }
        List<ContactEntry> contacts = loadContacts(ctx);
        // 1. Exact normalized match
        for (ContactEntry c : contacts) {
            if (normKey(c.nickname).equals(q)) {
                Log.d(TAG, "MiniPersonalStore contact exact match: '" + sp + "' -> '" + c.target + "'");
                return new ContactResolution(sp, c.target, c.nickname, true);
            }
        }
        // 2. Fuzzy Levenshtein match (for slight STT typos like "ria" -> "riya", never matching different starting letters like "priya" vs "riya")
        ContactEntry best = null;
        int bestDist = 99;
        for (ContactEntry c : contacts) {
            String nk = normKey(c.nickname);
            if (nk.length() < 3 || q.length() < 3) continue;
            if (q.charAt(0) != nk.charAt(0)) continue;
            if (Math.abs(q.length() - nk.length()) > 1) continue;
            int d = JarvisAccessibilityService.levenshtein(q, nk);
            int maxD = nk.length() >= 6 ? 2 : 1;
            if (d <= maxD && d < bestDist) {
                bestDist = d;
                best = c;
            }
        }
        if (best != null) {
            Log.d(TAG, "MiniPersonalStore contact fuzzy match (d=" + bestDist + "): '" + sp + "' -> '" + best.target + "'");
            return new ContactResolution(sp, best.target, best.nickname, true);
        }
        return new ContactResolution(sp, sp, "", false);
    }

    /* ==================== ROUTINES (mini_routines) ==================== */

    public static List<Routine> defaultRoutines() {
        List<Routine> defaults = new ArrayList<Routine>();

        List<RoutineAction> gnActions = new ArrayList<RoutineAction>();
        gnActions.add(new RoutineAction(ACT_TORCH_OFF, ""));
        gnActions.add(new RoutineAction(ACT_MUSIC_PAUSE, ""));
        gnActions.add(new RoutineAction(ACT_VOLUME, "15"));
        defaults.add(new Routine("good_night", "good night", gnActions));

        List<RoutineAction> padhaiActions = new ArrayList<RoutineAction>();
        padhaiActions.add(new RoutineAction(ACT_SET_TIMER, "25"));
        padhaiActions.add(new RoutineAction(ACT_MUSIC_PAUSE, ""));
        padhaiActions.add(new RoutineAction(ACT_TORCH_OFF, ""));
        defaults.add(new Routine("padhai_mode", "padhai mode", padhaiActions));

        return defaults;
    }

    public static List<Routine> loadRoutines(Context ctx) {
        if (ctx == null) return defaultRoutines();
        try {
            SharedPreferences sp = ctx.getApplicationContext()
                    .getSharedPreferences(PREFS_ROUTINES, Context.MODE_PRIVATE);
            String json = sp.getString(KEY_ROUTINES_JSON, "");
            if (json == null || json.trim().isEmpty()) {
                List<Routine> defs = defaultRoutines();
                sp.edit().putString(KEY_ROUTINES_JSON, routinesToJson(defs)).apply();
                return defs;
            }
            List<Routine> parsed = parseRoutinesJson(json);
            return parsed.isEmpty() ? defaultRoutines() : parsed;
        } catch (Exception e) {
            Log.d(TAG, "MiniPersonalStore loadRoutines error: " + e.getMessage());
            return defaultRoutines();
        }
    }

    public static List<Routine> parseRoutinesJson(String rawJson) {
        List<Routine> out = new ArrayList<Routine>();
        if (rawJson == null || rawJson.trim().isEmpty()) return out;
        try {
            JSONArray arr = new JSONArray(rawJson);
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.optJSONObject(i);
                if (o == null) continue;
                String name = o.optString("name", "").trim();
                if (name.isEmpty()) continue;
                String id = o.optString("id", "").trim();
                if (id.isEmpty()) id = normKey(name).replace(" ", "_");
                JSONArray aArr = o.optJSONArray("actions");
                List<RoutineAction> acts = new ArrayList<RoutineAction>();
                if (aArr != null) {
                    for (int j = 0; j < aArr.length(); j++) {
                        JSONObject ao = aArr.optJSONObject(j);
                        if (ao == null) continue;
                        String type = ao.optString("type", "").trim().toLowerCase(Locale.ROOT);
                        String val = ao.optString("value", "").trim();
                        if (isValidActionType(type)) {
                            acts.add(new RoutineAction(type, val));
                        }
                    }
                }
                if (!acts.isEmpty()) {
                    out.add(new Routine(id, name, acts));
                }
            }
        } catch (Exception e) {
            Log.d(TAG, "MiniPersonalStore parseRoutinesJson error: " + e.getMessage());
        }
        return out;
    }

    public static boolean isValidActionType(String type) {
        return ACT_TORCH_OFF.equals(type)
                || ACT_MUSIC_PAUSE.equals(type)
                || ACT_SET_ALARM.equals(type)
                || ACT_SET_TIMER.equals(type)
                || ACT_OPEN_APP.equals(type)
                || ACT_VOLUME.equals(type);
    }

    public static String routinesToJson(List<Routine> list) {
        JSONArray arr = new JSONArray();
        if (list != null) {
            for (Routine r : list) {
                if (r == null || r.name.isEmpty() || r.actions.isEmpty()) continue;
                try {
                    JSONObject o = new JSONObject();
                    o.put("id", r.id.isEmpty() ? normKey(r.name).replace(" ", "_") : r.id);
                    o.put("name", r.name);
                    JSONArray aArr = new JSONArray();
                    for (RoutineAction a : r.actions) {
                        if (!isValidActionType(a.type)) continue;
                        JSONObject ao = new JSONObject();
                        ao.put("type", a.type);
                        ao.put("value", a.value);
                        aArr.put(ao);
                    }
                    o.put("actions", aArr);
                    arr.put(o);
                } catch (Exception ignored) {
                }
            }
        }
        return arr.toString();
    }

    public static String getRoutinesJson(Context ctx) {
        return routinesToJson(loadRoutines(ctx));
    }

    public static boolean saveRoutinesJson(Context ctx, String rawJson) {
        if (ctx == null) return false;
        try {
            List<Routine> parsed = parseRoutinesJson(rawJson);
            if (parsed.isEmpty()) {
                parsed = defaultRoutines();
            }
            SharedPreferences sp = ctx.getApplicationContext()
                    .getSharedPreferences(PREFS_ROUTINES, Context.MODE_PRIVATE);
            sp.edit().putString(KEY_ROUTINES_JSON, routinesToJson(parsed)).apply();
            Log.d(TAG, "MiniPersonalStore saved " + parsed.size() + " routines to mini_routines");
            return true;
        } catch (Exception e) {
            Log.d(TAG, "MiniPersonalStore saveRoutinesJson error: " + e.getMessage());
            return false;
        }
    }

    /**
     * Matches voice triggers like:
     * - "good night routine chalao" / "good night routine chala do" / "good night routine"
     * - "padhai mode" / "padhai mode chalao" / "padhai mode on karo" / "padhai mode routine chalao"
     * - "<custom> routine chalao" / "<custom> routine start karo"
     */
    public static Routine matchRoutineFromVoice(Context ctx, String spokenLow) {
        if (ctx == null || spokenLow == null || spokenLow.trim().isEmpty()) return null;
        String s = normKey(spokenLow);
        if (s.isEmpty()) return null;

        boolean mentionsRoutine = s.matches(".*\\b(routine|routin|rutin|rutine)\\b.*");
        boolean mentionsMode = s.matches(".*\\b(mode)\\b.*");
        boolean hasRunVerb = s.matches(".*\\b(chalao|chala\\s*do|chala\\s*de|start|shuru|on\\s*karo|on\\s*kar\\s*do|laga\\s*do|lagao|run)\\b.*");

        if (!mentionsRoutine && !mentionsMode && !hasRunVerb) {
            return null;
        }

        // Extract candidate routine name by stripping trigger words
        String stripped = s
                .replaceAll("\\b(routine|routin|rutin|rutine|chalao|chala\\s*do|chala\\s*de|start\\s*karo|start|shuru\\s*karo|shuru|on\\s*karo|on\\s*kar\\s*do|laga\\s*do|lagao|run|karo|kar\\s*do|kar|mera|meri|please|bhai|yaar|sir|mini)\\b", " ")
                .replaceAll("\\s+", " ")
                .trim();
        if (stripped.isEmpty()) return null;

        List<Routine> routines = loadRoutines(ctx);
        // 1. Exact match against saved routine name (with or without "mode")
        for (Routine r : routines) {
            String rn = normKey(r.name);
            if (rn.isEmpty()) continue;
            if (rn.equals(stripped)) {
                // Guard: bare "good night" without "routine" shouldn't trigger unless user said "routine" or "chalao"
                if ("good night".equals(rn) && !mentionsRoutine && !hasRunVerb) continue;
                Log.d(TAG, "MiniPersonalStore routine exact match: '" + spokenLow + "' -> '" + r.name + "'");
                return r;
            }
        }
        // 2. Contains / fuzzy match (e.g. "padai mode" -> "padhai mode", "goodnite routine chalao" -> "good night")
        if (mentionsRoutine || mentionsMode) {
            Routine best = null;
            int bestDist = 99;
            for (Routine r : routines) {
                String rn = normKey(r.name);
                if (rn.isEmpty()) continue;
                if (stripped.contains(rn) || rn.contains(stripped)) {
                    Log.d(TAG, "MiniPersonalStore routine contains match: '" + spokenLow + "' -> '" + r.name + "'");
                    return r;
                }
                int d = JarvisAccessibilityService.levenshtein(stripped, rn);
                if (d <= 2 && d < bestDist) {
                    bestDist = d;
                    best = r;
                }
            }
            if (best != null) {
                Log.d(TAG, "MiniPersonalStore routine fuzzy match (d=" + bestDist + "): '" + spokenLow + "' -> '" + best.name + "'");
                return best;
            }
        }
        return null;
    }
}
