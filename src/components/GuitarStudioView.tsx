import { Mic, MicOff, Volume2 } from 'lucide-react';
import { tanpura } from '../audio/tanpura';
import { getCentsDiff } from '../core/swara';
import { PitchReading } from '../core/types';
import {
  GUITAR_STANDARD_TUNING,
  GUITAR_STARTER_CHORDS,
  GuitarChordSpec,
} from '../instruments/guitar';

interface GuitarStudioViewProps {
  listening: boolean;
  reading: PitchReading | null;
  micError: string | null;
  onToggleListen: () => void;
  onBackToBansuri: () => void;
}

function ChordCard({ chord }: { chord: GuitarChordSpec }) {
  const stringXs = [24, 42, 60, 78, 96, 114];
  const fretYs = [32, 54, 76, 98, 120];

  return (
    <div className="rounded-2xl border border-sand bg-white/95 p-4 shadow-soft">
      <div className="mb-2 flex items-center justify-between">
        <span className="font-display text-lg font-semibold text-ink">{chord.name}</span>
        <span className="rounded-full bg-sand px-2 py-0.5 text-[10px] font-semibold text-bamboo-700">
          {chord.difficulty}
        </span>
      </div>
      <svg viewBox="0 0 138 136" className="mx-auto h-36 w-36">
        {/* Nut */}
        <rect x="23" y="28" width="92" height="5" fill="#1C1917" rx="1" />
        {/* Fret lines */}
        {fretYs.map((y, i) => (
          <line key={i} x1="24" y1={y} x2="114" y2={y} stroke="#D4B47C" strokeWidth="1.4" />
        ))}
        {/* Vertical strings */}
        {stringXs.map((x, i) => (
          <line
            key={i}
            x1={x}
            y1="30"
            x2={x}
            y2="120"
            stroke="#5C3D16"
            strokeWidth={i < 3 ? 1.8 : 1.1}
          />
        ))}
        {/* Open / mute / finger markers */}
        {chord.frets.map((fret, sIdx) => {
          const x = stringXs[sIdx];
          if (fret === -1) {
            return (
              <text
                key={sIdx}
                x={x}
                y="19"
                textAnchor="middle"
                className="fill-rose-500 text-[11px] font-bold"
              >
                ×
              </text>
            );
          }
          if (fret === 0) {
            return (
              <circle
                key={sIdx}
                cx={x}
                cy="15"
                r="4.5"
                fill="none"
                stroke="#059669"
                strokeWidth="1.6"
              />
            );
          }
          const y = 32 + (fret - 0.5) * 22;
          return <circle key={sIdx} cx={x} cy={y} r="7" fill="#D97706" />;
        })}
      </svg>
    </div>
  );
}

export function GuitarStudioView({
  listening,
  reading,
  micError,
  onToggleListen,
  onBackToBansuri,
}: GuitarStudioViewProps) {
  // Match detected frequency to closest standard guitar string
  const matchedString = (() => {
    if (!reading) return null;
    let best = GUITAR_STANDARD_TUNING[0];
    let bestCents = Infinity;
    for (const s of GUITAR_STANDARD_TUNING) {
      const c = getCentsDiff(reading.frequencyHz, s.frequencyHz);
      if (Math.abs(c) < Math.abs(bestCents)) {
        best = s;
        bestCents = c;
      }
    }
    return { string: best, cents: bestCents };
  })();

  const inTune = matchedString && Math.abs(matchedString.cents) <= 15;

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-bamboo-300/40 bg-white/95 p-6 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="rounded-full bg-saffron-100 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-saffron-700">
              Phase N Preview · Guitar
            </span>
            <h2 className="mt-2 font-display text-2xl font-semibold text-ink sm:text-3xl">
              Guitar Studio
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Sharing SwaraVadana&apos;s pitch engine — standard 6-string tuner and starter open
              chords.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackToBansuri}
              className="rounded-full border border-bamboo-300/60 bg-cream px-4 py-2 text-xs font-semibold text-ink hover:bg-sand"
            >
              Back to Bansuri
            </button>
            <button
              type="button"
              onClick={onToggleListen}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                listening
                  ? 'bg-rose-600 text-white hover:bg-rose-700'
                  : 'bg-ink text-cream hover:bg-stone-800'
              }`}
            >
              {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              {listening ? 'Stop Tuner' : 'Start Tuner'}
            </button>
          </div>
        </div>

        {micError && (
          <p className="mt-3 rounded-xl bg-rose-50 px-4 py-2 text-xs text-rose-700">{micError}</p>
        )}

        {/* 6-String Tuner Strip */}
        <div className="mt-5 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
          {GUITAR_STANDARD_TUNING.map((str) => {
            const isActive = matchedString?.string.number === str.number;
            return (
              <button
                key={str.number}
                type="button"
                onClick={() => tanpura.playReferenceTone(str.frequencyHz, 1.3)}
                className={`flex flex-col items-center rounded-2xl border p-3 transition ${
                  isActive
                    ? inTune
                      ? 'border-jade-500 bg-jade-50 text-jade-700 shadow-sm'
                      : 'border-saffron-500 bg-saffron-50 text-saffron-700'
                    : 'border-sand bg-cream/60 text-ink hover:border-bamboo-300'
                }`}
              >
                <span className="text-[10px] font-medium text-stone-400">String {str.number}</span>
                <span className="mt-0.5 font-display text-2xl font-semibold">{str.note}</span>
                <span className="mt-0.5 inline-flex items-center gap-1 font-mono text-[10px] text-stone-500">
                  <Volume2 className="h-3 w-3" /> {str.frequencyHz.toFixed(0)} Hz
                </span>
              </button>
            );
          })}
        </div>

        {matchedString && (
          <p className="mt-3 text-center font-mono text-xs text-stone-600">
            Heard <strong>{reading!.frequencyHz.toFixed(1)} Hz</strong> → String{' '}
            {matchedString.string.number} ({matchedString.string.note}) ·{' '}
            <span className={inTune ? 'font-bold text-jade-600' : 'font-bold text-saffron-700'}>
              {matchedString.cents >= 0 ? '+' : ''}
              {Math.round(matchedString.cents)}¢ {inTune ? '(In Tune!)' : matchedString.cents < 0 ? '(Tune Up)' : '(Tune Down)'}
            </span>
          </p>
        )}
      </div>

      {/* Starter Open Chords */}
      <div>
        <h3 className="mb-3 font-display text-xl font-semibold text-ink">Starter Open Chords</h3>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {GUITAR_STARTER_CHORDS.map((chord) => (
            <ChordCard key={chord.id} chord={chord} />
          ))}
        </div>
      </div>
    </div>
  );
}
