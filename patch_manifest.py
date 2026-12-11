#!/usr/bin/env python3
"""Capacitor ke banaye Android project me Jarvis ki permissions, service aur strings jodta hai."""
import re

MANIFEST = "android/app/src/main/AndroidManifest.xml"
STRINGS = "android/app/src/main/res/values/strings.xml"

TOP = """
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
    <uses-permission android:name="com.android.alarm.permission.SET_ALARM" />
    <uses-permission android:name="android.permission.WRITE_SECURE_SETTINGS" />

    <queries>
        <intent>
            <action android:name="android.intent.action.MAIN" />
            <category android:name="android.intent.category.LAUNCHER" />
        </intent>
        <intent>
            <action android:name="android.speech.action.RECOGNIZE_SPEECH" />
        </intent>
        <intent>
            <action android:name="android.speech.RecognitionService" />
        </intent>
        <intent>
            <action android:name="android.intent.action.TTS_SERVICE" />
        </intent>
        <intent>
            <action android:name="android.intent.action.VIEW" />
            <category android:name="android.intent.category.BROWSABLE" />
            <data android:scheme="https" />
        </intent>
        <package android:name="com.android.chrome" />
        <package android:name="com.google.android.youtube" />
        <package android:name="com.google.android.tts" />
        <package android:name="com.google.android.googlequicksearchbox" />
        <package android:name="com.google.android.as" />
    </queries>

"""

SERVICE = """
        <service
            android:name=".JarvisAccessibilityService"
            android:exported="true"
            android:label="@string/jarvis_service_label"
            android:permission="android.permission.BIND_ACCESSIBILITY_SERVICE"
            android:stopWithTask="false">
            <intent-filter>
                <action android:name="android.accessibilityservice.AccessibilityService" />
            </intent-filter>
            <meta-data
                android:name="android.accessibilityservice"
                android:resource="@xml/jarvis_accessibility" />
        </service>

"""

s = open(MANIFEST, encoding="utf-8").read()
if "JarvisAccessibilityService" not in s:
    if "<application" not in s or "</application>" not in s:
        raise SystemExit("AndroidManifest.xml me <application> nahi mila")
    s = s.replace("<application", TOP + "    <application", 1)
    s = s.replace("</application>", SERVICE + "    </application>", 1)
    open(MANIFEST, "w", encoding="utf-8").write(s)

t = open(STRINGS, encoding="utf-8").read()
if "jarvis_service_label" not in t:
    add = (
        '    <string name="jarvis_service_label">Jarvis</string>\n'
        '    <string name="jarvis_accessibility_desc">Mini ko screen par tap, scroll, back/home aur screen lock karne deta hai.</string>\n'
    )
    t = re.sub(r"</resources>\s*$", add + "</resources>\n", t)
    open(STRINGS, "w", encoding="utf-8").write(t)

# Browser login ke baad "studygamejarvis://auth" link se Jarvis app wapas khulti hai
FILTER = """
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="studygamejarvis" android:host="auth" />
            </intent-filter>
"""
m2 = open(MANIFEST, encoding="utf-8").read()
if "studygamejarvis" not in m2:
    if "</activity>" not in m2:
        raise SystemExit("AndroidManifest.xml me <activity> nahi mila")
    m2 = m2.replace("</activity>", FILTER + "        </activity>", 1)
    open(MANIFEST, "w", encoding="utf-8").write(m2)

# Bluetooth headphone ka "voice command" (long-press) signal Jarvis tak laane ke liye
VOICE_FILTER = """
            <intent-filter>
                <action android:name="android.intent.action.VOICE_COMMAND" />
                <category android:name="android.intent.category.DEFAULT" />
            </intent-filter>
"""
m3 = open(MANIFEST, encoding="utf-8").read()
if "VOICE_COMMAND" not in m3:
    if "</activity>" not in m3:
        raise SystemExit("AndroidManifest.xml me <activity> nahi mila")
    m3 = m3.replace("</activity>", VOICE_FILTER + "        </activity>", 1)
    open(MANIFEST, "w", encoding="utf-8").write(m3)

# Jarvis ko "Default digital assistant app" list me laane ke liye: ASSIST filter + 3 services
ASSIST_FILTER = """
            <intent-filter>
                <action android:name="android.intent.action.ASSIST" />
                <category android:name="android.intent.category.DEFAULT" />
            </intent-filter>
"""
ASSIST_SERVICES = """
        <service
            android:name=".JarvisInteractionService"
            android:exported="true"
            android:label="@string/app_name"
            android:permission="android.permission.BIND_VOICE_INTERACTION"
            android:stopWithTask="false">
            <meta-data
                android:name="android.voice_interaction"
                android:resource="@xml/jarvis_voice_interaction" />
            <intent-filter>
                <action android:name="android.service.voice.VoiceInteractionService" />
            </intent-filter>
        </service>

        <service
            android:name=".JarvisSessionService"
            android:exported="true"
            android:permission="android.permission.BIND_VOICE_INTERACTION"
            android:stopWithTask="false" />

        <service
            android:name=".JarvisRecognitionService"
            android:exported="true"
            android:label="@string/app_name">
            <intent-filter>
                <action android:name="android.speech.RecognitionService" />
                <category android:name="android.intent.category.DEFAULT" />
            </intent-filter>
        </service>

"""
m4 = open(MANIFEST, encoding="utf-8").read()
changed = False
if "android.intent.action.ASSIST" not in m4:
    if "</activity>" not in m4:
        raise SystemExit("AndroidManifest.xml me <activity> nahi mila")
    m4 = m4.replace("</activity>", ASSIST_FILTER + "        </activity>", 1)
    changed = True
if "JarvisInteractionService" not in m4:
    if "</application>" not in m4:
        raise SystemExit("AndroidManifest.xml me </application> nahi mila")
    m4 = m4.replace("</application>", ASSIST_SERVICES + "    </application>", 1)
    changed = True
if changed:
    open(MANIFEST, "w", encoding="utf-8").write(m4)

# Google login (Credential Manager) ki libraries app/build.gradle me jodo
GRADLE = "android/app/build.gradle"
DEPS = """
    implementation "androidx.credentials:credentials:1.3.0"
    implementation "androidx.credentials:credentials-play-services-auth:1.3.0"
    implementation "com.google.android.libraries.identity.googleid:googleid:1.1.1"
"""
g = open(GRADLE, encoding="utf-8").read()
if "googleid" not in g:
    g2 = re.sub(r"^dependencies \{", lambda m: "dependencies {" + DEPS, g, count=1, flags=re.M)
    if g2 == g:
        raise SystemExit("app/build.gradle me dependencies block nahi mila")
    open(GRADLE, "w", encoding="utf-8").write(g2)

print("Manifest, strings aur gradle patch ho gaye")
