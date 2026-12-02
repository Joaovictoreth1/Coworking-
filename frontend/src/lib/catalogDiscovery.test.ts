import { expect, test } from 'vitest'
import { catalogHash, catalogOptions, discoverSpaces, emptyCatalogFilters, readCatalogLocation } from './catalogDiscovery'
import { getStaticSpace, listStaticSpaces } from './staticSpaces'

test('restores filters, query, pagination and map view from the hash', () => {
    const state = { search: 'São José', filters: { ...emptyCatalogFilters, city: 'São José dos Campos', hours: true, favorites: true, sort: 'city' as const }, page: 2, view: 'map' as const }
    expect(readCatalogLocation(catalogHash(state))).toEqual(state)
    expect(readCatalogLocation('#/?sort=bad&page=-1&price=bad')).toEqual(readCatalogLocation('#/'))
})

test('combines catalog facets, accent-insensitive search and favorites', () => {
    const { meta } = listStaticSpaces({})
    const catalog = Array.from({ length: meta.last_page }, (_, index) => listStaticSpaces({ page: index + 1 }).data).flat()
    expect(catalogOptions(catalog).brand).toContain('Teia')
    const grajau = getStaticSpace(2001)
    const filters = { ...emptyCatalogFilters, city: 'sao paulo', brand: 'Teia', type: grajau.catalog_details!.types![0], hours: true, favorites: true }
    expect(discoverSpaces(catalog, 'grajau', filters)).toEqual([])
    expect(discoverSpaces(catalog.map((space) => ({ ...space, is_favorite: space.id === grajau.id })), 'grajau', filters).map((space) => space.name)).toEqual(['Teia Grajaú'])
})

test('sorts by name, city and completeness without changing baseline order', () => {
    const a = { ...getStaticSpace(2001), name: 'Zeta', city: 'Arujá' }
    const b = { ...getStaticSpace(2001), name: 'Álfa', city: 'Boituva', opening_hours: [], amenities: [] }
    const spaces = [b, a]
    expect(discoverSpaces(spaces, '', { ...emptyCatalogFilters, sort: 'name' })).toEqual([b, a])
    expect(discoverSpaces(spaces, '', { ...emptyCatalogFilters, sort: 'city' })).toEqual([a, b])
    expect(discoverSpaces(spaces, '', { ...emptyCatalogFilters, sort: 'complete' })).toEqual([a, b])
    expect(spaces).toEqual([b, a])
})

test('filters using confirmed capacity, amenities and weekly rental hours', () => {
    const known = { ...getStaticSpace(2001), capacity: 10, amenities: ['Projetór'], booking_enabled: true,
        availability: [{ day: 1, enabled: true, from: '09:00', to: '17:00' }] }
    const unknown = { ...known, capacity: null }
    const catalogOnly = { ...known, booking_enabled: false }
    const state = { search: '', filters: { ...emptyCatalogFilters, capacity: '8', amenity: 'projetor', weekday: '1' },
        page: 1, view: 'list' as const }
    expect(readCatalogLocation(catalogHash(state))).toEqual(state)
    expect(discoverSpaces([unknown, known, catalogOnly], '', state.filters)).toEqual([known])
})
