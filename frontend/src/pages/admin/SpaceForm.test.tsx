// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import SpaceForm from './SpaceForm'

vi.mock('../../components/ComponentBody', () => ({
    default: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}))

afterEach(cleanup)

test('validates the API capacity limit before submitting', () => {
    render(<QueryClientProvider client={new QueryClient()}><SpaceForm id={null} /></QueryClientProvider>)
    const field = screen.getByRole('textbox', { name: 'Capacidade (pessoas)' })
    const submit = screen.getByRole('button', { name: 'Cadastrar local' })

    fireEvent.change(field, { target: { value: '100001' } })
    fireEvent.click(submit)
    expect(screen.getByText('Informe uma capacidade de até 100.000 pessoas.')).toBeDefined()

    fireEvent.change(field, { target: { value: '100000' } })
    fireEvent.click(submit)
    expect(screen.queryByText('Informe uma capacidade de até 100.000 pessoas.')).toBeNull()
})
