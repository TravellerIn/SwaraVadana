import { useEffect, useRef, useState } from 'react';
import { Award, CheckCircle2, Play, Repeat, RotateCcw, SkipForward, Square } from 'lucide-react';
import { formatSwaraLabel, getSwara, getSwaraFrequency } from '../core/swara';
import { Exercise, PitchReading, ScriptMode } from '../core/types';
import { BansuriDiagram } from './BansuriDiagram';
import { NoteRollView } from './NoteRollView';
import { PitchMeter } from './PitchMeter';
import { tanpura } from '../audio/tanpura';

interface ContinuousFlowRunnerProps {
  exercise: Exercise;
  saHz: number;
  scriptMode: ScriptMode;
  toleranceCents: number;
  holdDurationMs: number;
  listening: boolean;
  reading: PitchReading | null;
  micError: string | null;
  onToggleListen: () => void;
  onComplete: (accuracy: number, elapsedSec: number, reps: number) => void;
  completedBestAccuracy?: number;
  unlockedLevelTitle?: string | null;
}

export function ContinuousFlowRunner({
  exercise,
  saHz,
  scriptMode,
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
  const defaultReps: 1 | 2 | 4 = exercise.sequence.length <= 5 ? 4 : 1;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [completedIndices, setCompletedIndices] = useState<number[]>([]);
  const [targetReps, setTargetReps] = useState<1 | 2 | 4>(defaultReps);
  const [completedReps, setCompletedReps] = useState(0);
  const [displayMode, setDisplayMode] = useState<'roll' | 'strip'>('roll');
  const [holdProgress, setHoldProgress] = useState(0);
  const [awaitingRelease, setAwaitingRelease] = useState(false);
  const [finished, setFinished] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [offNoteTicks, setOffNoteTicks] = useState(0);
  const [inTuneTicks, setInTuneTicks] = useState(0);

  // Interactive Play-Along state (0.5x - 2.0x tempo + loop)
  const [isPlayingAlong, setIsPlayingAlong] = useState(false);
  const [playAlongIndex, setPlayAlongIndex] = useState<number | null>(null);
  const [tempoMultiplier, setTempoMultiplier] = useState(1);
  const [loopEnabled, setLoopEnabled] = useState(false);
  const playTimerRef = useRef<number | null>(null);
  const playIdxRef = useRef(0);
  const tempoRef = useRef(tempoMultiplier);
  const loopRef = useRef(loopEnabled);
  tempoRef.current = tempoMultiplier;
  loopRef.current = loopEnabled;

  const holdAccumMsRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);
  const cooldownUntilRef = useRef(0);
  const needsReleaseRef = useRef(false);
  const silenceStartMsRef = useRef<number | null>(null);
  const stripBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Keep the active note centered horizontally when in Compact Strip mode
  useEffect(() => {
    const targetIdx = playAlongIndex !== null ? playAlongIndex : currentIndex;
    const btn = stripBtnRefs.current[targetIdx];
    if (btn && displayMode === 'strip') {
      btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [playAlongIndex, currentIndex, displayMode]);

  const stopPlayAlong = () => {
    if (playTimerRef.current !== null) {
      clearTimeout(playTimerRef.current);
      playTimerRef.current = null;
    }
    setIsPlayingAlong(false);
    setPlayAlongIndex(null);
    playIdxRef.current = 0;
  };

  // Reset whenever the exercise changes
  useEffect(() => {
    stopPlayAlong();
    setCurrentIndex(0);
    setCompletedIndices([]);
    setTargetReps(exercise.sequence.length <= 5 ? 4 : 1);
    setCompletedReps(0);
    setHoldProgress(0);
    setAwaitingRelease(false);
    setFinished(false);
    setStartedAt(null);
    setElapsedSec(0);
    setOffNoteTicks(0);
    setInTuneTicks(0);
    holdAccumMsRef.current = 0;
    lastFrameRef.current = null;
    cooldownUntilRef.current = 0;
    needsReleaseRef.current = false;
    silenceStartMsRef.current = null;
  }, [exercise.id]);

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (playTimerRef.current !== null) clearTimeout(playTimerRef.current);
    };
  }, []);

  const targetSwaraId = finished ? undefined : exercise.sequence[currentIndex];
  const baseBpm = exercise.tempoBpm ?? 66;
  const effectiveBpm = Math.round(baseBpm * tempoMultiplier);

  // Continuous pitch evaluation loop
  useEffect(() => {
    // Never count mic input while the website itself is playing the guide or a reference tone
    if (finished || !listening || !targetSwaraId || isPlayingAlong || tanpura.isReferencePlaying()) {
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

    // For repeated identical notes (e.g. Ga -> Ga -> Ga or round wrap Ga -> Ga),
    // require a real pause / silence (>= 320ms wall-clock) before accepting the next fresh note.
    if (needsReleaseRef.current) {
      if (!reading || reading.closestSwara?.id !== targetSwaraId) {
        if (silenceStartMsRef.current === null) {
          silenceStartMsRef.current = now;
        }
        if (now - silenceStartMsRef.current >= 320) {
          needsReleaseRef.current = false;
          silenceStartMsRef.current = null;
          setAwaitingRelease(false);
        }
      } else {
        // Still hearing the same note continuously — check wall-clock silence wasn't already satisfied
        if (silenceStartMsRef.current !== null && now - silenceStartMsRef.current >= 320) {
          needsReleaseRef.current = false;
          silenceStartMsRef.current = null;
          setAwaitingRelease(false);
        } else {
          // Continuous hold (no real pause yet) — keep waiting!
          silenceStartMsRef.current = null;
          return;
        }
      }
      if (needsReleaseRef.current) return;
    }

    if (isExactMatch) {
      holdAccumMsRef.current += dt;
      setInTuneTicks((t) => t + 1);
      const progress = Math.min(1, holdAccumMsRef.current / holdDurationMs);
      setHoldProgress(progress);

      if (holdAccumMsRef.current >= holdDurationMs) {
        holdAccumMsRef.current = 0;
        setHoldProgress(0);
        cooldownUntilRef.current = now + 180;

        setCompletedIndices((prev) =>
          prev.includes(currentIndex) ? prev : [...prev, currentIndex]
        );

        const nextIndex = currentIndex + 1;
        if (nextIndex >= exercise.sequence.length) {
          const nextReps = completedReps + 1;
          if (nextReps >= targetReps) {
            const totalSec = startedAt ? Math.max(1, (Date.now() - startedAt) / 1000) : 1;
            const totalTicks = inTuneTicks + offNoteTicks + 1;
            const acc = Math.max(65, Math.min(100, (inTuneTicks / Math.max(1, totalTicks)) * 100));
            setCompletedReps(nextReps);
            setElapsedSec(Number(totalSec.toFixed(1)));
            setFinished(true);
            onComplete(acc, Number(totalSec.toFixed(1)), targetReps);
          } else {
            // Advance seamlessly into the next repetition round!
            const wrapSwaraId = exercise.sequence[0];
            if (wrapSwaraId === targetSwaraId) {
              needsReleaseRef.current = true;
              silenceStartMsRef.current = null;
              setAwaitingRelease(true);
            }
            setCompletedReps(nextReps);
            setCurrentIndex(0);
            setCompletedIndices([]);
            cooldownUntilRef.current = now + 260;
          }
        } else {
          const nextSwaraId = exercise.sequence[nextIndex];
          if (nextSwaraId === targetSwaraId) {
            needsReleaseRef.current = true;
            silenceStartMsRef.current = null;
            setAwaitingRelease(true);
          }
          setCurrentIndex(nextIndex);
        }
      }
    } else if (reading) {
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
    isPlayingAlong,
    toleranceCents,
    holdDurationMs,
    currentIndex,
    completedReps,
    targetReps,
    exercise.sequence.length,
    startedAt,
    inTuneTicks,
    offNoteTicks,
    onComplete,
  ]);

  const handleReset = () => {
    stopPlayAlong();
    setCurrentIndex(0);
    setCompletedIndices([]);
    setCompletedReps(0);
    setHoldProgress(0);
    setAwaitingRelease(false);
    setFinished(false);
    setStartedAt(null);
    setElapsedSec(0);
    setOffNoteTicks(0);
    setInTuneTicks(0);
    holdAccumMsRef.current = 0;
    cooldownUntilRef.current = 0;
    needsReleaseRef.current = false;
    silenceStartMsRef.current = null;
  };

  const handleSkipCurrent = () => {
    if (finished) return;
    holdAccumMsRef.current = 0;
    needsReleaseRef.current = false;
    silenceStartMsRef.current = null;
    setAwaitingRelease(false);
    setHoldProgress(0);
    setCompletedIndices((prev) => (prev.includes(currentIndex) ? prev : [...prev, currentIndex]));
    if (currentIndex + 1 >= exercise.sequence.length) {
      const nextReps = completedReps + 1;
      if (nextReps >= targetReps) {
        const totalSec = startedAt ? Math.max(1, (Date.now() - startedAt) / 1000) : 1;
        setCompletedReps(nextReps);
        setElapsedSec(Number(totalSec.toFixed(1)));
        setFinished(true);
        onComplete(80, Number(totalSec.toFixed(1)), targetReps);
      } else {
        setCompletedReps(nextReps);
        setCurrentIndex(0);
        setCompletedIndices([]);
      }
    } else {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const togglePlayAlong = () => {
    if (isPlayingAlong) {
      stopPlayAlong();
      return;
    }
    holdAccumMsRef.current = 0;
    needsReleaseRef.current = false;
    silenceStartMsRef.current = null;
    setAwaitingRelease(false);
    setHoldProgress(0);
    setIsPlayingAlong(true);
    playIdxRef.current = 0;

    const scheduleNext = () => {
      const idx = playIdxRef.current;
      if (idx >= exercise.sequence.length) {
        if (loopRef.current) {
          playIdxRef.current = 0;
          scheduleNext();
        } else {
          stopPlayAlong();
        }
        return;
      }

      const swaraId = exercise.sequence[idx];
      const stepMs = Math.round(60000 / Math.max(25, baseBpm * tempoRef.current));
      const isPhraseEnd = exercise.phraseBreaks?.includes(idx) ?? false;
      setPlayAlongIndex(idx);
      tanpura.playReferenceTone(getSwaraFrequency(swaraId, saHz), (stepMs / 1000) * 0.86);
      playIdxRef.current = idx + 1;
      // Add a natural 1-beat breath pause at the end of each song line/phrase
      playTimerRef.current = window.setTimeout(
        scheduleNext,
        isPhraseEnd ? stepMs * 1.9 : stepMs
      );
    };

    scheduleNext();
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

      {/* Play-along Tempo & Loop Transport Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-bamboo-300/35 bg-cream/70 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePlayAlong}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              isPlayingAlong
                ? 'bg-saffron-600 text-white shadow-sm hover:bg-saffron-700'
                : 'bg-ink text-cream hover:bg-stone-800'
            }`}
          >
            {isPlayingAlong ? (
              <>
                <Square className="h-3 w-3 fill-current" /> Stop Guide
              </>
            ) : (
              <>
                <Play className="h-3 w-3 fill-current" /> Play Along
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setLoopEnabled((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              loopEnabled
                ? 'border-saffron-500 bg-saffron-100 text-saffron-700'
                : 'border-bamboo-300/50 bg-white text-stone-600 hover:bg-sand'
            }`}
          >
            <Repeat className="h-3.5 w-3.5" />
            Loop {loopEnabled ? 'On' : 'Off'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Repetition Rounds Selector: 1x | 2x | 4x */}
          <div
            className="flex items-center gap-1 rounded-full bg-sand p-0.5 text-[11px] font-semibold"
            role="group"
            aria-label="Repetition rounds"
          >
            {([1, 2, 4] as const).map((rep) => (
              <button
                key={rep}
                type="button"
                onClick={() => {
                  setTargetReps(rep);
                  setCompletedReps(0);
                  setCurrentIndex(0);
                  setCompletedIndices([]);
                  setFinished(false);
                }}
                className={`rounded-full px-2.5 py-1 transition ${
                  targetReps === rep
                    ? 'bg-ink text-cream shadow-sm'
                    : 'text-stone-600 hover:text-ink'
                }`}
              >
                {rep}×
              </button>
            ))}
          </div>

          <span className="text-xs font-medium text-stone-500">Tempo</span>
          <input
            type="range"
            min={0.5}
            max={2}
            step={0.1}
            value={tempoMultiplier}
            onChange={(e) => setTempoMultiplier(Number(e.target.value))}
            className="w-28 accent-saffron-500 sm:w-36"
            aria-label="Play-along tempo multiplier"
          />
          <span className="min-w-[78px] text-right font-mono text-xs font-semibold text-ink">
            {tempoMultiplier.toFixed(1)}× · {effectiveBpm}
          </span>
        </div>
      </div>

      {/* Live Pitch Meter — sits right next to the Note Roll & 4-round tracker */}
      {!finished && (
        <>
          {isPlayingAlong && listening && (
            <div className="rounded-xl border border-saffron-300/60 bg-saffron-50 px-3.5 py-2 text-xs font-medium text-saffron-800">
              Mic evaluation is paused while Play Along is playing so speaker audio won&apos;t auto-complete notes. Stop Guide to resume scoring.
            </div>
          )}

          <PitchMeter
            listening={listening && !isPlayingAlong}
            reading={isPlayingAlong ? null : reading}
            targetSwaraId={targetSwaraId}
            saHz={saHz}
            scriptMode={scriptMode}
            toleranceCents={toleranceCents}
            holdProgress={holdProgress}
            error={micError}
            onToggleListen={onToggleListen}
          />

          {awaitingRelease && !isPlayingAlong && targetSwaraId && (
            <div className="rounded-xl border border-teal-300/60 bg-teal-50 px-3.5 py-2 text-center text-xs font-semibold text-teal-800">
              Matched! Stop blowing for a moment, then play the next{' '}
              {formatSwaraLabel(targetSwaraId, scriptMode, saHz)} fresh.
            </div>
          )}
        </>
      )}

      {/* View Mode Switcher: Note Roll (Piano Roll) vs Compact Strip */}
      <div className="flex items-center justify-end gap-1 text-[11px] font-semibold">
        <span className="mr-1 text-stone-400">View:</span>
        {(
          [
            { id: 'roll', label: 'Note Roll' },
            { id: 'strip', label: 'Compact Strip' },
          ] as const
        ).map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => setDisplayMode(v.id)}
            className={`rounded-full px-2.5 py-1 transition ${
              displayMode === v.id
                ? 'bg-ink text-cream'
                : 'bg-sand text-stone-600 hover:bg-bamboo-100'
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>

      {/* Note Roll OR Compact Note Strip */}
      {displayMode === 'roll' ? (
        <NoteRollView
          sequence={exercise.sequence}
          phraseBreaks={exercise.phraseBreaks}
          currentIndex={currentIndex}
          completedIndices={completedIndices}
          soundIndex={playAlongIndex}
          saHz={saHz}
          scriptMode={scriptMode}
          listening={listening && !isPlayingAlong}
          inTuneNow={Boolean(
            !isPlayingAlong &&
              reading?.closestSwara?.id === targetSwaraId &&
              Math.abs(reading?.centsOff ?? 999) <= toleranceCents
          )}
          onSelectNote={(idx) => {
            if (!finished) {
              setCurrentIndex(idx);
              holdAccumMsRef.current = 0;
              setHoldProgress(0);
            }
            const id = exercise.sequence[idx];
            if (id) tanpura.playReferenceTone(getSwaraFrequency(id, saHz), 0.7);
          }}
        />
      ) : (
        <div className="strip-scroll flex items-center gap-2 overflow-x-auto rounded-2xl border border-sand bg-white/80 p-3.5">
          {exercise.sequence.map((swaraId, idx) => {
            const swara = getSwara(swaraId);
            const isDone = completedIndices.includes(idx);
            const isCurrent = !finished && idx === currentIndex;
            const isSounding = playAlongIndex === idx;
            const primary = formatSwaraLabel(swaraId, scriptMode, saHz);
            const isPhraseEnd = exercise.phraseBreaks?.includes(idx) ?? false;
            return (
              <div key={`${swaraId}-${idx}`} className="flex shrink-0 items-center gap-2">
                <button
                  ref={(el) => {
                    stripBtnRefs.current[idx] = el;
                  }}
                  type="button"
                  onClick={() => {
                    if (!finished) {
                      setCurrentIndex(idx);
                      holdAccumMsRef.current = 0;
                      setHoldProgress(0);
                    }
                    tanpura.playReferenceTone(getSwaraFrequency(swaraId, saHz), 0.7);
                  }}
                  className={`flex min-w-[54px] flex-col items-center justify-center rounded-xl border px-3 py-2 transition ${
                    isSounding
                      ? 'scale-105 border-ink bg-ink text-cream shadow-md'
                      : isDone
                        ? 'border-jade-500/40 bg-jade-50 text-jade-700'
                        : isCurrent
                          ? 'scale-105 border-saffron-500 bg-saffron-50 text-saffron-700 shadow-sm ring-2 ring-saffron-200'
                          : 'border-sand bg-cream/60 text-stone-500 hover:border-bamboo-300'
                  }`}
                >
                  <span className="font-display text-lg font-semibold leading-none">{primary}</span>
                  <span className="mt-1 text-[10px] font-medium opacity-80">
                    {isDone ? '✓' : scriptMode === 'devanagari' ? swara.label : swara.devanagari}
                  </span>
                </button>
                {isPhraseEnd && (
                  <span
                    className="mx-1 h-8 w-px rounded-full bg-teal-400/60"
                    title="Breath pause / end of line"
                  />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Repetition Circles (calm muscle-memory tracking) */}
      {targetReps > 1 && (
        <div className="flex flex-col items-center justify-center gap-1.5 py-1">
          <div className="flex items-center gap-2.5">
            {Array.from({ length: targetReps }).map((_, i) => {
              const done = i < completedReps || finished;
              const active = !finished && i === completedReps;
              return (
                <div
                  key={i}
                  className={`flex h-10 w-10 items-center justify-center rounded-full border-2 text-sm font-bold transition-all ${
                    done
                      ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm'
                      : active
                        ? 'border-teal-500 bg-teal-50 text-teal-700 ring-2 ring-teal-200'
                        : 'border-slate-200 bg-white text-slate-400'
                  }`}
                >
                  {done ? '✓' : i + 1}
                </div>
              );
            })}
          </div>
          {!finished && (
            <p className="text-xs font-medium text-slate-500">
              {targetReps - completedReps === 1
                ? '1 more time through'
                : `${targetReps - completedReps} more times through`}
              {listening && targetSwaraId
                ? ` · Listening for ${formatSwaraLabel(targetSwaraId, scriptMode, saHz)} whenever you are ready`
                : ''}
            </p>
          )}
        </div>
      )}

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
          {targetSwaraId && (
            <BansuriDiagram
              swaraId={targetSwaraId}
              saHz={saHz}
              scriptMode={scriptMode}
              active
            />
          )}
        </>
      )}
    </div>
  );
}
