/**
 * Lightweight Web Audio synthesizer for CURVEOS spatial feedback.
 * Zero audio asset files required — keeping the 16 GB ROM footprint minimal.
 */
class CurveOSSoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private volume = 0.6;
  private muted = false;

  configure(enabled: boolean, volumePercent: number, muted: boolean) {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volumePercent / 100));
    this.muted = muted;
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || this.muted || this.volume <= 0.01) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(freq: number, durationSec: number, gainScale = 0.08, type: OscillatorType = 'sine') {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(gainScale * this.volume, ctx.currentTime + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + durationSec + 0.02);
    } catch {
      // swallow audio autoplay rejections quietly
    }
  }

  holdStart() {
    this.playTone(420, 0.06, 0.045, 'sine');
  }

  holdMilestone(step: number) {
    this.playTone(480 + step * 55, 0.05, 0.03, 'triangle');
  }

  holdActivate() {
    this.playTone(660, 0.09, 0.065, 'sine');
    setTimeout(() => this.playTone(880, 0.14, 0.055, 'sine'), 65);
  }

  holdCancel() {
    this.playTone(260, 0.08, 0.035, 'sine');
  }

  modeSwitch() {
    this.playTone(520, 0.08, 0.05, 'sine');
    setTimeout(() => this.playTone(740, 0.12, 0.045, 'sine'), 55);
  }

  stopwatchTick() {
    this.playTone(780, 0.045, 0.04, 'triangle');
  }
}

export const soundEngine = new CurveOSSoundEngine();
