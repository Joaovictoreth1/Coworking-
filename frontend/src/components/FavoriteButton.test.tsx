// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import FavoriteButton from './FavoriteButton'

afterEach(cleanup)

test.each(['icon', 'full'] as const)('blocks a second %s favorite click while saving', async (variant) => {
    let settle!: () => void
    const onToggle = vi.fn(() => new Promise<void>((resolve) => { settle = resolve }))
    const { rerender } = render(<FavoriteButton variant={variant} active={false} onToggle={onToggle} />)
    const button = screen.getByRole('button')

    fireEvent.click(button)
    rerender(<FavoriteButton variant={variant} active onToggle={onToggle} />)
    expect(button).toBeDisabled()
    fireEvent.click(button)
    expect(onToggle).toHaveBeenCalledTimes(1)

    await act(async () => settle())
    expect(button).toBeEnabled()
})

test('keeps local favorite toggles synchronous', () => {
    const onToggle = vi.fn()
    render(<FavoriteButton active={false} onToggle={onToggle} />)
    const button = screen.getByRole('button')

    fireEvent.click(button)
    expect(button).toBeEnabled()
    expect(onToggle).toHaveBeenCalledTimes(1)
})
