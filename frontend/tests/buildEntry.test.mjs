import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'

const frontend = fileURLToPath(new URL('../', import.meta.url))
const bootBundle = `
  import assert from 'node:assert/strict'
  import { readFileSync } from 'node:fs'
  import { join } from 'node:path'
  import { pathToFileURL } from 'node:url'
  import { JSDOM } from 'jsdom'

  const [out, base, mode] = process.argv.slice(1)
  const dom = new JSDOM(readFileSync(join(out, 'index.html'), 'utf8'), {
    url: 'https://coworking.example.com' + base + '#/login',
  })
  const { window } = dom
  globalThis.window = window
  globalThis.document = window.document
  globalThis.localStorage = window.localStorage
  globalThis.sessionStorage = window.sessionStorage
  window.DOMTokenList.prototype.supports = (token) => token === 'modulepreload'
  try {
    const entry = document.querySelector('script[type="module"][src]')?.getAttribute('src')
    assert.ok(entry?.startsWith(base + 'assets/'), 'Vite must emit a JavaScript entry at the configured base')
    const root = document.getElementById('root')
    assert.ok(root)
    await import(pathToFileURL(join(out, entry.slice(base.length))))
    const expected = mode === 'api' ? 'Entrar' : 'Catálogo de coworkings'
    await new Promise((resolve, reject) => {
      const rendered = () => root.querySelector('h1')?.textContent === expected
      if (rendered()) return resolve()
      const observer = new window.MutationObserver(() => {
        if (!rendered()) return
        clearTimeout(timeout)
        observer.disconnect()
        resolve()
      })
      const timeout = setTimeout(() => reject(new Error('React did not render: ' + root.textContent)), 5000)
      observer.observe(root, { childList: true, subtree: true })
    })
    assert.equal(Boolean(root.querySelector('form input[type="password"]')), mode === 'api')
  } finally {
    window.close()
  }
`

test.each([
    ['api', '/', 'false'],
    ['pages', '/Coworking-/', 'true'],
])('the %s production build mounts React and preserves the standalone catalog', (mode, base, staticData) => {
    const out = mkdtempSync(join(tmpdir(), 'coworking-build-'))
    try {
        execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', out], {
            cwd: frontend,
            env: { ...process.env, VITE_BASE_PATH: base, VITE_STATIC_DATA: staticData },
        })
        writeFileSync(join(out, 'package.json'), '{"type":"module"}')
        execFileSync(process.execPath, ['--input-type=module', '-e', bootBundle, out, base, mode], { cwd: frontend })
        expect(readFileSync(join(out, 'catalogo.html')).equals(readFileSync(join(frontend, 'public/catalogo.html')))).toBe(true)
    } finally {
        rmSync(out, { recursive: true, force: true })
    }
}, 20_000)
