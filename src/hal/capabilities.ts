import type { HardwareCapabilities } from '../core/types';

interface NavigatorWithExtras extends Navigator {
  xr?: {
    isSessionSupported: (mode: 'immersive-ar' | 'immersive-vr' | 'inline') => Promise<boolean>;
  };
  connection?: {
    effectiveType?: string;
    type?: string;
  };
  bluetooth?: unknown;
}

export async function probeHardwareCapabilities(): Promise<HardwareCapabilities> {
  const nav = navigator as NavigatorWithExtras;
  const cameraApiAvailable = Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  const webXrAvailable = Boolean(nav.xr && typeof nav.xr.isSessionSupported === 'function');

  let webXrArSupported = false;
  let webXrVrSupported = false;
  if (webXrAvailable && nav.xr) {
    try {
      webXrArSupported = await nav.xr.isSessionSupported('immersive-ar');
    } catch {
      webXrArSupported = false;
    }
    try {
      webXrVrSupported = await nav.xr.isSessionSupported('immersive-vr');
    } catch {
      webXrVrSupported = false;
    }
  }

  let browserStorageQuotaBytes: number | null = null;
  let browserStorageUsedBytes: number | null = null;
  const storageEstimateAvailable = Boolean(navigator.storage && navigator.storage.estimate);
  if (storageEstimateAvailable) {
    try {
      const est = await navigator.storage.estimate();
      browserStorageQuotaBytes = est.quota ?? null;
      browserStorageUsedBytes = est.usage ?? null;
    } catch {
      // ignore
    }
  }

  const ua = navigator.userAgent || '';
  const platformLabel = /Android/i.test(ua)
    ? 'Android Host'
    : /Linux/i.test(ua)
      ? 'Linux Host'
      : /Mac/i.test(ua)
        ? 'macOS Host'
        : /Win/i.test(ua)
          ? 'Windows Host'
          : 'Generic Web Runtime';

  return {
    cameraApiAvailable,
    webXrAvailable,
    webXrArSupported,
    webXrVrSupported,
    webAudioAvailable: Boolean(window.AudioContext || (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext),
    storageEstimateAvailable,
    browserStorageQuotaBytes,
    browserStorageUsedBytes,
    networkOnline: navigator.onLine,
    connectionType: nav.connection?.effectiveType ?? nav.connection?.type ?? null,
    bluetoothApiAvailable: 'bluetooth' in nav,
    handTrackingHardware: webXrArSupported || webXrVrSupported ? 'webxr-capable' : 'unavailable',
    platformLabel,
    userAgentSummary: ua.slice(0, 72) || 'Unknown runtime',
  };
}
