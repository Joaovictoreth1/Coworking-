import assert from 'node:assert/strict'
import { test } from 'vitest'
import { getBookingScheduleError, getDefaultBookingSlot } from '../src/lib/bookingSchedule.ts'

const weekdays = Array.from({ length: 7 }, (_, day) => ({
    day, enabled: day > 0 && day < 6, from: '10:00', to: '12:00',
}))
const friday = '2026-11-13'

test('booking suggestions roll over into a new year in UTC', () => {
    assert.deepEqual(getDefaultBookingSlot(weekdays, '2026-12-31'), {
        date: '2027-01-01', start: '10:00', end: '12:00',
    })
})

test('suggests the leap day when it is an opening day', () => {
    assert.deepEqual(getDefaultBookingSlot(weekdays, '2028-02-28'), {
        date: '2028-02-29', start: '10:00', end: '12:00',
    })
})

test('selects the next open day and fits the slot within its opening hours', () => {
    assert.deepEqual(getDefaultBookingSlot(weekdays, friday), {
        date: '2026-11-16', start: '10:00', end: '12:00',
    })
    const evenings = weekdays.map((day) => ({ ...day, from: '17:00', to: '20:00' }))
    assert.deepEqual(getDefaultBookingSlot(evenings, friday), {
        date: '2026-11-16', start: '17:00', end: '20:00',
    })
})

test('rejects known closed days and out-of-hours slots without rejecting valid limits', () => {
    assert.match(getBookingScheduleError(weekdays, '2026-11-14', '10:00', '12:00'), /não funciona/)
    assert.match(getBookingScheduleError(weekdays, '2026-11-16', '09:00', '12:00'), /10:00 às 12:00/)
    assert.equal(getBookingScheduleError(weekdays, '2026-11-16', '10:00', '12:00'), null)
})

test('leaves unknown hours for the API and handles schedules with no open day', () => {
    const fallback = { date: '2026-11-14', start: '09:00', end: '13:00' }
    assert.deepEqual(getDefaultBookingSlot([], friday), fallback)
    assert.equal(getBookingScheduleError([], fallback.date, fallback.start, fallback.end), null)
    const closed = weekdays.map((day) => ({ ...day, enabled: false }))
    assert.deepEqual(getDefaultBookingSlot(closed, friday), fallback)
    assert.match(getBookingScheduleError(closed, fallback.date, fallback.start, fallback.end), /não funciona/)
})
