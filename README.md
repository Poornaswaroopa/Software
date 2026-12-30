# CURVEOS · WindAR Spatial Operating System Prototype

> **"Your digital world, beyond the screen."**

**CURVEOS** is an interactive, modular spatial computing operating system prototype featuring the **WindAR** transparent AR/VR interface. It implements the exact physical display proportions, zero-blur transparent optical aesthetic, forefinger cursor control with mandatory **5-second hold** activation, dedicated AR / VR / Sports modes, seven integrated applications, Quick Settings, Colour Adjustment Display, virtual filesystem, and a 16 GB ROM storage budget model.

> **Important Scope Notice**: CURVEOS is delivered as an installable **Android application APK (`CURVEOS.apk`)** backed by the modular React + TypeScript + Vite WindAR interface inside a native Kotlin shell (`Camera2` + `WebViewAssetLoader` + Android hardware bridge). Standard Android apps cannot replace the Android kernel, bootloader, or protected system launcher. All simulated features and platform restrictions are explicitly labeled.

---

## Android APK Deliverable (`CURVEOS.apk`)

- **File**: [`CURVEOS.apk`](CURVEOS.apk) (`33 MB` / `33,768,633 bytes`, package `com.curveos.windar`, `v0.2.0-alpha` / `versionCode 2`, Android 8.0+ / `minSdk 26`, `targetSdk 35`)
- **What's New in v0.2.0-alpha**:
  - **Real On-Device Hand Tracking**: Bundled offline MediaPipe `HandLandmarker` (`hand_landmarker.task`, `arm64-v8a` + `armeabi-v7a`) streaming index fingertip (`#8`) + thumb-index pinch gestures for **hands-free 5.0s dwell control across every app & button**, pinch-to-drag windows, pinch-to-slide sliders, and pinch-to-scroll.
  - **Android XR–Style VR Passthrough**: Live `Camera2` (Rear/Front flip) remains visible behind the curved 3D VR workspace with a **`DIM` slider (`0%–100%`)** blending camera passthrough into the Sanctuary horizon, plus **3-DoF gyroscope anchoring** and **`Recenter`**.
- **Verification**: Validated with `aapt2 dump badging`, `apksigner verify` (Signature Scheme v2), and `zipalign -c 4`.
- **Standalone Browser Test File**: [`CURVEOS.html`](CURVEOS.html) (`1.83 MB`, self-contained offline HTML — double-click to open directly in any PC browser with no server needed; rebuild with `npm run build:html`).
- **Full Guide**: [Android APK Build, Install & Testing Guide](docs/ANDROID_BUILD_AND_INSTALL.md)

```bash
# Install on a connected Android phone / emulator via ADB
adb install -r CURVEOS.apk
adb shell am start -n com.curveos.windar/.MainActivity

# Rebuild the APK from source
npm run build:android
cd android && gradle assembleRelease --no-daemon
```

---

## Core Specifications Preserved

- **Physical WindAR Geometry (~1.0 m focus distance)**
  - Main Display: **45 cm × 30 cm** (3:2)
  - Left Secondary Display: **30 cm × 10 cm** (3:1), positioned **1 cm** to the left of the Main Display
  - Physical Home Button: **5 cm × 2 cm** (2.5:1)
  - Colour Adjustment Display: **10 cm × 2 cm** (5:1)
- **Visual Design**: Strictly **zero `blur()` effects** anywhere; transparent optical layers with crisp hairline borders over real camera passthrough or replaceable simulated environments.
- **Interaction**: Forefinger reticle cursor (`Mouse Simulation Mode` when hardware tracking is unavailable) with a **mandatory 5.0-second hold** activation ring and early-release cancellation. Supports both *Press & Hold* and *Hover Dwell* trigger modes.
- **Dedicated Modes**:
  - **AR Mode**: Live `getUserMedia` camera passthrough or replaceable simulated Studio / Terrace / Custom room feeds with spatial placement anchor.
  - **VR Mode**: Distinct angled 3D wing layout, serene architectural horizon with depth parallax, near-field control console, and orbital dock.
  - **Sports Mode**: Match scoreboard, stopwatch with laps, interactive tactical field board, and broadcast shortcuts — **strictly zero health or biometric monitoring**.
- **Seven Integrated Applications**:
  1. **Firefox** (browser entry point, bookmarks, external launch, sandboxed preview)
  2. **Images** (full local gallery viewer, thumbnails, upload, zoom, rotate, fullscreen)
  3. **YouTube** (official `youtube-nocookie` embed loader + external links)
  4. **Store** (catalog, details, 16 GB budget impact, persisted simulated install/uninstall)
  5. **Steam** (`steam://open/main` protocol handoff + web store links)
  6. **File Manager** (virtual 16 GB partition tree, create/edit/rename/delete/upload, opens images in Images app)
  7. **JioHotstar** (official web entry point with honest DRM/iframe notice)
- **System Features**: Quick Settings, 10-section System Settings, live non-blur Colour Adjustment controls (Brightness, Colour Temperature K, Intensity, Presets).

---

## Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build production bundle (runs strict TypeScript check first)
npm run build

# Measure actual prototype bundle against the 16 GB ROM target budget
npm run audit:storage

# Preview built production bundle
npm run preview
```

---

## Measured Prototype Storage (`npm run audit:storage`)

- **Total `dist/` bundle**: `1.28 MB` (`346.7 KB` JS / `103.5 KB` gzip, `29.4 KB` CSS / `6.1 KB` gzip, `935.9 KB` optimized JPEG assets, `1.0 KB` HTML)
- **Share of 16 GB ROM budget**: `0.0078%` *(prototype UI layer only; excludes native OS kernel/compositor/apps)*

---

## Documentation

- [Architecture & Subsystems](docs/ARCHITECTURE.md)
- [WindAR Physical Display Spec & FOV Math](docs/WINDAR_DISPLAY_SPEC.md)
- [Hardware Integration Roadmap](docs/HARDWARE_ROADMAP.md)
- [16 GB ROM Storage Budget](docs/STORAGE_BUDGET_16GB.md)
- [License](LICENSE)
