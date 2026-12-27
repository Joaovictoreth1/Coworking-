import { expect, test } from 'vitest'
import { defaultSchedule, formatAddress, parseMoney, priceList, summarizeSchedule, supportsBooking } from './spaces'

test('only compresses contiguous opening days with matching hours', () => {
    const schedule = defaultSchedule().reverse()
    expect(summarizeSchedule(schedule)).toBe('Seg a Sex, 08:00–18:00')
    const split = schedule.map(day => ({ ...day, enabled: day.enabled && day.day !== 3 }))
    expect(summarizeSchedule(split)).toBe('Seg, Ter, Qui, Sex, 08:00–18:00')
})

test('distinguishes a closed schedule from days with different hours', () => {
    expect(summarizeSchedule([])).toBe('Nenhum dia')
    const schedule = defaultSchedule().map(day => day.day === 5 ? { ...day, to: '16:00' } : day)
    expect(summarizeSchedule(schedule)).toBe('Seg a Sex (horários variados)')
})

test('formats addresses without dangling separators when street details are absent', () => {
    const city = { city: 'São Paulo', state: 'SP' }
    expect(formatAddress({ ...city, street: null, number: null, neighborhood: null })).toBe('São Paulo/SP')
    expect(formatAddress({ ...city, street: 'Rua Exemplo', number: null, neighborhood: 'Centro' }))
        .toBe('Rua Exemplo – Centro · São Paulo/SP')
})

test('requires a paid hourly or daily rate unless booking is free', () => {
    const space = { booking_enabled: true, is_free: false, hourly_price: null, daily_price: null, monthly_price: 800 }
    expect(supportsBooking(space)).toBe(false)
    expect(supportsBooking({ ...space, hourly_price: 0 })).toBe(false)
    expect(supportsBooking({ ...space, hourly_price: 30 })).toBe(true)
    expect(supportsBooking({ ...space, daily_price: 100 })).toBe(true)
    expect(supportsBooking({ ...space, is_free: true })).toBe(true)
    expect(supportsBooking({ ...space, booking_enabled: false, is_free: true })).toBe(false)
})

test('accepts reais with Brazilian grouping or a plain decimal point', () => {
    expect(parseMoney('R$ 1.234,50')).toBe(1234.5)
    expect(parseMoney('35,5')).toBe(35.5)
    expect(parseMoney('35.5')).toBe(35.5)
    expect(parseMoney(' 42 ')).toBe(42)
})

test('labels a monthly rate without showing unavailable hourly or daily rates', () => {
    expect(priceList({ hourly_price: null, daily_price: null, monthly_price: 1234.5 })).toEqual([
        { key: 'monthly', value: 1234.5, unit: '/mês', label: 'Mensal' },
    ])
})

test('does not turn negative or malformed prices into valid prices', () => {
    for (const value of ['-35,50', '35 reais', '2e3', '1.2.34,50', '', '35,']) {
        expect(parseMoney(value)).toBeNull()
    }
})
