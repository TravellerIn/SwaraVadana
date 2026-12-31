import { useEffect, useRef, useState } from 'react';
import { Award, CheckCircle2, Play, RotateCcw, SkipForward } from 'lucide-react';
import { getSwara, getSwaraFrequency } from '../core/swara';
import { Exercise, PitchReading } from '../core/types';
import { BansuriDiagram } from './BansuriDiagram';
import { PitchMeter } from './PitchMeter';
import { tanpura } from '../audio/tanpura';

interface ContinuousFlowRunnerProps {
  exercise: Exercise;
  saHz: number;
  toleranceCents: number;
  holdDurationMs: number;
  listening: boolean;
  reading: PitchReading | null;
  micError: string | null;
  onToggleListen: () => void;
  onComplete: (accuracy: number, elapsedSec: number) => void;
  completedBestAccuracy?: number;
  unlockedLevelTitle?: string | null;
}

export function ContinuousFlowRunner({
  exercise,
  saHz,
  toleranceCents,
  holdDurationMs,
  listening,
  reading,
  micError,
  onToggleListen,
  onComplete,
  completedBestAccuracy,
  unlockedLevelTitle,
}: ContinuousFlowRunnerProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [completedIndices, setCompletedIndices] = useState<number[]>([]);
  const [holdProgress, setHoldProgress] = useState(0);
  const [finished, setFinished] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [offNoteTicks, setOffNoteTicks] = useState(0);
  const [inTuneTicks, setInTuneTicks] = useState(0);

  const holdAccumMsRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);
  const cooldownUntilRef = useRef(0);

  // Reset whenever the exercise changes
  useEffect(() => {
    setCurrentIndex(0);
    setCompletedIndices([]);
    setHoldProgress(0);
    setFinished(false);
    setStartedAt(null);
    setElapsedSec(0);
    setOffNoteTicks(0);
    setInTuneTicks(0);
    holdAccumMsRef.current = 0;
    lastFrameRef.current = null;
    cooldownUntilRef.current = 0;
  }, [exercise.id]);

  const targetSwaraId = finished ? undefined : exercise.sequence[currentIndex];

  // Continuous pitch evaluation loop
  useEffect(() => {
    if (finished || !listening || !targetSwaraId) {
      lastFrameRef.current = null;
      return;
    }

    const now = performance.now();
    if (now < cooldownUntilRef.current) {
      lastFrameRef.current = now;
      return;
    }

    const dt = lastFrameRef.current ? Math.min(120, now - lastFrameRef.current) : 16;
    lastFrameRef.current = now;

    if (!startedAt && reading) {
      setStartedAt(Date.now());
    }

    const isExactMatch =
      reading?.closestSwara?.id === targetSwaraId &&
      Math.abs(reading?.centsOff ?? 999) <= toleranceCents;

    if (isExactMatch) {
      holdAccumMsRef.current += dt;
      setInTuneTicks((t) => t + 1);
      const progress = Math.min(1, holdAccumMsRef.current / holdDurationMs);
      setHoldProgress(progress);

      if (holdAccumMsRef.current >= holdDurationMs) {
        // Mark this note correct and move continuously to the next!
        holdAccumMsRef.current = 0;
        setHoldProgress(0);
        cooldownUntilRef.current = now + 220;

        setCompletedIndices((prev) =>
          prev.includes(currentIndex) ? prev : [...prev, currentIndex]
        );

        const nextIndex = currentIndex + 1;
        if (nextIndex >= exercise.sequence.length) {
          const totalSec = startedAt ? Math.max(1, (Date.now() - startedAt) / 1000) : 1;
          const totalTicks = inTuneTicks + offNoteTicks + 1;
          const acc = Math.max(65, Math.min(100, (inTuneTicks / Math.max(1, totalTicks)) * 100));
          setElapsedSec(Number(totalSec.toFixed(1)));
          setFinished(true);
          onComplete(acc, Number(totalSec.toFixed(1)));
        } else {
          setCurrentIndex(nextIndex);
        }
      }
    } else if (reading) {
      // Gentle decay so brief breath wobble doesn't reset progress harshly
      holdAccumMsRef.current = Math.max(0, holdAccumMsRef.current - dt * 0.5);
      setHoldProgress(Math.min(1, holdAccumMsRef.current / holdDurationMs));
      setOffNoteTicks((t) => t + 1);
    } else {
      holdAccumMsRef.current = Math.max(0, holdAccumMsRef.current - dt * 0.25);
      setHoldProgress(Math.min(1, holdAccumMsRef.current / holdDurationMs));
    }
  }, [
    reading,
    listening,
    finished,
    targetSwaraId,
    toleranceCents,
    holdDurationMs,
    currentIndex,
    exercise.sequence.length,
    startedAt,
    inTuneTicks,
    offNoteTicks,
    onComplete,
  ]);

  const handleReset = () => {
    setCurrentIndex(0);
    setCompletedIndices([]);
    setHoldProgress(0);
    setFinished(false);
    setStartedAt(null);
    setElapsedSec(0);
    setOffNoteTicks(0);
    setInTuneTicks(0);
    holdAccumMsRef.current = 0;
    cooldownUntilRef.current = 0;
  };

  const handleSkipCurrent = () => {
    if (finished) return;
    holdAccumMsRef.current = 0;
    setHoldProgress(0);
    setCompletedIndices((prev) => (prev.includes(currentIndex) ? prev : [...prev, currentIndex]));
    if (currentIndex + 1 >= exercise.sequence.length) {
      const totalSec = startedAt ? Math.max(1, (Date.now() - startedAt) / 1000) : 1;
      setElapsedSec(Number(totalSec.toFixed(1)));
      setFinished(true);
      onComplete(80, Number(totalSec.toFixed(1)));
    } else {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handlePlayPreviewSequence = () => {
    const stepMs = exercise.tempoBpm ? Math.round(60000 / exercise.tempoBpm) : 680;
    exercise.sequence.forEach((swaraId, i) => {
      window.setTimeout(() => {
        tanpura.playReferenceTone(getSwaraFrequency(swaraId, saHz), (stepMs / 1000) * 0.9);
      }, i * stepMs);
    });
  };

  const accuracyPct =
    inTuneTicks + offNoteTicks > 0
      ? Math.max(65, Math.min(100, Math.round((inTuneTicks / (inTuneTicks + offNoteTicks)) * 100)))
      : 100;

  return (
    <div className="space-y-4">
      {/* Exercise header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-xl font-semibold text-ink">{exercise.title}</h3>
            {exercise.requiredForUnlock && (
              <span className="rounded-full bg-saffron-100 px-2.5 py-0.5 text-[11px] font-semibold text-saffron-700">
                Required for Unlock
              </span>
            )}
            {completedBestAccuracy !== undefined && (
              <span className="inline-flex items-center gap-1 rounded-full bg-jade-100 px-2.5 py-0.5 text-[11px] font-semibold text-jade-700">
                <CheckCircle2 className="h-3 w-3" /> Best {completedBestAccuracy}%
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-stone-600">{exercise.description}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePlayPreviewSequence}
            className="inline-flex items-center gap-1.5 rounded-full border border-bamboo-300/60 bg-white px-3 py-1.5 text-xs font-medium text-ink transition hover:border-saffron-400 hover:bg-saffron-50"
          >
            <Play className="h-3.5 w-3.5 text-saffron-600" />
            Hear Flow
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 transition hover:bg-sand"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restart
          </button>
          {!finished && (
            <button
              type="button"
              onClick={handleSkipCurrent}
              className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-500 transition hover:bg-sand"
              title="Advance to next note manually"
            >
              <SkipForward className="h-3.5 w-3.5" />
              Next
            </button>
          )}
        </div>
      </div>

      {/* Continuous note strip */}
      <div className="strip-scroll flex items-center gap-2 overflow-x-auto rounded-2xl border border-sand bg-white/80 p-3">
        {exercise.sequence.map((swaraId, idx) => {
          const swara = getSwara(swaraId);
          const isDone = completedIndices.includes(idx);
          const isCurrent = !finished && idx === currentIndex;
          return (
            <button
              key={`${swaraId}-${idx}`}
              type="button"
              onClick={() => {
                if (!finished) {
                  setCurrentIndex(idx);
                  holdAccumMsRef.current = 0;
                  setHoldProgress(0);
                }
              }}
              className={`flex min-w-[54px] flex-col items-center justify-center rounded-xl border px-3 py-2 transition ${
                isDone
                  ? 'border-jade-500/40 bg-jade-50 text-jade-700'
                  : isCurrent
                    ? 'scale-105 border-saffron-500 bg-saffron-50 text-saffron-700 shadow-sm ring-2 ring-saffron-200'
                    : 'border-sand bg-cream/60 text-stone-500 hover:border-bamboo-300'
              }`}
            >
              <span className="font-display text-lg font-semibold leading-none">{swara.label}</span>
              <span className="mt-1 text-[10px] font-medium">
                {isDone ? '✓' : swara.devanagari}
              </span>
            </button>
          );
        })}
      </div>

      {/* Completion banner */}
      {finished ? (
        <div className="rounded-2xl border border-jade-500/40 bg-jade-50 p-6 text-center shadow-soft">
          <Award className="mx-auto h-10 w-10 text-jade-600" />
          <h4 className="mt-2 font-display text-2xl font-semibold text-jade-800">
            Flow Complete!
          </h4>
          <p className="mt-1 text-sm text-jade-700">
            Accuracy: <strong>{accuracyPct}%</strong> · Time: <strong>{elapsedSec}s</strong> ·{' '}
            {exercise.sequence.length} swaras matched continuously.
          </p>
          {unlockedLevelTitle && (
            <p className="mt-2 inline-block rounded-full bg-white px-4 py-1 text-xs font-semibold text-saffron-700 shadow-sm">
              Unlocked: {unlockedLevelTitle}
            </p>
          )}
          <div className="mt-4">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 rounded-full bg-jade-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-jade-700"
            >
              <RotateCcw className="h-4 w-4" />
              Practice Again
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Live Pitch Meter */}
          <PitchMeter
            listening={listening}
            reading={reading}
            targetSwaraId={targetSwaraId}
            toleranceCents={toleranceCents}
            holdProgress={holdProgress}
            error={micError}
            onToggleListen={onToggleListen}
          />

          {/* Active Bansuri Fingering Guide */}
          {targetSwaraId && (
            <BansuriDiagram swaraId={targetSwaraId} saHz={saHz} active />
          )}
        </>
      )}
    </div>
  );
}
