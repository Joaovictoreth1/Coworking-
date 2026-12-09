import { expect, test } from 'vitest'
import { getSpaceCover } from './spaceImages'
import { getStaticSpace, listStaticSpaces } from './staticSpaces'

test('serves the curated venues as São Paulo catalog-only spaces', () => {
    const data = Array.from({ length: 11 }, (_, index) => getStaticSpace(index + 1))

    expect(data).toHaveLength(11)
    for (const venue of data) {
        expect(venue.booking_enabled).toBe(false)
        expect(venue.source_url).toMatch(/^https:\/\//)
        expect(venue.osm_ref).toBeUndefined()
        expect(getStaticSpace(venue.id).timezone).toBe('America/Sao_Paulo')
    }
})

test('paginates all distinct catalog locations and assigns a different credited cover to each', () => {
    const { meta } = listStaticSpaces({})
    const all = Array.from({ length: meta.last_page }, (_, index) => listStaticSpaces({ page: index + 1 }).data).flat()
    expect(all).toHaveLength(meta.total)
    expect(all.length).toBeGreaterThan(43)
    expect(new Set(all.map(space => space.id)).size).toBe(all.length)
    expect(new Set(all.map(space => getSpaceCover(space).src)).size).toBe(all.length)
    expect(all.every(space => space.booking_enabled === false && getSpaceCover(space).credit)).toBe(true)
    expect(getSpaceCover(getStaticSpace(11)).illustrative).toBe(false)
    expect(listStaticSpaces({ q: 'sao jose dos campos' }).data.every(space => space.city === 'São José dos Campos')).toBe(true)
})

test('uses the requested page size for static catalog pages', () => {
    const first = listStaticSpaces({ perPage: 25 })
    const second = listStaticSpaces({ page: 2, perPage: 25 })
    expect(first.data).toHaveLength(25)
    expect(second.meta).toMatchObject({ current_page: 2, per_page: 25, last_page: Math.ceil(first.meta.total / 25) })
    expect(second.data.some(({ id }) => first.data.some((space) => space.id === id))).toBe(false)
})
