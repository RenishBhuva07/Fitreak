# Fitreak · TESTING

Run lint, typecheck, test, build and test:e2e. Use synthetic users only. Verify 320, 375, 390 × 844, 430, 768, 1024 and 1440 widths. Check offline transitions, keyboard, motion, touch, camera and permission denial.

## Local commands

- npm run typecheck covers app code, Vite, Vitest and browser tests.
- npm run lint checks TypeScript including React Hooks rules.
- npm test runs Vitest. PGlite creates an in-memory database with synthetic auth roles and executes every migration. Component tests run in jsdom. No hosted writes.
- npm run build generates the production bundle, staged local OCR runtime and static allowlist worker.
- npm run test:e2e builds a dedicated local version, starts preview on 127.0.0.1:5191 and launches Chromium. Playwright intercepts the fake Supabase origin. Its HTTP fixture is independent from the SQL tests. The real local Tesseract worker reads a generated image.
- From the repository root run deno check --config supabase/functions/deno.json supabase/functions/reminders/index.ts with Deno 2.

## Browser review

Inspect test-results after each Playwright run. The layout test checks document width at all seven specified sizes for 13 authenticated routes. It records 390 and 1440 screenshots and runs axe WCAG A/AA tags on the wide layout. The workflow tests cover sign-in, onboarding, plan creation, session resume, swipes and visible buttons, undo, save failure, Sunday logging, water, recent meal reuse, supplements, weight, treadmill, profile, theme, progress, offline reload and reduced motion. The interruption test uses Escape at 84 and 196 ms and checks trigger focus. No screen reader, real sensor or device performance certification is implied.

## Before release

- Use two isolated staging users to test signup, email verification, password recovery, session expiry, logout and cross-user record access. Attempt mismatched owner references and stale version writes. Test a lost acknowledgement and verify row counts before retrying.
- Try small phones and desktop browsers, dynamic text, both palettes, OS and in-app reduced motion, VoiceOver, TalkBack, keyboard, rotation, home indicator, virtual keyboard and repeated rapid swipe reversals. Verify metric extremes and long names.
- Deny camera, notification and audio permissions individually. Scan multiple actual displays with glare and ambiguous decimals. Confirm no image leaves the browser and no API response enters Cache Storage. Inspect closed-app push and update delivery on supported installed devices.
- Exercise date rollover, daylight saving changes, profile time-zone resave, historical corrections, archived schedules and large synthetic histories. Check long-task and memory traces under mobile CPU throttling.
