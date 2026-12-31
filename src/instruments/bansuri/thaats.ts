export interface ThaatSpec {
  id: string;
  name: string;
  subtitle: string;
  exampleRagas: string;
  /** Swara IDs to practice in order */
  swaras: string[];
}

export const SWAR_CLARITY_MODES: ThaatSpec[] = [
  {
    id: 'sa-to-sa',
    name: 'Sa → Sa\' (Shuddha)',
    subtitle: 'Full middle octave · Ideal daily warm-up',
    exampleRagas: 'Bilawal foundation',
    swaras: ['S', 'R', 'G', 'm', 'P', 'D', 'N', "S'"],
  },
  {
    id: 'pa-to-pa',
    name: 'Mandra Pa → Pa',
    subtitle: 'Low-to-mid breath transition drill',
    exampleRagas: 'Tone & register control',
    swaras: ['P.', 'D.', 'N.', 'S', 'R', 'G', 'm', 'P'],
  },
  {
    id: 'bilawal',
    name: 'Bilawal Thaat',
    subtitle: 'All Shuddha swaras (bright & pure)',
    exampleRagas: 'Alhaiya Bilawal, Hamsadhwani, Pahadi',
    swaras: ['S', 'R', 'G', 'm', 'P', 'D', 'N', "S'"],
  },
  {
    id: 'kalyan',
    name: 'Kalyan Thaat',
    subtitle: 'Tivra Ma (all 6 holes open)',
    exampleRagas: 'Yaman, Bhupali, Kedar',
    swaras: ['S', 'R', 'G', 'M', 'P', 'D', 'N', "S'"],
  },
  {
    id: 'khamaj',
    name: 'Khamaj Thaat',
    subtitle: 'Komal Ni (light classical feel)',
    exampleRagas: 'Khamaj, Desh, Rageshri',
    swaras: ['S', 'R', 'G', 'm', 'P', 'D', 'n', "S'"],
  },
  {
    id: 'kafi',
    name: 'Kafi Thaat',
    subtitle: 'Komal Ga & Komal Ni',
    exampleRagas: 'Bhimpalasi, Brindavani Sarang, Bageshri',
    swaras: ['S', 'R', 'g', 'm', 'P', 'D', 'n', "S'"],
  },
  {
    id: 'bhairav',
    name: 'Bhairav Thaat',
    subtitle: 'Komal Re & Komal Dha (majestic dawn)',
    exampleRagas: 'Bhairav, Ahir Bhairav, Jogiya',
    swaras: ['S', 'r', 'G', 'm', 'P', 'd', 'N', "S'"],
  },
  {
    id: 'bhairavi',
    name: 'Bhairavi Thaat',
    subtitle: 'All 4 Komal swaras (deep devotion)',
    exampleRagas: 'Bhairavi, Malkauns, Bilaskhani Todi',
    swaras: ['S', 'r', 'g', 'm', 'P', 'd', 'n', "S'"],
  },
  {
    id: 'asavari',
    name: 'Asavari Thaat',
    subtitle: 'Komal Ga, Dha, and Ni',
    exampleRagas: 'Asavari, Darbari, Jaunpuri',
    swaras: ['S', 'R', 'g', 'm', 'P', 'd', 'n', "S'"],
  },
  {
    id: 'marwa',
    name: 'Marwa Thaat',
    subtitle: 'Komal Re & Tivra Ma (dusk tension)',
    exampleRagas: 'Marwa, Puriya, Sohini',
    swaras: ['S', 'r', 'G', 'M', 'P', 'D', 'N', "S'"],
  },
  {
    id: 'purvi',
    name: 'Purvi Thaat',
    subtitle: 'Komal Re, Tivra Ma, Komal Dha',
    exampleRagas: 'Purvi, Puriya Dhanashri, Shree',
    swaras: ['S', 'r', 'G', 'M', 'P', 'd', 'N', "S'"],
  },
  {
    id: 'todi',
    name: 'Todi Thaat',
    subtitle: 'Komal Re, Ga, Dha & Tivra Ma',
    exampleRagas: 'Miyan ki Todi, Multani',
    swaras: ['S', 'r', 'g', 'M', 'P', 'd', 'N', "S'"],
  },
];
