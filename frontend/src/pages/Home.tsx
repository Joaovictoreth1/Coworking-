<<<<<<< HEAD
import { CalendarCheck, Clock, Search, ShieldCheck, Sparkles, Wifi } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../auth/context'
import { Alert } from '../components/admin/FormControls'
import ComponentBody from '../components/ComponentBody'
import Container from '../components/Container'
import { ChevronLeftIcon, ChevronRightIcon } from '../components/icons'
=======
import { useEffect, useRef } from 'react'
import { useAuth } from '../auth/context'
import { Alert } from '../components/admin/FormControls'
import ComponentBody from '../components/ComponentBody'
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon, SearchIcon } from '../components/icons'
import { SpaceCardSkeleton } from '../components/Skeleton'
>>>>>>> ee7001f0e46c50720fa13a23acb25d6867f6b6d9
import SpaceCard from '../components/SpaceCard'
import SpaceFilters from '../components/SpaceFilters'
import SpaceMap from '../components/SpaceMap'
import { useSpaceSearch } from '../hooks/useSpaceSearch'
import { href } from '../lib/route'
<<<<<<< HEAD
import {
    EMPTY_FILTERS,
    PRICE_TYPES,
    hasPriceFilter,
    publicSpacesApi,
    type FilterState,
    type Paginated,
    type Space,
} from '../lib/spaces'
import { secondaryButton } from '../lib/ui'

const STEPS = [
    {
        icon: Search,
        title: 'Encontre',
        text: 'Busque por nome ou bairro e filtre pelo orçamento: por hora, diária, mensal ou grátis.',
    },
    {
        icon: CalendarCheck,
        title: 'Reserve',
        text: 'Escolha o dia e o horário. A disponibilidade é checada na hora, sem conflito de agenda.',
    },
    {
        icon: Sparkles,
        title: 'Trabalhe',
        text: 'Chegue, apresente seu voucher digital e use o espaço. Simples assim.',
    },
]

const PERKS = [
    { icon: Clock, title: 'Flexível', text: 'Reserve por uma hora, um dia ou o mês inteiro.' },
    { icon: Wifi, title: 'Tudo incluso', text: 'Wi-Fi, salas de reunião, café e muito mais.' },
    { icon: ShieldCheck, title: 'Reserva segura', text: 'Confirmação imediata e voucher digital.' },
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
=======
import { catalogHeroImage } from '../lib/spaceImages'
import { type FilterState } from '../lib/spaces'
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
>>>>>>> ee7001f0e46c50720fa13a23acb25d6867f6b6d9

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
        const list = catalogList.current
        if (!list || !('IntersectionObserver' in window) || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            return
        }

<<<<<<< HEAD
    useEffect(() => {
        scrollToHash()
        window.addEventListener('hashchange', scrollToHash)
        return () => window.removeEventListener('hashchange', scrollToHash)
    }, [])

    const applyFavorite = useCallback((id: number, favorite: boolean) => {
        setItems((list) => list.map((s) => (s.id === id ? { ...s, is_favorite: favorite } : s)))
    }, [])
    const favorites = useFavoriteToggle(applyFavorite)

    const filtersOn = hasPriceFilter(applied) || applied.q !== ''
    const clearFilters = () => setFilters((f) => ({ ...EMPTY_FILTERS, sort: f.sort }))

    function goToPage(next: number) {
        setPage(next)
        setLoading(true)
        goTo('espacos')
    }

    function pickQuick(value: FilterState['priceType']) {
        setFilters((f) => ({ ...f, priceType: value }))
        goTo('espacos')
    }

    return (
        <ComponentBody bare>
            {/* HERO */}
            <section className="relative isolate overflow-hidden bg-gradient-to-br from-indigo-950 via-indigo-800 to-violet-700 text-white">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-24 -right-24 -z-10 h-96 w-96 rounded-full bg-fuchsia-500/30 blur-3xl"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-32 -left-24 -z-10 h-96 w-96 rounded-full bg-sky-400/20 blur-3xl"
                />
                <div
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 opacity-40 [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
                    style={{
                        backgroundImage:
                            'linear-gradient(to right, rgb(255 255 255 / 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgb(255 255 255 / 0.08) 1px, transparent 1px)',
                        backgroundSize: '40px 40px',
                    }}
                />
                <Container className="py-20 sm:py-28 lg:py-32">
                    <div className="mx-auto max-w-3xl text-center">
                        <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-sm font-medium text-indigo-100 backdrop-blur">
                            <span className="h-2 w-2 rounded-full bg-emerald-400" />
                            {meta ? `${meta.total} espaços disponíveis` : 'Espaços de trabalho para reservar'}
                        </span>
                        <h1 className="mt-6 font-display text-4xl font-bold tracking-tight text-balance sm:text-6xl">
                            O espaço certo para{' '}
                            <span className="bg-gradient-to-r from-sky-300 to-fuchsia-300 bg-clip-text text-transparent">
                                trabalhar do seu jeito
                            </span>
                        </h1>
                        <p className="mx-auto mt-5 max-w-2xl text-lg text-pretty text-indigo-100/90">
                            {user
                                ? `Olá, ${user.name.split(' ')[0]}! Encontre e reserve coworkings, salas de reunião e muito mais.`
                                : 'Coworkings, salas de reunião e centros culturais para reservar por hora, dia ou mês — ou de graça.'}
                        </p>

                        <form
                            role="search"
                            onSubmit={(e) => {
                                e.preventDefault()
                                goTo('espacos')
                            }}
                            className="mx-auto mt-9 flex max-w-2xl items-center gap-2 rounded-2xl bg-white p-2 shadow-2xl shadow-indigo-950/40 ring-1 ring-white/20"
                        >
                            <Search className="ml-3 h-5 w-5 shrink-0 text-slate-400" />
                            <input
                                type="search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Busque por nome, bairro ou cidade"
                                aria-label="Buscar locais"
                                className="h-12 min-w-0 flex-1 bg-transparent px-1 text-base text-slate-900 outline-none placeholder:text-slate-400"
                            />
                            <button
                                type="submit"
                                className="h-12 shrink-0 cursor-pointer rounded-xl bg-indigo-600 px-6 font-semibold text-white transition hover:bg-indigo-500 active:scale-[0.98]"
                            >
                                Buscar
                            </button>
                        </form>

                        <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-sm">
                            <span className="text-indigo-200">Popular:</span>
                            {PRICE_TYPES.filter((t) => t.value !== '').map((t) => (
                                <button
                                    key={t.value}
                                    type="button"
                                    onClick={() => pickQuick(t.value)}
                                    className="cursor-pointer rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 font-medium text-white backdrop-blur transition hover:bg-white/20"
                                >
                                    {t.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </Container>
            </section>

            {/* VANTAGENS */}
            <section className="border-b border-slate-200 bg-white">
                <Container className="grid gap-6 py-8 sm:grid-cols-3">
                    {PERKS.map(({ icon: Icon, title, text }) => (
                        <div key={title} className="flex items-start gap-4">
                            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                                <Icon className="h-5 w-5" />
                            </span>
                            <div>
                                <p className="font-display font-semibold text-slate-900">{title}</p>
                                <p className="text-sm text-slate-600">{text}</p>
                            </div>
                        </div>
                    ))}
                </Container>
            </section>

            {/* ESPAÇOS */}
            <section id="espacos" className="scroll-mt-20 py-14 sm:py-20">
                <Container>
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <p className="text-sm font-semibold tracking-wide text-indigo-600 uppercase">
                                Espaços
                            </p>
                            <h2 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                                Encontre o espaço ideal
                            </h2>
                            <p className="mt-2 text-slate-600">
                                {meta
                                    ? `${meta.total} ${meta.total === 1 ? 'local' : 'locais'}${filtersOn ? ' encontrados' : ' disponíveis'}`
                                    : 'Carregando locais…'}
                            </p>
                        </div>
                        {user && (
                            <div className="flex flex-wrap gap-3">
                                <a href={href('favorites')} className={secondaryButton}>
                                    Meus favoritos
                                </a>
                                <a
                                    href={href('spaces')}
                                    className="inline-flex h-11 cursor-pointer items-center justify-center rounded-xl bg-indigo-600 px-5 font-medium text-white transition hover:bg-indigo-500"
                                >
                                    {user.is_admin ? 'Gerenciar locais' : 'Meus locais'}
                                </a>
                            </div>
                        )}
=======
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

            <section aria-labelledby="spaces-results-heading" className="mt-6">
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
>>>>>>> ee7001f0e46c50720fa13a23acb25d6867f6b6d9
                    </div>

                    <div className="mt-6">
                        <SpaceFilters value={filters} onChange={setFilters} onClear={clearFilters} />
                    </div>

                    <div className="mt-8">
                        {favorites.error && (
                            <div className="mb-4">
                                <Alert type="error" onClose={favorites.clearError}>
                                    {favorites.error}
                                </Alert>
                            </div>
                        )}
                        {error ? (
                            <Alert type="error">{error}</Alert>
                        ) : loading && items.length === 0 ? (
                            <ul
                                className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                                aria-busy="true"
                            >
                                {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                                    <li
                                        key={i}
                                        className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white"
                                    />
                                ))}
                            </ul>
                        ) : items.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                                <p className="font-display text-xl font-semibold text-slate-900">
                                    {filtersOn ? 'Nenhum local encontrado' : 'Ainda não há locais disponíveis'}
                                </p>
                                <p className="mt-2 text-slate-600">
                                    {filtersOn
                                        ? 'Tente outro termo ou ajuste a faixa de preço.'
                                        : 'Volte em breve — novos espaços chegam por aqui.'}
                                </p>
                                {filtersOn && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            clearFilters()
                                            setSearch('')
                                        }}
                                        className={`${secondaryButton} mt-5`}
                                    >
                                        Limpar filtros
                                    </button>
                                )}
                            </div>
                        ) : (
                            <ul
                                className={`grid gap-6 transition-opacity sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${
                                    loading ? 'opacity-60' : ''
                                }`}
                            >
                                {items.map((space) => (
                                    <li key={space.id} className="flex">
                                        <SpaceCard space={space} onToggleFavorite={favorites.toggle} />
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    {meta && meta.last_page > 1 && !error && (
                        <nav
                            aria-label="Paginação"
                            className="mt-10 flex items-center justify-between gap-3 text-sm text-slate-600"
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
                </Container>
            </section>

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
            {!user && (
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
