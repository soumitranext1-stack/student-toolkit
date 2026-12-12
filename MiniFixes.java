package __APP_ID__;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * On-device speech correction memory ("mini_fixes") + n-best candidate scoring + close-intent
 * disambiguation helper for Mini. Everything stays 100% offline on the phone.
 *
 * Lifecycle of a learned correction (heard -> correct):
 * 1. User says "nahi, maine <X> bola tha" right after a wrong action/mishear.
 * 2. Saved to SharedPreferences("mini_fixes") with confirmedCount = 0.
 * 3. Next time the phone hears <heard>, Mini applies the fix and asks once:
 *    "Kya aapne '<X>' bola? Haan ya nahi" (needsConfirmation = true).
 * 4. Once user replies "haan", confirmedCount increments (>= 1), so all future
 *    occurrences apply <heard> -> <X> automatically before MiniNlu.
 */
public final class MiniFixes {
    private static final String TAG = "MiniVoice";
    public static final String PREFS_NAME = "mini_fixes";
    private static final String KEY_FIXES_JSON = "fixes_json_v1";
    private static final String KEY_LAST_HEARD = "last_heard_raw";
    private static final String KEY_LAST_HEARD_TS = "last_heard_ts";
    private static final int MAX_FIXES = 60;
    public static final float LOW_CONFIDENCE_THRESHOLD = 0.60f;
    public static final float CLOSE_INTENT_MARGIN = 0.12f;

    private static MiniFixes sInstance;

    public static final class FixEntry {
        public final String heard;
        public final String correct;
        public int confirmedCount;
        public long updatedAt;

        public FixEntry(String heard, String correct, int confirmedCount, long updatedAt) {
            this.heard = heard;
            this.correct = correct;
            this.confirmedCount = confirmedCount;
            this.updatedAt = updatedAt;
        }
    }

    public static final class ApplyResult {
        public final String original;
        public final String fixed;
        public final boolean changed;
        public final boolean needsConfirmation;
        public final String matchedKey;
        public final String matchedCorrect;

        public ApplyResult(String original, String fixed, boolean changed,
                           boolean needsConfirmation, String matchedKey, String matchedCorrect) {
            this.original = original != null ? original : "";
            this.fixed = fixed != null ? fixed : "";
            this.changed = changed;
            this.needsConfirmation = needsConfirmation;
            this.matchedKey = matchedKey != null ? matchedKey : "";
            this.matchedCorrect = matchedCorrect != null ? matchedCorrect : "";
        }
    }

    public static final class NBestChoice {
        public final String rawText;
        public final String effectiveText;
        public final MiniNlu.Intent intent;
        public final float sttConfidence;
        public final float combinedScore;
        public final float effectiveConfidence;
        public final ApplyResult fixApplied;
        public final boolean hasCloseAlternative;
        public final MiniNlu.Intent closeAltIntent;
        public final String closeAltText;
        public final String disambigPrompt;
        public final String disambigQuery;

        public NBestChoice(String rawText, String effectiveText, MiniNlu.Intent intent,
                           float sttConfidence, float combinedScore, float effectiveConfidence,
                           ApplyResult fixApplied, boolean hasCloseAlternative,
                           MiniNlu.Intent closeAltIntent, String closeAltText,
                           String disambigPrompt, String disambigQuery) {
            this.rawText = rawText != null ? rawText : "";
            this.effectiveText = effectiveText != null ? effectiveText : "";
            this.intent = intent != null ? intent : MiniNlu.Intent.unknown("");
            this.sttConfidence = sttConfidence;
            this.combinedScore = combinedScore;
            this.effectiveConfidence = effectiveConfidence;
            this.fixApplied = fixApplied;
            this.hasCloseAlternative = hasCloseAlternative;
            this.closeAltIntent = closeAltIntent;
            this.closeAltText = closeAltText != null ? closeAltText : "";
            this.disambigPrompt = disambigPrompt != null ? disambigPrompt : "";
            this.disambigQuery = disambigQuery != null ? disambigQuery : "";
        }
    }

    private final LinkedHashMap<String, FixEntry> fixes = new LinkedHashMap<String, FixEntry>();
    private String lastHeardRaw = "";
    private long lastHeardTs = 0L;
    private boolean loaded = false;

    private MiniFixes() {}

    public static synchronized MiniFixes get(Context ctx) {
        if (sInstance == null) {
            sInstance = new MiniFixes();
        }
        if (!sInstance.loaded && ctx != null) {
            sInstance.load(ctx.getApplicationContext());
        }
        return sInstance;
    }

    public static String normalizeKey(String raw) {
        if (raw == null) return "";
        String s = MiniNlu.cleanRaw(raw);
        return s.replaceAll("\\s+", " ").trim();
    }

    private synchronized void load(Context appCtx) {
        loaded = true;
        if (appCtx == null) return;
        try {
            SharedPreferences sp = appCtx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            lastHeardRaw = sp.getString(KEY_LAST_HEARD, "");
            lastHeardTs = sp.getLong(KEY_LAST_HEARD_TS, 0L);
            String json = sp.getString(KEY_FIXES_JSON, "");
            if (json == null || json.trim().isEmpty()) return;
            JSONArray arr = new JSONArray(json);
            fixes.clear();
            for (int i = 0; i < arr.length(); i++) {
                JSONObject o = arr.optJSONObject(i);
                if (o == null) continue;
                String h = normalizeKey(o.optString("h", ""));
                String c = o.optString("c", "").trim();
                int conf = o.optInt("n", 0);
                long ts = o.optLong("t", 0L);
                if (!h.isEmpty() && !c.isEmpty() && !h.equalsIgnoreCase(c)) {
                    fixes.put(h, new FixEntry(h, c, conf, ts));
                }
            }
            Log.d(TAG, "MiniFixes loaded " + fixes.size() + " correction pairs");
        } catch (Exception e) {
            Log.d(TAG, "MiniFixes load error: " + e.getMessage());
        }
    }

    private synchronized void persist(Context ctx) {
        if (ctx == null) return;
        try {
            while (fixes.size() > MAX_FIXES) {
                Iterator<String> it = fixes.keySet().iterator();
                if (it.hasNext()) {
                    it.next();
                    it.remove();
                } else {
                    break;
                }
            }
            JSONArray arr = new JSONArray();
            for (FixEntry e : fixes.values()) {
                JSONObject o = new JSONObject();
                o.put("h", e.heard);
                o.put("c", e.correct);
                o.put("n", e.confirmedCount);
                o.put("t", e.updatedAt);
                arr.put(o);
            }
            SharedPreferences sp = ctx.getApplicationContext()
                    .getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            sp.edit()
                    .putString(KEY_FIXES_JSON, arr.toString())
                    .putString(KEY_LAST_HEARD, lastHeardRaw)
                    .putLong(KEY_LAST_HEARD_TS, lastHeardTs)
                    .apply();
        } catch (Exception e) {
            Log.d(TAG, "MiniFixes persist error: " + e.getMessage());
        }
    }

    public synchronized void recordLastHeard(Context ctx, String raw) {
        String clean = normalizeKey(raw);
        if (clean.isEmpty()) return;
        lastHeardRaw = clean;
        lastHeardTs = System.currentTimeMillis();
        persist(ctx);
    }

    public synchronized String getLastHeardRaw() {
        return lastHeardRaw;
    }

    /**
     * Saves a learned correction pair (heard -> correct).
     * If heard and correct share common leading/trailing words (e.g. "gaana chalao ple" -> "gaana chalao pal pal"),
     * extracts and saves the differing core span ("ple" -> "pal pal") so it fixes both standalone and in-sentence speech!
     */
    public synchronized FixEntry learnCorrection(Context ctx, String heardRaw, String correctRaw) {
        String hFull = normalizeKey(heardRaw);
        String cFull = normalizeKey(correctRaw);
        if (hFull.isEmpty() || cFull.isEmpty() || hFull.equalsIgnoreCase(cFull)) {
            return null;
        }
        String[] pair = extractCoreDiffPair(hFull, cFull);
        String hKey = pair[0];
        String cVal = pair[1];
        if (hKey.isEmpty() || cVal.isEmpty() || hKey.equalsIgnoreCase(cVal)) {
            hKey = hFull;
            cVal = cFull;
        }
        FixEntry existing = fixes.get(hKey);
        int prevConfirmed = (existing != null && existing.correct.equalsIgnoreCase(cVal))
                ? existing.confirmedCount
                : 0;
        FixEntry entry = new FixEntry(hKey, cVal, prevConfirmed, System.currentTimeMillis());
        fixes.remove(hKey);
        fixes.put(hKey, entry);
        persist(ctx);
        Log.d(TAG, "MiniFixes learned: '" + hKey + "' -> '" + cVal + "' (confirmedCount=" + prevConfirmed + ")");
        return entry;
    }

    /** Extracts differing sub-span when heard and correct share prefix/suffix words. */
    public static String[] extractCoreDiffPair(String heardNorm, String correctNorm) {
        String[] hToks = heardNorm.split("\\s+");
        String[] cToks = correctNorm.split("\\s+");
        int prefix = 0;
        while (prefix < hToks.length && prefix < cToks.length && hToks[prefix].equals(cToks[prefix])) {
            prefix++;
        }
        int suffix = 0;
        while (suffix < (hToks.length - prefix) && suffix < (cToks.length - prefix)
                && hToks[hToks.length - 1 - suffix].equals(cToks[cToks.length - 1 - suffix])) {
            suffix++;
        }
        int hEnd = hToks.length - suffix;
        int cEnd = cToks.length - suffix;
        if ((prefix > 0 || suffix > 0) && hEnd > prefix && cEnd > prefix) {
            return new String[]{joinRange(hToks, prefix, hEnd), joinRange(cToks, prefix, cEnd)};
        }
        return new String[]{heardNorm, correctNorm};
    }

    private static String joinRange(String[] arr, int from, int to) {
        StringBuilder sb = new StringBuilder();
        for (int i = from; i < to; i++) {
            if (sb.length() > 0) sb.append(' ');
            sb.append(arr[i]);
        }
        return sb.toString();
    }

    /** Called when user confirms "Kya aapne '<X>' bola?" -> "haan", promoting the fix to automatic mode. */
    public synchronized void markConfirmed(Context ctx, String heardKey) {
        String k = normalizeKey(heardKey);
        FixEntry e = fixes.get(k);
        if (e != null) {
            e.confirmedCount++;
            e.updatedAt = System.currentTimeMillis();
            persist(ctx);
            Log.d(TAG, "MiniFixes confirmed: '" + e.heard + "' -> '" + e.correct + "' (confirmedCount=" + e.confirmedCount + ")");
        }
    }

    /**
     * Applies any learned fix to `rawInput` before MiniNlu.
     * Exact match takes priority; otherwise replaces matching whole-word spans (longest key first).
     * When confirmedCount == 0 (first time after one correction), returns needsConfirmation = true
     * so Mini asks "Kya aapne '<correct>' bola? Haan ya nahi" once before automating future turns.
     */
    public synchronized ApplyResult apply(String rawInput) {
        String clean = normalizeKey(rawInput);
        if (clean.isEmpty() || fixes.isEmpty()) {
            return new ApplyResult(clean, clean, false, false, "", "");
        }
        // 1. Exact full-phrase match
        FixEntry exact = fixes.get(clean);
        if (exact != null) {
            boolean needConfirm = exact.confirmedCount < 1;
            return new ApplyResult(clean, exact.correct, true, needConfirm, exact.heard, exact.correct);
        }
        // 2. Whole-word phrase replacement (prefer longest heard key first)
        List<FixEntry> ordered = new ArrayList<FixEntry>(fixes.values());
        for (int i = 0; i < ordered.size(); i++) {
            for (int j = i + 1; j < ordered.size(); j++) {
                if (ordered.get(j).heard.length() > ordered.get(i).heard.length()) {
                    FixEntry tmp = ordered.get(i);
                    ordered.set(i, ordered.get(j));
                    ordered.set(j, tmp);
                }
            }
        }
        String current = clean;
        boolean changed = false;
        boolean needConfirm = false;
        String matchedKey = "";
        String matchedCorrect = "";
        for (FixEntry e : ordered) {
            if (e.heard.isEmpty()) continue;
            Pattern pat = Pattern.compile("(?<=^|\\s)" + Pattern.quote(e.heard) + "(?=\\s|$)");
            Matcher m = pat.matcher(current);
            if (m.find()) {
                current = m.replaceAll(Matcher.quoteReplacement(e.correct));
                changed = true;
                if (matchedKey.isEmpty()) {
                    matchedKey = e.heard;
                    matchedCorrect = e.correct;
                }
                if (e.confirmedCount < 1) {
                    needConfirm = true;
                }
            }
        }
        return new ApplyResult(clean, current, changed, needConfirm, matchedKey, matchedCorrect);
    }

    public synchronized List<FixEntry> listAll() {
        return new ArrayList<FixEntry>(fixes.values());
    }

    public synchronized int size() {
        return fixes.size();
    }

    public synchronized void clear(Context ctx) {
        fixes.clear();
        lastHeardRaw = "";
        lastHeardTs = 0L;
        persist(ctx);
        Log.d(TAG, "MiniFixes cleared all stored corrections");
    }

    public synchronized String formatListHinglish(String callMe) {
        if (fixes.isEmpty()) {
            return "Abhi koi galti save nahi hai " + callMe + ".";
        }
        StringBuilder sb = new StringBuilder();
        sb.append("Saved galtiyan (").append(fixes.size()).append("): ");
        int idx = 1;
        for (FixEntry e : fixes.values()) {
            if (idx > 1) sb.append("; ");
            sb.append(idx).append(". '").append(e.heard).append("' matlab '").append(e.correct).append("'");
            if (e.confirmedCount >= 1) {
                sb.append(" (auto)");
            }
            idx++;
            if (idx > 8) {
                sb.append(" aur ").append(fixes.size() - 8).append(" aur");
                break;
            }
        }
        return sb.toString();
    }

    /* ---------------- Voice Command & Correction Utterance Parsers ---------------- */

    /** Matches "galtiyan batao" / "galtiyaan batao" / "corrections batao" / "fixes batao". */
    public static boolean isListFixesCommand(String low) {
        if (low == null || low.isEmpty()) return false;
        String s = normalizeKey(low);
        return s.matches("^(?:meri\\s+|sab\\s+|saari\\s+|saved\\s+)?(galtiyan|galtiyaan|galtiya|galti|mistakes|corrections|fixes|sudhar)\\s*(batao|dikhao|sunao|padho|list|kya\\s*hain)$")
                || s.matches("^(list|show)\\s+(fixes|corrections|mistakes)$");
    }

    /** Matches "galtiyan hatao" / "galtiyaan hatao" / "galtiyan clear karo" / "fixes hatao". */
    public static boolean isClearFixesCommand(String low) {
        if (low == null || low.isEmpty()) return false;
        String s = normalizeKey(low);
        return s.matches("^(?:meri\\s+|sab\\s+|saari\\s+|saved\\s+)?(galtiyan|galtiyaan|galtiya|galti|mistakes|corrections|fixes|sudhar)\\s*(hatao|hata\\s*do|mita\\s*do|mitao|delete|delete\\s*karo|clear|clear\\s*karo|reset|reset\\s*karo|saaf\\s*karo)$")
                || s.matches("^(clear|delete|reset|remove)\\s+(all\\s+)?(fixes|corrections|mistakes)$");
    }

    /**
     * Parses correction phrases like:
     * - "nahi, maine pal pal bola tha"
     * - "nahin maine kesariya bola tha"
     * - "galat, maine instagram kholo kaha tha"
     * - "maine pal pal bola tha"
     * Returns extracted <X> or null if not a correction statement.
     */
    public static String parseCorrectionUtterance(String raw) {
        if (raw == null || raw.trim().isEmpty()) return null;
        String s = normalizeKey(raw);
        Pattern[] patterns = new Pattern[]{
                Pattern.compile("^(?:nahi|nahin|nhi|no|nope|galat|arey\\s+nahi|are\\s+nahi|wo\\s+nahi|woh\\s+nahi)\\s+(?:maine|mene|main|mein|humne)\\s+(.+?)\\s+(?:bola|kaha|bol\\s+raha|bol\\s+rahi|bolaa)(?:\\s+(?:tha|thi|the|hai|hu|hoon))?$"),
                Pattern.compile("^(?:maine|mene)\\s+(.+?)\\s+(?:bola|kaha)(?:\\s+(?:tha|thi|the))$"),
                Pattern.compile("^(?:nahi|nahin|nhi|no|galat)\\s+(.+?)\\s+(?:bola|kaha)\\s+(?:tha|thi|the)$"),
                Pattern.compile("^(?:nahi|nahin|nhi|no)\\s+(?:mera\\s+matlab|matlab)\\s+(.+?)(?:\\s+(?:tha|hai))?$")
        };
        for (Pattern p : patterns) {
            Matcher m = p.matcher(s);
            if (m.find()) {
                String x = m.group(1).trim();
                x = x.replaceAll("^(?:ki|ke)\\s+", "").trim();
                if (!x.isEmpty() && x.length() <= 80) {
                    return x;
                }
            }
        }
        return null;
    }

    /* ---------------- N-Best Selection + Close-Intent Disambiguation ---------------- */

    /**
     * Runs every n-best STT candidate through stored fixes + MiniNlu.classify(),
     * picks the candidate with the highest intent/STT combined confidence,
     * and checks if two distinct intents are close (<= 0.12 margin) or if a single utterance
     * is ambiguous between Play Song and Search ("Gaana chalau ya search karun?").
     */
    public NBestChoice selectBestCandidate(List<String> rawCandidates, float[] sttScores) {
        if (rawCandidates == null || rawCandidates.isEmpty()) {
            return new NBestChoice("", "", MiniNlu.Intent.unknown(""), -1f, 0f, 0f,
                    new ApplyResult("", "", false, false, "", ""), false, null, "", "", "");
        }

        NBestChoice best = null;
        MiniNlu.Intent secondIntent = null;
        String secondText = "";
        float secondScore = -1f;

        int limit = Math.min(rawCandidates.size(), 5);
        for (int i = 0; i < limit; i++) {
            String raw = rawCandidates.get(i);
            if (raw == null || raw.trim().isEmpty()) continue;
            float stt = (sttScores != null && i < sttScores.length && sttScores[i] >= 0f && sttScores[i] <= 1f)
                    ? sttScores[i]
                    : -1f;

            ApplyResult fixRes = apply(raw);
            String candText = fixRes.changed ? fixRes.fixed : normalizeKey(raw);
            MiniNlu.Intent intent = MiniNlu.classify(candText);

            float combined;
            float effConf;
            if (intent.type != MiniNlu.IntentType.UNKNOWN) {
                if (stt >= 0f) {
                    combined = 0.65f * intent.confidence + 0.35f * stt;
                    effConf = Math.min(intent.confidence, stt);
                } else {
                    combined = intent.confidence - (i * 0.02f);
                    effConf = intent.confidence;
                }
                if (fixRes.changed) {
                    combined += 0.04f; // Stored user fix boost
                }
            } else {
                combined = stt >= 0f ? (0.30f * stt) : Math.max(0.05f, 0.20f - i * 0.03f);
                effConf = stt >= 0f ? stt : 0f;
            }

            Log.d(TAG, "NBest[" + i + "] raw='" + raw + "' fixed='" + candText
                    + "' stt=" + stt + " intent=" + intent.type.name()
                    + "(" + intent.confidence + ") combined=" + combined + " effConf=" + effConf);

            if (best == null || combined > best.combinedScore) {
                if (best != null && best.intent.type != MiniNlu.IntentType.UNKNOWN
                        && intent.type != best.intent.type) {
                    secondIntent = best.intent;
                    secondText = best.effectiveText;
                    secondScore = best.combinedScore;
                }
                best = new NBestChoice(raw, candText, intent, stt, combined, effConf,
                        fixRes, false, null, "", "", "");
            } else if (intent.type != MiniNlu.IntentType.UNKNOWN
                    && intent.type != best.intent.type
                    && combined > secondScore) {
                secondIntent = intent;
                secondText = candText;
                secondScore = combined;
            }
        }

        if (best == null) {
            return new NBestChoice("", "", MiniNlu.Intent.unknown(""), -1f, 0f, 0f,
                    new ApplyResult("", "", false, false, "", ""), false, null, "", "", "");
        }

        // Check 1: Single-utterance Play Song vs Search ambiguity ("kesariya gaana search karo", "arijit song dhundo")
        String songVsSearchQuery = detectSongVsSearchAmbiguity(best.effectiveText);
        if (songVsSearchQuery != null && !songVsSearchQuery.isEmpty()) {
            Map<String, String> searchSlots = new LinkedHashMap<String, String>();
            searchSlots.put("query", songVsSearchQuery);
            MiniNlu.Intent altSearch = new MiniNlu.Intent(MiniNlu.IntentType.SEARCH_IN_APP, searchSlots, 0.85f, best.effectiveText);
            return new NBestChoice(best.rawText, best.effectiveText, best.intent,
                    best.sttConfidence, best.combinedScore, best.effectiveConfidence,
                    best.fixApplied, true, altSearch, "yahan search karo " + songVsSearchQuery,
                    "Gaana chalau ya search karun?", songVsSearchQuery);
        }

        // Check 2: Two distinct n-best intents with close confidence (within CLOSE_INTENT_MARGIN)
        if (best.intent.type != MiniNlu.IntentType.UNKNOWN
                && secondIntent != null
                && secondIntent.type != MiniNlu.IntentType.UNKNOWN
                && secondIntent.type != best.intent.type
                && (best.combinedScore - secondScore) <= CLOSE_INTENT_MARGIN) {
            String prompt = buildDisambigPrompt(best.intent, secondIntent);
            String q = !best.intent.slot("query").isEmpty()
                    ? best.intent.slot("query")
                    : (!secondIntent.slot("query").isEmpty() ? secondIntent.slot("query") : best.effectiveText);
            Log.d(TAG, "Close intents detected: " + best.intent.type.name() + "(" + best.combinedScore
                    + ") vs " + secondIntent.type.name() + "(" + secondScore + ") -> " + prompt);
            return new NBestChoice(best.rawText, best.effectiveText, best.intent,
                    best.sttConfidence, best.combinedScore, best.effectiveConfidence,
                    best.fixApplied, true, secondIntent, secondText, prompt, q);
        }

        return best;
    }

    /**
     * Detects when a single Hinglish utterance has BOTH music and search signals
     * (e.g. "kesariya song search karo", "arijit gaana dhundo", "pal pal play ya search"),
     * so Mini can ask: "Gaana chalau ya search karun?".
     */
    public static String detectSongVsSearchAmbiguity(String normalizedText) {
        if (normalizedText == null || normalizedText.trim().isEmpty()) return null;
        String s = normalizeKey(normalizedText);
        // Never trigger on negations/chatter or explicit "yahan/isme search karo"
        if (s.matches(".*\\b(nahi|nahin|nhi|mat|kyun|kya|abhi\\s+open|khula\\s+hai|chal\\s+raha)\\b.*")) {
            return null;
        }
        if (s.matches("^(?:yahan|yaha|isme|ismein|andar|in\\s+app)\\b.*")) {
            return null;
        }
        boolean hasMusicWord = s.matches(".*\\b(gaana|gana|gane|gaane|song|songs|music|geet)\\b.*");
        boolean hasSearchWord = s.matches(".*\\b(search|sarch|serch|dhundo|dhundho|khojo|find)\\b.*");
        boolean hasPlayWord = s.matches(".*\\b(chalao|chala|play|lagao|laga|baja|sunao)\\b.*");
        boolean explicitChoice = s.matches(".*\\b(play|chalao|gaana|song)\\s+ya\\s+(search|khojo|dhundo)\\b.*")
                || s.matches(".*\\b(search|khojo|dhundo)\\s+ya\\s+(play|chalao|gaana|song)\\b.*");

        if ((hasMusicWord && hasSearchWord) || (hasPlayWord && hasSearchWord) || explicitChoice) {
            String q = s.replaceAll("\\b(gaana|gana|gane|gaane|song|songs|music|geet|search|sarch|serch|dhundo|dhundho|khojo|find|chalao|chala|play|lagao|laga|baja|sunao|karo|kar|do|de|ya|youtube|par|pe|mein|me|ka|ki|ke)\\b", " ")
                    .replaceAll("\\s+", " ")
                    .trim();
            return q.isEmpty() ? null : q;
        }
        return null;
    }

    public static String buildDisambigPrompt(MiniNlu.Intent a, MiniNlu.Intent b) {
        if (a == null || b == null) return "Gaana chalau ya search karun?";
        boolean hasSong = a.type == MiniNlu.IntentType.PLAY_SONG || b.type == MiniNlu.IntentType.PLAY_SONG;
        boolean hasSearch = a.type == MiniNlu.IntentType.SEARCH_IN_APP || b.type == MiniNlu.IntentType.SEARCH_IN_APP;
        if (hasSong && hasSearch) {
            return "Gaana chalau ya search karun?";
        }
        return intentLabelHinglish(a) + " ya " + intentLabelHinglish(b) + "?";
    }

    public static String intentLabelHinglish(MiniNlu.Intent intent) {
        if (intent == null) return "ye kaam karun";
        switch (intent.type) {
            case PLAY_SONG: return "Gaana chalau";
            case SEARCH_IN_APP: return "search karun";
            case OPEN_APP: return "app kholun";
            case PLAY_VISIBLE_ITEM: return "screen wala video chalau";
            case SEND_MESSAGE: return "message bhejun";
            case CALL: return "call lagau";
            case SCROLL: return "scroll karun";
            case MEDIA_CONTROL: return "media control karun";
            case TIMER_ALARM: return "timer ya alarm lagau";
            default: return "ye kaam karun";
        }
    }
}
