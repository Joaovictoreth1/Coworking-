import { EMPTY_FILTERS, SORT_OPTIONS, parseMoney, publicSpacesApi, type FilterState, type Space } from './spaces'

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
    capacity: string
    amenity: string
    weekday: string
}

export const emptyCatalogFilters: CatalogFilters = {
    ...EMPTY_FILTERS, city: '', brand: '', type: '', hours: false, favorites: false, capacity: '', amenity: '', weekday: '',
}

export const normalize = (value: string) =>
    value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('pt-BR').trim()

const collator = new Intl.Collator('pt-BR', { sensitivity: 'base' })
const brands = [
    ['Teia', /^teia\b/], ['GoWork', /^gowork\b/], ['Regus / IWG', /^(regus|iwg)\b/],
    ['Eureka', /^eureka\b/], ['Club Coworking', /^club coworking\b/], ['Workflex', /^workflex\b/],
    ['WeWork', /^wework\b/], ['Spaces', /^spaces\b/], ['Impact Hub', /\bimpact hub\b/],
] as const

const brandOf = (space: Space) => brands.find(([, pattern]) => pattern.test(normalize(space.name)))?.[0] ?? ''
const distinct = (values: string[]) => [...new Set(values.filter(Boolean))].sort(collator.compare)
const hasHours = (space: Space) => space.opening_hours.some(({ enabled, from, to }) => enabled && from && to)

export function catalogOptions(spaces: Space[]) {
    return {
        city: distinct(spaces.map((space) => space.city)),
        brand: distinct(spaces.map(brandOf)),
        type: distinct(spaces.flatMap((space) => space.catalog_details?.types ?? [])),
        amenity: [...new Map(spaces.flatMap((space) => space.amenities).map((value) => [normalize(value), value])).values()].sort(collator.compare),
    }
}

function prices(space: Space, type: CatalogFilters['priceType']) {
    if (type === 'free') return space.is_free ? [0] : []
    if (type) {
        const value = space[`${type}_price`]
        return value === null ? [] : [value]
    }
    if (space.is_free) return [0]
    return [space.hourly_price, space.daily_price, space.monthly_price].filter((value) => value !== null)
}

function completeness(space: Space) {
    return [space.street, space.neighborhood, space.description, hasHours(space), space.capacity,
        space.amenities.length, space.catalog_details?.types?.length, space.source_url,
        space.catalog_details?.instagram, space.catalog_details?.sources.length, space.latitude != null,
        space.is_free || prices(space, '').length].filter(Boolean).length
}

export function discoverSpaces(spaces: Space[], search: string, filters: CatalogFilters) {
    const term = normalize(search)
    let min = parseMoney(filters.minPrice)
    let max = parseMoney(filters.maxPrice)
    if (min !== null && max !== null && min > max) [min, max] = [max, min]
    const range = filters.priceType !== 'free' && (min !== null || max !== null)
    const matches = spaces.filter((space) => {
        if (term && ![space.name, space.street, space.neighborhood, space.city].some((value) => value && normalize(value).includes(term))) return false
        if (filters.city && normalize(space.city) !== normalize(filters.city)) return false
        if (filters.brand && brandOf(space) !== filters.brand) return false
        if (filters.type && !space.catalog_details?.types?.includes(filters.type)) return false
        if (filters.hours && !hasHours(space)) return false
        if (filters.favorites && !space.is_favorite) return false
        if (filters.capacity && (space.capacity === null || space.capacity < Number(filters.capacity))) return false
        if (filters.amenity && !space.amenities.some((item) => normalize(item) === normalize(filters.amenity))) return false
        if (filters.weekday) {
            const schedule = space.availability.length ? space.availability : space.opening_hours
            if (!space.booking_enabled || !schedule.some(({ day, enabled, from, to }) =>
                day === Number(filters.weekday) && enabled && from && to)) return false
        }
        return (!filters.priceType && !range) || prices(space, filters.priceType).some(
            (price) => !range || (price >= (min ?? 0) && price <= (max ?? Infinity)),
        )
    })
    const byName = (a: Space, b: Space) => collator.compare(a.name, b.name)
    if (filters.sort === 'name') return matches.sort(byName)
    if (filters.sort === 'city') return matches.sort((a, b) => collator.compare(a.city, b.city) || byName(a, b))
    if (filters.sort === 'complete') return matches.sort((a, b) => completeness(b) - completeness(a) || byName(a, b))
    if (filters.sort === 'rating') return matches.sort((a, b) => (b.rating_avg ?? -1) - (a.rating_avg ?? -1) || b.reviews_count - a.reviews_count)
    if (filters.sort === 'price_asc' || filters.sort === 'price_desc') {
        return matches.sort((a, b) => {
            const first = Math.min(...prices(a, filters.priceType))
            const second = Math.min(...prices(b, filters.priceType))
            if (first === second) return 0
            if (first === Infinity) return 1
            if (second === Infinity) return -1
            return filters.sort === 'price_asc' ? first - second : second - first
        })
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
            capacity: /^[1-9]\d{0,5}$/.test(params.get('capacity') ?? '') ? params.get('capacity')! : '',
            amenity: params.get('amenity') ?? '',
            weekday: /^[0-6]$/.test(params.get('weekday') ?? '') ? params.get('weekday')! : '',
        },
    }
}

export function catalogHash({ search, filters, page, view }: CatalogLocation) {
    const params = new URLSearchParams()
    const values = {
        q: search.trim(), city: filters.city, brand: filters.brand, type: filters.type,
        capacity: filters.capacity, amenity: filters.amenity, weekday: filters.weekday,
        hours: filters.hours ? '1' : '', favorites: filters.favorites ? '1' : '',
        price: filters.priceType, min: filters.minPrice, max: filters.maxPrice,
        sort: filters.sort !== 'recent' ? filters.sort : '',
        page: page > 1 ? String(page) : '', view: view === 'map' ? 'map' : '',
    }
    for (const [key, value] of Object.entries(values)) if (value) params.set(key, value)
    return params.size ? `#/?${params}` : '#/'
}

export async function loadCatalog() {
    const first = await publicSpacesApi.list({})
    const results = [...first.data]
    for (let page = 2; page <= first.meta.last_page; page += 4) {
        const count = Math.min(4, first.meta.last_page - page + 1)
        const batch = await Promise.all(Array.from({ length: count }, (_, offset) => publicSpacesApi.list({ page: page + offset })))
        results.push(...batch.flatMap((response) => response.data))
    }
    return [...new Map(results.map((space) => [space.id, space])).values()]
}

export const catalogQueryKey = (userId: number | undefined) => ['spaces', 'catalog', userId ?? null] as const
