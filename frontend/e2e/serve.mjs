import { build, preview } from 'vite'

const pages = process.argv[2] === 'pages'
const base = pages ? '/Coworking-/' : '/'
const outDir = pages ? 'e2e/.artifacts/pages' : 'e2e/.artifacts/api'

process.env.VITE_STATIC_DATA = String(pages)
process.env.VITE_API_URL = '/api'
const config = { base, build: { outDir, emptyOutDir: true } }
await build(config)
await preview({
    ...config,
    preview: {
        host: '127.0.0.1',
        port: pages ? 4176 : 4175,
        strictPort: true,
        proxy: pages ? undefined : { '/api': 'http://127.0.0.1:8010' },
    },
})
