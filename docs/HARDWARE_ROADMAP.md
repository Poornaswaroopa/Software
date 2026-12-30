# CURVEOS Hardware Integration Roadmap

This document explains how the current interactive WindAR web prototype transitions to real AR/VR hardware, and identifies which capabilities require native OS or sensor integration.

## Prototype vs. Real Hardware Matrix

| Subsystem | Current Prototype Status | Real Hardware Integration Target |
| --- | --- | --- |
| **OS Boot & Kernel** | Browser/Vite app (non-bootable) | Minimal Linux (`buildroot` / Yocto / Android XR) + Wayland/DRM |
| **Spatial Compositor** | CSS 3D + DOM window layer | `wlroots` / Monado OpenXR compositor (`XR_KHR_composition_layer`) |
| **Camera Passthrough** | `getUserMedia` live feed OR replaceable simulated rooms | Dual stereo RGB passthrough cameras + hardware ISP + 6-DoF SLAM |
| **Forefinger Tracking** | Mouse / touch / hover-dwell simulation | OpenXR `XR_EXT_hand_tracking` (`XR_HAND_JOINT_INDEX_TIP_EXT`) / IR optical sensors |
| **Physical Home Button** | On-screen `5 × 2 cm` capacitive button (`5s` hold) | Capacitive / tactile GPIO input routed through `libinput` / evdev |
| **Colour Adjust Display** | On-screen `10 × 2 cm` strip + non-blur CSS optical filter | Secondary micro-OLED strip + hardware LUT / PWM backlight driver |
| **Wi-Fi / Bluetooth** | Persisted simulated toggles & device list | D-Bus (`NetworkManager`, `BlueZ`) or Android Binder services |
| **Audio** | Synthesized Web Audio API tones | PipeWire / ALSA / spatial HRTF OpenAL output |
| **App Packages (Store)** | Simulated install state in `localStorage` | Signed `.cospkg` (AppImage / Flatpak / APK) daemon with signature checks |
| **Firefox / YouTube / JioHotstar** | External links + supported embed endpoints | Native Gecko/Firefox package, Widevine L1 DRM media runtime |
| **Steam** | `steam://open/main` URI handoff + web links | Native Linux Steam client + SteamVR / Proton OpenXR layer |
| **Storage (16 GB ROM)** | Virtual filesystem in `localStorage` + `dist/` audit | Real ext4 / EROFS read-only system + f2fs writable `/home/user` |

## Recommended Target Stack for Hardware Prototype v1

1. **Compute Module**: ARM64 SoC with Vulkan/OpenGLES 3.2 GPU and ISP (e.g., Snapdragon XR-class or RK3588 dev board for tethered bench testing).
2. **Display Path**: Dual micro-OLED waveguides + secondary `10×2 cm` colour calibration bar over SPI/DSI.
3. **Runtime Shell**: Embed this React/TypeScript WindAR shell inside **Tauri (Rust + WPE WebKit)** or **Electron** first for desktop/Linux hardware IPC (D-Bus, native app spawning, real `steam`/`firefox` binary detection, real filesystem), then port the compositor frame to **Rust + OpenXR / Vulkan**.
