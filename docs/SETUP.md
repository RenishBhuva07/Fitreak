# Fitreak · SETUP

Use Node 24 LTS and npm ci. Configure .env.local with Supabase URL and publishable key. Apply migrations to an isolated project. Run npm run dev.

## Start locally

```sh
npm ci
cp -n .env.example .env.local
npm run dev
```

Use the URL printed by Vite. Use Node 24 LTS for the full toolchain. Node 25 falls outside the engine range of the installed Vitest and jsdom releases. No app data is available until configuration succeeds.

1. Select a dedicated development Supabase project. In its SQL editor run the four migration files under supabase/migrations in filename order once on a new database. For an existing installation with 001–003 already applied, only 202612300004_starter_routine.sql is pending. Alternatively apply them with the Supabase CLI against an isolated target. Keep the public schema exposed to the Data API. Do not grant anonymous access.
2. Enable email/password Auth. Configure the actual dev site URL and allow redirects to the origin and /auth?reset=1. Check confirmation email delivery and recovery links with test accounts.
3. Set VITE_SUPABASE_URL to the project origin and VITE_SUPABASE_PUBLISHABLE_KEY to the sb_publishable_ value in .env.local. Restart Vite. Never use the secret or service-role value here.
4. VITE_VAPID_PUBLIC_KEY is optional for local development. Push and service worker registration require a production build. See DEPLOYMENT.
5. For tests run npx playwright install chromium once, then npm run test:e2e. This uses a separate dist-e2e build and fixture origin. Tests do not need Supabase secrets. See TESTING.

A setup screen signals missing or invalid public configuration. A failed account load can indicate unapplied migrations, permission errors or a service outage. Keep secrets out of screenshots and logs.
