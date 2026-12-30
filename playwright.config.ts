import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.TEST_PORT ?? 47911);

/** Against a build: `astro dev` does not show what the CSP would block. */
export default defineConfig({
    testDir: 'catalogue/tests',
    outputDir: `node_modules/.cache/playwright/${port}`,
    fullyParallel: true,
    workers: process.env.CI ? '100%' : '75%',
    timeout: 30_000,
    expect: { timeout: 10_000 },
    // What fails by chance is said and does not stop a version. What is wrong fails three times.
    retries: process.env.CI ? 2 : 0,
    forbidOnly: Boolean(process.env.CI),
    reporter: 'line',
    use: { baseURL: `http://127.0.0.1:${port}` },
    projects: [
        { name: 'chromium', use: devices['Desktop Chrome'] },
        // Only what Safari does in another way: the focus, the native fields and what floats.
        // Not on GitHub: WebKit on Linux is not Safari, and draws ten times slower.
        ...(process.env.CI
            ? []
            : [
                  {
                      name: 'webkit',
                      use: devices['Desktop Safari'],
                      testMatch: ['floating.test.ts', 'forms.test.ts', 'lists.test.ts'],
                  },
              ]),
    ],
    webServer: {
        command: 'node catalogue/dist/server/entry.mjs',
        env: { HOST: '127.0.0.1', PORT: String(port) },
        port,
    },
});
