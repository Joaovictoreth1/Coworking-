import { ApiError } from './api'
import { searchSpaces, sortSpacesByPrice } from './spaceSearch'
import type { DaySchedule, Paginated, Space, SpaceFilters } from './spaces'
import catalog from './staticSpaces.json'

type CatalogEntry = Pick<Space, 'id' | 'name' | 'description' | 'street' | 'number' | 'neighborhood' | 'city' | 'source_url' | 'catalog_details'> &
    Partial<Pick<Space, 'capacity' | 'zip_code' | 'complement' | 'hourly_price' | 'daily_price' | 'monthly_price' | 'is_free' | 'amenities' | 'osm_ref'>> & {
        opening_hours?: DaySchedule[] | null
    }

const spaces: Space[] = (catalog satisfies CatalogEntry[]).map((entry: CatalogEntry) => {
    const { opening_hours, ...venue } = entry
    return {
        capacity: null,
        zip_code: null,
        complement: null,
        state: 'SP',
        timezone: 'America/Sao_Paulo',
        hourly_price: null,
        daily_price: null,
        monthly_price: null,
        is_free: false,
        rating_avg: null,
        reviews_count: 0,
        is_favorite: false,
        owner_id: 0,
        opening_hours: opening_hours ?? [],
        availability: [],
        amenities: [],
        is_active: true,
        photos: [],
        cover_url: null,
        created_at: '',
        updated_at: '',
        booking_enabled: false,
        ...venue,
    }
})

export function listStaticSpaces(filters: SpaceFilters): Paginated<Space> {
    const results = searchSpaces(spaces, filters)
    const sort = filters.sort
    if (sort === 'price_asc' || sort === 'price_desc') {
        sortSpacesByPrice(results, sort, filters.priceType)
    }

    const page = filters.page ?? 1
    const pageSize = filters.perPage ?? 15
    return {
        data: results.slice((page - 1) * pageSize, page * pageSize),
        meta: { current_page: page, last_page: Math.max(1, Math.ceil(results.length / pageSize)), per_page: pageSize, total: results.length },
    }
}

export function getStaticSpace(id: number): Space {
    const space = spaces.find((venue) => venue.id === id)
    if (!space) throw new ApiError('Local não encontrado.', 404)
    return space
}
