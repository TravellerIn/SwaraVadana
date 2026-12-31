import { useEffect, useRef, useState } from 'react';
import { CloudDownload, CloudUpload, Download, RotateCcw, Upload, X } from 'lucide-react';
import { AppSettings, ProgressState, ThemeId, TolerancePreset } from '../core/types';
import { TOLERANCE_CENTS } from '../core/swara';
import { BANSURI_SCALES } from '../instruments/bansuri/scales';
import {
  createGitHubGistProvider,
  loadGistConfig,
  saveGistConfig,
} from '../storage/cloudSync';
import { exportBackupJson, importBackupJson, saveProgress, saveSettings } from '../storage/localStore';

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
  const [gistToken, setGistToken] = useState(() => loadGistConfig().token);
  const [gistId, setGistId] = useState(() => loadGistConfig().gistId);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleGistPush = async () => {
    setSyncing(true);
    setBackupMsg(null);
    try {
      const cfg = { token: gistToken.trim(), gistId: gistId.trim() };
      saveGistConfig(cfg);
      const provider = createGitHubGistProvider(cfg);
      const result = await provider.save({
        app: 'SwaraVadana',
        schemaVersion: 1,
        updatedAt: new Date().toISOString(),
        progress,
        settings,
      });
      if (result.id) setGistId(result.id);
      setBackupMsg(result.message);
    } catch (err) {
      setBackupMsg(err instanceof Error ? err.message : 'GitHub Gist push failed.');
    } finally {
      setSyncing(false);
    }
  };

  const handleGistPull = async () => {
    setSyncing(true);
    setBackupMsg(null);
    try {
      const cfg = { token: gistToken.trim(), gistId: gistId.trim() };
      saveGistConfig(cfg);
      const provider = createGitHubGistProvider(cfg);
      const payload = await provider.load();
      if (payload) {
        saveProgress(payload.progress);
        saveSettings(payload.settings);
        onRestoreBackup(payload.progress, payload.settings);
        setBackupMsg('Restored latest backup from GitHub Gist!');
      }
    } catch (err) {
      setBackupMsg(err instanceof Error ? err.message : 'GitHub Gist pull failed.');
    } finally {
      setSyncing(false);
    }
  };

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
    <div
      className="fixed inset-0 z-50 flex justify-end bg-ink/30 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col bg-cream shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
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
          {/* Theme Picker */}
          <section>
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
              Appearance &amp; Theme
            </span>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'serene', label: 'Serene Aqua', swatch: 'from-teal-200 via-sky-100 to-indigo-100' },
                  { id: 'midnight', label: 'Midnight (Dark)', swatch: 'from-slate-900 via-teal-950 to-indigo-950' },
                  { id: 'lotus', label: 'Lotus Mist', swatch: 'from-pink-100 via-purple-100 to-sky-100' },
                  { id: 'forest', label: 'Forest Sage', swatch: 'from-emerald-200 via-teal-100 to-green-100' },
                ] as { id: ThemeId; label: string; swatch: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: t.id })}
                  className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition ${
                    (settings.theme ?? 'serene') === t.id
                      ? 'border-teal-500 bg-teal-50/80 text-teal-800 shadow-sm'
                      : 'border-sand bg-white text-stone-600 hover:border-teal-300'
                  }`}
                >
                  <span className={`h-6 w-6 shrink-0 rounded-full bg-gradient-to-br ${t.swatch} ring-1 ring-black/10`} />
                  <span className="text-xs font-semibold">{t.label}</span>
                </button>
              ))}
            </div>
          </section>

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

            {/* GitHub Gist Cloud Sync */}
            <div className="mt-4 space-y-2 border-t border-sand pt-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                  GitHub Gist Sync (optional)
                </span>
              </div>

              <details className="rounded-lg border border-sand bg-cream/60 px-3 py-2 text-[11px] text-stone-600">
                <summary className="cursor-pointer font-semibold text-teal-700 hover:underline">
                  How to set up (4 quick steps)
                </summary>
                <ol className="mt-2 list-decimal space-y-1 pl-4 leading-relaxed">
                  <li>
                    Open{' '}
                    <a
                      href="https://github.com/settings/tokens/new?scopes=gist&description=SwaraVadana+Backup"
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-teal-700 underline"
                    >
                      GitHub Tokens
                    </a>{' '}
                    (sign in to <em>your own</em> GitHub account).
                  </li>
                  <li>
                    Make sure only <strong>gist</strong> is checked, then click{' '}
                    <strong>Generate token</strong> and copy it.
                  </li>
                  <li>
                    Paste the token below and click <strong>Push to Gist</strong> — a private backup
                    file is created and the <strong>Gist ID</strong> fills in automatically.
                  </li>
                  <li>
                    On another device, paste the same token + Gist ID and click{' '}
                    <strong>Pull from Gist</strong> to restore!
                  </li>
                </ol>
                <p className="mt-1.5 text-[10px] text-stone-400">
                  Your token stays only in this browser&apos;s localStorage.
                </p>
              </details>

              <input
                type="password"
                value={gistToken}
                onChange={(e) => setGistToken(e.target.value)}
                placeholder="GitHub PAT (gist scope)"
                className="w-full rounded-lg border border-sand bg-cream px-3 py-1.5 text-xs focus:border-saffron-400 focus:outline-none"
              />
              <input
                type="text"
                value={gistId}
                onChange={(e) => setGistId(e.target.value)}
                placeholder="Gist ID (auto-filled on first push)"
                className="w-full rounded-lg border border-sand bg-cream px-3 py-1.5 font-mono text-xs focus:border-saffron-400 focus:outline-none"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={syncing}
                  onClick={handleGistPush}
                  className="inline-flex items-center gap-1.5 rounded-full bg-saffron-500 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-saffron-600 disabled:opacity-60"
                >
                  <CloudUpload className="h-3.5 w-3.5" />
                  {syncing ? 'Syncing…' : 'Push to Gist'}
                </button>
                <button
                  type="button"
                  disabled={syncing}
                  onClick={handleGistPull}
                  className="inline-flex items-center gap-1.5 rounded-full border border-bamboo-300/60 bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-sand disabled:opacity-60"
                >
                  <CloudDownload className="h-3.5 w-3.5" />
                  Pull from Gist
                </button>
              </div>
              <p className="text-[10px] text-stone-400">
                Google Drive AppData sync can plug into the same adapter once an OAuth client ID is set.
              </p>
            </div>
            {backupMsg && <p className="mt-2 text-xs font-medium text-jade-700">{backupMsg}</p>}
          </section>

          {/* Version & Mobile WIP Note */}
          <section className="rounded-xl border border-sand bg-cream/60 p-3 text-[11px] leading-relaxed text-stone-500">
            <div className="font-semibold text-ink">SwaraVadana v0.1.0</div>
            <p className="mt-0.5">
              Installable as a Web App (PWA) on Android &amp; iPhone via{' '}
              <strong>Add to Home Screen</strong>. Native Android app (APK / Play Store) is{' '}
              <strong>WIP</strong>.
            </p>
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
