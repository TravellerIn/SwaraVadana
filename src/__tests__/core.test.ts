import { describe, expect, it } from 'vitest';
import { detectPitchFromBuffer } from '../audio/pitchDetector';
import {
  ALL_SWARAS,
  getCentsDiff,
  getSwaraFrequency,
  matchFrequencyToSwara,
} from '../core/swara';
import { BANSURI_CURRICULUM } from '../instruments/bansuri/curriculum';
import { BANSURI_SCALES } from '../instruments/bansuri/scales';
import {
  createInitialProgress,
  loadProgress,
  recordExerciseCompletion,
  recordPracticeSeconds,
  recordSteadySeconds,
  saveProgress,
} from '../storage/localStore';

function makeSineBuffer(freqHz: number, sampleRate = 44100, length = 4096): Float32Array {
  const buf = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    buf[i] = 0.5 * Math.sin((2 * Math.PI * freqHz * i) / sampleRate);
  }
  return buf;
}

describe('Swara pitch math (12-TET A4=440 across all scales)', () => {
  it('computes accurate octave and fifth frequencies relative to Sa', () => {
    const sa = 523.25; // C5
    expect(getSwaraFrequency('S', sa)).toBeCloseTo(523.25, 2);
    expect(getSwaraFrequency("S'", sa)).toBeCloseTo(1046.5, 2);
    expect(getCentsDiff(getSwaraFrequency('P', sa), sa)).toBeCloseTo(700, 1);
  });

  it('matches every swara accurately across every configured Bansuri scale', () => {
    for (const scale of BANSURI_SCALES) {
      // Check scale's Sa itself is within 0.5¢ of exact 12-TET A4=440 pitch
      const semitonesFromA4 = Math.round(12 * Math.log2(scale.saHz / 440));
      const exactSaHz = 440 * Math.pow(2, semitonesFromA4 / 12);
      expect(Math.abs(getCentsDiff(scale.saHz, exactSaHz))).toBeLessThan(0.5);

      for (const swara of ALL_SWARAS) {
        const freq = getSwaraFrequency(swara.id, scale.saHz);
        const exactFreq = exactSaHz * Math.pow(2, swara.semitonesFromSa / 12);
        expect(Math.abs(getCentsDiff(freq, exactFreq))).toBeLessThan(0.5);

        const match = matchFrequencyToSwara(freq, scale.saHz);
        expect(match?.swara.id).toBe(swara.id);
        expect(Math.abs(match?.centsOff ?? 999)).toBeLessThan(0.1);
      }
    }
  });

  it('matches GoSurila C-scale reference frequencies (C5 = 523.25 Hz)', () => {
    const c5 = 523.25;
    expect(getSwaraFrequency('P.', c5)).toBeCloseTo(392.0, 1); // Mandra Pa (G4)
    expect(getSwaraFrequency('S', c5)).toBeCloseTo(523.25, 1); // Madhya Sa (C5)
    expect(getSwaraFrequency('R', c5)).toBeCloseTo(587.33, 1); // Madhya Re (D5)
    expect(getSwaraFrequency('G', c5)).toBeCloseTo(659.25, 1); // Madhya Ga (E5)
    expect(getSwaraFrequency('m', c5)).toBeCloseTo(698.46, 1); // Madhya Ma (F5)
    expect(getSwaraFrequency('P', c5)).toBeCloseTo(783.99, 1); // Madhya Pa (G5)
    expect(getSwaraFrequency('D', c5)).toBeCloseTo(880.0, 1); // Madhya Dha (A5)
    expect(getSwaraFrequency('N', c5)).toBeCloseTo(987.77, 1); // Madhya Ni (B5)
    expect(getSwaraFrequency("S'", c5)).toBeCloseTo(1046.5, 1); // Taar Sa (C6)
  });
});

describe('Pitch detector', () => {
  it('detects a pure flute-like sine wave accurately', () => {
    const freq = 587.33; // D5
    const result = detectPitchFromBuffer(makeSineBuffer(freq, 44100, 4096), 44100);
    expect(result).not.toBeNull();
    expect(Math.abs(getCentsDiff(result!.frequencyHz, freq))).toBeLessThan(3);
  });

  it('returns null for silence', () => {
    const silence = new Float32Array(4096);
    expect(detectPitchFromBuffer(silence, 44100)).toBeNull();
  });
});

describe('Step-by-step Foundation Path & level unlocking', () => {
  it('unlocks Ga -> Re -> Sa -> Sa-Pa -> Upper -> Bridges -> Octave -> Full Range sequentially', () => {
    let state = createInitialProgress();
    expect(state.unlockedLevels).toEqual([BANSURI_CURRICULUM[0].id]);
    expect(BANSURI_CURRICULUM[0].id).toBe('level-0a-ga');

    let res = recordExerciseCompletion(state, 'level-0a-ga', 'l0a-play-ga', 95, 6);
    expect(res.unlockedNewLevelId).toBe('level-0b-re');

    res = recordExerciseCompletion(res.progress, 'level-0b-re', 'l0b-grg', 92, 5);
    expect(res.unlockedNewLevelId).toBeNull(); // needs both GRG & RGR
    res = recordExerciseCompletion(res.progress, 'level-0b-re', 'l0b-rgr', 92, 5);
    expect(res.unlockedNewLevelId).toBe('level-0c-sa');

    res = recordExerciseCompletion(res.progress, 'level-0c-sa', 'l0c-first-tune', 90, 12);
    expect(res.unlockedNewLevelId).toBe('level-1-basics');

    res = recordExerciseCompletion(res.progress, 'level-1-basics', 'l1-flow-test', 94, 12.4);
    expect(res.unlockedNewLevelId).toBe('level-0d-upper-topdown');

    res = recordExerciseCompletion(res.progress, 'level-0d-upper-topdown', 'l0d-sndp-flow', 91, 10);
    expect(res.unlockedNewLevelId).toBe('level-0e-bridges');

    res = recordExerciseCompletion(res.progress, 'level-0e-bridges', 'l0e-bridge-flow', 90, 11);
    expect(res.unlockedNewLevelId).toBe('level-2-saptak');

    res = recordExerciseCompletion(res.progress, 'level-2-saptak', 'l2-flow-test', 92, 16);
    expect(res.unlockedNewLevelId).toBe('level-0f-full-range');

    res = recordExerciseCompletion(res.progress, 'level-0f-full-range', 'l0f-full-sweep', 93, 22, 2);
    expect(res.unlockedNewLevelId).toBe('level-3-alankars');
    expect(res.progress.historyTakes?.[0].reps).toBe(2);
    expect(res.progress.historyTakes?.length).toBeGreaterThan(5);
  });

  it('requires all 3 core alankar flow tests to unlock Raag Bhupali', () => {
    let state = createInitialProgress();
    state = recordExerciseCompletion(state, 'level-0a-ga', 'l0a-play-ga', 95, 5).progress;
    state = recordExerciseCompletion(state, 'level-0b-re', 'l0b-grg', 90, 5).progress;
    state = recordExerciseCompletion(state, 'level-0b-re', 'l0b-rgr', 90, 5).progress;
    state = recordExerciseCompletion(state, 'level-0c-sa', 'l0c-first-tune', 90, 10).progress;
    state = recordExerciseCompletion(state, 'level-1-basics', 'l1-flow-test', 90, 10).progress;
    state = recordExerciseCompletion(state, 'level-0d-upper-topdown', 'l0d-sndp-flow', 90, 10).progress;
    state = recordExerciseCompletion(state, 'level-0e-bridges', 'l0e-bridge-flow', 90, 10).progress;
    state = recordExerciseCompletion(state, 'level-2-saptak', 'l2-flow-test', 90, 15).progress;
    state = recordExerciseCompletion(state, 'level-0f-full-range', 'l0f-full-sweep', 90, 20).progress;

    let res = recordExerciseCompletion(state, 'level-3-alankars', 'l3-alankar-1-flow', 90, 20);
    expect(res.unlockedNewLevelId).toBeNull();
    res = recordExerciseCompletion(res.progress, 'level-3-alankars', 'l3-alankar-2-flow', 90, 22);
    expect(res.unlockedNewLevelId).toBeNull();

    res = recordExerciseCompletion(res.progress, 'level-3-alankars', 'l3-alankar-3-flow', 92, 24);
    expect(res.unlockedNewLevelId).toBe('level-3b-adv-alankars');

    res = recordExerciseCompletion(res.progress, 'level-3b-adv-alankars', 'l3b-mandra-wave', 91, 18);
    expect(res.unlockedNewLevelId).toBe('level-4-bhupali');
  });

  it('has valid swara IDs and sequential numbering across all 23 curriculum levels', () => {
    expect(BANSURI_CURRICULUM.length).toBe(23);
    const validIds = new Set(ALL_SWARAS.map((s) => s.id));
    BANSURI_CURRICULUM.forEach((lvl, idx) => {
      expect(lvl.number).toBe(idx + 1);
      expect(lvl.exercises.some((e) => e.requiredForUnlock)).toBe(true);
      lvl.focusSwaras.forEach((id) => expect(validIds.has(id)).toBe(true));
      lvl.exercises.forEach((ex) => {
        ex.sequence.forEach((id) => expect(validIds.has(id)).toBe(true));
      });
    });
  });

  it('preserves historyTakes, steadySeconds, and practiceSeconds across reload', () => {
    const store: Record<string, string> = {};
    const mockStorage = {
      getItem: (k: string) => store[k] ?? null,
      setItem: (k: string, v: string) => {
        store[k] = v;
      },
      removeItem: (k: string) => {
        delete store[k];
      },
      clear: () => {},
      key: () => null,
      length: 0,
    };
    const prev = (globalThis as unknown as { localStorage?: Storage }).localStorage;
    (globalThis as unknown as { localStorage: Storage }).localStorage = mockStorage as Storage;

    try {
      let state = createInitialProgress();
      state = recordExerciseCompletion(state, 'level-0a-ga', 'l0a-play-ga', 96, 8.5, 4).progress;
      state = recordSteadySeconds(state, 12.5);
      state = recordPracticeSeconds(state, 45);
      saveProgress(state);

      const reloaded = loadProgress();
      expect(reloaded.historyTakes?.length).toBe(1);
      expect(reloaded.historyTakes?.[0].exerciseTitle).toBe('Play Steady Ga');
      expect(reloaded.steadySecondsToday).toBe(12.5);
      expect(reloaded.totalSteadySeconds).toBe(12.5);
      expect(reloaded.practiceSecondsToday).toBe(45);
    } finally {
      (globalThis as unknown as { localStorage?: Storage }).localStorage = prev;
    }
  });
});
