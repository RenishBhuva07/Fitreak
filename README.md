# Fitreak

Mobile-first React fitness PWA with an online-only Supabase data layer.

Use Node 24 LTS and npm. Install with `npm ci`, copy `.env.example` to `.env.local`, then follow [local setup](docs/SETUP.md) to configure a dedicated Supabase project. Run `npm run dev`. Without the public project URL and publishable key, the app displays setup instructions.

- [Product](docs/PRODUCT.md) and [decisions](docs/DECISIONS.md)
- [Architecture](docs/ARCHITECTURE.md), [schema](docs/DATABASE.md) and [security](docs/SECURITY.md)
- [Design](docs/DESIGN_SYSTEM.md), [motion](docs/MOTION.md), [feedback](docs/FEEDBACK.md) and [assets](docs/ASSETS.md)
- [Verification](docs/TESTING.md) and [deployment gates](docs/DEPLOYMENT.md)
- [Current state](docs/PROGRESS.md) and [phase checklist](docs/TASKS.md)

Local checks are `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` and `npm run test:e2e`. Browser tests require Playwright Chromium. They run a dedicated fixture build without a live account.
