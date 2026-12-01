import { expect, test } from 'vitest'
import { getStaticSpace, listStaticSpaces } from './staticSpaces'

test('serves the curated venues as São Paulo catalog-only spaces', () => {
    const { data } = listStaticSpaces({})

    expect(data).toHaveLength(11)
    for (const venue of data) {
        expect(venue.booking_enabled).toBe(false)
        expect(venue.source_url).toMatch(/^https:\/\//)
        expect(venue.osm_ref).toBeUndefined()
        expect(getStaticSpace(venue.id).timezone).toBe('America/Sao_Paulo')
    }
})
