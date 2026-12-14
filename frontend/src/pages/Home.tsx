import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../auth/context'
import { Alert } from '../components/admin/FormControls'
import ComponentBody from '../components/ComponentBody'
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, SearchIcon } from '../components/icons'
import { SpaceCardSkeleton } from '../components/Skeleton'
import SpaceCard from '../components/SpaceCard'
import SpaceComparison from '../components/SpaceComparison'
import SpaceFilters from '../components/SpaceFilters'
import SpaceMap from '../components/SpaceMap'
import WorkspaceExhibit from '../components/WorkspaceExhibit'
import { useSpaceSearch } from '../hooks/useSpaceSearch'
import { href } from '../lib/route'
import { catalogHeroImage } from '../lib/spaceImages'
import { comparisonLimit, toggleComparison } from '../lib/spaceComparison'
import { type FilterState, type Space } from '../lib/spaces'
import { STATIC_MODE, STATIC_NOTICE } from '../lib/staticMode'
import { primaryButton, secondaryButton } from '../lib/ui'

const SKELETON_KEYS = ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7']

const QUICK_PRESETS: { label: string; priceType: FilterState['priceType']; sort?: 'rating' }[] = [
    { label: 'Todos os espaços', priceType: '' },
    { label: 'Por hora', priceType: 'hourly' },
    { label: 'Diária', priceType: 'daily' },
    { label: 'Mensal', priceType: 'monthly' },
    { label: 'Gratuitos', priceType: 'free' },
    { label: 'Mais bem avaliados', priceType: '', sort: 'rating' },
]

export default function Home() {
    const { user } = useAuth()
    const {
        search,
        setSearch,
        filters,
        options,
        setFilters,
        clearFilters,
        clearAll,
        refetch,
        meta,
        goToPage,
        items,
        isLoading,
        isFetching,
        errorMessage,
        filtersOn,
        favorites,
        matches,
        view,
        setView,
    } = useSpaceSearch()
    const catalogList = useRef<HTMLUListElement>(null)
    const [comparison, setComparison] = useState<Space[]>([])
    const compare = (space: Space) => setComparison((current) => toggleComparison(current, space))

    useEffect(() => {
        const list = catalogList.current
        if (!list || !('IntersectionObserver' in window) || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            return
        }

        const observer = new IntersectionObserver((entries) => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue
                entry.target.setAttribute('data-revealed', '')
                observer.unobserve(entry.target)
            }
        }, { threshold: 0.15 })

        list.querySelectorAll('.catalog-card:not([data-revealed])').forEach((card) => observer.observe(card))
        return () => observer.disconnect()
    }, [items, errorMessage, isLoading, view])

    return (
        <ComponentBody>
            {/* Hero com busca integrada e atalhos rápidos */}
            <section className="catalog-hero" aria-labelledby="catalog-heading">
                <div className="catalog-hero-content">
                    <div>
                        <p className="catalog-kicker">
                            {STATIC_MODE ? 'Coworking Brasil · Catálogo de São Paulo' : 'Coworking Brasil · Reserva imediata'}
                        </p>
                        <h1 id="catalog-heading">
                            Encontre o seu <em>espaço.</em>
                        </h1>
                        <p className="catalog-intro">
                            {user
                                ? `Olá, ${user.name.split(' ')[0]}. Compare salas de reunião, estações compartilhadas e espaços gratuitos em segundos.`
                                : 'Coworkings, salas de reunião, bibliotecas e centros culturais: por hora, diária, mensal ou de graça.'}
                        </p>
                    </div>

                    <div className="mt-5 flex flex-wrap gap-3">
                        {STATIC_MODE ? (
                            <p className="catalog-notice">
                                {STATIC_NOTICE}
                            </p>
                        ) : user ? (
                            <>
                                <a
                                    href={href('my-bookings')}
                                    className="inline-flex h-11 items-center justify-center rounded-xl border border-white/20 bg-white/10 px-4 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
                                >
                                    Minhas reservas
                                </a>
                                <a
                                    href={href('favorites')}
                                    className="inline-flex h-11 items-center justify-center rounded-xl border border-white/20 bg-white/10 px-4 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
                                >
                                    Favoritos
                                </a>
                                <a href={href('spaces')} className={`${primaryButton} !rounded-xl`}>
                                    {user.is_admin ? 'Gerenciar locais' : 'Meus locais'}
                                </a>
                            </>
                        ) : (
                            <>
                                <a href={href('register')} className={`${primaryButton} !rounded-xl`}>
                                    Criar conta grátis
                                </a>
                                <a
                                    href={href('login')}
                                    className="inline-flex h-11 items-center justify-center rounded-xl border border-white/20 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
                                >
                                    Entrar
                                </a>
                            </>
                        )}
                    </div>

                    {/* Barra de busca principal */}
                    <form
                        role="search"
                        aria-label="Buscar espaços de coworking"
                        onSubmit={(e) => e.preventDefault()}
                        className="relative mt-6"
                    >
                        <SearchIcon className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-slate-400" />
                        <input
                            type="search"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Nome, bairro ou cidade"
                            aria-label="Buscar locais"
                            className="h-13 w-full rounded-lg bg-white pl-12 pr-4 text-base text-slate-900 placeholder:text-slate-600"
                        />
                    </form>

                    {/* Atalhos rápidos + indicadores de confiança */}
                    <div className="mt-4 flex flex-col gap-4">
                        <div className="flex flex-wrap gap-2" role="group" aria-label="Atalhos de busca">
                            {QUICK_PRESETS.map((preset) => {
                                const active = preset.sort
                                    ? filters.sort === 'rating' && filters.priceType === ''
                                    : filters.priceType === preset.priceType &&
                                      (preset.priceType !== '' || filters.sort !== 'rating')
                                return (
                                    <button
                                        key={preset.label}
                                        type="button"
                                        aria-pressed={active}
                                        onClick={() =>
                                            setFilters({
                                                ...filters,
                                                priceType: preset.priceType,
                                                sort: preset.sort ?? (filters.sort === 'rating' ? 'recent' : filters.sort),
                                            })
                                        }
                                        className={`press-feedback min-h-8 rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                                            active
                                                ? 'bg-white text-slate-900 shadow-sm'
                                                : 'bg-white/10 text-slate-200 hover:bg-white/20'
                                        }`}
                                    >
                                        {preset.label}
                                    </button>
                                )
                            })}
                        </div>

                        {!STATIC_MODE && <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-300">
                            <li className="inline-flex items-center gap-1.5">
                                <CheckIcon className="h-3.5 w-3.5 text-emerald-400" />
                                Confirmação imediata
                            </li>
                            <li className="inline-flex items-center gap-1.5">
                                <CheckIcon className="h-3.5 w-3.5 text-emerald-400" />
                                Voucher digital
                            </li>
                            <li className="inline-flex items-center gap-1.5">
                                <CheckIcon className="h-3.5 w-3.5 text-emerald-400" />
                                Sem taxas ocultas
                            </li>
                        </ul>}
                    </div>
                </div>
                <WorkspaceExhibit fallback={<figure className="catalog-hero-photo">
                    <img
                        src={catalogHeroImage.src}
                        alt={catalogHeroImage.alt}
                        width={catalogHeroImage.width}
                        height={catalogHeroImage.height}
                        fetchPriority="high"
                        decoding="async"
                    />
                    <figcaption>Imagem ilustrativa</figcaption>
                </figure>} />
            </section>

            <div className="mt-5">
                <SpaceFilters value={filters} options={options} onChange={setFilters} onClear={clearFilters} />
            </div>

            <section aria-labelledby="spaces-results-heading" className="mt-8">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 id="spaces-results-heading" className="catalog-results-title">Resultados da busca</h2>
                        <p aria-live="polite" className="text-sm font-medium text-slate-700">
                            {meta && `${meta.total} ${meta.total === 1 ? 'local' : 'locais'} ${filtersOn ? 'na busca' : 'no catálogo'}`}
                        </p>
                    </div>
                    <div role="group" aria-label="Visualização dos resultados" className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
                        {([['list', 'Lista'], ['map', 'Mapa']] as const).map(([key, label]) => (
                            <button key={key} type="button" aria-pressed={view === key} onClick={() => setView(key)}
                                className={`rounded-lg px-4 py-2 text-sm font-semibold ${view === key ? 'bg-indigo-700 text-white' : 'text-slate-700 hover:bg-slate-100'}`}>
                                {label}
                            </button>
                        ))}
                    </div>
                </div>
                {favorites.error && (
                    <div className="mb-4">
                        <Alert type="error" onClose={favorites.clearError}>
                            {favorites.error}
                        </Alert>
                    </div>
                )}

                {errorMessage ? (
                    <div className="space-y-3">
                        <Alert type="error">{errorMessage}</Alert>
                        <button
                            type="button"
                            onClick={() => refetch()}
                            disabled={isFetching}
                            className={secondaryButton}
                        >
                            {isFetching ? 'Recarregando...' : 'Tentar novamente'}
                        </button>
                    </div>
                ) : isLoading ? (
                    <ul
                        className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5"
                        aria-busy="true"
                        aria-label="Carregando locais"
                    >
                        {SKELETON_KEYS.map((key) => (
                            <li key={key} className="flex">
                                <SpaceCardSkeleton />
                            </li>
                        ))}
                    </ul>
                ) : items.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                        <p className="font-display text-xl font-semibold text-slate-900">
                            {filtersOn ? 'Nenhum local encontrado' : 'Ainda não há locais disponíveis'}
                        </p>
                        <p className="mt-2 text-slate-600">
                            {filtersOn
                                ? 'Tente outro termo ou ajuste os filtros.'
                                : 'Volte em breve.'}
                        </p>
                        {filtersOn && (
                            <button
                                type="button"
                                onClick={clearAll}
                                className={`${secondaryButton} mt-5`}
                            >
                                Limpar busca e filtros
                            </button>
                        )}
                    </div>
                ) : (
                    <>
                        {filtersOn && (
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                                    <button
                                        type="button"
                                        onClick={clearAll}
                                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline cursor-pointer"
                                    >
                                        Limpar busca e filtros
                                    </button>
                            </div>
                        )}
                        {view === 'map' ? <SpaceMap spaces={matches} /> : <ul
                            ref={catalogList}
                            aria-label="Lista de espaços"
                            className={`grid gap-5 transition-opacity sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 ${
                                isFetching ? 'opacity-60' : ''
                            }`}
                            aria-busy={isFetching}
                        >
                            {items.map((space) => (
                                <li key={space.id} className="catalog-card">
                                    <SpaceCard space={space} onToggleFavorite={favorites.toggle} />
                                    <button
                                        type="button"
                                        className="comparison-button"
                                        aria-label={`Comparar ${space.name}`}
                                        aria-pressed={comparison.some(({ id }) => id === space.id)}
                                        aria-disabled={comparison.length === comparisonLimit && !comparison.some(({ id }) => id === space.id)}
                                        onClick={() => compare(space)}
                                    >Comparar</button>
                                </li>
                            ))}
                        </ul>}
                    </>
                )}
            </section>
            <SpaceComparison spaces={comparison} onToggle={compare} />

            {view === 'list' && meta && meta.last_page > 1 && !errorMessage && (
                <nav
                    aria-label="Paginação"
                    className="mt-8 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600"
                >
                    <span>
                        Página {meta.current_page} de {meta.last_page}
                    </span>
                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            disabled={meta.current_page <= 1}
                            onClick={() => goToPage(meta.current_page - 1)}
                            className={`${secondaryButton} !h-10 !px-3 text-sm`}
                        >
                            <ChevronLeftIcon className="h-4 w-4" />
                            Anterior
                        </button>
                        <button
                            type="button"
                            disabled={meta.current_page >= meta.last_page}
                            onClick={() => goToPage(meta.current_page + 1)}
                            className={`${secondaryButton} !h-10 !px-3 text-sm`}
                        >
                            Próxima
                            <ChevronRightIcon className="h-4 w-4" />
                        </button>
                    </div>
                </nav>
            )}
        </ComponentBody>
    )
}
