package __APP_ID__;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * MiniNlu — Pure-Java (zero Android dependencies) offline Hinglish NLU:
 * - normalize(String): Devanagari->Roman, lowercase, compound & spelling canonicalization, filler removal
 * - fuzzy token match: Levenshtein <= 1 for length 4-6, <= 2 for length >= 7, no word-count limit
 * - classify(String) -> Intent { type, slots, confidence (0..1), normalized }
 * - Safety guards: never turns random chatter into a YouTube/music search or bogus app error.
 */
public final class MiniNlu {

    public enum IntentType {
        PLAY_VISIBLE_ITEM,
        PLAY_SONG,
        OPEN_APP,
        SEND_MESSAGE,
        SEARCH_IN_APP,
        SCROLL,
        MEDIA_CONTROL,
        TIMER_ALARM,
        CALL,
        SETTINGS,
        CALC,
        NOTE,
        SMALL_TALK,
        STATUS,
        RESET_CONTEXT,
        REPEAT_ACTION,
        UNKNOWN
    }

    public static final class Intent {
        public final IntentType type;
        public final Map<String, String> slots;
        public final float confidence;
        public final String normalized;

        public Intent(IntentType type, Map<String, String> slots, float confidence, String normalized) {
            this.type = type != null ? type : IntentType.UNKNOWN;
            Map<String, String> copy = new LinkedHashMap<String, String>();
            if (slots != null) {
                for (Map.Entry<String, String> e : slots.entrySet()) {
                    if (e.getKey() != null && e.getValue() != null && !e.getValue().isEmpty()) {
                        copy.put(e.getKey(), e.getValue());
                    }
                }
            }
            this.slots = Collections.unmodifiableMap(copy);
            float c = confidence;
            if (c < 0f) c = 0f;
            if (c > 1f) c = 1f;
            this.confidence = c;
            this.normalized = normalized != null ? normalized : "";
        }

        public String slot(String key) {
            if (key == null) return "";
            String v = slots.get(key);
            return v != null ? v : "";
        }

        public static Intent unknown(String normalized) {
            return new Intent(IntentType.UNKNOWN, null, 0f, normalized);
        }

        @Override
        public String toString() {
            StringBuilder sb = new StringBuilder();
            sb.append("Intent{type=").append(type.name());
            sb.append(", confidence=").append(String.format(Locale.ENGLISH, "%.2f", confidence));
            if (!slots.isEmpty()) {
                sb.append(", slots=").append(slots.toString());
            }
            sb.append('}');
            return sb.toString();
        }
    }

    private static final Map<Character, String> DEVA_CONS = new HashMap<Character, String>();
    private static final Map<Character, String> DEVA_VOW = new HashMap<Character, String>();
    private static final Map<Character, String> DEVA_MATRA = new HashMap<Character, String>();

    private static final Map<String, String> SPELLING_MAP = new HashMap<String, String>();
    private static final Set<String> FILLER_WORDS = new HashSet<String>();
    private static final Set<String> SENTENCE_VERBS_AND_NOISE = new HashSet<String>();

    private static final String[] FUZZY_KEYWORDS = new String[]{
            "neeche", "upar", "wala", "video", "screen", "chalao", "pehla", "dusra",
            "teesra", "chautha", "paanchva", "aakhri", "dikh", "gaana", "music",
            "youtube", "vanced", "revanced", "spotify", "instagram", "whatsapp",
            "message", "search", "scroll", "swipe", "status", "debug", "diagnose",
            "pause", "resume", "previous", "agla", "pichla", "kholo", "bhejo",
            "timer", "alarm", "bluetooth", "brightness", "hotspot", "flashlight",
            "volume", "battery", "weather", "mausam", "calculator", "accessibility"
    };

    private static final String[] KNOWN_APPS = new String[]{
            "youtube vanced", "youtube revanced", "youtube music", "google pay", "play store",
            "instagram", "insta", "whatsapp", "youtube", "vanced", "revanced", "rvx",
            "spotify", "jiosaavn", "saavn", "wynk", "facebook", "chrome", "telegram",
            "snapchat", "pinterest", "railone", "paytm", "phonepe", "gpay", "settings",
            "calculator", "camera", "gallery", "photos", "maps", "gmail", "netflix",
            "hotstar", "twitter", "linkedin", "bgmi", "clock", "contacts", "messages"
    };

    static {
        // Devanagari transliteration maps (reused by JarvisPhonePlugin.devaToRoman)
        DEVA_CONS.put('\u0915', "k"); DEVA_CONS.put('\u0916', "kh"); DEVA_CONS.put('\u0917', "g"); DEVA_CONS.put('\u0918', "gh"); DEVA_CONS.put('\u0919', "ng");
        DEVA_CONS.put('\u091A', "ch"); DEVA_CONS.put('\u091B', "chh"); DEVA_CONS.put('\u091C', "j"); DEVA_CONS.put('\u091D', "jh"); DEVA_CONS.put('\u091E', "n");
        DEVA_CONS.put('\u091F', "t"); DEVA_CONS.put('\u0920', "th"); DEVA_CONS.put('\u0921', "d"); DEVA_CONS.put('\u0922', "dh"); DEVA_CONS.put('\u0923', "n");
        DEVA_CONS.put('\u0924', "t"); DEVA_CONS.put('\u0925', "th"); DEVA_CONS.put('\u0926', "d"); DEVA_CONS.put('\u0927', "dh"); DEVA_CONS.put('\u0928', "n");
        DEVA_CONS.put('\u092A', "p"); DEVA_CONS.put('\u092B', "ph"); DEVA_CONS.put('\u092C', "b"); DEVA_CONS.put('\u092D', "bh"); DEVA_CONS.put('\u092E', "m");
        DEVA_CONS.put('\u092F', "y"); DEVA_CONS.put('\u0930', "r"); DEVA_CONS.put('\u0932', "l"); DEVA_CONS.put('\u0935', "v"); DEVA_CONS.put('\u0936', "sh");
        DEVA_CONS.put('\u0937', "sh"); DEVA_CONS.put('\u0938', "s"); DEVA_CONS.put('\u0939', "h");
        DEVA_CONS.put('\u0958', "q"); DEVA_CONS.put('\u0959', "kh"); DEVA_CONS.put('\u095A', "g"); DEVA_CONS.put('\u095B', "z");
        DEVA_CONS.put('\u095C', "r"); DEVA_CONS.put('\u095D', "rh"); DEVA_CONS.put('\u095E', "f"); DEVA_CONS.put('\u0933', "l");

        DEVA_VOW.put('\u0905', "a"); DEVA_VOW.put('\u0906', "a"); DEVA_VOW.put('\u0907', "i"); DEVA_VOW.put('\u0908', "i");
        DEVA_VOW.put('\u0909', "u"); DEVA_VOW.put('\u090A', "u"); DEVA_VOW.put('\u090B', "ri"); DEVA_VOW.put('\u090F', "e");
        DEVA_VOW.put('\u0910', "ai"); DEVA_VOW.put('\u0913', "o"); DEVA_VOW.put('\u0914', "au"); DEVA_VOW.put('\u0911', "o"); DEVA_VOW.put('\u090D', "e");

        DEVA_MATRA.put('\u093E', "a"); DEVA_MATRA.put('\u093F', "i"); DEVA_MATRA.put('\u0940', "i"); DEVA_MATRA.put('\u0941', "u");
        DEVA_MATRA.put('\u0942', "u"); DEVA_MATRA.put('\u0943', "ri"); DEVA_MATRA.put('\u0947', "e"); DEVA_MATRA.put('\u0948', "ai");
        DEVA_MATRA.put('\u094B', "o"); DEVA_MATRA.put('\u094C', "au"); DEVA_MATRA.put('\u0949', "o"); DEVA_MATRA.put('\u0945', "e");

        // Directional / positional variants
        putAll(SPELLING_MAP, "neeche", "niche", "neeche", "nichay", "neche", "nichhe", "neechay", "nichey", "below");
        putAll(SPELLING_MAP, "upar", "upar", "ooper", "oopar", "upper", "uppar", "uper");
        putAll(SPELLING_MAP, "wala", "wala", "vala", "waala", "vaala", "wali", "vali", "waali", "vaali", "wale", "vale", "waale");
        putAll(SPELLING_MAP, "video", "video", "vidiyo", "vedio", "vidio", "vido", "vedeo", "videos", "vidyos", "vidyo", "vdo");
        putAll(SPELLING_MAP, "screen", "screen", "skrin", "scrin", "iskrin", "skreen", "scren", "iscreen");
        putAll(SPELLING_MAP, "dikh", "dikh", "deekh", "dikha", "dikhai", "dikhayi", "visible", "nazar");
        putAll(SPELLING_MAP, "saamne", "saamne", "samne", "saamane", "samane");
        putAll(SPELLING_MAP, "result", "result", "results", "rizalt");

        // Ordinals & last
        putAll(SPELLING_MAP, "pehla", "pehla", "pahla", "pehle", "pahle", "pehela", "first", "1st");
        putAll(SPELLING_MAP, "dusra", "dusra", "doosra", "dusre", "doosre", "dusara", "second", "2nd");
        putAll(SPELLING_MAP, "teesra", "teesra", "tisra", "teesre", "tisre", "third", "3rd");
        putAll(SPELLING_MAP, "chautha", "chautha", "chotha", "chauthe", "fourth", "4th");
        putAll(SPELLING_MAP, "paanchva", "paanchva", "panchva", "paanchwa", "panchwa", "fifth", "5th");
        putAll(SPELLING_MAP, "last", "last", "aakhri", "akhri", "aakhiri", "akhiri");

        // Action verbs
        putAll(SPELLING_MAP, "chalao", "chalao", "chalau", "chalu", "chaloo", "chala", "chla", "play", "lagao", "laga", "bajao", "baja", "sunao", "suna");
        putAll(SPELLING_MAP, "kholo", "kholo", "khol", "kholdo", "kholde", "kholna", "open", "launch");
        putAll(SPELLING_MAP, "bhejo", "bhejo", "bhej", "bhejna", "vaj", "vej", "bhaj", "send");
        putAll(SPELLING_MAP, "message", "message", "massage", "msage", "masage", "mesage", "messege", "messej", "mesaj", "msg", "dm", "text");
        putAll(SPELLING_MAP, "search", "search", "sarch", "serch", "dhundo", "khojo");
        putAll(SPELLING_MAP, "scroll", "scroll", "skrol", "scrol", "skroll");
        putAll(SPELLING_MAP, "swipe", "swipe", "swaip", "svaip");

        // Media / apps
        putAll(SPELLING_MAP, "gaana", "gaana", "gana", "gane", "gaane", "song", "songs", "geet", "sangeet", "bhajan", "track", "music", "myuzik");
        putAll(SPELLING_MAP, "youtube", "youtube", "utube", "yutyub", "yt");
        putAll(SPELLING_MAP, "vanced", "vanced", "vanished", "vanish", "vance", "banced", "bance", "vansh");
        putAll(SPELLING_MAP, "revanced", "revanced", "revanished", "rvx");
        putAll(SPELLING_MAP, "spotify", "spotify", "spotifi", "spotfy", "ispotify");
        putAll(SPELLING_MAP, "instagram", "instagram", "insta", "instgram", "instagrm", "instagaram");
        putAll(SPELLING_MAP, "whatsapp", "whatsapp", "watsapp", "whatsap", "watsap", "whatsp", "vhatsapp", "vhatsaep", "watsp");
        putAll(SPELLING_MAP, "pause", "pause", "paws", "paush", "paus");
        putAll(SPELLING_MAP, "resume", "resume", "rezyum", "rijyum", "resum");

        // Utility & diagnostics
        putAll(SPELLING_MAP, "debug", "debug", "dibag", "debag", "deebag", "diagnose", "dayagnos", "diagnos");
        putAll(SPELLING_MAP, "status", "status", "stetas", "statas", "stetus");
        putAll(SPELLING_MAP, "torch", "torch", "tourch", "torcha", "flashlight");
        putAll(SPELLING_MAP, "volume", "volume", "volyum", "awaaz", "awaz", "aawaz");
        putAll(SPELLING_MAP, "bluetooth", "bluetooth", "blutooth", "blututh", "blutoth");
        putAll(SPELLING_MAP, "battery", "battery", "baitri", "batry");
        putAll(SPELLING_MAP, "timer", "timer", "taimar");
        putAll(SPELLING_MAP, "alarm", "alarm", "alaram");
        putAll(SPELLING_MAP, "wahi", "wahi", "wohi", "vahi", "vohi", "same");
        putAll(SPELLING_MAP, "dobara", "dobara", "dubara", "phirse", "again");
        putAll(SPELLING_MAP, "bhool", "bhool", "bhul", "forget");

        // Filler words removed by normalize()
        String[] fillers = new String[]{
                "bhai", "bhaiya", "yaar", "yar", "sir", "boss", "mini", "jarvis",
                "please", "pls", "plz", "zara", "jara", "jo", "abhi", "na", "to", "toh"
        };
        for (String f : fillers) FILLER_WORDS.add(f);

        // Words that signal a sentence/verb/noise rather than a short app name
        String[] verbsAndNoise = new String[]{
                "hai", "hain", "ho", "tha", "thi", "the", "nahi", "nahin", "nhi", "mat", "not", "no", "yes", "haan",
                "raha", "rahi", "rahe", "dikh", "chalao", "chala", "chalu", "play", "lagao", "laga", "bajao", "sunao",
                "kholo", "khol", "open", "launch", "start", "bhejo", "bhej", "send", "likho", "likh", "karo", "kar", "karna",
                "jao", "aao", "dekho", "batao", "bolo", "suno", "ruko", "roko", "band", "hatao", "mitao", "padho", "dabao",
                "search", "dhundo", "khojo", "video", "screen", "wala", "usko", "usako", "isko", "jo", "abhi", "bhai", "yaar",
                "kya", "kyun", "kaise", "kab", "kahan", "kaun", "gaana", "song", "music", "result", "scroll", "swipe", "pause",
                "resume", "next", "neeche", "upar", "pehla", "dusra", "teesra", "chautha", "last", "aakhri", "hit", "this", "that",
                "dobara", "wahi", "bhool", "context", "reset"
        };
        for (String v : verbsAndNoise) SENTENCE_VERBS_AND_NOISE.add(v);
    }

    private static void putAll(Map<String, String> map, String canonical, String... variants) {
        for (String v : variants) {
            map.put(v, canonical);
        }
    }

    private MiniNlu() {
    }

    /** Pure-Java Devanagari -> Roman Hinglish transliteration (reused across the app). */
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
            if (ch >= '\u0966' && ch <= '\u096F') {
                out.append((char) ('0' + (ch - '\u0966')));
                continue;
            }
            if (DEVA_VOW.containsKey(ch)) {
                out.append(DEVA_VOW.get(ch));
                continue;
            }
            if (ch == '\u0902' || ch == '\u0901') {
                out.append('n');
                continue;
            }
            if (ch == '\u0903') {
                out.append('h');
                continue;
            }
            if (ch == '\u0964' || ch == '\u0965') {
                out.append(' ');
                continue;
            }
            if (ch == '\u200c' || ch == '\u200d' || ch == '\u093C') continue;
            if (DEVA_CONS.containsKey(ch)) {
                String r = DEVA_CONS.get(ch);
                int j = i + 1;
                if (j < len && text.charAt(j) == '\u093C') {
                    if (ch == '\u091C') r = "z";
                    else if (ch == '\u092B') r = "f";
                    else if (ch == '\u0915') r = "q";
                    j++;
                }
                char next = j < len ? text.charAt(j) : 0;
                if (next == '\u094D') {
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
                        || text.charAt(j) == '\u0902' || text.charAt(j) == '\u0901' || text.charAt(j) == '\u0964');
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

    /** Basic cleanup: Devanagari->Roman, lowercase, punctuation cleanup, wake-word & compound normalization. */
    public static String cleanRaw(String raw) {
        if (raw == null) return "";
        String roman = devaToRoman(raw);
        String s = roman.toLowerCase(Locale.ROOT)
                .replaceAll("(\\d)\\.(\\d)", "$1dotnumx$2")
                .replaceAll("(\\d):(\\d{2})", "$1colonx$2")
                .replaceAll("[^a-z0-9\\s+]", " ")
                .replace("dotnumx", ".")
                .replace("colonx", ":")
                .replaceAll("\\s+", " ")
                .trim();
        s = s.replaceFirst("^(?:hey|ok|okay|hi|hello|oye|suno)\\s+(?:mini|jarvis)\\s+", "");
        s = s.replaceFirst("^(?:mini|jarvis)\\s+", "").trim();
        // Multi-word compound normalization (common Indian English / Hinglish STT splits)
        s = s.replaceAll("\\byou\\s+tube\\b", "youtube");
        s = s.replaceAll("\\binsta\\s+gram\\b", "instagram");
        s = s.replaceAll("\\bwhats\\s+app\\b", "whatsapp");
        s = s.replaceAll("\\bwhat\\s+s\\s+app\\b", "whatsapp");
        s = s.replaceAll("\\bsnap\\s+chat\\b", "snapchat");
        s = s.replaceAll("\\btele\\s+gram\\b", "telegram");
        s = s.replaceAll("\\bface\\s+book\\b", "facebook");
        s = s.replaceAll("\\bpay\\s+tm\\b", "paytm");
        s = s.replaceAll("\\bphone\\s+pe\\b", "phonepe");
        s = s.replaceAll("\\bg\\s+pay\\b", "gpay");
        s = s.replaceAll("\\bre\\s+vanced\\b", "revanced");
        s = s.replaceAll("\\bre\\s+vanished\\b", "revanced");
        s = s.replaceAll("\\bwi\\s+fi\\b", "wifi");
        s = s.replaceAll("\\bwai\\s+fai\\b", "wifi");
        s = s.replaceAll("\\bblue\\s+tooth\\b", "bluetooth");
        s = s.replaceAll("\\bhot\\s+spot\\b", "hotspot");
        s = s.replaceAll("\\bflash\\s+light\\b", "flashlight");
        s = s.replaceAll("\\bd\\s+bug\\b", "debug");
        s = s.replaceAll("\\bde\\s+bug\\b", "debug");
        s = s.replaceAll("\\bupar\\s*wala\\b", "upar wala");
        s = s.replaceAll("\\bneeche\\s*wala\\b", "neeche wala");
        s = s.replaceAll("\\bniche\\s*vala\\b", "neeche wala");
        s = s.replaceAll("\\bniche\\s*wala\\b", "neeche wala");
        return s.replaceAll("\\s+", " ").trim();
    }

    /**
     * Canonicalizes a single token: exact spelling map first, then fuzzy token match:
     * Levenshtein <= 1 for tokens of length 4..6, <= 2 for longer (>= 7).
     */
    public static String canonicalToken(String tok) {
        if (tok == null || tok.isEmpty()) return "";
        String direct = SPELLING_MAP.get(tok);
        if (direct != null) return direct;
        int len = tok.length();
        if (len < 4) return tok;
        int maxDist = len <= 6 ? 1 : 2;
        String best = null;
        int bestDist = maxDist + 1;
        for (String kw : FUZZY_KEYWORDS) {
            if (Math.abs(kw.length() - len) > maxDist) continue;
            int d = levenshtein(tok, kw);
            if (d < bestDist) {
                bestDist = d;
                best = kw;
            }
        }
        return best != null ? best : tok;
    }

    /**
     * Full normalizer: Devanagari->Roman, lowercase, multi-word play/open canonicalization,
     * spelling variant + fuzzy canonicalization, and filler word removal.
     */
    public static String normalize(String raw) {
        String s = cleanRaw(raw);
        if (s.isEmpty()) return "";
        // Multi-word action canonicalization
        s = s.replaceAll("\\b(?:chala\\s+do|chala\\s+de|chala\\s+dena|laga\\s+do|laga\\s+de|play\\s+karo|play\\s+kar\\s+do|baja\\s+do|suna\\s+do)\\b", "chalao");
        s = s.replaceAll("\\b(?:khol\\s+do|khol\\s+de|open\\s+karo|open\\s+kar\\s+do)\\b", "kholo");
        s = s.replaceAll("\\b(?:bhej\\s+do|bhej\\s+de|send\\s+karo|send\\s+kar\\s+do)\\b", "bhejo");
        String[] parts = s.split("\\s+");
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < parts.length; i++) {
            String tok = parts[i];
            if (tok.isEmpty() || FILLER_WORDS.contains(tok)) continue;
            String canon = canonicalToken(tok);
            if (canon.isEmpty() || FILLER_WORDS.contains(canon)) continue;
            if (sb.length() > 0) sb.append(' ');
            sb.append(canon);
        }
        return sb.toString();
    }

    /**
     * Safety guardrail: returns true ONLY when a phrase looks like a plausible short app name
     * (<= 3 words, no sentence verbs/chatter/negations). Prevents "<sentence> naam ka app nahi mila".
     */
    public static boolean isSafeAppCandidate(String rawPhrase) {
        String clean = cleanRaw(rawPhrase);
        if (clean.isEmpty()) return false;
        for (String known : KNOWN_APPS) {
            if (known.equals(clean)) return true;
        }
        String[] rawTokens = clean.split("\\s+");
        if (rawTokens.length > 3) return false;
        for (String rt : rawTokens) {
            String ct = canonicalToken(rt);
            if (SENTENCE_VERBS_AND_NOISE.contains(rt) || SENTENCE_VERBS_AND_NOISE.contains(ct)) {
                return false;
            }
        }
        return true;
    }

    /** Main classifier: returns Intent { type, slots, confidence (0..1), normalized }. */
    public static Intent classify(String rawInput) {
        String clean = cleanRaw(rawInput);
        String norm = normalize(rawInput);
        if (clean.isEmpty()) return Intent.unknown("");

        String[] rawTokens = clean.split("\\s+");
        String[] normTokens = norm.isEmpty() ? new String[0] : norm.split("\\s+");
        Set<String> canonSet = new HashSet<String>();
        for (String t : normTokens) {
            canonSet.add(t);
        }
        List<String> core = new ArrayList<String>();
        for (String t : normTokens) {
            if (!isExtraStopword(t)) core.add(t);
        }

        // 1. STATUS / DEBUG
        if (isStatusIntent(clean, norm, normTokens)) {
            return new Intent(IntentType.STATUS, null, 0.98f, norm);
        }

        // 1B. RESET_CONTEXT ("reset context", "sab bhool jao")
        Intent resetCtx = parseResetContext(clean, norm);
        if (resetCtx != null) return resetCtx;

        // 1C. CONTEXT REPEAT SONG ("wahi gaana dobara chalao", "wahi gaana phir se")
        Intent repeatSong = parseRepeatSong(clean, norm, canonSet);
        if (repeatSong != null) return repeatSong;

        // 1D. CONTEXT REPEAT ACTION ("dobara", "dobara karo", "phir se karo") — does NOT hijack "dobara bolo"
        Intent repeatAct = parseRepeatAction(clean, norm);
        if (repeatAct != null) return repeatAct;

        // 2. TIMER_ALARM (before PLAY_SONG so "5 minute ka timer lagao" is never PLAY_SONG)
        Intent timerAlarm = parseTimerAlarm(clean, norm, canonSet);
        if (timerAlarm != null) return timerAlarm;

        // 3. CALC (arithmetic, percentage, multiplication table)
        Intent calc = parseCalc(clean, norm);
        if (calc != null) return calc;

        // 4. NOTE (yaad rakho / notes sunao / notes delete)
        Intent note = parseNote(clean, norm);
        if (note != null) return note;

        // 5. CALL (phone number or contact name)
        Intent call = parseCall(clean, norm);
        if (call != null) return call;

        // 6. SETTINGS (wifi, bluetooth, torch, volume, silent/vibrate, brightness, hotspot, etc.)
        Intent settings = parseSettings(clean, norm, canonSet);
        if (settings != null) return settings;

        // 7. SEND_MESSAGE (Instagram / WhatsApp DM)
        Intent dm = parseSendMessage(clean, norm, canonSet);
        if (dm != null) return dm;

        // 8. SEARCH_IN_APP ("yahan search karo X", "isme X dhundo")
        Intent inApp = parseSearchInApp(clean, norm);
        if (inApp != null) return inApp;

        // 9. PLAY_VISIBLE_ITEM (search results + home feed; NO word-count limit!)
        Intent vis = parsePlayVisibleItem(clean, norm, canonSet, core);
        if (vis != null) return vis;

        // 10. SCROLL / SWIPE
        Intent scr = parseScroll(clean, norm, canonSet);
        if (scr != null) return scr;

        // 11. MEDIA_CONTROL (next / prev / pause / resume)
        Intent mc = parseMediaControl(clean, norm, canonSet);
        if (mc != null) return mc;

        // 12. PLAY_SONG (STRICT music intent — NEVER turns random chatter into a song search!)
        Intent song = parsePlaySong(clean, norm, rawTokens, canonSet);
        if (song != null) return song;

        // 13. OPEN_APP (STRICT app intent — NEVER emits OPEN_APP on multi-word chatter/verbs!)
        Intent app = parseOpenApp(clean, norm, rawTokens, canonSet);
        if (app != null) return app;

        // 14. SMALL_TALK (greetings, time, date, battery, joke, thanks, help, bye)
        Intent st = parseSmallTalk(clean, norm, canonSet);
        if (st != null) return st;

        return Intent.unknown(norm);
    }

    private static boolean isExtraStopword(String t) {
        return t.equals("ka") || t.equals("ki") || t.equals("ke") || t.equals("ko")
                || t.equals("par") || t.equals("pe") || t.equals("me") || t.equals("mein")
                || t.equals("hai") || t.equals("hain") || t.equals("ho") || t.equals("se")
                || t.equals("ek") || t.equals("bhi") || t.equals("kar") || t.equals("karo")
                || t.equals("do") || t.equals("de") || t.equals("raha") || t.equals("rahi")
                || t.equals("rahe") || t.equals("ye") || t.equals("yeh") || t.equals("yah")
                || t.equals("wo") || t.equals("woh") || t.equals("usko") || t.equals("usako")
                || t.equals("isko") || t.equals("isako") || t.equals("use") || t.equals("ise");
    }

    private static boolean hasNegationOrConfusion(String clean) {
        return clean.matches(".*\\b(nahi\\s*hai|nahin\\s*hai|nhi\\s*hai|open\\s*hai\\s*nahi|open\\s*hai\\s*nahin|khula\\s*nahi|khula\\s*nahin|kaam\\s*nahi|samajh\\s*nahi|nahi\\s*chal|nahin\\s*chal|mat\\s*chala|mat\\s*khol)\\b.*");
    }

    private static boolean looksLikeStateStatement(String clean) {
        return clean.matches(".*\\b(open\\s+hai|khula\\s+hai|band\\s+hai|chal\\s+raha\\s+hai|chal\\s+rahi\\s+hai|video\\s+hai|kya\\s+hai|kyun\\s+nahi|kaisa\\s+hai|kya\\s+hua)\\b.*");
    }

    private static boolean isStatusIntent(String clean, String norm, String[] normTokens) {
        if (norm.matches("^(status|debug|check\\s*karo|kya\\s*problem|kya\\s*dikh\\s*raha|build\\s*tag|mini\\s*status|mini\\s*debug|jarvis\\s*status|jarvis\\s*debug|phone\\s*status|accessibility\\s*status)$")) {
            return true;
        }
        if (normTokens.length == 1 && ("status".equals(normTokens[0]) || "debug".equals(normTokens[0]))) {
            return true;
        }
        if (normTokens.length <= 4 && (norm.contains("status") || norm.contains("debug"))
                && !clean.contains("whatsapp") && !clean.contains("relationship") && !clean.contains("bots")) {
            return true;
        }
        return false;
    }

    private static Intent parseResetContext(String clean, String norm) {
        if (clean.matches(".*\\b(reset\\s*context|context\\s*reset|context\\s*clear|clear\\s*context|sab\\s*(kuch\\s*)?(bhool|bhul)\\s*jao|yaadasht\\s*(mitao|clear|saaf|reset)|memory\\s*(clear|reset)|forget\\s*(everything|all|context))\\b.*")) {
            return new Intent(IntentType.RESET_CONTEXT, null, 0.98f, norm);
        }
        return null;
    }

    private static Intent parseRepeatSong(String clean, String norm, Set<String> canonSet) {
        if (hasNegationOrConfusion(clean)) return null;
        boolean hasSong = canonSet.contains("gaana");
        if (!hasSong) return null;
        boolean hasRepeatWord = clean.matches(".*\\b(dobara|dubara|phir\\s*se|fir\\s*se|phirse|again|ek\\s*baar\\s*aur)\\b.*");
        boolean hasSameWord = clean.matches(".*\\b(wahi|wohi|vahi|vohi|same)\\b.*");
        boolean hasPlay = canonSet.contains("chalao");
        if ((hasSameWord && (hasRepeatWord || hasPlay || clean.matches(".*\\b(wahi|wohi|vahi|vohi|same)\\s+(gaana|gana|song|music|track)\\b.*")))
                || (hasRepeatWord && (hasPlay || clean.matches(".*\\b(gaana|gana|song|music|track)\\s+(dobara|dubara|phir\\s*se|fir\\s*se|again)\\b.*")))) {
            Map<String, String> slots = new LinkedHashMap<String, String>();
            slots.put("repeat", "last");
            String appHint = detectMusicAppHint(clean, canonSet);
            if (!appHint.isEmpty()) slots.put("app", appHint);
            return new Intent(IntentType.PLAY_SONG, slots, 0.96f, norm);
        }
        return null;
    }

    private static Intent parseRepeatAction(String clean, String norm) {
        if (hasNegationOrConfusion(clean)) return null;
        // Keep "dobara bolo" / "phir se bol" / "kya bola" for TTS speech repeat!
        if (clean.matches(".*\\b(bol|bolo|bola|kaha|suna)\\b.*")) return null;
        if (clean.matches("^(dobara|dubara|phir\\s*se|fir\\s*se|phirse|again|ek\\s*baar\\s*aur)(\\s+(karo|kar\\s*do|kar\\s*de|chalao|chala\\s*do))?$")
                || clean.matches("^(wahi|wohi|vahi|vohi|same)(\\s+(kaam|action|cheez|chiz))?\\s+(dobara|dubara|phir\\s*se|fir\\s*se|phirse|again)(\\s+(karo|kar\\s*do|kar\\s*de|chalao|chala\\s*do))?$")
                || clean.matches("^(repeat\\s*(last\\s*)?(action|command)|last\\s*(action|command)\\s*(dobara|repeat|phir\\s*se)(\\s*karo)?)$")) {
            Map<String, String> slots = new LinkedHashMap<String, String>();
            slots.put("target", "last");
            return new Intent(IntentType.REPEAT_ACTION, slots, 0.95f, norm);
        }
        return null;
    }

    private static Intent parseTimerAlarm(String clean, String norm, Set<String> canonSet) {
        if (clean.matches(".*\\b(pomodoro|padhai\\s*timer|study\\s*timer|study\\s*mode)\\b.*")) {
            Map<String, String> slots = new LinkedHashMap<String, String>();
            slots.put("action", "timer");
            slots.put("number", "25 min");
            return new Intent(IntentType.TIMER_ALARM, slots, 0.95f, norm);
        }
        // Sleep timer ("10 minute baad gaana band karo")
        if (clean.matches(".*\\b(minute|min|mint|ghanta|ghante|hour)\\s*(baad|bad|ke\\s*baad)\\b.*\\b(band|pause|stop|bandh)\\b.*")) {
            Map<String, String> slots = new LinkedHashMap<String, String>();
            slots.put("action", "timer");
            Matcher dm = Pattern.compile("(\\d+|ek|do|teen|char|chaar|paanch|panch|das|pandrah|bees|tees)\\s*(minute|min|mint|ghanta|ghante|hour)").matcher(clean);
            if (dm.find()) slots.put("number", dm.group(1) + " " + dm.group(2));
            return new Intent(IntentType.TIMER_ALARM, slots, 0.92f, norm);
        }
        if (canonSet.contains("timer") && !hasNegationOrConfusion(clean)) {
            Map<String, String> slots = new LinkedHashMap<String, String>();
            slots.put("action", "timer");
            Matcher m = Pattern.compile("(\\d+|ek|do|teen|char|chaar|paanch|panch|das|pandrah|bees|tees|pachas|saath)\\s*(second|sec|minute|min|mint|ghanta|ghante|hour|hr)").matcher(clean);
            if (m.find()) {
                slots.put("number", m.group(1) + " " + m.group(2));
            }
            return new Intent(IntentType.TIMER_ALARM, slots, 0.94f, norm);
        }
        if (canonSet.contains("alarm") && !hasNegationOrConfusion(clean)) {
            Map<String, String> slots = new LinkedHashMap<String, String>();
            slots.put("action", "alarm");
            Matcher m = Pattern.compile("(\\d{1,2}(?::\\d{2})?|ek|do|teen|char|chaar|paanch|panch|chhe|saat|aath|nau|das|gyarah|barah)\\s*(?:baje|am|pm)?").matcher(clean);
            if (m.find()) {
                slots.put("number", m.group(1));
            }
            return new Intent(IntentType.TIMER_ALARM, slots, 0.94f, norm);
        }
        return null;
    }

    private static Intent parseCalc(String clean, String norm) {
        Matcher arith = Pattern.compile("(\\d+(?:\\.\\d+)?|ek|do|teen|char|chaar|paanch|panch|chhe|saat|aath|nau|das|bees|pachas|sau)\\s*(plus|jod|add|\\+|minus|ghata|ghatao|guna|into|multiply|times|bhag|divide|divided\\s*by)\\s*(\\d+(?:\\.\\d+)?|ek|do|teen|char|chaar|paanch|panch|chhe|saat|aath|nau|das|bees|pachas|sau)").matcher(clean);
        if (arith.find()) {
            Map<String, String> slots = new LinkedHashMap<String, String>();
            slots.put("query", arith.group(0).trim());
            slots.put("number", arith.group(1));
            return new Intent(IntentType.CALC, slots, 0.96f, norm);
        }
        Matcher pct = Pattern.compile("(\\d+(?:\\.\\d+)?)\\s*(?:percent|pratishat|prtishat)\\s*(?:of|ka|ki)\\s*(\\d+(?:\\.\\d+)?)").matcher(clean);
        if (pct.find()) {
            Map<String, String> slots = new LinkedHashMap<String, String>();
            slots.put("query", pct.group(0).trim());
            slots.put("number", pct.group(1));
            return new Intent(IntentType.CALC, slots, 0.95f, norm);
        }
        Matcher tbl = Pattern.compile("(\\d{1,3}|ek|do|teen|char|chaar|paanch|panch|chhe|saat|aath|nau|das|barah|pandrah|bees)\\s*(?:ka|ki|ke)\\s*(?:table|pahada)|table\\s*(?:of\\s*)?(\\d{1,3})").matcher(clean);
        if (tbl.find()) {
            String num = tbl.group(1) != null ? tbl.group(1) : tbl.group(2);
            Map<String, String> slots = new LinkedHashMap<String, String>();
            slots.put("query", num + " ka table");
            slots.put("number", num);
            return new Intent(IntentType.CALC, slots, 0.94f, norm);
        }
        return null;
    }

    private static Intent parseNote(String clean, String norm) {
        Matcher save = Pattern.compile("^(?:yaad\\s*rakho|yaad\\s*rakhna|note\\s*karo|note\\s*kar\\s*lo|note\\s*likho)\\s+(?:ki\\s+)?(.+)$").matcher(clean);
        if (save.find()) {
            Map<String, String> slots = new LinkedHashMap<String, String>();
            slots.put("action", "save");
            slots.put("text", save.group(1).trim());
            return new Intent(IntentType.NOTE, slots, 0.95f, norm);
        }
        if (clean.matches(".*\\b(kya\\s*yaad\\s*rakha|notes\\s*sunao|mere\\s*notes|yaad\\s*dilao|notes\\s*batao|note\\s*batao|note\\s*sunao)\\b.*")) {
            Map<String, String> slots = new LinkedHashMap<String, String>();
            slots.put("action", "read");
            return new Intent(IntentType.NOTE, slots, 0.94f, norm);
        }
        if (clean.matches(".*\\b(notes\\s*(delete|clear|hatao|mita)|sab\\s*notes\\s*(hatao|mita|delete)|note\\s*delete)\\b.*")) {
            Map<String, String> slots = new LinkedHashMap<String, String>();
            slots.put("action", "clear");
            return new Intent(IntentType.NOTE, slots, 0.94f, norm);
        }
        return null;
    }

    private static Intent parseCall(String clean, String norm) {
        if (hasNegationOrConfusion(clean)) return null;
        Matcher numCall = Pattern.compile("\\b(?:call|dial|phone)\\b.*?(\\+?\\d[\\d\\s]{5,14})|(\\+?\\d[\\d\\s]{5,14}).*?\\b(?:call|dial)\\b").matcher(clean);
        if (numCall.find()) {
            String digits = (numCall.group(1) != null ? numCall.group(1) : numCall.group(2)).replaceAll("\\s+", "");
            Map<String, String> slots = new LinkedHashMap<String, String>();
            slots.put("number", digits);
            return new Intent(IntentType.CALL, slots, 0.96f, norm);
        }
        Matcher cn1 = Pattern.compile("^(.+?)\\s+ko\\s+(?:call|phone)\\s*(?:karo|kar\\s*do|lagao|laga\\s*do|milao)?$").matcher(clean);
        Matcher cn2 = Pattern.compile("^(?:call|phone\\s*lagao|dial)\\s+([a-z][a-z\\s]{1,24})$").matcher(clean);
        String cName = cn1.find() ? cn1.group(1).trim() : (cn2.find() ? cn2.group(1).trim() : null);
        if (cName != null && !cName.isEmpty()
                && !cName.matches(".*\\b(volume|silent|lock|off|band|settings|slow|me|mein|par|pe|ka|ki|ke|hai)\\b.*")) {
            cName = cName.replaceAll("\\b(bhai|yaar|sir|please|zara|ek)\\b", " ").replaceAll("\\s+", " ").trim();
            if (!cName.isEmpty() && cName.split("\\s+").length <= 3) {
                Map<String, String> slots = new LinkedHashMap<String, String>();
                slots.put("contact", cName);
                return new Intent(IntentType.CALL, slots, 0.93f, norm);
            }
        }
        return null;
    }

    private static Intent parseSettings(String clean, String norm, Set<String> canonSet) {
        if (hasNegationOrConfusion(clean)) return null;

        // Torch / Flashlight
        if (canonSet.contains("torch") || clean.matches(".*\\b(flash\\s*light|flash)\\b.*")) {
            Map<String, String> slots = new LinkedHashMap<String, String>();
            slots.put("setting", "torch");
            boolean off = clean.matches(".*\\b(off|band|bnd|bujha|stop|close)\\b.*");
            slots.put("action", off ? "off" : "on");
            return new Intent(IntentType.SETTINGS, slots, 0.95f, norm);
        }

        // Volume
        if (canonSet.contains("volume") || clean.matches(".*\\b(sound)\\b.*\\b(badhao|kam|up|down|full|max|mute|zero|percent|\\d+)\\b.*")) {
            Map<String, String> slots = new LinkedHashMap<String, String>();
            slots.put("setting", "volume");
            Matcher pct = Pattern.compile("(\\d{1,3})\\s*(?:percent|%)?").matcher(clean);
            if (pct.find()) {
                slots.put("number", pct.group(1));
                slots.put("action", "set");
            } else if (clean.matches(".*\\b(mute|silent|zero|band|chup)\\b.*")) {
                slots.put("action", "mute");
            } else if (clean.matches(".*\\b(full|max|sabse\\s*tez|poora|pura)\\b.*")) {
                slots.put("action", "max");
            } else if (clean.matches(".*\\b(kam|low|down|ghatao|ghata|neeche|dheema|dhima)\\b.*")) {
                slots.put("action", "down");
            } else {
                slots.put("action", "up");
            }
            return new Intent(IntentType.SETTINGS, slots, 0.94f, norm);
        }

        // Ringer mode: silent / vibrate / normal
        if (clean.matches(".*\\b(silent\\s*mode|phone\\s*silent|vibrate\\s*mode|phone\\s*vibrate|ring\\s*mode|normal\\s*mode|general\\s*mode|unmute\\s*phone)\\b.*")) {
            Map<String, String> slots = new LinkedHashMap<String, String>();
            if (clean.contains("vibrate")) slots.put("setting", "vibrate");
            else if (clean.contains("ring") || clean.contains("normal") || clean.contains("general") || clean.contains("unmute")) slots.put("setting", "normal");
            else slots.put("setting", "silent");
            slots.put("action", "on");
            return new Intent(IntentType.SETTINGS, slots, 0.94f, norm);
        }

        // System settings toggles & shortcuts
        if ((canonSet.contains("bluetooth") || canonSet.contains("hotspot") || canonSet.contains("brightness") || canonSet.contains("accessibility")
                || clean.matches(".*\\b(wifi|bluetooth|blutooth|blututh|blutoth|mobile\\s*data|hotspot|airplane|flight\\s*mode|auto\\s*rotate|dark\\s*mode|location|gps|display|brightness|accessibility|assessibility|accesibility)\\b.*"))
                && clean.matches(".*\\b(kholo|khol|open|settings|setting|on|off|chalu|band|karo|kar|toggle|badhao|kam)\\b.*")
                && !canonSet.contains("gaana")) {
            String setting = "network";
            if (clean.contains("wifi")) setting = "wifi";
            else if (canonSet.contains("bluetooth") || clean.contains("bluetooth")) setting = "bluetooth";
            else if (clean.contains("mobile data")) setting = "mobile_data";
            else if (canonSet.contains("hotspot") || clean.contains("hotspot")) setting = "hotspot";
            else if (clean.contains("airplane") || clean.contains("flight")) setting = "airplane";
            else if (clean.contains("rotate")) setting = "auto_rotate";
            else if (clean.contains("dark")) setting = "dark_mode";
            else if (clean.contains("location") || clean.contains("gps")) setting = "location";
            else if (canonSet.contains("brightness") || clean.contains("display") || clean.contains("brightness")) setting = "display";
            else if (canonSet.contains("accessibility") || clean.contains("access")) setting = "accessibility";

            String action = "open";
            if (clean.matches(".*\\b(off|band)\\b.*")) action = "off";
            else if (clean.matches(".*\\b(on|chalu)\\b.*")) action = "on";
            else if (clean.matches(".*\\b(toggle)\\b.*")) action = "toggle";

            Map<String, String> slots = new LinkedHashMap<String, String>();
            slots.put("setting", setting);
            slots.put("action", action);
            return new Intent(IntentType.SETTINGS, slots, 0.93f, norm);
        }

        return null;
    }

    private static Intent parseSendMessage(String clean, String norm, Set<String> canonSet) {
        if (hasNegationOrConfusion(clean)) return null;
        boolean hasKo = clean.contains(" ko ");
        boolean hasMsgVerb = canonSet.contains("message") || canonSet.contains("bhejo")
                || clean.matches(".*\\b(likho|likh\\s*do|likhna)\\b.*");
        boolean isWa = canonSet.contains("whatsapp");

        if (hasKo && (hasMsgVerb || isWa)) {
            if (!isWa && clean.matches(".*\\b(telegram|sms)\\b.*")) {
                return null; // Let JarvisSessionService reply with polite unsupported-platform note
            }
            int idx = clean.indexOf(" ko ");
            if (idx > 0) {
                String namePart = clean.substring(0, idx)
                        .replaceAll("\\b(whatsapp|watsapp|whatsap|watsap|whatsp|vhatsapp|vhatsaep|watsp|whats\\s*app|insta|instagram|instgram|instagrm|instagaram|par|pe|me|mein|bhai|yaar|sir|please|zara|ek)\\b", " ")
                        .replaceAll("\\b(ko|ka|ke|ki|message|massage|msage|masage|mesage|messege|messej|mesaj|msg|dm|text|karo|kar|do|bhejo|bhej|send)\\b", " ")
                        .replaceAll("\\s+", " ").trim();
                if (namePart.isEmpty() || namePart.matches(".*\\b(video|vidiyo|screen|skrin|gaana|gana|song|app|phone|wala|vala|kitab|book|english|hindi)\\b.*")) {
                    return null;
                }
                String rest = clean.substring(idx + 4)
                        .replaceAll("\\b(message|massage|msage|masage|mesage|messege|messej|mesaj|msg|dm|text|insta|instagram|instgram|instagrm|instagaram|whatsapp|watsapp|whatsap|watsap|whatsp|vhatsapp|vhatsaep|watsp|whats\\s*app|par|pe|me|mein)\\b", " ")
                        .replaceAll("\\s+", " ").trim();
                boolean hasBhiOrSame = rest.matches(".*\\b(bhi|wahi|wohi|vahi|vohi|same)\\b.*")
                        || clean.substring(0, idx).matches(".*\\b(wahi|wohi|same)\\b.*");
                String body = rest
                        .replaceAll("\\s*\\b(?:bh?e+j|vaj|vej|bhaj)\\s*(?:do|de|dena|o|na)?\\s*$", "")
                        .replaceAll("\\s*\\b(?:likh\\s*do|likho|bol\\s*do|bolo|send\\s*(?:it|karo|kar\\s*do)?|kar\\s*do|karo)\\s*$", "")
                        .replaceAll("^(?:bhejo|bhej\\s*do|bhej\\s*de|bhej|bhaj|vaj|vej|send|karo|kar\\s*do)\\s+", "")
                        .replaceAll("^(?:karo|kar|do|bhejo|bhej|send)\\s*$", "")
                        .replaceAll("\\s+", " ").trim();
                String bodyNoReuse = body
                        .replaceAll("\\b(bhi|wahi|wohi|vahi|vohi|same)\\b", " ")
                        .replaceAll("\\s+", " ").trim();
                boolean reuseLastText = hasBhiOrSame && bodyNoReuse.isEmpty();
                if (hasBhiOrSame && !bodyNoReuse.isEmpty()) {
                    body = bodyNoReuse;
                }
                boolean isInstaExplicit = clean.matches(".*\\b(insta|instagram)\\b.*");
                String plat = isWa ? "whatsapp" : (isInstaExplicit ? "instagram" : (reuseLastText ? "last" : "instagram"));
                Map<String, String> slots = new LinkedHashMap<String, String>();
                slots.put("platform", plat);
                slots.put("contact", namePart);
                if (reuseLastText) {
                    slots.put("reuse_last_text", "true");
                } else if (!body.isEmpty()) {
                    slots.put("text", body);
                }
                return new Intent(IntentType.SEND_MESSAGE, slots, 0.94f, norm);
            }
        }

        // English phrasing: "send message to Riya", "message Riya hello"
        Matcher m1 = Pattern.compile("^(?:(?:on|in)\\s+(whatsapp|instagram|insta)\\s+)?(?:send\\s+)?(?:a\\s+)?(?:message|msg|dm|text)\\s+(?:to\\s+)?([a-z][a-z0-9]{1,20})(?:\\s+(?:saying|that|on\\s+(?:whatsapp|instagram|insta))?\\s*(.+))?$").matcher(clean);
        if (m1.find()) {
            String plat = (isWa || "whatsapp".equals(m1.group(1))) ? "whatsapp" : "instagram";
            String contact = m1.group(2).trim();
            if (!contact.matches("^(me|my|open|kholo|karo|app|box)$")) {
                String body = m1.group(3) != null ? m1.group(3).replaceAll("\\b(on|in|whatsapp|instagram|insta)\\b", " ").replaceAll("\\s+", " ").trim() : "";
                Map<String, String> slots = new LinkedHashMap<String, String>();
                slots.put("platform", plat);
                slots.put("contact", contact);
                if (!body.isEmpty()) slots.put("text", body);
                return new Intent(IntentType.SEND_MESSAGE, slots, 0.92f, norm);
            }
        }
        return null;
    }

    private static Intent parseSearchInApp(String clean, String norm) {
        if (hasNegationOrConfusion(clean)) return null;
        Matcher im1 = Pattern.compile("^(?:yahan|yaha|isme|ismein|andar|is\\s+app\\s+me|is\\s+app\\s+mein|in\\s+app)\\s+(?:search|sarch|serch|dhundo|khojo)\\s+(?:karo\\s+|kar\\s+do\\s+)?(.+)$").matcher(clean);
        if (im1.find()) {
            String q = im1.group(1).replaceAll("\\b(karo|kar\\s*do|kar)\\s*$", "").trim();
            if (!q.isEmpty()) {
                Map<String, String> slots = new LinkedHashMap<String, String>();
                slots.put("query", q);
                return new Intent(IntentType.SEARCH_IN_APP, slots, 0.94f, norm);
            }
        }
        Matcher im2 = Pattern.compile("^(?:yahan|yaha|isme|ismein|andar|is\\s+app\\s+me|is\\s+app\\s+mein)\\s+(.+?)\\s+(?:search|sarch|serch|dhundo|khojo)(?:\\s+(?:karo|kar\\s*do|kar))?$").matcher(clean);
        if (im2.find()) {
            String q = im2.group(1).trim();
            if (!q.isEmpty()) {
                Map<String, String> slots = new LinkedHashMap<String, String>();
                slots.put("query", q);
                return new Intent(IntentType.SEARCH_IN_APP, slots, 0.94f, norm);
            }
        }
        return null;
    }

    private static Intent parsePlayVisibleItem(
            String clean, String norm, Set<String> canonSet, List<String> core) {
        // Guard against negated/confused or purely descriptive statements ("bhai yah video hai abhi open hai...")
        if (hasNegationOrConfusion(clean)) return null;
        if (looksLikeStateStatement(clean) && !canonSet.contains("chalao")) return null;
        // Never hijack "pehla nasha" (song title), "dusra app pe jao", or "last app" / "screen padho" / "full screen"
        if (clean.contains("pehla nasha") || clean.contains("dusra app") || clean.contains("doosra app")
                || clean.contains("last app") || clean.contains("screen padho") || clean.contains("full screen")
                || clean.contains("fullscreen") || clean.contains("screenshot") || clean.contains("screen shot")
                || clean.contains("lock screen") || clean.contains("screen lock") || clean.contains("split screen")
                || clean.contains("home screen")) {
            return null;
        }
        if (canonSet.contains("scroll") || canonSet.contains("swipe")) return null;

        boolean hasVideoOrItemRef = canonSet.contains("video") || canonSet.contains("wala")
                || canonSet.contains("screen") || canonSet.contains("dikh")
                || canonSet.contains("saamne") || clean.matches(".*\\b(result|item|gaana|gana|song|clip|thumbnail)\\b.*");
        boolean hasExplicitPlayCmd = canonSet.contains("chalao")
                || clean.matches(".*\\b(tap|click|dabao|select|watch|dekho|dekhao)\\b.*");
        boolean hasDeicticPlay = hasExplicitPlayCmd
                || (canonSet.contains("kholo") && !looksLikeStateStatement(clean))
                || clean.matches(".*\\b(usako|usko|isko)\\b.*");

        // 1. LAST ("sabse neeche wala", "aakhri wala", "last video")
        if ((canonSet.contains("last") && (hasVideoOrItemRef || hasDeicticPlay || core.size() <= 2))
                || norm.matches(".*\\bsabse\\s+neeche\\s+wala\\b.*")
                || norm.matches(".*\\bsabse\\s+neeche\\b.*\\b(video|gaana|chalao|wala)\\b.*")) {
            return visibleIntent("last", hasExplicitPlayCmd ? 0.96f : 0.88f, norm);
        }

        // 2. Explicit ordinals (pehla..paanchva) — works regardless of sentence length!
        String ordinalPos = null;
        if (canonSet.contains("pehla")) ordinalPos = "pehla";
        else if (canonSet.contains("dusra")) ordinalPos = "dusra";
        else if (canonSet.contains("teesra")) ordinalPos = "teesra";
        else if (canonSet.contains("chautha")) ordinalPos = "chautha";
        else if (canonSet.contains("paanchva")) ordinalPos = "paanchva";

        if (ordinalPos != null) {
            if (hasVideoOrItemRef || hasDeicticPlay || core.size() <= 2) {
                return visibleIntent(ordinalPos, hasExplicitPlayCmd ? 0.96f : 0.88f, norm);
            }
        }

        // 3. Relative ABOVE ("upar wala", "ooper vala vidiyo chalao", "pichla result")
        if ((canonSet.contains("upar") && (canonSet.contains("wala") || canonSet.contains("video")
                || canonSet.contains("dikh") || canonSet.contains("screen") || canonSet.contains("chalao")))
                || norm.matches(".*\\bpichla\\s+(result|video|wala)\\b.*")) {
            return visibleIntent("upar", hasExplicitPlayCmd ? 0.95f : 0.87f, norm);
        }

        // 4. Relative BELOW ("neeche wala", "niche vala vidiyo jo dikh raha hai skrin usako", "agla result")
        if ((canonSet.contains("neeche") && (canonSet.contains("wala") || canonSet.contains("video")
                || canonSet.contains("dikh") || canonSet.contains("screen") || canonSet.contains("chalao")))
                || norm.matches(".*\\b(agla|next)\\s+(result|wala)\\b.*")) {
            return visibleIntent("neeche", hasExplicitPlayCmd ? 0.95f : 0.87f, norm);
        }

        // 5. Generic ON_SCREEN ("jo dikh raha hai usko chalao", "screen par jo video hai chalao", "saamne wala video")
        boolean refersVisible = (canonSet.contains("dikh") && (canonSet.contains("screen") || canonSet.contains("video") || canonSet.contains("wala") || hasExplicitPlayCmd))
                || (canonSet.contains("screen") && (canonSet.contains("video") || canonSet.contains("wala")) && hasDeicticPlay)
                || (canonSet.contains("saamne") && (canonSet.contains("video") || canonSet.contains("wala") || hasExplicitPlayCmd))
                || (canonSet.contains("video") && hasExplicitPlayCmd && (clean.matches(".*\\b(ye|yeh|yah|wo|woh|is|us|usko|usako|isko|wala|vala)\\b.*") || core.size() <= 2));
        if (refersVisible) {
            return visibleIntent("screen", hasExplicitPlayCmd ? 0.92f : 0.84f, norm);
        }

        // 6. Referential context item ("usko chalao", "isko chalao", "wahi chalao", "wohi chala do")
        if (clean.matches("^(usko|usako|isko|isako|use|ise|wahi|wohi|vahi|vohi|ye|yeh|wo|woh)\\s+(chalao|chala\\s*do|chala\\s*de|play|play\\s*karo|laga\\s*do|lagao|open\\s*karo|kholo|khol\\s*do)$")
                || norm.matches("^(usko|usako|isko|isako|wahi)\\s+(chalao|kholo)$")) {
            return visibleIntent("last_ref", 0.93f, norm);
        }

        return null;
    }

    private static Intent visibleIntent(String pos, float conf, String norm) {
        Map<String, String> slots = new LinkedHashMap<String, String>();
        slots.put("position", pos);
        return new Intent(IntentType.PLAY_VISIBLE_ITEM, slots, conf, norm);
    }

    private static Intent parseScroll(String clean, String norm, Set<String> canonSet) {
        if (hasNegationOrConfusion(clean)) return null;
        boolean isScroll = canonSet.contains("scroll") || canonSet.contains("swipe")
                || clean.matches(".*\\b(agla|next|nayi|naya|pichla|pichli|previous)\\s+(reel|reels|short|shorts|page)\\b.*")
                || norm.matches("^(sabse\\s+upar\\s+jao|upar\\s+jao|neeche\\s+jao|thoda\\s+neeche|thoda\\s+upar)$");
        if (!isScroll) return null;

        String dir = "down";
        if (clean.contains("sabse upar")) dir = "top";
        else if (clean.matches(".*\\b(left|baayein|bayein|baye|agla\\s+page|next\\s+page)\\b.*")) dir = "left";
        else if (clean.matches(".*\\b(right|daayein|dayein|daye|pichla\\s+page|previous\\s+page)\\b.*")) dir = "right";
        else if (canonSet.contains("upar") || clean.matches(".*\\b(up|pichla\\s+reel|pichli\\s+reel|previous\\s+reel|pichla\\s+short|previous\\s+short)\\b.*")) {
            dir = "up";
        }
        Map<String, String> slots = new LinkedHashMap<String, String>();
        slots.put("direction", dir);
        return new Intent(IntentType.SCROLL, slots, 0.94f, norm);
    }

    private static Intent parseMediaControl(String clean, String norm, Set<String> canonSet) {
        if (hasNegationOrConfusion(clean)) return null;
        if (clean.matches(".*\\bskip\\s*ad\\b.*")) return null; // handled by Skip Ad step
        if (clean.matches(".*\\b(next|agla|skip)\\b.*\\b(gaana|gana|song|music|video|track)\\b.*")
                || clean.matches("^(next|agla\\s+gaana|agla\\s+song|next\\s+track)$")) {
            Map<String, String> slots = new LinkedHashMap<String, String>();
            slots.put("action", "next");
            return new Intent(IntentType.MEDIA_CONTROL, slots, 0.95f, norm);
        }
        if (clean.matches(".*\\b(previous|prev|pichla)\\b.*\\b(gaana|gana|song|music|video|track)\\b.*")
                || clean.matches("^(previous|prev|pichla\\s+gaana|pichla\\s+song)$")) {
            Map<String, String> slots = new LinkedHashMap<String, String>();
            slots.put("action", "prev");
            return new Intent(IntentType.MEDIA_CONTROL, slots, 0.95f, norm);
        }
        if (clean.matches("^(pause|gaana\\s+roko|gaana\\s+pause(\\s+karo)?|song\\s+pause(\\s+karo)?|music\\s+pause(\\s+karo)?|video\\s+pause(\\s+karo)?|pause\\s+(song|gaana|music|video|karo)|gaana\\s+band\\s+karo|music\\s+band\\s+karo)$")
                || norm.matches("^(pause|gaana\\s+roko|gaana\\s+pause(\\s+karo)?|video\\s+pause(\\s+karo)?|pause\\s+(gaana|video|karo)|gaana\\s+band\\s+karo)$")) {
            Map<String, String> slots = new LinkedHashMap<String, String>();
            slots.put("action", "pause");
            return new Intent(IntentType.MEDIA_CONTROL, slots, 0.95f, norm);
        }
        if (clean.matches("^(resume|gaana\\s+resume(\\s+karo)?|song\\s+resume(\\s+karo)?|music\\s+resume(\\s+karo)?|video\\s+resume(\\s+karo)?|resume\\s+(song|gaana|music|video|karo))$")
                || norm.matches("^(resume|gaana\\s+resume(\\s+karo)?|video\\s+resume(\\s+karo)?|resume\\s+(gaana|video|karo))$")) {
            Map<String, String> slots = new LinkedHashMap<String, String>();
            slots.put("action", "resume");
            return new Intent(IntentType.MEDIA_CONTROL, slots, 0.95f, norm);
        }
        return null;
    }

    private static String detectMusicAppHint(String clean, Set<String> canonSet) {
        if (canonSet.contains("revanced")) return "revanced";
        if (canonSet.contains("vanced")) return "vanced";
        if (clean.matches(".*\\b(youtube\\s*music|yt\\s*music|vanced\\s*music|revanced\\s*music)\\b.*")) return "yt_music";
        if (canonSet.contains("spotify")) return "spotify";
        if (clean.matches(".*\\b(jiosaavn|saavn|savan)\\b.*")) return "jiosaavn";
        if (clean.matches(".*\\b(wynk|wink)\\b.*")) return "wynk";
        if (canonSet.contains("youtube")) return "youtube";
        return "";
    }

    private static Intent parsePlaySong(
            String clean, String norm, String[] rawTokens, Set<String> canonSet) {
        // STRICT anti-false-positive guard: negated/confused/state-statement chatter must NEVER trigger a YouTube song search!
        if (hasNegationOrConfusion(clean)) return null;
        if (looksLikeStateStatement(clean)) return null;

        String appHint = detectMusicAppHint(clean, canonSet);
        boolean hasMusicWord = canonSet.contains("gaana");
        boolean hasPlayVerb = canonSet.contains("chalao");
        boolean hasPossessive = clean.matches(".*\\b(ka|ke|ki)\\b.*");

        // Bare "YouTube kholo" / "Spotify open karo" without song/play intent -> let OPEN_APP handle it!
        if (!appHint.isEmpty() && !hasMusicWord && !hasPlayVerb && canonSet.contains("kholo")) {
            return null;
        }

        // Extract song/artist query by stripping app names, action verbs, and music filler words
        String query = clean
                .replaceAll("\\b(youtube|yt|utube|yutyub|vanced|vanished|vanish|vance|banced|vansh|revanced|rvx|spotify|spotifi|spotfy|jiosaavn|saavn|savan|wynk|wink|amazon|apple|soundcloud|resso|hungama)\\b", " ")
                .replaceAll("\\b(par|pe|me|mein|app|open|kholo|khol|karo|kar|do|de|dijiye|chalu|chalao|chala|play|lagao|laga|bajao|baja|sunao|suna|dekhao|search|dhundo|on|start|please|pls|plz|zara|jara|bhai|yaar|sir|boss|ek|koi|koie|wala|wali|wale|gaana|gana|gane|gaane|song|songs|video|videos|music|track|geet|sangeet|ke|ka|ki|se|to|toh|bhi|v|abhi|hai|hain|yah|yeh|ye|wo|woh)\\b", " ")
                .replaceAll("\\s+", " ")
                .trim();

        boolean queryIsGarbage = query.matches("^(nahi|nahin|nhi|hit|best|new|open|video|hai|kya|bhai|yaar)(\\s+(nahi|nahin|nhi|hit|best|new|open|video|hai|kya|bhai|yaar))*$");
        boolean isExplicitAutoPick = clean.matches(".*\\b(kuch\\s*bhi|koi\\s*bhi|apne\\s*hisab|hindi|punjabi|bengali|bangla|romantic|sad|party|lofi|bhajan|90s|retro|old)\\b.*");

        boolean validMusicIntent = false;
        if (hasPlayVerb && hasMusicWord) {
            validMusicIntent = true;
        } else if (hasPlayVerb && !appHint.isEmpty() && ((!query.isEmpty() && !queryIsGarbage) || isExplicitAutoPick)) {
            validMusicIntent = true;
        } else if (hasPossessive && hasMusicWord && !query.isEmpty() && !queryIsGarbage && rawTokens.length <= 7) {
            validMusicIntent = true;
        } else if (hasPlayVerb && isExplicitAutoPick && (hasMusicWord || !appHint.isEmpty())) {
            validMusicIntent = true;
        } else if (hasMusicWord && !appHint.isEmpty() && !query.isEmpty() && !queryIsGarbage && rawTokens.length <= 7) {
            validMusicIntent = true;
        } else if (hasPlayVerb && clean.matches(".*\\b(bhajan|lofi|aarti|chalisa)\\b.*")) {
            validMusicIntent = true;
        }

        if (!validMusicIntent) return null;
        if (queryIsGarbage) query = "";
        if (!query.isEmpty() && query.split("\\s+").length > 7) return null;

        Map<String, String> slots = new LinkedHashMap<String, String>();
        if (!query.isEmpty()) slots.put("query", query);
        if (!appHint.isEmpty()) slots.put("app", appHint);
        float conf = (!query.isEmpty() && hasPlayVerb) ? 0.96f : 0.89f;
        return new Intent(IntentType.PLAY_SONG, slots, conf, norm);
    }

    private static Intent parseOpenApp(
            String clean, String norm, String[] rawTokens, Set<String> canonSet) {
        if (hasNegationOrConfusion(clean)) return null;
        if (looksLikeStateStatement(clean)) return null;

        boolean hasOpenVerb = canonSet.contains("kholo")
                || clean.matches(".*\\b(start|on\\s*karo)\\b.*");

        // 1. Known apps first
        String matchedKnown = null;
        for (String app : KNOWN_APPS) {
            if (clean.matches(".*\\b" + Pattern.quote(app) + "\\b.*")
                    || norm.matches(".*\\b" + Pattern.quote(app) + "\\b.*")) {
                matchedKnown = app;
                break;
            }
        }
        if (matchedKnown != null) {
            // Avoid catching "photo lo" / "selfie lo" as OPEN_APP camera
            if ("camera".equals(matchedKnown) && clean.matches(".*\\b(photo|selfie|video)\\b.*") && !hasOpenVerb) {
                return null;
            }
            if (hasOpenVerb && rawTokens.length <= 6) {
                Map<String, String> slots = new LinkedHashMap<String, String>();
                slots.put("app", matchedKnown);
                return new Intent(IntentType.OPEN_APP, slots, 0.96f, norm);
            }
            if (rawTokens.length <= 3 && !clean.contains(" ko ") && !canonSet.contains("dikh")) {
                Map<String, String> slots = new LinkedHashMap<String, String>();
                slots.put("app", matchedKnown);
                return new Intent(IntentType.OPEN_APP, slots, 0.88f, norm);
            }
        }

        // 2. Explicit "<short app name> kholo / open <short app name>" — ONLY if safe (<= 3 words, no verbs!)
        if (hasOpenVerb) {
            String candidate = clean
                    .replaceAll("\\b(please|pls|plz|zara|jara|bhai|yaar|sir|boss|mera|meri|mere|app|aap|application|ko|me|mein|par|pe|open|kholo|khol|kholna|kholde|kholdo|launch|start|karo|kar|do|de|dijiye|kijiye|on)\\b", " ")
                    .replaceAll("\\s+", " ")
                    .trim();
            if (!candidate.isEmpty() && isSafeAppCandidate(candidate)) {
                Map<String, String> slots = new LinkedHashMap<String, String>();
                slots.put("app", candidate);
                return new Intent(IntentType.OPEN_APP, slots, 0.85f, norm);
            }
        }

        return null;
    }

    private static Intent parseSmallTalk(String clean, String norm, Set<String> canonSet) {
        if (clean.matches("^(bye|band\\s*karo|close|cancel|chhodo|chodo|rehne\\s*do|rahne\\s*do|kuch\\s*nahi|nothing|exit|hato|niklo)$")) {
            return smallTalkIntent("bye", 0.95f, norm);
        }
        if (clean.matches(".*\\b(hello|hi|hey|namaste|hlo|oye)\\b.*") && clean.length() < 26 && !hasNegationOrConfusion(clean)) {
            return smallTalkIntent("greeting", 0.92f, norm);
        }
        if (clean.matches(".*\\b(kaise\\s*ho|kaisi\\s*ho|kya\\s*haal|how\\s*are\\s*you|haal\\s*chal)\\b.*")) {
            return smallTalkIntent("how_are_you", 0.95f, norm);
        }
        if (clean.matches(".*\\b(good\\s*morning|suprabhat)\\b.*")) {
            return smallTalkIntent("good_morning", 0.95f, norm);
        }
        if (clean.matches(".*\\b(good\\s*night|shubh\\s*ratri)\\b.*")) {
            return smallTalkIntent("good_night", 0.95f, norm);
        }
        if (clean.matches(".*\\b(thank|thanks|shukriya|dhanyawad)\\b.*")) {
            return smallTalkIntent("thanks", 0.95f, norm);
        }
        if (clean.matches(".*\\b(kaun\\s*ho|who\\s*are\\s*you|apna\\s*naam|tumhara\\s*naam)\\b.*")) {
            return smallTalkIntent("identity", 0.94f, norm);
        }
        if (clean.matches(".*\\b(joke|chutkula|chutkule|hasao)\\b.*")) {
            return smallTalkIntent("joke", 0.94f, norm);
        }
        if (clean.matches(".*\\b(time\\s*(kya|batao|kitna)|kitne\\s*baje|kya\\s*samay|samay\\s*batao)\\b.*") || clean.equals("time")) {
            return smallTalkIntent("time", 0.93f, norm);
        }
        if (clean.matches(".*\\b(aaj\\s*(ki\\s*)?(date|tarikh|tareekh)|kaun\\s*sa\\s*din|today\\s*date)\\b.*") || clean.equals("date")) {
            return smallTalkIntent("date", 0.93f, norm);
        }
        if (canonSet.contains("battery") && !hasNegationOrConfusion(clean)) {
            return smallTalkIntent("battery", 0.92f, norm);
        }
        if (isCommandHelpQuery(clean)) {
            return smallTalkIntent("help", 0.94f, norm);
        }
        return null;
    }

    /** True when the user asks "Kya bol sakta hoon?" / "commands batao" / "kya kar sakti ho" / "help". */
    public static boolean isCommandHelpQuery(String raw) {
        if (raw == null) return false;
        String clean = cleanRaw(raw);
        if (clean.isEmpty()) return false;
        return clean.matches(".*\\b(kya\\s*(?:kya\\s*)?bol\\s*sak(?:ta|ti|te)(?:\\s*(?:hoon|hu|hun|hain|hai))?|kya\\s*kya\\s*kar(?:\\w*)?|kya\\s*kar\\s*sak(?:ta|ti|te)?|commands?\\s*(?:batao|dikhao|list)|all\\s*commands|help|madad|features|kya\\s*aata|kaam\\s*kya)\\b.*");
    }

    public static final class CommandCategory {
        public final IntentType intentType;
        public final String title;
        public final String[] examples;

        public CommandCategory(IntentType intentType, String title, String[] examples) {
            this.intentType = intentType;
            this.title = title;
            this.examples = examples;
        }
    }

    /**
     * Scrollable command catalog built directly from the MiniNlu IntentType list
     * for the "Kya bol sakta hoon?" UI and web chat help.
     */
    public static List<CommandCategory> commandCatalog() {
        List<CommandCategory> list = new ArrayList<CommandCategory>();
        for (IntentType t : IntentType.values()) {
            switch (t) {
                case PLAY_VISIBLE_ITEM:
                    list.add(new CommandCategory(t, "📺 Screen Video & Feed", new String[]{
                            "dusra video chalao",
                            "neeche wala video chalao",
                            "options batao",
                            "jo screen par dikh raha hai chalao"
                    }));
                    break;
                case PLAY_SONG:
                    list.add(new CommandCategory(t, "🎵 Music & Songs", new String[]{
                            "Arijit Singh ka gaana chalao",
                            "wahi gaana dobara chalao",
                            "Spotify par romantic song chalao"
                    }));
                    break;
                case OPEN_APP:
                    list.add(new CommandCategory(t, "📱 Apps Kholo", new String[]{
                            "Instagram kholo",
                            "YouTube kholo",
                            "WhatsApp kholo"
                    }));
                    break;
                case SEND_MESSAGE:
                    list.add(new CommandCategory(t, "💬 Instagram & WhatsApp DM", new String[]{
                            "Riya ko message karo",
                            "Riya ko hello bhej do",
                            "Priya ko bhi bhej do",
                            "WhatsApp par Rahul ko hi bhej do"
                    }));
                    break;
                case SEARCH_IN_APP:
                    list.add(new CommandCategory(t, "🔍 App Ke Andar Search", new String[]{
                            "yahan search karo lofi beats",
                            "andar Arijit search karo"
                    }));
                    break;
                case SCROLL:
                    list.add(new CommandCategory(t, "📜 Scroll & Reels", new String[]{
                            "neeche scroll karo",
                            "upar scroll karo",
                            "agla reel"
                    }));
                    break;
                case MEDIA_CONTROL:
                    list.add(new CommandCategory(t, "⏯️ Media Control", new String[]{
                            "gaana pause karo",
                            "resume karo",
                            "agla gaana",
                            "skip ad"
                    }));
                    break;
                case TIMER_ALARM:
                    list.add(new CommandCategory(t, "⏰ Timer & Alarm", new String[]{
                            "5 minute ka timer lagao",
                            "subah 7 baje ka alarm lagao",
                            "padhai mode"
                    }));
                    break;
                case CALL:
                    list.add(new CommandCategory(t, "📞 Phone Calls", new String[]{
                            "Mummy ko call karo",
                            "9876543210 par call karo"
                    }));
                    break;
                case SETTINGS:
                    list.add(new CommandCategory(t, "⚙️ Phone Controls & Routines", new String[]{
                            "torch on karo",
                            "volume 50 percent",
                            "wifi settings kholo",
                            "good night routine chalao"
                    }));
                    break;
                case CALC:
                    list.add(new CommandCategory(t, "🧮 Calculator", new String[]{
                            "25 guna 4",
                            "20 percent of 500"
                    }));
                    break;
                case NOTE:
                    list.add(new CommandCategory(t, "📝 Notes & Yaad", new String[]{
                            "yaad rakho kal physics test hai",
                            "mere notes batao"
                    }));
                    break;
                case REPEAT_ACTION:
                    list.add(new CommandCategory(t, "🔁 Repeat & Context", new String[]{
                            "dobara chalao",
                            "usko chalao"
                    }));
                    break;
                case RESET_CONTEXT:
                    list.add(new CommandCategory(t, "🧹 Memory & Corrections", new String[]{
                            "sab bhool jao",
                            "galtiyan batao",
                            "galtiyan hatao"
                    }));
                    break;
                case STATUS:
                    list.add(new CommandCategory(t, "🩺 Status & Diagnostics", new String[]{
                            "status",
                            "debug"
                    }));
                    break;
                case SMALL_TALK:
                    list.add(new CommandCategory(t, "💬 Baat-Cheet & Info", new String[]{
                            "hello mini",
                            "time kya hua",
                            "battery kitni hai",
                            "joke sunao"
                    }));
                    break;
                default:
                    break;
            }
        }
        return list;
    }

    private static Intent smallTalkIntent(String action, float conf, String norm) {
        Map<String, String> slots = new LinkedHashMap<String, String>();
        slots.put("action", action);
        return new Intent(IntentType.SMALL_TALK, slots, conf, norm);
    }

    /** Standard Levenshtein edit distance (pure Java, zero Android dependencies). */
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
}
