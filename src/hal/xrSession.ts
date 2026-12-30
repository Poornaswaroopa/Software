export interface XRSessionProbeResult {
  supported: boolean;
  mode: 'immersive-ar' | 'immersive-vr';
  status: string;
}

interface NavigatorXR {
  xr?: {
    isSessionSupported: (mode: 'immersive-ar' | 'immersive-vr') => Promise<boolean>;
    requestSession: (mode: 'immersive-ar' | 'immersive-vr', options?: Record<string, unknown>) => Promise<unknown>;
  };
}

export async function probeXRMode(mode: 'immersive-ar' | 'immersive-vr'): Promise<XRSessionProbeResult> {
  const nav = navigator as NavigatorXR;
  if (!nav.xr) {
    return {
      supported: false,
      mode,
      status: `WebXR not exposed by this browser/OS. Running WindAR ${mode === 'immersive-ar' ? 'AR' : 'VR'} viewport simulation.`,
    };
  }
  try {
    const supported = await nav.xr.isSessionSupported(mode);
    return {
      supported,
      mode,
      status: supported
        ? `Hardware/runtime reports ${mode} capability.`
        : `Runtime detected WebXR, but no active ${mode} headset device is attached.`,
    };
  } catch (err) {
    return {
      supported: false,
      mode,
      status: err instanceof Error ? err.message : 'Unable to query WebXR session support.',
    };
  }
}
