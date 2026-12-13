import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Plugin } from 'vite'

const photoScript = /^[ \t]*<script id="photo-data" type="application\/json">([\s\S]*?)<\/script>\r?\n/m

export function splitCatalogPhotos(html: string) {
    const embedded = html.match(photoScript)
    if (!embedded) throw new Error('Catalog is missing its embedded photos')
    const photos = JSON.parse(embedded[1]) as Record<string, string>
    for (const file of Object.keys(photos)) {
        if (!/^[\w-]+\.webp$/.test(file)) throw new Error(`Invalid catalog photo filename: ${file}`)
    }
    return { html: html.replace(photoScript, ''), photos }
}

export function catalogBuild(): Plugin {
    return {
        name: 'coworking-catalog-photos',
        apply: 'build',
        async writeBundle({ dir }) {
            if (!dir) return
            const catalog = join(dir, 'catalogo.html')
            const { html, photos } = splitCatalogPhotos(await readFile(catalog, 'utf8'))
            const photoDir = join(dir, 'catalogo-fotos')
            await mkdir(photoDir, { recursive: true })
            await Promise.all(Object.entries(photos).map(([file, photo]) =>
                writeFile(join(photoDir, file), Buffer.from(photo, 'base64')),
            ))
            await writeFile(catalog, html)
        },
    }
}
