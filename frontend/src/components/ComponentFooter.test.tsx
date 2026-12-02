// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import ComponentFooter from './ComponentFooter'

const mode = vi.hoisted(() => ({ isStatic: false }))
vi.mock('../lib/staticMode', () => ({
    get STATIC_MODE() { return mode.isStatic },
}))

afterEach(cleanup)

test('describes the São Paulo catalog without promising reservations in static mode', () => {
    mode.isStatic = true
    render(<ComponentFooter />)

    expect(screen.getByText(/Explore coworkings.*em São Paulo/)).toBeVisible()
    expect(screen.getByText(/Consulte o site oficial/)).toBeVisible()
    expect(screen.getByRole('link', { name: 'Catálogo em HTML para consultar offline' })).toHaveAttribute('href', expect.stringMatching(/\/catalogo\.html$/))
    expect(screen.queryByText(/confirmação imediata|voucher digital/)).not.toBeInTheDocument()
})

test('keeps the booking copy in API mode', () => {
    mode.isStatic = false
    render(<ComponentFooter />)

    expect(screen.getByText('Encontre e reserve coworkings, salas de reunião e estações de trabalho em todo o Brasil — com confirmação imediata e voucher digital.')).toBeVisible()
})
