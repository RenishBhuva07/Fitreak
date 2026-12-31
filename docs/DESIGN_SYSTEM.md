# Fitreak · DESIGN SYSTEM

Fitreak pairs bold, NRC-inspired tabular scores (`Barlow Condensed`, `800`) with crisp athletic UI typography (`Inter` Variable) across **Dark** and **Light** appearance modes and two signature accent themes: **Mint Pulse** and **Volt**.

## Color Tokens & Appearance Modes

`src/index.css` owns all semantic CSS custom properties, and `src/shared/theme.ts` + `index.html` synchronize `data-appearance` (`dark` | `light`, resolved from `System` / `Dark` / `Light`) and `data-theme` (`mint` | `volt`) before first paint.

### Dark Mode (Default)
- **Mint Pulse**: `--bg: #090D0C`, `--panel: #121916`, `--lift: #1A2420`, `--text: #F5FAF7`, `--muted: #A1B2AA`, `--accent: #70F5BC`, `--accent-fill: #70F5BC`, `--deep: #16B982`, `--ink: #08130E`, `--error: #FFAAA0`, `--border: rgb(245 250 247 / 0.08)`
- **Volt**: `--bg: #090A08`, `--panel: #151612`, `--lift: #20211A`, `--text: #FAFAF5`, `--muted: #ABADA1`, `--accent: #E4FF36`, `--accent-fill: #E4FF36`, `--deep: #C6E52B`, `--ink: #0B0D05`

### Light Mode
- **Mint Pulse**: `--bg: #F6F8F7`, `--panel: #FFFFFF`, `--lift: #EBF0EE`, `--text: #0D1714`, `--muted: #4D5E58`, `--accent: #066C49` (WCAG AA text/icon contrast), `--accent-fill: #27F2BE` (high-energy button/hero fill), `--deep: #0B875C`, `--ink: #071912`, `--error: #A31810`, `--border: rgb(13 23 20 / 0.1)`, `--shadow: 0 1px 3px rgb(13 23 20 / 0.05), 0 8px 24px rgb(13 23 20 / 0.04)`
- **Volt**: `--bg: #F8F8F4`, `--panel: #FFFFFF`, `--lift: #EFEFE7`, `--text: #14150F`, `--muted: #56584B`, `--accent: #495800`, `--accent-fill: #DDF730`, `--deep: #5E7200`, `--ink: #141706`

## Typography & Numerical Hierarchy

- **Display Scores**: `Barlow Condensed` (`800`, `font-variant-numeric: tabular-nums`) — hero counts reach `104px`, secondary scores `32–64px`, summary/timer figures `22–26px`.
- **Interface & Reading**: `Inter` Variable (`12–16px` labels/units; `16px/1.45` body; single `<h1>` per route).
- **Units**: Secondary units inside `.score` / `.metric` render in muted `<small>` (`16px` `Inter`).

## Icon System

- **Library**: `@phosphor-icons/react` (tree-shaken named imports only; zero `lucide-react`).
- **Weights & Sizes**:
  - Active navigation: `weight="fill"`, `22–24px`
  - Inactive navigation: `weight="regular"`, `22–24px`
  - Feature cards (`Today`, `Intake`): `weight="duotone"`, `26–28px`
  - Primary actions: `weight="fill"` or `weight="bold"`, `18–20px`
  - Controls & forms: `weight="regular"` or `weight="bold"`, `18–20px`

## Layout, Cards & Accessibility

- **Rhythm & Targets**: 4px rhythm, `44px` minimum icon/link touch targets (`.icon`, `.inline-action`, `.chip`), `48px` inputs, `54px` primary actions, `26px` card radius, `15px` control radius.
- **Navigation**: 5-destination architecture (`Today`, `Routine`, `Intake`, `Progress`, `Settings`) with mobile floating bottom bar, tablet rail (`768–1023px`), and collapsible desktop sidebar (`1024px+`).
- **Accessibility**: Visually-hidden `.skip-link` (`Skip to content`), single `<h1>` per view, visible `3px` `:focus-visible` outlines, reduced-motion support (`prefers-reduced-motion` + `p.reduce`), and corresponding buttons for every swipe.
- **Microcopy**: Confident, supportive, concise, sentence case, zero guilt-inducing missed-day language, zero fabricated achievements.
