import {
  ArrowRight,
  Award,
  CheckCircle2,
  CircleDot,
  Flame,
  Gauge,
  GraduationCap,
  Music,
  Music2,
  Sparkles,
  Trophy,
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

  const warmupDone = steadySecondsToday >= 30;
  const dailyGoalSeconds = 15 * 60;
  const dailyGoalPct = Math.min(100, Math.round((practiceSecondsToday / dailyGoalSeconds) * 100));
  const minsLeft = Math.max(0, Math.ceil((dailyGoalSeconds - practiceSecondsToday) / 60));

  const radius = 50;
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
      unlocked:
        Object.keys(progress.practicedSwaras).length > 0 ||
        (progress.totalSteadySeconds ?? 0) >= 3,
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

  const eqHeights = [18, 34, 24, 42, 28, 38, 20, 32, 16];

  return (
    <div className="animate-fade-in space-y-5">
      {/* Catchy Studio Hero */}
      <div className="today-hero-card relative overflow-hidden rounded-[2rem] border border-teal-200/70 bg-gradient-to-br from-teal-50/90 via-white to-sky-50/90 p-6 shadow-[0_20px_60px_-24px_rgba(13,148,136,0.28)] sm:p-8">
        <div className="relative z-10 grid grid-cols-1 gap-6 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-600 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow-sm">
                <Flame className="h-3.5 w-3.5" />
                {progress.streakDays} day streak
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-sky-100/90 px-3 py-1 text-[11px] font-bold text-sky-800">
                <Music className="h-3 w-3" /> {scaleLabel}
              </span>
            </div>

            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              {greeting}. Let&apos;s play.
            </h2>

            {/* Subtle animated equalizer vibe */}
            <div className="mt-3 flex items-end gap-1" aria-hidden="true">
              {eqHeights.map((h, i) => (
                <span
                  key={i}
                  className="eq-bar w-1.5 rounded-full bg-gradient-to-t from-teal-500 to-sky-400"
                  style={{
                    height: `${h}px`,
                    animationDelay: `${i * 0.12}s`,
                  }}
                />
              ))}
              <span className="ml-2 pb-1 text-xs font-semibold text-teal-700">
                Next: Level {nextLevel.number} · {nextLevel.title}
              </span>
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => onContinueLesson(nextLevel.id)}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-teal-600 to-cyan-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-teal-600/25 transition-all hover:-translate-y-0.5 hover:from-teal-500 hover:to-cyan-500"
              >
                Continue Playing
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onOpenClarity}
                className="inline-flex items-center gap-2 rounded-2xl border border-sky-300/80 bg-white/90 px-5 py-3 text-sm font-bold text-sky-800 shadow-sm transition-all hover:-translate-y-0.5 hover:bg-sky-50"
              >
                <Sparkles className="h-4 w-4 text-sky-500" />
                Swar Clarity
              </button>
            </div>
          </div>

          {/* Sleek Daily Goal Ring */}
          <div className="flex flex-col items-center justify-center rounded-3xl border border-teal-200/50 bg-white/75 px-7 py-5 shadow-sm backdrop-blur-sm">
            <div className="relative h-28 w-28">
              <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="var(--ring-track)"
                  strokeWidth="10"
                />
                <circle
                  cx="60"
                  cy="60"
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
                <span className="text-2xl font-extrabold tracking-tight text-slate-900">
                  {formatMinutesSeconds(practiceSecondsToday)}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  of 15m
                </span>
              </div>
            </div>
            <span className="mt-2 text-xs font-bold text-teal-700">
              {minsLeft === 0 ? 'Daily goal hit!' : `${minsLeft}m left today`}
            </span>
          </div>
        </div>
      </div>

      {/* Punchy Quick-Stats Bento Ribbon */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-stone-200/70 bg-white/90 p-4 shadow-sm">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Path Cleared
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-extrabold text-slate-900">{overallPct}%</span>
            <span className="text-xs font-semibold text-teal-600">
              {completedExercisesCount}/{totalExercisesCount}
            </span>
          </div>
        </div>
        <div className="rounded-2xl border border-stone-200/70 bg-white/90 p-4 shadow-sm">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Steady Hold
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-extrabold text-slate-900">
              {Math.round(steadySecondsToday)}s
            </span>
            <span className="text-xs font-semibold text-sky-600">today</span>
          </div>
        </div>
        <div className="rounded-2xl border border-stone-200/70 bg-white/90 p-4 shadow-sm">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Unlocked
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-extrabold text-slate-900">
              {progress.unlockedLevels.length}
            </span>
            <span className="text-xs font-semibold text-indigo-600">
              of {BANSURI_CURRICULUM.length}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            document
              .getElementById('milestones-section')
              ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }}
          className="rounded-2xl border border-stone-200/70 bg-white/90 p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md"
          title="View your badges and milestones"
        >
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Badges
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-extrabold text-slate-900">
              {badges.filter((b) => b.unlocked).length}
            </span>
            <span className="text-xs font-semibold text-emerald-600">view →</span>
          </div>
        </button>
      </div>

      {/* Modern Feature Bento Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={onOpenClarity}
          className="group flex flex-col rounded-3xl border border-stone-200/70 bg-white/90 p-5 text-left shadow-sm transition-all hover:-translate-y-1 hover:border-sky-400 hover:shadow-lg"
        >
          <div className="flex items-center justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-cyan-500 text-white shadow-md shadow-sky-400/30">
              <Wind className="h-5 w-5" />
            </div>
            {warmupDone && <CheckCircle2 className="h-5 w-5 text-emerald-500" />}
          </div>
          <h3 className="mt-4 text-base font-extrabold text-slate-900">Long Notes</h3>
          <p className="mt-0.5 text-xs font-medium text-slate-500">
            10 Thaats · steady hold ring
          </p>
        </button>

        <button
          type="button"
          onClick={() => onContinueLesson(nextLevel.id)}
          className="group flex flex-col rounded-3xl border border-stone-200/70 bg-white/90 p-5 text-left shadow-sm transition-all hover:-translate-y-1 hover:border-teal-400 hover:shadow-lg"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-500 text-white shadow-md shadow-teal-500/30">
            <GraduationCap className="h-5 w-5" />
          </div>
          <h3 className="mt-4 text-base font-extrabold text-slate-900">Next Step</h3>
          <p className="mt-0.5 truncate text-xs font-medium text-slate-500">{nextLevel.title}</p>
        </button>

        <button
          type="button"
          onClick={onOpenTaal}
          className="group flex flex-col rounded-3xl border border-stone-200/70 bg-white/90 p-5 text-left shadow-sm transition-all hover:-translate-y-1 hover:border-indigo-400 hover:shadow-lg"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-md shadow-indigo-500/30">
            <CircleDot className="h-5 w-5" />
          </div>
          <h3 className="mt-4 text-base font-extrabold text-slate-900">Taal &amp; Drone</h3>
          <p className="mt-0.5 text-xs font-medium text-slate-500">
            Beat wheel · Surpeti
          </p>
        </button>

        <button
          type="button"
          onClick={onOpenTuner}
          className="group flex flex-col rounded-3xl border border-stone-200/70 bg-white/90 p-5 text-left shadow-sm transition-all hover:-translate-y-1 hover:border-cyan-400 hover:shadow-lg"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-500 text-white shadow-md shadow-cyan-500/30">
            <Gauge className="h-5 w-5" />
          </div>
          <h3 className="mt-4 text-base font-extrabold text-slate-900">Auto Tuner</h3>
          <p className="mt-0.5 text-xs font-medium text-slate-500">
            Detect flute scale fast
          </p>
        </button>
      </div>

      {/* Achievements & Progress Strip */}
      <div
        id="milestones-section"
        className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-stone-200/70 bg-white/90 p-5 shadow-sm"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-sm">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-extrabold text-slate-900">Your Milestones</div>
            <div className="text-xs font-medium text-slate-500">
              {badges.filter((b) => b.unlocked).length} of {badges.length} unlocked
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {badges.map((b) => (
            <span
              key={b.label}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
                b.unlocked
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-sand/80 text-slate-400'
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              {b.label}
            </span>
          ))}
        </div>
      </div>

      {/* Subtle footer note */}
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 pb-2 text-xs font-medium text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <Music2 className="h-3.5 w-3.5" />
          Try the Songs tab with Scrolling Note Roll
        </span>
        <span>·</span>
        <span>v0.1.0 · Native mobile app is WIP (installable as PWA)</span>
      </div>
    </div>
  );
}
