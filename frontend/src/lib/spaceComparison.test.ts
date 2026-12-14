import { describe, expect, it } from 'vitest'
import { comparisonFacts, toggleComparison } from './spaceComparison'
import { getStaticSpace } from './staticSpaces'
import type { Space } from './spaces'

const space = (id: number) => ({ ...getStaticSpace(1), id } as Space)

describe('catalog comparison', () => {
    it('preserves selection order, caps at three and toggles by ID', () => {
        const selected = [space(11), space(12), space(13)].reduce(toggleComparison, [])
        expect(selected.map(({ id }) => id)).toEqual([11, 12, 13])
        expect(toggleComparison(selected, space(14))).toBe(selected)
        expect(toggleComparison(selected, space(12)).map(({ id }) => id)).toEqual([11, 13])
    })

    it('distinguishes free access and missing details from priced spaces', () => {
        const base = {
            ...space(1), neighborhood: null, city: 'São Paulo', state: 'SP',
            amenities: [], capacity: null, hourly_price: null, daily_price: null, monthly_price: null,
        }
        expect(comparisonFacts({ ...base, is_free: false })).toEqual([
            ['Localização', 'São Paulo/SP'],
            ['Capacidade', 'Não informada'],
            ['Valores no catálogo', 'Não informados'],
            ['Comodidades', 'Não informadas'],
        ])
        expect(comparisonFacts({ ...base, is_free: true })[2][1]).toBe('Gratuito')
        expect(comparisonFacts({ ...base, is_free: false, hourly_price: 30 })[2][1]).toMatch(/30,00\/hora/)
    })
})
