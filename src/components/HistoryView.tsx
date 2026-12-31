import { Calendar, CheckCircle2, Clock, History, Repeat, Target } from 'lucide-react';
import { ProgressState } from '../core/types';
import { getLevelById } from '../instruments/bansuri/curriculum';

interface HistoryViewProps {
  progress: ProgressState;
}

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return m > 0 ? `${m}m ${rem}s` : `${rem}s`;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function HistoryView({ progress }: HistoryViewProps) {
  const takes = progress.historyTakes ?? [];
  const totalTakes = takes.length;
  const avgAccuracy =
    totalTakes > 0
      ? Math.round(takes.reduce((sum, t) => sum + t.accuracy, 0) / totalTakes)
      : null;

  const weekAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const takesThisWeek = takes.filter((t) => new Date(t.completedAt).getTime() >= weekAgoMs);
  const totalTakeSeconds = takes.reduce((sum, t) => sum + t.timeSec, 0);

  return (
    <div className="space-y-6">
      {/* Header & Summary Stats */}
      <div className="rounded-3xl border border-bamboo-300/40 bg-white/95 p-6 shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sand px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-bamboo-700">
              <History className="h-3.5 w-3.5" /> Local Practice Log
            </span>
            <h2 className="mt-2 font-display text-2xl font-semibold text-ink sm:text-3xl">
              Your Practice History
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Every completed flow test, alankar, and raga take is saved right in your browser.
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-sand bg-cream/70 p-4">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
              <Target className="h-3.5 w-3.5 text-saffron-600" /> Avg Accuracy
            </div>
            <div className="mt-1 font-display text-2xl font-semibold text-ink">
              {avgAccuracy !== null ? `${avgAccuracy}%` : '—'}
            </div>
          </div>

          <div className="rounded-2xl border border-sand bg-cream/70 p-4">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
              <CheckCircle2 className="h-3.5 w-3.5 text-jade-600" /> Takes Logged
            </div>
            <div className="mt-1 font-display text-2xl font-semibold text-ink">{totalTakes}</div>
          </div>

          <div className="rounded-2xl border border-sand bg-cream/70 p-4">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
              <Calendar className="h-3.5 w-3.5 text-bamboo-700" /> This Week
            </div>
            <div className="mt-1 font-display text-2xl font-semibold text-ink">
              {takesThisWeek.length}
            </div>
          </div>

          <div className="rounded-2xl border border-sand bg-cream/70 p-4">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-stone-500">
              <Clock className="h-3.5 w-3.5 text-saffron-600" /> Recorded Time
            </div>
            <div className="mt-1 font-display text-2xl font-semibold text-ink">
              {formatDuration(totalTakeSeconds)}
            </div>
          </div>
        </div>
      </div>

      {/* Takes Log */}
      <div className="rounded-3xl border border-bamboo-300/40 bg-white/95 p-6 shadow-soft">
        <h3 className="font-display text-lg font-semibold text-ink">Recent Takes</h3>
        {takes.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-bamboo-300/60 bg-cream/60 p-8 text-center">
            <p className="text-sm font-medium text-stone-600">No takes recorded yet</p>
            <p className="mt-1 text-xs text-stone-400">
              Complete any continuous flow test in Path to see your first take here!
            </p>
          </div>
        ) : (
          <div className="mt-4 divide-y divide-sand">
            {takes.map((take) => {
              const lvl = getLevelById(take.levelId);
              return (
                <div
                  key={take.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                >
                  <div>
                    <div className="text-sm font-semibold text-ink">{take.exerciseTitle}</div>
                    <div className="mt-0.5 text-xs text-stone-500">
                      {lvl ? lvl.title : take.levelId} · {formatDate(take.completedAt)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    {take.reps > 1 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sand px-2.5 py-1 text-bamboo-700">
                        <Repeat className="h-3 w-3" /> {take.reps}×
                      </span>
                    )}
                    <span className="rounded-full bg-cream px-2.5 py-1 font-mono text-stone-600">
                      {take.timeSec.toFixed(1)}s
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-1 font-mono ${
                        take.accuracy >= 90
                          ? 'bg-jade-100 text-jade-700'
                          : 'bg-saffron-100 text-saffron-700'
                      }`}
                    >
                      {take.accuracy}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
