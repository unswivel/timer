This is a timer application as a demonstration of Offline-first PWA capabilities

## Architecture

### Astro + Netlify

This application is a static generated MPA site built using Astro and hosted on Netlify

Minimize dependencies and keep libraries light-weight as much as possible.

Follow Astro best-practices.  Use layouts, pages, and components with component-scoped styles.

Exceptions to scoped styles: elements created by scripts need global selectors (`:global()` or `src/styles/`), and styles shared between components live in `src/styles/`.

### Code Layout

- `src/lib/`: data types and logic, mostly pure functions, plus storage.
- `src/scripts/`: client-side code that connects `lib` to the pages.
- `src/integrations/`: build step that generates the service worker and stamps the app version.

### Style and Design

Use an app style design. Site color and design guideance is defined in DESIGN.md

Use semantic classnames especially when defining global styles.  Use CSS variables for color/theme relatead styles.  Avoid tailwind and tailwind style utility classname

### Local Data Storage

- Use IndexedDB or OPFS for user data (runs, stopwatch and countdown state, recent names and tags).
- `localStorage` and `sessionStorage` are fine for site and runtime data, such as the theme selection. The theme is in `localStorage` so it can be applied before first paint.
- All user data is in one object store, accessed through `src/lib/db.ts`. History runs use `run:<id>` keys.
- Do not raise the database version without an upgrade plan: tabs still running the old code can block the upgrade and stall new pages.
- There are no data migrations. New fields must be optional so that saved data still loads.
- A change that must happen completely or not at all goes in one transaction (`write` or `transact`).

### Countdown

- `src/scripts/countdown-engine.ts` runs on every page. Make all countdown changes through its `apply`, which updates the countdown and stopwatch in one transaction so two tabs cannot record the same lap twice.
- Time comes from wall-clock timestamps, never from counted ticks.
- The countdown is never saved to history. Its auto-laps are added to a running stopwatch.

### Offline and Updates

- Pages load from the network first and fall back to the cache; other built assets are cache first.
- New service workers take over immediately, and open pages offer a refresh. Do not make them wait for tabs to close: that left users on stale versions.

## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

Use `pnpm`. The service worker only exists in a build: test offline and update behaviour with `pnpm build && pnpm preview`.

There are no automated tests or type checking yet. Check changes in a browser, including small (320x568) and landscape screens, both themes, and light and dark modes. A successful build does not show that styles or scripts work.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
