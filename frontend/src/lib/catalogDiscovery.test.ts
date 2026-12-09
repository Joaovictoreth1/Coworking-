import { expect, test, vi } from 'vitest'
import { catalogHash, catalogOptions, discoverSpaces, emptyCatalogFilters, loadCatalog, readCatalogLocation } from './catalogDiscovery'
import { publicSpacesApi } from './spaces'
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

test('combines text and inverted price bounds while keeping unpriced venues last', () => {
    const venue = getStaticSpace(2001)
    const spaces = [
        { ...venue, name: 'Café sem preço', is_free: false, hourly_price: null },
        { ...venue, name: 'Café caro', is_free: false, hourly_price: 40 },
        { ...venue, name: 'Café barato', is_free: false, hourly_price: 10 },
        { ...venue, name: 'Biblioteca', is_free: true, hourly_price: null },
    ]
    const names = (results: typeof spaces) => results.map((space) => space.name)
    expect(names(discoverSpaces(spaces, 'cafe', {
        ...emptyCatalogFilters, priceType: 'hourly', minPrice: '50', maxPrice: '10', sort: 'price_asc',
    }))).toEqual(['Café barato', 'Café caro'])
    expect(names(discoverSpaces(spaces, 'cafe', {
        ...emptyCatalogFilters, sort: 'price_desc',
    }))).toEqual(['Café caro', 'Café barato', 'Café sem preço'])
})

test('collects catalog pages in order without returning duplicate venues', async () => {
    const venue = getStaticSpace(1)
    const list = vi.spyOn(publicSpacesApi, 'list').mockImplementation(async ({ page = 1 }) => ({
        data: [{ ...venue, id: page === 2 ? 1 : page }],
        meta: { current_page: page, last_page: 6, per_page: 1, total: 6 },
    }))
    try {
        expect((await loadCatalog()).map(({ id }) => id)).toEqual([1, 3, 4, 5, 6])
        expect(list.mock.calls.map(([filters]) => filters.page ?? 1)).toEqual([1, 2, 3, 4, 5, 6])
        expect(list.mock.calls.map(([filters]) => filters.perPage)).toEqual(Array(6).fill(100))
    } finally {
        list.mockRestore()
    }
})
