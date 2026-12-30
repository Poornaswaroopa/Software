export interface CameraStreamResult {
  stream: MediaStream | null;
  source: 'live-camera' | 'unavailable';
  reason?: string;
}

/**
 * Manages live AR passthrough camera feed via MediaDevices API.
 * Never claims simulated backgrounds are live camera input.
 */
export async function requestPassthroughCamera(): Promise<CameraStreamResult> {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    return {
      stream: null,
      source: 'unavailable',
      reason: 'Camera API (navigator.mediaDevices.getUserMedia) is unavailable in this runtime.',
    };
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: 'environment' },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
      audio: false,
    });
    return { stream, source: 'live-camera' };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Camera permission denied or no camera hardware detected.';
    return {
      stream: null,
      source: 'unavailable',
      reason: msg,
    };
  }
}

export function stopPassthroughCamera(stream: MediaStream | null): void {
  if (!stream) return;
  stream.getTracks().forEach((t) => t.stop());
}
