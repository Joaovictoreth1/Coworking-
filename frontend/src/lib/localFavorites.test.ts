// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { expect, test } from 'vitest'
import { parseFavorites, toggleLocalFavorite, useLocalFavorites } from './localFavorites'

test('keeps local favorites across component remounts and removes them on toggle', () => {
    const initial = renderHook(useLocalFavorites)
    act(() => toggleLocalFavorite(19))
    expect(initial.result.current.has(19)).toBe(true)
    initial.unmount()
    const reopened = renderHook(useLocalFavorites)
    expect(reopened.result.current.has(19)).toBe(true)
    act(() => toggleLocalFavorite(19))
    expect(reopened.result.current.has(19)).toBe(false)
    reopened.unmount()
})

test('ignores malformed or invalid local entries', () => {
    expect([...parseFavorites('not JSON')]).toEqual([])
    expect([...parseFavorites('[2,2,0,"1",null,-4,3.5,8]')]).toEqual([2, 8])
})
