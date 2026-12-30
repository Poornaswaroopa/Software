import type { OSSettings, RomPartition } from './types';

export const CURVEOS_VERSION = '0.1.0-alpha';
export const CURVEOS_CODENAME = 'WindAR';
export const TARGET_ROM_GB = 16;
export const TARGET_ROM_BYTES = TARGET_ROM_GB * 1024 * 1024 * 1024;

export const DEFAULT_SETTINGS: OSSettings = {
  mode: 'ar',
  displayScale: 1.0,
  secondaryAlign: 'center',
  viewingDistanceCm: 100,
  renderQuality: 'balanced',
  showBootSplash: true,
  colour: {
    brightness: 100,
    temperature: 6500,
    intensity: 100,
    preset: 'neutral',
  },
  ar: {
    backgroundId: 'studio',
    customBackgroundUrl: null,
    showSpatialRuler: true,
    showPlacementAnchor: false,
    placementOffsetCm: { x: 0, y: 0 },
    surfacePolarity: 'tinted-waveguide',
  },
  vr: {
    depthParallax: true,
    ambientHorizon: 'sanctuary-dusk',
    panelCurveDegrees: 20,
    showOrbitDock: true,
    passthroughMode: 'blended',
    environmentDimmer: 24,
    gyroAnchoring: true,
  },
  interaction: {
    triggerMode: 'press-hold',
    holdDurationMs: 5000,
    showCursorCoordinates: false,
    showHoldReadout: true,
    audioFeedback: false,
    handTrackingPreferred: true,
    mirrorHandX: false,
    pinchGesturesEnabled: true,
  },
  controls: {
    wifiEnabled: true,
    wifiNetwork: 'WindAR-Studio-5G (Simulated)',
    bluetoothEnabled: true,
    bluetoothDevices: [
      { id: 'bt-ring', name: 'CurveBand Optical Ring', type: 'Input', connected: false },
      { id: 'bt-audio', name: 'WaveBuds Spatial Air', type: 'Audio', connected: true },
      { id: 'bt-ctrl', name: 'CURVEOS Haptic Wand', type: 'Controller', connected: false },
    ],
    soundMuted: false,
    soundVolume: 62,
  },
};

/**
 * Target 16 GB ROM Partition Architecture.
 * NOTE: allocatedGb values represent the planned native hardware image budget,
 * NOT the browser prototype's actual disk usage. Measured browser prototype bytes
 * are populated dynamically from localStorage / VFS + build audit report.
 */
export const TARGET_ROM_PARTITIONS: Omit<RomPartition, 'measuredPrototypeBytes'>[] = [
  {
    id: 'system',
    label: 'Core System',
    mountPath: '/system',
    allocatedGb: 4.2,
    description: 'Kernel, display compositor, OpenXR bridge, WindAR shell runtime',
  },
  {
    id: 'apps',
    label: 'Applications',
    mountPath: '/apps',
    allocatedGb: 4.8,
    description: 'Preinstalled core apps and verified spatial application runtimes',
  },
  {
    id: 'user',
    label: 'User Files',
    mountPath: '/home/user',
    allocatedGb: 4.0,
    description: 'Images, documents, downloads, spatial anchors, user media',
  },
  {
    id: 'config',
    label: 'Configuration',
    mountPath: '/config',
    allocatedGb: 0.5,
    description: 'Display calibration, colour profiles, input mappings, preferences',
  },
  {
    id: 'cache',
    label: 'Cached Data',
    mountPath: '/cache',
    allocatedGb: 1.0,
    description: 'Thumbnails, shader caches, web runtime cache (auto-prunable)',
  },
  {
    id: 'packages',
    label: 'Future Packages',
    mountPath: '/packages',
    allocatedGb: 1.5,
    description: 'Reserved staging area for Store updates and expansion packages',
  },
];

type KernelEventHandler = (payload?: unknown) => void;

class CurveOSKernelBus {
  private listeners = new Map<string, Set<KernelEventHandler>>();
  public readonly bootedAt = Date.now();

  on(event: string, handler: KernelEventHandler): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(handler);
    return () => {
      set?.delete(handler);
    };
  }

  emit(event: string, payload?: unknown): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of set) {
      try {
        fn(payload);
      } catch (err) {
        console.error(`[CURVEOS Kernel] handler error on "${event}":`, err);
      }
    }
  }

  getUptimeSeconds(): number {
    return Math.floor((Date.now() - this.bootedAt) / 1000);
  }
}

export const kernelBus = new CurveOSKernelBus();

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
