# DadBodBot — 20-Minute Push-up/Squat Timer App

A minimal, laconic workout timer based on the Men's Health alternating-minute protocol: 10 push-ups on odd minutes, 20 squats on even minutes, for 20 minutes (100 push-ups + 200 squats total). Ships as an Electron Mac app and an Android APK.

## Tech Stack Decision

**React + Vite + Electron + Capacitor** (single codebase, three targets)

| Layer | Tool | Why |
|---|---|---|
| UI & Logic | React + TypeScript + Vite | Fast dev, single source of truth |
| Desktop | `electron-vite` | Mac app with native notifications |
| Mobile | Capacitor | Wraps the same Vite build into Android WebView with native plugin access |
| Notifications | Electron `Notification` API / `@capacitor/local-notifications` | Scheduled daily reminders on both platforms |

> [!NOTE]
> This is intentionally **not** React Native. The app is simple enough that a WebView-based mobile shell (Capacitor) is perfectly adequate, and it lets us share 100% of the UI code with the Electron renderer — no bridge needed.

---

## Proposed Changes

### 1. Project Scaffold

#### [NEW] Project root (`package.json`, configs)

- Scaffold with `npm create @quick-start/electron@latest` (React + TypeScript template)
- Add Capacitor after Electron scaffold is working
- Project name: `dadbodbot`

Directory structure:
```
dadbodbot/
├── electron.vite.config.ts
├── package.json
├── tsconfig.json
├── src/
│   ├── main/          # Electron main process
│   │   └── index.ts
│   ├── preload/       # Electron preload bridge
│   │   └── index.ts
│   └── renderer/      # React app (shared with Capacitor)
│       ├── index.html
│       ├── main.tsx
│       ├── App.tsx
│       ├── App.css
│       ├── components/
│       │   ├── Timer.tsx         # Countdown clock per minute
│       │   ├── ExerciseCard.tsx  # Current exercise display
│       │   └── Stats.tsx        # Running totals
│       ├── hooks/
│       │   └── useWorkout.ts    # Core workout state machine
│       └── services/
│           └── notifications.ts # Platform-agnostic notification service
├── android/           # Capacitor Android project (generated)
├── capacitor.config.ts
└── resources/         # App icons
```

---

### 2. Core Workout Engine

#### [NEW] `src/renderer/hooks/useWorkout.ts`

A custom React hook encapsulating all workout logic:

- **State**: `status` (idle | running | paused | done), `currentMinute` (1–20), `secondsRemaining` (60→0), `currentExercise` ('pushups' | 'squats'), `pushupsDone`, `squatsDone`
- **Flow**:
  1. User taps **Start** → clock begins counting down from 60
  2. Odd minutes (1, 3, 5…): display "10 PUSH-UPS", increment `pushupsDone += 10` at start of minute
  3. Even minutes (2, 4, 6…): display "20 SQUATS", increment `squatsDone += 20` at start of minute
  4. When seconds hit 0, advance to next minute
  5. After minute 20 completes → status = `done`, show summary
- **Controls**: `start()`, `pause()`, `resume()`, `reset()`
- Timer uses `setInterval` with 1-second ticks, corrected against `Date.now()` drift

---

### 3. UI Components

The UI is intentionally brutalist and functional — large type, high contrast, no decoration.

#### [NEW] `src/renderer/App.tsx`

Single-screen layout with three zones stacked vertically:

```
┌─────────────────────────┐
│                         │
│      PUSH-UPS           │  ← Exercise name (huge, bold)
│      10 reps            │  ← Rep count
│                         │
│        0:42             │  ← Seconds remaining in this minute
│                         │
│   Minute 3 of 20        │  ← Progress indicator
│                         │
│   ┌─────┐  ┌─────┐     │
│   │START│  │RESET│     │  ← Controls
│   └─────┘  └─────┘     │
│                         │
│   Push-ups: 20  Squats: 20 │ ← Running totals
└─────────────────────────┘
```

#### [NEW] `src/renderer/App.css`

- Dark background (`#0a0a0a`), white/green text
- System font stack (SF Pro / Roboto depending on platform)
- Responsive: works on both desktop window and mobile viewport
- Large touch-friendly buttons for mobile use
- Subtle color shifts: push-up minutes get a warm accent, squat minutes get a cool accent

#### [NEW] `src/renderer/components/Timer.tsx`

Displays the countdown. Large monospaced digits. Pulses gently on the last 5 seconds.

#### [NEW] `src/renderer/components/ExerciseCard.tsx`

Shows the current exercise name and rep count. Transitions with a brief slide animation on exercise change.

#### [NEW] `src/renderer/components/Stats.tsx`

Bottom bar with running totals: `Push-ups: 50 · Squats: 80`. Shows a completion summary when workout is done.

---

### 4. Notifications (Twice-Daily Reminders)

#### [NEW] `src/renderer/services/notifications.ts`

Platform-abstraction layer:

```typescript
interface NotificationService {
  requestPermission(): Promise<boolean>;
  scheduleDailyReminders(times: { hour: number; minute: number }[]): Promise<void>;
  cancelAll(): Promise<void>;
}
```

- **Electron implementation**: Uses Electron `Notification` API via preload bridge + `node-cron` or `node-schedule` in main process to fire at configured times (default: 8:00 AM and 6:00 PM)
- **Capacitor implementation**: Uses `@capacitor/local-notifications` with `every: 'day'` + `on: { hour, minute }` schedule
- Auto-detect platform via `window.__ELECTRON__` flag or `Capacitor.isNativePlatform()`

#### [MODIFY] `src/main/index.ts`

Add scheduled notification logic in the Electron main process using `node-schedule`. When the app launches, schedule two daily cron jobs that fire native OS notifications with a message like *"Time for your DadBod workout? 💪"*.

#### [MODIFY] `src/preload/index.ts`

Expose IPC bridge for notification settings (enable/disable, change times).

---

### 5. Electron Configuration

#### [MODIFY] `electron.vite.config.ts`

Standard electron-vite config. No special customizations needed beyond the template defaults.

#### [MODIFY] `src/main/index.ts`

- Create a fixed-size window (~400×700, phone-like proportions)
- Tray icon support (optional, nice-to-have) so the app can live in the menu bar for notifications even when the window is closed

---

### 6. Capacitor (Android)

#### [NEW] `capacitor.config.ts`

```typescript
const config: CapacitorConfig = {
  appId: 'com.dadbodbot.app',
  appName: 'DadBodBot',
  webDir: 'out/renderer',  // Vite build output
  android: { allowMixedContent: true }
};
```

#### [NEW] `android/` (generated by `npx cap add android`)

Standard Capacitor Android project. Modifications:
- Add `SCHEDULE_EXACT_ALARM` permission to `AndroidManifest.xml`
- Add `POST_NOTIFICATIONS` permission for Android 13+

---

## User Review Required

> [!IMPORTANT]
> **Notification times**: I'll default to **8:00 AM** and **6:00 PM** for the twice-daily reminders. Should these be configurable in the UI, or are hardcoded defaults fine for MVP?

> [!IMPORTANT]
> **Audio cues**: Should the app play a sound at minute transitions (e.g., a short beep when switching from push-ups to squats), or keep it silent? This is easy to add but affects the "laconic" feel.

> [!IMPORTANT]
> **Keep screen awake**: On Android, should the app prevent the screen from dimming during the workout? (Recommended — you don't want to unlock mid-set.)

## Open Questions

1. **App icon / branding**: Any preferences, or should I just go with a minimal monochrome icon?
2. **Workout customization**: For MVP, should the rep counts (10 push-ups, 20 squats) and duration (20 min) be hardcoded, or do you want a settings screen?
3. **Workout history**: Any interest in tracking completed workouts (date/time log), or save that for a later version?

---

## Verification Plan

### Automated Tests
- Unit tests for `useWorkout` hook — verify minute transitions, rep counting, pause/resume, and completion state
- `npm run build` — verify both Electron and Vite production builds succeed

### Manual Verification
- Run Electron app on Mac, complete a full 20-minute workout cycle (can use an accelerated clock for testing)
- Build Android APK via Capacitor, sideload on phone, verify timer and notifications work
- Verify notifications fire at scheduled times on both platforms
