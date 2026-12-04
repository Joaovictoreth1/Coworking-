// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { authApi, ApiError, tokenStorage, type User } from '../lib/api'
import { AuthProvider } from './AuthProvider'
import { useAuth } from './context'

afterEach(() => {
    cleanup()
    tokenStorage.clear()
    vi.restoreAllMocks()
})

test.each([true, false])('a stale restore cannot replace a newer session (expired: %s)', async (expired) => {
    tokenStorage.set('old-token')
    let resolveRestore!: (value: { user: User }) => void
    let rejectRestore!: (error: ApiError) => void
    const restore = vi.spyOn(authApi, 'me').mockReturnValue(new Promise((resolve, reject) => {
        resolveRestore = resolve
        rejectRestore = reject
    }))
    const user = { id: 1, name: 'Ana', email: 'ana@example.com', role: 'user', is_admin: false } as const
    vi.spyOn(authApi, 'login').mockResolvedValue({ user, token: 'new-token' })
    const { result } = renderHook(useAuth, { wrapper: AuthProvider })
    expect(restore).toHaveBeenCalledWith('old-token')
    await act(() => result.current.login(user.email, 'fixture'))
    await act(async () => {
        if (expired) rejectRestore(new ApiError('Sessão expirada.', 401))
        else resolveRestore({ user: { ...user, id: 2, name: 'Bia' } })
    })
    expect(result.current.user).toEqual(user)
    expect(tokenStorage.get()).toBe('new-token')
})
