# Fitreak · DEPLOYMENT

Build dist for HTTPS at origin root. Rewrite navigation to index.html. Serve service worker with revalidation. Configure Auth redirect URLs. Release requires isolated backend and device checks.

## Application

Use a clean Node 24 environment. Set the public variables described in SETUP before npm run build. Publish dist only after release approval. Never serve dist-e2e to users. Serve the manifest as application/manifest+json, service worker as JavaScript and the OCR .gz as a compressed file without an extra content encoding. Keep /sw.js and index.html revalidated. Hashed assets may use immutable caching. Serve worker, icons and OCR files directly before applying the SPA fallback. Avoid caching any API response. Test the update action in an existing tab before release.

Install on supported Chromium devices from the browser menu. On iOS use Safari Share → Add to Home Screen. Install and push support vary. See https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable .

## Optional scheduled Web Push

1. Generate a VAPID key pair in a secure admin environment with a maintained Web Push utility. Set only VITE_VAPID_PUBLIC_KEY on the frontend. Use the same public key as VAPID_PUBLIC_KEY on the function. Set VAPID_PRIVATE_KEY, VAPID_CONTACT (mailto address) and a high-entropy CRON_SECRET as Edge secrets. The worker uses Supabase-provided SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
2. Review supabase/config.toml. The reminders function verifies x-cron-secret itself, with platform JWT verification off. Confirm missing or wrong secrets return 403. Deploy only to an approved project with supabase functions deploy reminders. Monitor aggregated failure counts without logging secrets or payloads.
3. Enable Cron, pg_net and Vault in that project. Store fitreak_function_url (full HTTPS /functions/v1/reminders endpoint) and fitreak_cron_secret (same secret as above) in Vault. Review and run supabase/schedule.sql once. See https://supabase.com/docs/guides/functions/schedule-functions .
4. Use an installed production build. Configure times in Profile → Reminders, save, then explicitly enable push. Test permission denial, all categories, subscription expiry, repeated invocations in the same minute, sign-out and closed-app delivery. Sunday aggregates distinct saved training dates and explicit recovery.
5. At most one dispatch attempt per device and local minute. A failed send after claiming may miss a reminder. Unsupported push hosts are skipped. The worker processes devices sequentially. Measure throughput and queue saturation before scaling. On an incident unschedule fitreak-reminders, rotate affected keys and require re-subscription after VAPID rotation.

No deployment or hosted database changes were performed.
