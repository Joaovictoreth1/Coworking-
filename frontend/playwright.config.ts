import { defineConfig, devices } from '@playwright/test'

const origin = 'http://127.0.0.1:4328'

export default defineConfig({
    testDir: './tests/e2e',
    testMatch: '**/*.pw.ts',
    use: { baseURL: origin + '/Coworking-/', trace: 'retain-on-failure' },
    projects: [
        { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 950 } } },
        { name: 'mobile', use: { ...devices['Pixel 5'] } },
    ],
    webServer: {
        command: 'npm run preview -- --host 127.0.0.1 --port 4328 --strictPort',
        url: origin + '/Coworking-/',
        env: { VITE_BASE_PATH: '/Coworking-/' },
    },
})
