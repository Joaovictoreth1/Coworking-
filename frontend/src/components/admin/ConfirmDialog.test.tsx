// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import ConfirmDialog from './ConfirmDialog'

afterEach(cleanup)

test('keeps Tab navigation in the dialog and restores focus on cancel', () => {
    function Page() {
        const [open, setOpen] = useState(false)
        return (
            <>
                <button type="button" onClick={() => setOpen(true)}>Abrir</button>
                <button type="button">Outra ação</button>
                {open && (
                    <ConfirmDialog title="Excluir local?" message="Sem volta." onConfirm={() => {}} onCancel={() => setOpen(false)} />
                )}
            </>
        )
    }

    render(<Page />)
    const opener = screen.getByRole('button', { name: 'Abrir' })
    opener.focus()
    fireEvent.click(opener)
    const cancel = screen.getByRole('button', { name: 'Cancelar' })
    const confirm = screen.getByRole('button', { name: 'Excluir' })
    expect(cancel).toHaveFocus()

    expect(fireEvent.keyDown(cancel, { key: 'Tab', shiftKey: true })).toBe(false)
    expect(confirm).toHaveFocus()
    expect(fireEvent.keyDown(confirm, { key: 'Tab' })).toBe(false)
    expect(cancel).toHaveFocus()

    fireEvent.keyDown(cancel, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(opener).toHaveFocus()
})

test('keeps focus in the dialog while confirmation is pending', () => {
    const props = { title: 'Excluir local?', message: 'Sem volta.', onConfirm: vi.fn(), onCancel: vi.fn() }
    const { rerender } = render(<ConfirmDialog {...props} />)
    rerender(<ConfirmDialog {...props} busy />)

    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveFocus()
    expect(fireEvent.keyDown(dialog, { key: 'Tab' })).toBe(false)
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(props.onCancel).not.toHaveBeenCalled()

    rerender(<ConfirmDialog {...props} />)
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus()
})
