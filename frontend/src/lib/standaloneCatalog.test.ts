/// <reference types="node" />

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createServer } from 'vite'
import { catalogBuild, splitCatalogPhotos } from '../../catalogBuild'

const html = readFileSync(new URL('../../public/catalogo.html', import.meta.url), 'utf8')
const embedded = (pattern: RegExp) => JSON.parse(html.match(pattern)?.[1] ?? 'null')
const venues = embedded(/<script id="catalog-data" type="application\/json">([\s\S]*?)<\/script>/) as Array<{
    id: number
    name: string
    city: string
    booking_enabled: boolean
    catalog_details: { photo: { file: string; author: string; license: string; illustrative: boolean } }
}>
const photos = embedded(/<script id="photo-data" type="application\/json">([\s\S]*?)<\/script>/) as Record<string, string>
const itemList = embedded(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)

describe('standalone catalog snapshot', () => {
    it('embeds a distinct credited WebP for every catalog-only venue', () => {
        expect(venues.length).toBeGreaterThan(0)
        expect(new Set(venues.map(venue => venue.id)).size).toBe(venues.length)
        expect(new Set(venues.map(venue => venue.catalog_details.photo.file)).size).toBe(venues.length)
        expect(new Set(Object.values(photos)).size).toBe(venues.length)
        for (const venue of venues) {
            const photo = venue.catalog_details.photo
            expect(venue.booking_enabled).toBe(false)
            expect(photo.author && photo.license).toBeTruthy()
            expect(typeof photo.illustrative).toBe('boolean')
            expect(Buffer.from(photos[photo.file], 'base64').subarray(8, 12).toString()).toBe('WEBP')
        }
    })

    it('publishes structured data linking to every venue exactly once', () => {
        const slug = (value: string) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '')
            .toLocaleLowerCase('pt-BR').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
        expect(itemList.numberOfItems).toBe(venues.length)
        expect(itemList.itemListElement.map((item: { url: string }) => new URL(item.url).hash)).toEqual(
            venues.map(venue => '#/espaco/' + slug(venue.name + '-' + venue.city)),
        )
    })

    it('moves only photo bytes out of the hosted HTML and preserves every photo', () => {
        const hosted = splitCatalogPhotos(html)
        expect(hosted.html).not.toContain('id="photo-data"')
        expect(hosted.photos).toEqual(photos)
        expect(hosted.html).toContain(html.match(/<script id="catalog-data"[\s\S]*?<\/script>/)?.[0])
        expect(hosted.html).toContain(html.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>/)?.[0])
    })

    it('serves the same local WebP bytes under the Vite development base', async () => {
        const server = await createServer({
            configFile: false,
            base: '/Coworking-/',
            plugins: [catalogBuild()],
            server: { host: '127.0.0.1', port: 0, watch: null },
        })
        try {
            await server.listen()
            const url = server.resolvedUrls!.local[0]
            const [file, photo] = Object.entries(photos)[0]
            const response = await fetch(new URL('catalogo-fotos/' + file, url))
            expect(response.headers.get('content-type')).toBe('image/webp')
            expect(Buffer.from(await response.arrayBuffer()).toString('base64')).toBe(photo)
        } finally {
            await server.close()
        }
    })
})
