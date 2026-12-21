---
name: Grounded Utility
colors:
  surface: '#131315'
  surface-dim: '#131315'
  surface-bright: '#39393b'
  surface-container-lowest: '#0d0e10'
  surface-container-low: '#1b1b1d'
  surface-container: '#1f2021'
  surface-container-high: '#292a2c'
  surface-container-highest: '#343537'
  on-surface: '#e4e2e4'
  on-surface-variant: '#c4c6cd'
  inverse-surface: '#e4e2e4'
  inverse-on-surface: '#303032'
  outline: '#8e9197'
  outline-variant: '#44474d'
  surface-tint: '#b6c7e5'
  primary: '#b6c7e5'
  on-primary: '#203149'
  primary-container: '#2a3b53'
  on-primary-container: '#94a5c2'
  inverse-primary: '#4e5f79'
  secondary: '#f4bc7b'
  on-secondary: '#472a00'
  secondary-container: '#643f07'
  on-secondary-container: '#e0ab6c'
  tertiary: '#e2c37e'
  on-tertiary: '#3f2e00'
  tertiary-container: '#4a3700'
  on-tertiary-container: '#bda15f'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#d4e3ff'
  primary-fixed-dim: '#b6c7e5'
  on-primary-fixed: '#091c33'
  on-primary-fixed-variant: '#374860'
  secondary-fixed: '#ffddb8'
  secondary-fixed-dim: '#f4bc7b'
  on-secondary-fixed: '#2b1700'
  on-secondary-fixed-variant: '#643f07'
  tertiary-fixed: '#ffdf98'
  tertiary-fixed-dim: '#e2c37e'
  on-tertiary-fixed: '#251a00'
  on-tertiary-fixed-variant: '#59440a'
  background: '#131315'
  on-background: '#e4e2e4'
  surface-variant: '#343537'
typography:
  headline-xl:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-xl-mobile:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  unit: 8px
  container-max: 1280px
  gutter: 24px
  margin-mobile: 16px
  margin-desktop: 40px
---

## Brand & Style

The design system is built on the philosophy of **"Workshop Resilience."** It rejects the ephemeral slickness of modern SaaS in favor of a UI that feels heavy, intentional, and enduring. It serves artisans and stewards—people who value tools that last and systems that work without fanfare.

The aesthetic combines **Minimalism** with **Tactile Industrialism**. We prioritize clear hierarchies, sturdy borders, and a deep, earthy color palette. The goal is to evoke the feeling of a well-organized physical workshop: every tool has its place, the surfaces are worn but clean, and the atmosphere is one of focused, quiet authority.

Key principles:
- **Human-Scale:** Interfaces designed for focus, not distraction.
- **Grounded:** Visual weight is concentrated at the bottom or through deep, soil-like backgrounds.
- **Empathetic Authority:** Communication is direct and professional, never cold.

## Colors

There are two themes, each with a light and a dark mode. By default the app uses **Steel** and follows the system light/dark setting. The implementation is `src/styles/themes.css`; keep it and this section in step. The tokens in the front matter above are the Steel dark palette.

- **Steel:** neutral surfaces with steel blue structure.
- **Soil & Timber:** the "Soil and Steel" metaphor in full. High-pigment earth tones give a stable, low-fatigue environment.

| Role | Steel light | Steel dark | Soil light | Soil dark |
| --- | --- | --- | --- | --- |
| Background | #fbf9fb | #131315 | #fbf4ec | #2a170f (Soil) |
| Text | #1b1b1d | #e4e2e4 | #2a170f | #f3e9e2 |
| Card surface | #f0eef0 | #1f2021 | #f2e7db | #382720 |
| Raised surface | #e4e2e4 | #343537 | #e6d6c8 | #4d403a (Timber) |
| Secondary text | #44474d | #c4c6cd | #5c4a40 | #d6c6bc |
| Border | #c4c6cd | #44474d | #cfbbab | #6b5a52 |
| Accent text and controls | #4e5f79 | #b6c7e5 | #2a3b53 | #f7d790 |
| Harvest highlight | #80561d | #f4bc7b | #80561d | #dea96a |
| Selected navigation | #d4e3ff | #2a3b53 | #f7d790 | #4d403a |

- **Primary action (Steel Blue, #2a3b53):** the same in every theme and mode, with white text.
- **Harvest highlight:** progress rings, selection, net totals and negative tags.
- **Deep Oxide (#2d1613):** reserved for destructive actions. Not yet used.

## Typography

Typography in the design system is strictly utilitarian. We use **Inter** for its exceptional legibility and neutral, professional character. 

Hierarchy is established through weight and scale rather than decorative flourishes. Headlines should feel architectural—solid and grounded. Body text maintains generous line-height to ensure readability during long periods of technical stewardship. Use `label-sm` with slight tracking (letter spacing) for metadata and technical specs to mimic industrial stamping.

## Layout & Spacing

The app is a phone-style single column, at most 480px wide and centred on larger screens: an app bar, scrolling content and bottom navigation. Primary controls stay on screen on small and landscape phones. The 1280px fixed grid below applies only to any future wide layout.

- **Grid:** A 12-column grid system is used for desktop, 6-column for tablet, and 2-column for mobile.
- **Rhythm:** All spacing (padding, margins, gaps) must be multiples of the 8px base unit.
- **Density:** We favor "Comfortable" density. White space is treated as "room to work," ensuring the UI never feels cluttered or frantic. Large sections are separated by 64px or 80px gaps to denote clear transitions between different "workstations" in the app.

## Elevation & Depth

Depth is conveyed through **Tonal Layering** and **Micro-Insets** rather than floating shadows. 

- **Surface Tiers:** The background is the lowest level. Card surfaces sit on it, and raised surfaces (selected or floating elements) sit above those.
- **Tactile Borders:** Instead of drop shadows, use 1px solid borders. For interactive elements, use a "top-light" effect—a subtle 1px border-top that is slightly lighter than the surface to simulate a physical edge catching the light.
- **Depth of Field:** Background blurs (Backdrop Filter: 12px) are used only for modal overlays to keep the user focused on the task at hand without losing the context of the "workshop."

## Shapes

The shape language is **Subdued and Functional**. We use a "Soft" corner radius (4px) across almost all elements. This radius is enough to prevent the UI from feeling aggressive or sharp, but tight enough to maintain a sense of precision and engineering.

- **Buttons & Inputs:** 4px radius.
- **Cards & Modals:** 8px radius (rounded-lg).
- **Icons:** Use a consistent 2px stroke weight with slightly rounded joins to match the UI's radius.

## Components

### Buttons
- **Primary:** Steel Blue (#2a3b53) background with white text. No gradient. 1px inset top-border for tactile feel.
- **Secondary:** Transparent background with a 2px border in the Border colour.
- **Destructive:** Deep Oxide (#2d1613) with high-contrast text.

### Inputs & Fields
- Fields use the Background colour with a 1px border.
- On focus, a 2px outline in the accent colour is shown.

### Cards
- Used for grouping related tools or data. 
- Background: Card surface.
- Border: 1px solid in the Border colour.

### Chips & Tags
- Used for status and categorization.
- Use a pill-shape (though the design system is generally square, chips are the exception for distinctness).
- Selected chips take the Raised surface with a Harvest border.
- Negative tags have a dashed Harvest border, so they do not rely on colour alone.

### Lists
- Data lists should use "Zebra Striping" with very low contrast between the background and Card surface.
- Dividers are 1px solid in the Border colour.

### Time
- Show durations with units (`05m 07.21s`, `1h 05m 32s`), never colon-separated, and use tabular figures.
