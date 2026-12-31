import { useRef, useState } from 'react';
import { Download, RotateCcw, Upload, X } from 'lucide-react';
import { AppSettings, ProgressState, TolerancePreset } from '../core/types';
import { TOLERANCE_CENTS } from '../core/swara';
import { BANSURI_SCALES } from '../instruments/bansuri/scales';
import { exportBackupJson, importBackupJson } from '../storage/localStore';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  progress: ProgressState;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onRestoreBackup: (progress: ProgressState, settings: AppSettings) => void;
  onResetProgress: () => void;
}

export function SettingsDrawer({
  open,
  onClose,
  settings,
  progress,
  onUpdateSettings,
  onRestoreBackup,
  onResetProgress,
}: SettingsDrawerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [backupMsg, setBackupMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleExport = () => {
    const json = exportBackupJson(progress, settings);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `swaravadana-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMsg('Backup JSON downloaded (ready for Git or Drive storage).');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const restored = importBackupJson(text);
    if (restored) {
      onRestoreBackup(restored.progress, restored.settings);
      setBackupMsg('Backup restored successfully!');
    } else {
      setBackupMsg('Invalid backup file.');
    }
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/30 backdrop-blur-[2px]">
      <div className="flex h-full w-full max-w-md flex-col bg-cream shadow-2xl">
        <div className="flex items-center justify-between border-b border-sand px-6 py-4">
          <h2 className="font-display text-xl font-semibold text-ink">Studio Settings</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-stone-500 transition hover:bg-sand hover:text-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Base Scale */}
          <section>
            <label className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Bansuri Base Scale (Sa)
            </label>
            <select
              value={settings.scaleId}
              onChange={(e) => onUpdateSettings({ scaleId: e.target.value })}
              className="mt-2 w-full rounded-xl border border-bamboo-300/60 bg-white px-3.5 py-2.5 text-sm font-medium text-ink focus:border-saffron-500 focus:outline-none"
            >
              {BANSURI_SCALES.map((scale) => (
                <option key={scale.id} value={scale.id}>
                  {scale.label} — {scale.subtitle}
                </option>
              ))}
            </select>
          </section>

          {/* Pitch Tolerance */}
          <section>
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Pitch Accuracy Tolerance
            </span>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(['beginner', 'standard', 'strict'] as TolerancePreset[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onUpdateSettings({ tolerancePreset: preset })}
                  className={`rounded-xl border px-2 py-2.5 text-center transition ${
                    settings.tolerancePreset === preset
                      ? 'border-saffron-500 bg-saffron-50 text-saffron-700'
                      : 'border-sand bg-white text-stone-600 hover:border-bamboo-300'
                  }`}
                >
                  <div className="text-xs font-semibold capitalize">{preset}</div>
                  <div className="font-mono text-[11px] opacity-80">±{TOLERANCE_CENTS[preset]}¢</div>
                </button>
              ))}
            </div>
          </section>

          {/* Hold Duration */}
          <section>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                Note Hold Time
              </span>
              <span className="font-mono text-xs font-medium text-ink">
                {settings.holdDurationMs} ms
              </span>
            </div>
            <input
              type="range"
              min={160}
              max={600}
              step={20}
              value={settings.holdDurationMs}
              onChange={(e) => onUpdateSettings({ holdDurationMs: Number(e.target.value) })}
              className="mt-2 w-full accent-saffron-500"
            />
            <p className="mt-1 text-xs text-stone-500">
              Shorter makes fast alankars snappier; longer trains steady breath control.
            </p>
          </section>

          {/* Tanpura Drone */}
          <section className="rounded-2xl border border-sand bg-white/80 p-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Tanpura Drone
            </span>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-sm text-stone-700">First String</span>
              <div className="flex gap-1.5">
                {(['Pa', 'Ma', 'Ni'] as const).map((str) => (
                  <button
                    key={str}
                    type="button"
                    onClick={() => onUpdateSettings({ tanpuraSecondString: str })}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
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
            <div className="mt-3">
              <div className="flex justify-between text-xs text-stone-600">
                <span>Volume</span>
                <span className="font-mono">{Math.round(settings.droneVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.05}
                max={0.6}
                step={0.05}
                value={settings.droneVolume}
                onChange={(e) => onUpdateSettings({ droneVolume: Number(e.target.value) })}
                className="mt-1 w-full accent-saffron-500"
              />
            </div>
          </section>

          {/* Local Backup (Git / Drive ready) */}
          <section className="rounded-2xl border border-sand bg-white/80 p-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Local Data & Backup
            </span>
            <p className="mt-1 text-xs text-stone-500">
              Progress is saved locally in your browser. Export JSON anytime to commit to Git or
              store in Google Drive.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-2 text-xs font-semibold text-cream transition hover:bg-stone-800"
              >
                <Download className="h-3.5 w-3.5" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full border border-bamboo-300/60 bg-cream px-3.5 py-2 text-xs font-semibold text-ink transition hover:bg-sand"
              >
                <Upload className="h-3.5 w-3.5" />
                Import JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImport}
                className="hidden"
              />
            </div>
            {backupMsg && <p className="mt-2 text-xs font-medium text-jade-700">{backupMsg}</p>}
          </section>

          {/* Reset */}
          <section className="pt-2">
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Reset all local progress and lock levels back to Level 1?')) {
                  onResetProgress();
                }
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Local Progress
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
