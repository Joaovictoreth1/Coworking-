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
    const intervals = busy.map(({ starts_at, ends_at }) => ({
        start: scheduleDateTime(Date.parse(starts_at), timezone),
        end: scheduleDateTime(Date.parse(ends_at), timezone),
    }))
    const slots = []
    const last = window.to === '00:00' ? 1439 : minutes(window.to)
    for (let minute = minutes(window.from); minute < last; minute += 60) {
        const start = clock(minute)
        const end = clock(Math.min(minute + 60, last))
        const startAt = `${date}T${start}:00`
        const endAt = `${date}T${end}:00`
        const state = startAt < now ? 'past'
            : intervals.some((item) => item.start < endAt && item.end > startAt) ? 'busy' : 'free'
        slots.push({ start, end, state })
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
