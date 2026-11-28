import { defineConfig, devices } from '@playwright/test'

const PORT = Number(process.env.QA_PORT ?? 4173)

export default defineConfig({
  testDir: './qa/e2e',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: 0,
  timeout: 45_000,
  expect: { timeout: 6_000 },
  reporter: [['list'], ['json', { outputFile: 'qa/report/results.json' }], ['html', { outputFolder: 'qa/report/html', open: 'never' }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    // la SPEC está escrita para el sitio en español; con i18n, el idioma sale de navigator.language
    locale: 'es-ES',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    {
      name: 'mobile',
      use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
    },
  ],
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    port: PORT,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
