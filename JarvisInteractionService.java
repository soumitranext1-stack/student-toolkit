package __APP_ID__;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.service.voice.VoiceInteractionService;
import android.service.voice.VoiceInteractionSession;

/**
 * Isse Jarvis phone ki Settings > Default apps > Digital assistant app list me dikhti hai.
 * Power button hold karne par Android JarvisSessionService ka floating popup dikhata hai.
 */
public class JarvisInteractionService extends VoiceInteractionService {
    public static volatile JarvisInteractionService activeInstance;

    @Override
    public void onReady() {
        super.onReady();
        activeInstance = this;
    }

    @Override
    public void onShutdown() {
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
        final JarvisInteractionService svc = activeInstance;
        if (svc == null) return false;
        try {
            new Handler(Looper.getMainLooper()).post(new Runnable() {
                @Override
                public void run() {
                    try {
                        svc.showSession(new Bundle(), VoiceInteractionSession.SHOW_WITH_ASSIST);
                    } catch (Exception ignored) {
                    }
                }
            });
            return true;
        } catch (Exception ignored) {
            return false;
        }
    }
}
