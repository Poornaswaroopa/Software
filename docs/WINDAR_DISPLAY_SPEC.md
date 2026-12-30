# WindAR Spatial Display Specifications

CURVEOS enforces the following canonical physical geometry for the **WindAR** optical interface at an intended focal viewing distance of approximately **1 metre (100 cm)**.

## Physical Component Dimensions

| Component | Width | Height | Position / Separation | Aspect Ratio | Approx. FOV @ 100 cm |
| --- | :---: | :---: | --- | :---: | :---: |
| **Main Display** | 45 cm | 30 cm | Primary focal center | 1.50 : 1 (3:2) | 25.4° × 17.1° |
| **Left Secondary Display** | 30 cm | 10 cm | Left edge of Main Display, **1 cm gap** | 3.00 : 1 | 17.1° × 5.7° |
| **Physical Home Button** | 5 cm | 2 cm | Centered beneath Main Display | 2.50 : 1 | 2.9° × 1.1° |
| **Colour Adjustment Display** | 10 cm | 2 cm | Beside Home Button beneath Main Display | 5.00 : 1 | 5.7° × 1.1° |

Total horizontal assembly width: `30 + 1 + 45 = 76 cm` (~41.6° horizontal span at 100 cm).

## Angular FOV Formula

Implemented in `src/spatial/displayConfig.ts` (`cmToFovDegrees`):

```text
FOV_deg = 2 × atan(size_cm / (2 × distance_cm)) × (180 / π)
```

## Scalable Layout Engine

`src/spatial/layoutEngine.ts` computes a single uniform `pxPerCm` factor from the active viewport width and height while reserving breathing room for status chrome and surrounding passthrough context:

- Desktop (`1440×900`): Renders the entire 76 cm × 33.4 cm assembly proportionally with crisp pixel readouts.
- Ultrawide / HMD (`1920×1080+`): Scales up while honoring user `displayScale` (`78%–112%`).
- Compact tablets/phones: Scales proportionally without distorting aspect ratios or collapsing the `1 cm` gap (`>= 2 px` floor).

## AR vs. VR Geometry

- **AR Mode**: Planar transparent waveguide arrangement anchored in the user's real or simulated camera view.
- **VR Mode**: Distinct angled wing geometry (`rotateY(8°–26°)` configurable on the Left Secondary Display), near-field tilted control console (`5×2 cm` & `10×2 cm`), elevated orbital dock, and serene horizon depth parallax.
