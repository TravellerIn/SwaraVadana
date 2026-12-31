# SwaraVadana

A Hindustani music learning studio — starting with the **6-hole Bansuri (flute)** on the web (installable as a **PWA**), designed cleanly for **Android (Capacitor)** and future instruments like **Guitar (Phase N)**.

> **Status:** Web app is live at **https://travellerin.github.io/SwaraVadana/**. Native mobile app (Android APK / Play Store) is **WIP** — on Android or iPhone, tap **"Add to Home Screen"** in your browser to install it right now.

## What's Included (Phase 1)
- **5 Structured Levels** with progressive unlocking:
  1. **First Sound & Sa–Pa** — posture, breath, single-note practice, daily long tones, and continuous flow test.
  2. **Full Saptak (Sa–Sa')** — complete shuddha octave with upper-register breath cues and continuous flow test.
  3. **Alankars & Daily Exercises** — 3 classic alankars, **each with its own continuous flow test**.
  4. **Raag Bhupali** — Thaat info, Aroha, Avaroha, Pakad, and continuous flow test.
  5. **Raag Yaman** — Tivra Ma (all holes open), Aroha, Avaroha, Pakad, and continuous flow test.
- **Animated SVG Bansuri Fingering Diagrams** — supports closed, half-hole, and open states, breath intensity animations, reference tone playback, and a `mediaUrl` slot to swap in real GIFs/videos later.
- **Real-Time Pitch Detection** — Web Audio autocorrelation detector with configurable cent tolerance (`±35¢` beginner, `±20¢` standard, `±12¢` strict) and hold duration.
- **Built-in Tanpura Drone** — warm synthesized Sa–Pa/Ma/Ni drone with selectable base scale (C, G, A, E, D, F).
- **Local-First Progress & Backup** — stored in `localStorage` with one-click JSON export/import ready for future Git or Google Drive sync.

## Architecture
- `src/core/` — instrument-agnostic Swara math, tolerance rules, and domain types.
- `src/instruments/bansuri/` — 6-hole Bansuri scales, fingering charts, and 5-level curriculum (future `src/instruments/guitar/` plugs in here).
- `src/audio/` — real-time autocorrelation pitch detector and Web Audio Tanpura drone engine.
- `src/storage/` — versioned `localStorage` persistence + JSON backup export/import.
- `src/components/` — `BansuriDiagram`, `PitchMeter`, `ContinuousFlowRunner`, and `SettingsDrawer`.

## Development
```bash
npm install
npm run dev
npm test
npm run build
```
