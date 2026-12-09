package __APP_ID__;

import android.content.Intent;
import android.speech.RecognitionService;
import android.speech.SpeechRecognizer;

/**
 * Android ko assistant ke saath ek recognition service ka naam chahiye hota hai.
 * Asli bolna-sunna Jarvis app ke andar Android ke speech dialog se hota hai,
 * isliye ye sirf ek khali (stub) service hai.
 */
public class JarvisRecognitionService extends RecognitionService {
    @Override
    public void onStartListening(Intent recognizerIntent, Callback listener) {
        try {
            listener.error(SpeechRecognizer.ERROR_CLIENT);
        } catch (Exception ignored) {
        }
    }

    @Override
    public void onCancel(Callback listener) {
    }

    @Override
    public void onStopListening(Callback listener) {
    }
}
