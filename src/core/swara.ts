import { ScriptMode, SwaraSpec, TolerancePreset } from './types';

export const TOLERANCE_CENTS: Record<TolerancePreset, number> = {
  beginner: 35,
  standard: 20,
  strict: 12,
};

/**
 * Core Hindustani Swara catalog for 6-hole Bansuri range (Mandra Pa to Taar Ga).
 * Using equal temperament relative to the selected base Sa by default for predictable
 * tuning across scales, while allowing clean extension to Shruti/Just ratios later.
 */
export const SWARA_CATALOG: Record<string, SwaraSpec> = {
  'P.': {
    id: 'P.',
    label: 'P̣',
    fullName: 'Mandra Pa',
    devanagari: 'प̣',
    semitonesFromSa: -5,
    octave: 'mandra',
    variant: 'achal',
  },
  'D.': {
    id: 'D.',
    label: 'Ḍ',
    fullName: 'Mandra Dha',
    devanagari: 'ध̣',
    semitonesFromSa: -3,
    octave: 'mandra',
    variant: 'shuddha',
  },
  'N.': {
    id: 'N.',
    label: 'Ṇ',
    fullName: 'Mandra Ni',
    devanagari: 'नि̣',
    semitonesFromSa: -1,
    octave: 'mandra',
    variant: 'shuddha',
  },
  S: {
    id: 'S',
    label: 'Sa',
    fullName: 'Shadja (Sa)',
    devanagari: 'सा',
    semitonesFromSa: 0,
    octave: 'madhya',
    variant: 'achal',
  },
  r: {
    id: 'r',
    label: 're',
    fullName: 'Komal Re',
    devanagari: 'रे॒',
    semitonesFromSa: 1,
    octave: 'madhya',
    variant: 'komal',
  },
  R: {
    id: 'R',
    label: 'Re',
    fullName: 'Shuddha Re',
    devanagari: 'रे',
    semitonesFromSa: 2,
    octave: 'madhya',
    variant: 'shuddha',
  },
  g: {
    id: 'g',
    label: 'ga',
    fullName: 'Komal Ga',
    devanagari: 'ग॒',
    semitonesFromSa: 3,
    octave: 'madhya',
    variant: 'komal',
  },
  G: {
    id: 'G',
    label: 'Ga',
    fullName: 'Shuddha Ga',
    devanagari: 'ग',
    semitonesFromSa: 4,
    octave: 'madhya',
    variant: 'shuddha',
  },
  m: {
    id: 'm',
    label: 'Ma',
    fullName: 'Shuddha Ma',
    devanagari: 'म',
    semitonesFromSa: 5,
    octave: 'madhya',
    variant: 'shuddha',
  },
  M: {
    id: 'M',
    label: 'Ma तीव्र',
    fullName: 'Tivra Ma',
    devanagari: 'म॑',
    semitonesFromSa: 6,
    octave: 'madhya',
    variant: 'tivra',
  },
  P: {
    id: 'P',
    label: 'Pa',
    fullName: 'Pancham (Pa)',
    devanagari: 'प',
    semitonesFromSa: 7,
    octave: 'madhya',
    variant: 'achal',
  },
  d: {
    id: 'd',
    label: 'dha',
    fullName: 'Komal Dha',
    devanagari: 'ध॒',
    semitonesFromSa: 8,
    octave: 'madhya',
    variant: 'komal',
  },
  D: {
    id: 'D',
    label: 'Dha',
    fullName: 'Shuddha Dha',
    devanagari: 'ध',
    semitonesFromSa: 9,
    octave: 'madhya',
    variant: 'shuddha',
  },
  n: {
    id: 'n',
    label: 'ni',
    fullName: 'Komal Ni',
    devanagari: 'नि॒',
    semitonesFromSa: 10,
    octave: 'madhya',
    variant: 'komal',
  },
  N: {
    id: 'N',
    label: 'Ni',
    fullName: 'Shuddha Ni',
    devanagari: 'नि',
    semitonesFromSa: 11,
    octave: 'madhya',
    variant: 'shuddha',
  },
  "S'": {
    id: "S'",
    label: "Sa'",
    fullName: 'Taar Sa',
    devanagari: 'सां',
    semitonesFromSa: 12,
    octave: 'taar',
    variant: 'achal',
  },
  "R'": {
    id: "R'",
    label: "Re'",
    fullName: 'Taar Re',
    devanagari: 'रें',
    semitonesFromSa: 14,
    octave: 'taar',
    variant: 'shuddha',
  },
  "G'": {
    id: "G'",
    label: "Ga'",
    fullName: 'Taar Ga',
    devanagari: 'गं',
    semitonesFromSa: 16,
    octave: 'taar',
    variant: 'shuddha',
  },
};

export const ALL_SWARAS: SwaraSpec[] = Object.values(SWARA_CATALOG);

export function getSwara(id: string): SwaraSpec {
  return SWARA_CATALOG[id] ?? SWARA_CATALOG.S;
}

export function getSwaraFrequency(swaraId: string, saHz: number): number {
  const swara = getSwara(swaraId);
  return saHz * Math.pow(2, swara.semitonesFromSa / 12);
}

export function getCentsDiff(freqHz: number, targetHz: number): number {
  if (freqHz <= 0 || targetHz <= 0) return 0;
  return 1200 * Math.log2(freqHz / targetHz);
}

/**
 * Matches an arbitrary frequency to the closest Swara in our catalog
 * (or restricted to an optional allowed list of swara IDs).
 */
export function matchFrequencyToSwara(
  freqHz: number,
  saHz: number,
  allowedIds?: string[]
): { swara: SwaraSpec; targetHz: number; centsOff: number } | null {
  if (!Number.isFinite(freqHz) || freqHz <= 40 || freqHz > 4000) return null;

  const candidates = allowedIds
    ? allowedIds.map((id) => SWARA_CATALOG[id]).filter(Boolean)
    : ALL_SWARAS;

  let best: SwaraSpec | null = null;
  let bestTarget = 0;
  let bestAbsCents = Infinity;
  let bestCents = 0;

  for (const swara of candidates) {
    const targetHz = saHz * Math.pow(2, swara.semitonesFromSa / 12);
    const cents = getCentsDiff(freqHz, targetHz);
    const absCents = Math.abs(cents);
    if (absCents < bestAbsCents) {
      bestAbsCents = absCents;
      bestCents = cents;
      bestTarget = targetHz;
      best = swara;
    }
  }

  if (!best) return null;
  return { swara: best, targetHz: bestTarget, centsOff: bestCents };
}

const WESTERN_NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

/** Converts a swara + base Sa Hz to Western note name with octave, e.g. "C5" */
export function getWesternNoteName(swaraId: string, saHz: number, includeOctave = true): string {
  const freq = getSwaraFrequency(swaraId, saHz);
  const midi = Math.round(69 + 12 * Math.log2(freq / 440));
  const noteName = WESTERN_NAMES[((midi % 12) + 12) % 12];
  if (!includeOctave) return noteName;
  const octave = Math.floor(midi / 12) - 1;
  return `${noteName}${octave}`;
}

export function formatSwaraLabel(
  swaraId: string,
  scriptMode: ScriptMode = 'sargam',
  saHz = 523.25
): string {
  const swara = getSwara(swaraId);
  if (scriptMode === 'devanagari') return swara.devanagari;
  if (scriptMode === 'western') return getWesternNoteName(swaraId, saHz, false);
  return swara.label;
}

export function formatSwaraSequence(
  ids: string[],
  scriptMode: ScriptMode = 'sargam',
  saHz = 523.25
): string {
  return ids.map((id) => formatSwaraLabel(id, scriptMode, saHz)).join(' · ');
}
