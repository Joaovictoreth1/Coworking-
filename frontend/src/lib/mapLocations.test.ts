import { expect, test } from 'vitest'
import { mapLocations } from './mapLocations'
import { getStaticSpace } from './staticSpaces'

test('omits missing and invalid coordinates while preserving zero as a value', () => {
    const base = getStaticSpace(1)
    const mapped = { ...base, latitude: 0, longitude: -46.7 }
    expect(mapLocations([mapped, { ...base, latitude: null }, { ...base, latitude: 100, longitude: 0 }]))
        .toEqual([{ space: mapped, latitude: 0, longitude: -46.7 }])
})
