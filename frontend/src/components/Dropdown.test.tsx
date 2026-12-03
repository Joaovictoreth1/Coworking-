// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import Dropdown from './Dropdown'

afterEach(cleanup)

test('returns keyboard focus to the trigger when Escape closes the disclosure', () => {
    render(<Dropdown trigger="Conta">{() => <a href="#/login">Entrar</a>}</Dropdown>)
    const trigger = screen.getByRole('button', { name: 'Conta' })
    fireEvent.click(trigger)
    const link = screen.getByRole('link', { name: 'Entrar' })
    link.focus()

    fireEvent.keyDown(link, { key: 'Escape' })

    expect(trigger).toHaveFocus()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('link', { name: 'Entrar' })).not.toBeInTheDocument()
})

test('closes on Escape without moving focus back from the next control', () => {
    render(
        <>
            <Dropdown trigger="Conta">{() => <a href="#/login">Entrar</a>}</Dropdown>
            <button type="button">Buscar</button>
        </>,
    )
    const trigger = screen.getByRole('button', { name: 'Conta' })
    fireEvent.click(trigger)
    const nextControl = screen.getByRole('button', { name: 'Buscar' })
    nextControl.focus()

    fireEvent.keyDown(nextControl, { key: 'Escape' })

    expect(nextControl).toHaveFocus()
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('link', { name: 'Entrar' })).not.toBeInTheDocument()
})
