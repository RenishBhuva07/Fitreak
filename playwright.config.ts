import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'e2e',
  workers: 1,
  timeout: 90000,
  use: { baseURL: 'http://127.0.0.1:5191', viewport: { width: 390, height: 844 }, hasTouch: true },
  webServer: {
    command:
      'node scripts/ocr.mjs && vite build --outDir dist-e2e && node scripts/shell.mjs dist-e2e && vite preview --outDir dist-e2e --host 127.0.0.1 --port 5191 --strictPort',
    url: 'http://127.0.0.1:5191',
    env: {
      VITE_SUPABASE_URL: 'https://fixture.invalid',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fixture_only',
    },
  },
})
