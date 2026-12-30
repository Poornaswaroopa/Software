export interface ForefingerSample {
  x: number; // viewport px
  y: number; // viewport px
  confidence: number; // 0..1
  pinching: boolean;
  source: 'mouse-simulation' | 'touch-simulation' | 'webxr-hand' | 'optical-camera';
  timestamp: number;
}

export interface HandTrackerAdapter {
  readonly source: ForefingerSample['source'];
  readonly isHardwareBacked: boolean;
  start(): Promise<{ active: boolean; status: string }>;
  stop(): void;
}

/**
 * Hardware Hand Tracking Adapter contract.
 * On CURVEOS target headsets (OpenXR XR_EXT_hand_tracking / Android XR),
 * index-finger-tip (XR_HAND_JOINT_INDEX_TIP_EXT) streams directly into HoldEngine.
 * In this software prototype without attached optical sensors, Mouse Simulation Mode is active.
 */
export function createSimulationHandTracker(): HandTrackerAdapter {
  return {
    source: 'mouse-simulation',
    isHardwareBacked: false,
    async start() {
      return {
        active: true,
        status: 'Simulation active: mouse/touch coordinates drive the WindAR forefinger reticle.',
      };
    },
    stop() {
      // Nothing to tear down for pointer simulation
    },
  };
}
