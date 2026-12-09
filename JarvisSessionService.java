package __APP_ID__;

import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.service.voice.VoiceInteractionSession;
import android.service.voice.VoiceInteractionSessionService;

/**
 * Power button / headphone ka long-press / corner swipe se assistant bulaya jaye to
 * yahan "session" shuru hota hai. Hum Jarvis app ko "voice command" ke saath kholte hain
 * (beep bajti hai aur Mini sunna shuru karti hai), phir session ki apni screen chhupa dete hain.
 */
public class JarvisSessionService extends VoiceInteractionSessionService {
    @Override
    public VoiceInteractionSession onNewSession(Bundle args) {
        return new JarvisSession(this);
    }

    static class JarvisSession extends VoiceInteractionSession {
        JarvisSession(Context context) {
            super(context);
        }

        @Override
        public void onShow(Bundle args, int showFlags) {
            super.onShow(args, showFlags);
            try {
                setUiEnabled(false);
            } catch (Exception ignored) {
            }
            try {
                Context c = getContext();
                Intent i = new Intent(Intent.ACTION_VOICE_COMMAND);
                i.setClassName(c.getPackageName(), c.getPackageName() + ".MainActivity");
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                c.startActivity(i);
            } catch (Exception ignored) {
            }
            new Handler(Looper.getMainLooper()).post(new Runnable() {
                @Override
                public void run() {
                    try {
                        hide();
                    } catch (Exception ignored) {
                    }
                }
            });
        }
    }
}
