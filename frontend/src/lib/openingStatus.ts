import type { DaySchedule } from './spaces'

const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function minutes(time: string) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null
    const [hours, mins] = time.split(':').map(Number)
    return hours * 60 + mins
}

export function openingStatus(schedule: DaySchedule[], timeZone: string, now = new Date()) {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(now)
    const day = days.indexOf(parts.find((part) => part.type === 'weekday')?.value ?? '')
    const time = Number(parts.find((part) => part.type === 'hour')?.value) * 60 + Number(parts.find((part) => part.type === 'minute')?.value)
    const intervals = schedule.flatMap(({ day, enabled, from, to }) => {
        const start = minutes(from)
        const end = minutes(to)
        return enabled && start !== null && end !== null && start !== end ? [{ day, start, end }] : []
    })
    if (!intervals.length) return { day, open: null }
    const yesterday = (day + 6) % 7
    const open = intervals.some(({ day: weekday, start, end }) => {
        if (start < end) return weekday === day && start <= time && time < end
        return (weekday === day && start <= time) || (weekday === yesterday && time < end)
    })
    return { day, open }
}
