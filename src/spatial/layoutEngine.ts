import { cmToFovDegrees, getTotalAssemblySpanCm, WINDAR_PHYSICAL_SPECS } from './displayConfig';
import type { SecondaryAlign } from '../core/types';

export interface SpatialRectPx {
  width: number;
  height: number;
}

export interface ComputedWindARLayout {
  pxPerCm: number;
  totalWidthPx: number;
  totalHeightPx: number;
  mainDisplay: SpatialRectPx;
  leftSecondary: SpatialRectPx;
  gapPx: number;
  homeButton: SpatialRectPx;
  colourAdjust: SpatialRectPx;
  bottomRowGapPx: number;
  bottomControlGapPx: number;
  secondaryVerticalOffsetPx: number;
  compactMode: boolean;
  fov: {
    mainHorizontalDeg: number;
    mainVerticalDeg: number;
    leftHorizontalDeg: number;
    leftVerticalDeg: number;
    gapDeg: number;
    totalHorizontalDeg: number;
  };
}

/**
 * Computes exact pixel geometry preserving the physical WindAR cm ratios across
 * any monitor, tablet, or headset resolution.
 */
export function computeWindARLayout(
  viewportWidth: number,
  viewportHeight: number,
  displayScale: number,
  viewingDistanceCm: number,
  secondaryAlign: SecondaryAlign,
): ComputedWindARLayout {
  const { widthCm: totalWcm, heightCm: totalHcm } = getTotalAssemblySpanCm();
  const compactMode = viewportWidth < 860;

  // Reserve comfortable spatial breathing margin around the optical array for status & passthrough room context
  const horizontalReserve = compactMode ? 28 : Math.max(56, viewportWidth * 0.08);
  const verticalReserve = compactMode ? 88 : Math.max(108, viewportHeight * 0.14);

  const availW = Math.max(320, viewportWidth - horizontalReserve);
  const availH = Math.max(260, viewportHeight - verticalReserve);

  const fitByWidth = availW / totalWcm;
  const fitByHeight = availH / totalHcm;

  // Base fit preserves the entire 76 cm × 33.4 cm assembly proportionally at all times
  const basePxPerCm = Math.min(fitByWidth, fitByHeight);
  const pxPerCm = Math.max(4.4, basePxPerCm * Math.max(0.76, Math.min(1.12, displayScale)));

  // Clamp if user zoom exceeds viewport slightly while keeping exact proportions
  const safePxPerCm = Math.min(
    pxPerCm,
    Math.min((viewportWidth - 16) / totalWcm, (viewportHeight - 64) / totalHcm),
  );

  const mainDisplay: SpatialRectPx = {
    width: Math.round(WINDAR_PHYSICAL_SPECS.mainDisplay.widthCm * safePxPerCm),
    height: Math.round(WINDAR_PHYSICAL_SPECS.mainDisplay.heightCm * safePxPerCm),
  };

  const leftSecondary: SpatialRectPx = {
    width: Math.round(WINDAR_PHYSICAL_SPECS.leftSecondaryDisplay.widthCm * safePxPerCm),
    height: Math.round(WINDAR_PHYSICAL_SPECS.leftSecondaryDisplay.heightCm * safePxPerCm),
  };

  // Exact 1 cm separation gap (never below 2px so separation remains visibly distinct even on tiny screens)
  const gapPx = Math.max(
    2,
    Math.round(WINDAR_PHYSICAL_SPECS.leftSecondaryDisplay.gapToMainCm * safePxPerCm),
  );

  const homeButton: SpatialRectPx = {
    width: Math.round(WINDAR_PHYSICAL_SPECS.homeButton.widthCm * safePxPerCm),
    height: Math.round(WINDAR_PHYSICAL_SPECS.homeButton.heightCm * safePxPerCm),
  };

  const colourAdjust: SpatialRectPx = {
    width: Math.round(WINDAR_PHYSICAL_SPECS.colourAdjustDisplay.widthCm * safePxPerCm),
    height: Math.round(WINDAR_PHYSICAL_SPECS.colourAdjustDisplay.heightCm * safePxPerCm),
  };

  const bottomRowGapPx = Math.max(
    6,
    Math.round(WINDAR_PHYSICAL_SPECS.bottomRowGapBelowMainCm * safePxPerCm),
  );
  const bottomControlGapPx = Math.max(
    8,
    Math.round(WINDAR_PHYSICAL_SPECS.bottomControlSeparationCm * safePxPerCm),
  );

  let secondaryVerticalOffsetPx = 0;
  if (secondaryAlign === 'center') {
    secondaryVerticalOffsetPx = Math.round((mainDisplay.height - leftSecondary.height) / 2);
  } else if (secondaryAlign === 'bottom') {
    secondaryVerticalOffsetPx = mainDisplay.height - leftSecondary.height;
  }

  return {
    pxPerCm: safePxPerCm,
    totalWidthPx: leftSecondary.width + gapPx + mainDisplay.width,
    totalHeightPx: mainDisplay.height + bottomRowGapPx + Math.max(homeButton.height, colourAdjust.height),
    mainDisplay,
    leftSecondary,
    gapPx,
    homeButton,
    colourAdjust,
    bottomRowGapPx,
    bottomControlGapPx,
    secondaryVerticalOffsetPx,
    compactMode,
    fov: {
      mainHorizontalDeg: cmToFovDegrees(WINDAR_PHYSICAL_SPECS.mainDisplay.widthCm, viewingDistanceCm),
      mainVerticalDeg: cmToFovDegrees(WINDAR_PHYSICAL_SPECS.mainDisplay.heightCm, viewingDistanceCm),
      leftHorizontalDeg: cmToFovDegrees(WINDAR_PHYSICAL_SPECS.leftSecondaryDisplay.widthCm, viewingDistanceCm),
      leftVerticalDeg: cmToFovDegrees(WINDAR_PHYSICAL_SPECS.leftSecondaryDisplay.heightCm, viewingDistanceCm),
      gapDeg: cmToFovDegrees(WINDAR_PHYSICAL_SPECS.leftSecondaryDisplay.gapToMainCm, viewingDistanceCm),
      totalHorizontalDeg: cmToFovDegrees(totalWcm, viewingDistanceCm),
    },
  };
}
