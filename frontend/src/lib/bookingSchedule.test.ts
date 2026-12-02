import { expect, test } from 'vitest'
import { availabilitySlots } from './bookingSchedule'

test('projects UTC intervals onto local slots without blocking an adjacent slot', () => {
    expect(availabilitySlots({
        timezone: 'America/Sao_Paulo',
        window: { from: '08:00', to: '11:00' },
        busy: [{ starts_at: '2029-06-10T12:00:00Z', ends_at: '2029-06-10T13:00:00Z' }],
    }, '2029-06-10', '2029-06-10T08:30:00')).toEqual([
        { start: '08:00', end: '09:00', state: 'past' },
        { start: '09:00', end: '10:00', state: 'busy' },
        { start: '10:00', end: '11:00', state: 'free' },
    ])
})

test('keeps both free portions of a time block available around a short reservation', () => {
    expect(availabilitySlots({
        timezone: 'America/Sao_Paulo',
        window: { from: '09:00', to: '10:00' },
        busy: [{ starts_at: '2029-06-10T12:15:00Z', ends_at: '2029-06-10T12:45:00Z' }],
    }, '2029-06-10', '2029-06-10T08:30:00')).toEqual([
        { start: '09:00', end: '09:15', state: 'free' },
        { start: '09:15', end: '09:45', state: 'busy' },
        { start: '09:45', end: '10:00', state: 'free' },
    ])
})
