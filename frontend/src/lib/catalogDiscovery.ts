import { EMPTY_FILTERS, SORT_OPTIONS, publicSpacesApi, type FilterState, type Space } from './spaces'
import { normalizeSpaceText, searchSpaces, sortSpacesByPrice, spacePrices } from './spaceSearch'

export const catalogSorts = [
    ...SORT_OPTIONS,
    { value: 'name', label: 'Nome (A–Z)' },
    { value: 'city', label: 'Cidade (A–Z)' },
    { value: 'complete', label: 'Mais completos' },
] as const

export type CatalogFilters = Omit<FilterState, 'sort'> & {
    sort: typeof catalogSorts[number]['value']
    city: string
    brand: string
    type: string
    hours: boolean
    favorites: boolean
}

export const emptyCatalogFilters: CatalogFilters = {
    ...EMPTY_FILTERS, city: '', brand: '', type: '', hours: false, favorites: false,
}

const collator = new Intl.Collator('pt-BR', { sensitivity: 'base' })
const brands = [
    ['Teia', /^teia\b/], ['GoWork', /^gowork\b/], ['Regus / IWG', /^(regus|iwg)\b/],
    ['Eureka', /^eureka\b/], ['Club Coworking', /^club coworking\b/], ['Workflex', /^workflex\b/],
    ['WeWork', /^wework\b/], ['Spaces', /^spaces\b/], ['Impact Hub', /\bimpact hub\b/],
] as const

const brandOf = (space: Space) => brands.find(([, pattern]) => pattern.test(normalizeSpaceText(space.name)))?.[0] ?? ''
const distinct = (values: string[]) => [...new Set(values.filter(Boolean))].sort(collator.compare)
const hasHours = (space: Space) => space.opening_hours.some(({ enabled, from, to }) => enabled && from && to)

export function catalogOptions(spaces: Space[]) {
    return {
        city: distinct(spaces.map((space) => space.city)),
        brand: distinct(spaces.map(brandOf)),
        type: distinct(spaces.flatMap((space) => space.catalog_details?.types ?? [])),
    }
}

function completeness(space: Space) {
    return [space.street, space.neighborhood, space.description, hasHours(space), space.capacity,
        space.amenities.length, space.catalog_details?.types?.length, space.source_url,
        space.catalog_details?.instagram, space.catalog_details?.sources.length, space.latitude != null,
        spacePrices(space, '').length].filter(Boolean).length
}

export function discoverSpaces(spaces: Space[], search: string, filters: CatalogFilters) {
    const matches = searchSpaces(spaces, { ...filters, q: search }).filter((space) => {
        if (filters.city && normalizeSpaceText(space.city) !== normalizeSpaceText(filters.city)) return false
        if (filters.brand && brandOf(space) !== filters.brand) return false
        if (filters.type && !space.catalog_details?.types?.includes(filters.type)) return false
        if (filters.hours && !hasHours(space)) return false
        return !filters.favorites || space.is_favorite
    })
    const byName = (a: Space, b: Space) => collator.compare(a.name, b.name)
    if (filters.sort === 'name') return matches.sort(byName)
    if (filters.sort === 'city') return matches.sort((a, b) => collator.compare(a.city, b.city) || byName(a, b))
    if (filters.sort === 'complete') return matches.sort((a, b) => completeness(b) - completeness(a) || byName(a, b))
    if (filters.sort === 'rating') return matches.sort((a, b) => (b.rating_avg ?? -1) - (a.rating_avg ?? -1) || b.reviews_count - a.reviews_count)
    if (filters.sort === 'price_asc' || filters.sort === 'price_desc') {
        return sortSpacesByPrice(matches, filters.sort, filters.priceType)
    }
    return matches
}

export type CatalogLocation = { search: string; filters: CatalogFilters; page: number; view: 'list' | 'map' }

export function readCatalogLocation(hash: string): CatalogLocation {
    const params = new URLSearchParams(hash.startsWith('#/?') ? hash.slice(3) : '')
    const page = Number(params.get('page'))
    const sort = catalogSorts.find(({ value }) => value === params.get('sort'))?.value ?? 'recent'
    const price = params.get('price')
    return {
        search: params.get('q') ?? '',
        page: Number.isSafeInteger(page) && page > 0 ? page : 1,
        view: params.get('view') === 'map' ? 'map' : 'list',
        filters: {
            city: params.get('city') ?? '', brand: params.get('brand') ?? '', type: params.get('type') ?? '',
            minPrice: params.get('min') ?? '', maxPrice: params.get('max') ?? '', sort,
            priceType: price === 'free' || price === 'hourly' || price === 'daily' || price === 'monthly' ? price : '',
            hours: params.get('hours') === '1', favorites: params.get('favorites') === '1',
        },
    }
}

export function catalogHash({ search, filters, page, view }: CatalogLocation) {
    const params = new URLSearchParams()
    const values = {
        q: search.trim(), city: filters.city, brand: filters.brand, type: filters.type,
        hours: filters.hours ? '1' : '', favorites: filters.favorites ? '1' : '',
        price: filters.priceType, min: filters.minPrice, max: filters.maxPrice,
        sort: filters.sort !== 'recent' ? filters.sort : '',
        page: page > 1 ? String(page) : '', view: view === 'map' ? 'map' : '',
    }
    for (const [key, value] of Object.entries(values)) if (value) params.set(key, value)
    return params.size ? `#/?${params}` : '#/'
}

export async function loadCatalog() {
    const perPage = 100
    const first = await publicSpacesApi.list({ perPage })
    const results = [...first.data]
    for (let page = 2; page <= first.meta.last_page; page += 4) {
        const count = Math.min(4, first.meta.last_page - page + 1)
        const batch = await Promise.all(Array.from({ length: count }, (_, offset) => publicSpacesApi.list({ page: page + offset, perPage })))
        results.push(...batch.flatMap((response) => response.data))
    }
    return [...new Map(results.map((space) => [space.id, space])).values()]
}

export const catalogQueryKey = (userId: number | undefined) => ['spaces', 'catalog', userId ?? null] as const
