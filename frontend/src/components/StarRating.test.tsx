// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, expect, test } from 'vitest'
import { StarInput } from './StarRating'

afterEach(cleanup)

function Rating() {
    const [value, setValue] = useState(0)
    return <StarInput value={value} onChange={setValue} />
}

test('arrow navigation moves selection, keyboard focus, and the tab stop together', () => {
    render(<Rating />)
    const [first, second, , , last] = screen.getAllByRole('radio')
    first.focus()
    fireEvent.keyDown(first, { key: 'ArrowRight' })
    expect(second).toHaveFocus()
    expect(second).toBeChecked()
    expect(second).toHaveAttribute('tabindex', '0')
    expect(first).toHaveAttribute('tabindex', '-1')

    fireEvent.keyDown(second, { key: 'ArrowUp' })
    fireEvent.keyDown(first, { key: 'ArrowLeft' })
    expect(last).toHaveFocus()
    expect(last).toBeChecked()
    fireEvent.keyDown(last, { key: 'ArrowDown' })
    expect(first).toHaveFocus()
    expect(first).toBeChecked()
})
