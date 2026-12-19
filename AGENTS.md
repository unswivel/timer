This is a timer application as a demonstration of Offline-first PWA capabilities

## Architecture

### Astro + Netlify

This application is a static generated MPA site built using Astro and hosted on Netlify

Minimize dependencies and keep libraries light-weight as much as possible.

Follow Astro best-practices.  Use layouts, pages, and components with component-scoped styles.

### Style and Design

Use an app style design. Site color and design guideance is defined in DESIGN.md

Use semantic classnames especially when defining global styles.  Use CSS variables for color/theme relatead styles.  Avoid tailwind and tailwind style utility classname

### Local Data Storage

- Use IndexedDB or OPFS for local-first data storage.

## Development

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
