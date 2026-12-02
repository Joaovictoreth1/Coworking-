export interface BookingIntent {
    spaceId: number
    date: string
    start: string
    end: string
}

export function readBookingIntent(hash: string): BookingIntent | null {
    const params = new URLSearchParams(hash.split('?')[1])
    const spaceId = Number(params.get('espaco'))
    const date = params.get('data') ?? ''
    const start = params.get('entrada') ?? ''
    const end = params.get('saida') ?? ''
    const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/
    if (!Number.isSafeInteger(spaceId) || spaceId < 1 || !/^\d{4}-\d{2}-\d{2}$/.test(date)
        || !time.test(start) || !time.test(end) || start >= end) return null
    const day = new Date(`${date}T00:00:00Z`)
    if (!Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== date) return null
    return { spaceId, date, start, end }
}

export function bookingIntentQuery(intent: BookingIntent): string {
    return '?' + new URLSearchParams({
        espaco: String(intent.spaceId), data: intent.date, entrada: intent.start, saida: intent.end,
    }).toString()
}
