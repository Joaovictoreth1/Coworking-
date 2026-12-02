import { defineConfig, devices } from '@playwright/test'
import { fileURLToPath } from 'node:url'

const frontend = fileURLToPath(new URL('..', import.meta.url))
const api = 'http://127.0.0.1:8010'

export default defineConfig({
    testDir: '.',
    testMatch: '*.e2e.ts',
    forbidOnly: Boolean(process.env.CI),
    retries: 0,
    reporter: [['list'], ['html', { outputFolder: fileURLToPath(new URL('.artifacts/report', import.meta.url)), open: 'never' }]],
    outputDir: '.artifacts/results',
    use: {
        ...devices['Desktop Chrome'],
        baseURL: 'http://127.0.0.1:4175',
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
    },
    webServer: [
        ...(!process.env.E2E_EXTERNAL_API ? [{
            command: 'php artisan serve --host=127.0.0.1 --port=8010 --no-reload',
            cwd: fileURLToPath(new URL('../../backend', import.meta.url)),
            url: `${api}/up`,
        }] : []),
        {
            command: 'node e2e/serve.mjs api',
            cwd: frontend,
            url: 'http://127.0.0.1:4175/',
        },
        {
            command: 'node e2e/serve.mjs pages',
            cwd: frontend,
            url: 'http://127.0.0.1:4176/Coworking-/',
        },
    ],
})
