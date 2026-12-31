/**
 * Gentle Web Audio Tanpura Drone & Reference Note Synth.
 * Plays a warm cyclic Sa-Pa-Sa-Sa (or Sa-Ma / Sa-Ni) drone plus single reference tones.
 */
class TanpuraEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timerId: number | null = null;
  private playing = false;
  private step = 0;
  private saHz = 523.25;
  private secondString: 'Pa' | 'Ma' | 'Ni' = 'Pa';
  private volume = 0.25;
  private referenceMuteUntil = 0;
  private sustainNodes: {
    osc1: OscillatorNode;
    osc2: OscillatorNode;
    env: GainNode;
    freqHz: number;
  } | null = null;

  /** True while the app is playing a reference tone, sustained note, or guide (+ brief echo decay tail) */
  isReferencePlaying(): boolean {
    return (
      Boolean(this.sustainNodes) ||
      (typeof performance !== 'undefined' && performance.now() < this.referenceMuteUntil)
    );
  }

  /** Smoothly sustain a target swara continuously so the learner can match it by ear */
  startSustainedTone(freqHz: number): void {
    this.stopSustainedTone();
    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freqHz, now);
    osc2.frequency.setValueAtTime(freqHz * 2, now);

    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    g1.gain.value = 0.16;
    g2.gain.value = 0.03;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.7, now + 0.18);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(env);
    g2.connect(env);
    env.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);

    this.sustainNodes = { osc1, osc2, env, freqHz };
  }

  stopSustainedTone(): void {
    if (!this.sustainNodes || !this.ctx) {
      this.sustainNodes = null;
      return;
    }
    const { osc1, osc2, env } = this.sustainNodes;
    const now = this.ctx.currentTime;
    try {
      env.gain.cancelScheduledValues(now);
      env.gain.setValueAtTime(Math.max(0.0001, env.gain.value), now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
      osc1.stop(now + 0.18);
      osc2.stop(now + 0.18);
    } catch {
      // Already stopped
    }
    this.sustainNodes = null;
    if (typeof performance !== 'undefined') {
      this.referenceMuteUntil = Math.max(this.referenceMuteUntil, performance.now() + 350);
    }
  }

  private ensureContext(): AudioContext {
    if (!this.ctx || this.ctx.state === 'closed') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getSecondSemitone(): number {
    switch (this.secondString) {
      case 'Ma':
        return -7; // Mandra Ma (5 semitones above lower Sa)
      case 'Ni':
        return -1; // Mandra Ni
      case 'Pa':
      default:
        return -5; // Mandra Pa
    }
  }

  private pluckString(freqHz: number, durationSec: number, gainScale = 1): void {
    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(freqHz * 5, 2200), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(freqHz * 1.8, 320), now + durationSec);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.28 * gainScale, now + 0.14);
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    // Tanpura-like warm overtone blend
    const partials = [
      { mult: 1, amp: 0.7, type: 'triangle' as OscillatorType },
      { mult: 2, amp: 0.28, type: 'sine' as OscillatorType },
      { mult: 3, amp: 0.12, type: 'sine' as OscillatorType },
    ];

    partials.forEach(({ mult, amp, type }) => {
      const osc = ctx.createOscillator();
      const pGain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqHz * mult, now);
      // Slight jawari shimmer
      osc.detune.setValueAtTime((Math.random() - 0.5) * 4, now);
      pGain.gain.value = amp;
      osc.connect(pGain);
      pGain.connect(filter);
      osc.start(now);
      osc.stop(now + durationSec + 0.05);
    });

    filter.connect(env);
    env.connect(this.masterGain);
  }

  start(saHz: number, secondString: 'Pa' | 'Ma' | 'Ni', volume: number): void {
    this.saHz = saHz;
    this.secondString = secondString;
    this.volume = volume;
    if (this.masterGain) {
      this.masterGain.gain.value = volume;
    }
    if (this.playing) return;

    this.playing = true;
    this.step = 0;

    const triggerNext = () => {
      if (!this.playing) return;
      // Place drone an octave below playing Sa for warmth without masking mic pitch detection
      const droneSa = this.saHz / 2;
      const pattern = [
        droneSa * Math.pow(2, this.getSecondSemitone() / 12),
        droneSa,
        droneSa,
        droneSa / 2,
      ];
      const freq = pattern[this.step % pattern.length];
      this.pluckString(freq, 3.6, this.step % 4 === 3 ? 0.85 : 0.65);
      this.step++;
      this.timerId = window.setTimeout(triggerNext, 1150);
    };

    triggerNext();
  }

  update(saHz: number, secondString: 'Pa' | 'Ma' | 'Ni', volume: number): void {
    this.saHz = saHz;
    this.secondString = secondString;
    this.volume = volume;
    if (this.masterGain) {
      this.masterGain.gain.value = volume;
    }
  }

  stop(): void {
    this.playing = false;
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  /** Play a clean flute-like reference tone so the learner hears the target swara */
  playReferenceTone(freqHz: number, durationSec = 1.15): void {
    // Mute mic scoring while our own audio plays (+320ms room echo tail)
    if (typeof performance !== 'undefined') {
      this.referenceMuteUntil = Math.max(
        this.referenceMuteUntil,
        performance.now() + durationSec * 1000 + 320
      );
    }

    const ctx = this.ensureContext();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freqHz, now);
    osc2.frequency.setValueAtTime(freqHz * 2, now);

    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    g1.gain.value = 0.24;
    g2.gain.value = 0.05;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.65, now + 0.08);
    env.gain.setValueAtTime(0.55, now + durationSec * 0.7);
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(env);
    g2.connect(env);
    env.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durationSec + 0.05);
    osc2.stop(now + durationSec + 0.05);
  }
}

export const tanpura = new TanpuraEngine();
