/**
 * TypeScript contract for the native Kotlin CURVEOS Android bridge
 * (`com.curveos.windar.CurveOSBridge`), injected as `window.CurveOSAndroid`.
 */

export interface NativeDeviceInfo {
  manufacturer: string;
  model: string;
  androidVersion: string;
  sdkInt: number;
  screenWidthPx: number;
  screenHeightPx: number;
  densityDpi: number;
  hasCameraHardware: boolean;
  cameraPermissionGranted: boolean;
  cameraFacing: 'back' | 'front';
  handTrackingSupported: boolean;
  handTrackingActive: boolean;
  hasSpatialGyro: boolean;
  wifiConnected: boolean;
  wifiEnabled: boolean;
  networkTransport: string;
  bluetoothSupported: boolean;
  bluetoothEnabled: boolean;
  bluetoothPermissionGranted: boolean;
  musicVolumePercent: number;
  musicMuted: boolean;
  storageTotalBytes: number;
  storageFreeBytes: number;
  storageUsedBytes: number;
  orientation: 'landscape' | 'portrait' | 'sensor';
}

export interface NativeLaunchResult {
  status: 'launched-native' | 'launched-browser' | 'failed';
  message: string;
}

interface CurveOSAndroidInterface {
  getDeviceInfoJson(): string;
  startNativeCamera(): string;
  startNativeCameraFacing(facing: string): string;
  switchCameraFacing(): string;
  stopNativeCamera(): void;
  startHandTracking(): string;
  stopHandTracking(): void;
  recenterSpatial(): void;
  launchApp(packageName: string, fallbackUrl: string): string;
  launchUri(uri: string, fallbackUrl: string): string;
  openSystemSettings(panel: string): boolean;
  setBrightness(percent: number): void;
  setMusicVolume(percent: number): void;
  setMusicMuted(muted: boolean): void;
  setOrientation(mode: string): void;
  haptic(kind: string): void;
}

declare global {
  interface Window {
    CurveOSAndroid?: CurveOSAndroidInterface;
    __onCurveOSCameraState?: (active: boolean, message: string, facing?: string) => void;
    __onCurveOSHandStatus?: (active: boolean, message: string) => void;
    __onCurveOSHandFrame?: (
      detected: boolean,
      x: number,
      y: number,
      pinching: boolean,
      confidence: number,
      thumbX: number,
      thumbY: number,
    ) => void;
    __onCurveOSSensorPose?: (yawDeg: number, pitchDeg: number) => void;
    __onCurveOSDeviceStateChanged?: () => void;
  }
}

export function isAndroidNative(): boolean {
  return typeof window !== 'undefined' && Boolean(window.CurveOSAndroid);
}

export function getNativeDeviceInfo(): NativeDeviceInfo | null {
  if (!window.CurveOSAndroid) return null;
  try {
    return JSON.parse(window.CurveOSAndroid.getDeviceInfoJson()) as NativeDeviceInfo;
  } catch {
    return null;
  }
}

export function startAndroidCamera(facing?: 'back' | 'front'): {
  ok: boolean;
  reason?: string;
  permissionRequested?: boolean;
} {
  if (!window.CurveOSAndroid) return { ok: false, reason: 'Not running in CURVEOS Android APK.' };
  try {
    const raw = facing
      ? window.CurveOSAndroid.startNativeCameraFacing(facing)
      : window.CurveOSAndroid.startNativeCamera();
    return JSON.parse(raw) as { ok: boolean; reason?: string; permissionRequested?: boolean };
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message : 'Camera bridge error.' };
  }
}

export function switchAndroidCameraFacing(): { ok: boolean; facing: 'back' | 'front'; message: string } | null {
  if (!window.CurveOSAndroid) return null;
  try {
    return JSON.parse(window.CurveOSAndroid.switchCameraFacing()) as {
      ok: boolean;
      facing: 'back' | 'front';
      message: string;
    };
  } catch {
    return null;
  }
}

export function stopAndroidCamera(): void {
  window.CurveOSAndroid?.stopNativeCamera();
}

export function startAndroidHandTracking(): {
  ok: boolean;
  reason?: string;
  permissionRequested?: boolean;
} {
  if (!window.CurveOSAndroid) return { ok: false, reason: 'On-device MediaPipe hand tracking requires the CURVEOS Android APK.' };
  try {
    return JSON.parse(window.CurveOSAndroid.startHandTracking()) as {
      ok: boolean;
      reason?: string;
      permissionRequested?: boolean;
    };
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message : 'Hand tracking bridge error.' };
  }
}

export function stopAndroidHandTracking(): void {
  window.CurveOSAndroid?.stopHandTracking();
}

export function recenterAndroidSpatial(): void {
  window.CurveOSAndroid?.recenterSpatial();
}

export function launchAndroidApp(packageName: string, fallbackUrl: string): NativeLaunchResult | null {
  if (!window.CurveOSAndroid) return null;
  try {
    return JSON.parse(window.CurveOSAndroid.launchApp(packageName, fallbackUrl)) as NativeLaunchResult;
  } catch {
    return { status: 'failed', message: 'Native launcher bridge error.' };
  }
}

export function launchAndroidUri(uri: string, fallbackUrl: string): NativeLaunchResult | null {
  if (!window.CurveOSAndroid) return null;
  try {
    return JSON.parse(window.CurveOSAndroid.launchUri(uri, fallbackUrl)) as NativeLaunchResult;
  } catch {
    return { status: 'failed', message: 'Native URI bridge error.' };
  }
}

export function openAndroidSystemPanel(panel: 'wifi' | 'bluetooth' | 'sound' | 'display'): boolean {
  if (!window.CurveOSAndroid) return false;
  return window.CurveOSAndroid.openSystemSettings(panel);
}

export function setAndroidBrightness(percent: number): void {
  window.CurveOSAndroid?.setBrightness(percent);
}

export function setAndroidVolume(percent: number): void {
  window.CurveOSAndroid?.setMusicVolume(percent);
}

export function setAndroidMuted(muted: boolean): void {
  window.CurveOSAndroid?.setMusicMuted(muted);
}

export function setAndroidOrientation(mode: 'landscape' | 'portrait' | 'sensor'): void {
  window.CurveOSAndroid?.setOrientation(mode);
}

export function triggerAndroidHaptic(kind: 'tick' | 'activate' | 'cancel'): void {
  window.CurveOSAndroid?.haptic(kind);
}
