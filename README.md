# timer

Time tracker sample PWA: an offline-first stopwatch and countdown timer built with Astro and hosted on Netlify.

## Features

- **Stopwatch:** laps with optional names, an optional project, and one-tap start for recent projects.
- **Tags:** on a run or a lap. Time tagged with a leading `-` (such as `-break`) is left out of the net total.
- **History:** Reset saves the run. Runs can be edited or deleted.
- **Totals and reporting:** filter by project, select runs or laps to total them, select tagged or untagged time, and mark it `reported`.
- **Archiving:** runs tagged `archived` are hidden unless you ask to see them.
- **Countdown:** optional auto-lap (also laps a running stopwatch), auto-restart, and sync to the current stopwatch lap. It shows in the header of every screen.
- **Themes:** Steel or Soil & Timber, in light, dark or system mode.
- **Offline:** installable, works without a connection, and offers a refresh when a new version is deployed.

## Your data

Everything stays in this browser on this device. There is no account, sync, backup or export: clearing site data erases your history.

The countdown alarm only sounds while the app is open, and browsers may delay or mute it in the background or with the screen locked.

## Development

```sh
pnpm install
pnpm dev       # development server (no service worker)
pnpm build     # static site in dist/, including sw.js
pnpm preview   # serve the build to try offline support
```

| Path | Contents |
| --- | --- |
| `src/layouts/` | App shell |
| `src/components/`, `src/pages/` | UI and routes |
| `src/scripts/` | Client-side code for the pages |
| `src/lib/` | Stopwatch, countdown and history logic, IndexedDB storage |
| `src/styles/themes.css` | Colour themes, each with light and dark values |
| `src/integrations/` | Build step that generates the service worker |

See `AGENTS.md` for architecture rules and `DESIGN.md` for the visual design.
