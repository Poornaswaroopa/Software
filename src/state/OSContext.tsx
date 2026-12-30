import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { APP_REGISTRY, INITIAL_STORE_CATALOG } from '../apps/registry';
import { INITIAL_VFS_NODES } from '../apps/vfs';
import { soundEngine } from '../core/audio';
import { DEFAULT_SETTINGS, kernelBus } from '../core/kernel';
import {
  clearCurveOSLocalData,
  loadPersistedSettings,
  loadPersistedStore,
  loadPersistedVFS,
  savePersistedSettings,
  savePersistedStore,
  savePersistedVFS,
} from '../core/storage';
import type {
  AppId,
  HardwareCapabilities,
  OSMode,
  OSSettings,
  SettingsSection,
  StoreCatalogItem,
  ToastNotice,
  VFSNode,
  WindowInstance,
} from '../core/types';
import {
  getNativeDeviceInfo,
  isAndroidNative,
  type NativeDeviceInfo,
  recenterAndroidSpatial,
  setAndroidBrightness,
  setAndroidMuted,
  setAndroidOrientation,
  setAndroidVolume,
  startAndroidCamera,
  startAndroidHandTracking,
  stopAndroidCamera,
  stopAndroidHandTracking,
  switchAndroidCameraFacing,
} from '../hal/androidBridge';
import { requestPassthroughCamera, stopPassthroughCamera } from '../hal/camera';
import { probeHardwareCapabilities } from '../hal/capabilities';
import { COLOUR_PRESETS } from '../spatial/displayConfig';
import { computeWindARLayout, type ComputedWindARLayout } from '../spatial/layoutEngine';

interface OSContextValue {
  settings: OSSettings;
  layout: ComputedWindARLayout;
  viewport: { width: number; height: number };
  capabilities: HardwareCapabilities;
  nativeDevice: NativeDeviceInfo | null;
  nativeCameraActive: boolean;
  cameraFacing: 'back' | 'front';
  handTrackingActive: boolean;
  handDetected: boolean;
  handStatus: string;
  windows: WindowInstance[];
  focusedWindowId: string | null;
  quickSettingsOpen: boolean;
  colourPanelOpen: boolean;
  activeSettingsSection: SettingsSection;
  vfsNodes: VFSNode[];
  storeItems: StoreCatalogItem[];
  toasts: ToastNotice[];
  liveCameraStream: MediaStream | null;
  cameraStatus: string;
  updateSettings: (updater: (prev: OSSettings) => OSSettings) => void;
  setMode: (mode: OSMode) => void;
  applyColourPreset: (preset: OSSettings['colour']['preset']) => void;
  openApp: (appId: AppId, payload?: WindowInstance['payload']) => void;
  closeWindow: (windowId: string) => void;
  minimizeWindow: (windowId: string) => void;
  toggleMaximizeWindow: (windowId: string) => void;
  focusWindow: (windowId: string) => void;
  moveWindow: (windowId: string, x: number, y: number) => void;
  resizeWindow: (windowId: string, width: number, height: number) => void;
  goHome: () => void;
  setQuickSettingsOpen: (open: boolean) => void;
  setColourPanelOpen: (open: boolean) => void;
  setActiveSettingsSection: (section: SettingsSection) => void;
  pushToast: (title: string, detail?: string, tone?: ToastNotice['tone']) => void;
  enableLiveCamera: (facing?: 'back' | 'front') => Promise<void>;
  disableLiveCamera: () => void;
  flipCamera: () => void;
  enableHandTracking: () => void;
  disableHandTracking: () => void;
  setHandDetected: (detected: boolean) => void;
  recenterSpatial: () => void;
  refreshNativeDeviceInfo: () => void;
  setDeviceOrientation: (mode: 'landscape' | 'portrait' | 'sensor') => void;
  createVFSFolder: (parentId: string, name: string) => { ok: boolean; error?: string };
  createVFSFile: (parentId: string, name: string, content: string, mimeType?: string) => { ok: boolean; error?: string };
  updateVFSFileContent: (id: string, content: string) => void;
  renameVFSNode: (id: string, newName: string) => { ok: boolean; error?: string };
  deleteVFSNode: (id: string) => void;
  uploadHostFilesToVFS: (parentId: string, files: FileList) => Promise<void>;
  toggleStoreInstall: (itemId: string) => void;
  resetPrototypeData: () => void;
}

const INITIAL_CAPABILITIES: HardwareCapabilities = {
  cameraApiAvailable: false,
  webXrAvailable: false,
  webXrArSupported: false,
  webXrVrSupported: false,
  webAudioAvailable: false,
  storageEstimateAvailable: false,
  browserStorageQuotaBytes: null,
  browserStorageUsedBytes: null,
  networkOnline: true,
  connectionType: null,
  bluetoothApiAvailable: false,
  handTrackingHardware: 'unavailable',
  platformLabel: 'Web Runtime',
  userAgentSummary: '',
};

const OSContext = createContext<OSContextValue | null>(null);

export const OSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<OSSettings>(() => loadPersistedSettings(DEFAULT_SETTINGS));
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));
  const [capabilities, setCapabilities] = useState<HardwareCapabilities>(INITIAL_CAPABILITIES);
  const [nativeDevice, setNativeDevice] = useState<NativeDeviceInfo | null>(() => getNativeDeviceInfo());
  const [nativeCameraActive, setNativeCameraActive] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'back' | 'front'>('back');
  const [handTrackingActive, setHandTrackingActive] = useState(false);
  const [handDetected, setHandDetected] = useState(false);
  const [handStatus, setHandStatus] = useState('Hand tracking off (touch/mouse active)');
  const [windows, setWindows] = useState<WindowInstance[]>([]);
  const [focusedWindowId, setFocusedWindowId] = useState<string | null>(null);
  const [quickSettingsOpen, setQuickSettingsOpen] = useState(false);
  const [colourPanelOpen, setColourPanelOpen] = useState(false);
  const [activeSettingsSection, setActiveSettingsSection] = useState<SettingsSection>('display');
  const [vfsNodes, setVfsNodes] = useState<VFSNode[]>(() => loadPersistedVFS(INITIAL_VFS_NODES));
  const [storeItems, setStoreItems] = useState<StoreCatalogItem[]>(() => loadPersistedStore(INITIAL_STORE_CATALOG));
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [liveCameraStream, setLiveCameraStream] = useState<MediaStream | null>(null);
  const [cameraStatus, setCameraStatus] = useState('Simulated camera feed active');
  const zCounterRef = useRef(20);

  const refreshNativeDeviceInfo = useCallback(() => {
    const info = getNativeDeviceInfo();
    if (info) {
      setNativeDevice(info);
      setCameraFacing(info.cameraFacing || 'back');
    }
  }, []);

  // Sync window resize
  useEffect(() => {
    const onResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Probe hardware APIs once and attach Android native callbacks
  useEffect(() => {
    void probeHardwareCapabilities().then(setCapabilities);
    if (isAndroidNative()) {
      refreshNativeDeviceInfo();
      window.__onCurveOSCameraState = (active: boolean, message: string, facing?: string) => {
        setNativeCameraActive(active);
        setCameraStatus(message);
        if (facing === 'front' || facing === 'back') setCameraFacing(facing);
        if (active) {
          setSettings((prev) => ({
            ...prev,
            ar: { ...prev.ar, backgroundId: 'live-camera' },
          }));
        } else {
          setSettings((prev) => ({
            ...prev,
            ar: {
              ...prev.ar,
              backgroundId: prev.ar.backgroundId === 'live-camera' ? 'studio' : prev.ar.backgroundId,
            },
          }));
        }
        setToasts((prev) => [
          ...prev.slice(-3),
          {
            id: `cam-${Date.now()}`,
            title: active ? 'Android Camera2 Live' : 'Camera2 Stopped',
            detail: message,
            tone: active ? 'success' : 'warning',
            timestamp: Date.now(),
          },
        ]);
      };
      window.__onCurveOSHandStatus = (active: boolean, message: string) => {
        setHandTrackingActive(active);
        setHandStatus(message);
        if (!active) setHandDetected(false);
        setToasts((prev) => [
          ...prev.slice(-3),
          {
            id: `hand-${Date.now()}`,
            title: active ? 'Hand Tracking Live' : 'Hand Tracking Off',
            detail: message,
            tone: active ? 'success' : 'info',
            timestamp: Date.now(),
          },
        ]);
      };
      window.__onCurveOSSensorPose = (yawDeg: number, pitchDeg: number) => {
        document.documentElement.style.setProperty('--xr-yaw', `${yawDeg.toFixed(2)}deg`);
        document.documentElement.style.setProperty('--xr-pitch', `${pitchDeg.toFixed(2)}deg`);
      };
      window.__onCurveOSDeviceStateChanged = () => {
        refreshNativeDeviceInfo();
      };
    }
    return () => {
      delete window.__onCurveOSCameraState;
      delete window.__onCurveOSHandStatus;
      delete window.__onCurveOSSensorPose;
      delete window.__onCurveOSDeviceStateChanged;
    };
  }, [refreshNativeDeviceInfo]);

  // Persist settings, VFS, Store & sync Android window brightness / volume
  useEffect(() => {
    savePersistedSettings(settings);
    soundEngine.configure(
      settings.interaction.audioFeedback,
      settings.controls.soundVolume,
      settings.controls.soundMuted,
    );
    if (isAndroidNative()) {
      setAndroidBrightness(settings.colour.brightness);
      setAndroidVolume(settings.controls.soundVolume);
      setAndroidMuted(settings.controls.soundMuted);
    }
  }, [settings]);

  // Keep native Camera2 transparent in BOTH AR Mode AND Android XR VR Passthrough/Blended modes!
  useEffect(() => {
    const showCam =
      nativeCameraActive &&
      (settings.mode === 'ar' ||
        settings.mode === 'sports' ||
        (settings.mode === 'vr' && settings.vr.passthroughMode !== 'immersive' && settings.vr.environmentDimmer < 100));
    document.documentElement.classList.toggle('native-camera-on', Boolean(showCam));
  }, [nativeCameraActive, settings.mode, settings.vr.passthroughMode, settings.vr.environmentDimmer]);

  useEffect(() => {
    const ok = savePersistedVFS(vfsNodes);
    if (!ok) {
      setToasts((prev) => [
        ...prev.slice(-3),
        {
          id: `t-${Date.now()}`,
          title: 'Storage Quota Reached',
          detail: 'Browser localStorage limit hit; latest large file could not persist.',
          tone: 'warning',
          timestamp: Date.now(),
        },
      ]);
    }
  }, [vfsNodes]);

  useEffect(() => {
    savePersistedStore(storeItems);
  }, [storeItems]);

  // Clean up camera stream on unmount
  useEffect(() => {
    return () => {
      stopPassthroughCamera(liveCameraStream);
    };
  }, [liveCameraStream]);

  const layout = useMemo(
    () =>
      computeWindARLayout(
        viewport.width,
        viewport.height,
        settings.displayScale,
        settings.viewingDistanceCm,
        settings.secondaryAlign,
      ),
    [viewport.width, viewport.height, settings.displayScale, settings.viewingDistanceCm, settings.secondaryAlign],
  );

  const pushToast = useCallback((title: string, detail?: string, tone: ToastNotice['tone'] = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, title, detail, tone, timestamp: Date.now() }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const updateSettings = useCallback((updater: (prev: OSSettings) => OSSettings) => {
    setSettings((prev) => {
      const next = updater(prev);
      // Enforce mandatory 5-second hold invariant
      return {
        ...next,
        interaction: { ...next.interaction, holdDurationMs: 5000 },
      };
    });
  }, []);

  const setMode = useCallback(
    (mode: OSMode) => {
      setSettings((prev) => ({ ...prev, mode }));
      setQuickSettingsOpen(false);
      soundEngine.modeSwitch();
      kernelBus.emit('mode:changed', mode);
      const label = mode === 'ar' ? 'AR Mode (WindAR)' : mode === 'vr' ? 'VR Spatial Sanctuary' : 'Sports Mode';
      pushToast(`Switched to ${label}`, mode === 'sports' ? 'Clear sports workspace (no health monitoring).' : undefined, 'info');
    },
    [pushToast],
  );

  const applyColourPreset = useCallback(
    (preset: OSSettings['colour']['preset']) => {
      const def = COLOUR_PRESETS[preset];
      setSettings((prev) => ({
        ...prev,
        colour: {
          preset,
          ...def.config,
        },
      }));
      pushToast(`Colour Preset: ${def.name}`, def.note, 'info');
    },
    [pushToast],
  );

  const focusWindow = useCallback((windowId: string) => {
    zCounterRef.current += 1;
    const z = zCounterRef.current;
    setWindows((prev) =>
      prev.map((w) => (w.id === windowId ? { ...w, zIndex: z, minimized: false } : w)),
    );
    setFocusedWindowId(windowId);
  }, []);

  const openApp = useCallback(
    (appId: AppId, payload?: WindowInstance['payload']) => {
      const manifest = APP_REGISTRY[appId];
      // If switching from Sports Mode to open an app window, keep Sports accessible or return to AR/VR
      setWindows((prev) => {
        const existing = prev.find((w) => w.appId === appId);
        if (existing) {
          zCounterRef.current += 1;
          const z = zCounterRef.current;
          setFocusedWindowId(existing.id);
          return prev.map((w) =>
            w.id === existing.id
              ? { ...w, minimized: false, zIndex: z, payload: payload ?? w.payload }
              : w,
          );
        }

        const wPx = Math.min(
          layout.mainDisplay.width - 20,
          Math.max(260, Math.round(manifest.defaultWindowWidthCm * layout.pxPerCm)),
        );
        const hPx = Math.min(
          layout.mainDisplay.height - 20,
          Math.max(190, Math.round(manifest.defaultWindowHeightCm * layout.pxPerCm)),
        );
        const cascade = (prev.length % 5) * 16;
        const x = Math.max(8, Math.min(layout.mainDisplay.width - wPx - 8, Math.round((layout.mainDisplay.width - wPx) / 2) + cascade - 16));
        const y = Math.max(8, Math.min(layout.mainDisplay.height - hPx - 8, Math.round((layout.mainDisplay.height - hPx) / 2) + cascade - 12));

        zCounterRef.current += 1;
        const id = `win-${appId}-${Date.now()}`;
        setFocusedWindowId(id);
        return [
          ...prev,
          {
            id,
            appId,
            title: manifest.name,
            x,
            y,
            width: wPx,
            height: hPx,
            minimized: false,
            maximized: layout.mainDisplay.width < 520,
            zIndex: zCounterRef.current,
            openedAt: Date.now(),
            payload,
          },
        ];
      });
      setQuickSettingsOpen(false);
      setColourPanelOpen(false);
      kernelBus.emit('app:opened', appId);
    },
    [layout.mainDisplay.width, layout.mainDisplay.height, layout.pxPerCm],
  );

  const closeWindow = useCallback((windowId: string) => {
    setWindows((prev) => prev.filter((w) => w.id !== windowId));
    setFocusedWindowId((cur) => (cur === windowId ? null : cur));
  }, []);

  const minimizeWindow = useCallback((windowId: string) => {
    setWindows((prev) => prev.map((w) => (w.id === windowId ? { ...w, minimized: true } : w)));
    setFocusedWindowId((cur) => (cur === windowId ? null : cur));
  }, []);

  const toggleMaximizeWindow = useCallback((windowId: string) => {
    zCounterRef.current += 1;
    const z = zCounterRef.current;
    setWindows((prev) =>
      prev.map((w) => (w.id === windowId ? { ...w, maximized: !w.maximized, zIndex: z } : w)),
    );
    setFocusedWindowId(windowId);
  }, []);

  const moveWindow = useCallback(
    (windowId: string, x: number, y: number) => {
      setWindows((prev) =>
        prev.map((w) => {
          if (w.id !== windowId || w.maximized) return w;
          const clampedX = Math.max(-w.width + 80, Math.min(layout.mainDisplay.width - 80, x));
          const clampedY = Math.max(0, Math.min(layout.mainDisplay.height - 36, y));
          return { ...w, x: clampedX, y: clampedY };
        }),
      );
    },
    [layout.mainDisplay.width, layout.mainDisplay.height],
  );

  const resizeWindow = useCallback(
    (windowId: string, width: number, height: number) => {
      setWindows((prev) =>
        prev.map((w) => {
          if (w.id !== windowId || w.maximized) return w;
          return {
            ...w,
            width: Math.max(240, Math.min(layout.mainDisplay.width - 10, width)),
            height: Math.max(170, Math.min(layout.mainDisplay.height - 10, height)),
          };
        }),
      );
    },
    [layout.mainDisplay.width, layout.mainDisplay.height],
  );

  const goHome = useCallback(() => {
    setWindows((prev) => prev.map((w) => ({ ...w, minimized: true })));
    setFocusedWindowId(null);
    setQuickSettingsOpen(false);
    setColourPanelOpen(false);
    if (settings.mode === 'sports') {
      setSettings((prev) => ({ ...prev, mode: 'ar' }));
    }
    pushToast('Returned to WindAR Home', 'Active windows minimized to task strip.', 'info');
  }, [settings.mode, pushToast]);

  const enableLiveCamera = useCallback(async (facing?: 'back' | 'front') => {
    if (isAndroidNative()) {
      const targetFacing = facing ?? cameraFacing;
      const res = startAndroidCamera(targetFacing);
      if (res.ok) {
        setNativeCameraActive(true);
        setCameraFacing(targetFacing);
        document.documentElement.classList.add('native-camera-on');
        setSettings((prev) => ({
          ...prev,
          ar: { ...prev.ar, backgroundId: 'live-camera' },
        }));
        setCameraStatus(`Live Android Camera2 (${targetFacing === 'front' ? 'Front' : 'Rear'}) active`);
        pushToast('Camera2 Connected', 'Real camera rendering behind transparent WindAR / Android XR view.', 'success');
      } else if (res.permissionRequested) {
        setCameraStatus('Requesting Android camera permission…');
        pushToast('Permission Requested', 'Allow Camera permission for live AR/VR passthrough.', 'info');
      } else {
        setCameraStatus(`Simulated feed (${res.reason ?? 'camera unavailable'})`);
        pushToast('Camera Unavailable — Simulation Kept', res.reason ?? 'Camera hardware unavailable.', 'warning');
      }
      return;
    }

    const res = await requestPassthroughCamera();
    if (res.stream) {
      setLiveCameraStream((prev) => {
        stopPassthroughCamera(prev);
        return res.stream;
      });
      setSettings((prev) => ({
        ...prev,
        ar: { ...prev.ar, backgroundId: 'live-camera' },
      }));
      setCameraStatus('Live camera feed active (no SLAM tracking)');
      pushToast('Live Camera Connected', 'Optical passthrough uses device camera; spatial SLAM tracking not active.', 'success');
    } else {
      setCameraStatus(`Simulated feed (${res.reason ?? 'camera unavailable'})`);
      pushToast('Camera Unavailable — Simulation Kept', res.reason ?? 'No live camera detected.', 'warning');
    }
  }, [cameraFacing, pushToast]);

  const disableLiveCamera = useCallback(() => {
    if (isAndroidNative()) {
      stopAndroidHandTracking();
      setHandTrackingActive(false);
      setHandDetected(false);
      stopAndroidCamera();
      setNativeCameraActive(false);
      document.documentElement.classList.remove('native-camera-on');
    }
    setLiveCameraStream((prev) => {
      stopPassthroughCamera(prev);
      return null;
    });
    setSettings((prev) => ({
      ...prev,
      ar: { ...prev.ar, backgroundId: 'studio' },
    }));
    setCameraStatus('Simulated camera feed active');
  }, []);

  const flipCamera = useCallback(() => {
    if (!isAndroidNative()) {
      pushToast('Android Feature', 'Rear/Front lens switching requires the CURVEOS Android APK.', 'warning');
      return;
    }
    const res = switchAndroidCameraFacing();
    if (res) {
      setCameraFacing(res.facing);
      // Hint front selfie mirroring off by default since TextureView mirrors visually
      pushToast(res.ok ? 'Camera Flipped' : 'Flip Unavailable', res.message, res.ok ? 'info' : 'warning');
    }
  }, [pushToast]);

  const enableHandTracking = useCallback(() => {
    if (!isAndroidNative()) {
      pushToast(
        'Android APK Required',
        'On-device MediaPipe hand tracking runs natively in CURVEOS.apk. Using mouse/touch hover dwell.',
        'warning',
      );
      setSettings((prev) => ({
        ...prev,
        interaction: { ...prev.interaction, triggerMode: 'hover-dwell' },
      }));
      return;
    }
    const res = startAndroidHandTracking();
    if (res.ok) {
      setHandTrackingActive(true);
      setNativeCameraActive(true);
      setHandStatus('Show your index finger in camera view');
      setSettings((prev) => ({
        ...prev,
        ar: { ...prev.ar, backgroundId: 'live-camera' },
        interaction: { ...prev.interaction, triggerMode: 'hover-dwell' },
      }));
      pushToast(
        'Hand Tracking Started',
        'Point index finger at any app/button and hold 5s. Pinch thumb+index to drag windows or sliders.',
        'success',
      );
    } else if (res.permissionRequested) {
      setHandStatus('Requesting Android Camera permission…');
      pushToast('Permission Needed', 'Grant Camera permission to start MediaPipe hand tracking.', 'info');
    } else {
      setHandStatus(res.reason ?? 'Hand tracking unavailable');
      pushToast('Hand Tracking Failed', res.reason ?? 'Unable to initialize tracker.', 'warning');
    }
  }, [pushToast]);

  const disableHandTracking = useCallback(() => {
    if (isAndroidNative()) stopAndroidHandTracking();
    setHandTrackingActive(false);
    setHandDetected(false);
    setHandStatus('Hand tracking off (touch/mouse active)');
    setSettings((prev) => ({
      ...prev,
      interaction: { ...prev.interaction, triggerMode: 'press-hold' },
    }));
  }, []);

  const recenterSpatial = useCallback(() => {
    document.documentElement.style.setProperty('--xr-yaw', '0deg');
    document.documentElement.style.setProperty('--xr-pitch', '0deg');
    if (isAndroidNative()) recenterAndroidSpatial();
    pushToast('View Recentered', 'Android XR spatial anchor reset straight ahead.', 'info');
  }, [pushToast]);

  const setDeviceOrientation = useCallback(
    (mode: 'landscape' | 'portrait' | 'sensor') => {
      if (isAndroidNative()) {
        setAndroidOrientation(mode);
        refreshNativeDeviceInfo();
        pushToast('Orientation Updated', `Android display mode set to ${mode}.`, 'info');
      } else {
        pushToast('Browser Runtime', 'Orientation lock requires the CURVEOS Android APK.', 'warning');
      }
    },
    [pushToast, refreshNativeDeviceInfo],
  );

  // VFS Operations
  const createVFSFolder = useCallback(
    (parentId: string, name: string) => {
      const trimmed = name.trim();
      if (!trimmed) return { ok: false, error: 'Folder name cannot be empty.' };
      const parent = vfsNodes.find((n) => n.id === parentId);
      if (!parent || parent.readonly) return { ok: false, error: 'Target partition is read-only.' };
      if (vfsNodes.some((n) => n.parentId === parentId && n.name.toLowerCase() === trimmed.toLowerCase())) {
        return { ok: false, error: 'An item with that name already exists.' };
      }
      const now = new Date().toISOString();
      setVfsNodes((prev) => [
        ...prev,
        {
          id: `fld-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: trimmed,
          parentId,
          type: 'folder',
          sizeBytes: 0,
          partition: parent.partition,
          createdAt: now,
          modifiedAt: now,
        },
      ]);
      pushToast('Folder Created', trimmed, 'success');
      return { ok: true };
    },
    [vfsNodes, pushToast],
  );

  const createVFSFile = useCallback(
    (parentId: string, name: string, content: string, mimeType = 'text/plain') => {
      const trimmed = name.trim();
      if (!trimmed) return { ok: false, error: 'File name cannot be empty.' };
      const parent = vfsNodes.find((n) => n.id === parentId);
      if (!parent || parent.readonly) return { ok: false, error: 'Target partition is read-only.' };
      const now = new Date().toISOString();
      setVfsNodes((prev) => [
        ...prev,
        {
          id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: trimmed,
          parentId,
          type: 'file',
          mimeType,
          sizeBytes: new Blob([content]).size,
          partition: parent.partition,
          createdAt: now,
          modifiedAt: now,
          content,
          meta: { format: trimmed.split('.').pop()?.toUpperCase() || 'TXT', source: 'created' },
        },
      ]);
      pushToast('File Created', trimmed, 'success');
      return { ok: true };
    },
    [vfsNodes, pushToast],
  );

  const updateVFSFileContent = useCallback((id: string, content: string) => {
    const now = new Date().toISOString();
    setVfsNodes((prev) =>
      prev.map((n) =>
        n.id === id && !n.readonly
          ? { ...n, content, sizeBytes: new Blob([content]).size, modifiedAt: now }
          : n,
      ),
    );
  }, []);

  const renameVFSNode = useCallback(
    (id: string, newName: string) => {
      const trimmed = newName.trim();
      if (!trimmed) return { ok: false, error: 'Name cannot be empty.' };
      const target = vfsNodes.find((n) => n.id === id);
      if (!target || target.readonly) return { ok: false, error: 'Item is read-only.' };
      setVfsNodes((prev) =>
        prev.map((n) => (n.id === id ? { ...n, name: trimmed, modifiedAt: new Date().toISOString() } : n)),
      );
      return { ok: true };
    },
    [vfsNodes],
  );

  const deleteVFSNode = useCallback(
    (id: string) => {
      const target = vfsNodes.find((n) => n.id === id);
      if (!target || target.readonly) {
        pushToast('Cannot Delete', 'System partition item is read-only.', 'warning');
        return;
      }
      const toRemove = new Set<string>([id]);
      let added = true;
      while (added) {
        added = false;
        for (const n of vfsNodes) {
          if (n.parentId && toRemove.has(n.parentId) && !toRemove.has(n.id)) {
            toRemove.add(n.id);
            added = true;
          }
        }
      }
      setVfsNodes((prev) => prev.filter((n) => !toRemove.has(n.id)));
      pushToast('Deleted Item', target.name, 'info');
    },
    [vfsNodes, pushToast],
  );

  const uploadHostFilesToVFS = useCallback(
    async (parentId: string, files: FileList) => {
      const parent = vfsNodes.find((n) => n.id === parentId);
      if (!parent || parent.readonly) {
        pushToast('Upload Blocked', 'Select a writable folder such as /home/Pictures.', 'warning');
        return;
      }
      const maxSingleBytes = 1.5 * 1024 * 1024;
      for (const file of Array.from(files)) {
        if (file.size > maxSingleBytes) {
          pushToast('File Skipped (Prototype Limit)', `${file.name} exceeds 1.5 MB browser storage cap.`, 'warning');
          continue;
        }
        const now = new Date().toISOString();
        if (file.type.startsWith('image/')) {
          const dataUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
            reader.readAsDataURL(file);
          });
          setVfsNodes((prev) => [
            ...prev,
            {
              id: `img-up-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              name: file.name,
              parentId,
              type: 'file',
              mimeType: file.type,
              sizeBytes: file.size,
              partition: parent.partition,
              createdAt: now,
              modifiedAt: now,
              assetUrl: dataUrl,
              meta: { format: file.type.split('/')[1]?.toUpperCase() || 'IMG', source: 'uploaded' },
            },
          ]);
        } else {
          const text = await file.text();
          setVfsNodes((prev) => [
            ...prev,
            {
              id: `file-up-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
              name: file.name,
              parentId,
              type: 'file',
              mimeType: file.type || 'text/plain',
              sizeBytes: file.size,
              partition: parent.partition,
              createdAt: now,
              modifiedAt: now,
              content: text.slice(0, 65000),
              meta: { format: file.name.split('.').pop()?.toUpperCase() || 'FILE', source: 'uploaded' },
            },
          ]);
        }
        pushToast('Imported to VFS', file.name, 'success');
      }
    },
    [vfsNodes, pushToast],
  );

  const toggleStoreInstall = useCallback(
    (itemId: string) => {
      setStoreItems((prev) =>
        prev.map((item) => {
          if (item.id !== itemId || item.isCorePreinstalled) return item;
          const next = !item.installed;
          pushToast(
            next ? `Simulated Install: ${item.name}` : `Simulated Uninstall: ${item.name}`,
            next ? `${item.sizeMb} MB reserved in simulated /apps budget.` : 'Simulated package removed.',
            next ? 'success' : 'info',
          );
          return { ...item, installed: next };
        }),
      );
    },
    [pushToast],
  );

  const resetPrototypeData = useCallback(() => {
    clearCurveOSLocalData();
    disableLiveCamera();
    setSettings(DEFAULT_SETTINGS);
    setVfsNodes(INITIAL_VFS_NODES);
    setStoreItems(INITIAL_STORE_CATALOG);
    setWindows([]);
    setFocusedWindowId(null);
    pushToast('Prototype Reset', 'Restored default CURVEOS configuration & VFS.', 'info');
  }, [disableLiveCamera, pushToast]);

  const value: OSContextValue = {
    settings,
    layout,
    viewport,
    capabilities,
    nativeDevice,
    nativeCameraActive,
    cameraFacing,
    handTrackingActive,
    handDetected,
    handStatus,
    windows,
    focusedWindowId,
    quickSettingsOpen,
    colourPanelOpen,
    activeSettingsSection,
    vfsNodes,
    storeItems,
    toasts,
    liveCameraStream,
    cameraStatus,
    updateSettings,
    setMode,
    applyColourPreset,
    openApp,
    closeWindow,
    minimizeWindow,
    toggleMaximizeWindow,
    focusWindow,
    moveWindow,
    resizeWindow,
    goHome,
    setQuickSettingsOpen,
    setColourPanelOpen,
    setActiveSettingsSection,
    pushToast,
    enableLiveCamera,
    disableLiveCamera,
    flipCamera,
    enableHandTracking,
    disableHandTracking,
    setHandDetected,
    recenterSpatial,
    refreshNativeDeviceInfo,
    setDeviceOrientation,
    createVFSFolder,
    createVFSFile,
    updateVFSFileContent,
    renameVFSNode,
    deleteVFSNode,
    uploadHostFilesToVFS,
    toggleStoreInstall,
    resetPrototypeData,
  };

  return <OSContext.Provider value={value}>{children}</OSContext.Provider>;
};

export function useOS(): OSContextValue {
  const ctx = useContext(OSContext);
  if (!ctx) throw new Error('useOS must be used inside OSProvider');
  return ctx;
}
