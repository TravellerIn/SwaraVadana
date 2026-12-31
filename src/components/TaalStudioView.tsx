import { useEffect, useState } from 'react';
import { Pause, Play, Radio, Volume2 } from 'lucide-react';
import { TAAL_PRESETS, taalEngine, TaalSpec } from '../audio/taalEngine';
import { AppSettings, DroneMode } from '../core/types';

interface TaalStudioViewProps {
  settings: AppSettings;
  saHz: number;
  scaleLabel: string;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

export function TaalStudioView({
  settings,
  saHz,
  scaleLabel,
  onUpdateSettings,
}: TaalStudioViewProps) {
  const [selectedTaalId, setSelectedTaalId] = useState(TAAL_PRESETS[0].id);
  const [bpm, setBpm] = useState(90);
  const [volume, setVolume] = useState(0.5);
  const [playing, setPlaying] = useState(false);
  const [activeBeat, setActiveBeat] = useState(-1);

  const taal: TaalSpec = TAAL_PRESETS.find((t) => t.id === selectedTaalId) ?? TAAL_PRESETS[0];

  // Sync engine params when BPM/taal/volume changes while playing
  useEffect(() => {
    if (playing) {
      taalEngine.update(taal, bpm, volume);
    }
  }, [taal, bpm, volume, playing]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      taalEngine.stop();
    };
  }, []);

  const toggleTaal = () => {
    if (playing) {
      taalEngine.stop();
      setPlaying(false);
      setActiveBeat(-1);
    } else {
      setPlaying(true);
      taalEngine.start(taal, bpm, volume, (idx) => setActiveBeat(idx));
    }
  };

  // Beat wheel geometry
  const cx = 160;
  const cy = 160;
  const wheelR = 118;

  const activeBol = activeBeat >= 0 ? taal.bols[activeBeat] : null;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px]">
      {/* Left: Circular Tabla / Taal Beat Wheel */}
      <div className="rounded-3xl border border-bamboo-300/40 bg-white/95 p-6 shadow-soft">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="rounded-full bg-saffron-100 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-saffron-700">
              Rhythm &amp; Drone Studio
            </span>
            <h2 className="mt-2 font-display text-2xl font-semibold text-ink">
              {taal.name} ({taal.beats} beats)
            </h2>
            <p className="mt-0.5 text-sm text-stone-500">{taal.feel}</p>
          </div>

          <button
            type="button"
            onClick={toggleTaal}
            className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition ${
              playing
                ? 'bg-saffron-600 text-white shadow-sm hover:bg-saffron-700'
                : 'bg-ink text-cream hover:bg-stone-800'
            }`}
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
            {playing ? 'Stop Taal' : 'Start Taal'}
          </button>
        </div>

        {/* Taal preset pills */}
        <div className="mt-4 flex flex-wrap gap-2">
          {TAAL_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setSelectedTaalId(preset.id)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                selectedTaalId === preset.id
                  ? 'border-saffron-500 bg-saffron-50 text-saffron-700'
                  : 'border-sand bg-cream text-stone-600 hover:border-bamboo-300'
              }`}
            >
              {preset.name} ({preset.beats})
            </button>
          ))}
        </div>

        {/* Circular SVG Beat Wheel */}
        <div className="mt-6 flex flex-col items-center">
          <svg viewBox="0 0 320 320" className="h-72 w-72 sm:h-80 sm:w-80">
            <circle
              cx={cx}
              cy={cy}
              r={wheelR}
              fill="none"
              stroke="#EFE3CB"
              strokeWidth="3"
              strokeDasharray="6 6"
            />

            {/* Center readout */}
            <text
              x={cx}
              y={cy - 8}
              textAnchor="middle"
              className="fill-ink font-display text-3xl font-semibold"
            >
              {activeBeat >= 0 ? activeBeat + 1 : taal.beats}
            </text>
            <text
              x={cx}
              y={cy + 16}
              textAnchor="middle"
              className="fill-saffron-700 text-sm font-semibold"
            >
              {activeBol ?? 'Ready'}
            </text>
            <text
              x={cx}
              y={cy + 34}
              textAnchor="middle"
              className="fill-stone-400 font-mono text-[11px]"
            >
              {bpm} BPM
            </text>

            {/* Beats around the circle */}
            {Array.from({ length: taal.beats }).map((_, idx) => {
              const angle = (idx / taal.beats) * Math.PI * 2 - Math.PI / 2;
              const bx = cx + wheelR * Math.cos(angle);
              const by = cy + wheelR * Math.sin(angle);
              const oneBased = idx + 1;
              const isSam = oneBased === 1;
              const isKhali = taal.khali.includes(oneBased);
              const isTali = taal.tali.includes(oneBased);
              const isActive = idx === activeBeat;

              return (
                <g key={idx}>
                  <circle
                    cx={bx}
                    cy={by}
                    r={isActive ? 22 : isSam ? 18 : 14}
                    fill={
                      isActive
                        ? '#D97706'
                        : isSam
                          ? '#1C1917'
                          : isKhali
                            ? '#FAF6F0'
                            : isTali
                              ? '#EFE3CB'
                              : '#FFFFFF'
                    }
                    stroke={isActive ? '#B45309' : isSam ? '#1C1917' : '#A67C3D'}
                    strokeWidth={isSam || isActive ? 2.2 : 1.2}
                    className="transition-all duration-100"
                  />
                  <text
                    x={bx}
                    y={by + 4}
                    textAnchor="middle"
                    className={`font-mono text-[11px] font-semibold ${
                      isActive || isSam ? 'fill-white' : 'fill-ink'
                    }`}
                  >
                    {oneBased}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Tempo controls */}
          <div className="mt-4 flex w-full max-w-md flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setBpm((b) => Math.max(40, Math.round(b / 2)))}
              className="rounded-lg border border-sand bg-cream px-2.5 py-1 font-mono text-xs font-semibold hover:bg-sand"
            >
              ½×
            </button>
            <button
              type="button"
              onClick={() => setBpm((b) => Math.max(40, b - 5))}
              className="rounded-lg border border-sand bg-cream px-2.5 py-1 font-mono text-xs font-semibold hover:bg-sand"
            >
              −5
            </button>
            <input
              type="range"
              min={40}
              max={220}
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              className="w-40 accent-saffron-500"
            />
            <button
              type="button"
              onClick={() => setBpm((b) => Math.min(220, b + 5))}
              className="rounded-lg border border-sand bg-cream px-2.5 py-1 font-mono text-xs font-semibold hover:bg-sand"
            >
              +5
            </button>
            <button
              type="button"
              onClick={() => setBpm((b) => Math.min(220, b * 2))}
              className="rounded-lg border border-sand bg-cream px-2.5 py-1 font-mono text-xs font-semibold hover:bg-sand"
            >
              2×
            </button>
          </div>

          <div className="mt-3 flex w-full max-w-xs items-center gap-2 text-xs text-stone-500">
            <Volume2 className="h-3.5 w-3.5" />
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="flex-1 accent-saffron-500"
            />
          </div>
        </div>
      </div>

      {/* Right: Tanpura & Surpeti Drone Control Panel */}
      <div className="space-y-4">
        <div className="rounded-3xl border border-bamboo-300/40 bg-white/95 p-5 shadow-soft">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-ink">Drone Studio</h3>
            <button
              type="button"
              onClick={() => onUpdateSettings({ droneEnabled: !settings.droneEnabled })}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                settings.droneEnabled
                  ? 'bg-saffron-500 text-white shadow-sm'
                  : 'bg-ink text-cream hover:bg-stone-800'
              }`}
            >
              <Radio className={`h-3.5 w-3.5 ${settings.droneEnabled ? 'animate-pulse' : ''}`} />
              {settings.droneEnabled ? 'Drone On' : 'Drone Off'}
            </button>
          </div>

          <p className="mt-1 text-xs text-stone-500">
            Tuned to <strong>{scaleLabel}</strong> (Sa = {saHz.toFixed(1)} Hz).
          </p>

          {/* Tanpura vs Surpeti Mode */}
          <div className="mt-4">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
              Drone Mode
            </span>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'tanpura', label: 'Tanpura', desc: 'Cyclic Pa–Sa–Sa–Sa' },
                  { id: 'surpeti', label: 'Surpeti', desc: 'Single steady Sa note' },
                ] as { id: DroneMode; label: string; desc: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onUpdateSettings({ droneMode: m.id })}
                  className={`rounded-xl border p-3 text-left transition ${
                    settings.droneMode === m.id
                      ? 'border-saffron-500 bg-saffron-50 text-saffron-800'
                      : 'border-sand bg-cream/60 text-stone-600 hover:border-bamboo-300'
                  }`}
                >
                  <div className="text-xs font-semibold">{m.label}</div>
                  <div className="mt-0.5 text-[10px] opacity-80">{m.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {settings.droneMode === 'tanpura' && (
            <div className="mt-4">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                First String
              </span>
              <div className="mt-2 flex gap-2">
                {(['Pa', 'Ma', 'Ni'] as const).map((str) => (
                  <button
                    key={str}
                    type="button"
                    onClick={() => onUpdateSettings({ tanpuraSecondString: str })}
                    className={`flex-1 rounded-xl py-2 text-xs font-semibold transition ${
                      settings.tanpuraSecondString === str
                        ? 'bg-ink text-cream'
                        : 'bg-sand text-stone-600 hover:bg-bamboo-100'
                    }`}
                  >
                    {str}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-4">
            <div className="flex justify-between text-xs text-stone-600">
              <span>Drone Volume</span>
              <span className="font-mono">{Math.round(settings.droneVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.05}
              max={0.6}
              step={0.05}
              value={settings.droneVolume}
              onChange={(e) => onUpdateSettings({ droneVolume: Number(e.target.value) })}
              className="mt-1.5 w-full accent-saffron-500"
            />
          </div>

          <p className="mt-4 rounded-xl bg-cream/80 p-3 text-[11px] leading-relaxed text-stone-500">
            <strong>Tip:</strong> Use <strong>Surpeti</strong> (single steady Sa) when dialing in
            your lip angle, and <strong>Tanpura</strong> for alankars and ragas. Wear headphones if
            scoring with the mic!
          </p>
        </div>

        {/* Bol Legend */}
        <div className="rounded-2xl border border-sand bg-white/80 p-4 text-xs text-stone-600">
          <div className="mb-2 font-semibold text-ink">Beat Wheel Key</div>
          <div className="flex flex-wrap gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full bg-ink" /> Sam (Beat 1)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full border border-bamboo-500 bg-bamboo-100" /> Tali
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-full border border-bamboo-500 bg-cream" /> Khali
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
