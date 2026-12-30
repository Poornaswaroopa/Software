import type { OSSettings, StoreCatalogItem, VFSNode } from './types';

const KEYS = {
  settings: 'curveos.settings.v1',
  vfs: 'curveos.vfs.v1',
  store: 'curveos.store.v1',
  sports: 'curveos.sports.v1',
} as const;

export function safeLoadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function safeSaveJson<T>(key: string, value: T): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadPersistedSettings(defaults: OSSettings): OSSettings {
  const saved = safeLoadJson<Partial<OSSettings> | null>(KEYS.settings, null);
  if (!saved) return defaults;
  return {
    ...defaults,
    ...saved,
    colour: { ...defaults.colour, ...(saved.colour ?? {}) },
    ar: {
      ...defaults.ar,
      ...(saved.ar ?? {}),
      placementOffsetCm: {
        ...defaults.ar.placementOffsetCm,
        ...(saved.ar?.placementOffsetCm ?? {}),
      },
      // Do not persist transient object URLs or live camera stream flags across reloads
      backgroundId: saved.ar?.backgroundId === 'live-camera' ? 'studio' : (saved.ar?.backgroundId ?? 'studio'),
      customBackgroundUrl: saved.ar?.customBackgroundUrl?.startsWith('blob:') ? null : (saved.ar?.customBackgroundUrl ?? null),
    },
    vr: { ...defaults.vr, ...(saved.vr ?? {}) },
    interaction: {
      ...defaults.interaction,
      ...(saved.interaction ?? {}),
      // Enforce mandatory 5-second hold duration invariant
      holdDurationMs: 5000,
    },
    controls: { ...defaults.controls, ...(saved.controls ?? {}) },
  };
}

export function savePersistedSettings(settings: OSSettings): void {
  safeSaveJson(KEYS.settings, settings);
}

export function loadPersistedVFS(defaults: VFSNode[]): VFSNode[] {
  return safeLoadJson<VFSNode[]>(KEYS.vfs, defaults);
}

export function savePersistedVFS(nodes: VFSNode[]): boolean {
  return safeSaveJson(KEYS.vfs, nodes);
}

export function loadPersistedStore(defaults: StoreCatalogItem[]): StoreCatalogItem[] {
  return safeLoadJson<StoreCatalogItem[]>(KEYS.store, defaults);
}

export function savePersistedStore(items: StoreCatalogItem[]): void {
  safeSaveJson(KEYS.store, items);
}

export function measurePersistedConfigBytes(): number {
  let total = 0;
  try {
    for (const k of Object.values(KEYS)) {
      const val = localStorage.getItem(k);
      if (val) total += new Blob([val]).size;
    }
  } catch {
    return 0;
  }
  return total;
}

export function clearCurveOSLocalData(): void {
  Object.values(KEYS).forEach((k) => {
    try {
      localStorage.removeItem(k);
    } catch {
      // ignore storage restrictions
    }
  });
}
