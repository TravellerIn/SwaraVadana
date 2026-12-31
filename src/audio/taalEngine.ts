export interface TaalSpec {
  id: string;
  name: string;
  beats: number;
  feel: string;
  bols: string[];
  /** 1-indexed positions: Sam = 1, Tali = accented claps, Khali = open wave */
  tali: number[];
  khali: number[];
}

export const TAAL_PRESETS: TaalSpec[] = [
  {
    id: 'teentaal',
    name: 'Teentaal',
    beats: 16,
    feel: '4 + 4 + 4 + 4 · Most popular classical cycle',
    bols: [
      'Dha', 'Dhin', 'Dhin', 'Dha',
      'Dha', 'Dhin', 'Dhin', 'Dha',
      'Dha', 'Tin', 'Tin', 'Ta',
      'Ta', 'Dhin', 'Dhin', 'Dha',
    ],
    tali: [1, 5, 13],
    khali: [9],
  },
  {
    id: 'jhaptaal',
    name: 'Jhaptaal',
    beats: 10,
    feel: '2 + 3 + 2 + 3 · Graceful asymmetric pulse',
    bols: ['Dhi', 'Na', 'Dhi', 'Dhi', 'Na', 'Ti', 'Na', 'Dhi', 'Dhi', 'Na'],
    tali: [1, 3, 8],
    khali: [6],
  },
  {
    id: 'ektaal',
    name: 'Ektaal',
    beats: 12,
    feel: '2 + 2 + 2 + 2 + 2 + 2 · Slow & meditative',
    bols: ['Dhin', 'Dhin', 'Dhage', 'Tirakita', 'Tu', 'Na', 'Kat', 'Ta', 'Dhage', 'Tirakita', 'Dhi', 'Na'],
    tali: [1, 5, 9, 11],
    khali: [3, 7],
  },
  {
    id: 'rupak',
    name: 'Rupak',
    beats: 7,
    feel: '3 + 2 + 2 · Starts on Khali (Tin)',
    bols: ['Tin', 'Tin', 'Na', 'Dhin', 'Na', 'Dhin', 'Na'],
    tali: [4, 6],
    khali: [1],
  },
  {
    id: 'dadra',
    name: 'Dadra',
    beats: 6,
    feel: '3 + 3 · Light classical & folk waltz feel',
    bols: ['Dha', 'Dhi', 'Na', 'Dha', 'Tu', 'Na'],
    tali: [1],
    khali: [4],
  },
];

/**
 * Lightweight Web Audio Tabla / Taal metronome synthesizer.
 * Synthesizes distinct resonant bayan (bass Dha/Dhin) and dayan (crisp Ta/Tin/Na) clicks.
 */
class TaalEngine {
  private ctx: AudioContext | null = null;
  private timerId: number | null = null;
  private running = false;
  private beatIndex = 0;
  private bpm = 90;
  private volume = 0.45;
  private taal: TaalSpec = TAAL_PRESETS[0];
  private onBeat: ((beatZeroIndexed: number) => void) | null = null;

  private ensureContext(): AudioContext {
    if (!this.ctx || this.ctx.state === 'closed') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playBolSound(bol: string, isSam: boolean, isKhali: boolean, isTali: boolean): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const lowBol = bol.toLowerCase();
    const hasBass =
      lowBol.startsWith('dha') || lowBol.startsWith('dhi') || lowBol.startsWith('dhe');

    // Dayan (treble rim tone)
    const dOsc = ctx.createOscillator();
    const dGain = ctx.createGain();
    dOsc.type = isSam ? 'triangle' : 'sine';
    const baseFreq = isSam ? 440 : isKhali ? 540 : isTali ? 390 : 340;
    dOsc.frequency.setValueAtTime(baseFreq * 1.15, now);
    dOsc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.055);
    const peak = (isSam ? 0.34 : isKhali ? 0.16 : isTali ? 0.24 : 0.18) * this.volume;
    dGain.gain.setValueAtTime(0.0001, now);
    dGain.gain.exponentialRampToValueAtTime(peak, now + 0.008);
    dGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    dOsc.connect(dGain);
    dGain.connect(ctx.destination);
    dOsc.start(now);
    dOsc.stop(now + 0.16);

    // Bayan (warm bass drum for Dha/Dhin/Dhi)
    if (hasBass && !isKhali) {
      const bOsc = ctx.createOscillator();
      const bGain = ctx.createGain();
      bOsc.type = 'sine';
      bOsc.frequency.setValueAtTime(isSam ? 135 : 118, now);
      bOsc.frequency.exponentialRampToValueAtTime(72, now + 0.18);
      bGain.gain.setValueAtTime(0.0001, now);
      bGain.gain.exponentialRampToValueAtTime((isSam ? 0.42 : 0.28) * this.volume, now + 0.012);
      bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
      bOsc.connect(bGain);
      bGain.connect(ctx.destination);
      bOsc.start(now);
      bOsc.stop(now + 0.28);
    }
  }

  start(
    taal: TaalSpec,
    bpm: number,
    volume: number,
    onBeat: (beatZeroIndexed: number) => void
  ): void {
    this.taal = taal;
    this.bpm = bpm;
    this.volume = volume;
    this.onBeat = onBeat;
    if (this.running) return;

    this.running = true;
    this.beatIndex = 0;

    const tick = () => {
      if (!this.running) return;
      const idx = this.beatIndex % this.taal.beats;
      const oneBased = idx + 1;
      const isSam = oneBased === 1;
      const isKhali = this.taal.khali.includes(oneBased);
      const isTali = this.taal.tali.includes(oneBased);
      const bol = this.taal.bols[idx] ?? 'Ta';

      this.playBolSound(bol, isSam, isKhali, isTali);
      this.onBeat?.(idx);

      this.beatIndex = (idx + 1) % this.taal.beats;
      const intervalMs = Math.round(60000 / Math.max(30, this.bpm));
      this.timerId = window.setTimeout(tick, intervalMs);
    };

    tick();
  }

  update(taal: TaalSpec, bpm: number, volume: number): void {
    if (taal.id !== this.taal.id) {
      this.beatIndex = 0;
    }
    this.taal = taal;
    this.bpm = bpm;
    this.volume = volume;
  }

  stop(): void {
    this.running = false;
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    this.onBeat?.(-1);
  }
}

export const taalEngine = new TaalEngine();
