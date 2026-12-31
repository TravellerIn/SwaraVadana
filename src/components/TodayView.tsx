import {
  ArrowRight,
  Award,
  CheckCircle2,
  CircleDot,
  Flame,
  GraduationCap,
  Sparkles,
  Wind,
} from 'lucide-react';
import { LessonLevel, ProgressState } from '../core/types';
import { BANSURI_CURRICULUM } from '../instruments/bansuri/curriculum';

interface TodayViewProps {
  progress: ProgressState;
  steadySecondsToday: number;
  practiceSecondsToday: number;
  scaleLabel: string;
  onContinueLesson: (levelId: string) => void;
  onOpenClarity: () => void;
  onOpenTaal: () => void;
  onOpenTuner: () => void;
}

function formatMinutesSeconds(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function TodayView({
  progress,
  steadySecondsToday,
  practiceSecondsToday,
  scaleLabel,
  onContinueLesson,
  onOpenClarity,
  onOpenTaal,
  onOpenTuner,
}: TodayViewProps) {
  // Find the next unlocked level that isn't fully completed yet
  const nextLevel: LessonLevel =
    BANSURI_CURRICULUM.find((lvl) => {
      const unlocked = progress.unlockedLevels.includes(lvl.id);
      if (!unlocked) return false;
      const required = lvl.exercises.filter((e) => e.requiredForUnlock);
      const done =
        required.length > 0 &&
        required.every((e) => Boolean(progress.completedExercises[e.id]));
      return !done;
    }) ?? BANSURI_CURRICULUM[BANSURI_CURRICULUM.length - 1];

  const completedExercisesCount = Object.keys(progress.completedExercises).length;
  const totalExercisesCount = BANSURI_CURRICULUM.reduce((sum, l) => sum + l.exercises.length, 0);
  const overallPct = Math.round((completedExercisesCount / totalExercisesCount) * 100);

  // Daily habit checklist
  const warmupDone = steadySecondsToday >= 30;
  const practiceDone =
    progress.lastPracticeDate === new Date().toISOString().slice(0, 10) &&
    completedExercisesCount > 0;
  const stepsDoneCount = (warmupDone ? 1 : 0) + (practiceDone ? 1 : 0);

  // Real 15-minute daily practice goal ring (900 seconds)
  const dailyGoalSeconds = 15 * 60;
  const dailyGoalPct = Math.min(100, Math.round((practiceSecondsToday / dailyGoalSeconds) * 100));
  const minsLeft = Math.max(0, Math.ceil((dailyGoalSeconds - practiceSecondsToday) / 60));

  // Ring geometry
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - dailyGoalPct / 100);

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  })();

  const badges = [
    {
      label: 'First Breath',
      unlocked: Object.keys(progress.practicedSwaras).length > 0 || (progress.totalSteadySeconds ?? 0) >= 3,
    },
    {
      label: 'Steady Hand',
      unlocked: (progress.totalSteadySeconds ?? 0) >= 30,
    },
    {
      label: 'Flow Starter',
      unlocked: completedExercisesCount > 0,
    },
    {
      label: 'Raga Voyager',
      unlocked: progress.unlockedLevels.includes('level-4-bhupali'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Daily Riyaz Banner */}
      <div className="today-hero-card animate-fade-in grid grid-cols-1 gap-5 rounded-3xl border border-teal-200/70 bg-gradient-to-br from-teal-50/90 via-white to-sky-50/90 p-6 shadow-[0_18px_50px_-20px_rgba(13,148,136,0.2)] md:grid-cols-[1fr_auto] md:items-center sm:p-7">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-teal-100 to-sky-100 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-teal-800 ring-1 ring-teal-300/60">
            <Flame className="h-3.5 w-3.5 text-teal-600" />
            Today&apos;s Riyaz · {progress.streakDays} day streak
          </span>
          <h2 className="mt-2 font-display text-3xl font-semibold text-slate-900">
            {greeting} — ready for a calm session?
          </h2>
          <p className="mt-1.5 max-w-xl text-sm text-slate-600">
            Tuned to <strong className="text-teal-800">{scaleLabel}</strong>. A short 10-minute daily habit beats one long
            weekend session — warm up your breath, take one step on your path, and unwind with
            Taal.
          </p>

          <div className="mt-5 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onContinueLesson(nextLevel.id)}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-teal-600 to-cyan-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:from-teal-700 hover:to-cyan-700"
            >
              Continue: {nextLevel.title}
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onOpenClarity}
              className="inline-flex items-center gap-2 rounded-full border border-sky-300 bg-sky-50/90 px-4 py-2.5 text-sm font-semibold text-sky-800 transition hover:bg-sky-100"
            >
              <Sparkles className="h-4 w-4 text-sky-600" />
              Long-Note Warm-Up
            </button>
          </div>
        </div>

        {/* Daily Goal Ring */}
        <div className="flex flex-col items-center justify-center rounded-2xl border border-sand bg-cream/70 px-6 py-4">
          <div className="relative h-32 w-32">
            <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke="var(--ring-track)"
                strokeWidth="10"
              />
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke={dailyGoalPct >= 100 ? '#10B981' : 'var(--accent)'}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-300"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-2xl font-semibold text-ink">
                {formatMinutesSeconds(practiceSecondsToday)}
              </span>
              <span className="text-[10px] font-medium text-stone-500">of 15 min</span>
            </div>
          </div>
          <span className="mt-2 font-mono text-[11px] text-stone-500">
            {minsLeft === 0 ? 'Goal met! 🎉' : `${minsLeft}m to go · ${stepsDoneCount}/2 core`}
          </span>
        </div>
      </div>

      {/* 3-Step Daily Habit Flow */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <button
          type="button"
          onClick={onOpenClarity}
          className="group flex flex-col rounded-3xl border border-stone-200/70 bg-white/90 p-5 text-left shadow-soft transition-all hover:-translate-y-0.5 hover:border-saffron-400 hover:shadow-card"
        >
          <div className="flex items-center justify-between">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-cyan-500 text-white shadow-sm">
              <Wind className="h-5 w-5" />
            </div>
            {warmupDone ? (
              <CheckCircle2 className="h-5 w-5 text-jade-600" />
            ) : (
              <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                Step 1
              </span>
            )}
          </div>
          <h3 className="mt-3 font-display text-lg font-semibold text-ink">
            Start with Long Notes
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-stone-600">
            Hold steady notes in Swar Clarity for 2–3 minutes to center your breath and tone.
          </p>
          <span className="mt-auto pt-3 text-xs font-semibold text-saffron-700">
            {Math.round(steadySecondsToday)}s / 30s warm-up →
          </span>
        </button>

        <button
          type="button"
          onClick={() => onContinueLesson(nextLevel.id)}
          className="group flex flex-col rounded-3xl border border-stone-200/70 bg-white/90 p-5 text-left shadow-soft transition-all hover:-translate-y-0.5 hover:border-saffron-400 hover:shadow-card"
        >
          <div className="flex items-center justify-between">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-cyan-600 text-white shadow-sm">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
              Step 2
            </span>
          </div>
          <h3 className="mt-3 font-display text-lg font-semibold text-ink">
            {nextLevel.title}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-stone-600">{nextLevel.subtitle}</p>
          <span className="mt-auto pt-3 text-xs font-semibold text-ink">
            Level {nextLevel.number} · {nextLevel.exercises.length} exercises →
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenTaal}
          className="group flex flex-col rounded-3xl border border-stone-200/70 bg-white/90 p-5 text-left shadow-soft transition-all hover:-translate-y-0.5 hover:border-saffron-400 hover:shadow-card"
        >
          <div className="flex items-center justify-between">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm">
              <CircleDot className="h-5 w-5" />
            </div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
              Step 3
            </span>
          </div>
          <h3 className="mt-3 font-display text-lg font-semibold text-ink">
            Play with Taal &amp; Drone
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-stone-600">
            Lock in rhythm with Teentaal, Jhaptaal, or a single-note Surpeti drone.
          </p>
          <span className="mt-auto pt-3 text-xs font-semibold text-jade-700">
            Open Taal Studio →
          </span>
        </button>
      </div>

      {/* Progress & Quick Tuner Strip */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-sand bg-white/90 p-5 shadow-soft">
          <div className="flex items-center justify-between text-xs font-semibold text-stone-500">
            <span className="uppercase tracking-wider">Overall Path Progress</span>
            <span className="font-mono text-ink">
              {completedExercisesCount}/{totalExercisesCount} ({overallPct}%)
            </span>
          </div>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-sand">
            <div
              className="h-full rounded-full bg-saffron-500 transition-all duration-300"
              style={{ width: `${overallPct}%` }}
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {badges.map((b) => (
              <span
                key={b.label}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  b.unlocked ? 'bg-jade-100 text-jade-700' : 'bg-sand/70 text-stone-400'
                }`}
              >
                <Award className="h-3 w-3" />
                {b.label}
              </span>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-sand bg-cream/80 p-5 shadow-soft">
          <div>
            <h3 className="font-display text-lg font-semibold text-ink">Quick Tuning Check</h3>
            <p className="mt-1 text-xs leading-relaxed text-stone-600">
              Unsure about your flute&apos;s pitch today? Open the Tuner to auto-detect your base
              scale or lock your neutral Sa angle in 5 seconds.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenTuner}
            className="mt-4 inline-flex w-fit items-center gap-1.5 rounded-full border border-bamboo-300/60 bg-white px-4 py-2 text-xs font-semibold text-ink transition hover:border-saffron-400 hover:bg-saffron-50"
          >
            Open Tuner <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
