export type InstrumentId = 'bansuri' | 'guitar';

export type Octave = 'mandra' | 'madhya' | 'taar';

export type HoleState = 'closed' | 'half' | 'open';

export type BlowIntensity = 'soft' | 'medium' | 'strong';

export interface SwaraSpec {
  /** Unique key e.g. 'S', 'R', 'G', 'm', 'M', 'P', 'D', 'N', "S'" */
  id: string;
  /** Display label in Hindustani notation */
  label: string;
  /** Full spoken name */
  fullName: string;
  /** Devanagari representation */
  devanagari: string;
  /** Semitones relative to Madhya Sa (0) */
  semitonesFromSa: number;
  octave: Octave;
  /** Whether it is a komal (flat) or tivra (sharp) variant */
  variant: 'shuddha' | 'komal' | 'tivra' | 'achal';
}

export interface BansuriFingering {
  swaraId: string;
  /** 6 holes from top (blowing end / left hand) to bottom (right hand) */
  holes: [HoleState, HoleState, HoleState, HoleState, HoleState, HoleState];
  blowing: BlowIntensity;
  /** Short tip for embouchure / finger posture */
  tip: string;
  /** Optional slot to swap in a real GIF or video URL later */
  mediaUrl?: string;
  mediaType?: 'gif' | 'video';
}

export interface BaseScale {
  id: string;
  label: string;
  subtitle: string;
  /** Frequency of Madhya Sa in Hz */
  saHz: number;
}

export type ExerciseKind =
  | 'single_note'
  | 'daily'
  | 'alankar'
  | 'aroha'
  | 'avaroha'
  | 'pakad'
  | 'flow_test';

export interface Exercise {
  id: string;
  title: string;
  kind: ExerciseKind;
  description: string;
  /** Ordered sequence of swara IDs to play */
  sequence: string[];
  /** 0-based indices after which to insert a breath/phrase pause during Play Along & display */
  phraseBreaks?: number[];
  /** Suggested tempo / feel */
  tempoBpm?: number;
  /** If true, completing this exercise counts toward unlocking the next level */
  requiredForUnlock?: boolean;
}

export interface LessonLevel {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  category: 'basics' | 'alankar' | 'raga';
  intro: string;
  /** Optional raga metadata */
  ragaInfo?: {
    thaat: string;
    timeOfDay: string;
    vadi: string;
    samvadi: string;
    mood: string;
    aroha: string[];
    avaroha: string[];
    pakad: string[];
  };
  /** Notes introduced or focused on in this level */
  focusSwaras: string[];
  /** All exercises in this level (including continuous flow tests) */
  exercises: Exercise[];
}

export type TolerancePreset = 'beginner' | 'standard' | 'strict';

export type ScriptMode = 'sargam' | 'devanagari' | 'western';

export type DroneMode = 'tanpura' | 'surpeti';

export type ThemeId = 'serene' | 'midnight' | 'lotus' | 'forest';

export interface AppSettings {
  instrument: InstrumentId;
  scaleId: string;
  /** Optional user-calibrated tonic frequency (overrides scaleId when set) */
  customSaHz?: number | null;
  scriptMode: ScriptMode;
  theme?: ThemeId;
  tolerancePreset: TolerancePreset;
  /** Hold duration in ms required to mark a note correct */
  holdDurationMs: number;
  /** Tanpura / Surpeti drone configuration */
  droneEnabled: boolean;
  droneMode: DroneMode;
  droneVolume: number;
  /** Optional reference note preview sound */
  tanpuraSecondString: 'Pa' | 'Ma' | 'Ni';
}

export interface FlowTestRecord {
  bestAccuracy: number;
  bestTimeSec: number;
  completedAt: string;
  attempts: number;
}

export interface PracticeTake {
  id: string;
  levelId: string;
  exerciseId: string;
  exerciseTitle: string;
  accuracy: number;
  timeSec: number;
  reps: number;
  completedAt: string;
}

export interface ProgressState {
  version: number;
  updatedAt: string;
  /** Swara IDs practiced at least once individually */
  practicedSwaras: Record<string, number>;
  /** Exercise IDs completed via continuous flow or guided practice */
  completedExercises: Record<string, FlowTestRecord>;
  /** Level IDs unlocked */
  unlockedLevels: string[];
  /** Daily streak info */
  streakDays: number;
  lastPracticeDate: string | null;
  /** Swar Clarity steady hold seconds tracked today */
  steadySecondsToday?: number;
  steadyDate?: string | null;
  /** Total cumulative steady hold seconds across all sessions */
  totalSteadySeconds?: number;
  /** Active practice session seconds tracked today (for the 15-min daily goal ring) */
  practiceSecondsToday?: number;
  practiceDate?: string | null;
  /** Chronological log of completed exercise takes (most recent first) */
  historyTakes?: PracticeTake[];
}

export interface PitchReading {
  frequencyHz: number;
  clarity: number;
  rms: number;
  timestamp: number;
  closestSwara: SwaraSpec | null;
  targetHz: number | null;
  centsOff: number;
}
