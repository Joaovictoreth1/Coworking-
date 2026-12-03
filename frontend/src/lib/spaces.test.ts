import { expect, test } from 'vitest'
import { parseMoney } from './spaces'

test('accepts reais with Brazilian grouping or a plain decimal point', () => {
    expect(parseMoney('R$ 1.234,50')).toBe(1234.5)
    expect(parseMoney('35,5')).toBe(35.5)
    expect(parseMoney('35.5')).toBe(35.5)
    expect(parseMoney(' 42 ')).toBe(42)
})

test('does not turn negative or malformed prices into valid prices', () => {
    for (const value of ['-35,50', '35 reais', '2e3', '1.2.34,50', '', '35,']) {
        expect(parseMoney(value)).toBeNull()
    }
})
