package __APP_ID__;

import android.accessibilityservice.AccessibilityServiceInfo;
import android.content.ComponentName;
import android.content.Context;
import android.provider.Settings;
import android.view.accessibility.AccessibilityManager;

import java.util.List;
import java.util.Locale;

/**
 * Helper class to detect JarvisAccessibilityService connection state:
 * - CONNECTED: live service instance is bound
 * - ENABLED_BUT_NOT_CONNECTED: enabled in Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES, but instance == null
 * - DISABLED_OR_RESTRICTED: disabled in Settings or blocked by Android 13+ Restricted Settings
 */
public final class AccessState {
    public enum State {
        CONNECTED,
        ENABLED_BUT_NOT_CONNECTED,
        DISABLED_OR_RESTRICTED
    }

    private AccessState() {
    }

    /**
     * Checks Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES for this app's accessibility component,
     * with AccessibilityManager fallback.
     */
    public static boolean isEnabledInSettings(Context ctx) {
        if (ctx == null) return false;
        String pkg = ctx.getPackageName();
        ComponentName target = new ComponentName(pkg, JarvisAccessibilityService.class.getName());
        String flatFull = target.flattenToString().toLowerCase(Locale.ROOT);
        String flatShort = target.flattenToShortString().toLowerCase(Locale.ROOT);
        String pkgLow = pkg.toLowerCase(Locale.ROOT);
        try {
            String enabled = Settings.Secure.getString(
                    ctx.getContentResolver(), Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES);
            if (enabled != null && !enabled.isEmpty()) {
                String[] parts = enabled.split(":");
                for (String part : parts) {
                    String trimmed = part.trim();
                    if (trimmed.isEmpty()) continue;
                    ComponentName parsed = ComponentName.unflattenFromString(trimmed);
                    if (parsed != null && target.equals(parsed)) {
                        return true;
                    }
                    String low = trimmed.toLowerCase(Locale.ROOT);
                    if (low.equals(flatFull) || low.equals(flatShort)
                            || (low.contains(pkgLow) && low.contains("jarvisaccessibilityservice"))) {
                        return true;
                    }
                }
            }
        } catch (Exception ignored) {
        }
        try {
            AccessibilityManager am = (AccessibilityManager) ctx.getSystemService(Context.ACCESSIBILITY_SERVICE);
            if (am != null) {
                List<AccessibilityServiceInfo> list =
                        am.getEnabledAccessibilityServiceList(AccessibilityServiceInfo.FEEDBACK_ALL_MASK);
                if (list != null) {
                    for (AccessibilityServiceInfo info : list) {
                        if (info != null && info.getId() != null) {
                            String id = info.getId().toLowerCase(Locale.ROOT);
                            if (id.contains(pkgLow) && id.contains("jarvisaccessibilityservice")) {
                                return true;
                            }
                        }
                    }
                }
            }
        } catch (Exception ignored) {
        }
        return false;
    }

    public static State detect(Context ctx) {
        if (JarvisAccessibilityService.instance != null) {
            return State.CONNECTED;
        }
        return isEnabledInSettings(ctx)
                ? State.ENABLED_BUT_NOT_CONNECTED
                : State.DISABLED_OR_RESTRICTED;
    }

    public static boolean isConnected(Context ctx) {
        return detect(ctx) == State.CONNECTED;
    }

    public static String messageForState(State state) {
        if (state == State.CONNECTED) return "";
        if (state == State.ENABLED_BUT_NOT_CONNECTED) {
            return "Accessibility on dikh rahi hai par connect nahi hui. Jarvis ko ek baar off karke phir on karo.";
        }
        return "Step 1: App Info -> three dots -> Allow restricted settings. Step 2: Accessibility -> Jarvis ON karo. Step 3: Wapas aakar status check karo. Har naya APK install karne ke baad ye dobara karna padta hai.";
    }
}
