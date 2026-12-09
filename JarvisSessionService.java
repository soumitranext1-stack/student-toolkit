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
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.animation.DecelerateInterpolator;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;

import androidx.core.content.ContextCompat;

import java.net.URLEncoder;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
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

        // UI refs
        private FrameLayout rootLayout;
        private LinearLayout cardView;
        private MiniOrbView orbView;
        private MiniWaveView waveView;
        private TextView titleLabel;
        private TextView statusLabel;
        private TextView mainText;
        private TextView actionHintBtn;
        private TextView micBtn;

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

        private int uiState = STATE_IDLE;
        private String assistantName = "Mini";
        private String callMe = "Sudip sir";
        private String greetingText = "Hello Sudip sir";
        private String ttsLang = "en-IN";
        private String micLang = "hi-IN";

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
                String ml = sp.getString(JarvisPhonePlugin.KEY_MIC_LANG, "hi-IN");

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
                micLang = (ml != null && !ml.trim().isEmpty()) ? ml.trim() : "hi-IN";
            } catch (Exception ignored) {
                assistantName = "Mini";
                callMe = "Sudip sir";
                greetingText = "Hello Sudip sir";
                ttsLang = "en-IN";
                micLang = "hi-IN";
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
            mainText.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
            mainText.setTypeface(Typeface.DEFAULT_BOLD);
            mainText.setMaxLines(3);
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

            requestAudioFocus();
            setUiState(STATE_SPEAKING, greetingText, "Bol rahi hoon...");

            // Speak "Hello Sudip sir", then automatically start listening!
            speakAndThen(greetingText, new Runnable() {
                @Override
                public void run() {
                    if (!sessionVisible) return;
                    main.postDelayed(new Runnable() {
                        @Override
                        public void run() {
                            if (sessionVisible) startListening();
                        }
                    }, 180);
                }
            });
        }

        @Override
        public void onHide() {
            sessionVisible = false;
            cancelAutoHide();
            cancelTtsSafety();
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
            cancelAutoHide();
            cancelTtsSafety();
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
            if (uiState == STATE_LISTENING) {
                stopListening();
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

        /* ---------------- SpeechRecognizer (Inline inside floating card) ---------------- */

        private ComponentName findExternalRecognizer() {
            try {
                PackageManager pm = getContext().getPackageManager();
                String myPkg = getContext().getPackageName();
                List<ResolveInfo> list = pm.queryIntentServices(
                        new Intent(RecognitionService.SERVICE_INTERFACE), 0);
                if (list == null || list.isEmpty()) return null;

                ComponentName fallback = null;
                for (ResolveInfo ri : list) {
                    if (ri == null || ri.serviceInfo == null) continue;
                    String pkg = ri.serviceInfo.packageName;
                    if (myPkg.equals(pkg)) continue; // Apni khud ki stub service ko kabhi mat chuno!
                    ComponentName cn = new ComponentName(pkg, ri.serviceInfo.name);
                    if ("com.google.android.tts".equals(pkg)
                            || "com.google.android.as".equals(pkg)
                            || "com.google.android.googlequicksearchbox".equals(pkg)) {
                        return cn;
                    }
                    if (fallback == null) fallback = cn;
                }
                return fallback;
            } catch (Exception ignored) {
                return null;
            }
        }

        private void startListening() {
            if (!sessionVisible) return;
            cancelAutoHide();

            // Check RECORD_AUDIO runtime permission first
            if (ContextCompat.checkSelfPermission(getContext(), Manifest.permission.RECORD_AUDIO)
                    != PackageManager.PERMISSION_GRANTED) {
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
            stopListening();

            try {
                ComponentName ext = findExternalRecognizer();
                if (ext != null) {
                    recognizer = SpeechRecognizer.createSpeechRecognizer(getContext(), ext);
                } else {
                    recognizer = SpeechRecognizer.createSpeechRecognizer(getContext());
                }
                recognizer.setRecognitionListener(new RecognitionListener() {
                    @Override
                    public void onReadyForSpeech(Bundle params) {
                        setUiState(STATE_LISTENING, "Boliye " + callMe + "...", "Sun rahi hoon...");
                    }

                    @Override
                    public void onBeginningOfSpeech() {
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
                        if (!sessionVisible) return;
                        if (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) {
                            setUiState(STATE_IDLE, "Kuch suna nahi — mic tap karke bolo", "Tap to speak");
                            scheduleAutoHide(7000);
                        } else if (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
                            setUiState(STATE_IDLE, "Mic permission allow karo", "Permission");
                            showActionButton("🎤 Allow Mic Permission", new View.OnClickListener() {
                                @Override
                                public void onClick(View v) {
                                    openPermissionRequest();
                                }
                            });
                            scheduleAutoHide(9000);
                        } else if (error == SpeechRecognizer.ERROR_NETWORK || error == SpeechRecognizer.ERROR_NETWORK_TIMEOUT) {
                            setUiState(STATE_IDLE, "Voice recognition ke liye internet chahiye", "No internet");
                            speakAndThen("Internet check karo " + callMe, new Runnable() {
                                @Override
                                public void run() {
                                    scheduleAutoHide(4000);
                                }
                            });
                        } else {
                            setUiState(STATE_IDLE, "Mic dobara try karo — orb par tap karo", "Ready");
                            scheduleAutoHide(6500);
                        }
                    }

                    @Override
                    public void onResults(Bundle results) {
                        stopListening();
                        if (!sessionVisible) return;
                        ArrayList<String> matches = results != null
                                ? results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)
                                : null;
                        if (matches == null || matches.isEmpty() || TextUtils.isEmpty(matches.get(0))) {
                            setUiState(STATE_IDLE, "Kuch suna nahi — mic tap karo", "Tap to speak");
                            scheduleAutoHide(6500);
                            return;
                        }
                        String best = matches.get(0).trim();
                        handleVoiceCommand(best, matches);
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
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, micLang);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, micLang);
                i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
                i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3);
                i.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getContext().getPackageName());

                setUiState(STATE_LISTENING, "Boliye " + callMe + "...", "Sun rahi hoon...");
                recognizer.startListening(i);
            } catch (Exception e) {
                setUiState(STATE_IDLE, "Mic start nahi hua — orb tap karo", "Error");
                scheduleAutoHide(6000);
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
            // Convert Devanagari (e.g. "इंस्टा ओपन करो") to Roman Hinglish ("insta open karo")
            String roman = JarvisPhonePlugin.devaToRoman(spokenRaw);
            // Agar koi alternate match pehle se English/Roman me hai aur simple hai to dono check kar sakte hain
            String low = roman.toLowerCase(Locale.ROOT)
                    .replaceAll("[^a-z0-9\\s+]", " ")
                    .replaceAll("\\s+", " ")
                    .trim();

            // Strip leading wake words ("hey mini", "mini", "jarvis", "ok mini")
            low = low.replaceFirst("^(?:hey|ok|okay|hi|hello|oye|suno)\\s+(?:mini|jarvis)\\s+", "");
            low = low.replaceFirst("^(?:mini|jarvis)\\s+", "").trim();

            setUiState(STATE_WORKING, "“" + spokenRaw + "”", "Working...");

            // 1. Dismiss / Bye / Cancel
            if (low.matches("^(bye|band karo|band kar|close|cancel|chhodo|kuch nahi|nothing|exit|hato|niklo).*")) {
                replyAndDismiss("Theek hai " + callMe + ", phir milte hain");
                return;
            }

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
                    replyAndStay(r.message != null ? r.message : "Torch nahi chal paayi");
                }
                return;
            }

            // 4. Volume control
            if (low.matches(".*\\b(volume|volyum|awaaz|awaz|aawaz|sound)\\b.*")) {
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

            // 5. Media controls (next / previous / pause / resume)
            if (low.matches(".*\\b(next|agla|aage|skip)\\b.*\\b(gaana|gana|song|music|video|track)\\b.*")
                    || low.matches("^(next|agla\\s+gaana|agla\\s+song)$")) {
                JarvisPhonePlugin.dispatchMediaStatic(getContext(), "next");
                replyAndDismiss("Agla gaana laga diya");
                return;
            }
            if (low.matches(".*\\b(previous|prev|pichla|peeche)\\b.*\\b(gaana|gana|song|music|video|track)\\b.*")) {
                JarvisPhonePlugin.dispatchMediaStatic(getContext(), "prev");
                replyAndDismiss("Pichla gaana laga diya");
                return;
            }
            if (low.matches(".*\\b(pause|roko|ruko|resume|play\\s*pause)\\b.*\\b(gaana|gana|song|music|video)?\\b.*")
                    && (low.equals("pause") || low.equals("resume") || low.contains("gaana") || low.contains("gana") || low.contains("song") || low.contains("music") || low.contains("video"))) {
                JarvisPhonePlugin.dispatchMediaStatic(getContext(), "toggle");
                replyAndDismiss("Ho gaya " + callMe);
                return;
            }

            // 6. Screen Lock / Back / Home / Recents / Scroll (Accessibility)
            if (low.matches(".*\\b(screen\\s*(band|off|lock)|phone\\s*lock|lock\\s*(kar|karo|screen))\\b.*")) {
                if (JarvisAccessibilityService.instance == null) {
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
                if (JarvisAccessibilityService.instance == null) {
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
                if (JarvisAccessibilityService.instance == null) {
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
                if (JarvisAccessibilityService.instance == null) {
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
            if (low.matches(".*\\b(scroll|swipe)\\b.*")) {
                if (JarvisAccessibilityService.instance == null) {
                    askAccessibility("Scroll ke liye Accessibility on karo");
                    return;
                }
                final boolean up = low.matches(".*\\b(up|upar|oopar|ooper)\\b.*");
                hide();
                main.postDelayed(new Runnable() {
                    @Override
                    public void run() {
                        if (JarvisAccessibilityService.instance != null) {
                            JarvisAccessibilityService.instance.scroll(up);
                        }
                    }
                }, 240);
                return;
            }

            // 7. Call / Dial a phone number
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

            // 8. YouTube search / play song or video
            if (low.matches(".*\\b(youtube|you\\s*tube|yt|utube|yutyub)\\b.*")
                    || low.matches(".*\\b(gaana|gana|gane|gaane|song|songs|video|bhajan|music)\\b.*\\b(chalao|chala|play|lagao|bajao|sunao|dekhao)\\b.*")
                    || low.matches(".*\\b(chalao|play|lagao|bajao)\\b.*\\b(gaana|gana|song|video|bhajan|music)\\b.*")) {
                String q = extractYoutubeQuery(low);
                final String finalQ = q;
                String msg = finalQ.isEmpty()
                        ? "YouTube khol rahi hoon " + callMe
                        : "YouTube par " + finalQ + " chala rahi hoon";
                replyAndRun(msg, new Runnable() {
                    @Override
                    public void run() {
                        JarvisPhonePlugin.openYoutubeStatic(getContext(), main, finalQ);
                        hide();
                    }
                });
                return;
            }

            // 9. Google Search
            if (low.matches(".*\\b(google\\s*(par|pe|me|mein)?\\s*search|search\\s*(karo|kar|on\\s*google))\\b.*")
                    || low.startsWith("search ")) {
                String q = low
                        .replaceAll("\\b(google|par|pe|me|mein|search|karo|kar|do|on|kholo)\\b", " ")
                        .replaceAll("\\s+", " ").trim();
                if (!q.isEmpty()) {
                    final String query = q;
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

            // 11. Open any app ("insta open karo", "open instagram", "whatsapp kholo", "kholo facebook", etc.)
            String appCandidate = extractAppName(low);
            if (appCandidate != null && !appCandidate.isEmpty()) {
                keepSpeakingOnHide = true;
                final JarvisPhonePlugin.ActionResult res = JarvisPhonePlugin.openAppStatic(getContext(), appCandidate);
                if (res.ok) {
                    String nice = (res.label != null && !res.label.isEmpty()) ? res.label : appCandidate;
                    setUiState(STATE_SPEAKING, nice + " khol rahi hoon...", "Opening " + nice);
                    speakAndThen(nice + " khol rahi hoon, " + callMe, new Runnable() {
                        @Override
                        public void run() {
                            keepSpeakingOnHide = false;
                            hide();
                        }
                    });
                    return;
                } else {
                    keepSpeakingOnHide = false;
                    replyAndStay(res.message != null ? res.message : appCandidate + " app nahi mila");
                    return;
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

            // 13. Fallback: try direct app match if user just spoke an app name like "Instagram" or "WhatsApp"
            if (low.split("\\s+").length <= 3) {
                keepSpeakingOnHide = true;
                JarvisPhonePlugin.ActionResult direct = JarvisPhonePlugin.openAppStatic(getContext(), low);
                if (direct.ok) {
                    String nice = (direct.label != null && !direct.label.isEmpty()) ? direct.label : low;
                    setUiState(STATE_SPEAKING, nice + " khol rahi hoon...", "Opening " + nice);
                    speakAndThen(nice + " khol rahi hoon, " + callMe, new Runnable() {
                        @Override
                        public void run() {
                            keepSpeakingOnHide = false;
                            hide();
                        }
                    });
                    return;
                }
                keepSpeakingOnHide = false;
            }

            // 14. Unknown command -> stay open briefly so user can retry or open full chat
            replyAndStay("Samajh nahi aaya " + callMe + ". Dobara bolo jaise insta open karo, ya orb tap karo");
        }

        private String extractYoutubeQuery(String low) {
            String q = low
                    .replaceAll("\\b(youtube|you\\s*tube|yt|utube|yutyub|par|pe|me|mein|open|kholo|khol|karo|kar|do|chalao|chala|play|lagao|laga|bajao|baja|sunao|dekhao|search|dhundo|on|gaana|gana|gane|gaane|song|songs|video|videos|ke|ka|ki)\\b", " ")
                    .replaceAll("\\s+", " ")
                    .trim();
            return q;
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
                    "telegram", "snapchat", "paytm", "phonepe", "gpay", "google pay",
                    "settings", "calculator", "clock", "play store", "maps", "gmail",
                    "messages", "contacts", "netflix", "hotstar", "twitter", "linkedin", "bgmi"
            };
            for (String k : known) {
                if (low.matches(".*\\b" + Pattern.quote(k) + "\\b.*")) {
                    return k;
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
            setUiState(STATE_SPEAKING, msg, "Executing...");
            speakAndThen(msg, new Runnable() {
                @Override
                public void run() {
                    if (action != null) action.run();
                }
            });
        }

        private void replyAndStay(String msg) {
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
            setUiState(STATE_SPEAKING, msg, "Bol rahi hoon...");
            speakAndThen(msg, new Runnable() {
                @Override
                public void run() {
                    if (!sessionVisible) return;
                    main.postDelayed(new Runnable() {
                        @Override
                        public void run() {
                            if (sessionVisible) startListening();
                        }
                    }, 200);
                }
            });
        }

        private void askAccessibility(String msg) {
            setUiState(STATE_IDLE, msg, "Accessibility needed");
            showActionButton("♿ Open Accessibility Settings", new View.OnClickListener() {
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
            speakAndThen(msg, new Runnable() {
                @Override
                public void run() {
                    scheduleAutoHide(9000);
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
