import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/context'
import { ApiError } from '../lib/api'
import { catalogHash, catalogOptions, catalogQueryKey, discoverSpaces, emptyCatalogFilters, loadCatalog, readCatalogLocation, type CatalogFilters, type CatalogLocation } from '../lib/catalogDiscovery'
import { useFavoriteToggle } from '../lib/favorites'
import { toggleLocalFavorite, useLocalFavorites } from '../lib/localFavorites'
import type { Space } from '../lib/spaces'
import { STATIC_MODE } from '../lib/staticMode'

const PAGE_SIZE = 15
const EMPTY_SPACES: Space[] = []

export function useSpaceSearch() {
    const { user } = useAuth()
    const queryClient = useQueryClient()
    const [location, setLocation] = useState(() => readCatalogLocation(window.location.hash))
    const [search, setSearch] = useState(location.search)

    useEffect(() => {
        function sync() {
            if (window.location.hash && !/^#\/(\?|$)/.test(window.location.hash)) return
            const next = readCatalogLocation(window.location.hash)
            setLocation(next)
            setSearch(next.search)
        }
        window.addEventListener('hashchange', sync)
        return () => window.removeEventListener('hashchange', sync)
    }, [])

    const updateLocation = useCallback((patch: Partial<CatalogLocation>) => {
        const next = { ...location, ...patch }
        window.history.replaceState(null, '', catalogHash(next))
        setLocation(next)
    }, [location])

    useEffect(() => {
        if (search.trim() === location.search) return
        const timer = window.setTimeout(() => updateLocation({ search: search.trim(), page: 1 }), 350)
        return () => window.clearTimeout(timer)
    }, [location.search, search, updateLocation])

    const queryKey = useMemo(() => catalogQueryKey(user?.id), [user?.id])
    const query = useQuery({ queryKey, queryFn: loadCatalog, staleTime: 60_000 })
    const all = query.data ?? EMPTY_SPACES
    const localFavorites = useLocalFavorites()
    const useLocal = STATIC_MODE || !user
    const applyFavorite = useCallback((id: number, favorite: boolean) => {
        queryClient.setQueryData<Space[]>(queryKey, (previous) =>
            previous?.map((space) => space.id === id ? { ...space, is_favorite: favorite } : space),
        )
    }, [queryClient, queryKey])
    const accountFavorites = useFavoriteToggle(applyFavorite)
    const favorites = useLocal
        ? { ...accountFavorites, toggle: (space: Space) => toggleLocalFavorite(space.id) }
        : accountFavorites
    const { filters, view } = location
    const options = useMemo(() => catalogOptions(all), [all])
    const matches = useMemo(() => discoverSpaces(
        useLocal ? all.map((space) => ({ ...space, is_favorite: localFavorites.has(space.id) })) : all,
        location.search,
        filters,
    ), [all, useLocal, localFavorites, location.search, filters])
    const lastPage = Math.max(1, Math.ceil(matches.length / PAGE_SIZE))
    const page = Math.min(location.page, lastPage)
    const items = useMemo(() => matches.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [matches, page])
    const clearAll = () => {
        setSearch('')
        updateLocation({ search: '', filters: emptyCatalogFilters, page: 1 })
    }

    return {
        search,
        setSearch,
        filters,
        options,
        setFilters: (next: CatalogFilters) => updateLocation({ filters: next, page: 1 }),
        clearFilters: () => updateLocation({ filters: emptyCatalogFilters, page: 1 }),
        clearAll,
        view,
        setView: (next: CatalogLocation['view']) => updateLocation({ view: next }),
        refetch: query.refetch,
        goToPage: (next: number) => {
            updateLocation({ page: next })
            window.scrollTo({ top: 0 })
        },
        items,
        matches,
        meta: query.data ? { total: matches.length, current_page: page, last_page: lastPage } : null,
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        errorMessage: query.isError
            ? query.error instanceof ApiError ? query.error.message : 'Não foi possível carregar os locais.'
            : null,
        filtersOn: !!(location.search || Object.keys(filters).some(
            (key) => filters[key as keyof CatalogFilters] !== emptyCatalogFilters[key as keyof CatalogFilters],
        )),
        favorites,
    }
}
