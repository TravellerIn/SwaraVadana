import { describe, expect, it } from 'vitest';
import { detectPitchFromBuffer } from '../audio/pitchDetector';
import { getCentsDiff, getSwaraFrequency, matchFrequencyToSwara } from '../core/swara';
import { BANSURI_CURRICULUM } from '../instruments/bansuri/curriculum';
import {
  createInitialProgress,
  recordExerciseCompletion,
} from '../storage/localStore';

function makeSineBuffer(freqHz: number, sampleRate = 44100, length = 4096): Float32Array {
  const buf = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    buf[i] = 0.5 * Math.sin((2 * Math.PI * freqHz * i) / sampleRate);
  }
  return buf;
}

describe('Swara pitch math', () => {
  it('computes accurate octave and fifth frequencies relative to Sa', () => {
    const sa = 523.25; // C5
    expect(getSwaraFrequency('S', sa)).toBeCloseTo(523.25, 2);
    expect(getSwaraFrequency("S'", sa)).toBeCloseTo(1046.5, 2);
    expect(getCentsDiff(getSwaraFrequency('P', sa), sa)).toBeCloseTo(700, 1);
  });

  it('matches frequencies to the closest Hindustani swara', () => {
    const sa = 440; // A4
    const match = matchFrequencyToSwara(440, sa);
    expect(match?.swara.id).toBe('S');
    expect(Math.abs(match?.centsOff ?? 999)).toBeLessThan(0.5);

    const tivraMaHz = getSwaraFrequency('M', sa);
    const maMatch = matchFrequencyToSwara(tivraMaHz, sa);
    expect(maMatch?.swara.id).toBe('M');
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

describe('Curriculum progression & level unlocking', () => {
  it('unlocks Level 2 when Level 1 flow test completes', () => {
    const initial = createInitialProgress();
    expect(initial.unlockedLevels).toEqual([BANSURI_CURRICULUM[0].id]);

    const { progress, unlockedNewLevelId } = recordExerciseCompletion(
      initial,
      'level-1-basics',
      'l1-flow-test',
      94,
      12.4
    );

    expect(unlockedNewLevelId).toBe('level-2-saptak');
    expect(progress.unlockedLevels).toContain('level-2-saptak');
  });

  it('requires all 3 alankar flow tests to unlock Raag Bhupali', () => {
    let state = createInitialProgress();
    state = recordExerciseCompletion(state, 'level-1-basics', 'l1-flow-test', 90, 10).progress;
    state = recordExerciseCompletion(state, 'level-2-saptak', 'l2-flow-test', 90, 15).progress;

    // Completing only 2 of 3 alankars should NOT unlock Level 4
    let res = recordExerciseCompletion(state, 'level-3-alankars', 'l3-alankar-1-flow', 90, 20);
    expect(res.unlockedNewLevelId).toBeNull();
    res = recordExerciseCompletion(res.progress, 'level-3-alankars', 'l3-alankar-2-flow', 90, 22);
    expect(res.unlockedNewLevelId).toBeNull();

    // Completing the 3rd unlocks Raag Bhupali
    res = recordExerciseCompletion(res.progress, 'level-3-alankars', 'l3-alankar-3-flow', 92, 24);
    expect(res.unlockedNewLevelId).toBe('level-4-bhupali');
  });
});
