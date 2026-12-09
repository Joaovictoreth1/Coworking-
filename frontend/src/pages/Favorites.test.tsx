// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import { favoritesApi, type Space } from '../lib/spaces'
import { getStaticSpace } from '../lib/staticSpaces'
import Favorites from './Favorites'

vi.mock('../auth/context', () => ({ useAuth: () => ({ user: { id: 1 } }) }))
vi.mock('../components/ComponentBody', () => ({
    default: ({ children }: { children: ReactNode }) => <main>{children}</main>,
}))

afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
})

const first = { ...getStaticSpace(1), is_favorite: true }
const last = { ...getStaticSpace(2), is_favorite: true }

function page(current: number, lastPage: number, data: Space[]) {
    return { data, meta: { current_page: current, last_page: lastPage, per_page: 15, total: lastPage === 1 ? 15 : 16 } }
}

test('returns to an existing page after deleting the last favorite on page two', async () => {
    vi.stubGlobal('scrollTo', vi.fn())
    let removed = false
    const list = vi.spyOn(favoritesApi, 'list').mockImplementation(async (current) =>
        page(current ?? 1, removed ? 1 : 2, current === 2 ? (removed ? [] : [last]) : [first]),
    )
    const remove = vi.spyOn(favoritesApi, 'remove').mockImplementation(async () => {
        removed = true
        return { favorited: false }
    })

    render(<Favorites />)
    fireEvent.click(await screen.findByRole('button', { name: 'Próxima' }))
    expect(await screen.findByRole('heading', { name: last.name })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Remover dos favoritos' }))

    expect(await screen.findByRole('heading', { name: first.name })).toBeVisible()
    expect(screen.queryByRole('navigation', { name: 'Paginação' })).not.toBeInTheDocument()
    expect(remove).toHaveBeenCalledWith(last.id)
    expect(list.mock.calls.map(([current]) => current)).toEqual([1, 2, 2, 1])
})

test('a failed removal restores the favorite without reloading the page', async () => {
    const list = vi.spyOn(favoritesApi, 'list').mockResolvedValue(page(1, 1, [first]))
    vi.spyOn(favoritesApi, 'remove').mockRejectedValue(new Error('offline'))
    render(<Favorites />)
    fireEvent.click(await screen.findByRole('button', { name: 'Remover dos favoritos' }))
    expect(await screen.findByText('Não foi possível atualizar os favoritos.')).toBeVisible()
    expect(screen.getByRole('heading', { name: first.name })).toBeVisible()
    expect(list).toHaveBeenCalledTimes(1)
})
