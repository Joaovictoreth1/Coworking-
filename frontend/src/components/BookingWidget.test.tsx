// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { BookingWidget } from './BookingWidget'
import type { Space } from '../lib/spaces'
import { navigate } from '../lib/route'

vi.mock('../auth/context', () => ({ useAuth: () => ({ user: { id: 1 } }) }))
vi.mock('../lib/route', () => ({ navigate: vi.fn() }))

const space: Space = {
    id: 42, name: 'Estúdio', description: null, capacity: 8, zip_code: null,
    street: 'Rua Central', number: null, complement: null, neighborhood: null,
    city: 'São Paulo', state: 'SP', hourly_price: 50, daily_price: null,
    monthly_price: null, is_free: false, rating_avg: null, reviews_count: 0,
    booking_enabled: true, source_url: null,
    is_favorite: false, owner_id: 2, opening_hours: [], availability: [], timezone: 'America/Sao_Paulo',
    amenities: [], is_active: true, photos: [], cover_url: null, created_at: '', updated_at: '',
}

function mount(selectedSpace = space) {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: 120_000 } } })
    client.setQueryData(['availability', space.id, '2026-06-10'], { busy: [] })
    render(<QueryClientProvider client={client}><BookingWidget space={selectedSpace} /></QueryClientProvider>)
    return client
}

afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.clearAllMocks()
})

test('previews and submits tomorrow in the scheduling timezone, not UTC', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2029-06-10T01:00:00Z'))
    const fetch = vi.fn()
        .mockImplementationOnce(() => Promise.resolve(Response.json({ available: true, duration_hours: 4, total_price: 200 })))
        .mockImplementationOnce(() => Promise.resolve(Response.json({ data: { id: 8 } }, { status: 201 })))
        .mockImplementation(() => Promise.resolve(Response.json({ message: 'Horário já reservado.' }, { status: 422 })))
    vi.stubGlobal('fetch', fetch)
    mount()

    const input = screen.getByLabelText('Data')
    expect(input).toHaveAttribute('min', '2029-06-09')
    expect(input).toHaveValue('2029-06-10')
    await screen.findByText('4 horas')
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar Reserva' }))
    await waitFor(() => expect(navigate).toHaveBeenCalledWith('my-bookings'))

    const body = JSON.stringify({ start_time: '2029-06-10T09:00:00', end_time: '2029-06-10T13:00:00' })
    expect(fetch).toHaveBeenNthCalledWith(1, expect.stringMatching(/\/bookings\/preview$/), expect.objectContaining({ body }))
    expect(fetch).toHaveBeenNthCalledWith(2, expect.stringMatching(/\/bookings$/), expect.objectContaining({ body }))
})
test('distinguishes a pending availability check from an invalid time range', async () => {
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(() => {})))
    mount()

    expect(await screen.findByRole('status')).toHaveTextContent('Verificando disponibilidade e valor...')
    fireEvent.change(screen.getByLabelText('Saída'), { target: { value: '08:00' } })
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByText('O horário de saída deve ser posterior ao horário de entrada.')).toBeVisible()
})

test('defaults to the next open slot and does not request previews for closed days or hours', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-11-14T01:00:00Z'))
    const fetch = vi.fn(() => Promise.resolve(Response.json({ available: true, duration_hours: 2, total_price: 100 })))
    vi.stubGlobal('fetch', fetch)
    mount({
        ...space,
        opening_hours: Array.from({ length: 7 }, (_, day) => ({
            day, enabled: day >= 1 && day <= 5, from: '10:00', to: '12:00',
        })),
    })

    const date = screen.getByLabelText('Data')
    expect(date).toHaveValue('2026-11-16')
    await screen.findByText('2 horas')
    expect(fetch).toHaveBeenCalledOnce()

    fireEvent.change(date, { target: { value: '2026-11-14' } })
    expect(screen.getByText('O espaço não funciona no dia selecionado.')).toBeVisible()
    fireEvent.change(screen.getByLabelText('Saída'), { target: { value: '13:00' } })
    fireEvent.change(date, { target: { value: '2026-11-17' } })
    expect(screen.getByText('O horário de funcionamento neste dia é das 10:00 às 12:00.')).toBeVisible()
    expect(fetch).toHaveBeenCalledOnce()
})

test('uses configured hours when the next opening starts after the default slot', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2029-06-10T15:00:00Z'))
    const fetch = vi.fn(() => Promise.resolve(Response.json({ available: true, duration_hours: 2, total_price: 100 })))
    vi.stubGlobal('fetch', fetch)
    mount({ ...space, opening_hours: [{ day: 1, enabled: true, from: '16:00', to: '18:00' }] })

    expect(screen.getByLabelText('Data')).toHaveValue('2029-06-11')
    expect(screen.getByLabelText('Saída')).toHaveValue('18:00')
    await screen.findByText('2 horas')
    expect(fetch).toHaveBeenCalledExactlyOnceWith(
        expect.stringMatching(/\/bookings\/preview$/),
        expect.objectContaining({
            body: JSON.stringify({ start_time: '2029-06-11T16:00:00', end_time: '2029-06-11T18:00:00' }),
        }),
    )
})

test('does not submit a booking when the preview rejects the slot', async () => {
    const fetch = vi.fn().mockImplementation(() =>
        Promise.resolve(Response.json({ message: 'Horário já reservado.' }, { status: 422 })))
    vi.stubGlobal('fetch', fetch)
    mount()

    expect(await screen.findByText('Horário já reservado.')).toBeVisible()
    const submit = screen.getByRole('button', { name: 'Horário Indisponível' })
    expect(submit).toBeDisabled()
    fireEvent.click(submit)
    expect(fetch).toHaveBeenCalledTimes(1)
})

test('shows the quoted price and submits the selected slot', async () => {
    const fetch = vi.fn()
        .mockImplementationOnce(() => Promise.resolve(Response.json({ available: true, duration_hours: 4, total_price: 200 })))
        .mockImplementationOnce(() => Promise.resolve(Response.json({ data: { id: 8 } }, { status: 201 })))
        .mockImplementationOnce(() => Promise.resolve(Response.json({ message: 'Horário já reservado.' }, { status: 422 })))
    vi.stubGlobal('fetch', fetch)
    const client = mount()

    expect(await screen.findByText('4 horas')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar Reserva' }))
    await waitFor(() => expect(navigate).toHaveBeenCalledWith('my-bookings'))
    expect(fetch).toHaveBeenNthCalledWith(2,
        expect.stringMatching(/\/spaces\/42\/bookings$/),
        expect.objectContaining({ method: 'POST', body: expect.stringMatching(/"start_time":".*T09:00:00"/) }),
    )
    expect(await screen.findByRole('button', { name: 'Horário Indisponível' })).toBeDisabled()
    expect(fetch).toHaveBeenCalledTimes(3)
    expect(client.getQueryState(['availability', space.id, '2026-06-10'])?.isInvalidated).toBe(true)
})

test.each([409, 422])('blocks the submitted slot after create returns %i even if its refetch says available', async (status) => {
    const available = () => Promise.resolve(Response.json({ available: true, duration_hours: 4, total_price: 200 }))
    const fetch = vi.fn()
        .mockImplementationOnce(available)
        .mockImplementationOnce(() => Promise.resolve(Response.json({
            message: 'Horário já reservado.',
            ...(status === 422 ? { errors: { booking_conflict: ['Horário já reservado.'] } } : {}),
        }, { status })))
        .mockImplementation(available)
    vi.stubGlobal('fetch', fetch)
    const client = mount()

    await screen.findByText('4 horas')
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar Reserva' }))
    expect(await screen.findByRole('button', { name: 'Horário Indisponível' })).toBeDisabled()
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(3))
    expect(client.getQueryState(['availability', space.id, '2026-06-10'])?.isInvalidated).toBe(true)

    fireEvent.change(screen.getByLabelText('Saída'), { target: { value: '14:00' } })
    await waitFor(() => expect(screen.getByRole('button', { name: 'Confirmar Reserva' })).toBeEnabled())
})
