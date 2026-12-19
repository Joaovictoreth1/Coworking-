// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { reviewsApi, type Review, type ReviewsPage } from '../lib/spaces'
import Reviews from './Reviews'

vi.mock('../auth/context', () => ({ useAuth: () => ({ user: { id: 1, is_admin: true } }) }))

afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
})

function review(id: number, author: string): Review {
    return {
        id, author, rating: 5, comment: null, is_mine: false,
        created_at: '2026-04-01T10:00:00Z', updated_at: '2026-04-01T10:00:00Z',
    }
}

function page(currentPage: number, item: Review): ReviewsPage {
    return {
        data: [item], mine: null,
        summary: { average: 5, count: 25, distribution: { 5: 25 } },
        meta: { current_page: currentPage, last_page: 3, per_page: 10, total: 25 },
    }
}

test('does not advance the refreshed list with a pending pre-deletion review page', async () => {
    let resolveOldPage!: (value: ReviewsPage) => void
    const oldPage = new Promise<ReviewsPage>((resolve) => { resolveOldPage = resolve })
    const freshFirstPage = page(1, review(11, 'Primeira página atualizada'))
    const list = vi.spyOn(reviewsApi, 'list')
        .mockResolvedValueOnce(page(1, review(1, 'Autora removida')))
        .mockReturnValueOnce(oldPage)
        .mockResolvedValueOnce(freshFirstPage)
        .mockResolvedValueOnce(page(2, review(21, 'Segunda página atualizada')))
    vi.spyOn(reviewsApi, 'remove').mockResolvedValue({ message: 'Removida', summary: freshFirstPage.summary })

    const client = new QueryClient()
    render(<QueryClientProvider client={client}><Reviews spaceId={42} ownerId={2} /></QueryClientProvider>)
    const moderate = await screen.findByRole('button', { name: 'Remover avaliação de Autora removida' })

    fireEvent.click(screen.getByRole('button', { name: 'Ver mais avaliações' }))
    fireEvent.click(moderate)
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Remover' }))
    expect(await screen.findByText('Primeira página atualizada')).toBeVisible()

    await act(async () => resolveOldPage(page(2, review(12, 'Resposta antiga'))))
    expect(screen.queryByText('Resposta antiga')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Ver mais avaliações' }))
    expect(list).toHaveBeenLastCalledWith(42, 2)
    expect(await screen.findByText('Segunda página atualizada')).toBeVisible()
})
