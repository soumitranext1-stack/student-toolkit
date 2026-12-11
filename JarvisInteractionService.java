package __APP_ID__;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.service.voice.VoiceInteractionService;
import android.service.voice.VoiceInteractionSession;
import android.util.Log;

/**
 * Isse Jarvis phone ki Settings > Default apps > Digital assistant app list me dikhti hai.
 * Power button hold karne par Android JarvisSessionService ka floating popup dikhata hai.
 */
public class JarvisInteractionService extends VoiceInteractionService {
    private static final String TAG = "MiniVoice";
    public static volatile JarvisInteractionService activeInstance;

    public static final String EXTRA_FOLLOWUP_MSG = "mini_followup_msg";
    public static final String EXTRA_FOLLOWUP_ASK_NEXT = "mini_followup_ask_next";
    public static final String EXTRA_FOLLOWUP_STATE = "mini_followup_state";

    @Override
    public void onCreate() {
        super.onCreate();
        activeInstance = this;
        Log.d(TAG, "JarvisInteractionService onCreate");
    }

    @Override
    public void onReady() {
        super.onReady();
        activeInstance = this;
        Log.d(TAG, "JarvisInteractionService onReady");
    }

    @Override
    public void onShutdown() {
        Log.d(TAG, "JarvisInteractionService onShutdown");
        if (activeInstance == this) {
            activeInstance = null;
        }
        super.onShutdown();
    }

    /**
     * Floating Gemini-style Mini popup ko programmatically trigger karta hai
     * (e.g. app ke andar "Test Popup" ya ACTION_ASSIST fallback se).
     */
    public static boolean triggerPopup() {
        return triggerPopupWithArgs(new Bundle());
    }

    /**
     * Automation (YouTube play / Instagram DM / in-app search) ke dauran Mini overlay ko
     * chhupa kar kaam karne ke baad dobara follow-up message ke saath dikhata hai.
     */
    public static boolean triggerFollowUp(String spokenMessage, boolean askNext) {
        return triggerFollowUp(spokenMessage, askNext, -1);
    }

    public static boolean triggerFollowUp(String spokenMessage, boolean askNext, int nextConvState) {
        Bundle args = new Bundle();
        args.putString(EXTRA_FOLLOWUP_MSG, spokenMessage == null ? "" : spokenMessage);
        args.putBoolean(EXTRA_FOLLOWUP_ASK_NEXT, askNext);
        if (nextConvState >= 0) {
            args.putInt(EXTRA_FOLLOWUP_STATE, nextConvState);
        }
        Log.d(TAG, "triggerFollowUp: askNext=" + askNext + " state=" + nextConvState + " msg=" + spokenMessage);
        return triggerPopupWithArgs(args);
    }

    private static boolean triggerPopupWithArgs(final Bundle args) {
        final JarvisInteractionService svc = activeInstance;
        if (svc == null) {
            Log.d(TAG, "triggerPopupWithArgs: activeInstance is null");
            return false;
        }
        try {
            new Handler(Looper.getMainLooper()).post(new Runnable() {
                @Override
                public void run() {
                    try {
                        svc.showSession(args != null ? args : new Bundle(),
                                VoiceInteractionSession.SHOW_WITH_ASSIST);
                    } catch (Exception e) {
                        Log.d(TAG, "showSession failed: " + e.getMessage());
                    }
                }
            });
            return true;
        } catch (Exception e) {
            Log.d(TAG, "triggerPopupWithArgs error: " + e.getMessage());
            return false;
        }
    }
}
