# timer

Time tracker sample PWA: an offline-first countdown timer and stopwatch with projects, lap names, tags and an editable, selectable history, built with Astro, hosted on Netlify.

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
| `src/lib/` | Stopwatch, countdown and history logic, IndexedDB storage |
| `src/styles/themes.css` | Colour themes, each with light and dark values |
| `src/integrations/` | Build step that generates the service worker |
