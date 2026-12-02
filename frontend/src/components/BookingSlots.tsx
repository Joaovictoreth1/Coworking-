import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { bookingsApi } from '../lib/bookings'
import { availabilitySlots } from '../lib/bookingSchedule'

export default function BookingSlots({ spaceId, date, now, onPick }: {
    spaceId: number
    date: string
    now: string
    onPick: (start: string, end: string) => void
}) {
    const [expanded, setExpanded] = useState(false)
    const { data, isPending, isError, refetch } = useQuery({
        queryKey: ['availability', spaceId, date],
        queryFn: () => bookingsApi.availability(spaceId, date),
        enabled: expanded,
        staleTime: 15_000,
    })
    const slots = data ? availabilitySlots(data, date, now) : []

    return (
        <details className="rounded-xl border border-slate-200 p-3" onToggle={(event) => setExpanded(event.currentTarget.open)}>
            <summary className="cursor-pointer text-sm font-semibold text-indigo-800">Ver horários livres e ocupados</summary>
            {expanded && (
                <div className="mt-3">
                    {isPending ? <p role="status" className="text-sm text-slate-600">Carregando agenda…</p>
                        : isError ? <button type="button" className="text-sm text-indigo-800 underline" onClick={() => void refetch()}>
                            Não foi possível carregar a agenda. Tentar novamente
                        </button>
                            : slots.length === 0 ? <p className="text-sm text-slate-600">Sem horários para locação nesta data.</p>
                                : <>
                                    <p className="mb-2 text-xs text-slate-600">Fuso do espaço: {data?.timezone}. Escolha um horário ou ajuste o intervalo abaixo.</p>
                                    <ul className="grid grid-cols-2 gap-2">
                                        {slots.map(({ start, end, state }) => (
                                            <li key={start}>
                                                <button type="button" disabled={state !== 'free'}
                                                    className={`w-full rounded-lg border px-1 py-2 text-xs font-semibold ${state === 'free'
                                                        ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                                                        : 'border-slate-200 bg-slate-50 text-slate-600'}`}
                                                    onClick={() => onPick(start, end)}>
                                                    <span className="block">{start}–{end}</span>
                                                    {state === 'free' ? 'Livre' : state === 'busy' ? 'Ocupado' : 'Encerrado'}
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </>}
                </div>
            )}
        </details>
    )
}
