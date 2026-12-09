// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { parseFavorites, toggleLocalFavorite, useLocalFavorites } from './localFavorites'

beforeEach(() => window.localStorage.setItem('coworking.catalog-favorites.api', '[]'))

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

test('reflects local storage cleared by another tab', () => {
    const selected = renderHook(useLocalFavorites)
    act(() => toggleLocalFavorite(19))
    expect(selected.result.current.has(19)).toBe(true)

    act(() => {
        window.localStorage.clear()
        window.dispatchEvent(new StorageEvent('storage', { storageArea: window.localStorage }))
    })

    expect([...selected.result.current]).toEqual([])
    selected.unmount()
})

test('keeps unsaved changes when storage rejects writes but remains readable', () => {
    const selected = renderHook(useLocalFavorites)
    act(() => toggleLocalFavorite(19))
    const write = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('Storage full', 'QuotaExceededError')
    })
    try {
        act(() => toggleLocalFavorite(23))
        expect([...selected.result.current]).toEqual([19, 23])
    } finally {
        write.mockRestore()
    }
    act(() => toggleLocalFavorite(19))
    expect([...selected.result.current]).toEqual([23])
    act(() => toggleLocalFavorite(23))
    selected.unmount()
})
