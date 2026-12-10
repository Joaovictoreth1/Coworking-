// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { AuthProvider } from '../auth/AuthProvider'
import { getStaticSpace } from '../lib/staticSpaces'
import SpaceDetail from './SpaceDetail'

vi.mock('../components/Reviews', () => ({ default: () => null }))
vi.mock('../components/SpaceMap', () => ({ default: () => null }))

afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
})

test('keeps keyboard navigation in the gallery and restores focus after Escape', async () => {
    const space = {
        ...getStaticSpace(1),
        name: 'Coworking Centro',
        photos: [{ id: 1, url: '/first.jpg' }, { id: 2, url: '/second.jpg' }],
    }
    vi.stubGlobal('fetch', vi.fn((url: string) => Promise.resolve(Response.json(url.endsWith('/spaces/1')
        ? { data: space }
        : { data: [], meta: { current_page: 1, last_page: 1, total: 0 } }))))

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<AuthProvider><QueryClientProvider client={client}><SpaceDetail id={1} /></QueryClientProvider></AuthProvider>)
    const trigger = await screen.findByRole('button', { name: 'Ampliar foto em tela cheia' })
    trigger.focus()
    fireEvent.click(trigger)

    const gallery = screen.getByRole('dialog', { name: 'Galeria de fotos de Coworking Centro' })
    const close = within(gallery).getByRole('button', { name: 'Fechar galeria' })
    const next = within(gallery).getByRole('button', { name: 'Próxima foto' })
    expect(close).toHaveFocus()

    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })
    expect(next).toHaveFocus()
    fireEvent.keyDown(next, { key: 'Tab' })
    expect(close).toHaveFocus()

    close.blur()
    fireEvent.keyDown(document.body, { key: 'Tab' })
    expect(close).toHaveFocus()

    fireEvent.keyDown(close, { key: 'ArrowRight' })
    expect(within(gallery).getByRole('img', { name: /foto 2/i })).toHaveAttribute('src', '/second.jpg')
    fireEvent.keyDown(close, { key: 'Escape' })
    expect(gallery).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
})

test('replaces a broken gallery picture but keeps the other real photos', async () => {
    const space = {
        ...getStaticSpace(1),
        name: 'Coworking Centro',
        photos: [{ id: 1, url: '/broken.jpg' }, { id: 2, url: '/available.jpg' }],
    }
    vi.stubGlobal('fetch', vi.fn((url: string) => Promise.resolve(Response.json(url.endsWith('/spaces/1')
        ? { data: space }
        : { data: [], meta: { current_page: 1, last_page: 1, total: 0 } }))))

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<AuthProvider><QueryClientProvider client={client}><SpaceDetail id={1} /></QueryClientProvider></AuthProvider>)
    const photo = await screen.findByRole('img', { name: /foto 1/i })
    expect(screen.getByRole('status', { name: 'Foto 1 de 2' })).toHaveTextContent('1 / 2')
    fireEvent.error(photo)
    expect(screen.getByRole('img', { name: /^Imagem ilustrativa:/ })).not.toHaveAttribute('src', '/broken.jpg')
    expect(screen.getByText('Imagem ilustrativa')).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: 'Próxima foto' }))
    expect(screen.getByRole('img', { name: /foto 2/i })).toHaveAttribute('src', '/available.jpg')
    expect(screen.getByRole('status', { name: 'Foto 2 de 2' })).toHaveTextContent('2 / 2')
    expect(screen.queryByText('Imagem ilustrativa')).not.toBeInTheDocument()
})
