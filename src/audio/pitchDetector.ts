import { matchFrequencyToSwara } from '../core/swara';
import { PitchReading } from '../core/types';

export interface RawPitchResult {
  frequencyHz: number;
  clarity: number;
  rms: number;
}

/**
 * Pure autocorrelation pitch detector tuned for pure wind instruments (Bansuri).
 * Uses normalized square difference / parabolic interpolation for sub-cent accuracy.
 */
export function detectPitchFromBuffer(
  buffer: Float32Array,
  sampleRate: number,
  minFreq = 120,
  maxFreq = 1800,
  rmsThreshold = 0.012
): RawPitchResult | null {
  const size = buffer.length;
  let sumSquares = 0;
  for (let i = 0; i < size; i++) {
    sumSquares += buffer[i] * buffer[i];
  }
  const rms = Math.sqrt(sumSquares / size);
  if (rms < rmsThreshold) return null;

  const minLag = Math.max(2, Math.floor(sampleRate / maxFreq));
  const maxLag = Math.min(Math.floor(size / 2), Math.floor(sampleRate / minFreq));
  if (minLag >= maxLag) return null;

  // Compute normalized autocorrelation for candidate lags
  const corr = new Float32Array(maxLag + 1);
  for (let lag = minLag; lag <= maxLag; lag++) {
    let numerator = 0;
    let denomA = 0;
    let denomB = 0;
    const limit = size - lag;
    for (let i = 0; i < limit; i++) {
      const a = buffer[i];
      const b = buffer[i + lag];
      numerator += a * b;
      denomA += a * a;
      denomB += b * b;
    }
    const denom = Math.sqrt(denomA * denomB);
    corr[lag] = denom > 1e-8 ? numerator / denom : 0;
  }

  // Find the first strong local peak above a threshold to avoid octave-drop errors
  let bestLag = -1;
  let globalMax = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    if (corr[lag] > globalMax) globalMax = corr[lag];
  }

  if (globalMax < 0.72) return null;

  const peakThreshold = Math.max(0.72, globalMax * 0.92);
  for (let lag = minLag + 1; lag < maxLag; lag++) {
    if (
      corr[lag] >= peakThreshold &&
      corr[lag] >= corr[lag - 1] &&
      corr[lag] >= corr[lag + 1]
    ) {
      bestLag = lag;
      break;
    }
  }

  if (bestLag < 0) return null;

  // Parabolic interpolation around bestLag for smooth sub-sample frequency
  const y1 = corr[bestLag - 1] ?? corr[bestLag];
  const y2 = corr[bestLag];
  const y3 = corr[bestLag + 1] ?? corr[bestLag];
  const shiftDenom = y1 - 2 * y2 + y3;
  const shift = Math.abs(shiftDenom) > 1e-8 ? (y1 - y3) / (2 * shiftDenom) : 0;
  const refinedLag = bestLag + Math.max(-0.5, Math.min(0.5, shift));

  const frequencyHz = sampleRate / refinedLag;
  if (!Number.isFinite(frequencyHz) || frequencyHz < minFreq || frequencyHz > maxFreq) {
    return null;
  }

  return {
    frequencyHz,
    clarity: Math.max(0, Math.min(1, y2)),
    rms,
  };
}

export class MicPitchEngine {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private stream: MediaStream | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private buffer: Float32Array = new Float32Array(2048);
  private rafId: number | null = null;
  private running = false;
  private lastFreqs: number[] = [];

  async start(
    getContextParams: () => { saHz: number; allowedSwaras?: string[] },
    onReading: (reading: PitchReading | null) => void
  ): Promise<void> {
    if (this.running) return;

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const audioCtx = new AudioCtx();
    if (audioCtx.state === 'suspended') {
      await audioCtx.resume();
    }

    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 4096;
    analyser.smoothingTimeConstant = 0;

    const source = audioCtx.createMediaStreamSource(stream);
    source.connect(analyser);

    this.stream = stream;
    this.audioCtx = audioCtx;
    this.analyser = analyser;
    this.source = source;
    this.buffer = new Float32Array(analyser.fftSize);
    this.lastFreqs = [];
    this.running = true;

    const tick = () => {
      if (!this.running || !this.analyser || !this.audioCtx) return;

      this.analyser.getFloatTimeDomainData(this.buffer as Float32Array<ArrayBuffer>);
      const raw = detectPitchFromBuffer(this.buffer, this.audioCtx.sampleRate);

      if (!raw) {
        this.lastFreqs = [];
        onReading(null);
      } else {
        // Lightweight median smoothing over 3 frames to remove jitter
        this.lastFreqs.push(raw.frequencyHz);
        if (this.lastFreqs.length > 3) this.lastFreqs.shift();
        const sorted = [...this.lastFreqs].sort((a, b) => a - b);
        const smoothedHz = sorted[Math.floor(sorted.length / 2)];

        const { saHz, allowedSwaras } = getContextParams();
        const match = matchFrequencyToSwara(smoothedHz, saHz, allowedSwaras);

        onReading({
          frequencyHz: smoothedHz,
          clarity: raw.clarity,
          rms: raw.rms,
          timestamp: performance.now(),
          closestSwara: match?.swara ?? null,
          targetHz: match?.targetHz ?? null,
          centsOff: match?.centsOff ?? 0,
        });
      }

      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    try {
      this.source?.disconnect();
    } catch {
      // Ignore
    }
    this.stream?.getTracks().forEach((t) => t.stop());
    this.audioCtx?.close().catch(() => {});
    this.source = null;
    this.analyser = null;
    this.stream = null;
    this.audioCtx = null;
    this.lastFreqs = [];
  }

  isRunning(): boolean {
    return this.running;
  }
}
