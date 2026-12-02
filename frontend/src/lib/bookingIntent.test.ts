import { expect, test } from 'vitest'
import { bookingIntentQuery, readBookingIntent } from './bookingIntent'

test('preserves only an internal space ID and a valid local booking interval', () => {
    const intent = { spaceId: 42, date: '2029-06-10', start: '09:30', end: '11:00' }
    const query = bookingIntentQuery(intent)
    expect(readBookingIntent('#/login' + query + '&next=https://example.org')).toEqual(intent)
    expect(readBookingIntent(query.replace('2029-06-10', '2029-06-31'))).toBeNull()
    expect(readBookingIntent(query.replace('espaco=42', 'espaco=//example.org'))).toBeNull()
    expect(readBookingIntent(bookingIntentQuery({ ...intent, end: '08:00' }))).toBeNull()
})
