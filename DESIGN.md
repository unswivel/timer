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

The palette is rooted in the "Soil and Steel" metaphor. Instead of digital blacks or neon blues, we use high-pigment earthy tones that provide a stable, low-fatigue environment.

- **Primary (Steel Blue - #2a3b53):** Used for structural elements, primary actions, and indicators of stability.
- **Secondary & Tertiary (The Harvest - #dea96a, #f7d790):** These warm tones provide optimism and highlight key information. Use these for progress indicators, success states, and subtle highlights.
- **Accent (Deep Oxide - #2d1613):** A "slash" against bottlenecks. Use sparingly for destructive actions or to draw attention to critical manual constraints.
- **Foundation (Soil & Timber - #2a170f, #4d403a):** These form the base of the UI. Backgrounds should use the Soil hex, while containers and cards use the Timber hex to create tonal separation.

## Typography

Typography in the design system is strictly utilitarian. We use **Inter** for its exceptional legibility and neutral, professional character. 

Hierarchy is established through weight and scale rather than decorative flourishes. Headlines should feel architectural—solid and grounded. Body text maintains generous line-height to ensure readability during long periods of technical stewardship. Use `label-sm` with slight tracking (letter spacing) for metadata and technical specs to mimic industrial stamping.

## Layout & Spacing

The layout follows a **Fixed Grid** philosophy. Content is contained within a 1280px maximum width to maintain focus and prevent "information drift" on wide monitors.

- **Grid:** A 12-column grid system is used for desktop, 6-column for tablet, and 2-column for mobile.
- **Rhythm:** All spacing (padding, margins, gaps) must be multiples of the 8px base unit.
- **Density:** We favor "Comfortable" density. White space is treated as "room to work," ensuring the UI never feels cluttered or frantic. Large sections are separated by 64px or 80px gaps to denote clear transitions between different "workstations" in the app.

## Elevation & Depth

Depth is conveyed through **Tonal Layering** and **Micro-Insets** rather than floating shadows. 

- **Surface Tiers:** The "Soil" (#2a170f) is the lowest level. "Timber" (#4d403a) surfaces sit on top. Active workspaces or focused cards use a slightly lightened version of Timber.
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
- **Secondary:** Transparent background with a 2px Timber (#4d403a) border. 
- **Destructive:** Deep Oxide (#2d1613) with high-contrast text.

### Inputs & Fields
- Fields should have a Soil (#2a170f) background and a 1px Timber border. 
- On focus, the border changes to Steel Blue, and a subtle inner glow is applied to simulate depth.

### Cards
- Used for grouping related tools or data. 
- Background: Timber (#4d403a). 
- Border: 1px solid, slightly lighter than the background to define the edge.

### Chips & Tags
- Used for status and categorization.
- Use a pill-shape (though the design system is generally square, chips are the exception for distinctness).
- Backgrounds use muted versions of the secondary (Harvest) colors.

### Lists
- Data lists should use "Zebra Striping" with very low contrast between the two soil tones to maintain legibility in dense data views.
- Dividers should be 1px solid Timber.