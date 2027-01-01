import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  CircleDot,
  Flame,
  Gauge,
  GraduationCap,
  History,
  Lock,
  Moon,
  Music,
  Music2,
  Radio,
  Settings,
  Sparkles,
  Sun,
  Target,
  Waves,
} from 'lucide-react';
import { MicPitchEngine } from './audio/pitchDetector';
import { tanpura } from './audio/tanpura';
import { FEATURES } from './config/features';
import { BansuriDiagram } from './components/BansuriDiagram';
import { ContinuousFlowRunner } from './components/ContinuousFlowRunner';
import { DigitalBansuriView } from './components/DigitalBansuriView';
import { DroneQuickToggle } from './components/DroneQuickToggle';
import { GuitarStudioView } from './components/GuitarStudioView';
import { HistoryView } from './components/HistoryView';
import { PitchMeter } from './components/PitchMeter';
import { SettingsDrawer } from './components/SettingsDrawer';
import { SongsView } from './components/SongsView';
import { SwarClarityView } from './components/SwarClarityView';
import { TaalStudioView } from './components/TaalStudioView';
import { TodayView } from './components/TodayView';
import { TunerView } from './components/TunerView';
import { UpdateBanner } from './components/UpdateBanner';
import {
  formatSwaraLabel,
  formatSwaraSequence,
  getSwara,
  TOLERANCE_CENTS,
} from './core/swara';
import { AppSettings, PitchReading, ProgressState, ScriptMode } from './core/types';
import { BANSURI_CURRICULUM, getLevelById } from './instruments/bansuri/curriculum';
import { BANSURI_SCALES, getScaleById } from './instruments/bansuri/scales';
import {
  loadProgress,
  loadSettings,
  recordExerciseCompletion,
  recordPracticeSeconds,
  recordSteadySeconds,
  recordSwaraPractice,
  resetProgress,
  saveSettings,
} from './storage/localStore';

type ViewMode = 'today' | 'lessons' | 'songs' | 'clarity' | 'taal' | 'sandbox' | 'tuner' | 'history';
type PathGroup = 'basics' | 'alankar' | 'raga';
type TabId = 'intro' | 'notes' | 'flow';

export function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress());
  const [viewMode, setViewMode] = useState<ViewMode>('today');
  const [pathGroup, setPathGroup] = useState<PathGroup>('basics');
  const [selectedLevelId, setSelectedLevelId] = useState<string>(() => {
    const initialProgress = loadProgress();
    const firstUnlocked = BANSURI_CURRICULUM.find((l) =>
      initialProgress.unlockedLevels.includes(l.id)
    );
    return firstUnlocked?.id ?? BANSURI_CURRICULUM[0].id;
  });
  const [activeTab, setActiveTab] = useState<TabId>('intro');
  const [selectedSwaraId, setSelectedSwaraId] = useState<string>(
    BANSURI_CURRICULUM[0].focusSwaras[0] ?? 'G'
  );
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>(
    BANSURI_CURRICULUM[0].exercises[0].id
  );
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Audio / Mic state
  const micRef = useRef<MicPitchEngine | null>(null);
  const [listening, setListening] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const [reading, setReading] = useState<PitchReading | null>(null);
  const [singleHoldProgress, setSingleHoldProgress] = useState(0);
  const [singleJustMatched, setSingleJustMatched] = useState(false);
  const [lastUnlockedLevelTitle, setLastUnlockedLevelTitle] = useState<string | null>(null);

  const singleHoldAccumRef = useRef(0);
  const singleLastFrameRef = useRef<number | null>(null);
  const singleCooldownRef = useRef(0);

  const currentScale = useMemo(() => getScaleById(settings.scaleId), [settings.scaleId]);
  const effectiveSaHz = settings.customSaHz && settings.customSaHz > 60 ? settings.customSaHz : currentScale.saHz;
  const effectiveScaleLabel = settings.customSaHz
    ? `Custom (${effectiveSaHz.toFixed(1)} Hz)`
    : currentScale.label;
  const toleranceCents = TOLERANCE_CENTS[settings.tolerancePreset];

  const currentLevel = useMemo(
    () => getLevelById(selectedLevelId) ?? BANSURI_CURRICULUM[0],
    [selectedLevelId]
  );

  const currentExercise = useMemo(
    () =>
      currentLevel.exercises.find((e) => e.id === selectedExerciseId) ??
      currentLevel.exercises[0],
    [currentLevel, selectedExerciseId]
  );

  // Keep latest scale & allowed swaras accessible inside the mic RAF callback
  const audioParamsRef = useRef({ saHz: effectiveSaHz, allowedSwaras: undefined as string[] | undefined });
  useEffect(() => {
    audioParamsRef.current = {
      saHz: effectiveSaHz,
      allowedSwaras: undefined,
    };
  }, [effectiveSaHz]);

  // Apply selected theme to document root for instant CSS variable switching
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme ?? 'serene';
  }, [settings.theme]);

  // Keep Tanpura / Surpeti synced with settings
  useEffect(() => {
    if (settings.droneEnabled) {
      tanpura.start(
        effectiveSaHz,
        settings.tanpuraSecondString,
        settings.droneVolume,
        settings.droneMode
      );
    } else {
      tanpura.stop();
    }
  }, [
    settings.droneEnabled,
    settings.droneMode,
    settings.tanpuraSecondString,
    settings.droneVolume,
    effectiveSaHz,
  ]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      micRef.current?.stop();
      tanpura.stop();
    };
  }, []);

  // When changing level, reset focused swara & exercise
  const handleSelectLevel = (levelId: string) => {
    const isUnlocked = progress.unlockedLevels.includes(levelId);
    if (!isUnlocked) return;
    const lvl = getLevelById(levelId);
    if (!lvl) return;
    setSelectedLevelId(lvl.id);
    setSelectedSwaraId(lvl.focusSwaras[0] ?? 'G');
    const firstExercise = lvl.exercises[0];
    setSelectedExerciseId(firstExercise.id);
    setLastUnlockedLevelTitle(null);
    setSingleJustMatched(false);
    setSingleHoldProgress(0);
    singleHoldAccumRef.current = 0;
  };

  // When switching Path group tabs (Foundation | Alankars | Raags), jump to the first unlocked level in that tab
  const handleSelectPathGroup = (group: PathGroup) => {
    setPathGroup(group);
    const levelsInGroup = BANSURI_CURRICULUM.filter((l) => l.category === group);
    const firstUnlockedInGroup = levelsInGroup.find((l) =>
      progress.unlockedLevels.includes(l.id)
    );
    if (firstUnlockedInGroup) {
      handleSelectLevel(firstUnlockedInGroup.id);
    }
  };

  const handleUpdateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  };

  const stopListen = useCallback(() => {
    if (micRef.current?.isRunning()) {
      micRef.current.stop();
    }
    setListening(false);
    setReading(null);
    setSingleHoldProgress(0);
    singleHoldAccumRef.current = 0;
  }, []);

  const toggleListen = useCallback(async () => {
    setMicError(null);
    if (!micRef.current) {
      micRef.current = new MicPitchEngine();
    }
    if (micRef.current.isRunning()) {
      stopListen();
      return;
    }

    try {
      await micRef.current.start(
        () => audioParamsRef.current,
        (nextReading) => setReading(nextReading)
      );
      setListening(true);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Microphone access denied. Please allow mic permission in your browser.';
      setMicError(msg);
      setListening(false);
    }
  }, [stopListen]);

  // Always stop the mic when switching in-app views, sub-tabs, or instruments
  useEffect(() => {
    stopListen();
  }, [viewMode, activeTab, settings.instrument, stopListen]);

  // Always stop the mic when the user switches to a different browser tab or minimizes
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopListen();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [stopListen]);

  // Single-note practice evaluation when on 'notes' tab
  useEffect(() => {
    if (activeTab !== 'notes' || !listening || tanpura.isReferencePlaying()) {
      singleLastFrameRef.current = null;
      return;
    }

    const now = performance.now();
    if (now < singleCooldownRef.current) {
      singleLastFrameRef.current = now;
      return;
    }

    const dt = singleLastFrameRef.current ? Math.min(120, now - singleLastFrameRef.current) : 16;
    singleLastFrameRef.current = now;

    const match =
      reading?.closestSwara?.id === selectedSwaraId &&
      Math.abs(reading?.centsOff ?? 999) <= toleranceCents;

    if (match) {
      singleHoldAccumRef.current += dt;
      setSingleHoldProgress(Math.min(1, singleHoldAccumRef.current / settings.holdDurationMs));
      if (singleHoldAccumRef.current >= settings.holdDurationMs) {
        singleHoldAccumRef.current = 0;
        singleCooldownRef.current = now + 750;
        setSingleHoldProgress(1);
        setSingleJustMatched(true);
        setProgress((prev) => recordSwaraPractice(prev, selectedSwaraId));
        window.setTimeout(() => {
          setSingleJustMatched(false);
          setSingleHoldProgress(0);
        }, 900);
      }
    } else {
      singleHoldAccumRef.current = Math.max(0, singleHoldAccumRef.current - dt * 0.4);
      setSingleHoldProgress(Math.min(1, singleHoldAccumRef.current / settings.holdDurationMs));
    }
  }, [activeTab, listening, reading, selectedSwaraId, toleranceCents, settings.holdDurationMs]);

  const handleFlowComplete = useCallback(
    (accuracy: number, elapsedSec: number, reps = 1) => {
      setProgress((prev) => {
        const result = recordExerciseCompletion(
          prev,
          currentLevel.id,
          currentExercise.id,
          accuracy,
          elapsedSec,
          reps
        );
        if (result.unlockedNewLevelId) {
          const unlockedLvl = getLevelById(result.unlockedNewLevelId);
          setLastUnlockedLevelTitle(
            unlockedLvl ? `Level ${unlockedLvl.number}: ${unlockedLvl.title}` : null
          );
        }
        return result.progress;
      });
    },
    [currentLevel.id, currentExercise.id]
  );

  const handleAddSteadySeconds = useCallback((sec: number) => {
    setProgress((prev) => recordSteadySeconds(prev, sec));
  }, []);

  // Active session timer: counts real seconds practiced while mic is listening
  useEffect(() => {
    if (!listening) return;
    const id = window.setInterval(() => {
      setProgress((prev) => recordPracticeSeconds(prev, 1));
    }, 1000);
    return () => clearInterval(id);
  }, [listening]);

  const todayIso = new Date().toISOString().slice(0, 10);
  const steadySecondsToday =
    progress.steadyDate === todayIso ? (progress.steadySecondsToday ?? 0) : 0;
  const practiceSecondsToday =
    progress.practiceDate === todayIso ? (progress.practiceSecondsToday ?? 0) : 0;

  const earnedBadges = [
    {
      label: 'First Breath',
      unlocked: Object.keys(progress.practicedSwaras).length > 0 || (progress.totalSteadySeconds ?? 0) >= 3,
    },
    {
      label: 'Steady Hand',
      unlocked: (progress.totalSteadySeconds ?? 0) >= 30,
    },
    {
      label: 'Flow Starter',
      unlocked: Object.keys(progress.completedExercises).length > 0,
    },
    {
      label: 'Raga Voyager',
      unlocked: progress.unlockedLevels.includes('level-4-bhupali'),
    },
  ];

  const completedTotalExercises = Object.keys(progress.completedExercises).length;
  const totalExercisesInApp = BANSURI_CURRICULUM.reduce((acc, l) => acc + l.exercises.length, 0);

  return (
    <div className="min-h-screen text-ink">
      {/* Top Studio Header — Modern frosted floating bar */}
      <header className="studio-glass sticky top-0 z-30">
        <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-4 py-3 sm:px-6">
          {/* Top row: Brand + Quick Studio Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-600 via-cyan-600 to-indigo-600 text-teal-100 shadow-md ring-1 ring-white/30">
                <Music className="h-4.5 w-4.5" />
              </div>
              <div className="flex items-center gap-2.5">
                <h1 className="font-display text-lg font-semibold tracking-tight text-ink sm:text-xl">
                  SwaraVadana
                </h1>
                {FEATURES.guitarEnabled && (
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateSettings({
                        instrument: settings.instrument === 'bansuri' ? 'guitar' : 'bansuri',
                      })
                    }
                    className="hidden rounded-full border border-bamboo-300/60 bg-white/80 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-bamboo-700 transition hover:border-saffron-400 hover:bg-saffron-50 hover:text-saffron-700 sm:inline-block"
                    title="Switch between Bansuri and Guitar Preview"
                  >
                    {settings.instrument === 'guitar'
                      ? 'Guitar · Switch to Bansuri'
                      : 'Bansuri · Try Guitar'}
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* 3-way Script Toggle: Sa / सा / CDE */}
              <div
                className="flex items-center rounded-full border border-stone-200/80 bg-white/85 p-0.5 text-[11px] font-semibold shadow-sm"
                role="group"
                aria-label="Notation script"
              >
                {(
                  [
                    { id: 'sargam', label: 'Sa' },
                    { id: 'devanagari', label: 'सा' },
                    { id: 'western', label: 'CDE' },
                  ] as { id: ScriptMode; label: string }[]
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => handleUpdateSettings({ scriptMode: mode.id })}
                    className={`rounded-full px-2.5 py-1 transition ${
                      settings.scriptMode === mode.id
                        ? 'bg-saffron-500 text-white shadow-sm'
                        : 'text-stone-600 hover:text-ink'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              {/* Base scale quick picker */}
              <select
                value={settings.scaleId}
                onChange={(e) =>
                  handleUpdateSettings({ scaleId: e.target.value, customSaHz: null })
                }
                className="rounded-full border border-stone-200/80 bg-white/85 px-3 py-1.5 text-xs font-semibold text-ink shadow-sm transition hover:border-bamboo-300 focus:border-saffron-500 focus:outline-none"
                aria-label="Select bansuri scale"
              >
                {BANSURI_SCALES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>

              {/* Tanpura drone toggle */}
              <button
                type="button"
                onClick={() => handleUpdateSettings({ droneEnabled: !settings.droneEnabled })}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-sm transition ${
                  settings.droneEnabled
                    ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white'
                    : 'border border-stone-200/80 bg-white/85 text-ink hover:border-teal-300 hover:bg-teal-50'
                }`}
              >
                <Radio className={`h-3.5 w-3.5 ${settings.droneEnabled ? 'animate-pulse' : ''}`} />
                <span className="hidden md:inline">Tanpura</span> {settings.droneEnabled ? 'On' : 'Off'}
              </button>

              {/* Streak & live practice timer badge */}
              <div
                className={`hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold sm:inline-flex ${
                  listening
                    ? 'bg-jade-100 text-jade-700 ring-1 ring-jade-400/40'
                    : 'bg-sand/80 text-bamboo-700'
                }`}
                title="Daily practice timer & streak"
              >
                <Flame className={`h-3.5 w-3.5 ${listening ? 'text-jade-600' : 'text-saffron-600'}`} />
                <span className="font-mono">
                  {Math.floor(practiceSecondsToday / 60)}:
                  {Math.floor(practiceSecondsToday % 60)
                    .toString()
                    .padStart(2, '0')}
                </span>
                <span className="opacity-50">·</span>
                <span>{progress.streakDays}d</span>
              </div>

              <button
                type="button"
                onClick={() =>
                  handleUpdateSettings({
                    theme: (settings.theme ?? 'serene') === 'midnight' ? 'serene' : 'midnight',
                  })
                }
                className="rounded-full border border-stone-200/80 bg-white/85 p-2 text-ink shadow-sm transition hover:bg-sand"
                aria-label="Toggle dark mode"
                title={
                  (settings.theme ?? 'serene') === 'midnight'
                    ? 'Switch to Serene Light mode'
                    : 'Switch to Midnight Dark mode'
                }
              >
                {(settings.theme ?? 'serene') === 'midnight' ? (
                  <Sun className="h-4 w-4 text-teal-300" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="rounded-full border border-stone-200/80 bg-white/85 p-2 text-ink shadow-sm transition hover:bg-sand"
                aria-label="Open studio settings"
              >
                <Settings className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Second row: Sleek floating navigation rail (Bansuri mode) */}
          {(!FEATURES.guitarEnabled || settings.instrument === 'bansuri') && (
            <nav className="strip-scroll flex items-center gap-1 overflow-x-auto pb-0.5">
              <div className="inline-flex items-center gap-0.5 rounded-full border border-stone-200/70 bg-white/75 p-1 shadow-sm">
                {[
                  { id: 'today' as ViewMode, label: 'Today', icon: CalendarCheck },
                  { id: 'lessons' as ViewMode, label: 'Path', icon: GraduationCap },
                  { id: 'songs' as ViewMode, label: 'Songs', icon: Music2 },
                  { id: 'clarity' as ViewMode, label: 'Swar Clarity', icon: Sparkles },
                  { id: 'taal' as ViewMode, label: 'Taal & Drone', icon: CircleDot },
                  { id: 'sandbox' as ViewMode, label: 'Digital Bansuri', icon: Music },
                  { id: 'tuner' as ViewMode, label: 'Tuner', icon: Gauge },
                  { id: 'history' as ViewMode, label: 'History', icon: History },
                ].map((nav) => {
                  const Icon = nav.icon;
                  const active = viewMode === nav.id;
                  return (
                    <button
                      key={nav.id}
                      type="button"
                      onClick={() => setViewMode(nav.id)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                        active
                          ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white shadow-sm'
                          : 'text-slate-600 hover:bg-teal-50 hover:text-teal-800'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{nav.label}</span>
                    </button>
                  );
                })}
              </div>
            </nav>
          )}
        </div>
      </header>

      {/* Main Content Layout */}
      {FEATURES.guitarEnabled && settings.instrument === 'guitar' ? (
        <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
          <GuitarStudioView
            listening={listening}
            reading={reading}
            micError={micError}
            onToggleListen={toggleListen}
            onBackToBansuri={() => handleUpdateSettings({ instrument: 'bansuri' })}
          />
        </main>
      ) : viewMode === 'today' ? (
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <TodayView
            progress={progress}
            steadySecondsToday={steadySecondsToday}
            practiceSecondsToday={practiceSecondsToday}
            scaleLabel={effectiveScaleLabel}
            onContinueLesson={(lvlId) => {
              const lvl = getLevelById(lvlId);
              if (lvl) {
                setPathGroup(lvl.category);
                handleSelectLevel(lvl.id);
              }
              setViewMode('lessons');
            }}
            onOpenClarity={() => setViewMode('clarity')}
            onOpenTaal={() => setViewMode('taal')}
            onOpenTuner={() => setViewMode('tuner')}
          />
        </main>
      ) : viewMode === 'songs' ? (
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <SongsView
            saHz={effectiveSaHz}
            scriptMode={settings.scriptMode}
            toleranceCents={toleranceCents}
            holdDurationMs={settings.holdDurationMs}
            listening={listening}
            reading={reading}
            micError={micError}
            progress={progress}
            onToggleListen={toggleListen}
            onCompleteSong={(songId, acc, sec, reps) =>
              setProgress((prev) =>
                recordExerciseCompletion(prev, 'songs', songId, acc, sec, reps).progress
              )
            }
          />
        </main>
      ) : viewMode === 'clarity' ? (
        <main className="mx-auto max-w-5xl space-y-4 px-4 py-6 sm:px-6">
          <DroneQuickToggle
            enabled={settings.droneEnabled}
            mode={settings.droneMode}
            onToggleEnabled={() => handleUpdateSettings({ droneEnabled: !settings.droneEnabled })}
            onChangeMode={(mode) => handleUpdateSettings({ droneMode: mode })}
          />
          <SwarClarityView
            saHz={effectiveSaHz}
            scriptMode={settings.scriptMode}
            toleranceCents={toleranceCents}
            listening={listening}
            reading={reading}
            micError={micError}
            steadySecondsToday={steadySecondsToday}
            onToggleListen={toggleListen}
            onAddSteadySeconds={handleAddSteadySeconds}
          />
        </main>
      ) : viewMode === 'taal' ? (
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <TaalStudioView
            settings={settings}
            saHz={effectiveSaHz}
            scaleLabel={effectiveScaleLabel}
            onUpdateSettings={handleUpdateSettings}
          />
        </main>
      ) : viewMode === 'sandbox' ? (
        <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
          <DigitalBansuriView
            saHz={effectiveSaHz}
            scriptMode={settings.scriptMode}
            scaleLabel={effectiveScaleLabel}
          />
        </main>
      ) : viewMode === 'history' ? (
        <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
          <HistoryView progress={progress} />
        </main>
      ) : viewMode === 'tuner' ? (
        <main className="mx-auto max-w-4xl space-y-4 px-4 py-6 sm:px-6">
          <DroneQuickToggle
            enabled={settings.droneEnabled}
            mode={settings.droneMode}
            onToggleEnabled={() => handleUpdateSettings({ droneEnabled: !settings.droneEnabled })}
            onChangeMode={(mode) => handleUpdateSettings({ droneMode: mode })}
          />
          <TunerView
            saHz={effectiveSaHz}
            scaleLabel={effectiveScaleLabel}
            isCalibrated={Boolean(settings.customSaHz)}
            scriptMode={settings.scriptMode}
            toleranceCents={toleranceCents}
            listening={listening}
            reading={reading}
            micError={micError}
            onToggleListen={toggleListen}
            onSelectScale={(scaleId) =>
              handleUpdateSettings({ scaleId, customSaHz: null })
            }
            onCalibrateSa={(freqHz) => handleUpdateSettings({ customSaHz: freqHz })}
            onResetCalibration={() => handleUpdateSettings({ customSaHz: null })}
          />
        </main>
      ) : (
        <main className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[290px_1fr]">
        {/* Left Sidebar: Curriculum Journey */}
        <aside className="space-y-4">
          <div className="rounded-2xl border border-bamboo-300/40 bg-white/85 p-4 shadow-soft">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold text-stone-500">
              <span className="uppercase tracking-wider">Learning Path</span>
              <span className="font-mono text-ink">
                {completedTotalExercises}/{totalExercisesInApp}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-sand">
              <div
                className="h-full rounded-full bg-saffron-500 transition-all duration-300"
                style={{
                  width: `${Math.round((completedTotalExercises / totalExercisesInApp) * 100)}%`,
                }}
              />
            </div>

            {/* Grouped Learning Path Tabs: Foundation | Alankars | Raags */}
            <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-teal-50/80 p-1 text-[11px] font-semibold">
              {(
                [
                  { id: 'basics', label: 'Foundation', activeClass: 'bg-teal-600 text-white' },
                  { id: 'alankar', label: 'Alankars', activeClass: 'bg-indigo-600 text-white' },
                  { id: 'raga', label: 'Raags', activeClass: 'bg-rose-600 text-white' },
                ] as { id: PathGroup; label: string; activeClass: string }[]
              ).map((grp) => (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => handleSelectPathGroup(grp.id)}
                  className={`rounded-lg py-1.5 transition ${
                    pathGroup === grp.id
                      ? `${grp.activeClass} shadow-sm`
                      : 'text-slate-600 hover:text-ink'
                  }`}
                >
                  {grp.label}
                </button>
              ))}
            </div>

            <nav className="mt-3 space-y-2">
              {BANSURI_CURRICULUM.filter((lvl) => lvl.category === pathGroup).map((lvl) => {
                const isUnlocked = progress.unlockedLevels.includes(lvl.id);
                const isSelected = lvl.id === currentLevel.id;
                const reqExercises = lvl.exercises.filter((e) => e.requiredForUnlock);
                const isCompleted =
                  reqExercises.length > 0 &&
                  reqExercises.every((e) => Boolean(progress.completedExercises[e.id]));

                return (
                  <button
                    key={lvl.id}
                    type="button"
                    disabled={!isUnlocked}
                    onClick={() => handleSelectLevel(lvl.id)}
                    className={`flex w-full items-start gap-3 rounded-2xl border p-3 text-left transition-all ${
                      isSelected
                        ? 'border-teal-500 bg-teal-50/90 shadow-sm ring-1 ring-teal-300/60'
                        : isUnlocked
                          ? 'border-teal-200/70 bg-white hover:-translate-y-0.5 hover:border-teal-400 hover:shadow-sm'
                          : 'cursor-not-allowed border-slate-200/70 bg-slate-50/80 opacity-80'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                        isCompleted
                          ? 'bg-emerald-500 text-white shadow-sm'
                          : isSelected
                            ? 'bg-teal-600 text-white shadow-sm'
                            : isUnlocked
                              ? 'bg-gradient-to-br from-teal-500 to-cyan-500 text-white shadow-sm'
                              : 'bg-slate-200/80 text-slate-500'
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : isUnlocked ? (
                        lvl.number
                      ) : (
                        <Lock className="h-3.5 w-3.5" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-sm font-semibold text-ink">
                          {lvl.title}
                        </span>
                      </div>
                      <span className="mt-0.5 block text-[11px] leading-snug text-stone-500">
                        {lvl.category === 'raga'
                          ? 'Raga'
                          : lvl.category === 'alankar'
                            ? 'Alankars'
                            : 'Basics'}{' '}
                        · {lvl.exercises.length} exercises
                      </span>
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Local Daily Riyaz & Badges Card */}
          <div className="rounded-2xl border border-bamboo-300/40 bg-white/85 p-4 shadow-soft">
            <div className="flex items-center justify-between text-xs font-semibold text-stone-500">
              <span className="inline-flex items-center gap-1.5 uppercase tracking-wider">
                <Award className="h-3.5 w-3.5 text-saffron-600" /> Milestones
              </span>
              <span className="font-mono text-ink">
                {Math.round(steadySecondsToday)}s steady
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {earnedBadges.map((b) => (
                <span
                  key={b.label}
                  className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                    b.unlocked
                      ? 'bg-jade-100 text-jade-700'
                      : 'bg-sand/70 text-stone-400'
                  }`}
                >
                  {b.unlocked ? '✓ ' : ''}
                  {b.label}
                </span>
              ))}
            </div>
          </div>
        </aside>

        {/* Right Main Studio Workspace */}
        <section className="space-y-5">
          {/* Level Header Banner */}
          <div className="rounded-3xl border border-bamboo-300/40 bg-white/90 p-5 shadow-soft sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-saffron-100 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-saffron-700">
                Level {currentLevel.number} · {currentLevel.category}
              </span>
              {currentLevel.ragaInfo && (
                <span className="rounded-full bg-sand px-3 py-0.5 text-[11px] font-medium text-bamboo-700">
                  Thaat: {currentLevel.ragaInfo.thaat} · {currentLevel.ragaInfo.timeOfDay}
                </span>
              )}
            </div>
            <h2 className="mt-2 font-display text-2xl font-semibold text-ink sm:text-3xl">
              {currentLevel.title}
            </h2>
            <p className="mt-1 text-sm text-stone-600">{currentLevel.subtitle}</p>

            {/* Workspace Tabs */}
            <div className="mt-5 flex flex-wrap gap-2 border-t border-sand pt-4">
              {[
                { id: 'intro' as TabId, label: 'Intro & Fingering', icon: BookOpen },
                { id: 'notes' as TabId, label: 'Note Practice', icon: Target },
                { id: 'flow' as TabId, label: 'Alankars & Flow Tests', icon: Waves },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                      active
                        ? 'bg-ink text-cream shadow-sm'
                        : 'bg-cream text-stone-600 hover:bg-sand hover:text-ink'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* TAB 1: Intro & Fingering Cards */}
          {activeTab === 'intro' && (
            <div className="space-y-5">
              <div className="rounded-2xl border border-sand bg-white/85 p-5 shadow-soft">
                <h3 className="font-display text-lg font-semibold text-ink">Lesson Overview</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">{currentLevel.intro}</p>

                {currentLevel.ragaInfo && (
                  <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-bamboo-300/40 bg-cream/70 p-4 sm:grid-cols-2">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                        Aroha (Ascent)
                      </span>
                      <p className="mt-0.5 font-display text-base font-medium text-ink">
                        {formatSwaraSequence(
                          currentLevel.ragaInfo.aroha,
                          settings.scriptMode,
                          effectiveSaHz
                        )}
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                        Avaroha (Descent)
                      </span>
                      <p className="mt-0.5 font-display text-base font-medium text-ink">
                        {formatSwaraSequence(
                          currentLevel.ragaInfo.avaroha,
                          settings.scriptMode,
                          effectiveSaHz
                        )}
                      </p>
                    </div>
                    <div className="sm:col-span-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                        Pakad (Signature Phrase)
                      </span>
                      <p className="mt-0.5 font-display text-base font-medium text-saffron-700">
                        {formatSwaraSequence(
                          currentLevel.ragaInfo.pakad,
                          settings.scriptMode,
                          effectiveSaHz
                        )}
                      </p>
                    </div>
                    <div className="text-xs text-stone-600">
                      <strong>Vadi:</strong> {currentLevel.ragaInfo.vadi} ·{' '}
                      <strong>Samvadi:</strong> {currentLevel.ragaInfo.samvadi}
                    </div>
                    <div className="text-xs text-stone-600">
                      <strong>Mood:</strong> {currentLevel.ragaInfo.mood}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <h3 className="font-display text-lg font-semibold text-ink">
                  Swara Fingering Guide ({currentLevel.focusSwaras.length} notes)
                </h3>
                <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                  {currentLevel.focusSwaras.map((swaraId) => (
                    <BansuriDiagram
                      key={swaraId}
                      swaraId={swaraId}
                      saHz={effectiveSaHz}
                      scriptMode={settings.scriptMode}
                      compact
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Single-Note Mic Practice */}
          {activeTab === 'notes' && (
            <div className="space-y-4">
              <DroneQuickToggle
                enabled={settings.droneEnabled}
                mode={settings.droneMode}
                onToggleEnabled={() =>
                  handleUpdateSettings({ droneEnabled: !settings.droneEnabled })
                }
                onChangeMode={(mode) => handleUpdateSettings({ droneMode: mode })}
              />
              <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-sand bg-white/85 p-3 shadow-soft">
                <span className="px-2 text-xs font-semibold uppercase tracking-wider text-stone-400">
                  Select Swara:
                </span>
                {currentLevel.focusSwaras.map((swaraId) => {
                  const count = progress.practicedSwaras[swaraId] ?? 0;
                  const active = swaraId === selectedSwaraId;
                  return (
                    <button
                      key={swaraId}
                      type="button"
                      onClick={() => {
                        setSelectedSwaraId(swaraId);
                        singleHoldAccumRef.current = 0;
                        setSingleHoldProgress(0);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-semibold transition ${
                        active
                          ? 'border-saffron-500 bg-saffron-50 text-saffron-700 shadow-sm'
                          : 'border-sand bg-cream/60 text-stone-700 hover:border-bamboo-300'
                      }`}
                    >
                      <span className="font-display text-base">
                        {formatSwaraLabel(swaraId, settings.scriptMode, effectiveSaHz)}
                      </span>
                      {count > 0 && (
                        <span className="rounded-full bg-jade-100 px-1.5 py-0.5 font-mono text-[10px] text-jade-700">
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {singleJustMatched && (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-jade-500/40 bg-jade-50 px-4 py-2.5 text-sm font-semibold text-jade-700">
                  <Sparkles className="h-4 w-4" />
                  Spot on! {getSwara(selectedSwaraId).fullName} matched cleanly.
                </div>
              )}

              <PitchMeter
                listening={listening}
                reading={reading}
                targetSwaraId={selectedSwaraId}
                saHz={effectiveSaHz}
                scriptMode={settings.scriptMode}
                toleranceCents={toleranceCents}
                holdProgress={singleHoldProgress}
                error={micError}
                onToggleListen={toggleListen}
              />

              <BansuriDiagram
                swaraId={selectedSwaraId}
                saHz={effectiveSaHz}
                scriptMode={settings.scriptMode}
                active
              />
            </div>
          )}

          {/* TAB 3: Daily Exercises, Alankars & Continuous Flow Tests */}
          {activeTab === 'flow' && (
            <div className="space-y-4">
              {/* Exercise picker cards */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {currentLevel.exercises.map((ex) => {
                  const isActive = ex.id === currentExercise.id;
                  const record = progress.completedExercises[ex.id];
                  return (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => {
                        setSelectedExerciseId(ex.id);
                        setLastUnlockedLevelTitle(null);
                      }}
                      className={`rounded-2xl border p-3.5 text-left transition ${
                        isActive
                          ? 'border-saffron-500 bg-saffron-50/90 shadow-sm'
                          : 'border-sand bg-white/80 hover:border-bamboo-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-ink">{ex.title}</span>
                        {record ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-jade-600" />
                        ) : ex.requiredForUnlock ? (
                          <span className="shrink-0 rounded-full bg-saffron-100 px-2 py-0.5 text-[10px] font-semibold text-saffron-700">
                            Unlock Test
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs text-stone-500 line-clamp-1">
                        {formatSwaraSequence(
                          ex.sequence,
                          settings.scriptMode,
                          effectiveSaHz
                        )}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-4 rounded-3xl border border-bamboo-300/40 bg-white/95 p-5 shadow-soft">
                <DroneQuickToggle
                  enabled={settings.droneEnabled}
                  mode={settings.droneMode}
                  onToggleEnabled={() =>
                    handleUpdateSettings({ droneEnabled: !settings.droneEnabled })
                  }
                  onChangeMode={(mode) => handleUpdateSettings({ droneMode: mode })}
                />
                <ContinuousFlowRunner
                  exercise={currentExercise}
                  saHz={effectiveSaHz}
                  scriptMode={settings.scriptMode}
                  toleranceCents={toleranceCents}
                  holdDurationMs={settings.holdDurationMs}
                  listening={listening}
                  reading={reading}
                  micError={micError}
                  onToggleListen={toggleListen}
                  onComplete={handleFlowComplete}
                  completedBestAccuracy={
                    progress.completedExercises[currentExercise.id]?.bestAccuracy
                  }
                  unlockedLevelTitle={lastUnlockedLevelTitle}
                />
              </div>
            </div>
          )}
        </section>
      </main>
      )}

      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={settings}
        progress={progress}
        onUpdateSettings={handleUpdateSettings}
        onRestoreBackup={(restoredProgress, restoredSettings) => {
          setProgress(restoredProgress);
          setSettings(restoredSettings);
        }}
        onResetProgress={() => {
          const fresh = resetProgress();
          setProgress(fresh);
          setSelectedLevelId(BANSURI_CURRICULUM[0].id);
          setLastUnlockedLevelTitle(null);
        }}
      />

      <UpdateBanner />
    </div>
  );
}

export default App;
