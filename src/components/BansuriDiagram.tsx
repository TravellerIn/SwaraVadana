import { useEffect, useState } from 'react';
import { Square, Volume2, Wind } from 'lucide-react';
import { formatSwaraLabel, getSwara, getSwaraFrequency, getWesternNoteName } from '../core/swara';
import { HoleState, ScriptMode } from '../core/types';
import { getBansuriFingering } from '../instruments/bansuri/fingering';
import { BANSURI_MEDIA_SLOTS } from '../instruments/bansuri/media';
import { tanpura } from '../audio/tanpura';

interface BansuriDiagramProps {
  swaraId: string;
  saHz: number;
  scriptMode?: ScriptMode;
  compact?: boolean;
  showTip?: boolean;
  active?: boolean;
}

function holeLabel(state: HoleState): string {
  if (state === 'closed') return 'Closed';
  if (state === 'half') return 'Half';
  return 'Open';
}

export function BansuriDiagram({
  swaraId,
  saHz,
  scriptMode = 'sargam',
  compact = false,
  showTip = true,
  active = false,
}: BansuriDiagramProps) {
  const swara = getSwara(swaraId);
  const fingering = getBansuriFingering(swaraId);
  const mediaSlot = BANSURI_MEDIA_SLOTS[swaraId] ?? (fingering.mediaUrl ? { url: fingering.mediaUrl, type: fingering.mediaType ?? 'gif' } : undefined);
  const freqHz = getSwaraFrequency(swaraId, saHz);
  const primaryLabel = formatSwaraLabel(swaraId, scriptMode, saHz);
  const westernLabel = getWesternNoteName(swaraId, saHz, true);
  const [holding, setHolding] = useState(false);

  // Stop sustained tone if note/scale changes or component unmounts
  useEffect(() => {
    setHolding(false);
    return () => {
      tanpura.stopSustainedTone();
    };
  }, [swaraId, saHz]);

  const toggleHold = () => {
    if (holding) {
      tanpura.stopSustainedTone();
      setHolding(false);
    } else {
      tanpura.startSustainedTone(freqHz);
      setHolding(true);
    }
  };

  const breathClass =
    fingering.blowing === 'strong'
      ? 'animate-breath-fast'
      : fingering.blowing === 'soft'
        ? 'animate-breath-slow'
        : 'animate-breath';

  const breathLabel =
    fingering.blowing === 'strong'
      ? 'Focused / Stronger breath'
      : fingering.blowing === 'soft'
        ? 'Gentle / Soft breath'
        : 'Steady / Medium breath';

  const breathBars = fingering.blowing === 'strong' ? 3 : fingering.blowing === 'medium' ? 2 : 1;

  // Hole X positions along horizontal bamboo body (viewBox 0 0 560 120)
  const holeXs = [210, 260, 310, 378, 428, 478];

  return (
    <div
      className={`rounded-2xl border bg-white/90 transition-all ${
        active
          ? 'border-saffron-400 shadow-card ring-2 ring-saffron-200/70'
          : 'border-bamboo-300/40 shadow-soft'
      } ${compact ? 'p-3.5' : 'p-5'}`}
    >
      {/* Header row */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-baseline gap-2.5">
          <span className="font-display text-2xl font-semibold text-ink">{primaryLabel}</span>
          <span className="text-sm text-bamboo-700/80">
            {scriptMode === 'devanagari' ? swara.label : swara.devanagari}
          </span>
          <span className="text-xs font-medium text-stone-500">
            {swara.fullName} · {westernLabel} · {freqHz.toFixed(1)} Hz
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
              fingering.blowing === 'strong'
                ? 'bg-saffron-100 text-saffron-700'
                : fingering.blowing === 'soft'
                  ? 'bg-jade-50 text-jade-700'
                  : 'bg-sand text-bamboo-700'
            }`}
            title={breathLabel}
          >
            <Wind className="h-3.5 w-3.5" />
            <span>{fingering.blowing.charAt(0).toUpperCase() + fingering.blowing.slice(1)}</span>
            <span className="ml-0.5 flex items-end gap-0.5">
              {[1, 2, 3].map((lvl) => (
                <span
                  key={lvl}
                  className={`w-1 rounded-full ${
                    lvl <= breathBars ? 'bg-current' : 'bg-current/20'
                  }`}
                  style={{ height: `${lvl * 3 + 3}px` }}
                />
              ))}
            </span>
          </span>

          <button
            type="button"
            onClick={() => {
              if (holding) {
                tanpura.stopSustainedTone();
                setHolding(false);
              }
              tanpura.playReferenceTone(freqHz);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-bamboo-300/60 bg-cream px-3 py-1 text-xs font-medium text-ink transition hover:border-saffron-400 hover:bg-saffron-50"
            title="Play a short reference tone"
          >
            <Volume2 className="h-3.5 w-3.5 text-saffron-600" />
            Hear
          </button>

          <button
            type="button"
            onClick={toggleHold}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition ${
              holding
                ? 'border-saffron-500 bg-saffron-500 text-white shadow-sm'
                : 'border-bamboo-300/60 bg-white text-ink hover:border-saffron-400 hover:bg-saffron-50'
            }`}
            title="Hold this note continuously to match it by ear"
          >
            {holding ? (
              <>
                <Square className="h-3 w-3 fill-current" />
                Stop
              </>
            ) : (
              'Hold Tone'
            )}
          </button>
        </div>
      </div>

      {/* Optional future GIF/video media slot (configured in media.ts or fingering.ts) */}
      {mediaSlot ? (
        <div className="mb-3 overflow-hidden rounded-xl border border-sand bg-cream">
          {mediaSlot.type === 'video' ? (
            <video
              src={mediaSlot.url}
              autoPlay
              loop
              muted
              playsInline
              className="h-44 w-full object-cover"
            />
          ) : (
            <img
              src={mediaSlot.url}
              alt={`How to play ${swara.fullName} on bansuri`}
              className="h-44 w-full object-cover"
            />
          )}
        </div>
      ) : null}

      {/* Animated 6-hole Bansuri SVG */}
      <div className="relative overflow-x-auto">
        <svg
          viewBox="0 0 560 120"
          className="h-auto w-full min-w-[300px]"
          role="img"
          aria-label={`6-hole bansuri fingering for ${swara.fullName}`}
        >
          <defs>
            <linearGradient id="bambooBody" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#F0DFB8" />
              <stop offset="32%" stopColor="#DCBA7B" />
              <stop offset="72%" stopColor="#B88B48" />
              <stop offset="100%" stopColor="#8C632B" />
            </linearGradient>
            <linearGradient id="bambooNode" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#C9A260" />
              <stop offset="50%" stopColor="#7A5423" />
              <stop offset="100%" stopColor="#5C3D16" />
            </linearGradient>
            <clipPath id="halfClipLeft">
              <rect x="-15" y="-15" width="15" height="30" />
            </clipPath>
          </defs>

          {/* Animated breath airflow lines pointing into blow hole */}
          <g fill="none" stroke={fingering.blowing === 'strong' ? '#D97706' : '#059669'} strokeWidth="2" strokeLinecap="round">
            <path d="M 88 22 Q 96 36 96 47" className={breathClass} />
            <path d="M 98 16 Q 100 32 100 47" className={breathClass} />
            <path d="M 108 22 Q 104 36 104 47" className={breathClass} />
          </g>
          <text
            x="100"
            y="14"
            textAnchor="middle"
            className="fill-stone-500 text-[9px] font-medium uppercase tracking-wider"
          >
            Blow
          </text>

          {/* Bamboo tube */}
          <rect
            x="40"
            y="46"
            width="495"
            height="36"
            rx="10"
            fill="url(#bambooBody)"
            stroke="#7A5423"
            strokeWidth="1.2"
          />

          {/* Subtle glossy highlight */}
          <rect x="46" y="51" width="483" height="6" rx="3" fill="#FFF8E6" opacity="0.38" />

          {/* Decorative silk binding threads (classical bansuri bands) */}
          <rect x="155" y="45" width="10" height="38" fill="#8B2E2E" opacity="0.9" rx="1" />
          <rect x="167" y="45" width="3" height="38" fill="#D97706" opacity="0.9" />
          <rect x="342" y="45" width="6" height="38" fill="#8B2E2E" opacity="0.88" rx="1" />
          <rect x="510" y="45" width="8" height="38" fill="#8B2E2E" opacity="0.85" rx="1" />

          {/* End caps */}
          <ellipse cx="40" cy="64" rx="5" ry="18" fill="#5C3D16" />
          <ellipse cx="535" cy="64" rx="5" ry="18" fill="#472E10" />

          {/* Embouchure / Blowing hole */}
          <ellipse cx="100" cy="64" rx="11" ry="8.5" fill="#2A1D0D" stroke="#6E4E22" strokeWidth="1.5" />

          {/* Hand divider labels */}
          <text x="260" y="108" textAnchor="middle" className="fill-stone-500 text-[9px] font-medium">
            Left Hand (1–3)
          </text>
          <text x="428" y="108" textAnchor="middle" className="fill-stone-500 text-[9px] font-medium">
            Right Hand (4–6)
          </text>

          {/* 6 Fingering holes */}
          {holeXs.map((hx, idx) => {
            const state = fingering.holes[idx];
            return (
              <g key={idx} transform={`translate(${hx}, 64)`}>
                {/* Open hole base */}
                <circle r="11.5" fill="#FAF6F0" stroke="#5C3D16" strokeWidth="1.8" />

                {/* Closed state: solid warm ink dot */}
                {state === 'closed' && (
                  <circle r="10.2" fill="#1C1917" />
                )}

                {/* Half state: left half covered */}
                {state === 'half' && (
                  <g>
                    <circle r="10.2" fill="#1C1917" clipPath="url(#halfClipLeft)" />
                    <line x1="0" y1="-10" x2="0" y2="10" stroke="#D97706" strokeWidth="1.5" />
                  </g>
                )}

                {/* Subtle hole number above tube */}
                <text
                  y="-24"
                  textAnchor="middle"
                  className="fill-stone-500 text-[9.5px] font-mono"
                >
                  {idx + 1}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Hole state pills + posture tip */}
      {showTip && (
        <div className="mt-2 flex flex-col gap-2 border-t border-sand pt-2.5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-relaxed text-stone-600">{fingering.tip}</p>
          <div className="flex shrink-0 items-center gap-1.5 text-[10px] font-medium text-stone-500">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-ink" /> Closed
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full border border-ink bg-gradient-to-r from-ink from-50% to-white to-50%" />{' '}
              Half
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full border border-bamboo-700 bg-cream" /> Open
            </span>
          </div>
        </div>
      )}

      {/* Compact screen-reader legend */}
      <span className="sr-only">
        Holes: {fingering.holes.map((h, i) => `Hole ${i + 1} ${holeLabel(h)}`).join(', ')}.
      </span>
    </div>
  );
}
