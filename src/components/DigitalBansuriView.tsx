import { useCallback, useEffect, useMemo, useState } from 'react';
import { Keyboard, Volume2, Wind } from 'lucide-react';
import { tanpura } from '../audio/tanpura';
import {
  formatSwaraLabel,
  getSwara,
  getSwaraFrequency,
  getWesternNoteName,
} from '../core/swara';
import { BlowIntensity, HoleState, ScriptMode } from '../core/types';
import { BANSURI_FINGERINGS, getBansuriFingering } from '../instruments/bansuri/fingering';

interface DigitalBansuriViewProps {
  saHz: number;
  scriptMode: ScriptMode;
  scaleLabel: string;
}

const KEY_TO_SWARA: Record<string, string> = {
  z: 'P.',
  x: 'D.',
  c: 'N.',
  a: 'S',
  w: 'r',
  s: 'R',
  e: 'g',
  d: 'G',
  f: 'm',
  t: 'M',
  g: 'P',
  y: 'd',
  h: 'D',
  u: 'n',
  j: 'N',
  k: "S'",
  l: "R'",
  ';': "G'",
};

const PLAYABLE_SWARAS = [
  'P.', 'D.', 'N.',
  'S', 'r', 'R', 'g', 'G', 'm', 'M', 'P', 'd', 'D', 'n', 'N',
  "S'", "R'", "G'",
];

function cycleHole(state: HoleState): HoleState {
  if (state === 'closed') return 'half';
  if (state === 'half') return 'open';
  return 'closed';
}

export function DigitalBansuriView({ saHz, scriptMode, scaleLabel }: DigitalBansuriViewProps) {
  const [holes, setHoles] = useState<[HoleState, HoleState, HoleState, HoleState, HoleState, HoleState]>([
    'closed', 'closed', 'closed', 'open', 'open', 'open',
  ]);
  const [blowing, setBlowing] = useState<BlowIntensity>('medium');
  const [lastNoteId, setLastNoteId] = useState<string>('S');

  // Reverse-match current holes + blowing to the closest known Bansuri fingering
  const matchedSwaraId = useMemo(() => {
    const entries = Object.values(BANSURI_FINGERINGS);
    const exact = entries.find(
      (f) => f.blowing === blowing && f.holes.every((h, i) => h === holes[i])
    );
    if (exact) return exact.swaraId;
    const sameHoles = entries.find((f) => f.holes.every((h, i) => h === holes[i]));
    return sameHoles?.swaraId ?? null;
  }, [holes, blowing]);

  const activeSwaraId = matchedSwaraId ?? lastNoteId;
  const activeSwara = getSwara(activeSwaraId);
  const activeFingering = getBansuriFingering(activeSwaraId);
  const activeFreq = getSwaraFrequency(activeSwaraId, saHz);

  const playSwara = useCallback(
    (swaraId: string) => {
      const f = getBansuriFingering(swaraId);
      setHoles([...f.holes] as [HoleState, HoleState, HoleState, HoleState, HoleState, HoleState]);
      setBlowing(f.blowing);
      setLastNoteId(swaraId);
      tanpura.playReferenceTone(getSwaraFrequency(swaraId, saHz), 0.9);
    },
    [saHz]
  );

  const toggleHoleAt = useCallback(
    (idx: number) => {
      setHoles((prev) => {
        const next = [...prev] as [HoleState, HoleState, HoleState, HoleState, HoleState, HoleState];
        next[idx] = cycleHole(prev[idx]);
        // Try playing the newly formed note if recognized
        const entries = Object.values(BANSURI_FINGERINGS);
        const match =
          entries.find((f) => f.blowing === blowing && f.holes.every((h, i) => h === next[i])) ??
          entries.find((f) => f.holes.every((h, i) => h === next[i]));
        if (match) {
          setLastNoteId(match.swaraId);
          tanpura.playReferenceTone(getSwaraFrequency(match.swaraId, saHz), 0.8);
        }
        return next;
      });
    },
    [blowing, saHz]
  );

  // Computer keyboard shortcuts: 1-6 toggle holes, A-K play swaras
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.repeat) return;

      const key = e.key.toLowerCase();
      if (key >= '1' && key <= '6') {
        e.preventDefault();
        toggleHoleAt(Number(key) - 1);
        return;
      }
      if (KEY_TO_SWARA[key]) {
        e.preventDefault();
        playSwara(KEY_TO_SWARA[key]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [playSwara, toggleHoleAt]);

  const holeXs = [210, 260, 310, 378, 428, 478];

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-bamboo-300/40 bg-white/95 p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="rounded-full bg-saffron-100 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-saffron-700">
              Interactive Sandbox
            </span>
            <h2 className="mt-2 font-display text-2xl font-semibold text-ink sm:text-3xl">
              Digital Bansuri
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Click any hole (or press keys <kbd className="rounded bg-sand px-1.5 py-0.5 font-mono text-xs">1–6</kbd>) to cycle Closed → Half → Open, or play the swara keyboard below. Scale: <strong>{scaleLabel}</strong>.
            </p>
          </div>

          <button
            type="button"
            onClick={() => tanpura.playReferenceTone(activeFreq, 1.0)}
            className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-cream transition hover:bg-stone-800"
          >
            <Volume2 className="h-4 w-4 text-saffron-300" />
            Play {formatSwaraLabel(activeSwaraId, scriptMode, saHz)}
          </button>
        </div>

        {/* Breath / Octave intensity selector */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-500">
            <Wind className="h-3.5 w-3.5" /> Breath:
          </span>
          {(
            [
              { id: 'soft', label: 'Soft (Mandra)' },
              { id: 'medium', label: 'Medium (Madhya)' },
              { id: 'strong', label: 'Strong (Taar / Pa–Ni)' },
            ] as { id: BlowIntensity; label: string }[]
          ).map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setBlowing(b.id)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                blowing === b.id
                  ? 'border-saffron-500 bg-saffron-50 text-saffron-700'
                  : 'border-sand bg-cream text-stone-600 hover:border-bamboo-300'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>

        {/* Interactive 6-hole SVG Bansuri */}
        <div className="mt-5 rounded-2xl border border-sand bg-cream/60 p-4">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2.5">
              <span className="font-display text-3xl font-semibold text-ink">
                {matchedSwaraId ? formatSwaraLabel(activeSwaraId, scriptMode, saHz) : 'Custom'}
              </span>
              <span className="text-lg text-bamboo-700/80">{activeSwara.devanagari}</span>
              <span className="text-xs font-medium text-stone-500">
                {matchedSwaraId
                  ? `${activeSwara.fullName} · ${getWesternNoteName(activeSwaraId, saHz, true)} · ${activeFreq.toFixed(1)} Hz`
                  : 'Not a standard single-swara fingering — keep exploring!'}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <svg viewBox="0 0 560 130" className="h-auto w-full min-w-[320px] select-none">
              <defs>
                <linearGradient id="digitalBambooBody" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#F0DFB8" />
                  <stop offset="32%" stopColor="#DCBA7B" />
                  <stop offset="72%" stopColor="#B88B48" />
                  <stop offset="100%" stopColor="#8C632B" />
                </linearGradient>
                <clipPath id="digitalHalfClipLeft">
                  <rect x="-15" y="-15" width="15" height="30" />
                </clipPath>
              </defs>

              <g
                fill="none"
                stroke={blowing === 'strong' ? '#0D9488' : '#059669'}
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path
                  d="M 88 22 Q 96 36 96 47"
                  className={
                    blowing === 'strong'
                      ? 'animate-breath-fast'
                      : blowing === 'soft'
                        ? 'animate-breath-slow'
                        : 'animate-breath'
                  }
                />
                <path
                  d="M 98 16 Q 100 32 100 47"
                  className={
                    blowing === 'strong'
                      ? 'animate-breath-fast'
                      : blowing === 'soft'
                        ? 'animate-breath-slow'
                        : 'animate-breath'
                  }
                />
                <path
                  d="M 108 22 Q 104 36 104 47"
                  className={
                    blowing === 'strong'
                      ? 'animate-breath-fast'
                      : blowing === 'soft'
                        ? 'animate-breath-slow'
                        : 'animate-breath'
                  }
                />
              </g>

              <rect
                x="40"
                y="46"
                width="495"
                height="40"
                rx="11"
                fill="url(#digitalBambooBody)"
                stroke="#7A5423"
                strokeWidth="1.4"
              />
              <rect x="46" y="51" width="483" height="6" rx="3" fill="#FFF8E6" opacity="0.4" />
              <rect x="155" y="45" width="10" height="42" fill="#8B2E2E" opacity="0.9" rx="1" />
              <rect x="167" y="45" width="3" height="42" fill="#D97706" opacity="0.9" />
              <rect x="342" y="45" width="6" height="42" fill="#8B2E2E" opacity="0.88" rx="1" />
              <rect x="510" y="45" width="8" height="42" fill="#8B2E2E" opacity="0.85" rx="1" />
              <ellipse cx="40" cy="66" rx="5" ry="20" fill="#5C3D16" />
              <ellipse cx="535" cy="66" rx="5" ry="20" fill="#472E10" />
              <ellipse cx="100" cy="66" rx="11" ry="8.5" fill="#2A1D0D" stroke="#6E4E22" strokeWidth="1.5" />

              {holeXs.map((hx, idx) => {
                const state = holes[idx];
                return (
                  <g
                    key={idx}
                    transform={`translate(${hx}, 66)`}
                    onClick={() => toggleHoleAt(idx)}
                    className="cursor-pointer transition-transform hover:scale-110"
                  >
                    <circle r="14" fill="transparent" />
                    <circle r="12.5" fill="#FAF6F0" stroke="#5C3D16" strokeWidth="2" />
                    {state === 'closed' && <circle r="11" fill="#1C1917" />}
                    {state === 'half' && (
                      <g>
                        <circle r="11" fill="#1C1917" clipPath="url(#digitalHalfClipLeft)" />
                        <line x1="0" y1="-11" x2="0" y2="11" stroke="#0D9488" strokeWidth="1.6" />
                      </g>
                    )}
                    <text
                      y="-26"
                      textAnchor="middle"
                      className="fill-stone-600 text-[10px] font-mono font-semibold"
                    >
                      {idx + 1}
                    </text>
                    <text
                      y="36"
                      textAnchor="middle"
                      className="fill-stone-500 text-[9px] font-medium capitalize"
                    >
                      {state}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {matchedSwaraId && (
            <p className="mt-2 border-t border-sand pt-2.5 text-xs text-stone-600">
              {activeFingering.tip}
            </p>
          )}
        </div>

        {/* Playable 3-octave swara strip */}
        <div className="mt-5">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-stone-500">
              <Keyboard className="h-3.5 w-3.5" /> Playable Swaras (Mandra · Madhya · Taar)
            </span>
            <span className="hidden text-[11px] text-stone-400 sm:inline">
              Keys: Z/X/C (low) · A–K (mid) · L/; (high)
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-9">
            {PLAYABLE_SWARAS.map((swaraId) => {
              const swara = getSwara(swaraId);
              const isSelected = activeSwaraId === swaraId && matchedSwaraId !== null;
              const isKomal = swara.variant === 'komal' || swara.variant === 'tivra';
              return (
                <button
                  key={swaraId}
                  type="button"
                  onClick={() => playSwara(swaraId)}
                  className={`flex flex-col items-center rounded-xl border px-2 py-2.5 transition active:scale-95 ${
                    isSelected
                      ? 'border-saffron-500 bg-ink text-cream shadow-sm'
                      : isKomal
                        ? 'border-bamboo-300/60 bg-sand/70 text-bamboo-700 hover:border-saffron-400'
                        : 'border-sand bg-cream text-ink hover:border-saffron-400 hover:bg-saffron-50'
                  }`}
                >
                  <span className="font-display text-base font-semibold">
                    {formatSwaraLabel(swaraId, scriptMode, saHz)}
                  </span>
                  <span className="mt-0.5 text-[10px] opacity-75">
                    {getWesternNoteName(swaraId, saHz, true)}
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
