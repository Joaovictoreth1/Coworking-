import { expect, test } from 'vitest'
import { formatBookingDate, formatBookingTime } from './bookingTime'

test('formats the same booking on different local dates when it crosses midnight', () => {
    const start = '2026-12-07T02:30:00Z'

    expect(formatBookingDate(start, 'America/Sao_Paulo')).toBe('06/12/2026')
    expect(formatBookingTime(start, 'America/Sao_Paulo')).toBe('23:30')
    expect(formatBookingDate(start, 'America/Noronha')).toBe('07/12/2026')
    expect(formatBookingTime(start, 'America/Noronha')).toBe('00:30')
})
