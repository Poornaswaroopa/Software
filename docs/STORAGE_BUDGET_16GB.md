# CURVEOS 16 GB ROM Storage Budget

CURVEOS targets a lightweight **16 GB ROM** hardware footprint. Per engineering rules, we strictly separate the **planned native OS budget** from the **actually measured web prototype build**.

## 1. Measured Prototype Footprint (`npm run audit:storage`)

Measured on `dist/` after production build (`tsc --noEmit && vite build`):

- **Total `dist/` bundle**: **1.28 MB** (`1,344,543 bytes`) — `0.0078%` of 16 GB
  - JavaScript: `346.7 KB` (`103.5 KB` gzipped)
  - CSS: `29.4 KB` (`6.1 KB` gzipped)
  - Optimized visual assets (6 JPEG images): `935.9 KB`
  - HTML & metadata: `1.0 KB`

Re-run measurement anytime with:

```bash
npm run build && npm run audit:storage
```

> **Important**: `1.28 MB` covers ONLY the WindAR prototype UI and bundled sample images. It does **not** include a Linux kernel, GPU drivers, OpenXR runtime, Firefox binary, Steam runtime, or Android frameworks.

## 2. Planned Native 16 GB Partition Architecture

| Partition | Mount Path | Target Budget | Purpose |
| --- | --- | :---: | --- |
| Core System | `/system` | 4.2 GB | Read-only EROFS/squashfs kernel, compositor, OpenXR, WindAR shell |
| Applications | `/apps` | 4.8 GB | Core native/web-wrapped apps (Firefox, Images, Steam bridge, etc.) |
| User Files | `/home/user` | 4.0 GB | Photos, documents, downloads, spatial anchors |
| Configuration | `/config` | 0.5 GB | Display calibration profiles, colour presets, input mapping |
| Cached Data | `/cache` | 1.0 GB | Auto-prunable thumbnails, shader caches, web cache |
| Future Packages | `/packages` | 1.5 GB | Reserved staging area for updates & expansion packages |
| **Total** | | **16.0 GB** | **Strict hardware ROM ceiling** |

## Optimization Practices Applied

- Zero UI framework bloat (only `react` + `react-dom` runtime dependencies).
- Zero icon library bundle (bespoke inline SVG `Icons.tsx`).
- Zero audio file assets (synthesized Web Audio API tones).
- All visual assets resized and JPEG-compressed (`37 KB – 247 KB` each).
- Zero `blur()` compositing passes (reduces VRAM bandwidth & GPU power on headsets).
