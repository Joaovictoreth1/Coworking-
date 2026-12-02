import { spawn, spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const directory = mkdtempSync(join(tmpdir(), 'coworking-e2e-'))
const database = join(directory, 'database.sqlite')
const options = {
    cwd: fileURLToPath(new URL('../../backend', import.meta.url)),
    stdio: 'inherit',
    env: {
        ...process.env,
        APP_ENV: 'testing',
        APP_KEY: `base64:${randomBytes(32).toString('base64')}`,
        APP_CONFIG_CACHE: join(directory, 'config.php'),
        DB_CONNECTION: 'sqlite',
        DB_DATABASE: database,
        DB_URL: '',
        CACHE_STORE: 'array',
        SESSION_DRIVER: 'array',
        QUEUE_CONNECTION: 'sync',
        PHP_CLI_SERVER_WORKERS: '1',
    },
}

process.on('exit', () => rmSync(directory, { recursive: true, force: true }))
writeFileSync(database, '', { flag: 'wx' })

const migration = spawnSync('php', ['artisan', 'migrate:fresh', '--seed', '--force'], options)
if (migration.error) throw migration.error
if (migration.status !== 0) process.exit(migration.status ?? 1)

const server = spawn('php', ['artisan', 'serve', '--host=127.0.0.1', '--port=8010', '--no-reload'], options)
for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => server.kill(signal))
}
server.on('exit', (code, signal) => { process.exitCode = code ?? (signal === 'SIGTERM' ? 0 : 1) })
