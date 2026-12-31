import { Mic } from 'lucide-react';
import { formatSwaraLabel, getSwara } from '../core/swara';
import { ScriptMode } from '../core/types';

interface NoteRollViewProps {
  sequence: string[];
  phraseBreaks?: number[];
  currentIndex: number;
  completedIndices: number[];
  soundIndex: number | null;
  saHz: number;
  scriptMode: ScriptMode;
  listening: boolean;
  inTuneNow: boolean;
  onSelectNote: (index: number) => void;
}

export function NoteRollView({
  sequence,
  phraseBreaks = [],
  currentIndex,
  completedIndices,
  soundIndex,
  saHz,
  scriptMode,
  listening,
  inTuneNow,
  onSelectNote,
}: NoteRollViewProps) {
  // Unique pitch rows ordered high-to-low (highest swara at the top, lowest at the bottom)
  const uniqueRows = Array.from(new Set(sequence)).sort(
    (a, b) => getSwara(b).semitonesFromSa - getSwara(a).semitonesFromSa
  );

  const rowHeight = Math.max(30, Math.min(44, Math.floor(260 / Math.max(1, uniqueRows.length))));
  const totalHeight = uniqueRows.length * rowHeight + 24;

  // Horizontal spacing of note bars relative to the golden playhead
  const slotWidth = 112;
  const barWidth = 96;
  const playheadPct = 24; // Playhead sits cleanly near the left quarter

  // Anchor the golden playhead to whichever note is currently playing (Play Along) or expected (Mic)
  const focusIndex = soundIndex !== null ? soundIndex : currentIndex;
  const activeSwaraId = sequence[focusIndex];
  const activeLabel = activeSwaraId ? formatSwaraLabel(activeSwaraId, scriptMode, saHz) : '';

  return (
    <div className="rounded-3xl border border-bamboo-300/40 bg-[#FBF6EE] p-4 shadow-soft">
      {/* Top Focus Header: status pills + progress dots + Play [Swara] badge */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
              inTuneNow
                ? 'bg-jade-100 text-jade-700'
                : 'bg-sand text-stone-500'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                inTuneNow ? 'bg-jade-500' : 'bg-stone-400'
              }`}
            />
            {inTuneNow ? 'In Tune' : 'Ready'}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
              listening ? 'bg-saffron-100 text-saffron-700' : 'bg-sand/70 text-stone-400'
            }`}
          >
            <Mic className="h-3 w-3" />
            {listening ? 'Listening' : 'Mic Off'}
          </span>
        </div>

        {/* Progress dots */}
        <div className="flex max-w-[340px] flex-wrap items-center gap-1">
          {sequence.map((_, idx) => {
            const done = completedIndices.includes(idx);
            const isCurr = idx === focusIndex;
            return (
              <span
                key={idx}
                className={`h-1.5 w-1.5 rounded-full transition-all ${
                  done
                    ? 'bg-jade-500'
                    : isCurr
                      ? 'scale-125 bg-saffron-500'
                      : 'bg-bamboo-300/50'
                }`}
              />
            );
          })}
        </div>

        {activeSwaraId && (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-saffron-500 to-amber-500 px-3.5 py-1 text-xs font-semibold text-white shadow-sm">
            <span>Play {activeLabel}</span>
          </div>
        )}
      </div>

      {/* Main Scrolling Piano-Roll Lane */}
      <div
        className="relative overflow-hidden rounded-2xl border border-bamboo-300/30 bg-[#FAF4E9]"
        style={{ height: `${totalHeight}px` }}
      >
        {/* Horizontal pitch row grid + left labels */}
        {uniqueRows.map((swaraId, rIdx) => {
          const y = rIdx * rowHeight + 12;
          const isTargetRow = swaraId === activeSwaraId;
          return (
            <div
              key={swaraId}
              className="absolute left-0 right-0 flex items-center border-b border-bamboo-300/20"
              style={{ top: `${y}px`, height: `${rowHeight}px` }}
            >
              <span
                className={`z-20 w-12 shrink-0 pl-3 text-[11px] font-semibold ${
                  isTargetRow ? 'text-saffron-700' : 'text-stone-400'
                }`}
              >
                {formatSwaraLabel(swaraId, scriptMode, saHz)}
              </span>
            </div>
          );
        })}

        {/* Vertical golden playhead line */}
        <div
          className="pointer-events-none absolute bottom-0 top-0 z-20 w-0.5 bg-gradient-to-b from-saffron-300 via-saffron-500 to-saffron-300"
          style={{ left: `${playheadPct}%` }}
        />

        {/* Scrolling Note Bars */}
        <div className="absolute inset-0">
          {sequence.map((swaraId, idx) => {
            const rowIdx = uniqueRows.indexOf(swaraId);
            if (rowIdx < 0) return null;
            const y = rowIdx * rowHeight + 12 + (rowHeight - 24) / 2;
            const isDone = completedIndices.includes(idx);
            const isCurr = idx === focusIndex;
            const isSounding = soundIndex === idx;
            const delta = idx - focusIndex;

            // Hide bars far off screen for smooth rendering
            if (delta < -3 || delta > 8) return null;

            const isPhraseEnd = phraseBreaks.includes(idx);

            return (
              <div key={`${swaraId}-${idx}`}>
                <button
                  type="button"
                  onClick={() => onSelectNote(idx)}
                  style={{
                    top: `${y}px`,
                    left: `calc(${playheadPct}% + ${delta * slotWidth - barWidth * 0.5}px)`,
                    width: `${barWidth}px`,
                    height: '24px',
                  }}
                  className={`absolute z-10 flex items-center justify-center rounded-full border text-xs font-semibold transition-all duration-300 ease-out ${
                    isSounding
                      ? 'scale-105 border-ink bg-ink text-cream shadow-md'
                      : isDone
                        ? 'border-jade-500/40 bg-jade-100/90 text-jade-800'
                        : isCurr
                          ? 'border-saffron-500 bg-gradient-to-r from-amber-400 to-saffron-500 text-white shadow-md ring-2 ring-saffron-200/80'
                          : 'border-saffron-300/60 bg-saffron-100/70 text-saffron-800/80 hover:border-saffron-400 hover:bg-saffron-100'
                  }`}
                  title={`Jump to ${formatSwaraLabel(swaraId, scriptMode, saHz)}`}
                >
                  {isDone ? '✓ ' : ''}
                  {formatSwaraLabel(swaraId, scriptMode, saHz)}
                </button>
                {isPhraseEnd && (
                  <div
                    className="pointer-events-none absolute bottom-3 top-3 z-0 border-r border-dashed border-teal-400/50"
                    style={{
                      left: `calc(${playheadPct}% + ${delta * slotWidth + barWidth * 0.5 + 8}px)`,
                    }}
                    title="Breath pause"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Calm Wait-For-You Caption */}
      <p className="mt-2.5 text-center text-[11px] font-medium text-stone-500">
        Play along with the flow — if you pause or slip, the playhead waits gently for you.
      </p>
    </div>
  );
}
