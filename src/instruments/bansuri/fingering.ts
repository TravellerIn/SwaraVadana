import { BansuriFingering } from '../../core/types';

/**
 * Standard 6-hole Hindustani Bansuri fingering chart.
 * Hole order: [Top 1, 2, 3 (left hand), 4, 5, 6 (right hand, nearest foot)]
 */
export const BANSURI_FINGERINGS: Record<string, BansuriFingering> = {
  'P.': {
    swaraId: 'P.',
    holes: ['closed', 'closed', 'closed', 'closed', 'closed', 'closed'],
    blowing: 'soft',
    tip: 'Seal all six holes completely and blow gently with a relaxed airstream.',
  },
  'D.': {
    swaraId: 'D.',
    holes: ['closed', 'closed', 'closed', 'closed', 'closed', 'open'],
    blowing: 'soft',
    tip: 'Lift the bottom-most finger (hole 6) cleanly with a soft, warm breath.',
  },
  'N.': {
    swaraId: 'N.',
    holes: ['closed', 'closed', 'closed', 'closed', 'open', 'open'],
    blowing: 'soft',
    tip: 'Open holes 5 and 6; keep left hand steady and blow gently.',
  },
  S: {
    swaraId: 'S',
    holes: ['closed', 'closed', 'closed', 'open', 'open', 'open'],
    blowing: 'medium',
    tip: 'The home note! Cover the top 3 holes firmly and direct a centered, steady breath.',
  },
  r: {
    swaraId: 'r',
    holes: ['closed', 'closed', 'half', 'open', 'open', 'open'],
    blowing: 'medium',
    tip: 'Roll the 3rd finger slightly to leave hole 3 half open for Komal Re.',
  },
  R: {
    swaraId: 'R',
    holes: ['closed', 'closed', 'open', 'open', 'open', 'open'],
    blowing: 'medium',
    tip: 'Lift finger 3 so only the top 2 holes remain closed.',
  },
  g: {
    swaraId: 'g',
    holes: ['closed', 'half', 'open', 'open', 'open', 'open'],
    blowing: 'medium',
    tip: 'Partially open hole 2 for Komal Ga; keep airflow smooth.',
  },
  G: {
    swaraId: 'G',
    holes: ['closed', 'open', 'open', 'open', 'open', 'open'],
    blowing: 'medium',
    tip: 'Keep only the top hole (hole 1) closed; balance the bansuri with your thumb.',
  },
  m: {
    swaraId: 'm',
    holes: ['half', 'open', 'open', 'open', 'open', 'open'],
    blowing: 'medium',
    tip: 'Half-close hole 1 for Shuddha Ma — tilt your wrist gently rather than sliding.',
  },
  M: {
    swaraId: 'M',
    holes: ['open', 'open', 'open', 'open', 'open', 'open'],
    blowing: 'medium',
    tip: 'Open all six holes for Tivra Ma (used in Raag Yaman).',
  },
  P: {
    swaraId: 'P',
    holes: ['closed', 'closed', 'closed', 'closed', 'closed', 'closed'],
    blowing: 'strong',
    tip: 'All 6 holes closed, blown stronger (narrower embouchure) to jump into Madhya Pa.',
  },
  d: {
    swaraId: 'd',
    holes: ['closed', 'closed', 'closed', 'closed', 'closed', 'half'],
    blowing: 'strong',
    tip: 'Half-open hole 6 with firm breath support for Komal Dha.',
  },
  D: {
    swaraId: 'D',
    holes: ['closed', 'closed', 'closed', 'closed', 'closed', 'open'],
    blowing: 'strong',
    tip: 'Lift hole 6 with stronger, focused breath than Mandra Dha.',
  },
  n: {
    swaraId: 'n',
    holes: ['closed', 'closed', 'closed', 'closed', 'half', 'open'],
    blowing: 'strong',
    tip: 'Half-open hole 5 while keeping holes 1–4 sealed.',
  },
  N: {
    swaraId: 'N',
    holes: ['closed', 'closed', 'closed', 'closed', 'open', 'open'],
    blowing: 'strong',
    tip: 'Top 4 holes closed, holes 5–6 open, focused steady stream.',
  },
  "S'": {
    swaraId: "S'",
    holes: ['closed', 'closed', 'closed', 'open', 'open', 'open'],
    blowing: 'strong',
    tip: 'Same fingering as Madhya Sa, with faster airspeed and slightly smaller lip opening.',
  },
  "R'": {
    swaraId: "R'",
    holes: ['closed', 'closed', 'open', 'open', 'open', 'open'],
    blowing: 'strong',
    tip: 'Same as Madhya Re with focused upper-register breath.',
  },
  "G'": {
    swaraId: "G'",
    holes: ['closed', 'open', 'open', 'open', 'open', 'open'],
    blowing: 'strong',
    tip: 'Top hole closed with strong, clean breath for Taar Ga.',
  },
};

export function getBansuriFingering(swaraId: string): BansuriFingering {
  return BANSURI_FINGERINGS[swaraId] ?? BANSURI_FINGERINGS.S;
}
