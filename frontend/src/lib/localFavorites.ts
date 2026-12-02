import { useMemo, useSyncExternalStore } from 'react'
import { STATIC_MODE } from './staticMode'

const key = `coworking.catalog-favorites.${STATIC_MODE ? 'static' : 'api'}`
const changed = 'coworking:favorites-changed'
let memory = '[]'

export function parseFavorites(value: string): Set<number> {
    try {
        const parsed: unknown = JSON.parse(value)
        return new Set(Array.isArray(parsed)
            ? parsed.filter((id): id is number => Number.isSafeInteger(id) && id > 0)
            : [])
    } catch {
        return new Set()
    }
}

function read() {
    try {
        return window.localStorage.getItem(key) ?? memory
    } catch {
        return memory
    }
}

function subscribe(callback: () => void) {
    window.addEventListener(changed, callback)
    window.addEventListener('storage', callback)
    return () => {
        window.removeEventListener(changed, callback)
        window.removeEventListener('storage', callback)
    }
}

export function toggleLocalFavorite(id: number) {
    const current = parseFavorites(read())
    if (!current.delete(id)) current.add(id)
    memory = JSON.stringify([...current])
    try {
        window.localStorage.setItem(key, memory)
    } catch {
        // Mantém os favoritos nesta aba quando o armazenamento é bloqueado.
    }
    window.dispatchEvent(new Event(changed))
}

export function useLocalFavorites() {
    const snapshot = useSyncExternalStore(subscribe, read)
    return useMemo(() => parseFavorites(snapshot), [snapshot])
}
