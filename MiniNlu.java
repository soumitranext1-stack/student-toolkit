package __APP_ID__;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * MiniNlu — Lightweight offline Hinglish (Roman Hindi + English) intent & slot parser.
 * Handles STT phonetic spelling variants, filler-word stripping, and token-level fuzzy matching
 * with NO fixed word-count limit, while preventing false-positive YouTube song searches or
 * bogus "naam ka app nahi mila" responses on conversational/garbled speech.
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
        STATUS,
        NONE
    }

    public static final class IntentResult {
        public final IntentType intent;
        public final String position;   // FIRST, SECOND, THIRD, FOURTH, FIFTH, LAST, ABOVE, BELOW, ON_SCREEN
        public final String query;      // song query or in-app search query
        public final String appHint;    // youtube, vanced, yt_music, spotify, etc.
        public final String appName;    // for OPEN_APP
        public final String platform;   // instagram, whatsapp
        public final String contact;    // DM recipient
        public final String text;       // DM body text
        public final String direction;  // UP, DOWN, LEFT, RIGHT, TOP
        public final String action;     // NEXT, PREV, PAUSE, RESUME, TOGGLE
        public final String normalized; // normalized Hinglish text for logging

        public IntentResult(
                IntentType intent,
                String position,
                String query,
                String appHint,
                String appName,
                String platform,
                String contact,
                String text,
                String direction,
                String action,
                String normalized) {
            this.intent = intent != null ? intent : IntentType.NONE;
            this.position = position != null ? position : "";
            this.query = query != null ? query : "";
            this.appHint = appHint != null ? appHint : "";
            this.appName = appName != null ? appName : "";
            this.platform = platform != null ? platform : "";
            this.contact = contact != null ? contact : "";
            this.text = text != null ? text : "";
            this.direction = direction != null ? direction : "";
            this.action = action != null ? action : "";
            this.normalized = normalized != null ? normalized : "";
        }

        public static IntentResult none(String normalized) {
            return new IntentResult(IntentType.NONE, "", "", "", "", "", "", "", "", "", normalized);
        }

        @Override
        public String toString() {
            StringBuilder sb = new StringBuilder();
            sb.append("IntentResult{intent=").append(intent.name());
            if (!position.isEmpty()) sb.append(", position=").append(position);
            if (!query.isEmpty()) sb.append(", query='").append(query).append('\'');
            if (!appHint.isEmpty()) sb.append(", appHint=").append(appHint);
            if (!appName.isEmpty()) sb.append(", appName='").append(appName).append('\'');
            if (!platform.isEmpty()) sb.append(", platform=").append(platform);
            if (!contact.isEmpty()) sb.append(", contact='").append(contact).append('\'');
            if (!text.isEmpty()) sb.append(", text='").append(text).append('\'');
            if (!direction.isEmpty()) sb.append(", direction=").append(direction);
            if (!action.isEmpty()) sb.append(", action=").append(action);
            sb.append('}');
            return sb.toString();
        }
    }

    private static final Map<String, String> SPELLING_MAP = new HashMap<String, String>();
    private static final Set<String> FILLER_WORDS = new HashSet<String>();
    private static final Set<String> SENTENCE_VERBS_AND_NOISE = new HashSet<String>();
    private static final String[] FUZZY_KEYWORDS = new String[]{
            "neeche", "upar", "wala", "video", "screen", "chalao", "pehla", "dusra",
            "teesra", "chautha", "paanchva", "aakhri", "dikh", "gaana", "music",
            "youtube", "vanced", "revanced", "spotify", "instagram", "whatsapp",
            "message", "search", "scroll", "swipe", "status", "debug", "diagnose",
            "pause", "resume", "previous", "agla", "pichla", "kholo", "bhejo"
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
        putAll(SPELLING_MAP, "last", "last", "aakhri", "akhri", "aakhiri", "akhiri", "end");

        // Action verbs
        putAll(SPELLING_MAP, "chalao", "chalao", "chalau", "chalu", "chaloo", "chala", "chla", "play", "lagao", "laga", "bajao", "baja", "sunao", "suna");
        putAll(SPELLING_MAP, "kholo", "kholo", "khol", "kholdo", "kholde", "kholna", "open", "launch");
        putAll(SPELLING_MAP, "bhejo", "bhejo", "bhej", "bhejna", "vaj", "vej", "bhaj", "send");
        putAll(SPELLING_MAP, "message", "message", "massage", "msage", "masage", "msg", "dm", "text");
        putAll(SPELLING_MAP, "search", "search", "sarch", "serch", "dhundo", "khojo");
        putAll(SPELLING_MAP, "scroll", "scroll", "skrol", "scrol", "skroll");
        putAll(SPELLING_MAP, "swipe", "swipe", "swaip", "svaip");

        // Media / music words
        putAll(SPELLING_MAP, "gaana", "gaana", "gana", "gane", "gaane", "song", "songs", "geet", "sangeet", "bhajan", "track", "music", "myuzik");
        putAll(SPELLING_MAP, "youtube", "youtube", "utube", "yutyub", "yt");
        putAll(SPELLING_MAP, "vanced", "vanced", "vanished", "vanish", "vance", "banced", "bance", "vansh");
        putAll(SPELLING_MAP, "revanced", "revanced", "revanished", "rvx");
        putAll(SPELLING_MAP, "spotify", "spotify", "spotifi", "spotfy", "ispotify");
        putAll(SPELLING_MAP, "instagram", "instagram", "insta", "instgram", "instagrm");
        putAll(SPELLING_MAP, "whatsapp", "whatsapp", "watsapp", "whatsap", "vhatsapp", "vhatsaep", "watsp");

        // Diagnostics
        putAll(SPELLING_MAP, "debug", "debug", "dibag", "debag", "deebag", "diagnose", "dayagnos", "diagnos");
        putAll(SPELLING_MAP, "status", "status", "stetas", "statas", "stetus");

        // Filler words
        String[] fillers = new String[]{
                "bhai", "bhaiya", "yaar", "yar", "sir", "boss", "please", "pls", "plz",
                "zara", "jara", "jo", "ka", "ki", "ke", "ko", "abhi", "usako", "usko",
                "isko", "isako", "use", "ise", "wo", "woh", "ye", "yeh", "yah", "par",
                "pe", "me", "mein", "hai", "hain", "ho", "na", "to", "toh", "bhi", "ek",
                "kar", "karo", "do", "de", "dijiye", "dena", "raha", "rahi", "rahe", "se", "tha", "thi"
        };
        for (String f : fillers) FILLER_WORDS.add(f);

        // Words that signal a full sentence/chatter rather than a short app name
        String[] verbs = new String[]{
                "hai", "hain", "nahi", "nahin", "nhi", "mat", "raha", "rahi", "rahe",
                "dikh", "chalao", "chala", "play", "bhejo", "bhej", "likho", "likh",
                "video", "screen", "wala", "usko", "usako", "isko", "jo", "abhi",
                "bhai", "yaar", "kya", "kyun", "kaise", "kab", "kahan", "kaun",
                "gaana", "song", "music", "result", "scroll", "swipe", "pause", "next",
                "neeche", "upar", "pehla", "dusra", "teesra", "last", "aakhri", "hit"
        };
        for (String v : verbs) SENTENCE_VERBS_AND_NOISE.add(v);
    }

    private static void putAll(Map<String, String> map, String canonical, String... variants) {
        for (String v : variants) {
            map.put(v, canonical);
        }
    }

    private MiniNlu() {
    }

    /** Basic cleanup + wake-word stripping (keeps original words for slot extraction). */
    public static String cleanRaw(String raw) {
        if (raw == null) return "";
        String s = raw.toLowerCase(Locale.ROOT)
                .replaceAll("(\\d)\\.(\\d)", "$1dotnumx$2")
                .replaceAll("[^a-z0-9\\s+]", " ")
                .replace("dotnumx", ".")
                .replaceAll("\\s+", " ")
                .trim();
        s = s.replaceFirst("^(?:hey|ok|okay|hi|hello|oye|suno)\\s+(?:mini|jarvis)\\s+", "");
        s = s.replaceFirst("^(?:mini|jarvis)\\s+", "").trim();
        // Multi-word compound normalization
        s = s.replaceAll("\\byou\\s+tube\\b", "youtube");
        s = s.replaceAll("\\bwhats\\s+app\\b", "whatsapp");
        s = s.replaceAll("\\bre\\s+vanced\\b", "revanced");
        s = s.replaceAll("\\bre\\s+vanished\\b", "revanced");
        s = s.replaceAll("\\bd\\s+bug\\b", "debug");
        s = s.replaceAll("\\bde\\s+bug\\b", "debug");
        s = s.replaceAll("\\bupar\\s*wala\\b", "upar wala");
        s = s.replaceAll("\\bneeche\\s*wala\\b", "neeche wala");
        s = s.replaceAll("\\bniche\\s*vala\\b", "neeche wala");
        s = s.replaceAll("\\bniche\\s*wala\\b", "neeche wala");
        return s.replaceAll("\\s+", " ").trim();
    }

    /** Canonicalizes a single token using exact map first, then bounded Levenshtein fuzzy match. */
    public static String canonicalToken(String tok) {
        if (tok == null || tok.isEmpty()) return "";
        String direct = SPELLING_MAP.get(tok);
        if (direct != null) return direct;
        int len = tok.length();
        if (len < 4) return tok;
        int maxDist = len <= 5 ? 1 : 2;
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

    /** Produces space-joined canonicalized string for intent matching. */
    public static String normalizeHinglish(String raw) {
        String clean = cleanRaw(raw);
        if (clean.isEmpty()) return "";
        String[] parts = clean.split("\\s+");
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < parts.length; i++) {
            if (i > 0) sb.append(' ');
            sb.append(canonicalToken(parts[i]));
        }
        return sb.toString();
    }

    /** Strips Hinglish filler words from canonicalized tokens. */
    public static List<String> stripFillers(String[] canonicalTokens) {
        List<String> out = new ArrayList<String>();
        for (String t : canonicalTokens) {
            if (!t.isEmpty() && !FILLER_WORDS.contains(t)) {
                out.add(t);
            }
        }
        return out;
    }

    /**
     * Guardrail: returns true ONLY when a phrase looks like a plausible short app name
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

    /** Main entry point: parses Hinglish voice command into structured IntentResult. */
    public static IntentResult parse(String rawInput) {
        String clean = cleanRaw(rawInput);
        if (clean.isEmpty()) return IntentResult.none("");

        String[] rawTokens = clean.split("\\s+");
        String[] canonTokens = new String[rawTokens.length];
        Set<String> canonSet = new HashSet<String>();
        StringBuilder canonSb = new StringBuilder();
        for (int i = 0; i < rawTokens.length; i++) {
            canonTokens[i] = canonicalToken(rawTokens[i]);
            canonSet.add(canonTokens[i]);
            if (i > 0) canonSb.append(' ');
            canonSb.append(canonTokens[i]);
        }
        String norm = canonSb.toString();
        List<String> core = stripFillers(canonTokens);

        // Quick bail-out for non-NLU special domains handled by dedicated regex steps in JarvisSessionService
        // (timers, alarms, calculator, tables, percent, weather, navigation, notes, torch, volume, battery, time, date, screenshot, translate, settings)
        if (isSpecializedUtilityCommand(clean, norm)) {
            return IntentResult.none(norm);
        }

        // 1. STATUS / DEBUG
        if (isStatusIntent(clean, norm, canonTokens)) {
            return new IntentResult(IntentType.STATUS, "", "", "", "", "", "", "", "", "", norm);
        }

        // 2. SEND_MESSAGE (Instagram / WhatsApp DM)
        IntentResult dm = parseSendMessage(clean, norm, canonSet);
        if (dm != null) return dm;

        // 3. SEARCH_IN_APP ("yahan search karo X", "isme X dhundo")
        IntentResult inApp = parseSearchInApp(clean, norm);
        if (inApp != null) return inApp;

        // 4. PLAY_VISIBLE_ITEM (search results + home feed; NO word-count limit!)
        IntentResult vis = parsePlayVisibleItem(clean, norm, canonTokens, canonSet, core);
        if (vis != null) return vis;

        // 5. SCROLL / SWIPE
        IntentResult scr = parseScroll(clean, norm, canonSet);
        if (scr != null) return scr;

        // 6. MEDIA_CONTROL (next / prev / pause / resume)
        IntentResult mc = parseMediaControl(clean, norm, canonSet);
        if (mc != null) return mc;

        // 7. PLAY_SONG (STRICT music intent — NEVER turns random chatter into a song search!)
        IntentResult song = parsePlaySong(clean, norm, rawTokens, canonTokens, canonSet);
        if (song != null) return song;

        // 8. OPEN_APP (STRICT app intent — NEVER emits OPEN_APP on multi-word chatter/verbs!)
        IntentResult app = parseOpenApp(clean, norm, rawTokens, canonTokens, canonSet);
        if (app != null) return app;

        return IntentResult.none(norm);
    }

    private static boolean isSpecializedUtilityCommand(String clean, String norm) {
        if (clean.matches(".*\\b(timer|alarm|pomodoro|padhai\\s*timer|study\\s*timer|screenshot|screen\\s*shot|skrinshot|torch|tourch|flashlight|volume|volyum|awaaz|awaz|battery|baitri|mausam|weather|barish|rasta|route|navigate|navigation|table|pahada|percent|pratishat|translate|yaad\\s*rakho|note\\s*karo|notes|joke|chutkula|sikka|coin|dice|pasa|silent\\s*mode|vibrate\\s*mode|ring\\s*mode|selfie|photo\\s*lo|photo\\s*khicho|screen\\s*padho|buttons\\s*batao|skip\\s*ad|full\\s*screen|fullscreen|10\\s*second|das\\s*second|notification|quick\\s*settings|power\\s*menu|split\\s*screen|pichla\\s*app|last\\s*app|back\\s*jao|home\\s*screen|recent|recents|lock\\s*screen|phone\\s*lock|screen\\s*lock|dobara\\s*bol|repeat|help|madad|options\\s*batao|results\\s*batao|list\\s*batao|kya\\s*kya\\s*mila)\\b.*")) {
            return true;
        }
        // Math / call / Google search / settings toggles handled directly by JarvisSessionService
        if (clean.matches(".*\\b(plus|minus|guna|multiply|divide|bhag|google\\s*par\\s*search|google\\s*search|wifi|wi\\s*fi|bluetooth|hotspot|airplane|flight\\s*mode|dark\\s*mode|auto\\s*rotate|location|gps|brightness|accessibility|call|dial)\\b.*")) {
            return true;
        }
        if (clean.matches("^(back|home|time|date|today|bye|cancel|exit|close|band\\s*karo|stop|likho\\s+.+|type\\s+.+|.+\\s+dabao|.+\\s+click\\s*karo|like\\s*karo|subscribe\\s*karo)$")) {
            return true;
        }
        return false;
    }

    private static boolean hasNegationOrConfusion(String clean) {
        return clean.matches(".*\\b(nahi\\s*hai|nahin\\s*hai|nhi\\s*hai|open\\s*hai\\s*nahi|open\\s*hai\\s*nahin|khula\\s*nahi|khula\\s*nahin|kaam\\s*nahi|samajh\\s*nahi|nahi\\s*chal|nahin\\s*chal|mat\\s*chala|mat\\s*khol)\\b.*");
    }

    private static boolean isStatusIntent(String clean, String norm, String[] canonTokens) {
        if (norm.matches("^(status|debug|check\\s*karo|kya\\s*problem|kya\\s*dikh\\s*raha|build\\s*tag|mini\\s*status|mini\\s*debug|jarvis\\s*status|jarvis\\s*debug|phone\\s*status|accessibility\\s*status)$")) {
            return true;
        }
        if (canonTokens.length == 1 && ("status".equals(canonTokens[0]) || "debug".equals(canonTokens[0]))) {
            return true;
        }
        if (canonTokens.length <= 4 && (norm.contains("status") || norm.contains("debug"))
                && !clean.contains("whatsapp") && !clean.contains("relationship") && !clean.contains("bots")) {
            return true;
        }
        return false;
    }

    private static IntentResult parseSendMessage(String clean, String norm, Set<String> canonSet) {
        boolean hasKo = clean.contains(" ko ");
        boolean hasMsgVerb = canonSet.contains("message") || canonSet.contains("bhejo")
                || clean.matches(".*\\b(likho|likh\\s*do|likhna)\\b.*");
        boolean isWa = canonSet.contains("whatsapp");
        boolean isInsta = canonSet.contains("instagram");

        if (hasKo && (hasMsgVerb || isWa)) {
            if (!isWa && clean.matches(".*\\b(telegram|sms)\\b.*")) {
                return null; // Let JarvisSessionService reply with polite unsupported-platform note
            }
            int idx = clean.indexOf(" ko ");
            if (idx > 0) {
                String namePart = clean.substring(0, idx)
                        .replaceAll("\\b(whatsapp|watsapp|whats\\s*app|insta|instagram|par|pe|me|mein|bhai|yaar|sir|please|zara|ek)\\b", " ")
                        .replaceAll("\\b(ko|ka|ke|ki|message|massage|msg|dm|text|karo|kar|do|bhejo|bhej|send)\\b", " ")
                        .replaceAll("\\s+", " ").trim();
                // Reject if namePart looks like a video/screen reference ("is video ko chalao")
                if (namePart.isEmpty() || namePart.matches(".*\\b(video|vidiyo|screen|skrin|gaana|gana|song|app|phone|wala|vala)\\b.*")) {
                    return null;
                }
                String rest = clean.substring(idx + 4)
                        .replaceAll("\\b(message|massage|msage|msg|dm|text|insta|instagram|whatsapp|watsapp|whats\\s*app|par|pe|me|mein)\\b", " ")
                        .replaceAll("\\s+", " ").trim();
                String body = rest
                        .replaceAll("\\s*\\b(?:bh?e+j|vaj|vej|bhaj)\\s*(?:do|de|dena|o|na)?\\s*$", "")
                        .replaceAll("\\s*\\b(?:likh\\s*do|likho|bol\\s*do|bolo|send\\s*(?:it|karo|kar\\s*do)?|kar\\s*do|karo)\\s*$", "")
                        .replaceAll("\\b(karo|kar|do|bhejo|bhej|send)\\b", " ")
                        .replaceAll("\\s+", " ").trim();
                String platform = isWa ? "whatsapp" : "instagram";
                return new IntentResult(IntentType.SEND_MESSAGE, "", "", "", "", platform, namePart, body, "", "", norm);
            }
        }

        // English phrasing: "send message to Riya", "message Riya hello"
        Matcher m1 = Pattern.compile("^(?:(?:on|in)\\s+(whatsapp|instagram|insta)\\s+)?(?:send\\s+)?(?:a\\s+)?(?:message|msg|dm|text)\\s+(?:to\\s+)?([a-z][a-z0-9]{1,20})(?:\\s+(?:saying|that|on\\s+(?:whatsapp|instagram|insta))?\\s*(.+))?$").matcher(clean);
        if (m1.find()) {
            String plat = (isWa || "whatsapp".equals(m1.group(1))) ? "whatsapp" : "instagram";
            String contact = m1.group(2).trim();
            if (!contact.matches("^(me|my|open|kholo|karo|app|box)$")) {
                String body = m1.group(3) != null ? m1.group(3).replaceAll("\\b(on|in|whatsapp|instagram|insta)\\b", " ").replaceAll("\\s+", " ").trim() : "";
                return new IntentResult(IntentType.SEND_MESSAGE, "", "", "", "", plat, contact, body, "", "", norm);
            }
        }
        return null;
    }

    private static IntentResult parseSearchInApp(String clean, String norm) {
        Matcher im1 = Pattern.compile("^(?:yahan|yaha|isme|ismein|andar|is\\s+app\\s+me|is\\s+app\\s+mein|in\\s+app)\\s+(?:search|sarch|dhundo|khojo)\\s+(?:karo\\s+|kar\\s+do\\s+)?(.+)$").matcher(clean);
        if (im1.find()) {
            String q = im1.group(1).replaceAll("\\b(karo|kar\\s*do|kar)\\s*$", "").trim();
            if (!q.isEmpty()) {
                return new IntentResult(IntentType.SEARCH_IN_APP, "", q, "", "", "", "", "", "", "", norm);
            }
        }
        Matcher im2 = Pattern.compile("^(?:yahan|yaha|isme|ismein|andar|is\\s+app\\s+me|is\\s+app\\s+mein)\\s+(.+?)\\s+(?:search|sarch|dhundo|khojo)(?:\\s+(?:karo|kar\\s*do|kar))?$").matcher(clean);
        if (im2.find()) {
            String q = im2.group(1).trim();
            if (!q.isEmpty()) {
                return new IntentResult(IntentType.SEARCH_IN_APP, "", q, "", "", "", "", "", "", "", norm);
            }
        }
        return null;
    }

    private static IntentResult parsePlayVisibleItem(
            String clean, String norm, String[] canonTokens, Set<String> canonSet, List<String> core) {
        // Never match negated/confused statements ("bhai yah video hai abhi open hai nahin hai hit song")
        if (hasNegationOrConfusion(clean)) return null;
        // Never hijack "pehla nasha" (song title) or "dusra app pe jao"
        if (clean.contains("pehla nasha") || clean.contains("dusra app") || clean.contains("doosra app")) return null;
        // Never hijack explicit scroll commands ("neeche scroll karo", "upar swipe karo")
        if (canonSet.contains("scroll") || canonSet.contains("swipe")) return null;

        boolean hasVideoOrItemRef = canonSet.contains("video") || canonSet.contains("wala")
                || canonSet.contains("screen") || canonSet.contains("dikh")
                || canonSet.contains("saamne") || clean.matches(".*\\b(result|item|gaana|gana|song|clip|thumbnail)\\b.*");
        boolean hasPlayAction = canonSet.contains("chalao") || canonSet.contains("kholo")
                || clean.matches(".*\\b(tap|click|dabao|select|chalu|play|watch|dekho|dekhao|usako|usko|isko)\\b.*");

        // 1. Check LAST ("sabse neeche wala", "aakhri wala", "last video", "end wala")
        if ((canonSet.contains("last") && (hasVideoOrItemRef || hasPlayAction || core.size() <= 2))
                || norm.matches(".*\\bsabse\\s+neeche\\s+wala\\b.*")
                || norm.matches(".*\\bsabse\\s+neeche\\b.*\\b(video|gaana|chalao|wala)\\b.*")) {
            return new IntentResult(IntentType.PLAY_VISIBLE_ITEM, "LAST", "", "", "", "", "", "", "", "", norm);
        }

        // 2. Explicit ordinals (pehla..paanchva) — works regardless of sentence length!
        String ordinalPos = null;
        if (canonSet.contains("pehla")) ordinalPos = "FIRST";
        else if (canonSet.contains("dusra")) ordinalPos = "SECOND";
        else if (canonSet.contains("teesra")) ordinalPos = "THIRD";
        else if (canonSet.contains("chautha")) ordinalPos = "FOURTH";
        else if (canonSet.contains("paanchva")) ordinalPos = "FIFTH";

        if (ordinalPos != null) {
            // Avoid catching "pehla" inside unrelated song titles unless video/wala/chalao/result/short
            if (hasVideoOrItemRef || hasPlayAction || core.size() <= 2) {
                return new IntentResult(IntentType.PLAY_VISIBLE_ITEM, ordinalPos, "", "", "", "", "", "", "", "", norm);
            }
        }

        // 3. Relative ABOVE ("upar wala", "upar wala video", "upar jo video dikh raha hai", "pichla result")
        if ((canonSet.contains("upar") && (canonSet.contains("wala") || canonSet.contains("video")
                || canonSet.contains("dikh") || canonSet.contains("screen") || canonSet.contains("chalao")))
                || norm.matches(".*\\bpichla\\s+(result|video|wala)\\b.*")) {
            return new IntentResult(IntentType.PLAY_VISIBLE_ITEM, "ABOVE", "", "", "", "", "", "", "", "", norm);
        }

        // 4. Relative BELOW ("neeche wala", "niche vala vidiyo jo dikh raha hai skrin usako", "agla result")
        if ((canonSet.contains("neeche") && (canonSet.contains("wala") || canonSet.contains("video")
                || canonSet.contains("dikh") || canonSet.contains("screen") || canonSet.contains("chalao")))
                || norm.matches(".*\\b(agla|next)\\s+(result|wala)\\b.*")) {
            return new IntentResult(IntentType.PLAY_VISIBLE_ITEM, "BELOW", "", "", "", "", "", "", "", "", norm);
        }

        // 5. Generic ON_SCREEN visible item ("jo dikh raha hai", "screen par jo hai", "ye wala video chalao", "saamne wala video")
        boolean refersVisible = (canonSet.contains("dikh") && (canonSet.contains("screen") || canonSet.contains("video") || canonSet.contains("wala") || hasPlayAction || clean.contains("jo dikh")))
                || (canonSet.contains("screen") && (canonSet.contains("video") || canonSet.contains("wala") || hasPlayAction))
                || (canonSet.contains("saamne") && (canonSet.contains("video") || canonSet.contains("wala") || hasPlayAction))
                || (canonSet.contains("video") && hasPlayAction && (clean.matches(".*\\b(ye|yeh|yah|wo|woh|is|us|usko|usako|isko|wala|vala)\\b.*") || core.size() <= 2));
        if (refersVisible) {
            return new IntentResult(IntentType.PLAY_VISIBLE_ITEM, "ON_SCREEN", "", "", "", "", "", "", "", "", norm);
        }

        return null;
    }

    private static IntentResult parseScroll(String clean, String norm, Set<String> canonSet) {
        boolean isScroll = canonSet.contains("scroll") || canonSet.contains("swipe")
                || clean.matches(".*\\b(agla|next|nayi|naya|pichla|pichli|previous)\\s+(reel|reels|short|shorts|page)\\b.*")
                || norm.matches("^(sabse\\s+upar\\s+jao|upar\\s+jao|neeche\\s+jao|thoda\\s+neeche|thoda\\s+upar)$");
        if (!isScroll) return null;

        String dir = "DOWN";
        if (clean.contains("sabse upar")) dir = "TOP";
        else if (clean.matches(".*\\b(left|baayein|bayein|baye|agla\\s+page|next\\s+page)\\b.*")) dir = "LEFT";
        else if (clean.matches(".*\\b(right|daayein|dayein|daye|pichla\\s+page|previous\\s+page)\\b.*")) dir = "RIGHT";
        else if (canonSet.contains("upar") || clean.matches(".*\\b(up|pichla\\s+reel|pichli\\s+reel|previous\\s+reel|pichla\\s+short|previous\\s+short)\\b.*")) {
            dir = "UP";
        }
        return new IntentResult(IntentType.SCROLL, "", "", "", "", "", "", "", dir, "", norm);
    }

    private static IntentResult parseMediaControl(String clean, String norm, Set<String> canonSet) {
        if (clean.matches(".*\\b(next|agla|skip)\\b.*\\b(gaana|gana|song|music|video|track)\\b.*")
                || clean.matches("^(next|agla\\s+gaana|agla\\s+song|next\\s+track)$")) {
            return new IntentResult(IntentType.MEDIA_CONTROL, "", "", "", "", "", "", "", "", "NEXT", norm);
        }
        if (clean.matches(".*\\b(previous|prev|pichla)\\b.*\\b(gaana|gana|song|music|video|track)\\b.*")
                || clean.matches("^(previous|prev|pichla\\s+gaana|pichla\\s+song)$")) {
            return new IntentResult(IntentType.MEDIA_CONTROL, "", "", "", "", "", "", "", "", "PREV", norm);
        }
        if (clean.matches("^(pause|gaana\\s+roko|gaana\\s+pause(\\s+karo)?|song\\s+pause(\\s+karo)?|music\\s+pause(\\s+karo)?|video\\s+pause(\\s+karo)?|pause\\s+(song|gaana|music|video|karo))$")) {
            return new IntentResult(IntentType.MEDIA_CONTROL, "", "", "", "", "", "", "", "", "PAUSE", norm);
        }
        if (clean.matches("^(resume|gaana\\s+resume(\\s+karo)?|song\\s+resume(\\s+karo)?|music\\s+resume(\\s+karo)?|video\\s+resume(\\s+karo)?|resume\\s+(song|gaana|music|video|karo))$")) {
            return new IntentResult(IntentType.MEDIA_CONTROL, "", "", "", "", "", "", "", "", "RESUME", norm);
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

    private static IntentResult parsePlaySong(
            String clean, String norm, String[] rawTokens, String[] canonTokens, Set<String> canonSet) {
        // STRICT anti-false-positive guard: negated/confused/diagnostic chatter must NEVER trigger a YouTube song search!
        if (hasNegationOrConfusion(clean)) return null;
        if (clean.matches(".*\\b(open\\s+hai|khula\\s+hai|band\\s+hai|chal\\s+raha\\s+hai|kya\\s+hai|kyun\\s+nahi)\\b.*")) {
            return null;
        }

        String appHint = detectMusicAppHint(clean, canonSet);
        boolean hasMusicWord = canonSet.contains("gaana");
        boolean hasPlayVerb = canonSet.contains("chalao");
        boolean hasPossessive = clean.matches(".*\\b(ka|ke|ki)\\b.*");

        // Bare "YouTube kholo" / "Spotify open karo" without song/play intent -> let OPEN_APP handle it!
        if (!appHint.isEmpty() && !hasMusicWord && !hasPlayVerb && canonSet.contains("kholo")) {
            return null;
        }

        // Extract potential song/artist query by removing app names, action verbs, and music filler words
        String query = clean
                .replaceAll("\\b(youtube|yt|utube|yutyub|vanced|vanished|vanish|vance|banced|vansh|revanced|rvx|spotify|spotifi|spotfy|jiosaavn|saavn|savan|wynk|wink|amazon|apple|soundcloud|resso|hungama)\\b", " ")
                .replaceAll("\\b(par|pe|me|mein|app|open|kholo|khol|karo|kar|do|de|dijiye|chalu|chalao|chala|play|lagao|laga|bajao|baja|sunao|suna|dekhao|search|dhundo|on|start|please|pls|plz|zara|jara|bhai|yaar|sir|boss|ek|koi|koie|wala|wali|wale|gaana|gana|gane|gaane|song|songs|video|videos|music|track|geet|sangeet|ke|ka|ki|se|to|bhi|v|abhi|hai|hain|yah|yeh|ye|wo|woh)\\b", " ")
                .replaceAll("\\s+", " ")
                .trim();

        // Reject garbage queries that only have non-music chatter words
        boolean queryIsGarbage = query.matches("^(nahi|nahin|nhi|hit|best|new|open|video|hai|kya|bhai|yaar)(\\s+(nahi|nahin|nhi|hit|best|new|open|video|hai|kya|bhai|yaar))*$");

        // Clear music intent conditions:
        // (a) Explicit play verb + music word ("Arijit Singh ka gaana chala do", "gaana chala do", "hindi song play karo")
        // (b) Explicit play verb + music app + real song query ("YouTube par Kesariya lagao", "Spotify me Tum Hi Ho play karo")
        // (c) Explicit possessive + music word + non-empty real artist/song ("Arijit Singh ka gaana", "Atif Aslam ke songs")
        // (d) Explicit play verb + known mood/auto-pick ("romantic kuch bhi chala do", "bhajan lagao")
        boolean isExplicitAutoPick = clean.matches(".*\\b(kuch\\s*bhi|koi\\s*bhi|apne\\s*hisab|hindi|punjabi|bengali|bangla|romantic|sad|party|lofi|bhajan|90s|retro|old)\\b.*");

        boolean validMusicIntent = false;
        if (hasPlayVerb && hasMusicWord) {
            validMusicIntent = true;
        } else if (hasPlayVerb && !appHint.isEmpty() && (!query.isEmpty() && !queryIsGarbage || isExplicitAutoPick)) {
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
        // Guard against overly long non-song rambles masquerading as queries
        if (!query.isEmpty() && query.split("\\s+").length > 7) return null;

        return new IntentResult(IntentType.PLAY_SONG, "", query, appHint, "", "", "", "", "", "", norm);
    }

    private static IntentResult parseOpenApp(
            String clean, String norm, String[] rawTokens, String[] canonTokens, Set<String> canonSet) {
        if (hasNegationOrConfusion(clean)) return null;

        boolean hasOpenVerb = canonSet.contains("kholo")
                || clean.matches(".*\\b(start|on\\s*karo)\\b.*");

        // 1. Check multi-word and single-word known apps first
        String matchedKnown = null;
        for (String app : KNOWN_APPS) {
            if (clean.matches(".*\\b" + Pattern.quote(app) + "\\b.*")
                    || norm.matches(".*\\b" + Pattern.quote(app) + "\\b.*")) {
                matchedKnown = app;
                break;
            }
        }
        if (matchedKnown != null) {
            // Only treat as OPEN_APP if short utterance (<= 4 words) or explicit open verb without extra non-app clutter
            if (hasOpenVerb && rawTokens.length <= 6) {
                return new IntentResult(IntentType.OPEN_APP, "", "", "", matchedKnown, "", "", "", "", "", norm);
            }
            if (rawTokens.length <= 3 && !clean.contains(" ko ") && !canonSet.contains("dikh")) {
                return new IntentResult(IntentType.OPEN_APP, "", "", "", matchedKnown, "", "", "", "", "", norm);
            }
        }

        // 2. Explicit "<short app name> kholo / open <short app name>" — ONLY when remaining app name is safe (<= 3 words, no verbs!)
        if (hasOpenVerb) {
            String candidate = clean
                    .replaceAll("\\b(please|pls|plz|zara|jara|bhai|yaar|sir|boss|mera|meri|mere|app|aap|application|ko|me|mein|par|pe|open|kholo|khol|kholna|kholde|kholdo|launch|start|karo|kar|do|de|dijiye|kijiye|on)\\b", " ")
                    .replaceAll("\\s+", " ")
                    .trim();
            if (!candidate.isEmpty() && isSafeAppCandidate(candidate)) {
                return new IntentResult(IntentType.OPEN_APP, "", "", "", candidate, "", "", "", "", "", norm);
            }
        }

        return null;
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
