import { useEffect, useRef, useState } from 'react';
import { Award, CheckCircle2, Mic, MicOff, RotateCcw } from 'lucide-react';
import { tanpura } from '../audio/tanpura';
import { formatSwaraLabel, getSwara, getSwaraFrequency } from '../core/swara';
import { PitchReading, ScriptMode } from '../core/types';
import { SWAR_CLARITY_MODES } from '../instruments/bansuri/thaats';
import { BansuriDiagram } from './BansuriDiagram';

interface SwarClarityViewProps {
  saHz: number;
  scriptMode: ScriptMode;
  toleranceCents: number;
  listening: boolean;
  reading: PitchReading | null;
  micError: string | null;
  steadySecondsToday: number;
  onToggleListen: () => void;
  onAddSteadySeconds: (sec: number) => void;
}

export function SwarClarityView({
  saHz,
  scriptMode,
  toleranceCents,
  listening,
  reading,
  micError,
  steadySecondsToday,
  onToggleListen,
  onAddSteadySeconds,
}: SwarClarityViewProps) {
  const [selectedModeId, setSelectedModeId] = useState(SWAR_CLARITY_MODES[0].id);
  const [holdGoalSec, setHoldGoalSec] = useState<number>(3);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [completedIndices, setCompletedIndices] = useState<number[]>([]);
  const [holdProgress, setHoldProgress] = useState(0);
  const [setComplete, setSetComplete] = useState(false);

  const holdAccumRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);
  const cooldownRef = useRef(0);
  const creditBufferRef = useRef(0);

  const mode = SWAR_CLARITY_MODES.find((m) => m.id === selectedModeId) ?? SWAR_CLARITY_MODES[0];
  const targetSwaraId = setComplete ? undefined : mode.swaras[currentIndex];
  const targetSwara = targetSwaraId ? getSwara(targetSwaraId) : null;
  const targetHz = targetSwaraId ? getSwaraFrequency(targetSwaraId, saHz) : null;

  useEffect(() => {
    setCurrentIndex(0);
    setCompletedIndices([]);
    setHoldProgress(0);
    setSetComplete(false);
    holdAccumRef.current = 0;
    lastFrameRef.current = null;
    cooldownRef.current = 0;
  }, [selectedModeId, holdGoalSec]);

  useEffect(() => {
    if (setComplete || !listening || !targetSwaraId || tanpura.isReferencePlaying()) {
      lastFrameRef.current = null;
      return;
    }

    const now = performance.now();
    if (now < cooldownRef.current) {
      lastFrameRef.current = now;
      return;
    }

    const dtMs = lastFrameRef.current ? Math.min(120, now - lastFrameRef.current) : 16;
    lastFrameRef.current = now;

    const isMatch =
      reading?.closestSwara?.id === targetSwaraId &&
      Math.abs(reading?.centsOff ?? 999) <= toleranceCents;

    if (isMatch) {
      holdAccumRef.current += dtMs;
      creditBufferRef.current += dtMs / 1000;
      if (creditBufferRef.current >= 0.5) {
        onAddSteadySeconds(creditBufferRef.current);
        creditBufferRef.current = 0;
      }

      const goalMs = holdGoalSec * 1000;
      const pct = Math.min(1, holdAccumRef.current / goalMs);
      setHoldProgress(pct);

      if (holdAccumRef.current >= goalMs) {
        if (creditBufferRef.current > 0) {
          onAddSteadySeconds(creditBufferRef.current);
          creditBufferRef.current = 0;
        }
        holdAccumRef.current = 0;
        setHoldProgress(0);
        cooldownRef.current = now + 400;

        setCompletedIndices((prev) =>
          prev.includes(currentIndex) ? prev : [...prev, currentIndex]
        );

        if (currentIndex + 1 >= mode.swaras.length) {
          setSetComplete(true);
        } else {
          setCurrentIndex(currentIndex + 1);
        }
      }
    } else {
      holdAccumRef.current = Math.max(0, holdAccumRef.current - dtMs * 0.35);
      setHoldProgress(Math.min(1, holdAccumRef.current / (holdGoalSec * 1000)));
    }
  }, [
    reading,
    listening,
    setComplete,
    targetSwaraId,
    toleranceCents,
    holdGoalSec,
    currentIndex,
    mode.swaras.length,
    onAddSteadySeconds,
  ]);

  const dailyGoalSec = 180;
  const dailyPct = Math.min(100, Math.round((steadySecondsToday / dailyGoalSec) * 100));

  // Circular SVG ring math
  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - holdProgress);

  const inTuneNow =
    Boolean(reading?.closestSwara) &&
    reading?.closestSwara?.id === targetSwaraId &&
    Math.abs(reading?.centsOff ?? 999) <= toleranceCents;

  const absCents = Math.abs(reading?.centsOff ?? 999);
  const clampedCents = Math.max(-50, Math.min(50, reading?.centsOff ?? 0));
  const needlePct = 50 + clampedCents;

  const coachingLabel = !listening
    ? 'Mic paused'
    : !reading
      ? 'Play a long note and hold it'
      : reading.closestSwara?.id !== targetSwaraId
        ? `Heard ${formatSwaraLabel(reading.closestSwara!.id, scriptMode, saHz)} — aim for ${targetSwaraId ? formatSwaraLabel(targetSwaraId, scriptMode, saHz) : ''}`
        : absCents <= Math.max(8, toleranceCents * 0.45)
          ? 'Spot on — keep it steady!'
          : absCents <= toleranceCents
            ? 'In tune — hold!'
            : absCents <= toleranceCents * 1.6
              ? 'Steady it — nearly there'
              : absCents >= 35
                ? 'Nearly the next swara'
                : 'Needs adjustment';

  return (
    <div className="space-y-5">
      {/* Top Mode & Daily Goal Card */}
      <div className="rounded-3xl border border-bamboo-300/40 bg-white/95 p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="rounded-full bg-saffron-100 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-saffron-700">
              Long-Note Breath Trainer
            </span>
            <h2 className="mt-2 font-display text-2xl font-semibold text-ink sm:text-3xl">
              Swar Clarity
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Hold each swara steady inside <strong>±{toleranceCents}¢</strong> to fill the ring.
              Practice <span className="font-medium text-ink">Sa → Sa&apos;</span>,{' '}
              <span className="font-medium text-ink">Pa → Pa</span>, or all{' '}
              <span className="font-medium text-ink">10 Hindustani Thaats</span>.
              <span className="block text-xs text-stone-400">
                Quiet room recommended — background fans can interfere with high-register notes (up to ~2600 Hz overtones).
              </span>
            </p>
          </div>

          {/* Daily Steadiness Goal */}
          <div className="min-w-[190px] rounded-2xl border border-sand bg-cream/80 p-3.5">
            <div className="flex items-center justify-between text-xs font-semibold text-stone-500">
              <span>Today&apos;s Steady Goal</span>
              <span className="font-mono text-ink">
                {Math.round(steadySecondsToday)}s / {dailyGoalSec}s
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-sand">
              <div
                className="h-full rounded-full bg-jade-500 transition-all duration-300"
                style={{ width: `${dailyPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Mode & Hold Duration selectors */}
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-sand pt-4">
          <select
            value={selectedModeId}
            onChange={(e) => setSelectedModeId(e.target.value)}
            className="rounded-xl border border-bamboo-300/60 bg-cream px-3.5 py-2 text-sm font-semibold text-ink focus:border-saffron-500 focus:outline-none"
            aria-label="Select Swar Clarity mode or Thaat"
          >
            {SWAR_CLARITY_MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} — {m.exampleRagas}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 rounded-full bg-sand p-1 text-xs font-semibold">
            {[2, 3, 5].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setHoldGoalSec(sec)}
                className={`rounded-full px-3 py-1 transition ${
                  holdGoalSec === sec ? 'bg-ink text-cream shadow-sm' : 'text-stone-600 hover:text-ink'
                }`}
              >
                {sec}s hold
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleListen}
            className={`ml-auto inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
              listening
                ? 'bg-rose-600 text-white hover:bg-rose-700'
                : 'bg-ink text-cream hover:bg-stone-800'
            }`}
          >
            {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
            {listening ? 'Stop Mic' : 'Start Mic'}
          </button>
        </div>

        {micError && (
          <p className="mt-3 rounded-xl bg-rose-50 px-4 py-2 text-xs text-rose-700">{micError}</p>
        )}

        {/* Sequence Strip */}
        <div className="strip-scroll mt-4 flex items-center gap-2 overflow-x-auto px-1.5 py-2">
          {mode.swaras.map((swaraId, idx) => {
            const isDone = completedIndices.includes(idx);
            const isCurr = !setComplete && idx === currentIndex;
            return (
              <button
                key={`${swaraId}-${idx}`}
                type="button"
                onClick={() => {
                  setSetComplete(false);
                  setCurrentIndex(idx);
                  holdAccumRef.current = 0;
                  setHoldProgress(0);
                  tanpura.playReferenceTone(getSwaraFrequency(swaraId, saHz), 0.7);
                }}
                className={`flex min-w-[52px] flex-col items-center rounded-xl border px-3 py-2 transition ${
                  isDone
                    ? 'border-jade-500/40 bg-jade-50 text-jade-700'
                    : isCurr
                      ? 'scale-105 border-saffron-500 bg-saffron-50 text-saffron-700 shadow-sm ring-2 ring-saffron-200'
                      : 'border-sand bg-cream/60 text-stone-500 hover:border-bamboo-300'
                }`}
              >
                <span className="font-display text-lg font-semibold leading-none">
                  {formatSwaraLabel(swaraId, scriptMode, saHz)}
                </span>
                <span className="mt-1 text-[10px]">
                  {isDone ? '✓' : getSwara(swaraId).devanagari}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Circular Ring Trainer */}
      {setComplete ? (
        <div className="rounded-3xl border border-jade-500/40 bg-jade-50 p-8 text-center shadow-soft">
          <Award className="mx-auto h-12 w-12 text-jade-600" />
          <h3 className="mt-3 font-display text-2xl font-semibold text-jade-800">
            {mode.name} Complete!
          </h3>
          <p className="mt-1 text-sm text-jade-700">
            Every swara held steady for {holdGoalSec}s inside ±{toleranceCents}¢.
          </p>
          <button
            type="button"
            onClick={() => {
              setCurrentIndex(0);
              setCompletedIndices([]);
              setHoldProgress(0);
              setSetComplete(false);
              holdAccumRef.current = 0;
            }}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-jade-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-jade-700"
          >
            <RotateCcw className="h-4 w-4" /> Practice Again
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[320px_1fr]">
          {/* Circular Hold Ring + Gradient Cents Spectrum */}
          <div className="flex flex-col items-center justify-center rounded-3xl border border-bamboo-300/40 bg-white/95 p-6 shadow-soft">
            {targetSwaraId && (
              <p className="mb-3 text-xs font-semibold text-saffron-700">
                Play {formatSwaraLabel(targetSwaraId, scriptMode, saHz)} now · note{' '}
                {currentIndex + 1} of {mode.swaras.length} ·{' '}
                {Math.round(steadySecondsToday)}s today
              </p>
            )}

            <div className="relative h-52 w-52">
              <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke="var(--ring-track)"
                  strokeWidth="12"
                />
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke={inTuneNow ? '#10B981' : 'var(--accent)'}
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-[stroke-dashoffset] duration-75"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span
                  className={`font-display text-5xl font-semibold ${
                    inTuneNow ? 'text-jade-600' : 'text-ink'
                  }`}
                >
                  {reading?.closestSwara
                    ? formatSwaraLabel(reading.closestSwara.id, scriptMode, saHz)
                    : targetSwaraId
                      ? formatSwaraLabel(targetSwaraId, scriptMode, saHz)
                      : '—'}
                </span>
                <span className="mt-1 font-mono text-xs text-stone-500">
                  {(holdProgress * holdGoalSec).toFixed(1)}s / {holdGoalSec}s
                </span>
                <span
                  className={`mt-1 max-w-[140px] text-[11px] font-semibold leading-tight ${
                    inTuneNow ? 'text-jade-600' : 'text-saffron-700'
                  }`}
                >
                  {coachingLabel}
                </span>
              </div>
            </div>

            {/* Exact Hz comparison */}
            {targetHz && (
              <p className="mt-2 font-mono text-[11px] text-stone-500">
                {reading
                  ? `You ${reading.frequencyHz.toFixed(1)} Hz · target ${targetHz.toFixed(1)} Hz (${reading.centsOff >= 0 ? '+' : ''}${Math.round(reading.centsOff)}¢)`
                  : `Target ${targetHz.toFixed(1)} Hz · ±${toleranceCents}¢`}
              </p>
            )}

            {/* Gradient -50¢ to +50¢ Spectrum Bar */}
            <div className="mt-3 w-full max-w-[260px]">
              <div className="relative h-3 w-full overflow-hidden rounded-full bg-gradient-to-r from-sky-300 via-emerald-400 to-amber-400">
                <div className="absolute left-1/2 top-0 h-full w-0.5 -translate-x-1/2 bg-white/90" />
                {reading && (
                  <div
                    className="absolute top-1/2 h-4 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink shadow transition-all duration-75"
                    style={{ left: `${needlePct}%` }}
                  />
                )}
              </div>
              <div className="mt-1 flex justify-between font-mono text-[10px] text-stone-400">
                <span>Flat −50¢</span>
                <span>0¢</span>
                <span>Sharp +50¢</span>
              </div>
            </div>

            {targetSwara && (
              <p className="mt-2 text-center text-[11px] text-stone-500">
                {targetSwara.fullName} · {mode.subtitle}
              </p>
            )}
            <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-jade-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {completedIndices.length}/{mode.swaras.length} swaras cleared
            </div>
          </div>

          {/* Fingering & Hold Tone Card */}
          {targetSwaraId && (
            <BansuriDiagram
              swaraId={targetSwaraId}
              saHz={saHz}
              scriptMode={scriptMode}
              active
            />
          )}
        </div>
      )}
    </div>
  );
}
