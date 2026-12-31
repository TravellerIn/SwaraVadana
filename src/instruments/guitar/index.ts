/**
 * Phase N: Guitar Module Foundation.
 * Reuses SwaraVadana's instrument-agnostic pitch detector, tuner, and flow architecture.
 */
export interface GuitarStringSpec {
  number: number; // 6 (low E) down to 1 (high e)
  note: string;
  frequencyHz: number;
}

export interface GuitarChordSpec {
  id: string;
  name: string;
  /** Frets from string 6 to 1 (-1 = mute, 0 = open) */
  frets: [number, number, number, number, number, number];
  difficulty: 'Beginner' | 'Intermediate';
}

export const GUITAR_STANDARD_TUNING: GuitarStringSpec[] = [
  { number: 6, note: 'E2', frequencyHz: 82.41 },
  { number: 5, note: 'A2', frequencyHz: 110.0 },
  { number: 4, note: 'D3', frequencyHz: 146.83 },
  { number: 3, note: 'G3', frequencyHz: 196.0 },
  { number: 2, note: 'B3', frequencyHz: 246.94 },
  { number: 1, note: 'E4', frequencyHz: 329.63 },
];

export const GUITAR_STARTER_CHORDS: GuitarChordSpec[] = [
  { id: 'em', name: 'E Minor', frets: [0, 2, 2, 0, 0, 0], difficulty: 'Beginner' },
  { id: 'am', name: 'A Minor', frets: [-1, 0, 2, 2, 1, 0], difficulty: 'Beginner' },
  { id: 'c', name: 'C Major', frets: [-1, 3, 2, 0, 1, 0], difficulty: 'Beginner' },
  { id: 'g', name: 'G Major', frets: [3, 2, 0, 0, 0, 3], difficulty: 'Beginner' },
  { id: 'd', name: 'D Major', frets: [-1, -1, 0, 2, 3, 2], difficulty: 'Beginner' },
];
