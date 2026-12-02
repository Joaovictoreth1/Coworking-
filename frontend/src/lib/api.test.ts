// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'
import { request, tokenStorage } from './api'

afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    tokenStorage.clear()
})

test('discards legacy tokens and stores new tokens only in the current tab', () => {
    localStorage.setItem('auth_token', 'old-token')
    expect(tokenStorage.get()).toBeNull()
    expect(localStorage.getItem('auth_token')).toBeNull()

    tokenStorage.set('new-token')
    expect(sessionStorage.getItem('auth_token')).toBe('new-token')
    expect(localStorage.getItem('auth_token')).toBeNull()
    expect(tokenStorage.get()).toBe('new-token')

    tokenStorage.clear()
    expect(sessionStorage.getItem('auth_token')).toBeNull()
    expect(tokenStorage.get()).toBeNull()
})

test('can sign in and clear an in-memory token when browser storage is unavailable', () => {
    const unavailable = () => { throw new DOMException('Storage denied', 'SecurityError') }
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(unavailable)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(unavailable)
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(unavailable)

    tokenStorage.set('new-token')
    expect(tokenStorage.get()).toBe('new-token')
    tokenStorage.clear()
    expect(tokenStorage.get()).toBeNull()
})

test('retains field errors and ignores invalid server error values', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({
        message: { detail: 'Not a display string' },
        errors: { email: ['Informe um e-mail válido.'], invalid: { value: 'Unexpected shape' } },
    }, { status: 422 })))

    await expect(request('/auth/login')).rejects.toMatchObject({
        status: 422,
        message: 'Erro inesperado.',
        errors: { email: ['Informe um e-mail válido.'] },
    })
})
