# Fitreak · SECURITY

Publishable key only in Vite. Supabase Auth owns session persistence. Keep private data in memory only. Never upload or store treadmill images. Verify isolation with two accounts before release.

## Release checks

- Validate the HTTPS project origin (HTTP only on loopback) and sb_publishable_ key. Supabase Auth persists its own session, including refresh credentials. Protect the origin from XSS, restrict scripts and avoid third-party trackers. Never place health data in auth metadata.
- Cache only build-known static paths. API fetches use no-store. No persisted query state or service worker write queue. Keep the theme name as the sole custom local preference. A fresh QueryClient per account and cache teardown protect user switches.
- Enforce ownership in PostgreSQL for reads and writes. Keep service-role access and VAPID private key in Edge secrets. The reminder endpoint accepts only POST with a dedicated secret, restricts destination hosts and does not log payloads. Restrict access to Vault, scheduler and pg_net queue records.
- Device capture uses the platform file picker and resets the input immediately. Tesseract reads locally. Terminate the worker on success, failure or cancellation. OS camera behavior is outside browser control.
- Protect lock-screen privacy. Enable device notifications only by explicit action. Verify shared-device unsubscription, credential expiry and access revocation in staging. Review data retention, export, deletion, privacy notice and applicable consent obligations before distribution.
- PGlite emulates auth.uid() and roles. Live two-user isolation through PostgREST, email confirmations, reset links, abuse controls and token expiry remain release gates. See https://supabase.com/docs/guides/getting-started/api-keys .
