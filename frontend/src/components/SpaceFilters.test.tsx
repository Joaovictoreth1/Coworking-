// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { emptyCatalogFilters } from '../lib/catalogDiscovery'
import SpaceFilters from './SpaceFilters'

afterEach(cleanup)

test('passes pasted price bounds to the parser without changing their sign', () => {
    const onChange = vi.fn()
    render(<SpaceFilters value={emptyCatalogFilters} options={{ city: [], brand: [], type: [] }} onChange={onChange} onClear={vi.fn()} />)

    fireEvent.change(screen.getByRole('textbox', { name: 'Preço mínimo' }), { target: { value: '-35,50' } })
    expect(onChange).toHaveBeenCalledWith({ ...emptyCatalogFilters, minPrice: '-35,50' })
})
