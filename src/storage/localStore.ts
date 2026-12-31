import { AppSettings, FlowTestRecord, PracticeTake, ProgressState } from '../core/types';
import { BANSURI_CURRICULUM } from '../instruments/bansuri/curriculum';
import { BANSURI_SONGS } from '../instruments/bansuri/songs';
import { DEFAULT_SCALE_ID } from '../instruments/bansuri/scales';

const PROGRESS_KEY = 'swaravadana.progress.v1';
const SETTINGS_KEY = 'swaravadana.settings.v1';

export const DEFAULT_SETTINGS: AppSettings = {
  instrument: 'bansuri',
  scaleId: DEFAULT_SCALE_ID,
  scriptMode: 'sargam',
  theme: 'serene',
  tolerancePreset: 'beginner',
  holdDurationMs: 280,
  droneEnabled: false,
  droneMode: 'tanpura',
  droneVolume: 0.25,
  tanpuraSecondString: 'Pa',
};

export function createInitialProgress(): ProgressState {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    practicedSwaras: {},
    completedExercises: {},
    unlockedLevels: [BANSURI_CURRICULUM[0].id],
    streakDays: 0,
    lastPracticeDate: null,
    steadySecondsToday: 0,
    steadyDate: null,
    totalSteadySeconds: 0,
    practiceSecondsToday: 0,
    practiceDate: null,
    historyTakes: [],
  };
}

function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function updateStreak(prev: ProgressState): Pick<ProgressState, 'streakDays' | 'lastPracticeDate'> {
  const today = getTodayIsoDate();
  if (prev.lastPracticeDate === today) {
    return { streakDays: Math.max(1, prev.streakDays), lastPracticeDate: today };
  }
  if (!prev.lastPracticeDate) {
    return { streakDays: 1, lastPracticeDate: today };
  }
  const prevDate = new Date(prev.lastPracticeDate + 'T00:00:00Z');
  const todayDate = new Date(today + 'T00:00:00Z');
  const diffDays = Math.round((todayDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 1) {
    return { streakDays: prev.streakDays + 1, lastPracticeDate: today };
  }
  return { streakDays: 1, lastPracticeDate: today };
}

export function loadProgress(): ProgressState {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return createInitialProgress();
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    if (!parsed || typeof parsed !== 'object') return createInitialProgress();
    return {
      version: 1,
      updatedAt: parsed.updatedAt ?? new Date().toISOString(),
      practicedSwaras: parsed.practicedSwaras ?? {},
      completedExercises: parsed.completedExercises ?? {},
      unlockedLevels:
        Array.isArray(parsed.unlockedLevels) && parsed.unlockedLevels.length > 0
          ? parsed.unlockedLevels
          : [BANSURI_CURRICULUM[0].id],
      streakDays: typeof parsed.streakDays === 'number' ? parsed.streakDays : 0,
      lastPracticeDate: parsed.lastPracticeDate ?? null,
      steadySecondsToday:
        typeof parsed.steadySecondsToday === 'number' ? parsed.steadySecondsToday : 0,
      steadyDate: parsed.steadyDate ?? null,
      totalSteadySeconds:
        typeof parsed.totalSteadySeconds === 'number' ? parsed.totalSteadySeconds : 0,
      practiceSecondsToday:
        typeof parsed.practiceSecondsToday === 'number' ? parsed.practiceSecondsToday : 0,
      practiceDate: parsed.practiceDate ?? null,
      historyTakes: Array.isArray(parsed.historyTakes) ? parsed.historyTakes : [],
    };
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(progress: ProgressState): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore quota errors in private browsing
  }
}

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export function recordSwaraPractice(prev: ProgressState, swaraId: string): ProgressState {
  const streak = updateStreak(prev);
  const next: ProgressState = {
    ...prev,
    ...streak,
    updatedAt: new Date().toISOString(),
    practicedSwaras: {
      ...prev.practicedSwaras,
      [swaraId]: (prev.practicedSwaras[swaraId] ?? 0) + 1,
    },
  };
  saveProgress(next);
  return next;
}

export function recordExerciseCompletion(
  prev: ProgressState,
  levelId: string,
  exerciseId: string,
  accuracy: number,
  timeSec: number,
  reps = 1
): { progress: ProgressState; unlockedNewLevelId: string | null } {
  const streak = updateStreak(prev);
  const existing = prev.completedExercises[exerciseId];
  const roundedAcc = Math.round(accuracy);
  const nowIso = new Date().toISOString();
  const record: FlowTestRecord = {
    bestAccuracy: Math.max(existing?.bestAccuracy ?? 0, roundedAcc),
    bestTimeSec: existing ? Math.min(existing.bestTimeSec, timeSec) : timeSec,
    completedAt: nowIso,
    attempts: (existing?.attempts ?? 0) + 1,
  };

  const completedExercises = {
    ...prev.completedExercises,
    [exerciseId]: record,
  };

  const unlockedLevels = new Set(prev.unlockedLevels);
  let unlockedNewLevelId: string | null = null;
  let exerciseTitle = exerciseId;

  const levelIdx = BANSURI_CURRICULUM.findIndex((l) => l.id === levelId);
  if (levelIdx >= 0) {
    const level = BANSURI_CURRICULUM[levelIdx];
    const ex = level.exercises.find((e) => e.id === exerciseId);
    if (ex) exerciseTitle = ex.title;

    const required = level.exercises.filter((e) => e.requiredForUnlock);
    const allRequiredDone =
      required.length > 0 && required.every((e) => Boolean(completedExercises[e.id]));
    const nextLevel = BANSURI_CURRICULUM[levelIdx + 1];
    if (allRequiredDone && nextLevel && !unlockedLevels.has(nextLevel.id)) {
      unlockedLevels.add(nextLevel.id);
      unlockedNewLevelId = nextLevel.id;
    }
  } else if (levelId === 'songs') {
    const song = BANSURI_SONGS.find((s) => s.id === exerciseId);
    if (song) exerciseTitle = song.title;
  }

  const newTake: PracticeTake = {
    id: `${exerciseId}-${Date.now()}`,
    levelId,
    exerciseId,
    exerciseTitle,
    accuracy: roundedAcc,
    timeSec: Number(timeSec.toFixed(1)),
    reps,
    completedAt: nowIso,
  };

  const historyTakes = [newTake, ...(prev.historyTakes ?? [])].slice(0, 100);

  const next: ProgressState = {
    ...prev,
    ...streak,
    updatedAt: nowIso,
    completedExercises,
    unlockedLevels: Array.from(unlockedLevels),
    historyTakes,
  };

  saveProgress(next);
  return { progress: next, unlockedNewLevelId };
}

/** Clean JSON export/import format for future Git or Google Drive backup */
export function exportBackupJson(progress: ProgressState, settings: AppSettings): string {
  return JSON.stringify(
    {
      app: 'SwaraVadana',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      progress,
      settings,
    },
    null,
    2
  );
}

export function importBackupJson(
  rawJson: string
): { progress: ProgressState; settings: AppSettings } | null {
  try {
    const parsed = JSON.parse(rawJson);
    if (parsed?.app !== 'SwaraVadana' || !parsed.progress) return null;
    const progress: ProgressState = {
      ...createInitialProgress(),
      ...parsed.progress,
    };
    const settings: AppSettings = {
      ...DEFAULT_SETTINGS,
      ...(parsed.settings ?? {}),
    };
    saveProgress(progress);
    saveSettings(settings);
    return { progress, settings };
  } catch {
    return null;
  }
}

export function recordSteadySeconds(prev: ProgressState, addSeconds: number): ProgressState {
  const streak = updateStreak(prev);
  const today = getTodayIsoDate();
  const prevToday = prev.steadyDate === today ? (prev.steadySecondsToday ?? 0) : 0;
  const next: ProgressState = {
    ...prev,
    ...streak,
    updatedAt: new Date().toISOString(),
    steadyDate: today,
    steadySecondsToday: Number((prevToday + addSeconds).toFixed(1)),
    totalSteadySeconds: Number(((prev.totalSteadySeconds ?? 0) + addSeconds).toFixed(1)),
  };
  saveProgress(next);
  return next;
}

export function recordPracticeSeconds(prev: ProgressState, addSeconds: number): ProgressState {
  const streak = updateStreak(prev);
  const today = getTodayIsoDate();
  const prevToday = prev.practiceDate === today ? (prev.practiceSecondsToday ?? 0) : 0;
  const next: ProgressState = {
    ...prev,
    ...streak,
    updatedAt: new Date().toISOString(),
    practiceDate: today,
    practiceSecondsToday: prevToday + addSeconds,
  };
  saveProgress(next);
  return next;
}

export function resetProgress(): ProgressState {
  const fresh = createInitialProgress();
  saveProgress(fresh);
  return fresh;
}
