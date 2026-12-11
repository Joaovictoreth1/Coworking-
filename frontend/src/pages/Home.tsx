import { CalendarCheck, Clock, Search, ShieldCheck, Sparkles, Wifi } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../auth/context'
import { Alert } from '../components/admin/FormControls'
import ComponentBody from '../components/ComponentBody'
import Container from '../components/Container'
import { ChevronLeftIcon, ChevronRightIcon } from '../components/icons'
import SpaceCard from '../components/SpaceCard'
import SpaceFilters from '../components/SpaceFilters'
import { ApiError } from '../lib/api'
import { useFavoriteToggle } from '../lib/favorites'
import { href } from '../lib/route'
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

export default function Home() {
    const { user } = useAuth()

    const [items, setItems] = useState<Space[]>([])
    const [meta, setMeta] = useState<Paginated<Space>['meta'] | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [search, setSearch] = useState('')
    const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS)
    // O que de fato foi enviado à API (busca e preços esperam o usuário parar de digitar)
    const [applied, setApplied] = useState({ q: '', ...EMPTY_FILTERS })
    const [page, setPage] = useState(1)

    useEffect(() => {
        const next = { q: search.trim(), ...filters }
        const same = (Object.keys(next) as (keyof typeof next)[]).every((k) => next[k] === applied[k])
        if (same) return

        const typing =
            next.q !== applied.q ||
            next.minPrice !== applied.minPrice ||
            next.maxPrice !== applied.maxPrice
        const timer = setTimeout(
            () => {
                setApplied(next)
                setPage(1)
                setLoading(true)
            },
            typing ? 350 : 0,
        )
        return () => clearTimeout(timer)
    }, [search, filters, applied])

    useEffect(() => {
        let cancelled = false
        publicSpacesApi
            .list({
                page,
                q: applied.q,
                priceType: applied.priceType,
                minPrice: applied.minPrice,
                maxPrice: applied.maxPrice,
                sort: applied.sort,
            })
            .then((res) => {
                if (cancelled) return
                setItems(res.data)
                setMeta(res.meta)
                setError('')
            })
            .catch((err) => {
                if (cancelled) return
                setError(err instanceof ApiError ? err.message : 'Não foi possível carregar os locais.')
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [page, applied, user?.id])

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
