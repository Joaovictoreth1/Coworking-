import type { Space } from './spaces'

export function mapLocations(spaces: Space[]) {
    return spaces.flatMap((space) => {
        const { latitude, longitude } = space
        return typeof latitude === 'number' && typeof longitude === 'number'
            && Number.isFinite(latitude) && Number.isFinite(longitude)
            && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180
            ? [{ space, latitude, longitude }]
            : []
    })
}
