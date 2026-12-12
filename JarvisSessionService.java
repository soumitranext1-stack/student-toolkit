package __APP_ID__;

import android.Manifest;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.Rect;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.GradientDrawable;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.net.Uri;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.service.voice.VoiceInteractionSession;
import android.service.voice.VoiceInteractionSessionService;
import android.speech.RecognitionListener;
import android.speech.RecognitionService;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.text.TextUtils;
import android.util.Log;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.animation.DecelerateInterpolator;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import androidx.core.content.ContextCompat;

import java.net.URLEncoder;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Random;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Power button hold / corner swipe se Google Gemini jaisa compact floating Mini popup dikhata hai.
 * Poora app nahi khulta: screen ke neeche glowing Mini orb + popup aata hai,
 * "Hello Sudip sir" bolta hai, voice command sunta hai (jaise "insta open karo"),
 * aur wahi se kaam karke smoothly band ho jata hai.
 */
public class JarvisSessionService extends VoiceInteractionSessionService {
    @Override
    public VoiceInteractionSession onNewSession(Bundle args) {
        return new JarvisSession(this);
    }

    static class JarvisSession extends VoiceInteractionSession {
        private static final int STATE_IDLE = 0;
        private static final int STATE_SPEAKING = 1;
        private static final int STATE_LISTENING = 2;
        private static final int STATE_WORKING = 3;

        private final Handler main = new Handler(Looper.getMainLooper());
        private final AtomicInteger uttIdGen = new AtomicInteger(1);

        private static final String TAG = "MiniVoice";
        private static final int CONV_NONE = 0;
        private static final int CONV_ASK_MUSIC_APP = 1;
        private static final int CONV_ASK_MUSIC_SONG = 2;
        private static final int CONV_ASK_DM_TARGET = 3;   // "Kisko message karna hai?"
        private static final int CONV_ASK_DM_TEXT = 4;     // "Kya likhna hai?"
        private static final int CONV_ASK_NEXT = 5;        // "Aur kuch karna hai?"
        private static final int CONV_CONFIRM_DM = 6;      // "Bhej doon? Haan/Nahi"
        private static final int CONV_CONFIRM_SEARCH = 7;  // "Google par search karun?"
        private static final int CONV_PICK_RESULT = 8;     // "Kaunsa chalau? pehla/dusra..."
        private static final int CONV_CONFIRM_HEARD = 9;   // Low-confidence STT / first-time fix confirmation
        private static final int CONV_PICK_SCREEN_ITEM = 10; // "Screen padho" ke baad pehla/dusra dabao
        private static final int CONV_DISAMBIGUATE = 11;   // Close-intent choice: "Gaana chalau ya search karun?"
        private static final int CONV_CORRECTION_INPUT = 12; // "Galat samjha?" -> "Aapne kya bola tha?"
        private static final int CONV_ASK_SEARCH_QUERY = 13; // "yahan search karo ..." -> "Yahan kya search karna hai?"
        private static final int CONV_ASK_TIMER_DURATION = 14; // "timer lagao" -> "Kitne minute ka timer lagau?"
        private static final String BUILD_TAG = JarvisPhonePlugin.BUILD_TAG;

        // UI refs
        private FrameLayout rootLayout;
        private LinearLayout cardView;
        private MiniOrbView orbView;
        private MiniWaveView waveView;
        private TextView titleLabel;
        private TextView statusLabel;
        private TextView mainText;
        private HorizontalScrollView chipsScroll;
        private LinearLayout chipsContainer;
        private ScrollView commandCatalogScroll;
        private LinearLayout commandCatalogList;
        private LinearLayout feedbackRow;
        private TextView wrongBtn;
        private TextView helpListBtn;
        private TextView actionHintBtn;
        private TextView micBtn;

        // Multi-turn music conversation state
        private int convState = CONV_NONE;
        private List<JarvisPhonePlugin.MusicApp> detectedMusicApps = new ArrayList<JarvisPhonePlugin.MusicApp>();
        private JarvisPhonePlugin.MusicApp pendingMusicApp = null;
        private String pendingMusicQuery = null;
        private String pendingMusicLabel = null;
        private String pendingDmName = null;
        private String pendingDmText = null;
        private String pendingDmPlatform = "instagram";
        private boolean pausedForListen = false;
        private String pendingSearch = null;
        private String pendingConfirmRaw = null;
        private List<String> pendingConfirmMatches = null;
        private String pendingConfirmFixKey = null;
        private int pendingConfirmPrevState = CONV_NONE;
        private String pendingDisambigQuery = null;
        private String pendingDisambigOptionA = null;
        private String pendingDisambigOptionB = null;
        private MiniNlu.IntentType pendingDisambigTypeA = MiniNlu.IntentType.UNKNOWN;
        private MiniNlu.IntentType pendingDisambigTypeB = MiniNlu.IntentType.UNKNOWN;
        private JarvisPhonePlugin.MusicApp lastMusicApp = null;
        private int lastPickIndex = -1;
        private String lastSpoken = "";
        private final Random random = new Random();

        // Audio & Speech
        private TextToSpeech tts;
        private volatile boolean ttsReady = false;
        private volatile boolean sessionVisible = false;
        private volatile boolean keepSpeakingOnHide = false;
        private SpeechRecognizer recognizer;
        private AudioManager audioManager;
        private AudioFocusRequest focusRequest;

        private String pendingSpeak = null;
        private Runnable pendingAfterSpeak = null;
        private final HashMap<String, Runnable> afterSpeakMap = new HashMap<String, Runnable>();
        private Runnable autoHideTask = null;
        private Runnable ttsSafetyTask = null;
        private Runnable retryListenTask = null;
        private Runnable accessBindRetryTask = null;

        private static class RecognizerTarget {
            final ComponentName component;
            final boolean onDevice;

            RecognizerTarget(ComponentName component, boolean onDevice) {
                this.component = component;
                this.onDevice = onDevice;
            }
        }

        private final List<RecognizerTarget> activeTargets = new ArrayList<RecognizerTarget>();
        private RecognizerTarget workingTarget = null;
        private int targetIndex = 0;
        private int langStep = 0;
        private boolean readyConfirmed = false;

        private int uiState = STATE_IDLE;
        private String assistantName = "Mini";
        private String callMe = "Sudip sir";
        private String greetingText = "Hello Sudip sir";
        private String ttsLang = "en-IN";
        private String micLang = "en-IN";

        JarvisSession(Context context) {
            super(context);
        }

        private int dp(float v) {
            return (int) TypedValue.applyDimension(
                    TypedValue.COMPLEX_UNIT_DIP, v, getContext().getResources().getDisplayMetrics());
        }

        private void loadPrefs() {
            try {
                SharedPreferences sp = getContext().getSharedPreferences(
                        JarvisPhonePlugin.PREFS_NAME, Context.MODE_PRIVATE);
                String n = sp.getString(JarvisPhonePlugin.KEY_NAME, "Mini");
                String cm = sp.getString(JarvisPhonePlugin.KEY_CALL_ME, "");
                String gr = sp.getString(JarvisPhonePlugin.KEY_GREETING, "");
                String tl = sp.getString(JarvisPhonePlugin.KEY_TTS_LANG, "en-IN");
                String ml = sp.getString(JarvisPhonePlugin.KEY_MIC_LANG, "en-IN");

                assistantName = (n != null && !n.trim().isEmpty()) ? n.trim() : "Mini";
                // Agar user ne custom naam set kiya hai (Boss ke alawa) to wahi use karo, warna Sudip sir
                if (cm != null && !cm.trim().isEmpty() && !"boss".equalsIgnoreCase(cm.trim())) {
                    callMe = cm.trim();
                } else {
                    callMe = "Sudip sir";
                }
                if (gr != null && !gr.trim().isEmpty()) {
                    greetingText = gr.trim();
                } else {
                    greetingText = "Hello " + callMe;
                }
                ttsLang = (tl != null && !tl.trim().isEmpty()) ? tl.trim() : "en-IN";
                micLang = (ml != null && !ml.trim().isEmpty()) ? ml.trim() : "en-IN";
            } catch (Exception ignored) {
                assistantName = "Mini";
                callMe = "Sudip sir";
                greetingText = "Hello Sudip sir";
                ttsLang = "en-IN";
                micLang = "en-IN";
            }
        }

        @Override
        public void onCreate() {
            super.onCreate();
            audioManager = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
            loadPrefs();
            initTts();
        }

        @Override
        public View onCreateContentView() {
            Context c = getContext();

            // Full-screen transparent container (upar tap karne par popup band ho jaye)
            rootLayout = new FrameLayout(c);
            rootLayout.setLayoutParams(new ViewGroup.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
            rootLayout.setBackgroundColor(Color.parseColor("#44070514"));
            rootLayout.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    hide();
                }
            });

            // Outer glowing Gemini gradient border container
            LinearLayout glowWrap = new LinearLayout(c);
            glowWrap.setOrientation(LinearLayout.VERTICAL);
            GradientDrawable borderBg = new GradientDrawable(
                    GradientDrawable.Orientation.TL_BR,
                    new int[]{
                            Color.parseColor("#8F6BFF"),
                            Color.parseColor("#FF6FC8"),
                            Color.parseColor("#38BDF8")
                    });
            borderBg.setCornerRadius(dp(28));
            glowWrap.setBackground(borderBg);
            int pad = dp(2);
            glowWrap.setPadding(pad, pad, pad, pad);
            if (Build.VERSION.SDK_INT >= 21) {
                glowWrap.setElevation(dp(18));
            }
            glowWrap.setClickable(true); // card par tap se background dismiss na ho

            FrameLayout.LayoutParams wrapLp = new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            wrapLp.gravity = Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL;
            wrapLp.leftMargin = dp(12);
            wrapLp.rightMargin = dp(12);
            wrapLp.bottomMargin = dp(20);
            glowWrap.setLayoutParams(wrapLp);

            // Inner dark glass card
            cardView = new LinearLayout(c);
            cardView.setOrientation(LinearLayout.VERTICAL);
            GradientDrawable cardBg = new GradientDrawable();
            cardBg.setColor(Color.parseColor("#F5130E24"));
            cardBg.setCornerRadius(dp(26));
            cardView.setBackground(cardBg);
            cardView.setPadding(dp(16), dp(14), dp(14), dp(16));
            glowWrap.addView(cardView, new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

            // Top compact row: Orb + Text + Action icons
            LinearLayout topRow = new LinearLayout(c);
            topRow.setOrientation(LinearLayout.HORIZONTAL);
            topRow.setGravity(Gravity.CENTER_VERTICAL);
            cardView.addView(topRow, new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

            // Glowing Mini Orb (tap to listen / stop)
            orbView = new MiniOrbView(c);
            LinearLayout.LayoutParams orbLp = new LinearLayout.LayoutParams(dp(56), dp(56));
            orbLp.rightMargin = dp(12);
            orbView.setLayoutParams(orbLp);
            orbView.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    onOrbTapped();
                }
            });
            topRow.addView(orbView);

            // Middle text column
            LinearLayout textCol = new LinearLayout(c);
            textCol.setOrientation(LinearLayout.VERTICAL);
            LinearLayout.LayoutParams textLp = new LinearLayout.LayoutParams(
                    0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
            textCol.setLayoutParams(textLp);
            topRow.addView(textCol);

            // Name + Status row
            LinearLayout metaRow = new LinearLayout(c);
            metaRow.setOrientation(LinearLayout.HORIZONTAL);
            metaRow.setGravity(Gravity.CENTER_VERTICAL);
            textCol.addView(metaRow, new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));

            titleLabel = new TextView(c);
            titleLabel.setText(assistantName);
            titleLabel.setTextColor(Color.parseColor("#FF9BE0"));
            titleLabel.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
            titleLabel.setTypeface(Typeface.DEFAULT_BOLD);
            metaRow.addView(titleLabel);

            statusLabel = new TextView(c);
            statusLabel.setText("  •  Ready");
            statusLabel.setTextColor(Color.parseColor("#B8AED8"));
            statusLabel.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12);
            metaRow.addView(statusLabel);

            // Main transcript / reply text
            mainText = new TextView(c);
            mainText.setText(greetingText);
            mainText.setTextColor(Color.WHITE);
            mainText.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
            mainText.setTypeface(Typeface.DEFAULT_BOLD);
            mainText.setMaxLines(8);
            mainText.setEllipsize(TextUtils.TruncateAt.END);
            LinearLayout.LayoutParams mainLp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            mainLp.topMargin = dp(3);
            textCol.addView(mainText, mainLp);

            // Live soundwave bar row
            waveView = new MiniWaveView(c);
            LinearLayout.LayoutParams waveLp = new LinearLayout.LayoutParams(dp(92), dp(16));
            waveLp.topMargin = dp(6);
            textCol.addView(waveView, waveLp);

            // Right buttons column (Mic + Open App + Close)
            LinearLayout btnRow = new LinearLayout(c);
            btnRow.setOrientation(LinearLayout.HORIZONTAL);
            btnRow.setGravity(Gravity.CENTER_VERTICAL);
            LinearLayout.LayoutParams btnRowLp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            btnRowLp.leftMargin = dp(6);
            topRow.addView(btnRow, btnRowLp);

            micBtn = makeCircleBtn(c, "🎤", "#292045", "#FFFFFF", 38);
            micBtn.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    onOrbTapped();
                }
            });
            btnRow.addView(micBtn);

            TextView chatBtn = makeCircleBtn(c, "💬", "#221A3B", "#D9CCFF", 34);
            LinearLayout.LayoutParams chatLp = (LinearLayout.LayoutParams) chatBtn.getLayoutParams();
            chatLp.leftMargin = dp(6);
            chatBtn.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    openFullMiniChat();
                }
            });
            btnRow.addView(chatBtn);

            TextView closeBtn = makeCircleBtn(c, "✕", "#221A3B", "#C2B8E0", 34);
            LinearLayout.LayoutParams closeLp = (LinearLayout.LayoutParams) closeBtn.getLayoutParams();
            closeLp.leftMargin = dp(6);
            closeBtn.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    hide();
                }
            });
            btnRow.addView(closeBtn);

            // Quick-choice chips row (music apps / song suggestions — hidden by default)
            chipsScroll = new HorizontalScrollView(c);
            chipsScroll.setVisibility(View.GONE);
            chipsScroll.setHorizontalScrollBarEnabled(false);
            chipsContainer = new LinearLayout(c);
            chipsContainer.setOrientation(LinearLayout.HORIZONTAL);
            chipsContainer.setGravity(Gravity.CENTER_VERTICAL);
            chipsScroll.addView(chipsContainer, new ViewGroup.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT));
            LinearLayout.LayoutParams chipsLp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            chipsLp.topMargin = dp(10);
            cardView.addView(chipsScroll, chipsLp);

            // Scrollable "Kya bol sakta hoon?" command catalog (built dynamically from MiniNlu intents, hidden by default)
            commandCatalogScroll = new ScrollView(c);
            commandCatalogScroll.setVisibility(View.GONE);
            GradientDrawable catBg = new GradientDrawable();
            catBg.setColor(Color.parseColor("#1B1433"));
            catBg.setStroke(dp(1), Color.parseColor("#4C3A85"));
            catBg.setCornerRadius(dp(16));
            commandCatalogScroll.setBackground(catBg);
            commandCatalogScroll.setPadding(dp(10), dp(8), dp(10), dp(8));
            commandCatalogList = new LinearLayout(c);
            commandCatalogList.setOrientation(LinearLayout.VERTICAL);
            commandCatalogScroll.addView(commandCatalogList, new ViewGroup.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT));
            LinearLayout.LayoutParams catLp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, dp(230));
            catLp.topMargin = dp(10);
            cardView.addView(commandCatalogScroll, catLp);

            // Compact footer row: "Galat samjha?" (shown after each action) + "Kya bol sakta hoon?"
            feedbackRow = new LinearLayout(c);
            feedbackRow.setOrientation(LinearLayout.HORIZONTAL);
            feedbackRow.setGravity(Gravity.CENTER_VERTICAL);
            LinearLayout.LayoutParams fbLp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            fbLp.topMargin = dp(8);
            cardView.addView(feedbackRow, fbLp);

            wrongBtn = makeSmallFooterBtn(c, "❓ Galat samjha?", "#2F1936", "#F472B6");
            wrongBtn.setVisibility(View.GONE);
            wrongBtn.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    promptCorrectionFromButton();
                }
            });
            feedbackRow.addView(wrongBtn);

            helpListBtn = makeSmallFooterBtn(c, "📋 Kya bol sakta hoon?", "#1F193B", "#A78BFA");
            helpListBtn.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    onHelpCatalogTapped();
                }
            });
            feedbackRow.addView(helpListBtn);

            // Optional permission / quick action button (hidden by default)
            actionHintBtn = new TextView(c);
            actionHintBtn.setVisibility(View.GONE);
            actionHintBtn.setTextColor(Color.WHITE);
            actionHintBtn.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
            actionHintBtn.setTypeface(Typeface.DEFAULT_BOLD);
            actionHintBtn.setGravity(Gravity.CENTER);
            GradientDrawable hintBg = new GradientDrawable(
                    GradientDrawable.Orientation.LEFT_RIGHT,
                    new int[]{Color.parseColor("#8F6BFF"), Color.parseColor("#FF5FB8")});
            hintBg.setCornerRadius(dp(18));
            actionHintBtn.setBackground(hintBg);
            actionHintBtn.setPadding(dp(16), dp(9), dp(16), dp(9));
            LinearLayout.LayoutParams hintLp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            hintLp.topMargin = dp(10);
            cardView.addView(actionHintBtn, hintLp);

            rootLayout.addView(glowWrap);
            return rootLayout;
        }

        private TextView makeSmallFooterBtn(Context c, String label, String bgHex, String strokeHex) {
            TextView tv = new TextView(c);
            tv.setText(label);
            tv.setTextColor(Color.parseColor("#EDE9FE"));
            tv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11.5f);
            tv.setTypeface(Typeface.DEFAULT_BOLD);
            tv.setPadding(dp(10), dp(5), dp(10), dp(5));
            GradientDrawable bg = new GradientDrawable();
            bg.setColor(Color.parseColor(bgHex));
            bg.setStroke(dp(1), Color.parseColor(strokeHex));
            bg.setCornerRadius(dp(12));
            tv.setBackground(bg);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            lp.rightMargin = dp(8);
            tv.setLayoutParams(lp);
            return tv;
        }

        private TextView makeCircleBtn(Context c, String label, String bgHex, String fgHex, int sizeDp) {
            TextView b = new TextView(c);
            b.setText(label);
            b.setTextColor(Color.parseColor(fgHex));
            b.setTextSize(TypedValue.COMPLEX_UNIT_SP, sizeDp >= 38 ? 16 : 13);
            b.setGravity(Gravity.CENTER);
            GradientDrawable bg = new GradientDrawable();
            bg.setShape(GradientDrawable.OVAL);
            bg.setColor(Color.parseColor(bgHex));
            b.setBackground(bg);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(dp(sizeDp), dp(sizeDp));
            b.setLayoutParams(lp);
            return b;
        }

        @Override
        public void onShow(Bundle args, int showFlags) {
            super.onShow(args, showFlags);
            sessionVisible = true;
            keepSpeakingOnHide = false;
            cancelAutoHide();
            cancelTtsSafety();
            loadPrefs();

            // Make VoiceInteractionSession window truly transparent so current app stays visible behind popup
            try {
                if (getWindow() != null && getWindow().getWindow() != null) {
                    Window w = getWindow().getWindow();
                    w.setBackgroundDrawable(new ColorDrawable(Color.TRANSPARENT));
                }
            } catch (Exception ignored) {
            }

            if (titleLabel != null) titleLabel.setText(assistantName);
            if (actionHintBtn != null) actionHintBtn.setVisibility(View.GONE);
            resetConversation();
            syncContextOnShow();
            hideCommandCatalog();

            // Entrance slide-up animation
            if (rootLayout != null && rootLayout.getChildCount() > 0) {
                View sheet = rootLayout.getChildAt(0);
                sheet.setTranslationY(dp(90));
                sheet.setAlpha(0f);
                sheet.animate()
                        .translationY(0f)
                        .alpha(1f)
                        .setDuration(240)
                        .setInterpolator(new DecelerateInterpolator())
                        .start();
            }

            // Agar automation (YouTube play / Instagram/WhatsApp DM / screen tap / read screen) ke baad follow-up ke liye re-show hua ho
            if (args != null && args.containsKey(JarvisInteractionService.EXTRA_FOLLOWUP_MSG)) {
                String followMsg = args.getString(JarvisInteractionService.EXTRA_FOLLOWUP_MSG, "");
                boolean wantAskNext = args.getBoolean(JarvisInteractionService.EXTRA_FOLLOWUP_ASK_NEXT, true);
                int targetState = args.getInt(JarvisInteractionService.EXTRA_FOLLOWUP_STATE, -1);
                Log.d(TAG, "onShow follow-up: askNext=" + wantAskNext + " state=" + targetState + " msg=" + followMsg);
                requestAudioFocus();
                showContextSuggestionChips();
                setWrongButtonVisible(!fixesMem().getLastHeardRaw().isEmpty());
                if (targetState >= 0) {
                    convState = targetState;
                    keepSpeakingOnHide = false;
                    replyAndListenAgain(followMsg);
                } else if (wantAskNext) {
                    askNext(followMsg);
                } else {
                    replyAndStay(followMsg);
                }
                return;
            }

            setWrongButtonVisible(false);
            showContextSuggestionChips();
            AccessState.State accState = AccessState.detect(getContext());
            boolean accConnected = accState == AccessState.State.CONNECTED;
            Log.d(TAG, "onShow normal (" + BUILD_TAG + ") accessState=" + accState.name()
                    + " pid=" + android.os.Process.myPid()
                    + " lastExternalPkg=" + JarvisAccessibilityService.lastExternalPkg);

            // Agar service Settings me ON hai par abhi bind nahi hui (ENABLED_BUT_NOT_CONNECTED):
            // optional WRITE_SECURE_SETTINGS auto-recover try karo + ~3 second (6 x 500ms) tak bind wait karo before warning
            if (accState == AccessState.State.ENABLED_BUT_NOT_CONNECTED) {
                JarvisAccessibilityService.tryAutoRecoverAccessibility(getContext());
                scheduleAccessBindRetry(0);
            }

            // Agar pehle se koi music chal raha ho to sunne se pehle pause kar do taaki mic clean sune
            pauseMusicForListening();
            requestAudioFocus();
            String subSt = accConnected
                    ? "Bol rahi hoon..."
                    : (accState == AccessState.State.ENABLED_BUT_NOT_CONNECTED
                    ? "Connecting Accessibility..."
                    : "Bol rahi hoon • Acc OFF");
            setUiState(STATE_SPEAKING, greetingText, subSt);

            // Speak "Hello Sudip sir", then release TTS audio focus and automatically start listening!
            speakAndThen(greetingText, new Runnable() {
                @Override
                public void run() {
                    if (!sessionVisible) return;
                    abandonAudioFocus();
                    main.postDelayed(new Runnable() {
                        @Override
                        public void run() {
                            if (sessionVisible) startListening();
                        }
                    }, 320);
                }
            });
        }

        private void cancelAccessBindRetry() {
            if (accessBindRetryTask != null) {
                main.removeCallbacks(accessBindRetryTask);
                accessBindRetryTask = null;
            }
        }

        /** Session start par ENABLED_BUT_NOT_CONNECTED hone par ~3s tak re-bind hone ka wait karta hai, phir warn karta hai. */
        private void scheduleAccessBindRetry(final int attempt) {
            cancelAccessBindRetry();
            if (!sessionVisible) return;
            accessBindRetryTask = new Runnable() {
                @Override
                public void run() {
                    accessBindRetryTask = null;
                    if (!sessionVisible) return;
                    AccessState.State st = AccessState.detect(getContext());
                    if (st == AccessState.State.CONNECTED) {
                        Log.d(TAG, "AccessBindRetry: service connected on attempt " + attempt);
                        if (statusLabel != null) {
                            statusLabel.setText(uiState == STATE_LISTENING ? "  •  Sun rahi hoon..." : "  •  Ready");
                        }
                        if (actionHintBtn != null) {
                            actionHintBtn.setVisibility(View.GONE);
                        }
                        return;
                    }
                    if (attempt < 5) {
                        scheduleAccessBindRetry(attempt + 1);
                    } else {
                        Log.d(TAG, "AccessBindRetry: still " + st.name() + " after ~3s");
                        if (st == AccessState.State.ENABLED_BUT_NOT_CONNECTED) {
                            if (statusLabel != null) {
                                statusLabel.setText("  •  ENABLED_BUT_NOT_CONNECTED");
                            }
                            if (uiState == STATE_IDLE) {
                                askAccessibility(null);
                            } else {
                                showActionButton("♿ Accessibility kholo (OFF → ON)", new View.OnClickListener() {
                                    @Override
                                    public void onClick(View v) {
                                        try {
                                            Intent i = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
                                            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                                            getContext().startActivity(i);
                                        } catch (Exception ignored) {
                                        }
                                        hide();
                                    }
                                });
                            }
                        }
                    }
                }
            };
            main.postDelayed(accessBindRetryTask, 500L);
        }

        @Override
        public void onHide() {
            Log.d(TAG, "onHide (keepSpeaking=" + keepSpeakingOnHide + ", pausedForListen=" + pausedForListen + ")");
            sessionVisible = false;
            resumeIfPaused();
            resetConversation();
            cancelAutoHide();
            cancelTtsSafety();
            cancelRetryListen();
            cancelAccessBindRetry();
            stopListening();
            if (!keepSpeakingOnHide) {
                stopTts();
            }
            abandonAudioFocus();
            if (orbView != null) orbView.setMode(STATE_IDLE);
            if (waveView != null) waveView.setActive(false);
            super.onHide();
        }

        @Override
        public void onDestroy() {
            sessionVisible = false;
            resumeIfPaused();
            cancelAutoHide();
            cancelTtsSafety();
            cancelRetryListen();
            cancelAccessBindRetry();
            stopListening();
            try {
                if (tts != null) {
                    tts.stop();
                    tts.shutdown();
                    tts = null;
                }
            } catch (Exception ignored) {
            }
            ttsReady = false;
            abandonAudioFocus();
            super.onDestroy();
        }

        private void onOrbTapped() {
            cancelAutoHide();
            cancelRetryListen();
            if (uiState == STATE_LISTENING) {
                stopListening();
                resumeIfPaused();
                setUiState(STATE_IDLE, "Mic tap karo ya bolo...", "Paused");
                scheduleAutoHide(6500);
            } else {
                stopTts();
                startListening();
            }
        }

        private void setUiState(final int state, final String text, final String status) {
            main.post(new Runnable() {
                @Override
                public void run() {
                    uiState = state;
                    if (mainText != null && text != null) mainText.setText(text);
                    if (statusLabel != null && status != null) statusLabel.setText("  •  " + status);
                    if (orbView != null) orbView.setMode(state);
                    if (waveView != null) waveView.setActive(state == STATE_LISTENING || state == STATE_SPEAKING);
                    if (micBtn != null) {
                        GradientDrawable bg = new GradientDrawable();
                        bg.setShape(GradientDrawable.OVAL);
                        bg.setColor(Color.parseColor(state == STATE_LISTENING ? "#FF3B7F" : "#292045"));
                        micBtn.setBackground(bg);
                        micBtn.setText(state == STATE_LISTENING ? "⏹" : "🎤");
                    }
                }
            });
        }

        /* ---------------- Audio Focus ---------------- */

        private void requestAudioFocus() {
            if (audioManager == null) return;
            try {
                if (Build.VERSION.SDK_INT >= 26) {
                    AudioAttributes attrs = new AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_ASSISTANT)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                            .build();
                    focusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                            .setAudioAttributes(attrs)
                            .build();
                    audioManager.requestAudioFocus(focusRequest);
                } else {
                    audioManager.requestAudioFocus(null, AudioManager.STREAM_MUSIC,
                            AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK);
                }
            } catch (Exception ignored) {
            }
        }

        private void abandonAudioFocus() {
            if (audioManager == null) return;
            try {
                if (Build.VERSION.SDK_INT >= 26 && focusRequest != null) {
                    audioManager.abandonAudioFocusRequest(focusRequest);
                } else {
                    audioManager.abandonAudioFocus(null);
                }
            } catch (Exception ignored) {
            }
        }

        /* ---------------- Native TextToSpeech ---------------- */

        private void initTts() {
            try {
                tts = new TextToSpeech(getContext().getApplicationContext(), new TextToSpeech.OnInitListener() {
                    @Override
                    public void onInit(int status) {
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
                            JarvisPhonePlugin.configureTtsVoice(tts, ttsLang);
                            tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                                @Override
                                public void onStart(String utteranceId) {
                                    cancelTtsSafety();
                                }

                                @Override
                                public void onDone(final String utteranceId) {
                                    handleUtteranceDone(utteranceId);
                                }

                                @Override
                                public void onError(final String utteranceId) {
                                    handleUtteranceDone(utteranceId);
                                }

                                @Override
                                public void onStop(final String utteranceId, boolean interrupted) {
                                    if (!interrupted) handleUtteranceDone(utteranceId);
                                }
                            });
                            if (pendingSpeak != null && sessionVisible) {
                                String t = pendingSpeak;
                                Runnable cb = pendingAfterSpeak;
                                pendingSpeak = null;
                                pendingAfterSpeak = null;
                                speakAndThen(t, cb);
                            }
                        } else {
                            ttsReady = false;
                            if (pendingAfterSpeak != null && sessionVisible) {
                                Runnable cb = pendingAfterSpeak;
                                pendingSpeak = null;
                                pendingAfterSpeak = null;
                                main.post(cb);
                            }
                        }
                    }
                });
            } catch (Exception ignored) {
                ttsReady = false;
            }
        }

        private void handleUtteranceDone(final String utteranceId) {
            cancelTtsSafety();
            main.post(new Runnable() {
                @Override
                public void run() {
                    Runnable cb = afterSpeakMap.remove(utteranceId);
                    if (cb != null && sessionVisible) {
                        cb.run();
                    }
                }
            });
        }

        private void speakAndThen(final String text, final Runnable after) {
            cancelTtsSafety();
            final String clean = JarvisPhonePlugin.cleanForSpeech(text);
            if (clean.isEmpty()) {
                if (after != null) main.post(after);
                return;
            }
            if (!ttsReady || tts == null) {
                pendingSpeak = clean;
                pendingAfterSpeak = after;
                // Safety timer: agar TTS engine 2.5 sec me init na ho to phir bhi sunna shuru kar do
                ttsSafetyTask = new Runnable() {
                    @Override
                    public void run() {
                        if (pendingAfterSpeak != null && sessionVisible) {
                            Runnable cb = pendingAfterSpeak;
                            pendingSpeak = null;
                            pendingAfterSpeak = null;
                            cb.run();
                        }
                    }
                };
                main.postDelayed(ttsSafetyTask, 2500);
                return;
            }

            final String uid = "popup_" + uttIdGen.incrementAndGet();
            if (after != null) {
                afterSpeakMap.put(uid, after);
            }
            try {
                JarvisPhonePlugin.configureTtsVoice(tts, ttsLang);
                tts.setPitch(1.12f);
                tts.setSpeechRate(1.02f);
                if (Build.VERSION.SDK_INT >= 21) {
                    Bundle params = new Bundle();
                    params.putInt(TextToSpeech.Engine.KEY_PARAM_STREAM, AudioManager.STREAM_MUSIC);
                    params.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, 1.0f);
                    tts.speak(clean, TextToSpeech.QUEUE_FLUSH, params, uid);
                } else {
                    HashMap<String, String> params = new HashMap<String, String>();
                    params.put(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, uid);
                    params.put(TextToSpeech.Engine.KEY_PARAM_STREAM, String.valueOf(AudioManager.STREAM_MUSIC));
                    tts.speak(clean, TextToSpeech.QUEUE_FLUSH, params);
                }
                // Fallback timer in case OEM TTS never fires onDone
                int estMs = Math.max(2800, Math.min(9000, clean.length() * 95 + 1800));
                ttsSafetyTask = new Runnable() {
                    @Override
                    public void run() {
                        Runnable cb = afterSpeakMap.remove(uid);
                        if (cb != null && sessionVisible) cb.run();
                    }
                };
                main.postDelayed(ttsSafetyTask, estMs);
            } catch (Exception e) {
                afterSpeakMap.remove(uid);
                if (after != null) main.post(after);
            }
        }

        private void stopTts() {
            pendingSpeak = null;
            pendingAfterSpeak = null;
            afterSpeakMap.clear();
            try {
                if (tts != null) tts.stop();
            } catch (Exception ignored) {
            }
        }

        private void cancelTtsSafety() {
            if (ttsSafetyTask != null) {
                main.removeCallbacks(ttsSafetyTask);
                ttsSafetyTask = null;
            }
        }

        /* ---------------- SpeechRecognizer (Ranked multi-engine inline recognizer) ---------------- */

        private void addUniqueTarget(List<RecognizerTarget> list, ComponentName cn, boolean onDevice) {
            if (!onDevice && cn == null) return;
            for (RecognizerTarget t : list) {
                if (t.onDevice && onDevice) return;
                if (!t.onDevice && !onDevice && cn.equals(t.component)) return;
            }
            list.add(new RecognizerTarget(cn, onDevice));
        }

        private List<RecognizerTarget> buildRecognizerTargets() {
            List<RecognizerTarget> out = new ArrayList<RecognizerTarget>();
            if (workingTarget != null) {
                addUniqueTarget(out, workingTarget.component, workingTarget.onDevice);
            }

            Context appCtx = getContext().getApplicationContext();
            List<ComponentName> tier1GoogleApp = new ArrayList<ComponentName>();
            List<ComponentName> tier2GoogleTtsOnline = new ArrayList<ComponentName>();
            List<ComponentName> tier3OtherOnline = new ArrayList<ComponentName>();
            List<ComponentName> tier5OnDeviceServices = new ArrayList<ComponentName>();

            try {
                PackageManager pm = appCtx.getPackageManager();
                String myPkg = appCtx.getPackageName();
                List<ResolveInfo> list = pm.queryIntentServices(
                        new Intent(RecognitionService.SERVICE_INTERFACE), 0);
                if (list != null) {
                    for (ResolveInfo ri : list) {
                        if (ri == null || ri.serviceInfo == null) continue;
                        if (!ri.serviceInfo.exported) continue;
                        String pkg = ri.serviceInfo.packageName;
                        String cls = ri.serviceInfo.name;
                        if (pkg == null || cls == null || myPkg.equals(pkg)) continue; // Apni stub service skip karo

                        ComponentName cn = new ComponentName(pkg, cls);
                        String lowCls = cls.toLowerCase(Locale.ROOT);
                        boolean looksOnDevice = lowCls.contains("ondevice")
                                || lowCls.contains("offline")
                                || lowCls.contains("aiai")
                                || "com.google.android.as".equals(pkg);

                        if ("com.google.android.googlequicksearchbox".equals(pkg) && !looksOnDevice) {
                            tier1GoogleApp.add(cn);
                        } else if ("com.google.android.tts".equals(pkg) && !looksOnDevice) {
                            tier2GoogleTtsOnline.add(cn);
                        } else if (!looksOnDevice) {
                            tier3OtherOnline.add(cn);
                        } else {
                            tier5OnDeviceServices.add(cn);
                        }
                    }
                }
            } catch (Exception ignored) {
            }

            // Step 5: Prefer on-device offline speech recognition when available (API 31+),
            // with seamless fallback to Google App / Speech Services if offline pack is unavailable.
            if (Build.VERSION.SDK_INT >= 31) {
                try {
                    if (SpeechRecognizer.isOnDeviceRecognitionAvailable(appCtx)) {
                        addUniqueTarget(out, null, true);
                    }
                } catch (Exception ignored) {
                }
            }
            // Tier 1: Google App recognizer
            for (ComponentName cn : tier1GoogleApp) addUniqueTarget(out, cn, false);
            // Tier 2: Speech Services by Google
            for (ComponentName cn : tier2GoogleTtsOnline) addUniqueTarget(out, cn, false);
            // Explicit known Google Speech Services component if package is installed
            try {
                ComponentName knownGoogleTts = new ComponentName(
                        "com.google.android.tts",
                        "com.google.android.apps.speech.tts.googletts.service.GoogleTTSRecognitionService");
                if (appCtx.getPackageManager().getServiceInfo(knownGoogleTts, 0) != null) {
                    addUniqueTarget(out, knownGoogleTts, false);
                }
            } catch (Exception ignored) {
            }
            // Tier 3: Any other exported OEM recognizer
            for (ComponentName cn : tier3OtherOnline) addUniqueTarget(out, cn, false);
            // Tier 4: Remaining on-device / Android System Intelligence services
            for (ComponentName cn : tier5OnDeviceServices) addUniqueTarget(out, cn, false);

            return out;
        }

        /** Step 5: Prefer en-IN first, then hi-IN fallback, then en-US. */
        private String pickLangForStep(int step, boolean onDevice) {
            if (step == 0) {
                return "en-IN";
            }
            if (step == 1) {
                return "hi-IN";
            }
            return "en-US";
        }

        private void startListening() {
            if (!sessionVisible) return;
            cancelAutoHide();
            cancelRetryListen();

            // Check RECORD_AUDIO runtime permission first
            if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.RECORD_AUDIO)
                    != PackageManager.PERMISSION_GRANTED) {
                resumeIfPaused();
                setUiState(STATE_IDLE, "Mic permission chahiye " + callMe, "Permission required");
                showActionButton("🎤 Allow Mic Permission", new View.OnClickListener() {
                    @Override
                    public void onClick(View v) {
                        openPermissionRequest();
                    }
                });
                speakAndThen("Mic permission chahiye " + callMe + ", allow button dabao", null);
                scheduleAutoHide(10000);
                return;
            }

            if (actionHintBtn != null) actionHintBtn.setVisibility(View.GONE);
            // Agar abhi tak koi background music baj raha ho (buffering ke baad start hua ho), to sunne se pehle pause karo
            pauseMusicForListening();
            // TTS audio focus release karo taaki Bluetooth / phone mic bina conflict ke khul sake
            abandonAudioFocus();

            activeTargets.clear();
            activeTargets.addAll(buildRecognizerTargets());
            targetIndex = 0;
            langStep = 0;

            if (activeTargets.isEmpty()) {
                resumeIfPaused();
                setUiState(STATE_IDLE, "Google Speech app nahi mila — Voice Dialog use karo", "No engine");
                showActionButton("🎤 Voice Dialog se bolo", new View.OnClickListener() {
                    @Override
                    public void onClick(View v) {
                        openVoiceDialogFallback();
                    }
                });
                scheduleAutoHide(8000);
                return;
            }

            startListeningWithCurrentTarget();
        }

        private void startListeningWithCurrentTarget() {
            if (!sessionVisible) return;
            stopListening();
            cancelRetryListen();

            if (targetIndex >= activeTargets.size()) {
                resumeIfPaused();
                setUiState(STATE_IDLE, "Mic start nahi hua — Voice Dialog dabao", "Tap fallback");
                showActionButton("🎤 Voice Dialog se bolo", new View.OnClickListener() {
                    @Override
                    public void onClick(View v) {
                        openVoiceDialogFallback();
                    }
                });
                scheduleAutoHide(8500);
                return;
            }

            final RecognizerTarget target = activeTargets.get(targetIndex);
            final String useLang = pickLangForStep(langStep, target.onDevice);
            readyConfirmed = false;
            Log.d(TAG, "STT start target[" + targetIndex + "]="
                    + (target.onDevice ? "onDevice" : String.valueOf(target.component))
                    + " lang=" + useLang);

            try {
                Context appCtx = getContext().getApplicationContext();
                if (target.onDevice && Build.VERSION.SDK_INT >= 31) {
                    recognizer = SpeechRecognizer.createOnDeviceSpeechRecognizer(appCtx);
                } else if (target.component != null) {
                    recognizer = SpeechRecognizer.createSpeechRecognizer(appCtx, target.component);
                } else {
                    recognizer = SpeechRecognizer.createSpeechRecognizer(appCtx);
                }

                recognizer.setRecognitionListener(new RecognitionListener() {
                    @Override
                    public void onReadyForSpeech(Bundle params) {
                        readyConfirmed = true;
                        workingTarget = target;
                        setUiState(STATE_LISTENING, "Boliye " + callMe + "...", "Sun rahi hoon...");
                    }

                    @Override
                    public void onBeginningOfSpeech() {
                        readyConfirmed = true;
                        workingTarget = target;
                        cancelAutoHide();
                    }

                    @Override
                    public void onRmsChanged(float rmsdB) {
                        float norm = Math.max(0f, Math.min(1f, (rmsdB + 2f) / 12f));
                        if (orbView != null) orbView.setLevel(norm);
                        if (waveView != null) waveView.setLevel(norm);
                    }

                    @Override
                    public void onBufferReceived(byte[] buffer) {}

                    @Override
                    public void onEndOfSpeech() {
                        setUiState(STATE_WORKING, mainText != null ? mainText.getText().toString() : "Samajh rahi hoon...", "Processing...");
                    }

                    @Override
                    public void onError(int error) {
                        stopListening();
                        Log.d(TAG, "STT onError=" + error + " targetIdx=" + targetIndex + " langStep=" + langStep);
                        if (!sessionVisible) {
                            resumeIfPaused();
                            return;
                        }

                        if (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) {
                            resumeIfPaused();
                            setUiState(STATE_IDLE, "Kuch suna nahi — mic tap karke bolo", "Tap to speak");
                            scheduleAutoHide(7000);
                            return;
                        }
                        if (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
                            resumeIfPaused();
                            setUiState(STATE_IDLE, "Mic permission allow karo", "Permission");
                            showActionButton("🎤 Allow Mic Permission", new View.OnClickListener() {
                                @Override
                                public void onClick(View v) {
                                    openPermissionRequest();
                                }
                            });
                            scheduleAutoHide(9000);
                            return;
                        }

                        // Language unsupported (12) / unavailable (13) -> en-IN -> hi-IN -> en-US
                        if ((error == 12 || error == 13) && langStep < 2) {
                            langStep++;
                            retryListenTask = new Runnable() {
                                @Override
                                public void run() {
                                    if (sessionVisible) startListeningWithCurrentTarget();
                                }
                            };
                            main.postDelayed(retryListenTask, 120);
                            return;
                        }

                        // Agar engine fail hua (client/audio/server/busy/disconnected/lang/network),
                        // to agla recognizer candidate automatically try karo!
                        if (workingTarget == target) {
                            workingTarget = null;
                        }
                        if (targetIndex + 1 < activeTargets.size()) {
                            targetIndex++;
                            langStep = 0;
                            retryListenTask = new Runnable() {
                                @Override
                                public void run() {
                                    if (sessionVisible) startListeningWithCurrentTarget();
                                }
                            };
                            main.postDelayed(retryListenTask, 150);
                            return;
                        }

                        // Sab engines fail ho gaye -> music resume karo + exact Hinglish reason + 1-tap Voice Dialog fallback
                        resumeIfPaused();
                        if (error == SpeechRecognizer.ERROR_NETWORK || error == SpeechRecognizer.ERROR_NETWORK_TIMEOUT) {
                            setUiState(STATE_IDLE, "Voice recognition ke liye internet chahiye", "No internet");
                        } else {
                            String exactErr = describeSttError(error);
                            setUiState(STATE_IDLE, exactErr + " — neeche Voice Dialog dabao", "Mic issue");
                            showActionButton("🎤 Voice Dialog se bolo", new View.OnClickListener() {
                                @Override
                                public void onClick(View v) {
                                    openVoiceDialogFallback();
                                }
                            });
                        }
                        scheduleAutoHide(8500);
                    }

                    @Override
                    public void onResults(Bundle results) {
                        stopListening();
                        if (!sessionVisible) {
                            resumeIfPaused();
                            return;
                        }
                        workingTarget = target;
                        ArrayList<String> matches = results != null
                                ? results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                                : null;
                        float[] scores = results != null
                                ? results.getFloatArray(SpeechRecognizer.CONFIDENCE_SCORES)
                                : null;
                        if (matches == null || matches.isEmpty() || TextUtils.isEmpty(matches.get(0))) {
                            resumeIfPaused();
                            setUiState(STATE_IDLE, "Kuch suna nahi — mic tap karo", "Tap to speak");
                            scheduleAutoHide(6500);
                            return;
                        }
                        float topConf = (scores != null && scores.length > 0) ? scores[0] : -1f;
                        Log.d(TAG, "STT onResults: matches=" + matches + " topConf=" + topConf
                                + " scoresLen=" + (scores == null ? 0 : scores.length));
                        String best = matches.get(0).trim();
                        handleVoiceCommand(best, matches, scores, false);
                    }

                    @Override
                    public void onPartialResults(Bundle partialResults) {
                        ArrayList<String> partial = partialResults != null
                                ? partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                                : null;
                        if (partial != null && !partial.isEmpty() && !TextUtils.isEmpty(partial.get(0))) {
                            final String txt = partial.get(0).trim();
                            main.post(new Runnable() {
                                @Override
                                public void run() {
                                    if (mainText != null) mainText.setText("“" + txt + "”");
                                }
                            });
                        }
                    }

                    @Override
                    public void onEvent(int eventType, Bundle params) {}
                });

                Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, useLang);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, useLang);
                if (target.onDevice && Build.VERSION.SDK_INT >= 23) {
                    i.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);
                }
                i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
                i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
                i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, appCtx.getPackageName());
                i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS, 1200L);
                i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 2200L);
                i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 1800L);

                setUiState(STATE_LISTENING, "Boliye " + callMe + "...", "Sun rahi hoon...");
                recognizer.startListening(i);
            } catch (Exception e) {
                stopListening();
                Log.d(TAG, "STT startListening exception: " + e.getMessage());
                if (workingTarget == target) workingTarget = null;
                if (targetIndex + 1 < activeTargets.size()) {
                    targetIndex++;
                    langStep = 0;
                    retryListenTask = new Runnable() {
                        @Override
                        public void run() {
                            if (sessionVisible) startListeningWithCurrentTarget();
                        }
                    };
                    main.postDelayed(retryListenTask, 150);
                } else {
                    resumeIfPaused();
                    setUiState(STATE_IDLE, "Mic start nahi hua — neeche button dabao", "Error");
                    showActionButton("🎤 Voice Dialog se bolo", new View.OnClickListener() {
                        @Override
                        public void onClick(View v) {
                            openVoiceDialogFallback();
                        }
                    });
                    scheduleAutoHide(7500);
                }
            }
        }

        private void cancelRetryListen() {
            if (retryListenTask != null) {
                main.removeCallbacks(retryListenTask);
                retryListenTask = null;
            }
        }

        private void stopListening() {
            try {
                if (recognizer != null) {
                    recognizer.cancel();
                    recognizer.destroy();
                    recognizer = null;
                }
            } catch (Exception ignored) {
                recognizer = null;
            }
        }

        private void showActionButton(final String label, final View.OnClickListener click) {
            main.post(new Runnable() {
                @Override
                public void run() {
                    if (actionHintBtn != null) {
                        actionHintBtn.setText(label);
                        actionHintBtn.setOnClickListener(click);
                        actionHintBtn.setVisibility(View.VISIBLE);
                    }
                }
            });
        }

        private void scheduleAutoHide(long delayMs) {
            cancelAutoHide();
            autoHideTask = new Runnable() {
                @Override
                public void run() {
                    if (sessionVisible && uiState != STATE_LISTENING) {
                        hide();
                    }
                }
            };
            main.postDelayed(autoHideTask, delayMs);
        }

        private void cancelAutoHide() {
            if (autoHideTask != null) {
                main.removeCallbacks(autoHideTask);
                autoHideTask = null;
            }
        }

        /* ---------------- Voice Command Engine (Hindi + Hinglish + English) ---------------- */

        private void handleVoiceCommand(String spokenRaw, List<String> allMatches) {
            handleVoiceCommand(spokenRaw, allMatches, (float[]) null, false);
        }

        private void handleVoiceCommand(String spokenRaw, List<String> allMatches, float topConfidence, boolean confirmedAlready) {
            float[] arr = topConfidence >= 0f ? new float[]{topConfidence} : null;
            handleVoiceCommand(spokenRaw, allMatches, arr, confirmedAlready);
        }

        private void handleVoiceCommand(String spokenRaw, List<String> allMatches, float[] allScores, boolean confirmedAlready) {
            float topConfidence = (allScores != null && allScores.length > 0) ? allScores[0] : -1f;
            // Convert Devanagari (e.g. "इंस्टा ओपन करो") to Roman Hinglish ("insta open karo")
            String roman = JarvisPhonePlugin.devaToRoman(spokenRaw);
            String low = normalizeSpeech(roman);

            // Build normalized list of all STT n-best alternatives so phonetic/command matches work reliably
            List<String> rawCandidates = new ArrayList<String>();
            if (allMatches != null && !allMatches.isEmpty()) {
                for (String m : allMatches) {
                    if (m != null && !m.trim().isEmpty()) {
                        rawCandidates.add(m.trim());
                    }
                }
            }
            if (rawCandidates.isEmpty() && spokenRaw != null && !spokenRaw.trim().isEmpty()) {
                rawCandidates.add(spokenRaw.trim());
            }

            List<String> normMatches = new ArrayList<String>();
            if (!low.isEmpty()) normMatches.add(low);
            for (String m : rawCandidates) {
                String nm = normalizeSpeech(JarvisPhonePlugin.devaToRoman(m));
                if (!nm.isEmpty() && !normMatches.contains(nm)) {
                    normMatches.add(nm);
                }
            }

            Log.d(TAG, "handleVoiceCommand: raw='" + spokenRaw + "' low='" + low
                    + "' convState=" + convState + " conf=" + topConfidence + " confirmed=" + confirmedAlready);
            setUiState(STATE_WORKING, "“" + spokenRaw + "”", "Working...");

            // 0. Step 5 on-device correction management & learning commands
            //    ("galtiyan batao", "galtiyan hatao", "nahi, maine <X> bola tha")
            if (MiniFixes.isListFixesCommand(low)) {
                resetConversation();
                replyAndStay(fixesMem().formatListHinglish(callMe));
                return;
            }
            if (MiniFixes.isClearFixesCommand(low)) {
                resetConversation();
                fixesMem().clear(getContext());
                replyAndStay("Theek hai " + callMe + ", saari saved galtiyan hata di hain.");
                return;
            }
            String userCorrectedText = MiniFixes.parseCorrectionUtterance(spokenRaw);
            if (userCorrectedText == null) {
                userCorrectedText = MiniFixes.parseCorrectionUtterance(low);
            }
            if (userCorrectedText != null && !userCorrectedText.isEmpty()) {
                handleUserCorrectionStatement(userCorrectedText);
                return;
            }

            // 1. Dismiss / Bye / Cancel (always exits any multi-turn flow too)
            if (low.matches("^(bye|band karo|band kar|close|cancel|chhodo|chodo|rehne do|rahne do|kuch nahi|nothing|exit|hato|niklo).*")) {
                resetConversation();
                resumeIfPaused();
                replyAndDismiss("Theek hai " + callMe + ", phir milte hain");
                return;
            }

            // 1A. Low-confidence or first-time stored-fix confirmation ("Kya aapne '<best guess>' bola? Haan ya nahi")
            if (convState == CONV_CONFIRM_HEARD) {
                String savedRaw = pendingConfirmRaw;
                List<String> savedMatches = pendingConfirmMatches;
                String savedFixKey = pendingConfirmFixKey;
                int savedPrevState = pendingConfirmPrevState;
                JarvisPhonePlugin.MusicApp savedMusicApp = pendingMusicApp;
                resetConversation();
                if (low.matches("^(haan|han|haa|ha|yes|yep|ok|okay|sahi|theek|thik)\\b.*") && savedRaw != null) {
                    if (savedFixKey != null && !savedFixKey.isEmpty()) {
                        fixesMem().markConfirmed(getContext(), savedFixKey);
                    }
                    if (savedPrevState == CONV_ASK_MUSIC_SONG && savedMusicApp != null) {
                        convState = CONV_ASK_MUSIC_SONG;
                        pendingMusicApp = savedMusicApp;
                    }
                    handleVoiceCommand(savedRaw, savedMatches, (float[]) null, true);
                    return;
                }
                if (low.matches("^(nahi|nahin|nhi|no|nope|galat)\\b.*")) {
                    replyAndListenAgain("Phir se bolo " + callMe);
                    return;
                }
                // User ne seedha naya command bola -> neeche normal flow me chalega
            }

            // 1A2. Close-intent disambiguation ("Gaana chalau ya search karun?")
            if (convState == CONV_DISAMBIGUATE) {
                String savedQ = pendingDisambigQuery;
                String savedOptA = pendingDisambigOptionA;
                String savedOptB = pendingDisambigOptionB;
                MiniNlu.IntentType savedTypeA = pendingDisambigTypeA;
                MiniNlu.IntentType savedTypeB = pendingDisambigTypeB;
                resetConversation();
                if (low.matches("^(nahi|nahin|nhi|no|nope|cancel|rehne|rahne)\\b.*")) {
                    resumeIfPaused();
                    replyAndDismiss("Theek hai " + callMe);
                    return;
                }
                boolean pickSong = low.matches(".*\\b(gaana|gana|song|music|chalao|chala|play|baja|sunao)\\b.*");
                boolean pickSearch = low.matches(".*\\b(search|sarch|serch|khojo|dhundo|google)\\b.*");
                boolean pickFirst = low.matches(".*\\b(pehla|pehle|first|1|one)\\b.*");
                boolean pickSecond = low.matches(".*\\b(dusra|doosra|second|2|two)\\b.*");

                if (pickSong && !pickSearch) {
                    String q = (savedQ != null && !savedQ.isEmpty()) ? savedQ : savedOptA;
                    if (q != null && !q.isEmpty()) {
                        handleVoiceCommand("gaana chalao " + q, null, (float[]) null, true);
                        return;
                    }
                }
                if (pickSearch && !pickSong) {
                    String q = (savedQ != null && !savedQ.isEmpty()) ? savedQ : savedOptB;
                    if (q != null && !q.isEmpty()) {
                        executeDisambiguatedSearch(q);
                        return;
                    }
                }
                if (pickFirst && savedOptA != null && !savedOptA.isEmpty()) {
                    if (savedTypeA == MiniNlu.IntentType.PLAY_SONG && savedQ != null && !savedQ.isEmpty()) {
                        handleVoiceCommand("gaana chalao " + savedQ, null, (float[]) null, true);
                    } else if (savedTypeA == MiniNlu.IntentType.SEARCH_IN_APP && savedQ != null && !savedQ.isEmpty()) {
                        executeDisambiguatedSearch(savedQ);
                    } else {
                        handleVoiceCommand(savedOptA, null, (float[]) null, true);
                    }
                    return;
                }
                if (pickSecond && savedOptB != null && !savedOptB.isEmpty()) {
                    if (savedTypeB == MiniNlu.IntentType.PLAY_SONG && savedQ != null && !savedQ.isEmpty()) {
                        handleVoiceCommand("gaana chalao " + savedQ, null, (float[]) null, true);
                    } else if (savedTypeB == MiniNlu.IntentType.SEARCH_IN_APP && savedQ != null && !savedQ.isEmpty()) {
                        executeDisambiguatedSearch(savedQ);
                    } else {
                        handleVoiceCommand(savedOptB, null, (float[]) null, true);
                    }
                    return;
                }
                // User spoke a fresh command -> fall through cleanly
            }

            // 1B. Multi-turn Music Assistant: Waiting for which music app
            if (convState == CONV_ASK_MUSIC_APP) {
                handleMusicAppSelectionReply(low, normMatches);
                return;
            }

            // 1C. Multi-turn Music Assistant: Waiting for which song / singer / mood
            if (convState == CONV_ASK_MUSIC_SONG) {
                if (!confirmedAlready) {
                    fixesMem().recordLastHeard(getContext(), spokenRaw);
                    MiniFixes.ApplyResult songFix = fixesMem().apply(spokenRaw);
                    if (songFix.changed) {
                        if (songFix.needsConfirmation) {
                            askConfirmHeard(songFix.fixed, allMatches, songFix.matchedKey, CONV_ASK_MUSIC_SONG);
                            return;
                        }
                        spokenRaw = songFix.fixed;
                        low = normalizeSpeech(songFix.fixed);
                    }
                }
                handleMusicSongSelectionReply(low, spokenRaw);
                return;
            }

            // 1D. "Aur kuch karna hai?" ke baad: nahi/bas = band, warna naya command normal chalega
            if (convState == CONV_ASK_NEXT) {
                resetConversation();
                if (low.isEmpty() || low.matches("^(nahi|nahin|nhi|no|nope|bas|bas\\s*itna|thanks?|thank\\s*you|shukriya|dhanyawad|ho\\s*gaya|theek\\s*hai|ok|okay)\\b.*")) {
                    resumeIfPaused();
                    replyAndDismiss("Theek hai " + callMe + ", jab chahiye bula lena");
                    return;
                }
                // Agar naya command music ko rokne ya naya gaana chalane ka hai to purana gaana resume mat karo
                if (isMediaStopOrReplaceCommand(low)) {
                    pausedForListen = false;
                } else {
                    resumeIfPaused();
                }
            }

            // 1E. Instagram message: "Kisko message karna hai?"
            if (convState == CONV_ASK_DM_TARGET) {
                if (low.matches("^(nahi|nahin|nhi|no|koi\\s*nahi|kisi\\s*ko\\s*nahi)\\b.*")) {
                    resetConversation();
                    resumeIfPaused();
                    replyAndDismiss("Theek hai " + callMe);
                    return;
                }
                if (!tryDirectDm(low)) {
                    String nm = cleanDmName(low);
                    if (nm.isEmpty()) {
                        replyAndListenAgain("Kisko message karna hai " + callMe + "? Naam bolo");
                    } else {
                        startDmFlow(nm, null);
                    }
                }
                return;
            }

            // 1F. Instagram message: "Kya likhna hai?"
            if (convState == CONV_ASK_DM_TEXT) {
                String txt = cleanDmText(spokenRaw);
                if (txt.isEmpty()) {
                    replyAndListenAgain("Kya likhna hai " + callMe + "?");
                } else {
                    confirmDm(pendingDmName, txt);
                }
                return;
            }

            // 1F2. Bhejne se pehle confirm (Instagram ya WhatsApp)
            if (convState == CONV_CONFIRM_DM) {
                final String nm = pendingDmName;
                final String tx = pendingDmText;
                final String plat = pendingDmPlatform;
                if (low.matches("^(haan|han|haa|ha|yes|yep|ok|okay|theek|thik|sahi|bhej|bhejo|bhej\\s*do|kar\\s*do|karo|send)\\b.*")) {
                    if ("whatsapp".equals(plat)) {
                        executeWhatsAppDm(nm, tx);
                    } else {
                        executeInstagramDm(nm, tx);
                    }
                } else if (low.matches("^(nahi|nahin|nhi|no|nope|ruko|cancel|mat)\\b.*")) {
                    resetConversation();
                    resumeIfPaused();
                    replyAndDismiss("Theek hai " + callMe + ", message nahi bheja");
                } else {
                    replyAndListenAgain("Bhej doon? Haan ya nahi bolo");
                }
                return;
            }

            // 1F3. Samajh na aaya -> "Google par search karun?"
            if (convState == CONV_CONFIRM_SEARCH) {
                final String q = pendingSearch;
                resetConversation();
                if (low.matches("^(haan|han|haa|ha|yes|yep|ok|okay|kar\\s*do|karo|theek|thik|search)\\b.*") && q != null) {
                    ctxMem().recordSearch(getContext(), "com.android.chrome", q, true);
                    replyAndRun("Google par search kar rahi hoon", new Runnable() {
                        @Override
                        public void run() {
                            try {
                                Intent i = new Intent(Intent.ACTION_VIEW,
                                        Uri.parse("https://www.google.com/search?q=" + URLEncoder.encode(q, "UTF-8")));
                                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                                getContext().startActivity(i);
                            } catch (Exception ignored) {
                            }
                            hide();
                        }
                    });
                    return;
                }
                if (low.matches("^(nahi|nahin|nhi|no|nope|rehne|rahne|cancel)\\b.*")) {
                    resumeIfPaused();
                    replyAndDismiss("Theek hai " + callMe);
                    return;
                }
                // Kuch aur bola = naya command, neeche normal flow chalega
            }

            // 1F4. Options sunne ke baad: "pehla" / "dusra" / "teesra" / "chautha" / "last wala"
            if (convState == CONV_PICK_RESULT) {
                resetConversation();
                int pi = ordinalIndex(low);
                if (pi == -1) {
                    MiniNlu.Intent pickNlu = MiniNlu.classify(low);
                    if (pickNlu.type == MiniNlu.IntentType.PLAY_VISIBLE_ITEM) {
                        pi = resolveVisibleItemIndex(pickNlu.slot("position"));
                    }
                }
                if (pi != -1) {
                    Log.d(TAG, "CONV_PICK_RESULT matched idx=" + pi + " from raw='" + low + "'");
                    pickMedia(pi);
                    return;
                }
                if (low.matches("^(nahi|nahin|nhi|no|cancel|rehne|rahne)\\b.*")) {
                    resumeIfPaused();
                    replyAndDismiss("Theek hai " + callMe);
                    return;
                }
                // Kuch aur bola = naya command, neeche normal flow chalega
            }

            // 1F5. "Screen padho" / "buttons batao" ke baad: "pehla" / "dusra" / "teesra dabao"
            if (convState == CONV_PICK_SCREEN_ITEM) {
                resetConversation();
                final int si = ordinalIndex(low);
                if (si != -1) {
                    if (!AccessState.isConnected(getContext())) {
                        askAccessibility("Button dabane ke liye Accessibility on karo");
                        return;
                    }
                    runAccessibilityActionAndFollowUp("Daba rahi hoon", new Runnable() {
                        @Override
                        public void run() {
                            JarvisAccessibilityService s = JarvisAccessibilityService.instance;
                            boolean ok = s != null && s.clickScreenItem(si);
                            notifyFollowUp(ok ? "Daba diya." : "Wo button screen par nahi mila.");
                        }
                    });
                    return;
                }
                if (low.matches("^(nahi|nahin|nhi|no|cancel|rehne|rahne)\\b.*")) {
                    resumeIfPaused();
                    replyAndDismiss("Theek hai " + callMe);
                    return;
                }
                // Kuch aur bola = naya command, neeche normal flow chalega
            }

            // 1F5B. Step 7: "Galat samjha?" button reply -> store (lastHeard -> spokenRaw) in mini_fixes & execute
            if (convState == CONV_CORRECTION_INPUT) {
                resetConversation();
                if (low.matches("^(nahi|nahin|nhi|no|cancel|rehne|rahne|chhodo)\\b.*")) {
                    replyAndStay("Theek hai " + callMe + ", correction cancel kar diya.");
                    return;
                }
                String prevHeard = fixesMem().getLastHeardRaw();
                String fixedVal = spokenRaw != null ? spokenRaw.trim() : "";
                if (!prevHeard.isEmpty() && !fixedVal.isEmpty()) {
                    fixesMem().learnCorrection(getContext(), prevHeard, fixedVal);
                    Log.d(TAG, "CONV_CORRECTION_INPUT saved fix: '" + prevHeard + "' -> '" + fixedVal + "'");
                }
                setWrongButtonVisible(false);
                if (!fixedVal.isEmpty()) {
                    handleVoiceCommand(fixedVal, null, (float[]) null, true);
                } else {
                    replyAndListenAgain("Dobara boliye " + callMe + ", aapne kya bola tha?");
                }
                return;
            }

            // 1F5C. Step 7: "yahan search karo ..." chip/prompt reply -> run in-app search
            if (convState == CONV_ASK_SEARCH_QUERY) {
                resetConversation();
                if (low.matches("^(nahi|nahin|nhi|no|cancel|rehne|rahne)\\b.*")) {
                    replyAndStay("Theek hai " + callMe);
                    return;
                }
                String qSearch = spokenRaw != null ? spokenRaw.trim() : "";
                if (!qSearch.isEmpty()) {
                    executeInAppSearch(qSearch);
                } else {
                    replyAndListenAgain("Kya search karna hai " + callMe + "?");
                }
                return;
            }

            // 1F5D. Step 7: "timer lagao" chip/prompt reply -> set timer
            if (convState == CONV_ASK_TIMER_DURATION) {
                resetConversation();
                if (low.matches("^(nahi|nahin|nhi|no|cancel|rehne|rahne)\\b.*")) {
                    replyAndStay("Theek hai " + callMe);
                    return;
                }
                String tInput = numWords(low);
                if (tInput.matches("^\\d+$")) {
                    tInput = tInput + " minute ka timer";
                } else if (!tInput.contains("timer")) {
                    tInput = tInput + " timer";
                }
                if (!handleTimerOrAlarm(tInput)) {
                    replyAndListenAgain("Kitne minute ka timer lagau? Jaise 5 minute bolo");
                }
                return;
            }

            // 1F5E. Step 7: "Kya bol sakta hoon?" scrollable NLU command catalog
            if (MiniNlu.isCommandHelpQuery(low)) {
                resetConversation();
                showCommandCatalog();
                return;
            }

            // 1F6. Step 6: Voice Routines ("good night routine chalao", "padhai mode", "<custom> routine chalao")
            MiniPersonalStore.Routine matchedRoutine = MiniPersonalStore.matchRoutineFromVoice(getContext(), low);
            if (matchedRoutine == null) {
                for (int ri = 0; ri < normMatches.size(); ri++) {
                    matchedRoutine = MiniPersonalStore.matchRoutineFromVoice(getContext(), normMatches.get(ri));
                    if (matchedRoutine != null) break;
                }
            }
            if (matchedRoutine != null) {
                resetConversation();
                for (MiniPersonalStore.RoutineAction ra : matchedRoutine.actions) {
                    if (ra != null && MiniPersonalStore.ACT_MUSIC_PAUSE.equals(ra.type)) {
                        pausedForListen = false;
                        break;
                    }
                }
                keepSpeakingOnHide = true;
                String routineSummary = JarvisPhonePlugin.executeRoutineStatic(getContext(), main, matchedRoutine);
                replyAndDismiss(routineSummary);
                return;
            }

            // 1G. Step 5: Apply stored corrections + score all n-best candidates with MiniNlu + check <0.6 / close intents
            boolean fixWasAutoApplied = false;
            if (!confirmedAlready) {
                fixesMem().recordLastHeard(getContext(), spokenRaw);
            }
            hideCommandCatalog();
            setWrongButtonVisible(!fixesMem().getLastHeardRaw().isEmpty());
            MiniFixes.NBestChoice bestChoice = fixesMem().selectBestCandidate(rawCandidates, allScores);
            if (bestChoice != null) {
                if (bestChoice.fixApplied != null && bestChoice.fixApplied.changed) {
                    Log.d(TAG, "MiniFixes applied: '" + bestChoice.fixApplied.original + "' -> '" + bestChoice.fixApplied.fixed
                            + "' needsConfirm=" + bestChoice.fixApplied.needsConfirmation);
                    if (!confirmedAlready && bestChoice.fixApplied.needsConfirmation) {
                        askConfirmHeard(bestChoice.fixApplied.fixed, allMatches, bestChoice.fixApplied.matchedKey, CONV_NONE);
                        return;
                    }
                    fixWasAutoApplied = true;
                    spokenRaw = bestChoice.effectiveText;
                    low = normalizeSpeech(bestChoice.effectiveText);
                    if (!normMatches.contains(low)) normMatches.add(0, low);
                } else if (bestChoice.intent != null && bestChoice.intent.type != MiniNlu.IntentType.UNKNOWN
                        && !bestChoice.effectiveText.isEmpty()) {
                    String promotedNlu = normalizeSpeech(bestChoice.effectiveText);
                    if (!promotedNlu.isEmpty() && !promotedNlu.equals(low)) {
                        Log.d(TAG, "N-best NLU promoted '" + promotedNlu + "' (score=" + bestChoice.combinedScore
                                + ") over '" + low + "'");
                        spokenRaw = bestChoice.effectiveText;
                        low = promotedNlu;
                    }
                } else {
                    // Legacy n-best promotion for non-MiniNlu commands (e.g. notes, torch, weather)
                    String promoted = pickBestNBestCandidate(normMatches);
                    if (promoted != null && !promoted.equals(low)) {
                        Log.d(TAG, "N-best legacy promoted '" + promoted + "' over '" + low + "'");
                        low = promoted;
                    }
                }

                // Low confidence (< 0.6) -> ask "Kya aapne '<best guess>' bola? Haan ya nahi" BEFORE acting
                boolean isAlwaysSafeStatus = bestChoice.intent != null && bestChoice.intent.type == MiniNlu.IntentType.STATUS;
                if (!confirmedAlready && !isAlwaysSafeStatus
                        && bestChoice.effectiveConfidence > 0f
                        && bestChoice.effectiveConfidence < MiniFixes.LOW_CONFIDENCE_THRESHOLD
                        && low.length() >= 2) {
                    String guess = !bestChoice.effectiveText.isEmpty() ? bestChoice.effectiveText : spokenRaw;
                    Log.d(TAG, "Low confidence (" + bestChoice.effectiveConfidence + " < 0.6) -> asking confirmation for '" + guess + "'");
                    askConfirmHeard(guess, allMatches, null, CONV_NONE);
                    return;
                }

                // Two close intents -> ask "Gaana chalau ya search karun?" (or Hinglish choice)
                if (!confirmedAlready && bestChoice.hasCloseAlternative && !bestChoice.disambigPrompt.isEmpty()) {
                    askDisambiguate(
                            bestChoice.disambigPrompt,
                            bestChoice.disambigQuery,
                            bestChoice.effectiveText,
                            bestChoice.closeAltText,
                            bestChoice.intent != null ? bestChoice.intent.type : MiniNlu.IntentType.PLAY_SONG,
                            bestChoice.closeAltIntent != null ? bestChoice.closeAltIntent.type : MiniNlu.IntentType.SEARCH_IN_APP
                    );
                    return;
                }
            }

            // Offline Hinglish NLU (MiniNlu) + Conversation Context (MiniContext)
            final MiniContext mc = ctxMem();
            if (JarvisAccessibilityService.lastExternalPkg != null && !JarvisAccessibilityService.lastExternalPkg.isEmpty()) {
                mc.setForegroundPackage(getContext(), JarvisAccessibilityService.lastExternalPkg);
            }
            final MiniNlu.Intent nlu = MiniNlu.classify(low);
            Log.d(TAG, "NLU classified raw='" + low + "' -> " + nlu.toString() + " " + mc.summaryForDebug());

            if (nlu.type == MiniNlu.IntentType.STATUS) {
                handleStatusDebugCommand();
                return;
            }
            if (nlu.type == MiniNlu.IntentType.RESET_CONTEXT) {
                handleResetContextCommand();
                return;
            }
            if (nlu.type == MiniNlu.IntentType.REPEAT_ACTION) {
                handleRepeatLastAction();
                return;
            }
            if (nlu.type == MiniNlu.IntentType.PLAY_SONG && "last".equals(nlu.slot("repeat"))) {
                replayLastSong(nlu.slot("app"));
                return;
            }
            if (nlu.type != MiniNlu.IntentType.UNKNOWN) {
                mc.recordIntent(getContext(), nlu.type.name());
            }
            if (nlu.type == MiniNlu.IntentType.PLAY_VISIBLE_ITEM) {
                String posSlot = nlu.slot("position");
                if ("last_ref".equals(posSlot)) {
                    handlePlayLastRefItem(low);
                    return;
                }
                int targetIdx = resolveVisibleItemIndex(posSlot);
                Log.d(TAG, "NLU PLAY_VISIBLE_ITEM: position=" + posSlot
                        + " lastPickIndex=" + mc.getLastPickedIndex() + " -> targetIdx=" + targetIdx);
                pickMedia(targetIdx);
                return;
            }
            if (nlu.type == MiniNlu.IntentType.SEARCH_IN_APP && !nlu.slot("query").isEmpty()) {
                Log.d(TAG, "NLU SEARCH_IN_APP: query='" + nlu.slot("query") + "'");
                executeInAppSearch(nlu.slot("query"));
                return;
            }
            if (nlu.type == MiniNlu.IntentType.SCROLL) {
                Log.d(TAG, "NLU SCROLL: direction=" + nlu.slot("direction"));
                executeScrollDirection(nlu.slot("direction"), low);
                return;
            }
            if (nlu.type == MiniNlu.IntentType.MEDIA_CONTROL) {
                Log.d(TAG, "NLU MEDIA_CONTROL: action=" + nlu.slot("action"));
                executeMediaControlAction(nlu.slot("action"));
                return;
            }
            if (nlu.type == MiniNlu.IntentType.SEND_MESSAGE && !nlu.slot("contact").isEmpty()) {
                String platSlot = nlu.slot("platform");
                if ("last".equals(platSlot)) {
                    pendingDmPlatform = "whatsapp".equals(mc.getLastMessagePlatform()) ? "whatsapp" : "instagram";
                } else {
                    pendingDmPlatform = "whatsapp".equals(platSlot) ? "whatsapp" : "instagram";
                }
                String dmText = nlu.slot("text");
                if ("true".equals(nlu.slot("reuse_last_text")) && dmText.isEmpty()) {
                    dmText = mc.getLastMessageText();
                    Log.d(TAG, "NLU SEND_MESSAGE reuse_last_text: contact='" + nlu.slot("contact")
                            + "' platform=" + pendingDmPlatform + " hasPrevText=" + !dmText.isEmpty());
                } else {
                    Log.d(TAG, "NLU SEND_MESSAGE: platform=" + pendingDmPlatform
                            + " contact='" + nlu.slot("contact") + "' hasText=" + !dmText.isEmpty());
                }
                startDmFlow(nlu.slot("contact"), dmText.isEmpty() ? null : dmText);
                return;
            }

            // 1H. Seedha command fallback: "Riya ko message karo" / "WhatsApp par Rahul ko hello bhej do"
            if (tryDirectDm(low)) return;

            // 2. Open full Study Game / Mini Chat explicitly
            if (low.matches(".*\\b(study\\s*game|mini\\s*chat|full\\s*app|poora\\s*app|pura\\s*app|jarvis\\s*app)\\b.*")) {
                replyAndRun("Study Game khol rahi hoon " + callMe, new Runnable() {
                    @Override
                    public void run() {
                        openFullMiniChat();
                    }
                });
                return;
            }

            // 3. Torch / Flashlight
            if (low.matches(".*\\b(torch|tourch|torcha|flashlight|flash\\s*light|flash)\\b.*")) {
                boolean turnOff = low.matches(".*\\b(off|band|bnd|bujha|stop|close)\\b.*");
                JarvisPhonePlugin.ActionResult r = JarvisPhonePlugin.setTorchStatic(getContext(), !turnOff);
                if (r.ok) {
                    replyAndDismiss(turnOff ? "Torch band kar diya " + callMe : "Torch on kar diya " + callMe);
                } else {
                    replyAndStay(r.message != null ? r.message : "Camera flash nahi mila ya kisi aur app me busy hai");
                }
                return;
            }

            // 4. Volume control (percentage + stream support + up/down/mute/max)
            if (low.matches(".*\\b(volume|volyum|awaaz|awaz|aawaz|sound)\\b.*")
                    && !low.matches(".*\\b(settings|setting)\\b.*")) {
                String volNorm = numWords(low);
                int stream = AudioManager.STREAM_MUSIC;
                if (volNorm.matches(".*\\b(ring|ringtone|ghanti)\\b.*")) stream = AudioManager.STREAM_RING;
                else if (volNorm.matches(".*\\b(call|phone\\s*call)\\b.*")) stream = AudioManager.STREAM_VOICE_CALL;
                else if (volNorm.matches(".*\\b(alarm)\\b.*")) stream = AudioManager.STREAM_ALARM;
                Matcher vm = Pattern.compile("\\b(\\d{1,3})\\s*(?:percent|%)?\\b").matcher(volNorm);
                if (vm.find()) {
                    int pct = Integer.parseInt(vm.group(1));
                    if (pct >= 0 && pct <= 100) {
                        JarvisPhonePlugin.ActionResult vr = JarvisPhonePlugin.setVolumePercentStatic(getContext(), pct, stream);
                        replyAndDismiss(vr.message != null ? vr.message + " " + callMe : "Volume set kar diya");
                        return;
                    }
                }
                String how = "up";
                String msg = "Volume badha diya " + callMe;
                if (low.matches(".*\\b(mute|silent|zero|chup|band)\\b.*")) {
                    how = "mute";
                    msg = "Volume mute kar diya";
                } else if (low.matches(".*\\b(full|max|sabse\\s*zyada|100)\\b.*")) {
                    how = "max";
                    msg = "Volume full kar diya";
                } else if (low.matches(".*\\b(kam|down|low|neeche|niche|ghata|dhima|dheema|slow)\\b.*")) {
                    how = "down";
                    msg = "Volume kam kar diya";
                }
                JarvisPhonePlugin.adjustVolumeStatic(getContext(), how);
                replyAndDismiss(msg);
                return;
            }

            // 4A. Ringer mode: silent / vibrate / ring (general) mode
            if (low.matches(".*\\b(phone\\s*silent|silent\\s*mode|silent\\s*karo|silent\\s*kar\\s*do|vibrate\\s*mode|vibrate\\s*karo|ring\\s*mode|general\\s*mode|ringer\\s*on)\\b.*")) {
                String mode = "silent";
                if (low.contains("vibrate")) mode = "vibrate";
                else if (low.contains("ring") || low.contains("general")) mode = "normal";
                JarvisPhonePlugin.ActionResult rr = JarvisPhonePlugin.setRingerModeStatic(getContext(), mode);
                replyAndDismiss(rr.message != null ? rr.message : "Mode badal diya " + callMe);
                return;
            }

            // 4B. Sleep timer: "10 minute baad gaana band karo"
            final String lowN = numWords(low);
            if (lowN.matches(".*\\d+\\s*(minute|min|mint|ghanta|ghante|hour)\\s*(baad|bad|ke\\s*baad)\\b.*\\b(band|pause|stop|bandh)\\b.*")) {
                Matcher sm = Pattern.compile("(\\d+)\\s*(minute|min|mint|ghanta|ghante|hour)").matcher(lowN);
                if (sm.find()) {
                    long ms = Long.parseLong(sm.group(1)) * (sm.group(2).startsWith("m") ? 60000L : 3600000L);
                    final Context appCtx = getContext().getApplicationContext();
                    new Handler(Looper.getMainLooper()).postDelayed(new Runnable() {
                        @Override
                        public void run() {
                            JarvisPhonePlugin.dispatchMediaStatic(appCtx, "pause");
                        }
                    }, ms);
                    replyAndDismiss(sm.group(1) + " " + sm.group(2) + " baad gaana band kar dungi " + callMe);
                    return;
                }
            }

            // 4C. Result list: "options batao" (reads first 4 non-ad titles), pehla/dusra/teesra, upar/neeche wala
            final boolean listCmd = low.matches(".*\\b(options|option|vikalp|results|result)\\s*(batao|bolo|dikhao|suna|sunao|padho)\\b.*")
                    || low.matches("^(kya\\s*kya\\s*mila|list\\s*batao|konse\\s*gaane\\s*hain|kaunse\\s*gaane\\s*hain|kaunse\\s*video\\s*hain|konse\\s*video\\s*hain|options\\s*kya\\s*hain)$");
            if (listCmd) {
                readMediaOptionsAndAsk();
                return;
            }
            if (lastMusicApp != null || !JarvisAccessibilityService.lastExternalPkg.isEmpty()) {
                int oi = ordinalIndex(low);
                boolean playOnly = low.matches("^(play|chalao|chalu|chala\\s*do|chala)(\\s*(karo|kar|kar\\s*do|do|krdo))?$");
                if (oi != -1 || (playOnly && lastMusicApp != null && lastPickIndex == -1)) {
                    if (playOnly) oi = lastPickIndex >= 0 ? lastPickIndex : 0;
                    pickMedia(oi);
                    return;
                }
            }

            // 4D. "aage jao" = agla gaana (gaana bajte waqt) ya neeche scroll
            if (low.matches("^(aage\\s*jao|aage\\s*badho|aage)$")) {
                if (lastMusicApp != null && audioManager != null && audioManager.isMusicActive()) {
                    JarvisPhonePlugin.dispatchMediaStatic(getContext(), "next");
                    replyAndStay("Agla gaana " + callMe);
                } else if (AccessState.isConnected(getContext()) && JarvisAccessibilityService.instance != null) {
                    hide();
                    main.postDelayed(new Runnable() {
                        @Override
                        public void run() {
                            if (JarvisAccessibilityService.instance != null) JarvisAccessibilityService.instance.scroll(false);
                        }
                    }, 250);
                } else {
                    askAccessibility("Scroll ke liye Accessibility chalu karo " + callMe);
                }
                return;
            }
            if (low.matches("^(peeche\\s*jao|piche\\s*jao|peeche)$")
                    && lastMusicApp != null && audioManager != null && audioManager.isMusicActive()) {
                JarvisPhonePlugin.dispatchMediaStatic(getContext(), "prev");
                replyAndStay("Pichla gaana " + callMe);
                return;
            }

            // 4E. Debug / Status: build tag + AccessState + foreground pkg + targetReadable + videoRows
            if (isStatusOrDebugCommand(low, normMatches)) {
                handleStatusDebugCommand();
                return;
            }

            // 4F. Kisi bhi app ke andar search: "yahan search karo arijit", "andar arijit search karo", or bare "yahan search karo"
            if (low.matches("^(yahan|yaha|isme|ismein|andar)\\s+search(?:\\s+(?:karo|kar))?$")) {
                promptInAppSearchQuery();
                return;
            }
            if (low.matches("^(timer\\s*(lagao|laga\\s*do|set\\s*karo|shuru\\s*karo)|set\\s*timer)$")) {
                promptTimerDuration();
                return;
            }
            {
                Matcher im = Pattern.compile("^(?:yahan|yaha|isme|ismein|andar)\\s+search\\s+(?:karo\\s+)?(.+)$").matcher(low);
                Matcher im2 = Pattern.compile("^(?:yahan|yaha|isme|ismein|andar)\\s+(.+?)\\s+(?:search|dhundo|khojo)(?:\\s+(?:karo|kar))?$").matcher(low);
                String q2 = im.find() ? im.group(1) : (im2.find() ? im2.group(1) : null);
                if (q2 != null && !q2.trim().isEmpty()) {
                    executeInAppSearch(q2.trim());
                    return;
                }
            }

            // 5. Media controls (next / previous / pause / resume)
            if (low.matches(".*\\b(next|agla|aage|skip)\\b.*\\b(gaana|gana|song|music|video|track)\\b.*")
                    || low.matches("^(next|agla\\s+gaana|agla\\s+song)$")) {
                pausedForListen = false;
                JarvisPhonePlugin.dispatchMediaStatic(getContext(), "next");
                replyAndDismiss("Agla gaana laga diya");
                return;
            }
            if (low.matches(".*\\b(previous|prev|pichla|peeche)\\b.*\\b(gaana|gana|song|music|video|track)\\b.*")) {
                pausedForListen = false;
                JarvisPhonePlugin.dispatchMediaStatic(getContext(), "prev");
                replyAndDismiss("Pichla gaana laga diya");
                return;
            }
            if (low.matches(".*\\b(pause|roko|ruko|resume|play\\s*pause)\\b.*\\b(gaana|gana|song|music|video)?\\b.*")
                    && (low.equals("pause") || low.equals("resume") || low.contains("gaana") || low.contains("gana") || low.contains("song") || low.contains("music") || low.contains("video"))) {
                boolean wantsResume = low.contains("resume");
                if (wantsResume) {
                    if (pausedForListen) {
                        resumeIfPaused();
                    } else {
                        JarvisPhonePlugin.dispatchMediaStatic(getContext(), "play");
                    }
                } else {
                    if (pausedForListen) {
                        // Pehle se sunne ke liye pause kiya hua tha -> dobara toggle mat karo, bas paused rehne do!
                        pausedForListen = false;
                    } else {
                        JarvisPhonePlugin.dispatchMediaStatic(getContext(), "toggle");
                    }
                }
                replyAndDismiss("Ho gaya " + callMe);
                return;
            }

            // 6. Screen Lock / Back / Home / Recents / Scroll (Accessibility)
            if (low.matches(".*\\b(screen\\s*(band|off|lock)|phone\\s*lock|lock\\s*(kar|karo|screen))\\b.*")) {
                if (!AccessState.isConnected(getContext())) {
                    askAccessibility("Screen lock ke liye Accessibility on karo " + callMe);
                    return;
                }
                replyAndRun("Screen lock kar rahi hoon", new Runnable() {
                    @Override
                    public void run() {
                        hide();
                        if (JarvisAccessibilityService.instance != null) {
                            JarvisAccessibilityService.instance.lockScreen();
                        }
                    }
                });
                return;
            }
            if (low.matches("^(back|back\\s+jao|back\\s+karo|peeche\\s+jao|piche\\s+jao|wapas\\s+jao)$")) {
                if (!AccessState.isConnected(getContext())) {
                    askAccessibility("Back ke liye Accessibility on karo");
                    return;
                }
                hide();
                main.postDelayed(new Runnable() {
                    @Override
                    public void run() {
                        if (JarvisAccessibilityService.instance != null) {
                            JarvisAccessibilityService.instance.goBack();
                        }
                    }
                }, 220);
                return;
            }
            if (low.matches(".*\\b(home\\s*(screen|jao|button|par|pe)|ghar\\s*screen)\\b.*")) {
                if (!AccessState.isConnected(getContext())) {
                    askAccessibility("Home ke liye Accessibility on karo");
                    return;
                }
                hide();
                main.postDelayed(new Runnable() {
                    @Override
                    public void run() {
                        if (JarvisAccessibilityService.instance != null) {
                            JarvisAccessibilityService.instance.goHome();
                        }
                    }
                }, 220);
                return;
            }
            if (low.matches(".*\\b(recent|recents)\\b.*")) {
                if (!AccessState.isConnected(getContext())) {
                    askAccessibility("Recent apps ke liye Accessibility on karo");
                    return;
                }
                hide();
                main.postDelayed(new Runnable() {
                    @Override
                    public void run() {
                        if (JarvisAccessibilityService.instance != null) {
                            JarvisAccessibilityService.instance.showRecents();
                        }
                    }
                }, 220);
                return;
            }
            if (low.matches(".*\\b(scroll|swipe)\\b.*")
                    || low.matches(".*\\b(agla|next|nayi|naya|pichla|pichli|previous)\\s+(reel|reels|short|shorts|page)\\b.*")
                    || low.matches("^(sabse\\s+upar\\s+jao|upar\\s+jao|neeche\\s+jao|niche\\s+jao|thoda\\s+neeche|thoda\\s+upar)$")) {
                if (!AccessState.isConnected(getContext())) {
                    askAccessibility("Scroll aur swipe ke liye Accessibility on karo");
                    return;
                }
                final boolean left = low.matches(".*\\b(left|baayein|bayein|baye|agla\\s+page|next\\s+page)\\b.*");
                final boolean right = low.matches(".*\\b(right|daayein|dayein|daye|pichla\\s+page|previous\\s+page)\\b.*");
                final boolean up = low.matches(".*\\b(up|upar|oopar|ooper|pichla\\s+reel|pichli\\s+reel|previous\\s+reel|pichla\\s+short|previous\\s+short)\\b.*");
                final boolean fast = low.matches(".*\\b(reel|reels|short|shorts|fast|tez|sabse)\\b.*");
                final boolean toTop = low.contains("sabse upar");
                runAccessibilityActionAndFollowUp(null, new Runnable() {
                    @Override
                    public void run() {
                        JarvisAccessibilityService s = JarvisAccessibilityService.instance;
                        if (s == null) return;
                        if (left || right) {
                            s.swipeHorizontal(left);
                        } else if (toTop) {
                            s.scrollFast(true);
                            main.postDelayed(new Runnable() {
                                @Override
                                public void run() {
                                    if (JarvisAccessibilityService.instance != null) {
                                        JarvisAccessibilityService.instance.scrollFast(true);
                                    }
                                    notifyFollowUp("Sabse upar aa gaya.");
                                }
                            }, 320L);
                            return;
                        } else if (fast) {
                            s.scrollFast(up);
                        } else {
                            s.scroll(up);
                        }
                        notifyFollowUp("Ho gaya.");
                    }
                });
                return;
            }

            // 6D. System Panels: Notification shade, Quick Settings, Power menu, Split screen, Last app
            if (low.matches(".*\\b(notification|notifications)\\s*(kholo|khol|dikhao|open|neeche|panel)?\\b.*")
                    && !low.matches(".*\\b(band|off|settings)\\b.*")) {
                if (!AccessState.isConnected(getContext())) {
                    askAccessibility("Notifications kholne ke liye Accessibility on karo");
                    return;
                }
                runAccessibilityActionAndFollowUp("Notifications khol rahi hoon", new Runnable() {
                    @Override
                    public void run() {
                        if (JarvisAccessibilityService.instance != null) {
                            JarvisAccessibilityService.instance.openNotifications();
                        }
                    }
                });
                return;
            }
            if (low.matches(".*\\b(quick\\s*settings|control\\s*center|status\\s*bar\\s*neeche)\\b.*")) {
                if (!AccessState.isConnected(getContext())) {
                    askAccessibility("Quick settings ke liye Accessibility on karo");
                    return;
                }
                runAccessibilityActionAndFollowUp("Quick settings khol rahi hoon", new Runnable() {
                    @Override
                    public void run() {
                        if (JarvisAccessibilityService.instance != null) {
                            JarvisAccessibilityService.instance.openQuickSettings();
                        }
                    }
                });
                return;
            }
            if (low.matches(".*\\b(power\\s*menu|power\\s*button|restart\\s*menu|switch\\s*off\\s*menu)\\b.*")) {
                if (!AccessState.isConnected(getContext())) {
                    askAccessibility("Power menu ke liye Accessibility on karo");
                    return;
                }
                runAccessibilityActionAndFollowUp("Power menu khol rahi hoon", new Runnable() {
                    @Override
                    public void run() {
                        if (JarvisAccessibilityService.instance != null) {
                            JarvisAccessibilityService.instance.openPowerDialog();
                        }
                    }
                });
                return;
            }
            if (low.matches(".*\\b(split\\s*screen|do\\s*app\\s*chalao|half\\s*screen)\\b.*")) {
                if (!AccessState.isConnected(getContext())) {
                    askAccessibility("Split screen ke liye Accessibility on karo");
                    return;
                }
                runAccessibilityActionAndFollowUp("Split screen kar rahi hoon", new Runnable() {
                    @Override
                    public void run() {
                        if (JarvisAccessibilityService.instance != null) {
                            JarvisAccessibilityService.instance.toggleSplitScreen();
                        }
                    }
                });
                return;
            }
            if (low.matches(".*\\b(pichla\\s*app|last\\s*app|app\\s*switch|switch\\s*app|dusra\\s*app\\s*pe\\s*jao)\\b.*")) {
                if (!AccessState.isConnected(getContext())) {
                    askAccessibility("App switch ke liye Accessibility on karo");
                    return;
                }
                hide();
                main.postDelayed(new Runnable() {
                    @Override
                    public void run() {
                        if (JarvisAccessibilityService.instance != null) {
                            JarvisAccessibilityService.instance.showRecents();
                            main.postDelayed(new Runnable() {
                                @Override
                                public void run() {
                                    if (JarvisAccessibilityService.instance != null) {
                                        JarvisAccessibilityService.instance.showRecents();
                                    }
                                }
                            }, 280L);
                        }
                    }
                }, 220L);
                return;
            }

            // 6E. Video Player Voice Controls (Skip Ad, Fullscreen, 10s forward/rewind)
            if (low.matches(".*\\b(skip\\s*ad|ad\\s*skip|ad\\s*hatao|skip\\s*karo)\\b.*")) {
                if (!AccessState.isConnected(getContext())) {
                    askAccessibility("Ad skip karne ke liye Accessibility on karo");
                    return;
                }
                runAccessibilityActionAndFollowUp("Ad skip kar rahi hoon", new Runnable() {
                    @Override
                    public void run() {
                        JarvisAccessibilityService s = JarvisAccessibilityService.instance;
                        boolean ok = s != null && (s.clickAnythingOnScreen("skip") || s.clickAnythingOnScreen("skip ad"));
                        notifyFollowUp(ok ? "Ad skip kar diya." : "Skip button abhi screen par nahi dikha.");
                    }
                });
                return;
            }
            if (low.matches(".*\\b(full\\s*screen|fullscreen|bada\\s*screen|poora\\s*screen)\\b.*")) {
                if (!AccessState.isConnected(getContext())) {
                    askAccessibility("Full screen ke liye Accessibility on karo");
                    return;
                }
                runAccessibilityActionAndFollowUp("Full screen kar rahi hoon", new Runnable() {
                    @Override
                    public void run() {
                        JarvisAccessibilityService s = JarvisAccessibilityService.instance;
                        boolean ok = s != null && (s.clickAnythingOnScreen("full screen")
                                || s.clickAnythingOnScreen("enter fullscreen")
                                || s.clickAnythingOnScreen("exit fullscreen"));
                        notifyFollowUp(ok ? "Ho gaya." : "Full screen button nahi mila.");
                    }
                });
                return;
            }
            if (low.matches(".*\\b(10\\s*second|das\\s*second|video)\\b.*\\b(aage|forward|peeche|piche|back|rewind)\\b.*")) {
                if (!AccessState.isConnected(getContext())) {
                    askAccessibility("Video seek karne ke liye Accessibility on karo");
                    return;
                }
                final boolean fwd = low.matches(".*\\b(aage|forward)\\b.*");
                runAccessibilityActionAndFollowUp(null, new Runnable() {
                    @Override
                    public void run() {
                        JarvisAccessibilityService s = JarvisAccessibilityService.instance;
                        if (s != null) {
                            s.doubleTapRelative(fwd ? 0.80f : 0.20f, 0.24f);
                        }
                        notifyFollowUp(fwd ? "10 second aage kar diya." : "10 second peeche kar diya.");
                    }
                });
                return;
            }

            // 6F. Screen padho / Buttons batao -> numbered list + CONV_PICK_SCREEN_ITEM
            if (low.matches(".*\\b(screen\\s*padho|screen\\s*par\\s*kya|screen\\s*pe\\s*kya|buttons\\s*batao|button\\s*batao|kya\\s*kya\\s*button)\\b.*")) {
                if (!AccessState.isConnected(getContext())) {
                    askAccessibility("Screen padhne ke liye Accessibility on karo");
                    return;
                }
                keepSpeakingOnHide = true;
                main.postDelayed(new Runnable() {
                    @Override
                    public void run() {
                        if (sessionVisible) hide();
                        main.postDelayed(new Runnable() {
                            @Override
                            public void run() {
                                JarvisAccessibilityService s = JarvisAccessibilityService.instance;
                                List<String> labels = s != null ? s.screenInteractiveLabels(6) : new ArrayList<String>();
                                keepSpeakingOnHide = false;
                                if (labels.isEmpty()) {
                                    JarvisInteractionService.triggerFollowUp("Screen par koi clickable button nahi dikha.", true);
                                    return;
                                }
                                StringBuilder sb = new StringBuilder("Screen par ye buttons hain: ");
                                for (int i = 0; i < labels.size(); i++) {
                                    sb.append(i + 1).append(", ").append(labels.get(i)).append(". ");
                                }
                                sb.append("Kaunsa dabau? Pehla, dusra ya teesra bolo");
                                JarvisInteractionService.triggerFollowUp(sb.toString(), false, CONV_PICK_SCREEN_ITEM);
                            }
                        }, 320L);
                    }
                }, 180L);
                return;
            }

            // 6G. Universal Voice Typing / Clear / Copy / Paste / Enter in ANY app
            if (low.matches("^(enter\\s*dabao|enter\\s*karo|submit\\s*karo|send\\s*dabao|send\\s*karo)$")) {
                if (!AccessState.isConnected(getContext())) {
                    askAccessibility("Enter/Send dabane ke liye Accessibility on karo");
                    return;
                }
                runAccessibilityActionAndFollowUp(null, new Runnable() {
                    @Override
                    public void run() {
                        JarvisAccessibilityService s = JarvisAccessibilityService.instance;
                        boolean ok = s != null && s.pressSubmitOrSend();
                        notifyFollowUp(ok ? "Ho gaya." : "Submit ya Send button nahi mila.");
                    }
                });
                return;
            }
            if (low.matches("^(text\\s*mitao|sab\\s*mitao|clear\\s*karo|text\\s*clear\\s*karo)$")) {
                if (!AccessState.isConnected(getContext())) {
                    askAccessibility("Text mitane ke liye Accessibility on karo");
                    return;
                }
                runAccessibilityActionAndFollowUp(null, new Runnable() {
                    @Override
                    public void run() {
                        JarvisAccessibilityService s = JarvisAccessibilityService.instance;
                        boolean ok = s != null && s.clearActiveField();
                        notifyFollowUp(ok ? "Text mita diya." : "Likhne ka box nahi mila.");
                    }
                });
                return;
            }
            if (low.matches("^(copy\\s*karo|text\\s*copy\\s*karo|paste\\s*karo|text\\s*paste\\s*karo)$")) {
                if (!AccessState.isConnected(getContext())) {
                    askAccessibility("Copy/Paste ke liye Accessibility on karo");
                    return;
                }
                final boolean isPaste = low.contains("paste");
                runAccessibilityActionAndFollowUp(null, new Runnable() {
                    @Override
                    public void run() {
                        JarvisAccessibilityService s = JarvisAccessibilityService.instance;
                        boolean ok = s != null && s.copyOrPasteActiveField(isPaste);
                        notifyFollowUp(ok ? (isPaste ? "Paste kar diya." : "Copy kar diya.") : "Active text box nahi mila.");
                    }
                });
                return;
            }
            {
                Matcher tm1 = Pattern.compile("^(?:likho|likh\\s*do|type\\s*karo|type)\\s+(.+)$").matcher(low);
                Matcher tm2 = Pattern.compile("^(.+?)\\s+(?:likh\\s*do|type\\s*karo|type\\s*kar\\s*do)$").matcher(low);
                String toType = tm1.find() ? spokenRaw.replaceFirst("(?i)^(?:likho|likh\\s*do|type\\s*karo|type)\\s+", "").trim()
                        : (tm2.find() ? spokenRaw.replaceFirst("(?i)\\s+(?:likh\\s*do|type\\s*karo|type\\s*kar\\s*do)$", "").trim() : null);
                if (toType != null && !toType.isEmpty() && !low.contains(" ko ")) {
                    if (!AccessState.isConnected(getContext())) {
                        askAccessibility("Type karne ke liye Accessibility on karo");
                        return;
                    }
                    final String typeVal = toType;
                    runAccessibilityActionAndFollowUp("Likh rahi hoon", new Runnable() {
                        @Override
                        public void run() {
                            JarvisAccessibilityService s = JarvisAccessibilityService.instance;
                            boolean ok = s != null && s.typeIntoActiveField(typeVal, false);
                            notifyFollowUp(ok ? "Likh diya. Bhejne ke liye send dabao bolo." : "Screen par koi likhne ka box khula nahi hai.");
                        }
                    });
                    return;
                }
            }

            // 6H. Universal Tap / Click ANYTHING visible on screen by name ("like dabao", "subscribe karo", "allow dabao", "click next")
            {
                Matcher cm1 = Pattern.compile("^(?:click|tap|press|dabao|daba\\s*do)\\s+(?:on\\s+)?(.+)$").matcher(low);
                Matcher cm2 = Pattern.compile("^(.+?)\\s+(?:par\\s+|pe\\s+)?(?:click\\s*karo|click\\s*kar\\s*do|click|tap\\s*karo|tap\\s*kar\\s*do|tap|dabao|daba\\s*do|daba\\s*de|press\\s*karo)$").matcher(low);
                Matcher cm3 = Pattern.compile("^(like|subscribe|follow|comment|share|download|save|allow|deny|continue|accept|confirm|retry|refresh|reload)\\s*(?:karo|kar\\s*do|do)?$").matcher(low);
                String targetBtn = null;
                if (cm1.find()) targetBtn = cm1.group(1).trim();
                else if (cm2.find()) targetBtn = cm2.group(1).trim();
                else if (cm3.find()) targetBtn = cm3.group(1).trim();
                if (targetBtn != null && !targetBtn.isEmpty()
                        && !targetBtn.matches("^(pehla|dusra|doosra|teesra|chautha|paanchva|upar\\s*wala|neeche\\s*wala)$")) {
                    if (!AccessState.isConnected(getContext())) {
                        askAccessibility("Button dabane ke liye Accessibility on karo");
                        return;
                    }
                    final String btnQuery = targetBtn;
                    runAccessibilityActionAndFollowUp(cap(btnQuery) + " daba rahi hoon", new Runnable() {
                        @Override
                        public void run() {
                            JarvisAccessibilityService s = JarvisAccessibilityService.instance;
                            boolean ok = s != null && s.clickAnythingOnScreen(btnQuery);
                            notifyFollowUp(ok ? cap(btnQuery) + " daba diya." : "Screen par " + btnQuery + " button nahi mila.");
                        }
                    });
                    return;
                }
            }

            // 6I. Camera: Photo / Selfie / Video by Voice
            if (low.matches(".*\\b(photo\\s*(lo|le|khicho|khinch|click|karo)|selfie\\s*(lo|le|khicho|khinch|click)|video\\s*(banao|record\\s*karo|shoot\\s*karo)|camera\\s*(kholo|khol|open|on))\\b.*")) {
                final boolean isVideo = low.contains("video");
                final boolean isFront = low.contains("selfie");
                final boolean autoCapture = low.matches(".*\\b(photo\\s*(lo|le|khicho|khinch|click)|selfie\\s*(lo|le|khicho|khinch|click))\\b.*");
                final Context appCtx = getContext().getApplicationContext();
                keepSpeakingOnHide = true;
                String say = isFront ? "Selfie le rahi hoon, smile karo" : (isVideo ? "Video camera khol rahi hoon" : (autoCapture ? "Photo le rahi hoon" : "Camera khol rahi hoon"));
                setUiState(STATE_WORKING, say, "Camera");
                speakAndThen(say, null);
                main.postDelayed(new Runnable() {
                    @Override
                    public void run() {
                        if (sessionVisible) hide();
                        JarvisPhonePlugin.openCameraStatic(appCtx, main, isVideo, isFront, autoCapture,
                                new JarvisPhonePlugin.DmCallback() {
                                    @Override
                                    public void done(boolean ok, String message) {
                                        keepSpeakingOnHide = false;
                                        if (autoCapture) {
                                            notifyFollowUp(ok ? "Photo khinch li." : (message != null ? message : "Camera khul gaya."));
                                        }
                                    }
                                });
                    }
                }, 220L);
                return;
            }

            // 5F. Mausam
            if (low.matches(".*\\b(mausam|weather|barish)\\b.*")) {
                String city = "";
                Matcher wm = Pattern.compile("^(.+?)\\s+(?:ka|ki|ke)\\s+(?:mausam|weather)").matcher(low);
                if (wm.find()) city = wm.group(1).trim();
                final String wq = ("weather " + city).trim();
                replyAndRun(city.isEmpty() ? "Mausam dikha rahi hoon" : cap(city) + " ka mausam dikha rahi hoon", new Runnable() {
                    @Override
                    public void run() {
                        try {
                            Intent i = new Intent(Intent.ACTION_VIEW,
                                    Uri.parse("https://www.google.com/search?q=" + URLEncoder.encode(wq, "UTF-8")));
                            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            getContext().startActivity(i);
                        } catch (Exception ignored) {
                        }
                        hide();
                    }
                });
                return;
            }

            // 5G. Navigation: "station ka rasta batao", "navigate to airport"
            {
                String dest = null;
                Matcher n1 = Pattern.compile("^(.+?)\\s+(?:ka|ki|ke)\\s+(?:rasta|route)(?:\\s+(?:batao|dikhao|bata\\s*do))?$").matcher(low);
                Matcher n2 = Pattern.compile("^(?:navigate|navigation)\\s+(?:to\\s+)?(.+)$").matcher(low);
                Matcher n3 = Pattern.compile("^(.+?)\\s+(?:navigate|navigation)(?:\\s+(?:karo|kar))?$").matcher(low);
                if (n1.find()) dest = n1.group(1);
                else if (n2.find()) dest = n2.group(1);
                else if (n3.find()) dest = n3.group(1);
                if (dest != null && !dest.trim().isEmpty()) {
                    final String dd = dest.trim();
                    replyAndRun(cap(dd) + " ka rasta khol rahi hoon", new Runnable() {
                        @Override
                        public void run() {
                            try {
                                Intent i = new Intent(Intent.ACTION_VIEW,
                                        Uri.parse("google.navigation:q=" + URLEncoder.encode(dd, "UTF-8")));
                                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                                getContext().startActivity(i);
                            } catch (Exception e) {
                                try {
                                    Intent i2 = new Intent(Intent.ACTION_VIEW,
                                            Uri.parse("https://www.google.com/maps/search/?api=1&query=" + URLEncoder.encode(dd, "UTF-8")));
                                    i2.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                                    getContext().startActivity(i2);
                                } catch (Exception ignored) {
                                }
                            }
                            hide();
                        }
                    });
                    return;
                }
            }

            // 5H. Joke / sikka / dice
            if (low.matches(".*\\b(joke|chutkula|chutkule|hasao)\\b.*")) {
                String[] jokes = {
                        "Teacher ne pucha, tum late kyun aaye? Student bola, sir board par likha tha School ahead, go slow",
                        "Pappu ne exam me likha, answer mujhe nahi aata, aur question ko bhi nahi aata hoga, hum dono barabar",
                        "Doctor ne bola roz subah daudo. Mareez bola, par doctor sahab, subah to neend hi nahi khulti",
                        "Mummy ne pucha, padhai kaisi chal rahi hai? Beta bola, chal nahi rahi, bas dhakka laga raha hoon",
                        "Phone ki battery aur dost ka wada, dono ek ghante me khatam ho jate hain"
                };
                replyAndStay(jokes[random.nextInt(jokes.length)]);
                return;
            }
            if (low.matches(".*\\b(sikka\\s*uchalo|coin\\s*flip|toss|heads\\s*or\\s*tails|sikka)\\b.*")) {
                replyAndStay(random.nextBoolean() ? "Heads aaya " + callMe : "Tails aaya " + callMe);
                return;
            }
            if (low.matches(".*\\b(dice|pasa|pase|ludo\\s*roll)\\b.*")) {
                replyAndStay("Dice me " + (1 + random.nextInt(6)) + " aaya " + callMe);
                return;
            }

            // 5I. Yaad rakhna / notes (sirf is phone me)
            {
                SharedPreferences np = getContext().getSharedPreferences("mini_notes", Context.MODE_PRIVATE);
                if (low.matches("^(yaad\\s*rakho|yaad\\s*rakhna|note\\s*karo|note\\s*kar\\s*lo)\\b.*")) {
                    String note = spokenRaw.replaceFirst("(?i)^\\s*(yaad\\s*rakho|yaad\\s*rakhna|note\\s*karo|note\\s*kar\\s*lo)\\s*(ki)?\\s*", "").trim();
                    if (note.isEmpty()) {
                        replyAndStay("Kya yaad rakhna hai " + callMe + "? Bolo, yaad rakho ki ...");
                    } else {
                        String old = np.getString("notes", "");
                        String[] parts = old.isEmpty() ? new String[0] : old.split("\\r?\\n|\\\\n");
                        StringBuilder nb = new StringBuilder();
                        int from = Math.max(0, parts.length - 19);
                        for (int i = from; i < parts.length; i++) {
                            if (!parts[i].trim().isEmpty()) nb.append(parts[i].trim()).append("\n");
                        }
                        nb.append(note.replace("\r", " ").replace("\n", " ").trim());
                        np.edit().putString("notes", nb.toString()).apply();
                        replyAndStay("Yaad rakh liya: " + note);
                    }
                    return;
                }
                if (low.matches(".*\\b(kya\\s*yaad\\s*rakha|notes\\s*sunao|mere\\s*notes|yaad\\s*dilao|notes\\s*batao)\\b.*")) {
                    String all = np.getString("notes", "");
                    if (all.isEmpty()) {
                        replyAndStay("Abhi koi note nahi hai " + callMe);
                    } else {
                        String[] parts = all.split("\\r?\\n|\\\\n");
                        StringBuilder nb = new StringBuilder("Aapke notes: ");
                        int from = Math.max(0, parts.length - 3);
                        for (int i = from; i < parts.length; i++) nb.append(i + 1).append(". ").append(parts[i]).append(". ");
                        replyAndStay(nb.toString());
                    }
                    return;
                }
                if (low.matches(".*\\b(notes\\s*(delete|clear|hatao|mita)|sab\\s*notes\\s*(hatao|mita|delete))\\b.*")) {
                    np.edit().remove("notes").apply();
                    replyAndStay("Saare notes hata diye " + callMe);
                    return;
                }
            }

            // 5J. Table: "7 ka table"
            {
                Matcher tm = Pattern.compile("(\\d{1,3})\\s*(?:ka|ki|ke)\\s*(?:table|pahada)|table\\s*(?:of\\s*)?(\\d{1,3})").matcher(numWords(low));
                if (tm.find()) {
                    int tn = Integer.parseInt(tm.group(1) != null ? tm.group(1) : tm.group(2));
                    StringBuilder tb = new StringBuilder();
                    for (int i = 1; i <= 10; i++) {
                        tb.append(tn).append(" guna ").append(i).append(" barabar ").append(tn * i).append(i < 10 ? ", " : "");
                    }
                    replyAndStay(tb.toString());
                    return;
                }
            }

            // 5K. Percent: "20 percent of 500"
            {
                Matcher pm = Pattern.compile("(\\d+(?:\\.\\d+)?)\\s*(?:percent|pratishat|prtishat)\\s*(?:of|ka|ki)\\s*(\\d+(?:\\.\\d+)?)").matcher(low);
                if (pm.find()) {
                    double pr = Double.parseDouble(pm.group(1)) * Double.parseDouble(pm.group(2)) / 100.0;
                    String ps = (pr == Math.floor(pr)) ? String.valueOf((long) pr) : String.format(Locale.ENGLISH, "%.2f", pr);
                    replyAndStay(pm.group(1) + " percent of " + pm.group(2) + " barabar " + ps);
                    return;
                }
            }

            // 5L. Padhai timer (pomodoro 25 minute)
            if (low.matches(".*\\b(pomodoro|padhai\\s*(timer|shuru)|study\\s*(timer|mode))\\b.*")) {
                try {
                    Intent i = new Intent(android.provider.AlarmClock.ACTION_SET_TIMER);
                    i.putExtra(android.provider.AlarmClock.EXTRA_LENGTH, 25 * 60);
                    i.putExtra(android.provider.AlarmClock.EXTRA_MESSAGE, "Padhai ka time khatam, 5 minute break lo");
                    i.putExtra(android.provider.AlarmClock.EXTRA_SKIP_UI, true);
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    getContext().startActivity(i);
                    replyAndDismiss("25 minute ka padhai timer laga diya " + callMe + ", focus karo");
                } catch (Exception e) {
                    replyAndStay("Phone ka Clock app nahi mila — timer set nahi ho paya " + callMe);
                }
                return;
            }

            // 5M. Translate: "kitab ko english me bolo"
            {
                Matcher trm = Pattern.compile("^(.+?)\\s+(?:ko\\s+)?(english|hindi|angrezi)\\s+(?:me|mein)\\s+(?:bolo|batao|translate\\s*karo|kya\\s*hota\\s*hai)$").matcher(low);
                if (trm.find()) {
                    final String src = trm.group(1).trim();
                    final String tl = trm.group(2).equals("hindi") ? "hi" : "en";
                    replyAndRun("Translate khol rahi hoon", new Runnable() {
                        @Override
                        public void run() {
                            try {
                                Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://translate.google.com/?sl=auto&tl=" + tl
                                        + "&op=translate&text=" + URLEncoder.encode(src, "UTF-8")));
                                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                                getContext().startActivity(i);
                            } catch (Exception ignored) {
                            }
                            hide();
                        }
                    });
                    return;
                }
            }

            // 5B. Dobara bolo / repeat
            if (low.matches(".*\\b(dobara\\s*bol|phir\\s*se\\s*bol|repeat|kya\\s*bola|ek\\s*baar\\s*aur\\s*bol)\\w*\\b.*") && !lastSpoken.isEmpty()) {
                replyAndStay(lastSpoken);
                return;
            }

            // 5C. "Kya bol sakta hoon?" / "Kya kar sakti ho?" / help -> scrollable NLU catalog
            if (MiniNlu.isCommandHelpQuery(low)) {
                showCommandCatalog();
                return;
            }

            // 5D. Calculator: "5 plus 7", "paanch guna chhe", "100 bhag 4"
            {
                String calc = numWords(low);
                Matcher cm = Pattern.compile("(\\d+(?:\\.\\d+)?)\\s*(plus|jod|add|\\+|minus|ghata|ghatao|guna|into|multiply|times|bhag|divide|divided\\s*by)\\s*(\\d+(?:\\.\\d+)?)").matcher(calc);
                if (cm.find()) {
                    double a = Double.parseDouble(cm.group(1));
                    double b = Double.parseDouble(cm.group(3));
                    String op = cm.group(2);
                    double r;
                    if (op.matches("plus|jod|add|\\+")) r = a + b;
                    else if (op.matches("minus|ghata|ghatao")) r = a - b;
                    else if (op.matches("guna|into|multiply|times")) r = a * b;
                    else {
                        if (b == 0) {
                            replyAndStay("Zero se bhag nahi hota " + callMe);
                            return;
                        }
                        r = a / b;
                    }
                    String rs = (r == Math.floor(r) && Math.abs(r) < 1e12)
                            ? String.valueOf((long) r) : String.format(Locale.ENGLISH, "%.2f", r);
                    replyAndStay(cm.group(1) + " " + op.replace("+", "plus") + " " + cm.group(3) + " barabar " + rs);
                    return;
                }
            }

            // 5E. Direct Quick Settings Voice Toggles + Settings shortcuts (wifi / bluetooth / data / hotspot / airplane / dark mode / location / display / sound / accessibility)
            if (low.matches(".*\\b(wifi|wi\\s*fi|wai\\s*fai|bluetooth|blutooth|mobile\\s*data|data|internet|hotspot|airplane|flight\\s*mode|auto\\s*rotate|dark\\s*mode|location|gps|display|brightness|sound|accessibility|assessibility|accesibility)\\b.*")
                    && low.matches(".*\\b(kholo|khol|open|settings|setting|on|off|chalu|band|karo|kar|toggle|badhao|kam)\\b.*")
                    && !low.matches(".*\\b(gaana|gana|song|youtube|play)\\b.*")) {
                String action = Settings.ACTION_WIRELESS_SETTINGS;
                String nm = "Network settings";
                String[] qsLabels = null;
                if (low.matches(".*\\b(wifi|wi\\s*fi|wai\\s*fai)\\b.*")) {
                    action = Settings.ACTION_WIFI_SETTINGS; nm = "Wi-Fi";
                    qsLabels = new String[]{"wi-fi", "wifi", "internet"};
                } else if (low.matches(".*\\b(bluetooth|blutooth)\\b.*")) {
                    action = Settings.ACTION_BLUETOOTH_SETTINGS; nm = "Bluetooth";
                    qsLabels = new String[]{"bluetooth"};
                } else if (low.matches(".*\\b(mobile\\s*data|data|internet)\\b.*")) {
                    action = Settings.ACTION_DATA_ROAMING_SETTINGS; nm = "Mobile Data";
                    qsLabels = new String[]{"mobile data", "internet", "cellular"};
                } else if (low.matches(".*\\b(hotspot)\\b.*")) {
                    action = Settings.ACTION_WIRELESS_SETTINGS; nm = "Hotspot";
                    qsLabels = new String[]{"hotspot", "tethering"};
                } else if (low.matches(".*\\b(airplane|flight\\s*mode)\\b.*")) {
                    action = Settings.ACTION_AIRPLANE_MODE_SETTINGS; nm = "Airplane mode";
                    qsLabels = new String[]{"airplane", "flight"};
                } else if (low.matches(".*\\b(auto\\s*rotate)\\b.*")) {
                    action = Settings.ACTION_DISPLAY_SETTINGS; nm = "Auto-rotate";
                    qsLabels = new String[]{"auto-rotate", "rotate"};
                } else if (low.matches(".*\\b(dark\\s*mode)\\b.*")) {
                    action = Settings.ACTION_DISPLAY_SETTINGS; nm = "Dark mode";
                    qsLabels = new String[]{"dark theme", "dark mode"};
                } else if (low.matches(".*\\b(location|gps)\\b.*")) {
                    action = Settings.ACTION_LOCATION_SOURCE_SETTINGS; nm = "Location";
                    qsLabels = new String[]{"location"};
                } else if (low.matches(".*\\b(display|brightness)\\b.*")) {
                    action = Settings.ACTION_DISPLAY_SETTINGS; nm = "Display settings";
                } else if (low.matches(".*\\b(accessibility|assessibility|accesibility)\\b.*")) {
                    action = Settings.ACTION_ACCESSIBILITY_SETTINGS; nm = "Accessibility settings";
                } else if (low.matches(".*\\bsound\\b.*")) {
                    action = Settings.ACTION_SOUND_SETTINGS; nm = "Sound settings";
                }

                boolean wantsDirectToggle = qsLabels != null
                        && !low.matches(".*\\b(settings|setting)\\b.*")
                        && low.matches(".*\\b(on|off|chalu|band|toggle|karo|kar)\\b.*")
                        && AccessState.isConnected(getContext());
                if (wantsDirectToggle) {
                    final String[] labelsFinal = qsLabels;
                    final String fallbackFinal = action;
                    final String labelNm = nm;
                    final Context appCtx = getContext().getApplicationContext();
                    runAccessibilityActionAndFollowUp(labelNm + " toggle kar rahi hoon", new Runnable() {
                        @Override
                        public void run() {
                            JarvisPhonePlugin.toggleQuickSettingStatic(appCtx, main, labelsFinal, fallbackFinal,
                                    new JarvisPhonePlugin.DmCallback() {
                                        @Override
                                        public void done(boolean ok, String message) {
                                            notifyFollowUp(ok ? (message != null ? message : labelNm + " toggle kar diya.")
                                                    : (message != null ? message : "Quick Settings panel me " + labelNm + " toggle nahi mila."));
                                        }
                                    });
                        }
                    });
                    return;
                }

                final String act = action;
                replyAndRun(nm + " khol rahi hoon, wahan se on ya off kar lo", new Runnable() {
                    @Override
                    public void run() {
                        try {
                            Intent i = new Intent(act);
                            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            getContext().startActivity(i);
                        } catch (Exception ignored) {
                        }
                        hide();
                    }
                });
                return;
            }

            // 6B. Screenshot
            if (low.matches(".*\\b(screenshot|screen\\s*shot|skrinshot)\\b.*")) {
                JarvisAccessibilityService acc = JarvisAccessibilityService.instance;
                if (!AccessState.isConnected(getContext()) || acc == null) {
                    askAccessibility("Screenshot ke liye Accessibility chalu karo " + callMe);
                } else {
                    final boolean okShot = acc.takeScreenshot();
                    replyAndRun(okShot ? "Screenshot le rahi hoon" : "Screenshot ke liye Android 9 ya upar chahiye", new Runnable() {
                        @Override
                        public void run() {
                            if (okShot) hide();
                        }
                    });
                }
                return;
            }

            // 6C. Timer / Alarm
            if (low.matches(".*\\b(timer|alarm)\\b.*") && handleTimerOrAlarm(low)) return;

            // 7. Call / Dial a phone number OR contact name by voice
            Matcher phoneMatcher = Pattern.compile("\\b(?:call|dial|phone)\\b.*?(\\+?\\d[\\d\\s]{5,14})|(\\+?\\d[\\d\\s]{5,14}).*?\\b(?:call|dial)\\b").matcher(low);
            if (phoneMatcher.find()) {
                String num = phoneMatcher.group(1) != null ? phoneMatcher.group(1) : phoneMatcher.group(2);
                final String digits = num.replaceAll("\\s+", "");
                replyAndRun("Dialer khol rahi hoon " + callMe, new Runnable() {
                    @Override
                    public void run() {
                        try {
                            Intent i = new Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + digits));
                            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            getContext().startActivity(i);
                        } catch (Exception ignored) {
                        }
                        hide();
                    }
                });
                return;
            }
            {
                Matcher cn1 = Pattern.compile("^(.+?)\\s+ko\\s+(?:call|phone)\\s*(?:karo|kar\\s*do|lagao|laga\\s*do|milao)?$").matcher(low);
                Matcher cn2 = Pattern.compile("^(?:call|phone\\s*lagao)\\s+([a-z][a-z\\s]{1,24})$").matcher(low);
                String cName = cn1.find() ? cn1.group(1).trim() : (cn2.find() ? cn2.group(1).trim() : null);
                if (cName != null && !cName.isEmpty() && !cName.matches(".*\\b(volume|silent|lock|off|band|settings)\\b.*")) {
                    if (!AccessState.isConnected(getContext())) {
                        askAccessibility(cap(cName) + " ko naam se call karne ke liye Accessibility chalu karo " + callMe);
                        return;
                    }
                    final String targetContact = cName;
                    final Context appCtx = getContext().getApplicationContext();
                    runAccessibilityActionAndFollowUp(cap(targetContact) + " ko call laga rahi hoon", new Runnable() {
                        @Override
                        public void run() {
                            JarvisPhonePlugin.callContactByNameStatic(appCtx, main, targetContact,
                                    new JarvisPhonePlugin.DmCallback() {
                                        @Override
                                        public void done(boolean ok, String message) {
                                            if (!ok) {
                                                notifyFollowUp(message != null ? message : "Contact nahi mila.");
                                            }
                                        }
                                    });
                        }
                    });
                    return;
                }
            }

            // 8. Interactive Smart Music Assistant & YouTube / Vanced / Spotify / JioSaavn playback
            // STRICT gating: unrecognized/negated chatter must NEVER become a YouTube song search!
            boolean hasSongWord = low.matches(".*\\b(gaana|gana|gane|gaane|song|songs|music|bhajan|geet|sangeet|track)\\b.*");
            boolean hasPlayVerb = low.matches(".*\\b(chalu|chalao|chala|play|lagao|laga|bajao|baja|sunao|suna|dekhao|start)\\b.*");
            boolean nluSaysSong = nlu.type == MiniNlu.IntentType.PLAY_SONG;
            String nluAppSlot = nlu.slot("app");
            boolean nluSaysOpenYoutube = nlu.type == MiniNlu.IntentType.OPEN_APP
                    && (nluAppSlot.contains("youtube") || nluAppSlot.contains("vanced") || nluAppSlot.contains("revanced"));

            if (nluSaysSong || nluSaysOpenYoutube) {
                List<JarvisPhonePlugin.MusicApp> installedMusic = JarvisPhonePlugin.findInstalledMusicApps(getContext());
                JarvisPhonePlugin.MusicApp matchedApp = findMusicAppAcrossMatches(normMatches, installedMusic, false);
                String extracted = (nluSaysSong && !nlu.slot("query").isEmpty()) ? nlu.slot("query") : extractMusicQuery(low);
                boolean wantsAutoPick = isAutoPickPhrase(low) && (hasSongWord || hasPlayVerb);
                boolean looksLikeVideoOrSongRequest = nluSaysSong;
                Log.d(TAG, "Music Step 8: nluSaysSong=" + nluSaysSong + " app="
                        + (matchedApp != null ? matchedApp.label : "none") + " extracted='" + extracted + "'");

                if (looksLikeVideoOrSongRequest) {
                    // Resolve song query if user already said e.g. "hindi song me kuch bhi chala do" or "arijit singh ka gaana"
                    String resolvedQuery = null;
                    String resolvedLabel = null;
                    String specificPart = stripAutoPickAndMoodWords(extracted);
                    if (!specificPart.isEmpty()) {
                        String[] parsed = formatSingerOrSongQuery(specificPart, low);
                        resolvedQuery = parsed[0];
                        resolvedLabel = parsed[1];
                    } else if (wantsAutoPick) {
                        String picked = pickCuratedSong(low);
                        resolvedQuery = picked;
                        resolvedLabel = picked;
                    } else if (!extracted.isEmpty()) {
                        String[] parsed = formatSingerOrSongQuery(extracted, low);
                        resolvedQuery = parsed[0];
                        resolvedLabel = parsed[1];
                    }

                    // Case A: Both app & song known -> play immediately!
                    if (matchedApp != null && resolvedQuery != null && !resolvedQuery.isEmpty()) {
                        executeMusicPlay(matchedApp, resolvedQuery, resolvedLabel);
                        return;
                    }

                    // Case B: App known, song NOT given -> ask "Kaunsa gaana chalau?" (or open app if user said "youtube open karo")
                    if (matchedApp != null) {
                        if (!hasSongWord && !hasPlayVerb) {
                            // e.g. "YouTube kholo" or "YouTube Vanced open karo"
                            executeMusicOpenOnly(matchedApp);
                            return;
                        }
                        askWhichSongForApp(matchedApp);
                        return;
                    }

                    // Case C: No specific app named -> check phone's installed music apps!
                    if (installedMusic.size() > 1) {
                        detectedMusicApps = installedMusic;
                        pendingMusicApp = null;
                        pendingMusicQuery = resolvedQuery;
                        pendingMusicLabel = resolvedLabel;
                        convState = CONV_ASK_MUSIC_APP;
                        showMusicAppChips(installedMusic);
                        String prompt = "Kaunse app par chalau " + callMe + "? "
                                + formatMusicAppsForSpeech(installedMusic);
                        replyAndListenAgain(prompt);
                        return;
                    } else if (installedMusic.size() == 1) {
                        JarvisPhonePlugin.MusicApp onlyApp = installedMusic.get(0);
                        if (resolvedQuery != null && !resolvedQuery.isEmpty()) {
                            executeMusicPlay(onlyApp, resolvedQuery, resolvedLabel);
                        } else {
                            askWhichSongForApp(onlyApp);
                        }
                        return;
                    } else {
                        // Fallback if no known music apps found via launcher scan
                        JarvisPhonePlugin.MusicApp ytFallback = new JarvisPhonePlugin.MusicApp(
                                "com.google.android.youtube", "YouTube", "youtube");
                        if (resolvedQuery != null && !resolvedQuery.isEmpty()) {
                            executeMusicPlay(ytFallback, resolvedQuery, resolvedLabel);
                        } else {
                            askWhichSongForApp(ytFallback);
                        }
                        return;
                    }
                } else if (matchedApp != null) {
                    // User just said "YouTube open karo" / "YouTube Vanced kholo"
                    executeMusicOpenOnly(matchedApp);
                    return;
                }
            }

            // 9. Google Search
            if (low.matches(".*\\b(google\\s*(par|pe|me|mein)?\\s*search|search\\s*(karo|kar|on\\s*google))\\b.*")
                    || low.startsWith("search ")) {
                String q = low
                        .replaceAll("\\b(google|par|pe|me|mein|search|karo|kar|do|on|kholo)\\b", " ")
                        .replaceAll("\\s+", " ").trim();
                if (!q.isEmpty()) {
                    final String query = q;
                    ctxMem().recordSearch(getContext(), "com.android.chrome", query, true);
                    replyAndRun("Google par " + query + " search kar rahi hoon", new Runnable() {
                        @Override
                        public void run() {
                            try {
                                String enc = URLEncoder.encode(query, "UTF-8");
                                Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://www.google.com/search?q=" + enc));
                                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                                getContext().startActivity(i);
                            } catch (Exception ignored) {
                            }
                            hide();
                        }
                    });
                    return;
                }
            }

            // 10. Time / Date / Battery (instant offline voice answers inside popup!)
            if (low.matches(".*\\b(time|samay|baje|baj\\s*rahe|waqt|vakt)\\b.*")
                    && !low.contains("open") && !low.contains("khol")) {
                String t = new SimpleDateFormat("h:mm a", Locale.ENGLISH).format(new Date());
                replyAndStay("Abhi " + t + " ho rahe hain, " + callMe);
                return;
            }
            if (low.matches(".*\\b(date|tarikh|tareekh|kaun\\s*sa\\s*din|today)\\b.*")) {
                String d = new SimpleDateFormat("EEEE, d MMMM", Locale.ENGLISH).format(new Date());
                replyAndStay("Aaj " + d + " hai, " + callMe);
                return;
            }
            if (low.matches(".*\\b(battery|baitri|charge|charging)\\b.*")) {
                int pct = readBatteryPct();
                if (pct >= 0) {
                    replyAndStay("Phone ki battery " + pct + " percent hai, " + callMe);
                } else {
                    replyAndStay("Battery check nahi ho paayi " + callMe);
                }
                return;
            }

            // 11. Open any app — ONLY for explicit OPEN_APP intent or safe short app candidates (NEVER >3 words or verbs!)
            boolean nluOpenApp = nlu.type == MiniNlu.IntentType.OPEN_APP && !nlu.slot("app").isEmpty();
            String appCandidate = nluOpenApp ? nlu.slot("app") : extractAppName(low);
            int lowWordCount = low.isEmpty() ? 0 : low.split("\\s+").length;
            if (appCandidate != null && !appCandidate.isEmpty()
                    && MiniNlu.isSafeAppCandidate(appCandidate)
                    && (nluOpenApp || lowWordCount <= 4)) {
                Log.d(TAG, "Step 11 OPEN_APP: candidate='" + appCandidate + "'");
                keepSpeakingOnHide = true;
                final JarvisPhonePlugin.ActionResult res = JarvisPhonePlugin.openAppStatic(getContext(), appCandidate);
                if (res.ok) {
                    String nice = (res.label != null && !res.label.isEmpty()) ? res.label : appCandidate;
                    ctxMem().recordOpenApp(getContext(), nice, "");
                    setUiState(STATE_SPEAKING, nice + " khol rahi hoon...", "Opening " + nice);
                    final boolean isInsta = "instagram".equals(JarvisPhonePlugin.normalizeAppAlias(appCandidate));
                    speakAndThen(nice + " khol rahi hoon, " + callMe, new Runnable() {
                        @Override
                        public void run() {
                            keepSpeakingOnHide = false;
                            if (isInsta && sessionVisible) {
                                askDmTarget();
                            } else {
                                hide();
                            }
                        }
                    });
                    return;
                } else {
                    keepSpeakingOnHide = false;
                    // Never say "<phrase> naam ka app nahi mila" unless it was a genuine short app candidate
                    if (nluOpenApp && MiniNlu.isSafeAppCandidate(appCandidate)) {
                        replyAndStay(res.message != null ? res.message : appCandidate + " app nahi mila");
                        return;
                    }
                    // Otherwise fall through to Step 14 ("Samajh nahi aaya, kya karna hai?" + Google search confirmation)
                }
            }

            // 12. Conversational greetings / small talk right inside the popup
            if (low.matches(".*\\b(hello|hi|hey|namaste|hlo|oye|mini)\\b.*") && low.length() < 26) {
                replyAndListenAgain("Ji " + callMe + ", bataiye kya kaam hai?");
                return;
            }
            if (low.matches(".*\\b(kaise\\s*ho|kaisi\\s*ho|kya\\s*haal|how\\s*are\\s*you|haal\\s*chal)\\b.*")) {
                replyAndListenAgain("Main bilkul theek hoon " + callMe + "! Aap kaise hain? Kya karna hai bataiye");
                return;
            }
            if (low.matches(".*\\b(good\\s*morning|suprabhat)\\b.*")) {
                replyAndStay("Good morning " + callMe + "! Aapka din shubh ho");
                return;
            }
            if (low.matches(".*\\b(good\\s*night|shubh\\s*ratri)\\b.*")) {
                pausedForListen = false;
                JarvisPhonePlugin.dispatchMediaStatic(getContext(), "pause");
                replyAndDismiss("Good night " + callMe + ", sweet dreams!");
                return;
            }
            if (low.matches(".*\\b(thank|thanks|shukriya|dhanyawad)\\b.*")) {
                replyAndDismiss("Welcome " + callMe + ", hamesha aapke liye ready hoon!");
                return;
            }
            if (low.matches(".*\\b(kaun\\s*ho|who\\s*are\\s*you|apna\\s*naam|tumhara\\s*naam)\\b.*")) {
                replyAndStay("Main " + assistantName + " hoon, " + callMe + " ki personal voice assistant!");
                return;
            }

            // 13. Fallback: try direct app match ONLY if phrase is a safe short app name (<= 3 words, no verbs!)
            if (MiniNlu.isSafeAppCandidate(low)) {
                keepSpeakingOnHide = true;
                JarvisPhonePlugin.ActionResult direct = JarvisPhonePlugin.openAppStatic(getContext(), low);
                if (direct.ok) {
                    String nice = (direct.label != null && !direct.label.isEmpty()) ? direct.label : low;
                    ctxMem().recordOpenApp(getContext(), nice, "");
                    setUiState(STATE_SPEAKING, nice + " khol rahi hoon...", "Opening " + nice);
                    final boolean isInsta2 = "instagram".equals(JarvisPhonePlugin.normalizeAppAlias(low));
                    speakAndThen(nice + " khol rahi hoon, " + callMe, new Runnable() {
                        @Override
                        public void run() {
                            keepSpeakingOnHide = false;
                            if (isInsta2 && sessionVisible) {
                                askDmTarget();
                            } else {
                                hide();
                            }
                        }
                    });
                    return;
                }
                keepSpeakingOnHide = false;
            }

            // 13B. Low STT confidence (< 0.6) -> Hinglish confirmation before giving up
            if (!confirmedAlready && topConfidence > 0f && topConfidence < MiniFixes.LOW_CONFIDENCE_THRESHOLD && low.length() >= 2) {
                askConfirmHeard(spokenRaw, allMatches, null, CONV_NONE);
                return;
            }

            // 13C. User just confirmed or auto-corrected a short phrase (like "pal pal") -> offer "Gaana chalau ya search karun?"
            if ((confirmedAlready || fixWasAutoApplied) && MiniNlu.isSafeAppCandidate(low) && low.length() >= 2) {
                askDisambiguate(
                        "Gaana chalau ya search karun?",
                        low,
                        "gaana chalao " + low,
                        "yahan search karo " + low,
                        MiniNlu.IntentType.PLAY_SONG,
                        MiniNlu.IntentType.SEARCH_IN_APP
                );
                return;
            }

            // 14. Unknown command -> NEVER launch bogus song search or bogus app error! Show BUILD_TAG + offer Google search
            Log.d(TAG, "Step 14 fallback unknown: raw='" + spokenRaw + "'");
            if (low.split("\\s+").length >= 2) {
                pendingSearch = spokenRaw;
                convState = CONV_CONFIRM_SEARCH;
                replyAndListenAgain("Samajh nahi aaya, kya karna hai " + callMe + "? (" + BUILD_TAG + "). Google par search karun? Haan ya nahi");
            } else {
                replyAndStay("Samajh nahi aaya, kya karna hai " + callMe + "? (" + BUILD_TAG + "). Dobara bolo ya orb tap karo");
            }
        }

        private MiniFixes fixesMem() {
            return MiniFixes.get(getContext());
        }

        private void askConfirmHeard(String bestGuess, List<String> matches, String fixKey, int prevState) {
            pendingConfirmRaw = bestGuess;
            pendingConfirmMatches = matches;
            pendingConfirmFixKey = fixKey;
            pendingConfirmPrevState = prevState;
            convState = CONV_CONFIRM_HEARD;
            replyAndListenAgain("Kya aapne '" + bestGuess + "' bola? Haan ya nahi");
        }

        private void askDisambiguate(String prompt, String query, String optA, String optB,
                                     MiniNlu.IntentType typeA, MiniNlu.IntentType typeB) {
            pendingDisambigQuery = query;
            pendingDisambigOptionA = optA;
            pendingDisambigOptionB = optB;
            pendingDisambigTypeA = typeA != null ? typeA : MiniNlu.IntentType.UNKNOWN;
            pendingDisambigTypeB = typeB != null ? typeB : MiniNlu.IntentType.UNKNOWN;
            convState = CONV_DISAMBIGUATE;
            Log.d(TAG, "CONV_DISAMBIGUATE prompt='" + prompt + "' q='" + query + "' A=" + pendingDisambigTypeA + " B=" + pendingDisambigTypeB);
            replyAndListenAgain(prompt);
        }

        private void handleUserCorrectionStatement(String correctedText) {
            String prevHeard = fixesMem().getLastHeardRaw();
            resetConversation();
            if (prevHeard != null && !prevHeard.isEmpty() && !prevHeard.equalsIgnoreCase(correctedText)) {
                MiniFixes.FixEntry saved = fixesMem().learnCorrection(getContext(), prevHeard, correctedText);
                if (saved != null) {
                    Log.d(TAG, "Correction saved: '" + saved.heard + "' -> '" + saved.correct + "'");
                    MiniNlu.Intent corrIntent = MiniNlu.classify(correctedText);
                    if (corrIntent.type != MiniNlu.IntentType.UNKNOWN) {
                        handleVoiceCommand(correctedText, null, (float[]) null, true);
                        return;
                    }
                    // Short phrase correction like "nahi, maine pal pal bola tha" -> acknowledge & ask song vs search
                    askDisambiguate(
                            "Samajh gayi " + callMe + ", yaad rakh liya: '" + saved.heard + "' matlab '" + saved.correct + "'. Gaana chalau ya search karun?",
                            correctedText,
                            "gaana chalao " + correctedText,
                            "yahan search karo " + correctedText,
                            MiniNlu.IntentType.PLAY_SONG,
                            MiniNlu.IntentType.SEARCH_IN_APP
                    );
                    return;
                }
            }
            // No previous heard text recorded yet -> still run the corrected command cleanly
            handleVoiceCommand(correctedText, null, (float[]) null, true);
        }

        private void executeDisambiguatedSearch(final String query) {
            if (query == null || query.trim().isEmpty()) {
                replyAndStay("Kya search karun " + callMe + "?");
                return;
            }
            String pk = currentMediaPkg();
            if (AccessState.isConnected(getContext()) && pk != null && !pk.isEmpty()) {
                executeInAppSearch(query);
                return;
            }
            ctxMem().recordSearch(getContext(), "google", query, true);
            replyAndRun(query + " Google par search kar rahi hoon", new Runnable() {
                @Override
                public void run() {
                    try {
                        Intent i = new Intent(Intent.ACTION_VIEW,
                                Uri.parse("https://www.google.com/search?q=" + URLEncoder.encode(query, "UTF-8")));
                        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        getContext().startActivity(i);
                    } catch (Exception ignored) {
                    }
                    hide();
                }
            });
        }

        private MiniContext ctxMem() {
            return MiniContext.get(getContext());
        }

        private void syncContextOnShow() {
            MiniContext mc = ctxMem();
            if (JarvisAccessibilityService.lastExternalPkg != null && !JarvisAccessibilityService.lastExternalPkg.isEmpty()) {
                mc.setForegroundPackage(getContext(), JarvisAccessibilityService.lastExternalPkg);
            }
            lastPickIndex = mc.getLastPickedIndex();
            if (lastMusicApp == null && !mc.getLastMusicAppPkg().isEmpty()) {
                String lbl = !mc.getLastMusicAppLabel().isEmpty() ? mc.getLastMusicAppLabel() : "YouTube";
                String knd = !mc.getLastMusicAppKind().isEmpty() ? mc.getLastMusicAppKind() : "youtube";
                lastMusicApp = new JarvisPhonePlugin.MusicApp(mc.getLastMusicAppPkg(), lbl, knd);
            }
        }

        private void handleResetContextCommand() {
            ctxMem().clear(getContext());
            resetConversation();
            lastMusicApp = null;
            lastPickIndex = -1;
            Log.d(TAG, "MiniContext cleared by voice command");
            replyAndStay("Theek hai " + callMe + ", maine sab bhool diya hai. Context clear ho gaya!");
        }

        private void handlePlayLastRefItem(String rawLow) {
            MiniContext mc = ctxMem();
            MiniContext.HistoryItem last = mc.getLastAction();
            boolean saidWahi = rawLow != null && rawLow.matches(".*\\b(wahi|wohi|vahi|vohi|same)\\b.*");
            if (saidWahi && last != null && MiniContext.ACTION_PLAY_SONG.equals(last.action) && !mc.getLastPlayedSong().isEmpty()) {
                replayLastSong(null);
                return;
            }
            String fg = currentMediaPkg();
            boolean onMediaApp = fg != null && (fg.contains("youtube") || fg.contains("spotify")
                    || fg.contains("saavn") || fg.contains("wynk") || fg.contains("gaana"));
            if (!onMediaApp && last != null && MiniContext.ACTION_OPEN_APP.equals(last.action) && !last.app.isEmpty()) {
                reopenAppFromContext(last.app);
                return;
            }
            if (mc.getLastPickedIndex() >= 0) {
                pickMedia(mc.getLastPickedIndex());
                return;
            }
            if (last != null && MiniContext.ACTION_PLAY_SONG.equals(last.action) && !mc.getLastPlayedSong().isEmpty()) {
                replayLastSong(null);
                return;
            }
            pickMedia(0);
        }

        private void handleRepeatLastAction() {
            MiniContext mc = ctxMem();
            MiniContext.HistoryItem last = mc.getLastAction();
            if (last == null) {
                if (!lastSpoken.isEmpty()) {
                    replyAndStay(lastSpoken);
                } else {
                    replyAndStay("Abhi koi pichla action yaad nahi hai " + callMe);
                }
                return;
            }
            Log.d(TAG, "handleRepeatLastAction: action=" + last.action);
            if (MiniContext.ACTION_PLAY_SONG.equals(last.action)) {
                replayLastSong(null);
                return;
            }
            if (MiniContext.ACTION_OPEN_APP.equals(last.action) && !last.app.isEmpty()) {
                reopenAppFromContext(last.app);
                return;
            }
            if (MiniContext.ACTION_PICK_ITEM.equals(last.action)) {
                pickMedia(last.index >= 0 ? last.index : 0);
                return;
            }
            if (MiniContext.ACTION_SEND_MESSAGE.equals(last.action)) {
                String txt = mc.getLastMessageText();
                if (!last.contact.isEmpty() && !txt.isEmpty()) {
                    pendingDmPlatform = "whatsapp".equals(last.platform) ? "whatsapp" : "instagram";
                    startDmFlow(last.contact, txt);
                } else {
                    replyAndStay("Pichla message clear ho chuka hai " + callMe);
                }
                return;
            }
            if (MiniContext.ACTION_SEARCH_IN_APP.equals(last.action) && !last.query.isEmpty()) {
                executeInAppSearch(last.query);
                return;
            }
            if (MiniContext.ACTION_WEB_SEARCH.equals(last.action) && !last.query.isEmpty()) {
                final String q = last.query;
                replyAndRun("Google par " + q + " dobara search kar rahi hoon", new Runnable() {
                    @Override
                    public void run() {
                        try {
                            Intent i = new Intent(Intent.ACTION_VIEW,
                                    Uri.parse("https://www.google.com/search?q=" + URLEncoder.encode(q, "UTF-8")));
                            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            getContext().startActivity(i);
                        } catch (Exception ignored) {
                        }
                        hide();
                    }
                });
                return;
            }
            replyAndStay("Repeat karne ke liye pichla action context me nahi mila " + callMe);
        }

        private void replayLastSong(String requestedAppSlot) {
            MiniContext mc = ctxMem();
            String songQ = mc.getLastPlayedSong();
            String songLbl = mc.getLastPlayedSongLabel();
            if (songQ.isEmpty()) {
                replyAndListenAgain("Abhi koi pichla gaana yaad nahi hai " + callMe + ". Kaunsa gaana chalau?");
                return;
            }
            List<JarvisPhonePlugin.MusicApp> installed = JarvisPhonePlugin.findInstalledMusicApps(getContext());
            JarvisPhonePlugin.MusicApp target = null;
            if (requestedAppSlot != null && !requestedAppSlot.isEmpty() && installed != null) {
                target = JarvisPhonePlugin.matchMusicAppInSpeech(requestedAppSlot, installed, true);
            }
            if (target == null && lastMusicApp != null) {
                target = lastMusicApp;
            }
            if (target == null && !mc.getLastMusicAppPkg().isEmpty()) {
                target = new JarvisPhonePlugin.MusicApp(
                        mc.getLastMusicAppPkg(),
                        mc.getLastMusicAppLabel().isEmpty() ? "YouTube" : mc.getLastMusicAppLabel(),
                        mc.getLastMusicAppKind().isEmpty() ? "youtube" : mc.getLastMusicAppKind());
            }
            if (target == null && installed != null && !installed.isEmpty()) {
                target = installed.get(0);
            }
            if (target == null) {
                target = new JarvisPhonePlugin.MusicApp("com.google.android.youtube", "YouTube", "youtube");
            }
            Log.d(TAG, "replayLastSong: app=" + target.label + " song='" + songQ + "'");
            executeMusicPlay(target, songQ, songLbl.isEmpty() ? songQ : songLbl);
        }

        private void reopenAppFromContext(String appName) {
            if (appName == null || appName.isEmpty()) {
                replyAndStay("Pichla app yaad nahi hai " + callMe);
                return;
            }
            keepSpeakingOnHide = true;
            JarvisPhonePlugin.ActionResult res = JarvisPhonePlugin.openAppStatic(getContext(), appName);
            if (res.ok) {
                String nice = (res.label != null && !res.label.isEmpty()) ? res.label : appName;
                ctxMem().recordOpenApp(getContext(), nice, "");
                setUiState(STATE_SPEAKING, nice + " dobara khol rahi hoon...", "Opening " + nice);
                speakAndThen(nice + " khol rahi hoon, " + callMe, new Runnable() {
                    @Override
                    public void run() {
                        keepSpeakingOnHide = false;
                        hide();
                    }
                });
            } else {
                keepSpeakingOnHide = false;
                replyAndStay(res.message != null ? res.message : appName + " app phone me install nahi mila " + callMe);
            }
        }

        private int resolveVisibleItemIndex(String pos) {
            if (pos == null) return 0;
            String p = pos.toLowerCase(Locale.ROOT);
            if ("pehla".equals(p) || "first".equals(p)) return 0;
            if ("screen".equals(p) || "on_screen".equals(p)) return -3; // first fully visible non-ad row below previous pick
            if ("dusra".equals(p) || "second".equals(p)) return 1;
            if ("teesra".equals(p) || "third".equals(p)) return 2;
            if ("chautha".equals(p) || "fourth".equals(p)) return 3;
            if ("paanchva".equals(p) || "fifth".equals(p)) return 4;
            if ("last".equals(p)) return -2;
            if ("upar".equals(p) || "above".equals(p)) return ctxMem().nextAboveIndex();
            if ("neeche".equals(p) || "below".equals(p)) return ctxMem().nextBelowIndex();
            return 0;
        }

        private void executeScrollDirection(String direction, String rawLow) {
            if (!AccessState.isConnected(getContext())) {
                askAccessibility("Scroll aur swipe ke liye Accessibility on karo");
                return;
            }
            String d = direction == null ? "down" : direction.toLowerCase(Locale.ROOT);
            final boolean left = "left".equals(d);
            final boolean right = "right".equals(d);
            final boolean up = "up".equals(d);
            final boolean toTop = "top".equals(d);
            final boolean fast = rawLow != null && rawLow.matches(".*\\b(reel|reels|short|shorts|fast|tez|sabse)\\b.*");
            runAccessibilityActionAndFollowUp(null, new Runnable() {
                @Override
                public void run() {
                    JarvisAccessibilityService s = JarvisAccessibilityService.instance;
                    if (s == null) return;
                    if (left || right) {
                        s.swipeHorizontal(left);
                    } else if (toTop) {
                        s.scrollFast(true);
                        main.postDelayed(new Runnable() {
                            @Override
                            public void run() {
                                if (JarvisAccessibilityService.instance != null) {
                                    JarvisAccessibilityService.instance.scrollFast(true);
                                }
                                notifyFollowUp("Sabse upar aa gaya.");
                            }
                        }, 320L);
                        return;
                    } else if (fast) {
                        s.scrollFast(up);
                    } else {
                        s.scroll(up);
                    }
                    notifyFollowUp("Ho gaya.");
                }
            });
        }

        private void executeMediaControlAction(String action) {
            String a = action == null ? "" : action.toLowerCase(Locale.ROOT);
            if ("next".equals(a)) {
                pausedForListen = false;
                JarvisPhonePlugin.dispatchMediaStatic(getContext(), "next");
                replyAndDismiss("Agla gaana laga diya");
                return;
            }
            if ("prev".equals(a)) {
                pausedForListen = false;
                JarvisPhonePlugin.dispatchMediaStatic(getContext(), "prev");
                replyAndDismiss("Pichla gaana laga diya");
                return;
            }
            if ("resume".equals(a)) {
                if (pausedForListen) {
                    resumeIfPaused();
                } else {
                    JarvisPhonePlugin.dispatchMediaStatic(getContext(), "play");
                }
                replyAndDismiss("Ho gaya " + callMe);
                return;
            }
            // pause / toggle
            if (pausedForListen) {
                pausedForListen = false;
            } else {
                JarvisPhonePlugin.dispatchMediaStatic(getContext(), "toggle");
            }
            replyAndDismiss("Ho gaya " + callMe);
        }

        private void handleStatusDebugCommand() {
            JarvisAccessibilityService acd = JarvisAccessibilityService.instance;
            AccessState.State accState = AccessState.detect(getContext());
            String fg = JarvisAccessibilityService.lastExternalPkg != null && !JarvisAccessibilityService.lastExternalPkg.isEmpty()
                    ? JarvisAccessibilityService.lastExternalPkg : "none";
            String rep;
            if (accState == AccessState.State.CONNECTED && acd != null) {
                rep = BUILD_TAG + ". " + acd.diagnose(null);
                Log.d(TAG, "status command: " + rep);
                replyAndStay(rep);
            } else if (accState == AccessState.State.ENABLED_BUT_NOT_CONNECTED) {
                rep = BUILD_TAG + ". AccessState: ENABLED_BUT_NOT_CONNECTED, foreground: " + fg
                        + ". Accessibility on dikh rahi hai par connect nahi hui. Jarvis ko ek baar off karke phir on karo.";
                Log.d(TAG, "status command: " + rep);
                askAccessibility(rep);
            } else {
                rep = BUILD_TAG + ". AccessState: DISABLED_OR_RESTRICTED, foreground: " + fg
                        + ". Step 1: App Info -> three dots -> Allow restricted settings. Step 2: Accessibility -> Jarvis ON karo. Step 3: Wapas aakar status check karo. Har naya APK install karne ke baad ye dobara karna padta hai.";
                Log.d(TAG, "status command: " + rep);
                askAccessibility(rep);
            }
        }

        private void executeInAppSearch(final String qq) {
            if (!AccessState.isConnected(getContext())) {
                askAccessibility("Accessibility connect nahi hai — search ke liye Jarvis Accessibility on karo");
                return;
            }
            final String pk2 = currentMediaPkg();
            if (pk2 == null || pk2.isEmpty()) {
                replyAndStay("Koi foreground app nahi mila — pehle koi app kholo " + callMe);
                return;
            }
            final Context appCtx = getContext().getApplicationContext();
            ctxMem().recordSearch(appCtx, pk2, qq, false);
            lastPickIndex = -1;
            keepSpeakingOnHide = true;
            setUiState(STATE_WORKING, "Search kar rahi hoon: " + qq, "Search");
            speakAndThen(qq + " search kar rahi hoon", null);
            main.postDelayed(new Runnable() {
                @Override
                public void run() {
                    if (sessionVisible) hide();
                    JarvisPhonePlugin.searchInAppStatic(appCtx, main, pk2, qq, new JarvisPhonePlugin.DmCallback() {
                        @Override
                        public void done(boolean ok, String message) {
                            keepSpeakingOnHide = false;
                            lastPickIndex = -1;
                            String outMsg = ok ? "Search kar diya." : (message != null ? message + "." : "Search box nahi mila.");
                            if (!JarvisInteractionService.triggerFollowUp(outMsg, true) && sessionVisible) {
                                askNext(outMsg);
                            }
                        }
                    });
                }
            }, 220L);
        }

        /* ---------------- Interactive Multi-Turn Music Assistant & STT Fuzzy Helpers ---------------- */

        private String normalizeSpeech(String raw) {
            if (raw == null) return "";
            String s = raw.toLowerCase(Locale.ROOT)
                    // Decimal point inside numbers (e.g. "2.5 plus 3.5") ko bachao
                    .replaceAll("(\\d)\\.(\\d)", "$1dotnumx$2")
                    .replaceAll("[^a-z0-9\\s+]", " ")
                    .replace("dotnumx", ".")
                    .replaceAll("\\s+", " ")
                    .trim();
            s = s.replaceFirst("^(?:hey|ok|okay|hi|hello|oye|suno)\\s+(?:mini|jarvis)\\s+", "");
            s = s.replaceFirst("^(?:mini|jarvis)\\s+", "").trim();
            // Common Hinglish STT phonetic fixes for commands
            s = s.replaceAll("\\b(dibag|debag|deebag|d\\s*bug|de\\s*bug)\\b", "debug");
            s = s.replaceAll("\\b(stetas|statas|stetus)\\b", "status");
            s = s.replaceAll("\\b(dayagnos|diagnos)\\b", "diagnose");
            return s;
        }

        private boolean isStatusOrDebugCommand(String low, List<String> normMatches) {
            List<String> check = new ArrayList<String>();
            if (low != null && !low.isEmpty()) check.add(low);
            if (normMatches != null) {
                for (String m : normMatches) {
                    if (m != null && !m.isEmpty() && !check.contains(m)) check.add(m);
                }
            }
            String[] fuzzyKeys = {"debug", "diagnose", "status"};
            for (String cand : check) {
                if (cand.matches("^(debug|diagnose|status|check\\s*karo|kya\\s*problem|kya\\s*dikh\\s*raha|build\\s*tag|mini\\s*status|mini\\s*debug)$")) {
                    return true;
                }
                if (cand.split("\\s+").length == 1 && cand.length() >= 4) {
                    for (String k : fuzzyKeys) {
                        int maxD = k.length() <= 5 ? 1 : 2;
                        if (JarvisAccessibilityService.levenshtein(cand, k) <= maxD) {
                            return true;
                        }
                    }
                }
            }
            return false;
        }

        private String pickBestNBestCandidate(List<String> normMatches) {
            if (normMatches == null || normMatches.size() <= 1) return null;
            String first = normMatches.get(0);
            if (looksLikeKnownCommand(first)) return first;
            for (int i = 1; i < normMatches.size(); i++) {
                String alt = normMatches.get(i);
                if (looksLikeKnownCommand(alt)) {
                    return alt;
                }
            }
            return first;
        }

        private boolean looksLikeKnownCommand(String low) {
            if (low == null || low.isEmpty()) return false;
            if (low.matches("^(debug|diagnose|status|check\\s*karo|help|madad|bye|band\\s*karo|cancel|back|pause|resume|next|screenshot|torch).*")) {
                return true;
            }
            if (low.matches(".*\\b(gaana|gana|song|music|youtube|vanced|revanced|spotify|jiosaavn|wynk|instagram|insta|whatsapp|timer|alarm|volume|torch|screenshot|mausam|weather|message|bhej|search|kholo|open)\\b.*")) {
                return true;
            }
            if (ordinalIndex(low) != -1) return true;
            return false;
        }

        private boolean isMediaStopOrReplaceCommand(String low) {
            if (low == null) return false;
            if (low.matches(".*\\b(pause|roko|ruko|band\\s*karo|good\\s*night|shubh\\s*ratri)\\b.*")) return true;
            if (low.matches(".*\\b(gaana|gana|gane|gaane|song|songs|music|youtube|vanced|revanced|spotify|chalao|chala\\s*do|play)\\b.*")) return true;
            if (ordinalIndex(low) != -1) return true;
            return false;
        }

        private void resetConversation() {
            convState = CONV_NONE;
            detectedMusicApps = new ArrayList<JarvisPhonePlugin.MusicApp>();
            pendingMusicApp = null;
            pendingMusicQuery = null;
            pendingMusicLabel = null;
            pendingDmName = null;
            pendingDmText = null;
            pendingDmPlatform = "instagram";
            pendingSearch = null;
            pendingConfirmRaw = null;
            pendingConfirmMatches = null;
            pendingConfirmFixKey = null;
            pendingConfirmPrevState = CONV_NONE;
            pendingDisambigQuery = null;
            pendingDisambigOptionA = null;
            pendingDisambigOptionB = null;
            pendingDisambigTypeA = MiniNlu.IntentType.UNKNOWN;
            pendingDisambigTypeB = MiniNlu.IntentType.UNKNOWN;
            hideQuickChips();
            hideCommandCatalog();
        }

        private JarvisPhonePlugin.MusicApp findMusicAppAcrossMatches(
                List<String> normMatches, List<JarvisPhonePlugin.MusicApp> installed, boolean selectionMode) {
            if (normMatches == null || installed == null || installed.isEmpty()) return null;
            for (String m : normMatches) {
                JarvisPhonePlugin.MusicApp hit = JarvisPhonePlugin.matchMusicAppInSpeech(m, installed, selectionMode);
                if (hit != null) return hit;
            }
            return null;
        }

        private String formatMusicAppsForSpeech(List<JarvisPhonePlugin.MusicApp> apps) {
            if (apps == null || apps.isEmpty()) return "YouTube";
            int limit = Math.min(apps.size(), 4);
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < limit; i++) {
                if (i > 0) {
                    if (i == limit - 1) sb.append(" ya ");
                    else sb.append(", ");
                }
                sb.append(apps.get(i).label);
            }
            return sb.toString();
        }

        private void handleMusicAppSelectionReply(String low, List<String> normMatches) {
            JarvisPhonePlugin.MusicApp chosen = findMusicAppAcrossMatches(normMatches, detectedMusicApps, true);

            // Ordinal / "kuch bhi" shortcuts ("pehla", "doosra", "first", "second", "koi bhi")
            if (chosen == null && !detectedMusicApps.isEmpty()) {
                if (low.matches(".*\\b(pehla|pehle|first|1|one|kuch\\s*bhi|koi\\s*bhi|apne\\s*hisab|apna\\s*hisab)\\b.*")) {
                    chosen = detectedMusicApps.get(0);
                } else if (detectedMusicApps.size() > 1 && low.matches(".*\\b(doosra|dusra|second|2|two)\\b.*")) {
                    chosen = detectedMusicApps.get(1);
                } else if (detectedMusicApps.size() > 2 && low.matches(".*\\b(teesra|tisra|third|3|three)\\b.*")) {
                    chosen = detectedMusicApps.get(2);
                } else if (detectedMusicApps.size() > 3 && low.matches(".*\\b(chautha|fourth|4|four)\\b.*")) {
                    chosen = detectedMusicApps.get(3);
                }
            }

            if (chosen != null) {
                onMusicAppSelected(chosen);
                return;
            }

            // Re-prompt gently with installed apps and keep chips visible
            showMusicAppChips(detectedMusicApps);
            replyAndListenAgain("Samajh nahi aaya " + callMe + ", inme se kaunsa app? "
                    + formatMusicAppsForSpeech(detectedMusicApps));
        }

        private void onMusicAppSelected(JarvisPhonePlugin.MusicApp chosen) {
            if (pendingMusicQuery != null && !pendingMusicQuery.isEmpty()) {
                String q = pendingMusicQuery;
                String lbl = (pendingMusicLabel != null && !pendingMusicLabel.isEmpty()) ? pendingMusicLabel : q;
                executeMusicPlay(chosen, q, lbl);
            } else {
                askWhichSongForApp(chosen);
            }
        }

        private void askWhichSongForApp(JarvisPhonePlugin.MusicApp app) {
            convState = CONV_ASK_MUSIC_SONG;
            pendingMusicApp = app;
            showSongSuggestionChips();
            replyAndListenAgain(app.label + " select kiya. Kaunsa gaana chalau " + callMe + "?");
        }

        private void handleMusicSongSelectionReply(String low, String spokenRaw) {
            JarvisPhonePlugin.MusicApp targetApp = pendingMusicApp != null
                    ? pendingMusicApp
                    : new JarvisPhonePlugin.MusicApp("com.google.android.youtube", "YouTube", "youtube");

            if (low.isEmpty()) {
                replyAndListenAgain("Kaunsa gaana chalau " + callMe + "? Koi singer ya Hindi song bolo");
                return;
            }

            String cleaned = extractMusicQuery(low);
            String specificPart = stripAutoPickAndMoodWords(cleaned);
            if (!specificPart.isEmpty()) {
                String[] parsed = formatSingerOrSongQuery(specificPart, low);
                executeMusicPlay(targetApp, parsed[0], parsed[1]);
                return;
            }
            if (isAutoPickPhrase(low) || cleaned.isEmpty()) {
                String picked = pickCuratedSong(low);
                executeMusicPlay(targetApp, picked, picked);
                return;
            }

            String[] parsed = formatSingerOrSongQuery(cleaned, low);
            executeMusicPlay(targetApp, parsed[0], parsed[1]);
        }

        private String stripAutoPickAndMoodWords(String cleaned) {
            if (cleaned == null) return "";
            return cleaned
                    .replaceAll("\\b(kuch|kuchh|koi|koie|apne|apna|apni|hisab|hesab|marzi|tumhari|jo|accha|acha|pasand|lage|anything|any|random|surprise|khud|hindi|bengali|bangla|punjabi|panjabi|english|romantic|love|sad|party|dance|lofi|old|90s|retro|bhajan|chill|hit|hits|best|trending|latest|new|mix)\\b", " ")
                    .replaceAll("\\s+", " ")
                    .trim();
        }

        private void executeMusicPlay(final JarvisPhonePlugin.MusicApp app, final String query, String spokenLabel) {
            resetConversation();
            pausedForListen = false; // Naya gaana chal raha hai, purana resume mat karo
            final String showLabel = (spokenLabel != null && !spokenLabel.isEmpty()) ? spokenLabel : query;
            String msg = "Theek hai " + callMe + ", " + app.label + " par " + showLabel + " chala rahi hoon";
            keepSpeakingOnHide = true;
            setUiState(STATE_SPEAKING, app.label + " • " + showLabel, "Playing...");
            lastMusicApp = app;
            lastPickIndex = -1;
            ctxMem().recordPlaySong(getContext(), app.packageName, app.label, app.kind, query, showLabel);
            Log.d(TAG, "executeMusicPlay: app=" + app.label + " (" + app.packageName + ") q='" + query + "'");

            AccessState.State musicAccState = AccessState.detect(getContext());
            Log.d(TAG, "executeMusicPlay: accessState=" + musicAccState.name());
            if (musicAccState != AccessState.State.CONNECTED
                    && ("youtube".equals(app.kind) || "yt_music".equals(app.kind))) {
                // Bina Accessibility ke YouTube/Vanced sirf search khol sakte hain, video khud nahi chalta
                JarvisPhonePlugin.playInMusicAppStatic(getContext(), main, app, query);
                keepSpeakingOnHide = false;
                askAccessibility(app.label + " me search khul gaya, par video khud chalane ke liye Accessibility chalu karo " + callMe);
                return;
            }

            final Context appCtx = getContext().getApplicationContext();
            speakAndThen(msg, null);
            // Overlay ko chhupa do taaki YouTube/Vanced ka window 100% unobstructed rahe aur click/tap bilkul sahi lage
            main.postDelayed(new Runnable() {
                @Override
                public void run() {
                    if (sessionVisible) {
                        Log.d(TAG, "executeMusicPlay: hiding overlay for unobstructed YouTube/Vanced autoplay");
                        hide();
                    }
                    JarvisPhonePlugin.playInMusicAppStatic(appCtx, main, app, query, new JarvisPhonePlugin.DmCallback() {
                        @Override
                        public void done(boolean ok, String message) {
                            keepSpeakingOnHide = false;
                            if (ok) {
                                lastPickIndex = 0;
                                MiniContext.get(appCtx).setLastPickedIndex(appCtx, 0);
                            }
                            String follow = ok
                                    ? "Chala diya."
                                    : (message != null ? message + "." : "Search khul gaya.");
                            Log.d(TAG, "executeMusicPlay finished: ok=" + ok + " follow=" + follow);
                            if (!JarvisInteractionService.triggerFollowUp(follow, true) && sessionVisible) {
                                askNext(follow);
                            }
                        }
                    });
                }
            }, 220L);
        }

        private void executeMusicOpenOnly(final JarvisPhonePlugin.MusicApp app) {
            resetConversation();
            lastMusicApp = app;
            ctxMem().recordMusicAppOpen(getContext(), app.packageName, app.label, app.kind);
            keepSpeakingOnHide = true;
            setUiState(STATE_SPEAKING, app.label + " khol rahi hoon...", "Opening " + app.label);
            JarvisPhonePlugin.playInMusicAppStatic(getContext(), main, app, "");
            speakAndThen(app.label + " khol rahi hoon, " + callMe, new Runnable() {
                @Override
                public void run() {
                    keepSpeakingOnHide = false;
                    if (sessionVisible) askNext("");
                }
            });
        }

        /* ---------------- Instagram message + "aur kuch?" helpers ---------------- */

        /** "5 minute ka timer", "subah 6 baje alarm", "alarm 7 30 pm" */
        private boolean handleTimerOrAlarm(String low) {
            low = numWords(low);
            try {
                if (low.contains("timer")) {
                    java.util.regex.Matcher m = java.util.regex.Pattern
                            .compile("(\\d+)\\s*(second|sec|minute|min|mint|ghanta|ghante|hour|hr)").matcher(low);
                    int secs = 0;
                    while (m.find()) {
                        int n = Integer.parseInt(m.group(1));
                        String u = m.group(2);
                        if (u.startsWith("sec")) secs += n;
                        else if (u.startsWith("min")) secs += n * 60;
                        else secs += n * 3600;
                    }
                    if (secs <= 0) return false;
                    Intent i = new Intent(android.provider.AlarmClock.ACTION_SET_TIMER);
                    i.putExtra(android.provider.AlarmClock.EXTRA_LENGTH, secs);
                    i.putExtra(android.provider.AlarmClock.EXTRA_SKIP_UI, true);
                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    getContext().startActivity(i);
                    replyAndDismiss("Timer laga diya " + callMe);
                    return true;
                }
                java.util.regex.Matcher m = java.util.regex.Pattern
                        .compile("(\\d{1,2})(?:\\s*(?:[: ])\\s*(\\d{2}))?").matcher(low);
                if (!m.find()) return false;
                int h = Integer.parseInt(m.group(1));
                int min = m.group(2) != null ? Integer.parseInt(m.group(2)) : 0;
                boolean pm = low.matches(".*\\b(pm|shaam|sham|raat|dopahar|dophar)\\b.*");
                boolean am = low.matches(".*\\b(am|subah|savere)\\b.*");
                if (pm && h < 12) h += 12;
                if (am && h == 12) h = 0;
                if (h > 23 || min > 59) return false;
                Intent i = new Intent(android.provider.AlarmClock.ACTION_SET_ALARM);
                i.putExtra(android.provider.AlarmClock.EXTRA_HOUR, h);
                i.putExtra(android.provider.AlarmClock.EXTRA_MINUTES, min);
                i.putExtra(android.provider.AlarmClock.EXTRA_SKIP_UI, true);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(i);
                replyAndDismiss(String.format(Locale.ENGLISH, "Alarm %02d:%02d par laga diya %s", h, min, callMe));
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        private static final String NUMW = "ek|do|teen|char|chaar|paanch|panch|chhe|che|chah|saat|aath|nau|das|gyarah|barah|terah|chaudah|pandrah|solah|satrah|atharah|unnis|bees|pachees|tees|chalis|pachas|saath";
        private static final String NUMCTX = "minute|min|mint|second|sec|ghanta|ghante|hour|baje|plus|minus|guna|into|bhag|divide|times|jod|ghata|multiply|add";

        private int numValue(String w) {
            switch (w) {
                case "ek": return 1; case "do": return 2; case "teen": return 3;
                case "char": case "chaar": return 4; case "paanch": case "panch": return 5;
                case "chhe": case "che": case "chah": return 6; case "saat": return 7;
                case "aath": return 8; case "nau": return 9; case "das": return 10;
                case "gyarah": return 11; case "barah": return 12; case "terah": return 13;
                case "chaudah": return 14; case "pandrah": return 15; case "solah": return 16;
                case "satrah": return 17; case "atharah": return 18; case "unnis": return 19;
                case "bees": return 20; case "pachees": return 25; case "tees": return 30;
                case "chalis": return 40; case "pachas": return 50; case "saath": return 60;
                default: return -1;
            }
        }

        /** "paanch minute ka timer" -> "5 minute ka timer"; "do" tabhi number banta hai jab unit/operator saath ho. */
        private String numWords(String in) {
            if (in == null) return "";
            Matcher m1 = Pattern.compile("\\b(" + NUMW + ")\\b(?=\\s*(?:" + NUMCTX + "|\\+))").matcher(in);
            StringBuffer sb = new StringBuffer();
            while (m1.find()) {
                m1.appendReplacement(sb, String.valueOf(numValue(m1.group(1))));
            }
            m1.appendTail(sb);
            Matcher m2 = Pattern.compile("\\b(plus|minus|guna|into|bhag|divide|times|jod|ghata|multiply|add)\\s+(" + NUMW + ")\\b").matcher(sb.toString());
            StringBuffer sb2 = new StringBuffer();
            while (m2.find()) {
                m2.appendReplacement(sb2, m2.group(1) + " " + numValue(m2.group(2)));
            }
            m2.appendTail(sb2);
            return sb2.toString();
        }

        private String currentMediaPkg() {
            JarvisAccessibilityService ac = JarvisAccessibilityService.instance;
            if (ac != null) {
                String live = ac.detectForegroundPackage();
                if (live != null && !live.isEmpty()) return live;
            }
            if (JarvisAccessibilityService.lastExternalPkg != null && !JarvisAccessibilityService.lastExternalPkg.isEmpty()) {
                return JarvisAccessibilityService.lastExternalPkg;
            }
            if (lastMusicApp != null && lastMusicApp.packageName != null) {
                return lastMusicApp.packageName;
            }
            return "";
        }

        private String formatMediaOptionsPrompt(List<String> ts) {
            String[] nm = {"Pehla", "Dusra", "Teesra", "Chautha"};
            StringBuilder sbT = new StringBuilder();
            int lim = Math.min(ts.size(), nm.length);
            for (int i = 0; i < lim; i++) {
                sbT.append(nm[i]).append(": ").append(ts.get(i)).append(". ");
            }
            sbT.append("Kaunsa chalau? Pehla, dusra, teesra ya chautha bolo.");
            return sbT.toString();
        }

        /** "options batao": first 4 non-ad titles padhta hai (overlay occlude kare to hide-and-read fallback karta hai) aur CONV_PICK_RESULT me sunta hai. */
        private void readMediaOptionsAndAsk() {
            JarvisAccessibilityService ac = JarvisAccessibilityService.instance;
            if (!AccessState.isConnected(getContext()) || ac == null) {
                askAccessibility("Results padhne ke liye Accessibility chalu karo " + callMe);
                return;
            }
            final String pkNow = currentMediaPkg();
            List<String> ts = ac.mediaTitles(pkNow, 4);
            Log.d(TAG, "optionsBatao: immediate read pkg=" + pkNow + " count=" + ts.size());
            if (!ts.isEmpty()) {
                convState = CONV_PICK_RESULT;
                replyAndListenAgain(formatMediaOptionsPrompt(ts));
                return;
            }
            // Agar Mini overlay ki wajah se target window occluded thi, to hide karke unobstructed read karo aur re-open karo
            if (sessionVisible) {
                Log.d(TAG, "optionsBatao: empty while overlay visible, hiding overlay to read unobstructed");
                keepSpeakingOnHide = true;
                pausedForListen = false;
                hide();
                main.postDelayed(new Runnable() {
                    @Override
                    public void run() {
                        JarvisAccessibilityService ac2 = JarvisAccessibilityService.instance;
                        String pk2 = currentMediaPkg();
                        List<String> ts2 = ac2 != null ? ac2.mediaTitles(pk2, 4) : new ArrayList<String>();
                        Log.d(TAG, "optionsBatao: unobstructed read pkg=" + pk2 + " count=" + ts2.size());
                        keepSpeakingOnHide = false;
                        if (ts2.isEmpty()) {
                            String emptyMsg = "Abhi koi video list me nahi dikh raha " + callMe + ". YouTube ya koi video list kholo, phir options batao bolo.";
                            if (!JarvisInteractionService.triggerFollowUp(emptyMsg, false) && sessionVisible) {
                                replyAndStay(emptyMsg);
                            }
                        } else {
                            String prompt = formatMediaOptionsPrompt(ts2);
                            if (!JarvisInteractionService.triggerFollowUp(prompt, false, CONV_PICK_RESULT) && sessionVisible) {
                                convState = CONV_PICK_RESULT;
                                replyAndListenAgain(prompt);
                            }
                        }
                    }
                }, 320L);
            } else {
                replyAndStay("Abhi koi video list me nahi dikh raha " + callMe);
            }
        }

        /** pehla=0, dusra=1 ... ; upar wala / neeche wala lastPickIndex se; koi nahi = -1 */
        private int ordinalIndex(String low) {
            if (low == null || low.split("\\s+").length > 7) return -1;
            if (low.matches(".*\\d.*") || low.matches(".*\\b(timer|alarm|minute|min|ghanta|ghante|baje)\\b.*")) return -1;
            if (low.matches(".*\\b(pehla|pehle|pahla|first|1st)\\b.*")) return 0;
            if (low.matches(".*\\b(dusra|doosra|dusre|doosre|second|2nd)\\b.*")) return 1;
            if (low.matches(".*\\b(teesra|tisra|teesre|third|3rd)\\b.*")) return 2;
            if (low.matches(".*\\b(chautha|chotha|chauthe|fourth|4th)\\b.*")) return 3;
            if (low.matches(".*\\b(paanchva|panchva|paanchwa|fifth|5th)\\b.*")) return 4;
            if (low.matches(".*\\b(last|aakhiri|aakhri|akhri|sabse\\s*neeche|sabse\\s*niche)\\b.*")) return -2;
            if (low.matches(".*\\b(upar|ooper|upper)\\s*(wala|wali|waala)\\b.*")) {
                return ctxMem().nextAboveIndex();
            }
            if (low.matches(".*\\b(neeche|niche)\\s*(wala|wali|waala)\\b.*|.*\\b(agla|agle|next)\\s*(result|wala|waala)\\b.*")) {
                return ctxMem().nextBelowIndex();
            }
            return -1;
        }

        /**
         * Screen ki list me idx-wala non-ad video chalata hai:
         * 1. Mini overlay ko hide() karta hai taaki target app window bilkul unobstructed rahe.
         * 2. Layer (a)-(e) se target non-ad row click/tap karta hai (-3 = screen visible below last pick, -2 = last).
         * 3. Layer (f): 1.5s baad verifyPlayerOpened() check karta hai; fail ho to alternate strategy se EK baar retry karta hai.
         * 4. Baad me VoiceInteractionService.showSession() ke zariye "Chala diya. Aur kuch karna hai?" ke saath wapas aata hai.
         */
        private void pickMedia(final int idx) {
            if (!AccessState.isConnected(getContext())) {
                askAccessibility("Video chalane ke liye Accessibility chalu karo " + callMe);
                return;
            }
            pausedForListen = false;
            final Context appCtx = getContext().getApplicationContext();
            final int prevPicked = Math.max(lastPickIndex, MiniContext.get(appCtx).getLastPickedIndex());
            Log.d(TAG, "pickMedia: start reqIdx=" + idx + " prevPicked=" + prevPicked + " sessionVisible=" + sessionVisible);
            keepSpeakingOnHide = true;
            if (sessionVisible) hide();
            main.postDelayed(new Runnable() {
                @Override
                public void run() {
                    final JarvisAccessibilityService ac = JarvisAccessibilityService.instance;
                    if (ac == null) {
                        keepSpeakingOnHide = false;
                        Log.d(TAG, "pickMedia: accessibility instance became null");
                        String err = "Accessibility disconnect ho gayi " + callMe + ". Ek baar status check karo.";
                        if (!JarvisInteractionService.triggerFollowUp(err, false) && sessionVisible) {
                            replyAndStay(err);
                        }
                        return;
                    }
                    final String pk = currentMediaPkg();
                    final String beforeSig = ac.mediaScreenSignature(pk);
                    final int targetIdx = (idx == -3) ? ac.resolveScreenVisibleIndex(pk, prevPicked) : idx;
                    Log.d(TAG, "pickMedia: unobstructed pkg=" + pk + " reqIdx=" + idx + " targetIdx=" + targetIdx + " beforeSig=" + beforeSig);

                    final JarvisAccessibilityService.MediaClickResult res1 = ac.clickNthMediaWithStrategy(pk, targetIdx, false);
                    boolean dispatched1 = res1.dispatched;
                    String strat1 = res1.strategyUsed;
                    if (!dispatched1 && targetIdx == 0 && res1.totalRows == 0) {
                        Log.d(TAG, "pickMedia: 0 rows detected, trying relative fallback tap for pkg=" + pk);
                        dispatched1 = ac.tapRelativeIfPackage(pk, 0.50f, 0.34f);
                        if (dispatched1) strat1 = "relative_tap";
                    }
                    Log.d(TAG, "pickMedia: attempt1 dispatched=" + dispatched1 + " strategy=" + strat1
                            + " resolvedIdx=" + res1.resolvedIdx + " rows=" + res1.totalRows + " title='" + res1.title + "'");

                    if (!dispatched1) {
                        keepSpeakingOnHide = false;
                        String failMsg = "Wo video list me nahi dikh raha " + callMe + ". Neeche scroll karo bolo, ya status bolo";
                        if (!JarvisInteractionService.triggerFollowUp(failMsg, false) && sessionVisible) {
                            replyAndListenAgain(failMsg);
                        }
                        return;
                    }

                    final String usedStrat1 = strat1;
                    final int retryIdx = res1.resolvedIdx >= 0 ? res1.resolvedIdx : targetIdx;
                    final Rect savedBounds = res1.bounds;

                    // Layer (f): Wait 1.5s and verify player opened; if not, retry ONCE with alternate strategy
                    main.postDelayed(new Runnable() {
                        @Override
                        public void run() {
                            JarvisAccessibilityService acVerify = JarvisAccessibilityService.instance;
                            boolean opened1 = acVerify != null && acVerify.verifyPlayerOpened(pk, beforeSig);
                            Log.d(TAG, "pickMedia: verify1(1.5s) pkg=" + pk + " opened=" + opened1 + " strategy1=" + usedStrat1);
                            if (opened1) {
                                int picked = Math.max(0, retryIdx);
                                lastPickIndex = picked;
                                MiniContext.get(appCtx).recordPickItem(appCtx, pk, picked);
                                keepSpeakingOnHide = false;
                                if (!JarvisInteractionService.triggerFollowUp("Chala diya.", true) && sessionVisible) {
                                    askNext("Chala diya.");
                                }
                                return;
                            }

                            // Retry ONCE with alternate strategy (if attempt1 was action_click -> gesture tap; if gesture -> action_click)
                            final boolean altPreferGesture = !"gesture_center".equals(usedStrat1);
                            Log.d(TAG, "pickMedia: verify1 failed -> retrying ONCE with altPreferGesture=" + altPreferGesture + " idx=" + retryIdx);
                            boolean dispatched2 = false;
                            int resolved2 = retryIdx;
                            if (acVerify != null) {
                                JarvisAccessibilityService.MediaClickResult res2 = acVerify.clickNthMediaWithStrategy(pk, retryIdx, altPreferGesture);
                                dispatched2 = res2.dispatched;
                                if (res2.resolvedIdx >= 0) resolved2 = res2.resolvedIdx;
                                if (!dispatched2 && savedBounds != null && savedBounds.width() > 8) {
                                    dispatched2 = acVerify.tapRowBounds(savedBounds, true);
                                }
                                Log.d(TAG, "pickMedia: attempt2 dispatched=" + dispatched2 + " strategy=" + res2.strategyUsed + " resolvedIdx=" + resolved2);
                            }

                            if (!dispatched2) {
                                keepSpeakingOnHide = false;
                                String failMsg = "Video click nahi ho paya " + callMe + ". Options batao bolo ya thoda scroll karo.";
                                if (!JarvisInteractionService.triggerFollowUp(failMsg, false) && sessionVisible) {
                                    replyAndListenAgain(failMsg);
                                }
                                return;
                            }

                            final int finalPicked = Math.max(0, resolved2);
                            main.postDelayed(new Runnable() {
                                @Override
                                public void run() {
                                    JarvisAccessibilityService acVerify2 = JarvisAccessibilityService.instance;
                                    boolean opened2 = acVerify2 != null && acVerify2.verifyPlayerOpened(pk, beforeSig);
                                    Log.d(TAG, "pickMedia: verify2(1.5s) pkg=" + pk + " opened=" + opened2);
                                    keepSpeakingOnHide = false;
                                    if (opened2) {
                                        lastPickIndex = finalPicked;
                                        MiniContext.get(appCtx).recordPickItem(appCtx, pk, finalPicked);
                                        if (!JarvisInteractionService.triggerFollowUp("Chala diya.", true) && sessionVisible) {
                                            askNext("Chala diya.");
                                        }
                                    } else {
                                        String failMsg = "Video par tap kiya par player nahi khula " + callMe + ". Options batao bolo ya thoda scroll karo.";
                                        if (!JarvisInteractionService.triggerFollowUp(failMsg, false) && sessionVisible) {
                                            replyAndListenAgain(failMsg);
                                        }
                                    }
                                }
                            }, 1500L);
                        }
                    }, 1500L);
                }
            }, 260L);
        }

        private void pauseMusicForListening() {
            try {
                if (audioManager != null && audioManager.isMusicActive() && !pausedForListen
                        && (tts == null || !tts.isSpeaking())) {
                    JarvisPhonePlugin.dispatchMediaStatic(getContext(), "pause");
                    pausedForListen = true;
                    Log.d(TAG, "pauseMusicForListening: paused active music");
                }
            } catch (Exception e) {
                Log.d(TAG, "pauseMusicForListening error: " + e.getMessage());
            }
        }

        private void resumeIfPaused() {
            if (!pausedForListen) return;
            pausedForListen = false;
            try {
                Log.d(TAG, "resumeIfPaused: resuming paused music");
                JarvisPhonePlugin.dispatchMediaStatic(getContext(), "play");
            } catch (Exception e) {
                Log.d(TAG, "resumeIfPaused error: " + e.getMessage());
            }
        }

        private void askNext(String prefix) {
            convState = CONV_ASK_NEXT;
            keepSpeakingOnHide = false;
            String p = (prefix == null || prefix.isEmpty()) ? "" : prefix + " ";
            // Gaana bajta ho to pause karo taaki mic gaane ki awaaz na pakde (Gemini jaisa)
            pauseMusicForListening();
            replyAndListenAgain(p + "Aur kuch karna hai " + callMe + "?");
        }

        private void askDmTarget() {
            convState = CONV_ASK_DM_TARGET;
            keepSpeakingOnHide = false;
            replyAndListenAgain("Kisko message karna hai " + callMe + "?");
        }

        private String cap(String s) {
            if (s == null || s.isEmpty()) return s;
            return Character.toUpperCase(s.charAt(0)) + s.substring(1);
        }

        /** "riya ko message karo" -> "riya" */
        private String cleanDmName(String low) {
            if (low == null) return "";
            return low.replaceAll("\\b(ko|ka|ke|ki|message|massage|msage|msg|sms|dm|text|karo|kar|karna|do|dena|de|bhejo|bhej|bhejna|vaj|send|likho|likh|bolo|bol|please|plz|insta|instagram|par|pe|me|mein|se|ek|aur|hai|hello)\\b", " ")
                    .replaceAll("\\s+", " ").trim();
        }

        /** "hello bhej do" -> "hello" (original spelling/case bachakar) */
        private String cleanDmText(String raw) {
            if (raw == null) return "";
            String t = raw.trim();
            t = t.replaceAll("(?i)\\s*\\b(?:bh?e+j|vaj|vej|bhaj)\\s*(?:do|de|dena|o|na)?\\s*$", "");
            t = t.replaceAll("(?i)\\s*\\b(?:likh\\s*do|likho|likh\\s*dena|bol\\s*do|bolo|send\\s*(?:it|karo|kar\\s*do)?|kar\\s*do|karo)\\s*$", "");
            t = t.replaceAll("\\s*(?:भेज\\s*दो|भेजो|भेज\\s*दें|लिख\\s*दो|लिखो|बोल\\s*दो)\\s*$", "");
            return t.trim();
        }

        /**
         * "riya ko message karo" -> naam mila, text poochho.
         * "riya ko hello bhej do" -> naam + text dono mile, seedha bhejo.
         */
        private boolean tryDirectDm(String low) {
            if (low == null) return false;
            boolean isWa = low.matches(".*\\b(whatsapp|watsapp|whats\\s*app)\\b.*");
            boolean hasDmIntent = low.matches(".*\\bko\\b.*\\b(message|massage|msage|msg|sms|dm|text|bhej\\w*|vaj|likh\\w*|whatsapp|watsapp)\\b.*");
            if (!hasDmIntent) return false;
            if (!isWa && low.matches(".*\\b(telegram|sms)\\b.*")) {
                replyAndStay("Abhi main Instagram aur WhatsApp par message bhej sakti hoon " + callMe);
                return true;
            }
            int idx = low.indexOf(" ko ");
            if (idx <= 0) return false;
            String namePart = low.substring(0, idx)
                    .replaceAll("\\b(whatsapp|watsapp|whats\\s*app|insta|instagram|par|pe|me|mein)\\b", " ");
            String name = cleanDmName(namePart);
            String rest = low.substring(idx + 4)
                    .replaceAll("\\b(message|massage|msage|msg|dm|text|insta|instagram|whatsapp|watsapp|whats\\s*app|par|pe|me|mein)\\b", " ")
                    .replaceAll("\\s+", " ").trim();
            String txt = cleanDmText(rest);
            txt = txt.replaceAll("\\b(karo|kar|do|bhejo|bhej|send)\\b", " ").replaceAll("\\s+", " ").trim();
            if (name.isEmpty()) return false;
            pendingDmPlatform = isWa ? "whatsapp" : "instagram";
            startDmFlow(name, txt.isEmpty() ? null : cleanDmText(rest));
            return true;
        }

        private void startDmFlow(String name, String textOrNull) {
            pendingDmName = name;
            if (textOrNull == null || textOrNull.isEmpty()) {
                convState = CONV_ASK_DM_TEXT;
                keepSpeakingOnHide = false;
                String platLabel = "whatsapp".equals(pendingDmPlatform) ? "WhatsApp par " : "";
                replyAndListenAgain(platLabel + cap(name) + " ko kya likhna hai " + callMe + "?");
            } else {
                confirmDm(name, textOrNull);
            }
        }

        private void confirmDm(String name, String text) {
            pendingDmName = name;
            pendingDmText = text;
            convState = CONV_CONFIRM_DM;
            keepSpeakingOnHide = false;
            String platLabel = "whatsapp".equals(pendingDmPlatform) ? "WhatsApp par " : "";
            String targetHint = "";
            if (!"whatsapp".equals(pendingDmPlatform)) {
                MiniPersonalStore.ContactResolution cr = MiniPersonalStore.resolveContact(getContext(), name);
                if (cr.resolvedFromSaved && !cr.target.isEmpty() && !cr.target.equalsIgnoreCase(name)) {
                    targetHint = " (" + cr.target + ")";
                    Log.d(TAG, "confirmDm resolved saved nickname '" + name + "' -> '" + cr.target + "'");
                }
            }
            setUiState(STATE_WORKING, cap(name) + targetHint + " ko “" + text + "”", "Confirm (Haan / Nahi)");
            replyAndListenAgain(platLabel + cap(name) + " ko " + text + " bhej doon? Haan ya nahi");
        }

        private void executeInstagramDm(final String name, final String text) {
            resetConversation();
            ctxMem().recordMessage(getContext(), "instagram", name, text);
            AccessState.State dmAccState = AccessState.detect(getContext());
            Log.d(TAG, "executeInstagramDm: target=" + name + " accessState=" + dmAccState.name());
            if (dmAccState != AccessState.State.CONNECTED) {
                askAccessibility("Message bhejne ke liye Accessibility chalu karo " + callMe);
                return;
            }
            final Context appCtx = getContext().getApplicationContext();
            keepSpeakingOnHide = true;
            setUiState(STATE_WORKING, cap(name) + " ko “" + text + "” bhej rahi hoon", "Instagram");
            speakAndThen(cap(name) + " ko " + text + " bhej rahi hoon", null);
            Log.d(TAG, "executeInstagramDm: hiding overlay before Instagram DM automation");
            // Overlay ko chhupa do taaki Instagram ka bottom bar (Messages tab) aur chat screen 100% dikhe
            main.postDelayed(new Runnable() {
                @Override
                public void run() {
                    if (sessionVisible) hide();
                    JarvisPhonePlugin.sendInstagramDmStatic(appCtx, main, name, text,
                            new JarvisPhonePlugin.DmCallback() {
                                @Override
                                public void done(boolean ok, String message) {
                                    keepSpeakingOnHide = false;
                                    String follow = ok
                                            ? "Message bhej diya."
                                            : ((message != null && !message.isEmpty()) ? message + "." : "Instagram DM nahi gaya — Search box ya Send button nahi mila.");
                                    Log.d(TAG, "executeInstagramDm finished: ok=" + ok + " follow=" + follow);
                                    notifyFollowUp(follow);
                                }
                            });
                }
            }, 220L);
        }

        private void executeWhatsAppDm(final String name, final String text) {
            resetConversation();
            ctxMem().recordMessage(getContext(), "whatsapp", name, text);
            AccessState.State waAccState = AccessState.detect(getContext());
            Log.d(TAG, "executeWhatsAppDm: target=" + name + " accessState=" + waAccState.name());
            if (waAccState != AccessState.State.CONNECTED) {
                askAccessibility("Accessibility connect nahi hai — WhatsApp message ke liye Jarvis Accessibility on karo");
                return;
            }
            final Context appCtx = getContext().getApplicationContext();
            keepSpeakingOnHide = true;
            setUiState(STATE_WORKING, "WhatsApp: " + cap(name) + " ko “" + text + "”", "WhatsApp");
            speakAndThen("WhatsApp par " + cap(name) + " ko " + text + " bhej rahi hoon", null);
            main.postDelayed(new Runnable() {
                @Override
                public void run() {
                    if (sessionVisible) hide();
                    JarvisPhonePlugin.sendWhatsAppDmStatic(appCtx, main, name, text,
                            new JarvisPhonePlugin.DmCallback() {
                                @Override
                                public void done(boolean ok, String message) {
                                    keepSpeakingOnHide = false;
                                    String follow = ok
                                            ? "WhatsApp message bhej diya."
                                            : ((message != null && !message.isEmpty()) ? message + "." : "WhatsApp chat ya Send button nahi mila.");
                                    Log.d(TAG, "executeWhatsAppDm finished: ok=" + ok + " follow=" + follow);
                                    notifyFollowUp(follow);
                                }
                            });
                }
            }, 220L);
        }

        /** Overlay ko hide karke target app par unobstructed Accessibility action chalata hai. */
        private void runAccessibilityActionAndFollowUp(String spokenStart, final Runnable action) {
            keepSpeakingOnHide = true;
            if (spokenStart != null && !spokenStart.isEmpty()) {
                setUiState(STATE_WORKING, spokenStart, "Working...");
                speakAndThen(spokenStart, null);
            }
            main.postDelayed(new Runnable() {
                @Override
                public void run() {
                    if (sessionVisible) hide();
                    main.postDelayed(new Runnable() {
                        @Override
                        public void run() {
                            keepSpeakingOnHide = false;
                            if (action != null) action.run();
                        }
                    }, 260L);
                }
            }, 180L);
        }

        private void notifyFollowUp(String msg) {
            if (!JarvisInteractionService.triggerFollowUp(msg, true) && sessionVisible) {
                askNext(msg);
            }
        }

        private boolean isAutoPickPhrase(String low) {
            if (low == null) return false;
            return low.matches(".*\\b(kuch\\s*bhi|kuch\\s*v|kuchh\\s*bhi|koi\\s*bhi|koie\\s*bhi|apne\\s*hisab|apna\\s*hisab|apne\\s*hesab|apna\\s*hesab|apni\\s*marzi|tumhari\\s*marzi|jo\\s*accha|jo\\s*acha|jo\\s*pasand|anything|any\\s*song|random|surprise|khud\\s*se)\\b.*")
                    || low.matches("^(hindi|bengali|bangla|punjabi|english|romantic|sad|party|dance|lofi|old|90s|retro|bhajan|chill|hit|hits|best|trending|latest|new)(\\s+(song|songs|gaana|gana|gane|gaane|music|mix))?$");
        }

        private String pickCuratedSong(String low) {
            String s = low == null ? "" : low.toLowerCase(Locale.ROOT);
            String[] pool;
            if (s.matches(".*\\b(bengali|bangla|kolkata)\\b.*")) {
                pool = new String[]{
                        "Bojhena Shey Bojhena Arijit Singh",
                        "Mon Majhi Re Arijit Singh",
                        "Tumi Jake Bhalobasho",
                        "Oboseshe Arijit Singh",
                        "Keno Je Toke",
                        "Tomake Chai Arijit Singh"
                };
            } else if (s.matches(".*\\b(punjabi|panjabi)\\b.*")) {
                pool = new String[]{
                        "Excuses AP Dhillon",
                        "Softly Karan Aujla",
                        "Tauba Tauba Karan Aujla",
                        "Lover Diljit Dosanjh",
                        "295 Sidhu Moose Wala",
                        "Hass Hass Diljit Dosanjh"
                };
            } else if (s.matches(".*\\b(english|hollywood|pop)\\b.*")) {
                pool = new String[]{
                        "Blinding Lights The Weeknd",
                        "Perfect Ed Sheeran",
                        "Night Changes One Direction",
                        "Shape of You Ed Sheeran",
                        "Believer Imagine Dragons",
                        "Starboy The Weeknd"
                };
            } else if (s.matches(".*\\b(sad|dukhi|emotional|broken|dard|bewafa)\\b.*")) {
                pool = new String[]{
                        "Channa Mereya Arijit Singh",
                        "Agar Tum Saath Ho Arijit Singh",
                        "Tujhe Kitna Chahne Lage Arijit Singh",
                        "Phir Bhi Tumko Chaahunga",
                        "Hamari Adhuri Kahani Arijit Singh"
                };
            } else if (s.matches(".*\\b(romantic|love|pyar|pyaar|ishq|mohabbat)\\b.*")) {
                pool = new String[]{
                        "Tum Hi Ho Arijit Singh",
                        "Kesariya Arijit Singh",
                        "Apna Bana Le Arijit Singh",
                        "Raataan Lambiyan",
                        "Chaleya Arijit Singh",
                        "Tera Ban Jaunga"
                };
            } else if (s.matches(".*\\b(party|dance|dj|club|nach|naach)\\b.*")) {
                pool = new String[]{
                        "Aaj Ki Raat Stree 2",
                        "Tauba Tauba Karan Aujla",
                        "Kala Chashma",
                        "Badtameez Dil",
                        "Ghungroo War",
                        "Kar Gayi Chull"
                };
            } else if (s.matches(".*\\b(lofi|lo\\s*fi|chill|study|relax|slowed)\\b.*")) {
                pool = new String[]{
                        "Arijit Singh Lofi Mashup",
                        "Hindi Lofi Chill Songs",
                        "Bollywood Slowed Reverb Lofi"
                };
            } else if (s.matches(".*\\b(old|purana|purane|90s|retro|classic|kishore|lata|rafi|kumar\\s*sanu)\\b.*")) {
                pool = new String[]{
                        "Pehla Nasha",
                        "Tujhe Dekha To Yeh Jaana Sanam",
                        "Gulabi Aankhen",
                        "Lag Ja Gale",
                        "Kuch Kuch Hota Hai",
                        "Chura Liya Hai Tumne"
                };
            } else if (s.matches(".*\\b(bhajan|bhakti|devotional|hanuman|shiv|ram|krishna)\\b.*")) {
                pool = new String[]{
                        "Ram Siya Ram Sachet Tandon",
                        "Hanuman Chalisa Gulshan Kumar",
                        "Achyutam Keshavam",
                        "Namo Namo Kedarnath"
                };
            } else {
                // Default curated Hindi hits ("hindi song me kuch bhi chala do" / "kuch bhi chala do")
                pool = new String[]{
                        "Kesariya Arijit Singh",
                        "Apna Bana Le Arijit Singh",
                        "Chaleya Arijit Singh",
                        "Heeriye Arijit Singh",
                        "Satranga Arijit Singh",
                        "O Maahi Arijit Singh",
                        "Sajni Arijit Singh",
                        "Ve Kamleya Arijit Singh",
                        "Raataan Lambiyan",
                        "Tum Hi Ho Arijit Singh"
                };
            }
            return pool[random.nextInt(pool.length)];
        }

        private String[] formatSingerOrSongQuery(String cleaned, String originalLow) {
            // Check if user asked for an artist's songs (e.g. "arijit singh ka", "atif aslam ke gaane")
            boolean hasPossessive = originalLow.matches(".*\\b(ka|ke|ki)\\b.*");
            String pretty = toTitleCase(cleaned);
            if (hasPossessive) {
                return new String[]{cleaned + " hit song", pretty + " ke gaane"};
            }
            return new String[]{cleaned + " song", pretty};
        }

        private String toTitleCase(String s) {
            if (s == null || s.trim().isEmpty()) return "";
            String[] parts = s.trim().split("\\s+");
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < parts.length; i++) {
                if (parts[i].isEmpty()) continue;
                if (sb.length() > 0) sb.append(' ');
                sb.append(Character.toUpperCase(parts[i].charAt(0)));
                if (parts[i].length() > 1) sb.append(parts[i].substring(1));
            }
            return sb.toString();
        }

        private String extractMusicQuery(String low) {
            String q = low
                    .replaceAll("\\b(youtube|you\\s*tube|yt|utube|yutyub|vanced|vanished|vanish|vance|banced|vansh|revanced|re\\s*vanced|re\\s*vanished|rvx|spotify|spotifi|jiosaavn|saavn|savan|wynk|wink|amazon|apple|soundcloud|resso|hungama|innertune|rimusic|vimusic|blackhole|spotube)\\b", " ")
                    .replaceAll("\\b(par|pe|me|mein|app|open|kholo|khol|karo|kar|do|de|dijiye|chalu|chalao|chala|play|lagao|laga|bajao|baja|sunao|suna|dekhao|search|dhundo|on|start|please|pls|plz|zara|jara|ek|koi|koie|wala|wali|wale|gaana|gana|gane|gaane|song|songs|video|videos|music|track|geet|ke|ka|ki|se|to|bhi|v)\\b", " ")
                    .replaceAll("\\s+", " ")
                    .trim();
            return q;
        }

        private void showMusicAppChips(final List<JarvisPhonePlugin.MusicApp> apps) {
            main.post(new Runnable() {
                @Override
                public void run() {
                    if (chipsScroll == null || chipsContainer == null) return;
                    chipsContainer.removeAllViews();
                    if (apps == null || apps.isEmpty()) {
                        chipsScroll.setVisibility(View.GONE);
                        return;
                    }
                    int limit = Math.min(apps.size(), 6);
                    for (int i = 0; i < limit; i++) {
                        final JarvisPhonePlugin.MusicApp app = apps.get(i);
                        TextView chip = makeChipView("🎵 " + app.label);
                        chip.setOnClickListener(new View.OnClickListener() {
                            @Override
                            public void onClick(View v) {
                                cancelAutoHide();
                                cancelRetryListen();
                                stopListening();
                                stopTts();
                                onMusicAppSelected(app);
                            }
                        });
                        chipsContainer.addView(chip);
                    }
                    chipsScroll.setVisibility(View.VISIBLE);
                }
            });
        }

        private void showSongSuggestionChips() {
            final String[][] presets = new String[][]{
                    {"🔥 Hindi Mix", "hindi song me kuch bhi chala do"},
                    {"🎤 Arijit Singh", "arijit singh ka gaana"},
                    {"❤️ Romantic", "romantic song kuch bhi"},
                    {"🎶 Bengali", "bengali song kuch bhi"},
                    {"💃 Party", "party song kuch bhi"}
            };
            main.post(new Runnable() {
                @Override
                public void run() {
                    if (chipsScroll == null || chipsContainer == null) return;
                    chipsContainer.removeAllViews();
                    for (final String[] p : presets) {
                        TextView chip = makeChipView(p[0]);
                        chip.setOnClickListener(new View.OnClickListener() {
                            @Override
                            public void onClick(View v) {
                                cancelAutoHide();
                                cancelRetryListen();
                                stopListening();
                                stopTts();
                                handleMusicSongSelectionReply(p[1], p[0]);
                            }
                        });
                        chipsContainer.addView(chip);
                    }
                    chipsScroll.setVisibility(View.VISIBLE);
                }
            });
        }

        private TextView makeChipView(String label) {
            Context c = getContext();
            TextView tv = new TextView(c);
            tv.setText(label);
            tv.setTextColor(Color.WHITE);
            tv.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12.5f);
            tv.setTypeface(Typeface.DEFAULT_BOLD);
            tv.setPadding(dp(12), dp(7), dp(12), dp(7));
            GradientDrawable bg = new GradientDrawable();
            bg.setColor(Color.parseColor("#2A204C"));
            bg.setStroke(dp(1), Color.parseColor("#7D63D9"));
            bg.setCornerRadius(dp(16));
            tv.setBackground(bg);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            lp.rightMargin = dp(8);
            tv.setLayoutParams(lp);
            return tv;
        }

        private void hideQuickChips() {
            main.post(new Runnable() {
                @Override
                public void run() {
                    if (chipsContainer != null) chipsContainer.removeAllViews();
                    if (chipsScroll != null) chipsScroll.setVisibility(View.GONE);
                }
            });
        }

        /* ---------------- Step 7: App-Aware Chips, Command Catalog & "Galat samjha?" ---------------- */

        private String detectForegroundAppForChips() {
            String fg = JarvisAccessibilityService.lastExternalPkg;
            if (fg == null || fg.isEmpty()) {
                fg = ctxMem().getForegroundPackage();
            }
            return fg != null ? fg.toLowerCase(Locale.ROOT) : "";
        }

        /**
         * Shows 3 tappable suggestion chips tailored to the current foreground app:
         * - YouTube/Vanced/YT Music: "dusra video chalao", "options batao", "gaana chalao ..."
         * - Instagram: "<saved/Riya> ko message karo", "yahan search karo ...", "neeche scroll karo"
         * - Home/Default: "Instagram kholo", "timer lagao", "status"
         */
        private void showContextSuggestionChips() {
            final String fg = detectForegroundAppForChips();
            final String[] chips;
            if (fg.contains("youtube") || fg.contains("vanced") || fg.contains("revanced")) {
                chips = new String[]{"dusra video chalao", "options batao", "gaana chalao ..."};
            } else if (fg.contains("instagram")) {
                String contactLabel = "Riya";
                List<MiniPersonalStore.ContactEntry> saved = MiniPersonalStore.loadContacts(getContext());
                if (saved != null && !saved.isEmpty() && !saved.get(0).nickname.isEmpty()) {
                    contactLabel = saved.get(0).nickname;
                }
                chips = new String[]{contactLabel + " ko message karo", "yahan search karo ...", "neeche scroll karo"};
            } else {
                chips = new String[]{"Instagram kholo", "timer lagao", "status"};
            }
            main.post(new Runnable() {
                @Override
                public void run() {
                    if (chipsScroll == null || chipsContainer == null) return;
                    chipsContainer.removeAllViews();
                    for (final String cmd : chips) {
                        TextView chip = makeChipView(cmd);
                        chip.setOnClickListener(new View.OnClickListener() {
                            @Override
                            public void onClick(View v) {
                                onSuggestionChipTapped(cmd);
                            }
                        });
                        chipsContainer.addView(chip);
                    }
                    chipsScroll.setVisibility(View.VISIBLE);
                }
            });
        }

        private void onSuggestionChipTapped(String cmd) {
            cancelAutoHide();
            cancelRetryListen();
            stopListening();
            stopTts();
            hideCommandCatalog();
            Log.d(TAG, "Suggestion chip tapped: '" + cmd + "'");
            if (cmd == null) return;
            String lowCmd = cmd.toLowerCase(Locale.ROOT).trim();
            if ("gaana chalao ...".equals(lowCmd) || "gaana chalao".equals(lowCmd)) {
                startInteractiveSongPrompt();
                return;
            }
            if ("yahan search karo ...".equals(lowCmd) || "yahan search karo".equals(lowCmd)) {
                promptInAppSearchQuery();
                return;
            }
            if ("timer lagao".equals(lowCmd)) {
                promptTimerDuration();
                return;
            }
            handleVoiceCommand(cmd, null, (float[]) null, true);
        }

        private void startInteractiveSongPrompt() {
            List<JarvisPhonePlugin.MusicApp> installed = JarvisPhonePlugin.findInstalledMusicApps(getContext());
            JarvisPhonePlugin.MusicApp app = lastMusicApp;
            if (app == null && installed != null && !installed.isEmpty()) {
                app = installed.get(0);
            }
            if (app == null) {
                app = new JarvisPhonePlugin.MusicApp("com.google.android.youtube", "YouTube", "youtube");
            }
            pendingMusicApp = app;
            convState = CONV_ASK_MUSIC_SONG;
            showSongSuggestionChips();
            replyAndListenAgain("Kaunsa gaana chalau " + callMe + "?");
        }

        private void promptInAppSearchQuery() {
            if (!AccessState.isConnected(getContext())) {
                askAccessibility("Accessibility connect nahi hai — search ke liye Jarvis Accessibility on karo");
                return;
            }
            convState = CONV_ASK_SEARCH_QUERY;
            keepSpeakingOnHide = false;
            replyAndListenAgain("Yahan kya search karna hai " + callMe + "?");
        }

        private void promptTimerDuration() {
            convState = CONV_ASK_TIMER_DURATION;
            keepSpeakingOnHide = false;
            replyAndListenAgain("Kitne minute ka timer lagau " + callMe + "?");
        }

        private void setWrongButtonVisible(final boolean show) {
            main.post(new Runnable() {
                @Override
                public void run() {
                    if (wrongBtn != null) {
                        wrongBtn.setVisibility(show ? View.VISIBLE : View.GONE);
                    }
                }
            });
        }

        private void promptCorrectionFromButton() {
            cancelAutoHide();
            cancelRetryListen();
            stopListening();
            stopTts();
            hideCommandCatalog();
            String prev = fixesMem().getLastHeardRaw();
            convState = CONV_CORRECTION_INPUT;
            keepSpeakingOnHide = false;
            setWrongButtonVisible(false);
            String sub = prev.isEmpty() ? "Correction" : ("Suna tha: “" + prev + "”");
            setUiState(STATE_SPEAKING, "Aapne kya bola tha?", sub);
            replyAndListenAgain("Aapne kya bola tha?");
        }

        private void onHelpCatalogTapped() {
            cancelAutoHide();
            cancelRetryListen();
            stopListening();
            stopTts();
            if (commandCatalogScroll != null && commandCatalogScroll.getVisibility() == View.VISIBLE) {
                hideCommandCatalog();
                showContextSuggestionChips();
            } else {
                showCommandCatalog();
            }
        }

        private void hideCommandCatalog() {
            main.post(new Runnable() {
                @Override
                public void run() {
                    if (commandCatalogScroll != null) {
                        commandCatalogScroll.setVisibility(View.GONE);
                    }
                }
            });
        }

        private void showCommandCatalog() {
            final List<MiniNlu.CommandCategory> categories = MiniNlu.commandCatalog();
            main.post(new Runnable() {
                @Override
                public void run() {
                    if (commandCatalogScroll == null || commandCatalogList == null) return;
                    commandCatalogList.removeAllViews();
                    Context c = getContext();

                    TextView header = new TextView(c);
                    header.setText("📋 Kya bol sakta hoon? (" + categories.size() + " categories — tap karke chalao)");
                    header.setTextColor(Color.parseColor("#FF9BE0"));
                    header.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12.5f);
                    header.setTypeface(Typeface.DEFAULT_BOLD);
                    header.setPadding(dp(2), dp(2), dp(2), dp(6));
                    commandCatalogList.addView(header);

                    for (MiniNlu.CommandCategory cat : categories) {
                        TextView catTitle = new TextView(c);
                        catTitle.setText(cat.title);
                        catTitle.setTextColor(Color.parseColor("#C4B5FD"));
                        catTitle.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12f);
                        catTitle.setTypeface(Typeface.DEFAULT_BOLD);
                        LinearLayout.LayoutParams tLp = new LinearLayout.LayoutParams(
                                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
                        tLp.topMargin = dp(6);
                        tLp.bottomMargin = dp(3);
                        commandCatalogList.addView(catTitle, tLp);

                        for (final String example : cat.examples) {
                            TextView item = new TextView(c);
                            item.setText("• " + example);
                            item.setTextColor(Color.WHITE);
                            item.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12.5f);
                            item.setPadding(dp(10), dp(6), dp(10), dp(6));
                            GradientDrawable bg = new GradientDrawable();
                            bg.setColor(Color.parseColor("#281F4A"));
                            bg.setCornerRadius(dp(10));
                            item.setBackground(bg);
                            LinearLayout.LayoutParams iLp = new LinearLayout.LayoutParams(
                                    ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
                            iLp.bottomMargin = dp(4);
                            item.setLayoutParams(iLp);
                            item.setOnClickListener(new View.OnClickListener() {
                                @Override
                                public void onClick(View v) {
                                    onSuggestionChipTapped(example);
                                }
                            });
                            commandCatalogList.addView(item);
                        }
                    }

                    TextView closeCat = new TextView(c);
                    closeCat.setText("✕ List band karo");
                    closeCat.setTextColor(Color.WHITE);
                    closeCat.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12.5f);
                    closeCat.setTypeface(Typeface.DEFAULT_BOLD);
                    closeCat.setGravity(Gravity.CENTER);
                    closeCat.setPadding(dp(10), dp(8), dp(10), dp(8));
                    GradientDrawable closeBg = new GradientDrawable();
                    closeBg.setColor(Color.parseColor("#3B2B6E"));
                    closeBg.setCornerRadius(dp(12));
                    closeCat.setBackground(closeBg);
                    LinearLayout.LayoutParams cLp = new LinearLayout.LayoutParams(
                            ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT);
                    cLp.topMargin = dp(6);
                    closeCat.setLayoutParams(cLp);
                    closeCat.setOnClickListener(new View.OnClickListener() {
                        @Override
                        public void onClick(View v) {
                            hideCommandCatalog();
                            showContextSuggestionChips();
                        }
                    });
                    commandCatalogList.addView(closeCat);

                    if (chipsScroll != null) chipsScroll.setVisibility(View.GONE);
                    commandCatalogScroll.scrollTo(0, 0);
                    commandCatalogScroll.setVisibility(View.VISIBLE);
                }
            });
            cancelAutoHide();
            setUiState(STATE_SPEAKING, "Ye rahe saare commands — kisi par bhi tap karo ya bolo", "Commands");
            speakAndThen("Ye rahe saare commands " + callMe + ". Kisi par bhi tap kar sakte ho ya bol sakte ho.", null);
        }

        private String describeSttError(int error) {
            switch (error) {
                case SpeechRecognizer.ERROR_AUDIO:
                    return "Mic audio record nahi ho paya (koi aur app mic use kar raha hai)";
                case SpeechRecognizer.ERROR_CLIENT:
                    return "Mic engine start nahi ho paya";
                case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS:
                    return "Mic permission band hai";
                case SpeechRecognizer.ERROR_NETWORK:
                case SpeechRecognizer.ERROR_NETWORK_TIMEOUT:
                    return "Voice recognition ke liye internet nahi mil raha";
                case SpeechRecognizer.ERROR_NO_MATCH:
                    return "Awaaz samajh nahi aayi";
                case SpeechRecognizer.ERROR_RECOGNIZER_BUSY:
                    return "Speech recognizer busy hai, 1 second baad try karo";
                case SpeechRecognizer.ERROR_SERVER:
                    return "Speech server jawab nahi de raha";
                case SpeechRecognizer.ERROR_SPEECH_TIMEOUT:
                    return "Koi awaaz sunai nahi di";
                default:
                    return "Speech service available nahi hai (code " + error + ")";
            }
        }

        private String extractAppName(String low) {
            // Check explicit open/launch verbs in Hindi/Hinglish/English
            boolean hasVerb = low.matches(".*\\b(open|kholo|khol|kholna|kholde|kholdo|launch|start|chalu|chalao|chala|on\\s*karo|jao)\\b.*");
            if (hasVerb) {
                String cleaned = low
                        .replaceAll("\\b(please|pls|plz|zara|jara|mera|meri|mere|app|aap|application|ko|me|mein|par|pe|open|kholo|khol|kholna|kholde|kholdo|launch|start|chalu|chalao|chala|karo|kar|do|de|dijiye|kijiye|jao|on)\\b", " ")
                        .replaceAll("\\s+", " ")
                        .trim();
                if (!cleaned.isEmpty()) return cleaned;
            }
            // Also check well-known app names directly even if verb was misheard
            String[] known = {
                    "instagram", "insta", "whatsapp", "watsapp", "vhatsapp", "vhatsaep",
                    "facebook", "fb", "chrome", "camera", "gallery", "photos", "spotify",
                    "jiosaavn", "saavn", "wynk", "pinterest", "railone",
                    "telegram", "snapchat", "paytm", "phonepe", "gpay", "google pay",
                    "settings", "calculator", "clock", "play store", "maps", "gmail",
                    "messages", "contacts", "netflix", "hotstar", "twitter", "linkedin", "bgmi"
            };
            for (String k : known) {
                if (low.matches(".*\\b" + Pattern.quote(k) + "\\b.*")) {
                    return k;
                }
            }
            // Fuzzy edit-distance match on single/short utterances (e.g. "instgram", "watsp", "spotfy")
            String[] words = low.split("\\s+");
            if (words.length <= 2) {
                for (String w : words) {
                    if (w.length() < 4) continue;
                    int maxDist = w.length() <= 5 ? 1 : 2;
                    for (String k : known) {
                        if (k.contains(" ") || k.length() < 4) continue;
                        if (JarvisAccessibilityService.levenshtein(w, k) <= maxDist) {
                            return k;
                        }
                    }
                }
            }
            return null;
        }

        private int readBatteryPct() {
            try {
                if (Build.VERSION.SDK_INT >= 21) {
                    BatteryManager bm = (BatteryManager) getContext().getSystemService(Context.BATTERY_SERVICE);
                    if (bm != null) {
                        int p = bm.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY);
                        if (p >= 0 && p <= 100) return p;
                    }
                }
                Intent batt = getContext().registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
                if (batt != null) {
                    int lvl = batt.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
                    int scale = batt.getIntExtra(BatteryManager.EXTRA_SCALE, -1);
                    if (lvl >= 0 && scale > 0) return (lvl * 100) / scale;
                }
            } catch (Exception ignored) {
            }
            return -1;
        }

        private void replyAndDismiss(String msg) {
            lastSpoken = msg;
            setUiState(STATE_SPEAKING, msg, "Done");
            speakAndThen(msg, new Runnable() {
                @Override
                public void run() {
                    main.postDelayed(new Runnable() {
                        @Override
                        public void run() {
                            if (sessionVisible) hide();
                        }
                    }, 350);
                }
            });
        }

        private void replyAndRun(String msg, final Runnable action) {
            lastSpoken = msg;
            setUiState(STATE_SPEAKING, msg, "Executing...");
            speakAndThen(msg, new Runnable() {
                @Override
                public void run() {
                    if (action != null) action.run();
                }
            });
        }

        private void replyAndStay(String msg) {
            lastSpoken = msg;
            setUiState(STATE_SPEAKING, msg, "Bol rahi hoon...");
            speakAndThen(msg, new Runnable() {
                @Override
                public void run() {
                    if (!sessionVisible) return;
                    setUiState(STATE_IDLE, msg, "Tap orb to speak");
                    scheduleAutoHide(7500);
                }
            });
        }

        private void replyAndListenAgain(String msg) {
            lastSpoken = msg;
            setUiState(STATE_SPEAKING, msg, "Bol rahi hoon...");
            speakAndThen(msg, new Runnable() {
                @Override
                public void run() {
                    if (!sessionVisible) return;
                    abandonAudioFocus();
                    main.postDelayed(new Runnable() {
                        @Override
                        public void run() {
                            if (sessionVisible) startListening();
                        }
                    }, 340);
                }
            });
        }

        private void openVoiceDialogFallback() {
            try {
                Context c = getContext();
                Intent i = new Intent(Intent.ACTION_VOICE_COMMAND);
                i.setClassName(c.getPackageName(), c.getPackageName() + ".MainActivity");
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                c.startActivity(i);
            } catch (Exception ignored) {
            }
            hide();
        }

        private void askAccessibility(String msg) {
            final AccessState.State accState = AccessState.detect(getContext());
            if (accState == AccessState.State.CONNECTED) {
                return;
            }
            final boolean isEnabledNotConn = accState == AccessState.State.ENABLED_BUT_NOT_CONNECTED;
            final boolean canAutoRecover = JarvisAccessibilityService.hasWriteSecureSettings(getContext());
            boolean msgHasState = msg != null && msg.contains("AccessState:");
            String prefix = (msg != null && !msg.isEmpty() && !msgHasState) ? (msg + ". ") : "";
            String shown;
            String statusText;
            String primaryBtnText;
            if (isEnabledNotConn) {
                shown = msgHasState
                        ? msg
                        : (prefix + "Accessibility on dikh rahi hai par connect nahi hui. Jarvis ko ek baar off karke phir on karo.");
                statusText = "ENABLED_BUT_NOT_CONNECTED";
                primaryBtnText = "♿ Accessibility kholo (OFF → ON)";
            } else {
                boolean hasRepeatNote = msg != null && msg.contains("Har naya APK install");
                shown = msgHasState
                        ? (hasRepeatNote ? msg : (msg + " Har naya APK install karne ke baad ye dobara karna padta hai."))
                        : (prefix + "Step 1: App Info -> three dots -> Allow restricted settings. Step 2: Accessibility -> Jarvis ON karo. Step 3: Wapas aakar dobara try karo. Har naya APK install karne ke baad ye dobara karna padta hai.");
                statusText = "DISABLED_OR_RESTRICTED";
                primaryBtnText = "1️⃣ App Info (Restricted)";
            }
            Log.d(TAG, "askAccessibility: state=" + accState.name() + " canAutoRecover=" + canAutoRecover);
            setUiState(STATE_IDLE, shown, statusText);
            showActionButton(primaryBtnText, new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    try {
                        Intent i;
                        if (isEnabledNotConn) {
                            i = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
                        } else {
                            i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                                    Uri.parse("package:" + getContext().getPackageName()));
                        }
                        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        getContext().startActivity(i);
                    } catch (Exception ignored) {
                    }
                    hide();
                }
            });
            main.post(new Runnable() {
                @Override
                public void run() {
                    if (chipsScroll == null || chipsContainer == null) return;
                    chipsContainer.removeAllViews();
                    if (isEnabledNotConn) {
                        if (canAutoRecover) {
                            TextView cRec = makeChipView("⚡ Auto-Recover Accessibility");
                            cRec.setOnClickListener(new View.OnClickListener() {
                                @Override
                                public void onClick(View v) {
                                    boolean ok = JarvisAccessibilityService.tryAutoRecoverAccessibility(getContext());
                                    if (ok) {
                                        setUiState(STATE_WORKING, "Accessibility auto-recover bheja gaya, 2 second ruko...", "Recovering...");
                                        scheduleAccessBindRetry(0);
                                    } else {
                                        replyAndStay("Auto-recover fail hua, Accessibility me Jarvis ko OFF karke ON karo.");
                                    }
                                }
                            });
                            chipsContainer.addView(cRec);
                        }
                        TextView cBat = makeChipView("🔋 Battery Unrestricted karo");
                        cBat.setOnClickListener(new View.OnClickListener() {
                            @Override
                            public void onClick(View v) {
                                try {
                                    Intent i = Build.VERSION.SDK_INT >= 23
                                            ? new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS)
                                            : new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                                            Uri.parse("package:" + getContext().getPackageName()));
                                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                                    getContext().startActivity(i);
                                } catch (Exception ignored) {
                                }
                                hide();
                            }
                        });
                        chipsContainer.addView(cBat);
                        chipsScroll.setVisibility(View.VISIBLE);
                    } else {
                        TextView c2 = makeChipView("2️⃣ Accessibility (Jarvis ON)");
                        c2.setOnClickListener(new View.OnClickListener() {
                            @Override
                            public void onClick(View v) {
                                try {
                                    Intent i = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS);
                                    i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                                    getContext().startActivity(i);
                                } catch (Exception ignored) {
                                }
                                hide();
                            }
                        });
                        chipsContainer.addView(c2);
                        if (canAutoRecover) {
                            TextView cRec = makeChipView("⚡ Auto-Enable (ADB)");
                            cRec.setOnClickListener(new View.OnClickListener() {
                                @Override
                                public void onClick(View v) {
                                    boolean ok = JarvisAccessibilityService.tryAutoRecoverAccessibility(getContext());
                                    if (ok) {
                                        setUiState(STATE_WORKING, "Accessibility auto-enable bheja gaya, 2 second ruko...", "Recovering...");
                                        scheduleAccessBindRetry(0);
                                    } else {
                                        replyAndStay("Auto-enable fail hua, manual 2-step follow karo.");
                                    }
                                }
                            });
                            chipsContainer.addView(cRec);
                        }
                        chipsScroll.setVisibility(View.VISIBLE);
                    }
                }
            });
            speakAndThen(shown, new Runnable() {
                @Override
                public void run() {
                    scheduleAutoHide(12000);
                }
            });
        }

        private void openPermissionRequest() {
            try {
                Context c = getContext();
                Intent i = new Intent(Intent.ACTION_MAIN);
                i.setClassName(c.getPackageName(), c.getPackageName() + ".MainActivity");
                i.putExtra("request_mic_permission", true);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                c.startActivity(i);
            } catch (Exception ignored) {
            }
            hide();
        }

        private void openFullMiniChat() {
            try {
                Context c = getContext();
                Intent i = new Intent(Intent.ACTION_MAIN);
                i.setClassName(c.getPackageName(), c.getPackageName() + ".MainActivity");
                i.putExtra("open_mini_chat", true);
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                c.startActivity(i);
            } catch (Exception ignored) {
            }
            hide();
        }

        /* ---------------- Custom Animated Gemini-Style Mini Orb View ---------------- */

        private static class MiniOrbView extends View {
            private final Paint haloPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            private final Paint corePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            private final Paint starPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            private final Path starPath = new Path();
            private int mode = STATE_IDLE;
            private float level = 0.2f;
            private float phase = 0f;

            MiniOrbView(Context context) {
                super(context);
                starPaint.setColor(Color.WHITE);
                starPaint.setStyle(Paint.Style.FILL);
            }

            void setMode(int m) {
                this.mode = m;
                invalidate();
            }

            void setLevel(float lv) {
                this.level = this.level * 0.55f + lv * 0.45f;
                invalidate();
            }

            @Override
            protected void onDraw(Canvas canvas) {
                super.onDraw(canvas);
                int w = getWidth();
                int h = getHeight();
                if (w <= 0 || h <= 0) return;

                float cx = w / 2f;
                float cy = h / 2f;
                float maxR = Math.min(w, h) / 2f;
                float pulse = (float) (0.5 + 0.5 * Math.sin(phase));
                float boost = mode == STATE_LISTENING ? (0.12f + level * 0.28f)
                        : mode == STATE_SPEAKING ? (0.08f + pulse * 0.16f)
                        : (0.04f + pulse * 0.06f);

                // Outer glowing halo
                float haloR = maxR * (0.78f + boost * 0.65f);
                int haloColor = mode == STATE_LISTENING
                        ? Color.parseColor("#88FF4FA8")
                        : Color.parseColor("#888F6BFF");
                haloPaint.setShader(new RadialGradient(
                        cx, cy, Math.max(1f, haloR),
                        new int[]{haloColor, Color.TRANSPARENT},
                        new float[]{0.35f, 1f},
                        Shader.TileMode.CLAMP));
                canvas.drawCircle(cx, cy, haloR, haloPaint);

                // Core gradient sphere
                float coreR = maxR * (0.60f + boost * 0.25f);
                corePaint.setShader(new LinearGradient(
                        cx - coreR, cy - coreR, cx + coreR, cy + coreR,
                        new int[]{
                                Color.parseColor("#38BDF8"),
                                Color.parseColor("#8F6BFF"),
                                Color.parseColor("#FF6FC8")
                        },
                        null, Shader.TileMode.CLAMP));
                canvas.drawCircle(cx, cy, coreR, corePaint);

                // 4-point Gemini-style sparkle star inside orb
                float sr = coreR * 0.50f;
                float ir = sr * 0.28f;
                starPath.reset();
                starPath.moveTo(cx, cy - sr);
                starPath.quadTo(cx + ir, cy - ir, cx + sr, cy);
                starPath.quadTo(cx + ir, cy + ir, cx, cy + sr);
                starPath.quadTo(cx - ir, cy + ir, cx - sr, cy);
                starPath.quadTo(cx - ir, cy - ir, cx, cy - sr);
                starPath.close();
                canvas.drawPath(starPath, starPaint);

                if (mode != STATE_IDLE) {
                    phase += (mode == STATE_LISTENING ? 0.24f : 0.16f);
                    postInvalidateOnAnimation();
                }
            }
        }

        /* ---------------- Custom Live Soundwave Equalizer View ---------------- */

        private static class MiniWaveView extends View {
            private final Paint barPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
            private final RectF rect = new RectF();
            private boolean active = false;
            private float level = 0.3f;
            private float phase = 0f;

            MiniWaveView(Context context) {
                super(context);
            }

            void setActive(boolean a) {
                this.active = a;
                setVisibility(a ? VISIBLE : GONE);
                invalidate();
            }

            void setLevel(float lv) {
                this.level = this.level * 0.5f + lv * 0.5f;
            }

            @Override
            protected void onDraw(Canvas canvas) {
                super.onDraw(canvas);
                if (!active) return;
                int w = getWidth();
                int h = getHeight();
                if (w <= 0 || h <= 0) return;

                barPaint.setShader(new LinearGradient(
                        0, 0, w, 0,
                        new int[]{
                                Color.parseColor("#38BDF8"),
                                Color.parseColor("#8F6BFF"),
                                Color.parseColor("#FF6FC8")
                        },
                        null, Shader.TileMode.CLAMP));

                int count = 7;
                float gap = w / (count * 2f);
                float barW = gap * 0.95f;
                float midY = h / 2f;
                for (int i = 0; i < count; i++) {
                    float wave = (float) (0.35 + 0.65 * Math.abs(Math.sin(phase + i * 0.65f)));
                    float amp = Math.max(0.22f, Math.min(1f, wave * (0.45f + level * 0.85f)));
                    float halfH = (h * 0.46f) * amp;
                    float x = i * (barW + gap);
                    rect.set(x, midY - halfH, x + barW, midY + halfH);
                    canvas.drawRoundRect(rect, barW / 2f, barW / 2f, barPaint);
                }
                phase += 0.22f;
                postInvalidateOnAnimation();
            }
        }
    }
}
