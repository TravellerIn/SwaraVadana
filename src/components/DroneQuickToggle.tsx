import { Radio } from 'lucide-react';
import { DroneMode } from '../core/types';

interface DroneQuickToggleProps {
  enabled: boolean;
  mode: DroneMode;
  onToggleEnabled: () => void;
  onChangeMode: (mode: DroneMode) => void;
}

export function DroneQuickToggle({
  enabled,
  mode,
  onToggleEnabled,
  onChangeMode,
}: DroneQuickToggleProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal-200/60 bg-teal-50/70 px-3.5 py-2 text-xs">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleEnabled}
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold transition ${
            enabled
              ? 'bg-teal-600 text-white shadow-sm'
              : 'border border-teal-300/70 bg-white text-teal-800 hover:bg-teal-50'
          }`}
        >
          <Radio className={`h-3.5 w-3.5 ${enabled ? 'animate-pulse' : ''}`} />
          {enabled ? 'Drone On' : 'Play Drone'}
        </button>

        <div className="flex items-center rounded-full bg-white/80 p-0.5 text-[11px] font-semibold">
          {(['tanpura', 'surpeti'] as DroneMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => onChangeMode(m)}
              className={`rounded-full px-2.5 py-0.5 capitalize transition ${
                mode === m ? 'bg-ink text-cream' : 'text-stone-500 hover:text-ink'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <span className="text-[11px] text-teal-800/80">
        {enabled
          ? 'Playing in background · use headphones with mic for cleanest readings'
          : 'Turn on Tanpura or single-note Surpeti for riyaz'}
      </span>
    </div>
  );
}
