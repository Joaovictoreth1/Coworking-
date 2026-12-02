// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import AppErrorBoundary from './AppErrorBoundary'

afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
})

test('shows the recovery action when a descendant cannot render', () => {
    function BrokenPage(): never {
        throw new Error('Internal render failure')
    }

    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<AppErrorBoundary><BrokenPage /></AppErrorBoundary>)

    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar a aplicação.')
    expect(screen.getByRole('button', { name: 'Recarregar página' })).toBeEnabled()
    expect(screen.queryByText('Internal render failure')).not.toBeInTheDocument()
})
