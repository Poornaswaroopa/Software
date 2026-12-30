export type OSMode = 'ar' | 'vr' | 'sports';

export type CoreAppId =
  | 'firefox'
  | 'images'
  | 'youtube'
  | 'store'
  | 'steam'
  | 'file-manager'
  | 'jiohotstar';

export type AppId = CoreAppId | 'settings';

export type SurfacePolarity = 'tinted-waveguide' | 'clear-optical' | 'high-contrast';
export type RenderQuality = 'performance' | 'balanced' | 'high';
export type ColourPresetId = 'neutral' | 'daylight' | 'warm' | 'cinema' | 'low-glare';
export type InteractionTrigger = 'press-hold' | 'hover-dwell';
export type SecondaryAlign = 'top' | 'center' | 'bottom';
export type ARBackgroundId = 'studio' | 'terrace' | 'custom' | 'live-camera';
export type SettingsSection =
  | 'display'
  | 'wifi'
  | 'bluetooth'
  | 'sound'
  | 'apps'
  | 'storage'
  | 'ar'
  | 'vr'
  | 'interaction'
  | 'system';

export interface AppManifest {
  id: AppId;
  name: string;
  shortName: string;
  description: string;
  category: 'browser' | 'media' | 'store' | 'gaming' | 'system' | 'files' | 'streaming';
  version: string;
  sizeMb: number;
  integrationType: 'web-entry' | 'native-local' | 'simulated-native' | 'protocol-bridge';
  integrationNote: string;
  externalUrl?: string;
  protocolUrl?: string;
  defaultWindowWidthCm: number;
  defaultWindowHeightCm: number;
  isCore: boolean;
}

export interface StoreCatalogItem {
  id: string;
  name: string;
  publisher: string;
  category: 'Spatial' | 'Media' | 'Productivity' | 'Games' | 'Utilities';
  version: string;
  sizeMb: number;
  description: string;
  permissions: string[];
  installed: boolean;
  isCorePreinstalled: boolean;
  linkedAppId?: AppId;
  accent: string;
}

export interface WindowInstance {
  id: string;
  appId: AppId;
  title: string;
  x: number; // px relative to Main Display inner area
  y: number;
  width: number;
  height: number;
  minimized: boolean;
  maximized: boolean;
  zIndex: number;
  openedAt: number;
  payload?: {
    imageId?: string;
    vfsPath?: string;
    url?: string;
  };
}

export interface VFSNode {
  id: string;
  name: string;
  parentId: string | null;
  type: 'folder' | 'file';
  mimeType?: string;
  sizeBytes: number;
  partition: 'system' | 'apps' | 'user' | 'config' | 'cache' | 'packages';
  createdAt: string;
  modifiedAt: string;
  readonly?: boolean;
  content?: string;
  assetUrl?: string;
  meta?: {
    width?: number;
    height?: number;
    format?: string;
    source?: 'bundled' | 'uploaded' | 'created';
  };
}

export interface DisplayColourConfig {
  brightness: number; // 30 - 130 (%)
  temperature: number; // 3200 - 8500 (K)
  intensity: number; // 40 - 150 (%)
  preset: ColourPresetId;
}

export interface ARConfig {
  backgroundId: ARBackgroundId;
  customBackgroundUrl: string | null;
  showSpatialRuler: boolean;
  showPlacementAnchor: boolean;
  placementOffsetCm: { x: number; y: number };
  surfacePolarity: SurfacePolarity;
}

export interface VRConfig {
  depthParallax: boolean;
  ambientHorizon: 'sanctuary-dusk' | 'slate-horizon';
  panelCurveDegrees: number; // 8 - 26
  showOrbitDock: boolean;
  passthroughMode: 'passthrough' | 'blended' | 'immersive';
  environmentDimmer: number; // 0 (100% live camera) .. 100 (100% VR sanctuary)
  gyroAnchoring: boolean;
}

export interface InteractionConfig {
  triggerMode: InteractionTrigger;
  holdDurationMs: number; // Mandatory default 5000ms
  showCursorCoordinates: boolean;
  showHoldReadout: boolean;
  audioFeedback: boolean;
  handTrackingPreferred: boolean;
  mirrorHandX: boolean;
  pinchGesturesEnabled: boolean;
}

export interface SystemControlsState {
  wifiEnabled: boolean;
  wifiNetwork: string;
  bluetoothEnabled: boolean;
  bluetoothDevices: Array<{ id: string; name: string; type: string; connected: boolean }>;
  soundMuted: boolean;
  soundVolume: number; // 0 - 100
}

export interface OSSettings {
  mode: OSMode;
  displayScale: number; // 0.78 - 1.12
  secondaryAlign: SecondaryAlign;
  viewingDistanceCm: number; // default 100 cm
  renderQuality: RenderQuality;
  showBootSplash: boolean;
  colour: DisplayColourConfig;
  ar: ARConfig;
  vr: VRConfig;
  interaction: InteractionConfig;
  controls: SystemControlsState;
}

export interface HardwareCapabilities {
  cameraApiAvailable: boolean;
  webXrAvailable: boolean;
  webXrArSupported: boolean;
  webXrVrSupported: boolean;
  webAudioAvailable: boolean;
  storageEstimateAvailable: boolean;
  browserStorageQuotaBytes: number | null;
  browserStorageUsedBytes: number | null;
  networkOnline: boolean;
  connectionType: string | null;
  bluetoothApiAvailable: boolean;
  handTrackingHardware: 'unavailable' | 'webxr-capable';
  platformLabel: string;
  userAgentSummary: string;
}

export interface HoldStatus {
  active: boolean;
  label: string;
  x: number;
  y: number;
  progress: number; // 0..1
  elapsedMs: number;
  durationMs: number;
  cancelled: boolean;
  completed: boolean;
}

export interface ToastNotice {
  id: string;
  title: string;
  detail?: string;
  tone: 'info' | 'success' | 'warning';
  timestamp: number;
}

export interface RomPartition {
  id: 'system' | 'apps' | 'user' | 'config' | 'cache' | 'packages';
  label: string;
  mountPath: string;
  allocatedGb: number;
  description: string;
  measuredPrototypeBytes: number;
}

export interface SportsSessionState {
  homeTeam: string;
  awayTeam: string;
  homeScore: number;
  awayScore: number;
  sport: 'Football' | 'Cricket' | 'Basketball' | 'Tennis';
  period: string;
  stopwatchRunning: boolean;
  stopwatchMs: number;
  laps: number[];
  activeTacticTool: 'marker' | 'arrow';
  tacticMarkers: Array<{ id: string; team: 'home' | 'away' | 'ball'; x: number; y: number }>;
  highClarityOverlay: boolean;
}
