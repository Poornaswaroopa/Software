# CURVEOS Architecture (`WindAR` Spatial Experience)

> **"Your digital world, beyond the screen."**

CURVEOS is a modular spatial computing operating system prototype structured to separate the **WindAR interface layer**, **core OS services**, **hardware abstraction layer (HAL)**, **application ecosystem**, and **platform-specific integrations**.

> **Honesty Note**: This repository implements a high-fidelity, interactive **web-based software prototype** (React + TypeScript + Vite + Vanilla CSS) running in Chromium/WebView runtimes. It is **not** a bootable bare-metal operating system kernel or firmware image.

## Subsystem Map

```text
src/
├── core/            Kernel metadata, event bus, persistent storage, zero-asset Web Audio synth
├── hal/             Real browser/OS capability probes + honest Simulation fallbacks
│   ├── capabilities.ts    Camera, WebXR, Storage, Audio, Network, BT detection
│   ├── camera.ts          getUserMedia live passthrough + clean fallback
│   ├── handTracker.ts     Forefinger tracking interface (OpenXR/WebXR ready + Mouse Sim)
│   ├── xrSession.ts       WebXR session support probe (immersive-ar / immersive-vr)
│   └── systemControls.ts  Honest simulated vs native IPC radio bindings
├── spatial/         Canonical WindAR display constants (cm), FOV math, scaling engine
│   ├── displayConfig.ts   45×30, 30×10, 1 cm gap, 5×2, 10×2 @ ~1 m + zero-blur optical filters
│   ├── layoutEngine.ts    Viewport-adaptive cm → px + angular FOV solver
│   └── WindARFrame.tsx    Canonical AR planar & VR curved wing assembly
├── interaction/     Global forefinger reticle cursor + mandatory 5.0-second hold engine
│   ├── HoldEngine.tsx     60 fps DOM-ref reticle, progress ring, cancel-on-leave/release
│   └── HoldAction.tsx     Reusable 5s hold primitive supporting press-hold & hover-dwell
├── windows/         Spatial floating window manager (focus, z-order, drag, resize, min/max/close)
├── modes/
│   ├── ARMode.tsx         Camera passthrough or replaceable simulated rooms + placement HUD
│   ├── VRMode.tsx         Dedicated curved spatial sanctuary + subtle parallax horizon
│   └── SportsMode.tsx     Scoreboard, stopwatch, tactical board (zero health monitoring)
├── system/          Launcher, Quick Settings, Physical Home Button, Colour Display, Boot Splash
├── apps/            7 core apps + System Settings + virtual filesystem + Store catalog
└── state/           Unified OSContext synchronizing persistence, windows, VFS, and HAL
```

## Key Design Invariants

1. **Zero blur effects**: No `backdrop-filter: blur(...)` or `filter: blur(...)` anywhere in the codebase. Transparency and crisp hairline specular borders preserve optical clarity over live or simulated scenes.
2. **Exact WindAR proportions**: All four hardware surfaces scale uniformly from centimetre constants defined in `src/spatial/displayConfig.ts`.
3. **Mandatory 5.0-second hold**: All primary activations pass through `HoldAction` → `HoldEngine` with a locked `5000 ms` hold duration (`holdDurationMs: 5000`).
4. **Honest hardware boundaries**: Simulated camera feeds, mouse-simulated forefinger input, simulated radio toggles, simulated Store installs, and web/protocol app bridges are explicitly labeled.
5. **Sports Mode scope**: Strictly sports experience only — no heart-rate, medical, biometric, or health-monitoring features.
