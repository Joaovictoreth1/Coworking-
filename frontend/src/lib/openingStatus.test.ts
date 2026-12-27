import { expect, test } from 'vitest'
import { openingStatus } from './openingStatus'

const monday = [{ day: 1, enabled: true, from: '08:00', to: '17:00' }]
test('evaluates weekday and opening boundaries in the venue timezone', () => {
    const status = (date: string) => openingStatus(monday, 'America/Sao_Paulo', new Date(date))
    expect(status('2026-12-07T01:00:00Z')).toEqual({ day: 0, open: false })
    expect(status('2026-12-07T11:00:00Z')).toEqual({ day: 1, open: true })
    expect(status('2026-12-07T20:00:00Z')).toEqual({ day: 1, open: false })
})

test('carries a Saturday overnight interval into Sunday only before closing', () => {
    const schedule = [{ day: 6, enabled: true, from: '22:00', to: '02:00' }]
    expect(openingStatus(schedule, 'UTC', new Date('2026-12-13T01:59:00Z'))).toEqual({ day: 0, open: true })
    expect(openingStatus(schedule, 'UTC', new Date('2026-12-13T02:00:00Z'))).toEqual({ day: 0, open: false })
})

test('recognizes overnight hours and leaves an unknown schedule unclassified', () => {
    const late = [{ day: 1, enabled: true, from: '22:00', to: '02:00' }]
    const instant = new Date('2026-12-08T04:59:00Z')
    expect(openingStatus(late, 'America/Sao_Paulo', instant)).toEqual({ day: 2, open: true })
    expect(openingStatus([], 'America/Sao_Paulo', instant)).toEqual({ day: 2, open: null })
})
