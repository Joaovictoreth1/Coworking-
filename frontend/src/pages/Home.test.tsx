// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { AuthProvider } from '../auth/AuthProvider'
import { getStaticSpace } from '../lib/staticSpaces'
import Home from './Home'

afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
})

test.each([false, true])('catalog cards stay rendered with reduced motion = %s', async (reducedMotion) => {
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: reducedMotion }))
    const observe = vi.fn()
    const unobserve = vi.fn()
    const disconnect = vi.fn()
    let reveal: IntersectionObserverCallback | undefined
    const observer = { observe, unobserve, disconnect } as unknown as IntersectionObserver
    vi.stubGlobal('IntersectionObserver', function (callback: IntersectionObserverCallback) {
        reveal = callback
        return observer
    })
    const fetch = vi.fn().mockResolvedValue(Response.json({
        data: [{ ...getStaticSpace(1), catalog_details: null, name: 'Coworking Centro', amenities: [] }],
        meta: { total: 1, current_page: 1, last_page: 1 },
    }))
    vi.stubGlobal('fetch', fetch)
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const { unmount } = render(<AuthProvider><QueryClientProvider client={client}><Home /></QueryClientProvider></AuthProvider>)
    const card = await screen.findByRole('img', { name: /escritório aberto/ })
    const results = screen.getByRole('region', { name: 'Resultados da busca' })
    expect(results).toHaveAttribute('id', 'espacos')
    expect(screen.getByRole('link', { name: 'Como funciona' })).toHaveAttribute('href', '#/#como-funciona')
    expect(screen.getByRole('heading', { name: 'Do clique à mesa em três passos' }).closest('section')).toHaveAttribute('id', 'como-funciona')
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining('/spaces?per_page=100'), expect.anything())
    const item = card.closest('li')!

    expect(card).toBeVisible()
    expect(item).not.toHaveAttribute('data-revealed')
    if (reducedMotion) {
        expect(observe).not.toHaveBeenCalled()
    } else {
        expect(observe).toHaveBeenCalledWith(item)
        const bounds = item.getBoundingClientRect()
        const entry = {
            target: item, time: 0, boundingClientRect: bounds, intersectionRect: bounds, rootBounds: null,
        }
        act(() => reveal?.([{ ...entry, isIntersecting: false, intersectionRatio: 0 }], observer))
        expect(item).not.toHaveAttribute('data-revealed')
        act(() => reveal?.([{ ...entry, isIntersecting: true, intersectionRatio: 1 }], observer))
        expect(item).toHaveAttribute('data-revealed')
        expect(unobserve).toHaveBeenCalledWith(item)
        unmount()
        expect(disconnect).toHaveBeenCalled()
    }
})
