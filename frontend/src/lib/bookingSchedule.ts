import type { DaySchedule } from './spaces'
import type { DayAvailability } from './bookings'

export function scheduleDateTime(timestamp: number, timeZone: string) {
    const parts = new Intl.DateTimeFormat('en', {
        timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    }).formatToParts(timestamp)
    const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((value) => value.type === type)?.value
    return `${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}:${part('second')}`
}

export function availabilitySlots(day: DayAvailability, date: string, now: string) {
    const { window, timezone, busy } = day
    if (!window) return []
    const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
    const clock = (minute: number) =>
        `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`
    const boundary = (value: string, roundUp = false) => {
        const timestamp = Date.parse(value)
        const local = scheduleDateTime(timestamp, timezone)
        const localDate = local.slice(0, 10)
        if (localDate < date) return 0
        if (localDate > date) return 1440
        return minutes(local.slice(11, 16)) + (roundUp && timestamp % 60_000 !== 0 ? 1 : 0)
    }
    const intervals = busy.map(({ starts_at, ends_at }) => ({
        start: boundary(starts_at),
        end: boundary(ends_at, true),
    }))
    const slots = []
    const last = window.to === '00:00' ? 1439 : minutes(window.to)
    for (let minute = minutes(window.from); minute < last; minute += 60) {
        const blockEnd = Math.min(minute + 60, last)
        const overlapping = intervals.filter(({ start, end }) => start < blockEnd && end > minute)
        const boundaries = [...new Set([minute, blockEnd, ...overlapping.flatMap(({ start, end }) =>
            [Math.max(start, minute), Math.min(end, blockEnd)])])].sort((a, b) => a - b)
        for (let i = 1; i < boundaries.length; i++) {
            const from = boundaries[i - 1]
            const to = boundaries[i]
            const start = clock(from)
            const end = clock(to)
            const state = `${date}T${start}:00` < now ? 'past'
                : overlapping.some((item) => item.start < to && item.end > from) ? 'busy' : 'free'
            slots.push({ start, end, state })
        }
    }
    return slots
}

function formatDate(date: Date): string {
    return date.toISOString().slice(0, 10)
}

export function getBookingScheduleError(schedule: DaySchedule[], date: string, start: string, end: string): string | null {
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay()
    const day = schedule.find((entry) => entry.day === weekday)
    if (!day) return null
    if (!day.enabled) return 'O espaço não funciona no dia selecionado.'
    if (day.from && day.to && (start < day.from || end > day.to)) {
        return `O horário de funcionamento neste dia é das ${day.from} às ${day.to}.`
    }
    return null
}

export function getDefaultBookingSlot(schedule: DaySchedule[], today: string) {
    const date = new Date(`${today}T00:00:00Z`)
    date.setUTCDate(date.getUTCDate() + 1)
    const fallback = { date: formatDate(date), start: '09:00', end: '13:00' }

    for (let i = 0; i < 7; i++, date.setUTCDate(date.getUTCDate() + 1)) {
        const day = schedule.find((entry) => entry.day === date.getUTCDay())
        if (day && !day.enabled) continue
        if (!day?.from || !day.to) return { ...fallback, date: formatDate(date) }
        const start = day.from > fallback.start ? day.from : fallback.start
        const end = day.to < fallback.end ? day.to : fallback.end
        if (start < end) return { date: formatDate(date), start, end }
        if (day.from < day.to) return { date: formatDate(date), start: day.from, end: day.to }
    }

    return fallback
}
