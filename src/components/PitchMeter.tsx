import { Mic, MicOff } from 'lucide-react';
import { formatSwaraLabel, getSwara } from '../core/swara';
import { PitchReading, ScriptMode } from '../core/types';

interface PitchMeterProps {
  listening: boolean;
  reading: PitchReading | null;
  targetSwaraId?: string;
  saHz?: number;
  scriptMode?: ScriptMode;
  toleranceCents: number;
  holdProgress: number; // 0 to 1
  error?: string | null;
  onToggleListen: () => void;
}

export function PitchMeter({
  listening,
  reading,
  targetSwaraId,
  saHz = 523.25,
  scriptMode = 'sargam',
  toleranceCents,
  holdProgress,
  error,
  onToggleListen,
}: PitchMeterProps) {
  const targetSwara = targetSwaraId ? getSwara(targetSwaraId) : null;
  const targetLabel = targetSwaraId ? formatSwaraLabel(targetSwaraId, scriptMode, saHz) : '';
  const heardLabel = reading?.closestSwara
    ? formatSwaraLabel(reading.closestSwara.id, scriptMode, saHz)
    : null;
  const isMatchingTarget =
    Boolean(reading?.closestSwara) &&
    Boolean(targetSwaraId) &&
    reading?.closestSwara?.id === targetSwaraId &&
    Math.abs(reading?.centsOff ?? 999) <= toleranceCents;

  // Clamp needle from -50 to +50 cents for visual gauge
  const clampedCents = Math.max(-50, Math.min(50, reading?.centsOff ?? 0));
  const needlePercent = 50 + clampedCents;
  const bandHalfWidth = Math.min(50, toleranceCents);

  return (
    <div className="rounded-2xl border border-bamboo-300/40 bg-white/95 p-4 shadow-soft">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleListen}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
              listening
                ? 'bg-rose-600 text-white shadow-sm hover:bg-rose-700'
                : 'bg-ink text-cream hover:bg-stone-800'
            }`}
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            {listening ? 'Stop Mic' : 'Start Listening'}
          </button>

          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-stone-400">
                Heard
              </span>
              <span
                className={`font-display text-xl font-semibold ${
                  isMatchingTarget ? 'text-jade-600' : 'text-ink'
                }`}
              >
                {heardLabel ?? (listening ? '—' : 'Off')}
              </span>
              {reading && (
                <span className="font-mono text-xs text-stone-500">
                  {reading.frequencyHz.toFixed(1)} Hz (
                  {reading.centsOff >= 0 ? '+' : ''}
                  {Math.round(reading.centsOff)}¢)
                </span>
              )}
            </div>
            {targetSwara && (
              <p className="text-xs text-stone-500">
                Target: <strong className="text-ink">{targetLabel}</strong> ({targetSwara.fullName}) · Tolerance ±{toleranceCents}¢
              </p>
            )}
          </div>
        </div>

        {/* Status badge */}
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            isMatchingTarget
              ? 'bg-jade-100 text-jade-700'
              : reading
                ? Math.abs(reading.centsOff) <= toleranceCents * 1.6
                  ? 'bg-saffron-100 text-saffron-700'
                  : 'bg-sand text-stone-600'
                : 'bg-sand/70 text-stone-500'
          }`}
        >
          {isMatchingTarget
            ? 'In Tune! Hold…'
            : reading
              ? reading.centsOff < -toleranceCents
                ? 'Slightly Flat (blow firmer)'
                : reading.centsOff > toleranceCents
                  ? 'Slightly Sharp (ease breath)'
                  : reading.closestSwara?.id === targetSwaraId
                    ? 'On Target'
                    : `Playing ${heardLabel ?? ''}`
              : listening
                ? 'Listening for flute tone…'
                : 'Mic paused'}
        </span>
      </div>

      {error && (
        <p className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>
      )}

      {/* Cents gauge */}
      <div className="mt-3">
        <div className="relative h-3 w-full overflow-hidden rounded-full bg-sand">
          {/* Acceptable tolerance band */}
          <div
            className="absolute top-0 h-full bg-jade-500/25"
            style={{
              left: `${50 - bandHalfWidth}%`,
              width: `${bandHalfWidth * 2}%`,
            }}
          />
          {/* Center line */}
          <div className="absolute left-1/2 top-0 h-full w-0.5 -translate-x-1/2 bg-jade-600/60" />

          {/* Moving pitch marker */}
          {reading && (
            <div
              className={`absolute top-1/2 h-4 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-75 ${
                isMatchingTarget ? 'bg-jade-600 shadow' : 'bg-saffron-500'
              }`}
              style={{ left: `${needlePercent}%` }}
            />
          )}
        </div>
        <div className="mt-1 flex justify-between font-mono text-[10px] text-stone-400">
          <span>-50¢ Flat</span>
          <span>0¢ In Tune</span>
          <span>+50¢ Sharp</span>
        </div>
      </div>

      {/* Hold confirmation bar */}
      {targetSwaraId && (
        <div className="mt-2.5">
          <div className="mb-1 flex justify-between text-[11px] font-medium text-stone-500">
            <span>Hold stability</span>
            <span>{Math.round(holdProgress * 100)}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-sand">
            <div
              className={`h-full rounded-full transition-all duration-75 ${
                holdProgress >= 1 ? 'bg-jade-500' : 'bg-saffron-500'
              }`}
              style={{ width: `${Math.min(100, Math.round(holdProgress * 100))}%` }}
            />
          </div>
        </div>
      )}

      <p className="mt-2 text-[10px] text-stone-400">
        Quiet room tip: pause nearby fans/coolers for steady high-note readings (use headphones when Tanpura is on).
      </p>
    </div>
  );
}
