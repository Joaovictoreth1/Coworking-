// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import { getStaticSpace } from '../lib/staticSpaces'
import SpaceCard from './SpaceCard'

afterEach(cleanup)

test('loads the cover lazily and labels the illustration if the photo fails', () => {
    const space = { ...getStaticSpace(1), cover_url: '/unavailable.jpg' }
    render(<SpaceCard space={space} />)

    const cover = screen.getByRole('img', { name: `Foto de ${space.name}` })
    expect(cover).toHaveAttribute('loading', 'lazy')
    expect(cover).toHaveAttribute('data-loaded', 'false')
    expect(screen.queryByText('Imagem ilustrativa')).not.toBeInTheDocument()
    fireEvent.error(cover)

    expect(screen.getByRole('img', { name: /^Imagem ilustrativa:/ })).not.toHaveAttribute('src', '/unavailable.jpg')
    expect(screen.getByText('Imagem ilustrativa')).toBeVisible()
    const fallback = screen.getByRole('img', { name: /^Imagem ilustrativa:/ })
    expect(fallback).toHaveAttribute('srcset', expect.stringContaining('600w'))
    expect(fallback).toHaveAttribute('sizes', expect.stringContaining('100vw'))
    expect(fallback).toHaveAttribute('data-loaded', 'false')
    fireEvent.load(fallback)
    expect(fallback).toHaveAttribute('data-loaded', 'true')
})
