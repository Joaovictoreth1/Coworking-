// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { AuthProvider } from '../auth/AuthProvider'
import { getStaticSpace } from '../lib/staticSpaces'
import SpaceDetail from './SpaceDetail'

afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    window.history.replaceState(null, '', '/')
})

test.each(['share', 'clipboard'])('omits resumed booking details from a space link via %s', async (method) => {
    const space = { ...getStaticSpace(1), latitude: null, longitude: null }
    window.history.replaceState(null, '', '/Coworking-/?src=local#/locais/1?espaco=1&data=2029-06-10&entrada=09%3A00&saida=10%3A00')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ data: space })))
    const share = vi.fn().mockResolvedValue(undefined)
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { ...navigator, share: method === 'share' ? share : undefined, clipboard: { writeText } })
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(<AuthProvider><QueryClientProvider client={client}><SpaceDetail id={1} /></QueryClientProvider></AuthProvider>)
    fireEvent.click(await screen.findByRole('button', { name: 'Compartilhar' }))

    const url = `${window.location.origin}/Coworking-/#/locais/1`
    if (method === 'share') await waitFor(() => expect(share).toHaveBeenCalledWith({ title: space.name, url }))
    else await waitFor(() => expect(writeText).toHaveBeenCalledWith(url))
})
