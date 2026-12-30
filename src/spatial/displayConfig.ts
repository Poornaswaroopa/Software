import type { ColourPresetId, DisplayColourConfig } from '../core/types';

/**
 * Physical WindAR Spatial Display Specifications.
 * DO NOT alter these core proportions: they define the canonical CURVEOS hardware geometry.
 */
export const WINDAR_PHYSICAL_SPECS = {
  viewingDistanceCm: 100, // ~1 metre intended optical focus distance
  mainDisplay: {
    id: 'main-display',
    label: 'Main Display',
    widthCm: 45,
    heightCm: 30,
  },
  leftSecondaryDisplay: {
    id: 'left-secondary-display',
    label: 'Left Secondary Display',
    widthCm: 30,
    heightCm: 10,
    gapToMainCm: 1, // Exact 1 cm separation on the left side of the main display
  },
  homeButton: {
    id: 'physical-home-button',
    label: 'Physical Home Button',
    widthCm: 5,
    heightCm: 2,
  },
  colourAdjustDisplay: {
    id: 'colour-adjust-display',
    label: 'Colour Adjustment Display',
    widthCm: 10,
    heightCm: 2,
  },
  bottomRowGapBelowMainCm: 1.4,
  bottomControlSeparationCm: 1.8,
} as const;

export const COLOUR_PRESETS: Record<
  ColourPresetId,
  { name: string; note: string; config: Omit<DisplayColourConfig, 'preset'> }
> = {
  neutral: {
    name: 'Neutral Waveguide',
    note: 'Balanced 6500K optical clarity',
    config: { brightness: 100, temperature: 6500, intensity: 100 },
  },
  daylight: {
    name: 'Daylight Optical',
    note: 'Crisp high-visibility outdoor trim',
    config: { brightness: 112, temperature: 7100, intensity: 106 },
  },
  warm: {
    name: 'Warm Ambient',
    note: 'Softened 4600K indoor lighting',
    config: { brightness: 96, temperature: 4600, intensity: 94 },
  },
  cinema: {
    name: 'Cinema Contrast',
    note: 'Richer tonal depth for video',
    config: { brightness: 92, temperature: 6000, intensity: 118 },
  },
  'low-glare': {
    name: 'Low Glare',
    note: 'Reduced luminance for dim rooms',
    config: { brightness: 76, temperature: 5200, intensity: 88 },
  },
};

export function cmToFovDegrees(sizeCm: number, distanceCm: number): number {
  return (2 * Math.atan(sizeCm / (2 * distanceCm)) * 180) / Math.PI;
}

export function getTotalAssemblySpanCm() {
  const widthCm =
    WINDAR_PHYSICAL_SPECS.leftSecondaryDisplay.widthCm +
    WINDAR_PHYSICAL_SPECS.leftSecondaryDisplay.gapToMainCm +
    WINDAR_PHYSICAL_SPECS.mainDisplay.widthCm;

  const heightCm =
    WINDAR_PHYSICAL_SPECS.mainDisplay.heightCm +
    WINDAR_PHYSICAL_SPECS.bottomRowGapBelowMainCm +
    Math.max(
      WINDAR_PHYSICAL_SPECS.homeButton.heightCm,
      WINDAR_PHYSICAL_SPECS.colourAdjustDisplay.heightCm,
    );

  return { widthCm, heightCm };
}

/**
 * Generates pure non-blur CSS optical color filter from Colour Adjustment Display state.
 * Strictly avoids blur() to uphold WindAR optical clarity rules.
 */
export function buildOpticalFilterStyle(colour: DisplayColourConfig): string {
  const bright = Math.max(0.35, Math.min(1.35, colour.brightness / 100));
  const sat = Math.max(0.4, Math.min(1.5, colour.intensity / 100));
  // Subtle Kelvin approximation via sepia + hue-rotate (zero blur)
  const deltaK = (6500 - colour.temperature) / 3300; // +1 at 3200K (warm), -0.6 at 8500K (cool)
  const sepia = deltaK > 0 ? Math.min(0.28, deltaK * 0.28) : 0;
  const hue = deltaK < 0 ? Math.max(-14, deltaK * 18) : deltaK * -4;

  const parts = [`brightness(${bright.toFixed(3)})`, `saturate(${sat.toFixed(3)})`];
  if (sepia > 0.005) parts.push(`sepia(${sepia.toFixed(3)})`);
  if (Math.abs(hue) > 0.2) parts.push(`hue-rotate(${hue.toFixed(1)}deg)`);
  return parts.join(' ');
}

export function getOpticalTintOverlay(colour: DisplayColourConfig): string {
  const deltaK = (6500 - colour.temperature) / 3300;
  if (deltaK > 0.04) {
    return `rgba(255, 198, 130, ${(Math.min(0.14, deltaK * 0.14)).toFixed(3)})`;
  }
  if (deltaK < -0.04) {
    return `rgba(145, 200, 255, ${(Math.min(0.12, Math.abs(deltaK) * 0.12)).toFixed(3)})`;
  }
  return 'transparent';
}
