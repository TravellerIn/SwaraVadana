import { useState } from 'react';
import { CheckCircle2, Music2 } from 'lucide-react';
import { formatSwaraSequence } from '../core/swara';
import { PitchReading, ProgressState, ScriptMode } from '../core/types';
import { BANSURI_SONGS } from '../instruments/bansuri/songs';
import { ContinuousFlowRunner } from './ContinuousFlowRunner';

interface SongsViewProps {
  saHz: number;
  scriptMode: ScriptMode;
  toleranceCents: number;
  holdDurationMs: number;
  listening: boolean;
  reading: PitchReading | null;
  micError: string | null;
  progress: ProgressState;
  onToggleListen: () => void;
  onCompleteSong: (songId: string, accuracy: number, elapsedSec: number, reps: number) => void;
}

export function SongsView({
  saHz,
  scriptMode,
  toleranceCents,
  holdDurationMs,
  listening,
  reading,
  micError,
  progress,
  onToggleListen,
  onCompleteSong,
}: SongsViewProps) {
  const [selectedSongId, setSelectedSongId] = useState(BANSURI_SONGS[0].id);
  const [filter, setFilter] = useState<'all' | 'devotional' | 'patriotic' | 'classic'>('all');

  const filtered = filter === 'all' ? BANSURI_SONGS : BANSURI_SONGS.filter((s) => s.category === filter);
  const activeSong = BANSURI_SONGS.find((s) => s.id === selectedSongId) ?? BANSURI_SONGS[0];

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-bamboo-300/40 bg-white/95 p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-saffron-100 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-saffron-700">
              <Music2 className="h-3.5 w-3.5" /> Light Music &amp; Melodies
            </span>
            <h2 className="mt-2 font-display text-2xl font-semibold text-ink sm:text-3xl">
              Songs Library
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Play familiar melodies using the Scrolling Note Roll, slow tempo guide, and live mic
              checking.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['all', 'devotional', 'patriotic', 'classic'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`rounded-full px-3 py-1 text-xs font-semibold capitalize transition ${
                  filter === cat
                    ? 'bg-ink text-cream'
                    : 'bg-sand text-stone-600 hover:bg-bamboo-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((song) => {
            const active = song.id === activeSong.id;
            const record = progress.completedExercises[song.id];
            return (
              <button
                key={song.id}
                type="button"
                onClick={() => setSelectedSongId(song.id)}
                className={`rounded-2xl border p-3.5 text-left transition ${
                  active
                    ? 'border-saffron-500 bg-saffron-50 shadow-sm'
                    : 'border-sand bg-cream/60 hover:border-bamboo-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-ink">{song.title}</span>
                  {record && <CheckCircle2 className="h-4 w-4 shrink-0 text-jade-600" />}
                </div>
                <div className="mt-1 flex items-center gap-2 text-[11px] text-stone-500">
                  <span>{song.difficulty}</span>
                  <span>·</span>
                  <span>{song.tempoLabel}</span>
                </div>
                <p className="mt-1 truncate font-display text-xs text-bamboo-700/80">
                  {formatSwaraSequence(song.sequence.slice(0, 7), scriptMode, saHz)}…
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-3xl border border-bamboo-300/40 bg-white/95 p-5 shadow-soft">
        <ContinuousFlowRunner
          exercise={activeSong}
          saHz={saHz}
          scriptMode={scriptMode}
          toleranceCents={toleranceCents}
          holdDurationMs={holdDurationMs}
          listening={listening}
          reading={reading}
          micError={micError}
          onToggleListen={onToggleListen}
          onComplete={(acc, sec, reps) => onCompleteSong(activeSong.id, acc, sec, reps)}
          completedBestAccuracy={progress.completedExercises[activeSong.id]?.bestAccuracy}
        />
      </div>
    </div>
  );
}
