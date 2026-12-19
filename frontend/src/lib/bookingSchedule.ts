import type { DaySchedule } from './spaces'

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
