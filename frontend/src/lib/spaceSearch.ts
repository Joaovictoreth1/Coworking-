import { parseMoney, type Space, type SpaceFilters } from './spaces'

export function normalizeSpaceText(value: string) {
    return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('pt-BR').trim()
}

export function spacePrices(space: Space, type: SpaceFilters['priceType']) {
    if (type === 'free') return space.is_free ? [0] : []
    if (type) {
        const price = space[`${type}_price`]
        return price === null ? [] : [price]
    }
    if (space.is_free) return [0]
    return [space.hourly_price, space.daily_price, space.monthly_price].filter((price) => price !== null)
}

export function searchSpaces(
    spaces: Space[],
    { q = '', priceType, minPrice = '', maxPrice = '' }: Pick<SpaceFilters, 'q' | 'priceType' | 'minPrice' | 'maxPrice'>,
) {
    const term = normalizeSpaceText(q)
    let min = parseMoney(minPrice)
    let max = parseMoney(maxPrice)
    if (min !== null && max !== null && min > max) [min, max] = [max, min]
    const range = priceType !== 'free' && (min !== null || max !== null)

    return spaces.filter((space) => {
        if (term && ![space.name, space.street, space.neighborhood, space.city].some(
            (value) => value && normalizeSpaceText(value).includes(term),
        )) return false
        return (!priceType && !range) || spacePrices(space, priceType).some(
            (price) => !range || (price >= (min ?? 0) && price <= (max ?? Infinity)),
        )
    })
}

export function sortSpacesByPrice(spaces: Space[], sort: 'price_asc' | 'price_desc', type: SpaceFilters['priceType']) {
    return spaces.sort((a, b) => {
        const first = Math.min(...spacePrices(a, type))
        const second = Math.min(...spacePrices(b, type))
        if (first === second) return 0
        if (first === Infinity) return 1
        if (second === Infinity) return -1
        return sort === 'price_asc' ? first - second : second - first
    })
}
