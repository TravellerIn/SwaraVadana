import { Exercise } from '../../core/types';

export interface SongLesson extends Exercise {
  category: 'devotional' | 'patriotic' | 'classic';
  difficulty: 'Beginner' | 'Intermediate';
  tempoLabel: string;
}

export const BANSURI_SONGS: SongLesson[] = [
  {
    id: 'song-hare-rama',
    title: 'Hare Rama Hare Krishna',
    kind: 'flow_test',
    category: 'devotional',
    difficulty: 'Beginner',
    tempoLabel: '64 BPM · Calm chant',
    description: 'The classic first chant on bansuri — uses just Sa, Re, Ga, and Ma.',
    sequence: [
      'G', 'R', 'S', 'R', 'G', 'G',
      'm', 'G', 'R', 'S', 'R', 'S',
      'S', 'R', 'G', 'G', 'R', 'S',
    ],
    phraseBreaks: [5, 11],
    tempoBpm: 64,
  },
  {
    id: 'song-twinkle',
    title: 'Twinkle Twinkle Little Star',
    kind: 'flow_test',
    category: 'classic',
    difficulty: 'Beginner',
    tempoLabel: '76 BPM · Shuddha notes',
    description: 'Super friendly melody for building clean jumps from Sa to Pa.',
    sequence: [
      'S', 'S', 'P', 'P', 'D', 'D', 'P',
      'm', 'm', 'G', 'G', 'R', 'R', 'S',
      'P', 'P', 'm', 'm', 'G', 'G', 'R',
      'P', 'P', 'm', 'm', 'G', 'G', 'R',
      'S', 'S', 'P', 'P', 'D', 'D', 'P',
      'm', 'm', 'G', 'G', 'R', 'R', 'S',
    ],
    phraseBreaks: [6, 13, 20, 27, 34],
    tempoBpm: 76,
  },
  {
    id: 'song-jana-gana',
    title: 'Jana Gana Mana (Opening)',
    kind: 'flow_test',
    category: 'patriotic',
    difficulty: 'Beginner',
    tempoLabel: '72 BPM · All Shuddha',
    description: 'The iconic opening lines in pure Bilawal (all Shuddha swaras).',
    sequence: [
      'S', 'R', 'G', 'G', 'G', 'G', 'G', 'G', 'G', 'R', 'G', 'm',
      'G', 'G', 'G', 'R', 'R', 'R', 'N.', 'R', 'S',
    ],
    phraseBreaks: [11],
    tempoBpm: 72,
  },
  {
    id: 'song-achyutam',
    title: 'Achyutam Keshavam (Chorus)',
    kind: 'flow_test',
    category: 'devotional',
    difficulty: 'Beginner',
    tempoLabel: '70 BPM · Gentle bhajan',
    description: 'Peaceful devotional refrain moving gently across Sa–Pa.',
    sequence: [
      'G', 'm', 'P', 'P', 'P', 'm', 'G', 'R', 'G',
      'R', 'G', 'm', 'm', 'm', 'G', 'R', 'S', 'R',
    ],
    phraseBreaks: [8],
    tempoBpm: 70,
  },
  {
    id: 'song-om-jai',
    title: 'Om Jai Jagdish Hare (Opening)',
    kind: 'flow_test',
    category: 'devotional',
    difficulty: 'Intermediate',
    tempoLabel: '68 BPM · Festive aarti',
    description: 'Classic aarti chorus great for practicing upper-register flow.',
    sequence: [
      'S', 'S', 'S', 'S', 'N.', 'S', 'R',
      'R', 'G', 'R', 'S', 'N.', 'D.', 'N.', 'S',
    ],
    phraseBreaks: [6],
    tempoBpm: 68,
  },
  {
    id: 'song-sare-jahan',
    title: 'Sare Jahan Se Accha (Opening)',
    kind: 'flow_test',
    category: 'patriotic',
    difficulty: 'Intermediate',
    tempoLabel: '74 BPM · Flowing phrase',
    description: 'A joyful patriotic tune that glides smoothly across Ga, Ma, Pa, and Dha.',
    sequence: [
      'G', 'R', 'S', 'S', 'N.', 'D.', 'P.',
      'D.', 'N.', 'S', 'R', 'G', 'm', 'G',
      'R', 'S',
    ],
    phraseBreaks: [6, 13],
    tempoBpm: 74,
  },
];
