# Fitreak

Fitreak is a premium, mobile-first fitness web app built with React, TypeScript, and Vite. Keep the experience modern, athletic, and minimalist. Prioritize usability and performance throughout a workout.

## Product boundaries

- Preserve confirmed product decisions. Never invent requirements. Ask when an unresolved choice would change product behavior.
- Do not add a rest timer.
- Support animated assets for exercise demonstrations. Reserve space for the media and provide a still alternative for reduced motion.

## Architecture and code

- Organize code by feature under `src/`. Keep related components, hooks, and logic together. Centralize shared constants, utilities, and design tokens as reuse emerges.
- Keep components small and focused. Separate business rules from rendering with pure functions and reusable custom hooks. Avoid duplicated logic, speculative abstractions, and unnecessary dependencies.
- Write strict TypeScript. Type component props, narrow unknown inputs, and avoid `any` and unchecked assertions. Use descriptive PascalCase component names, camelCase functions and variables, and `use` prefixes for hooks.
- Derive values during render and handle actions in event handlers. Reserve effects for synchronization with external systems. Memoize only for a demonstrated benefit.
- Handle loading, empty, and error states where applicable.

## Design and accessibility

- Start with narrow screens and scale up responsively. Make primary actions easy to reach and tap. Use semantic HTML, accessible names, visible keyboard focus, and sufficient contrast.
- Take inspiration from Nike Run Club’s bold, oversized numbers while keeping Fitreak’s identity original. Make key metrics and units easy to scan. Use consistent spacing, type scales, and color hierarchy.
- Build each screen around its primary task. Avoid generic dashboard templates, repetitive card grids, and decorative clutter.

## Motion and feedback

- Use precise, smooth transitions and micro-interactions to communicate state. Give buttons immediate press feedback. Animate counters, progress indicators, workout transitions, and completion celebrations when they aid understanding or motivation.
- Prefer transforms and opacity. Reserve space for changing digits and media to prevent layout shifts. Remove distracting motion and honor `prefers-reduced-motion` with immediate or simplified updates.
- Centralize sound effects and vibration behind separate user preferences. Check browser support, respect user activation requirements, and handle blocked playback or unavailable vibration gracefully. Always communicate the same outcome visually and to assistive technology.

## Project skills

Automatically read and apply the relevant `SKILL.md` files under `.agents/skills/` when working on these tasks.

- [frontend-design](.agents/skills/frontend-design/SKILL.md) guides visual direction, layout, typography, and color for new or redesigned screens.
- [emil-design-eng](.agents/skills/emil-design-eng/SKILL.md) guides new transitions, press states, and interaction polish.
- [improve-animations](.agents/skills/improve-animations/SKILL.md) reviews existing motion, diagnoses dropped frames or interrupted transitions, and identifies unnecessary animation.
- [vercel-react-best-practices](.agents/skills/vercel-react-best-practices/SKILL.md) guides React implementation, review, and refactoring for rendering, data fetching, and bundle performance. Apply guidance relevant to Vite.
- [web-design-guidelines](.agents/skills/web-design-guidelines/SKILL.md) guides UI, accessibility, and usability reviews.

## Development workflow

1. Inspect the working tree, relevant code, and configuration before editing. Plan significant features and explain important architectural decisions.
2. Work in small, reviewable batches. Preserve unrelated changes and keep edits within scope.
3. Run relevant checks. Use `npm run lint` for ESLint and `npm run build` for TypeScript checks and the production build (`tsc -b && vite build`). Run applicable tests when available. No test script is currently configured.
4. For UI changes, use `npm run dev` to verify phone and desktop layouts, touch and keyboard interactions, focus, and reduced motion. Check feedback fallbacks when relevant.
5. Report changed files, verification results, skipped checks, and unresolved issues. Recommend follow-up work when useful.
6. Never commit or push without explicit permission.

## Git Commit Convention

Every commit message must begin with one of these uppercase, square-bracketed prefixes.

| Prefix | Use for |
| --- | --- |
| `[ADD]` | New features, functionality or files |
| `[FIX]` | Bug fixes |
| `[UPDATE]` | Improvements to existing functionality |
| `[REFACTOR]` | Code restructuring |
| `[REMOVE]` | Removal of files or functionality |
| `[STYLE]` | UI and styling changes |
| `[DOCS]` | Documentation |
| `[TEST]` | Testing changes |
| `[CONFIG]` | Configuration changes |
| `[PERF]` | Performance optimizations |

- Keep commit messages concise and descriptive.
- Use imperative language.
- Keep unrelated changes in separate commits.
- Never commit or push without explicit permission.

### Examples

```text
[ADD] Workout tracking dashboard
[FIX] Exercise progress calculation
[CONFIG] Configure application architecture
[DOCS] Add project development guidelines
```

## Development Efficiency

Apply these rules to all future development tasks.

1. Prioritize implementation and working functionality.
2. Read only files relevant to the current task. Avoid repeated repository-wide scans.
3. Perform comprehensive audits only when explicitly requested.
4. Avoid bulk screenshots, visual audit reports, extensive documentation, and unnecessary artifacts.
5. Use only installed skills relevant to the task.
6. When requirements are clear and the change is straightforward, proceed directly to implementation.
7. Target verification to the change. Run TypeScript checks where relevant, ESLint on affected files, and relevant regression tests. Run a production build after significant integration changes.
8. Repeat full test suites, exhaustive viewport checks, or complete Playwright suites only when necessary for correctness or explicitly requested.
9. For UI verification, prioritize the 390 × 844 mobile viewport and one desktop viewport when relevant.
10. Update only documentation affected by meaningful architectural or behavioral changes.
11. Keep progress updates concise.
12. Keep final implementation reports within 10–15 lines whenever possible.
13. Report only completed changes, relevant verification results, remaining blockers, required migration commands when applicable, and a recommended commit message.
14. Preserve data integrity, authentication security, RLS protections, and existing functionality when choosing the scope of verification.
15. Carry the requested changes through implementation and verification. A plan alone does not complete the task.
16. Never commit or push without explicit permission.
