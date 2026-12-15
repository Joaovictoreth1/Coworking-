import { amenityLabel, formatBRL, priceList, type Space } from './spaces'

export const comparisonLimit = 3

export function toggleComparison(current: Space[], space: Space): Space[] {
    if (current.some(({ id }) => id === space.id)) return current.filter(({ id }) => id !== space.id)
    return current.length < comparisonLimit ? [...current, space] : current
}

export function comparisonFacts(space: Space) {
    const prices = priceList(space)
    return [
        ['Localização', [space.neighborhood, `${space.city}/${space.state}`].filter(Boolean).join(' · ')],
        ['Capacidade', space.capacity === null ? 'Não informada' : String(space.capacity)],
        ['Valores no catálogo', space.is_free ? 'Gratuito' : prices.map((price) => `${formatBRL(price.value)}${price.unit}`).join(' · ') || 'Não informados'],
        ['Comodidades', space.amenities.map(amenityLabel).join(', ') || 'Não informadas'],
    ]
}
