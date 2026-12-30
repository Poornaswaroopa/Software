# CURVEOS Android APK — Build, Install & Testing Guide

**Deliverable**: [`CURVEOS.apk`](../CURVEOS.apk) (`com.curveos.windar`, v`0.2.0-alpha` / `versionCode 2`, `minSdk 26` / Android 8.0+, `targetSdk 35` / Android 15)

- **File size**: `33 MB` (`33,768,633 bytes` — includes offline MediaPipe `hand_landmarker.task` + `arm64-v8a` & `armeabi-v7a` native libs)
- **SHA-256**: `bfed088c18c65ce2efe77428fe89baa2191195cf3bdffa3aac186390e82661ad`
- **APK Signature**: Verified with `apksigner` (APK Signature Scheme v2)
- **Alignment**: Verified with `zipalign -c 4`

> **Platform Honesty Notice**: CURVEOS runs as a full-screen immersive **app-level spatial OS shell** on Android. Per Android security architecture, a standard APK cannot replace the Android kernel, bootloader, or protected system launcher, nor silently toggle system Wi-Fi on Android 10+. Where OS-level privileges are restricted, CURVEOS opens official Android Settings Panels or clearly marks application-level alternatives.

---

## Native Android Architecture (`android/`)

```text
android/
├── settings.gradle.kts        # Google Maven + Google Maven Central mirror
├── build.gradle.kts           # AGP 8.5.2 + Kotlin 1.9.24
├── gradle.properties
└── app/
    ├── build.gradle.kts       # compileSdk 35, targetSdk 35, minSdk 26, lean AndroidX deps
    ├── proguard-rules.pro     # Preserves CurveOSBridge @JavascriptInterface methods
    └── src/main/
        ├── AndroidManifest.xml
        ├── assets/www/        # Compiled offline WindAR bundle (synced from dist/)
        ├── kotlin/com/curveos/windar/
        │   ├── MainActivity.kt       # Immersive fullscreen + Camera2 TextureView + transparent WebViewAssetLoader + SAF file picker
        │   ├── Camera2Controller.kt  # Rear Camera2 passthrough preview directly behind WindAR UI
        │   └── CurveOSBridge.kt      # Native intents, Wi-Fi/BT info & panels, brightness, volume, orientation, haptics, StatFs storage
        └── res/                      # Adaptive launcher icon, theme, network security config
```

## Installing `CURVEOS.apk` on an Android Device

### Option A — Via ADB (Recommended)

```bash
# 1. Enable Developer Options & USB Debugging on your Android phone
# 2. Connect via USB and confirm device visibility
adb devices

# 3. Install (or upgrade) CURVEOS.apk
adb install -r CURVEOS.apk

# 4. Launch directly
adb shell am start -n com.curveos.windar/.MainActivity
```

### Option B — Direct On-Device Install

1. Copy `CURVEOS.apk` to your Android phone (USB, Drive, or local transfer).
2. Open it in your phone's Files app.
3. Grant **Install unknown apps** permission when prompted and tap **Install**.

*(Note: Prototype APK is signed with the standard Android debug certificate so it installs immediately for evaluation. Sign with a private release keystore before public distribution.)*

---

## Rebuilding from Source

Prerequisites: **Node.js 20+**, **JDK 17+**, **Gradle 8.8+**, and **Android SDK** (`platforms;android-35`, `build-tools;35.0.0`) with `ANDROID_HOME` configured.

```bash
# 1. Install web UI dependencies & build + sync WindAR bundle into android/app/src/main/assets/www/
npm install
npm run build:android

# 2. Set android/local.properties to your Android SDK path
echo "sdk.dir=/path/to/android-sdk" > android/local.properties

# 3. Build the Android APK with Gradle
cd android && gradle assembleRelease --no-daemon

# 4. Copy & verify the APK
cp app/build/outputs/apk/release/app-release.apk ../CURVEOS.apk
apksigner verify --verbose --print-certs ../CURVEOS.apk
zipalign -c 4 ../CURVEOS.apk
```

---

## Testing & Verification Status

### Verified in Build Environment (Headless Linux VM)

- **Native Kotlin compilation & lint**: `gradle assembleRelease --no-daemon` passed (`48 actionable tasks: 48 executed`, `lintVitalRelease` clean).
- **`aapt2 dump badging`**: Confirmed `com.curveos.windar`, `minSdkVersion: 26`, `targetSdkVersion: 35`, `launchable-activity: com.curveos.windar.MainActivity`, and required permissions (`CAMERA`, `INTERNET`, `ACCESS_NETWORK_STATE`, `ACCESS_WIFI_STATE`, `BLUETOOTH`, `BLUETOOTH_CONNECT`, `VIBRATE`).
- **`apksigner verify`**: Passed APK Signature Scheme v2.
- **`zipalign -c 4`**: Passed (`ZIPALIGN OK`).
- **Archive contents**: Confirmed compiled `classes.dex` (`4.7 MB` uncompressed), binary `AndroidManifest.xml`, `resources.arsc`, adaptive vector icon, and all offline WindAR assets inside `assets/www/`.

### Runtime Device / Emulator Verification Checklist (Run on Your Device/AVD)

> **Environment Limitation**: This remote build VM has no `/dev/kvm` hardware virtualization, no Android emulator binary/system images, and no physical Android device attached (`adb devices` empty). Runtime installation and live Camera2 tests must therefore be executed on a physical Android phone or KVM-enabled Android emulator.

When testing on your phone or AVD:

1. **Launch & Full-Screen Immersion**: Confirm status/navigation bars hide smoothly and CURVEOS opens in landscape with the exact WindAR proportions (`45×30`, `30×10`, `1 cm` gap, `5×2`, `10×2`).
2. **AR Live Camera2 Passthrough**: Tap/hold `Camera` → grant Camera permission → verify the real rear camera feed shines cleanly behind the transparent zero-blur panels. Deny permission once to confirm clean fallback to the simulated Studio room.
3. **5-Second Hold & Haptics**: Hold any app icon for ~1.5s and release (cancels with subtle haptic); hold for a full 5.0s (ticks each second, firm confirmation pulse, launches floating window).
4. **Native App Ecosystem**: Open Firefox, YouTube, Steam, JioHotstar — verify installed Android apps launch natively, and missing apps fall back cleanly to the browser with an honest toast notice.
5. **Images & File Manager**: Confirm 5 bundled offline photos load inside Images, import a real photo via Android's document picker, create/edit/delete a file inside File Manager.
6. **Quick Settings & System Settings**: Confirm brightness slider adjusts device window brightness, volume slider updates `STREAM_MUSIC`, Orientation switches between `Landscape` / `Auto` / `Portrait`, `Android Wi-Fi` / `Android BT` open official Android Settings Panels, and `Storage (16 GB)` shows real `StatFs` device storage alongside the 16 GB ROM target budget.
7. **VR & Sports Modes**: Verify distinct tilted VR wing layout and confirm Sports Mode contains only scoreboard, stopwatch, tactical board, and streams (zero health/biometric features).
