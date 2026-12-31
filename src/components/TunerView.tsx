import { useEffect, useRef, useState } from 'react';
import { Crosshair, Mic, MicOff, RotateCcw, Sparkles, Volume2 } from 'lucide-react';
import { tanpura } from '../audio/tanpura';
import {
  formatSwaraLabel,
  getCentsDiff,
  getSwara,
  getSwaraFrequency,
  getWesternNoteName,
} from '../core/swara';
import { PitchReading, ScriptMode } from '../core/types';
import { BANSURI_SCALES } from '../instruments/bansuri/scales';

interface TunerViewProps {
  saHz: number;
  scaleLabel: string;
  isCalibrated?: boolean;
  scriptMode: ScriptMode;
  toleranceCents: number;
  listening: boolean;
  reading: PitchReading | null;
  micError: string | null;
  onToggleListen: () => void;
  onCalibrateSa?: (freqHz: number) => void;
  onSelectScale?: (scaleId: string) => void;
  onResetCalibration?: () => void;
}

const TWELVE_SWARAS = ['S', 'r', 'R', 'g', 'G', 'm', 'M', 'P', 'd', 'D', 'n', 'N'];

export function TunerView({
  saHz,
  scaleLabel,
  isCalibrated = false,
  scriptMode,
  toleranceCents,
  listening,
  reading,
  micError,
  onToggleListen,
  onCalibrateSa,
  onSelectScale,
  onResetCalibration,
}: TunerViewProps) {
  const [detecting, setDetecting] = useState(false);
  const [detectMsg, setDetectMsg] = useState<string | null>(null);
  const samplesRef = useRef<number[]>([]);

  useEffect(() => {
    if (!detecting || !listening) return;
    if (!reading) return;

    samplesRef.current.push(reading.frequencyHz);
    if (samplesRef.current.length >= 24) {
      // Median frequency over sustained Sa frames
      const sorted = [...samplesRef.current].sort((a, b) => a - b);
      const medianHz = sorted[Math.floor(sorted.length / 2)];
      samplesRef.current = [];
      setDetecting(false);

      // Find closest standard Bansuri scale
      let best = BANSURI_SCALES[0];
      let bestDiff = Infinity;
      for (const s of BANSURI_SCALES) {
        const d = Math.abs(getCentsDiff(medianHz, s.saHz));
        if (d < bestDiff) {
          bestDiff = d;
          best = s;
        }
      }

      if (bestDiff <= 55 && onSelectScale) {
        onSelectScale(best.id);
        setDetectMsg(
          `Detected ${best.label} (${medianHz.toFixed(1)} Hz, ${bestDiff.toFixed(0)}¢ from concert ${best.saHz.toFixed(1)} Hz).`
        );
      } else if (onCalibrateSa) {
        onCalibrateSa(Number(medianHz.toFixed(2)));
        setDetectMsg(`Locked custom Sa to ${medianHz.toFixed(1)} Hz.`);
      }
    }
  }, [detecting, listening, reading, onSelectScale, onCalibrateSa]);

  const startAutoDetect = () => {
    samplesRef.current = [];
    setDetectMsg('Sustain a steady Sa (top 3 holes closed) for ~1–2 seconds…');
    setDetecting(true);
    if (!listening) {
      onToggleListen();
    }
  };
  const clampedCents = Math.max(-50, Math.min(50, reading?.centsOff ?? 0));
  const needlePct = 50 + clampedCents;
  const inTune = Boolean(reading) && Math.abs(reading?.centsOff ?? 999) <= toleranceCents;

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-bamboo-300/40 bg-white/95 p-6 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="rounded-full bg-jade-100 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-jade-700">
              Live Chromatic & Swara Tuner
            </span>
            <h2 className="mt-2 font-display text-2xl font-semibold text-ink sm:text-3xl">
              Bansuri Tuner
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Tuned to <strong>{scaleLabel}</strong> (Sa = {saHz.toFixed(1)} Hz). Tolerance: ±{toleranceCents}¢.
              <span className="mt-0.5 block text-xs text-stone-400">
                Quiet room tip: pause nearby fans/coolers for clean readings (especially high notes up to ~2600 Hz overtones), and use headphones with Tanpura.
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleListen}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition ${
              listening
                ? 'bg-rose-600 text-white shadow-sm hover:bg-rose-700'
                : 'bg-ink text-cream hover:bg-stone-800'
            }`}
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
            {listening ? 'Stop Tuner' : 'Start Tuning'}
          </button>
        </div>

        {micError && (
          <p className="mt-4 rounded-xl bg-rose-50 px-4 py-2.5 text-xs text-rose-700">{micError}</p>
        )}

        {/* Large Note Display */}
        <div className="mt-8 flex flex-col items-center text-center">
          <div
            className={`font-display text-7xl font-semibold tracking-tight transition-colors ${
              inTune ? 'text-jade-600' : reading ? 'text-ink' : 'text-stone-300'
            }`}
          >
            {reading?.closestSwara
              ? formatSwaraLabel(reading.closestSwara.id, scriptMode, saHz)
              : '—'}
          </div>
          <div className="mt-1 flex items-center gap-2 text-sm text-stone-500">
            {reading?.closestSwara ? (
              <>
                <span className="font-medium text-ink">{reading.closestSwara.fullName}</span>
                <span>·</span>
                <span>{getWesternNoteName(reading.closestSwara.id, saHz, true)}</span>
                <span>·</span>
                <span className="font-mono">{reading.frequencyHz.toFixed(1)} Hz</span>
              </>
            ) : listening ? (
              <span>Play a steady note into your microphone…</span>
            ) : (
              <span>Tap Start Tuning to begin</span>
            )}
          </div>

          <span
            className={`mt-3 rounded-full px-3.5 py-1 text-xs font-semibold ${
              inTune
                ? 'bg-jade-100 text-jade-700'
                : reading
                  ? 'bg-saffron-100 text-saffron-700'
                  : 'bg-sand text-stone-500'
            }`}
          >
            {inTune
              ? `In Tune (${reading!.centsOff >= 0 ? '+' : ''}${Math.round(reading!.centsOff)}¢)`
              : reading
                ? reading.centsOff < 0
                  ? `${Math.round(reading.centsOff)}¢ Flat — slightly firmer breath`
                  : `+${Math.round(reading.centsOff)}¢ Sharp — relax breath`
                : 'Waiting for tone'}
          </span>

          {/* Quick Flute Auto-Detect & Calibration */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={startAutoDetect}
              disabled={detecting}
              className="inline-flex items-center gap-1.5 rounded-full border border-jade-500/40 bg-jade-50 px-3.5 py-1.5 text-xs font-semibold text-jade-700 transition hover:bg-jade-100 disabled:opacity-70"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {detecting ? 'Listening for Sa…' : 'Auto-Detect Flute Scale'}
            </button>
            {reading && onCalibrateSa && (
              <button
                type="button"
                onClick={() => onCalibrateSa(Number(reading.frequencyHz.toFixed(2)))}
                className="inline-flex items-center gap-1.5 rounded-full border border-saffron-400 bg-saffron-50 px-3.5 py-1.5 text-xs font-semibold text-saffron-700 transition hover:bg-saffron-100"
              >
                <Crosshair className="h-3.5 w-3.5" />
                Set {reading.frequencyHz.toFixed(1)} Hz as my Sa
              </button>
            )}
            {isCalibrated && onResetCalibration && (
              <button
                type="button"
                onClick={onResetCalibration}
                className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-cream px-3 py-1.5 text-xs font-medium text-stone-600 transition hover:bg-sand"
              >
                <RotateCcw className="h-3 w-3" />
                Reset Calibration
              </button>
            )}
          </div>
          {detectMsg && (
            <p className="mt-2 rounded-lg bg-cream px-3 py-1.5 text-xs font-medium text-bamboo-700">
              {detectMsg}
            </p>
          )}

          {/* Precision Cents Gauge */}
          <div className="mt-7 w-full max-w-xl">
            <div className="relative h-5 w-full overflow-hidden rounded-full bg-sand shadow-inner">
              {/* Green tolerance zone */}
              <div
                className="absolute top-0 h-full bg-jade-500/25"
                style={{
                  left: `${50 - Math.min(50, toleranceCents)}%`,
                  width: `${Math.min(50, toleranceCents) * 2}%`,
                }}
              />
              {/* Tick marks */}
              {[-40, -30, -20, -10, 0, 10, 20, 30, 40].map((tick) => (
                <div
                  key={tick}
                  className={`absolute top-0 h-full w-px ${
                    tick === 0 ? 'bg-jade-600/70' : 'bg-stone-400/30'
                  }`}
                  style={{ left: `${50 + tick}%` }}
                />
              ))}
              {/* Moving marker */}
              {reading && (
                <div
                  className={`absolute top-1/2 h-6 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-75 ${
                    inTune ? 'bg-jade-600 shadow-md' : 'bg-saffron-500 shadow'
                  }`}
                  style={{ left: `${needlePct}%` }}
                />
              )}
            </div>
            <div className="mt-1.5 flex justify-between font-mono text-[11px] text-stone-400">
              <span>-50¢</span>
              <span>-25¢</span>
              <span className="font-semibold text-jade-700">0¢</span>
              <span>+25¢</span>
              <span>+50¢</span>
            </div>
          </div>
        </div>

        {/* 12-Swara Reference Strip */}
        <div className="mt-8 border-t border-sand pt-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              12-Swara Reference (tap to hear)
            </span>
            <Volume2 className="h-4 w-4 text-bamboo-500" />
          </div>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12">
            {TWELVE_SWARAS.map((swaraId) => {
              const swara = getSwara(swaraId);
              const isHeard = reading?.closestSwara?.id === swaraId;
              const freq = getSwaraFrequency(swaraId, saHz);
              return (
                <button
                  key={swaraId}
                  type="button"
                  onClick={() => tanpura.playReferenceTone(freq, 1.0)}
                  className={`flex flex-col items-center rounded-xl border px-2 py-2.5 transition active:scale-95 ${
                    isHeard
                      ? inTune
                        ? 'border-jade-500 bg-jade-50 text-jade-700 shadow-sm'
                        : 'border-saffron-500 bg-saffron-50 text-saffron-700'
                      : 'border-sand bg-cream/60 text-ink hover:border-bamboo-300'
                  }`}
                >
                  <span className="font-display text-sm font-semibold">
                    {formatSwaraLabel(swaraId, scriptMode, saHz)}
                  </span>
                  <span className="text-[10px] text-stone-500">
                    {scriptMode === 'western'
                      ? swara.label
                      : getWesternNoteName(swaraId, saHz, false)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
