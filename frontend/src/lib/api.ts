import { STATIC_MODE, STATIC_NOTICE } from './staticMode'

export const API_URL: string =
    import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api'

const TOKEN_KEY = 'auth_token'
let inMemoryToken: string | null = null

function clearLegacyToken() {
    try {
        localStorage.removeItem(TOKEN_KEY)
    } catch {
        // O navegador pode bloquear o armazenamento.
    }
}

export const tokenStorage = {
    get: () => {
        clearLegacyToken()
        try {
            return inMemoryToken ?? sessionStorage.getItem(TOKEN_KEY)
        } catch {
            return inMemoryToken
        }
    },
    set: (token: string) => {
        clearLegacyToken()
        inMemoryToken = token
        try {
            sessionStorage.setItem(TOKEN_KEY, token)
        } catch {
            // Em memória, a sessão só dura até recarregar a página.
        }
    },
    clear: () => {
        clearLegacyToken()
        inMemoryToken = null
        try {
            sessionStorage.removeItem(TOKEN_KEY)
        } catch {
            // O navegador pode bloquear o armazenamento.
        }
    },
}

export interface User {
    id: number
    name: string
    email: string
    role: 'admin' | 'user'
    is_admin: boolean
}

interface AuthResponse {
    user: User
    token: string
}

export class ApiError extends Error {
    status: number
    errors: Record<string, string[]>

    constructor(message: string, status: number, errors: Record<string, string[]> = {}) {
        super(message)
        this.status = status
        this.errors = errors
    }
}

export async function request<T>(
    path: string,
    options: { method?: string; body?: unknown; form?: FormData; token?: string | null } = {},
): Promise<T> {
    if (STATIC_MODE) throw new ApiError(STATIC_NOTICE, 503)

    const headers: Record<string, string> = { Accept: 'application/json' }
    // Com FormData o navegador define o Content-Type (com o boundary) sozinho
    if (options.body !== undefined) headers['Content-Type'] = 'application/json'
    if (options.token) headers.Authorization = `Bearer ${options.token}`

    let res: Response
    try {
        res = await fetch(`${API_URL}${path}`, {
            method: options.method ?? 'GET',
            headers,
            body:
                options.form ??
                (options.body !== undefined ? JSON.stringify(options.body) : undefined),
        })
    } catch {
        throw new ApiError('Não foi possível conectar ao servidor.', 0)
    }

    const data = await res.json().catch(() => null)

    if (!res.ok) {
        const message = typeof data?.message === 'string' && data.message.trim() !== '' ? data.message : 'Erro inesperado.'
        const errors: Record<string, string[]> = Object.fromEntries(
            Object.entries(data?.errors ?? {}).filter((entry): entry is [string, string[]] =>
                Array.isArray(entry[1]) && entry[1].every((item) => typeof item === 'string'),
            ),
        )
        throw new ApiError(message, res.status, errors)
    }

    return data as T
}

export const authApi = {
    login: (email: string, password: string) =>
        request<AuthResponse>('/auth/login', {
            method: 'POST',
            body: { email, password, device_name: 'web' },
        }),

    register: (data: {
        name: string
        email: string
        password: string
        password_confirmation: string
    }) =>
        request<AuthResponse>('/auth/register', {
            method: 'POST',
            body: { ...data, device_name: 'web' },
        }),

    me: (token: string) => request<{ user: User }>('/auth/me', { token }),

    logout: (token: string) =>
        request<{ message: string }>('/auth/logout', { method: 'POST', token }),
}
