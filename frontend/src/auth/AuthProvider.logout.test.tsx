// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { authApi, tokenStorage, type User } from '../lib/api'
import { AuthProvider } from './AuthProvider'
import { useAuth } from './context'

afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    tokenStorage.clear()
})

test('can sign in and out when the browser blocks local storage', async () => {
    const user: User = { id: 1, name: 'Ana', email: 'ana@example.com', role: 'user', is_admin: false }
    for (const method of ['getItem', 'setItem', 'removeItem'] as const) {
        vi.spyOn(Storage.prototype, method).mockImplementation(() => {
            throw new DOMException('Storage blocked', 'SecurityError')
        })
    }
    vi.spyOn(authApi, 'login').mockResolvedValue({ user, token: 'memory-token' })
    const revoke = vi.spyOn(authApi, 'logout').mockResolvedValue({ message: 'Sessão encerrada.' })
    const { result } = renderHook(useAuth, { wrapper: AuthProvider })

    await act(() => result.current.login(user.email, 'fixture'))
    expect(result.current.user).toEqual(user)
    expect(tokenStorage.get()).toBe('memory-token')

    await act(() => result.current.logout())
    expect(revoke).toHaveBeenCalledWith('memory-token')
    expect(result.current.user).toBeNull()
    expect(tokenStorage.get()).toBeNull()
})

test('clears the local session while revocation is pending and preserves a later login', async () => {
    const firstUser: User = { id: 1, name: 'Ana', email: 'ana@example.com', role: 'user', is_admin: false }
    const nextUser: User = { ...firstUser, id: 2, name: 'Bia', email: 'bia@example.com' }
    vi.spyOn(authApi, 'login')
        .mockResolvedValueOnce({ user: firstUser, token: 'old-token' })
        .mockResolvedValueOnce({ user: nextUser, token: 'new-token' })
    let resolveRevocation!: (value: { message: string }) => void
    const revoke = vi.spyOn(authApi, 'logout').mockReturnValue(new Promise((resolve) => {
        resolveRevocation = resolve
    }))
    const { result } = renderHook(useAuth, { wrapper: AuthProvider })
    await act(() => result.current.login(firstUser.email, 'fixture'))
    expect(result.current.user).toEqual(firstUser)

    let logout!: Promise<void>
    act(() => { logout = result.current.logout() })
    expect(revoke).toHaveBeenCalledWith('old-token')
    expect(result.current.user).toBeNull()
    expect(tokenStorage.get()).toBeNull()

    await act(() => result.current.login(nextUser.email, 'fixture'))
    await act(async () => {
        resolveRevocation({ message: 'Sessão encerrada.' })
        await logout
    })
    expect(result.current.user).toEqual(nextUser)
    expect(tokenStorage.get()).toBe('new-token')
})
