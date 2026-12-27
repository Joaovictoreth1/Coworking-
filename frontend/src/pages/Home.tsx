import { CalendarCheck, Search, Sparkles } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useAuth } from '../auth/context'
import { Alert } from '../components/admin/FormControls'
import ComponentBody from '../components/ComponentBody'
import Container from '../components/Container'
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, SearchIcon } from '../components/icons'
import { SpaceCardSkeleton } from '../components/Skeleton'
import SpaceCard from '../components/SpaceCard'
import SpaceFilters from '../components/SpaceFilters'
import SpaceMap from '../components/SpaceMap'
import { useSpaceSearch } from '../hooks/useSpaceSearch'
import { href } from '../lib/route'
import { catalogHeroImage } from '../lib/spaceImages'
import { type FilterState } from '../lib/spaces'
import { STATIC_MODE, STATIC_NOTICE } from '../lib/staticMode'
import { primaryButton, secondaryButton } from '../lib/ui'

const STEPS = [
    {
        icon: Search,
        title: 'Encontre',
        text: 'Busque por nome ou bairro e filtre pelo orçamento: por hora, diária, mensal ou grátis.',
    },
    {
        icon: CalendarCheck,
        title: 'Reserve',
        text: STATIC_MODE
            ? 'Consulte horários e disponibilidade no site oficial do espaço.'
            : 'Escolha o dia e o horário. A disponibilidade é checada na hora, sem conflito de agenda.',
    },
    {
        icon: Sparkles,
        title: 'Trabalhe',
        text: STATIC_MODE
            ? 'Confirme com o local as condições de acesso antes de ir.'
            : 'Chegue, apresente seu voucher digital e use o espaço. Simples assim.',
    },
]

function goTo(id: string) {
    requestAnimationFrame(() =>
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    )
}

function scrollToHash() {
    const id = window.location.hash.split('#').pop()
    if (id === 'espacos' || id === 'como-funciona') goTo(id)
}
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

    useEffect(() => {
        scrollToHash()
        window.addEventListener('hashchange', scrollToHash)
        return () => window.removeEventListener('hashchange', scrollToHash)
    }, [])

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
            <section className="catalog-hero-enter relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 px-6 py-10 text-white shadow-xl sm:px-10 sm:py-12">
                <img
                    src={catalogHeroImage.src}
                    alt={catalogHeroImage.alt}
                    width={catalogHeroImage.width}
                    height={catalogHeroImage.height}
                    fetchPriority="high"
                    decoding="async"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
                />
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-r from-slate-950/95 via-slate-950/80 to-indigo-950/45" />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-sky-500/15 blur-3xl"
                />
                <span className="absolute right-4 bottom-3 rounded-md bg-slate-950/80 px-2 py-1 text-[11px] text-white">
                    Imagem ilustrativa
                </span>

                <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                    <div className="max-w-2xl">
                        <span className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-xs font-semibold tracking-wide text-indigo-200">
                            {STATIC_MODE ? 'Coworking Brasil · Catálogo de São Paulo' : 'Coworking Brasil · Reserva imediata'}
                        </span>
                        <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl">
                            Encontre o espaço ideal para produzir melhor
                        </h1>
                        <p className="mt-3 text-base text-slate-300 sm:text-lg">
                            {user
                                ? `Olá, ${user.name.split(' ')[0]}. Compare salas de reunião, estações compartilhadas e espaços gratuitos em segundos.`
                                : 'Coworkings, salas de reunião, bibliotecas e centros culturais: por hora, diária, mensal ou de graça.'}
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-3">
                        {STATIC_MODE ? (
                            <p className="rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-white">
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
                </div>

                {/* Barra de busca principal */}
                <form
                    role="search"
                    aria-label="Buscar espaços de coworking"
                    onSubmit={(e) => e.preventDefault()}
                    className="relative mt-8"
                >
                    <SearchIcon className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-slate-400" />
                    <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Buscar por nome do espaço, bairro ou cidade (ex.: Paulista, Pinheiros, São Paulo)..."
                        aria-label="Buscar locais"
                        className="h-13 w-full rounded-2xl border border-white/15 bg-white pl-12 pr-4 text-base text-slate-900 shadow-lg placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/25 focus:outline-none"
                    />
                </form>

                {/* Atalhos rápidos + indicadores de confiança */}
                <div className="relative mt-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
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
                                    className={`press-feedback rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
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
            </section>

            <div className="mt-5">
                <SpaceFilters value={filters} options={options} onChange={setFilters} onClear={clearFilters} />
            </div>

            <section id="espacos" aria-labelledby="spaces-results-heading" className="mt-6 scroll-mt-20">
                <h2 id="spaces-results-heading" className="sr-only">
                    Resultados da busca
                </h2>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <p aria-live="polite" className="text-sm font-medium text-slate-700">
                        {meta && `${meta.total} ${meta.total === 1 ? 'local' : 'locais'} ${filtersOn ? 'na busca' : 'no catálogo'}`}
                    </p>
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
                                <li key={space.id} className="catalog-card flex">
                                    <SpaceCard space={space} onToggleFavorite={favorites.toggle} />
                                </li>
                            ))}
                        </ul>}
                    </>
                )}
            </section>

            {view === 'list' && meta && meta.last_page > 1 && !errorMessage && (
                <nav
                    aria-label="Paginação"
                    className="mt-8 flex items-center justify-between gap-3 text-sm text-slate-600"
                >
                    <span>
                        Página {meta.current_page} de {meta.last_page}
                    </span>
                    <div className="flex gap-2">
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

            {/* COMO FUNCIONA */}
            <section
                id="como-funciona"
                className="scroll-mt-20 border-t border-slate-200 bg-white py-14 sm:py-20"
            >
                <Container>
                    <div className="mx-auto max-w-2xl text-center">
                        <p className="text-sm font-semibold tracking-wide text-indigo-600 uppercase">
                            Como funciona
                        </p>
                        <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                            Do clique à mesa em três passos
                        </h2>
                    </div>
                    <ol className="mt-12 grid gap-6 md:grid-cols-3">
                        {STEPS.map(({ icon: Icon, title, text }, i) => (
                            <li
                                key={title}
                                className="relative rounded-2xl border border-slate-200 bg-slate-50 p-7 transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-100"
                            >
                                <span className="absolute top-5 right-6 font-display text-5xl font-bold text-slate-200">
                                    {i + 1}
                                </span>
                                <span className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/30">
                                    <Icon className="h-6 w-6" />
                                </span>
                                <h3 className="mt-5 font-display text-xl font-semibold text-slate-900">
                                    {title}
                                </h3>
                                <p className="mt-2 text-slate-600">{text}</p>
                            </li>
                        ))}
                    </ol>
                </Container>
            </section>

            {/* CTA */}
            {!STATIC_MODE && !user && (
                <section className="py-14 sm:py-20">
                    <Container>
                        <div className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-700 to-violet-700 px-6 py-14 text-center text-white sm:px-12">
                            <div
                                aria-hidden="true"
                                className="absolute -top-16 -right-16 -z-10 h-64 w-64 rounded-full bg-fuchsia-400/30 blur-3xl"
                            />
                            <h2 className="font-display text-3xl font-bold tracking-tight text-balance sm:text-4xl">
                                Pronto para reservar o seu espaço?
                            </h2>
                            <p className="mx-auto mt-3 max-w-xl text-indigo-100">
                                Crie sua conta gratuita e comece a reservar em menos de um minuto.
                            </p>
                            <div className="mt-8 flex flex-wrap justify-center gap-3">
                                <a
                                    href={href('register')}
                                    className="inline-flex h-12 items-center rounded-xl bg-white px-7 font-semibold text-indigo-700 shadow-lg transition hover:bg-indigo-50"
                                >
                                    Criar conta grátis
                                </a>
                                <a
                                    href={href('login')}
                                    className="inline-flex h-12 items-center rounded-xl border border-white/30 px-7 font-semibold text-white transition hover:bg-white/10"
                                >
                                    Já tenho conta
                                </a>
                            </div>
                        </div>
                    </Container>
                </section>
            )}
        </ComponentBody>
    )
}
