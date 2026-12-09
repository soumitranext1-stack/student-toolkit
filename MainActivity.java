package __APP_ID__;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Bundle;

import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final int REQ_RECORD_AUDIO = 1001;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(JarvisPhonePlugin.class);
        super.onCreate(savedInstanceState);
        handleAssistantIntent(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        handleAssistantIntent(intent);
    }

    private void handleAssistantIntent(Intent intent) {
        if (intent == null) return;

        // Floating Mini overlay se mic permission maangi gayi ho
        if (intent.getBooleanExtra("request_mic_permission", false)) {
            intent.removeExtra("request_mic_permission");
            requestMicPermissionIfNeeded();
            return;
        }

        // Agar kisi device par ACTION_ASSIST seedha MainActivity par aa jaye
        // aur VoiceInteractionService ready ho, to full app ki jagah floating popup dikhao
        String act = intent.getAction();
        if (Intent.ACTION_ASSIST.equals(act)
                && (intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0) {
            if (JarvisInteractionService.triggerPopup()) {
                intent.setAction(Intent.ACTION_MAIN);
                moveTaskToBack(true);
            }
        }
    }

    public void requestMicPermissionIfNeeded() {
        try {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.RECORD_AUDIO)
                    != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(
                        this,
                        new String[]{Manifest.permission.RECORD_AUDIO},
                        REQ_RECORD_AUDIO
                );
            }
        } catch (Exception ignored) {
        }
    }
}
