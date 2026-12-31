# SwaraVadana

**A free, open, privacy-first Hindustani Bansuri learning studio** — runs right in your browser, installable as a **Progressive Web App (PWA)** on Android, iPhone, and desktop, with **real-time pitch feedback**, **animated 6-hole fingering diagrams**, **Scrolling Note Roll**, **Swar Clarity**, and **Taal & Drone Studio**.

> **Live Web App:** **[https://travellerin.github.io/SwaraVadana/](https://travellerin.github.io/SwaraVadana/)**
> **Releases:** **[github.com/TravellerIn/SwaraVadana/releases](https://github.com/TravellerIn/SwaraVadana/releases)**
> **Mobile App Status:** Native Android app (APK / Play Store via Capacitor) is **WIP**. For now, tap **"Add to Home Screen"** in Chrome/Safari to install it like a native app!

---

## Features

- **Today Dashboard (Daily Riyaz):**
  - Live **15-minute Daily Goal Ring** (tracks active mic practice time, never idle tabs).
  - Animated soundwave hero, quick-stats ribbon (*Path Cleared, Steady Hold, Unlocked, Badges*), streak tracking, and 4 tactile launchpad cards.
- **23-Level Guided Learning Path** *(grouped into 3 clean tabs)*:
  - **Foundation (Levels 1–8):** Start easy with **1-finger `Ga`** → `Re` → `Sa` & First Tune (`GG RR SS`) → `Ma & Pa` → Upper register (`Sa' → Pa`) → `Ga–Ma–Pa` bridges → Complete Octave (`Sa–Sa'`) → Lower Octave & Full Range (`P̣ → Sa' → P̣`).
  - **Alankars (Levels 9–10):** 6 classic patterns + 4 advanced Mandra & cascade patterns (`121231234`, double-skip pyramid, etc.), each with continuous flow tests.
  - **Raags (Levels 11–23):** *Bhupali, Yaman, Hamsadhwani, Bhimpalasi, Brindavani Sarang, Durga, Khamaj, Kafi, Desh, Shuddha Sarang, Bihag, Bageshree, Jaijaiwanti* — with Thaat, Vadi/Samvadi, Aroha, Avaroha, Pakad, and continuous flow tests.
- **Scrolling Note-Roll Flow View:**
  - Calm piano-roll-style note bars gliding across a golden playhead line — turns emerald `✓` when matched and gently waits if you pause or slip.
  - Includes **`Note Roll` / `Compact Strip`** toggle, **`Play Along`** (`0.5×–2.0×` tempo + `Loop`), and **`1×` / `2×` / `4×` repetition rounds**.
  - Mic scoring automatically pauses during `Play Along`, `Hear`, or `Hold Tone` playback so speakers never auto-complete tests.
- **Songs Library (12 Public-Domain Classics):**
  - *Hare Rama Hare Krishna, Twinkle Twinkle, Jana Gana Mana, Achyutam Keshavam, Om Jai Jagdish Hare, Sare Jahan Se Accha, Ode to Joy, Happy Birthday, Amazing Grace, Auld Lang Syne, Raghupati Raghav, Vaishnava Jan To*.
  - Includes natural **1-beat breath pauses** and visual line dividers between song phrases.
- **Swar Clarity (Long-Note Breath Trainer):**
  - Circular hold ring (`2s` / `3s` / `5s` targets), live `You X Hz · target Y Hz` readout, coaching cues, and gradient `−50¢..+50¢` bar across `Sa → Sa'`, `Pa → Pa`, and all **10 Hindustani Thaats**.
- **Taal & Drone Studio:**
  - Switch between **Tanpura** (`Pa–Sa–Sa–Sa` / `Ma` / `Ni`) and **Surpeti** (single steady `Sa` drone).
  - Circular **Tabla Beat Wheel** with 5 Taals (*Teentaal 16, Jhaptaal 10, Ektaal 12, Rupak 7, Dadra 6*) and `40–220 BPM` (`½×`, `−5`, `+5`, `2×`) controls.
- **Interactive Digital Bansuri & Auto-Detect Tuner:**
  - Click holes (or press `1–6` / `Z–C`, `A–K`, `L/;`) to explore fingerings and hear every note across 3 octaves.
  - **Auto-Detect Flute Scale** listens to a steady `Sa` and snaps to `C, G, A, E, D, F` (or locks a custom Hz for handmade flutes).
- **4 Themes (Including Dark Mode) & 3-Way Script Toggle:**
  - Switch between **Serene Aqua**, **Midnight Dark**, **Lotus Mist**, and **Forest Sage**.
  - Global **`Sa` / `सा` / `CDE`** notation switcher.
- **Privacy & Auto-Stop Mic:**
  - The microphone **always stops automatically** when switching in-app views, lesson tabs, or browser tabs.

---

## Install as an App (PWA)

- **Android (Chrome):** Open [travellerin.github.io/SwaraVadana](https://travellerin.github.io/SwaraVadana/) → Menu (`⋮`) → **Add to Home Screen / Install App**.
- **iPhone / iPad (Safari):** Open the link → Share button → **Add to Home Screen**.
- **Desktop (Chrome / Edge):** Click the **Install** icon in the address bar.
- Updates show an automatic **"New version available — Update"** banner whenever a new release ships.

---

## Privacy & Data Storage

- **100% Local-First:** All progress, history takes, streaks, daily practice timer, calibration, and theme are stored in **your own browser's `localStorage`** — nothing is sent to a central server.
- **Backup & Sync (Settings → Local Data & Backup):**
  - **Export / Import JSON** to move progress between devices anytime.
  - **Optional GitHub Gist Sync** (with built-in 4-step setup guide) to back up to a private Gist on *your own* GitHub account.

---

## Upcoming Plans (Roadmap)

- [ ] **Ear-Only Mode** — hide the Hz/cents meter so learners train strictly by ear against the Tanpura/Surpeti drone (suggested by the r/Bansuri community!)
- [ ] **Native Mobile App (Android APK / Play Store)** — package with the existing [capacitor.config.ts](capacitor.config.ts) *(WIP)*
- [ ] **Real Hand & Embouchure GIFs / Videos** — drop clips into `public/media/bansuri/` and enable in `src/instruments/bansuri/media.ts`
- [ ] **More Songs & Raga Compositions** — add *Bada/Chhota Khayal* style compositions in Teentaal & Jhaptaal
- [ ] **Optional Cloud Sync (Supabase / Google Drive)** — plug into `src/storage/cloudSync.ts` for seamless account-based sync
- [ ] **Phase N: Guitar Learning Module** — re-enable `FEATURES.guitarEnabled` in `src/config/features.ts` to unlock the 6-string tuner, starter chords, and guided exercises
- [ ] **Screenshots Gallery** — add app screenshots under `docs/screenshots/` to showcase the live UI right here

---

## Tips for Best Results

- Use **Chrome or Edge** for the smoothest Web Audio pitch detection.
- Practice in a **quiet room** (pause nearby fans/coolers for crisp high-note detection).
- Wear **headphones** when keeping **Tanpura / Surpeti** on alongside the mic or tuner.

---

## Architecture

- `src/core/` — instrument-agnostic Swara math (12-TET `A4 = 440 Hz`), tolerance rules, and domain types
- `src/instruments/bansuri/` — 6-hole scales, fingering charts, 23-level curriculum, 10 Thaats, 12 songs, and media manifest
- `src/instruments/guitar/` — Phase N guitar tuning & chord foundation (behind `FEATURES.guitarEnabled`)
- `src/audio/` — real-time autocorrelation pitch detector, Tanpura/Surpeti drone, and Tabla Taal engine
- `src/storage/` — versioned `localStorage` persistence, JSON export/import, and GitHub Gist sync adapter
- `src/components/` — `TodayView`, `NoteRollView`, `ContinuousFlowRunner`, `BansuriDiagram`, `SwarClarityView`, `TaalStudioView`, `DigitalBansuriView`, `TunerView`, `SongsView`, `HistoryView`, `SettingsDrawer`, `UpdateBanner`

---

## Local Development

```bash
npm install
npm run dev      # Start local dev server
npm test         # Run Vitest unit tests
npm run build    # Type-check and build production bundle to dist/
```
*(If your global npm config uses WSL bash on Windows, pass `--script-shell=cmd.exe`.)*

---

## License

Open source — built for learners. Contributions, bug reports, and song/raga suggestions are welcome!
