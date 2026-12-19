import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/context'
import { Alert } from '../components/admin/FormControls'
import { BookingWidget } from '../components/BookingWidget'
import ComponentBody from '../components/ComponentBody'
import FavoriteButton from '../components/FavoriteButton'
import {
    CheckIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    MapPinIcon,
    UserIcon,
} from '../components/icons'
import Reviews from '../components/Reviews'
import { Skeleton } from '../components/Skeleton'
import SpaceMap from '../components/SpaceMap'
import { Stars } from '../components/StarRating'
import WorkspaceImage from '../components/WorkspaceImage'
import { ApiError } from '../lib/api'
import { catalogHash, catalogQueryKey, emptyCatalogFilters, loadCatalog } from '../lib/catalogDiscovery'
import { useFavoriteToggle } from '../lib/favorites'
import { toggleLocalFavorite, useLocalFavorites } from '../lib/localFavorites'
import { mapLocations } from '../lib/mapLocations'
import { openingStatus } from '../lib/openingStatus'
import { href } from '../lib/route'
import { getSpaceGallery, getSpaceIllustration } from '../lib/spaceImages'
import { normalizeSpaceText } from '../lib/spaceSearch'
import {
    WEEKDAYS,
    amenityLabel,
    formatAddress,
    formatBRL,
    formatRating,
    priceList,
    publicSpacesApi,
    supportsBooking,
    type DaySchedule,
    type ReviewSummary,
    type Space,
} from '../lib/spaces'
import { STATIC_MODE, STATIC_NOTICE } from '../lib/staticMode'
import { secondaryButton } from '../lib/ui'
import { useToastStore } from '../store/useToastStore'

function ScheduleList({ schedule, offLabel, today, label }: { schedule: DaySchedule[]; offLabel: string; today: number; label: string }) {
    return (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <table aria-label={label} className="w-full text-sm">
            <thead className="sr-only"><tr><th scope="col">Dia</th><th scope="col">Horário</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
            {WEEKDAYS.map(({ day, label }) => {
                const entry = schedule.find((d) => d.day === day)
                const open = entry?.enabled
                const isToday = day === today
                return (
                    <tr
                        key={day}
                        className={isToday ? 'bg-indigo-50/60' : ''}
                    >
                        <th scope="row" className="px-3 py-2.5 text-left font-normal">
                            <span className={open || isToday ? 'font-medium text-slate-900' : 'text-slate-500'}>
                                {label}
                            </span>
                            {isToday && (
                                <span className="ml-2 inline-block rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                                    Hoje
                                </span>
                            )}
                        </th>
                        <td className={`px-3 py-2.5 text-right ${open ? 'font-medium text-slate-900' : 'text-slate-600'}`}>
                            {open && entry ? `${entry.from} às ${entry.to}` : offLabel}
                        </td>
                    </tr>
                )
            })}
            </tbody>
        </table>
        </div>
    )
}

export default function SpaceDetail({ id }: { id: number }) {
    const { user } = useAuth()
    const queryClient = useQueryClient()
    const queryKey = useMemo(() => catalogQueryKey(user?.id), [user?.id])
    const [space, setSpace] = useState<Space | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [reloadKey, setReloadKey] = useState(0)
    const [active, setActive] = useState(0)
    const [failedPhotos, setFailedPhotos] = useState<Set<string>>(() => new Set())
    const [lightboxOpen, setLightboxOpen] = useState(false)
    const galleryRef = useRef<HTMLDivElement>(null)
    const galleryTriggerRef = useRef<HTMLButtonElement>(null)
    const galleryCloseRef = useRef<HTMLButtonElement>(null)
    const [now, setNow] = useState(() => new Date())
    const addToast = useToastStore((s) => s.addToast)
    const localFavorites = useLocalFavorites()
    const useLocal = STATIC_MODE || !user
    const mapSpaces = useMemo(() => space ? [space] : [], [space])
    const relatedQuery = useQuery({ queryKey, queryFn: loadCatalog, staleTime: 60_000, enabled: !!space?.city })
    const related = space ? relatedQuery.data?.filter((other) => other.id !== id && normalizeSpaceText(other.city) === normalizeSpaceText(space.city)).slice(0, 3) ?? [] : []
    const status = space && openingStatus(space.opening_hours, space.timezone, now)
    const canBook = !STATIC_MODE && space !== null && supportsBooking(space)
    const location = mapLocations(mapSpaces)[0]
    const destination = location ? `${location.latitude},${location.longitude}` : space?.street ? formatAddress(space) : null

    useEffect(() => {
        const timer = window.setInterval(() => setNow(new Date()), 30_000)
        return () => window.clearInterval(timer)
    }, [])

    useEffect(() => {
        let cancelled = false
        publicSpacesApi
            .get(id)
            .then((data) => {
                if (!cancelled) {
                    setError('')
                    setSpace(data)
                    document.title = `${data.name} · Coworking Brasil`
                }
            })
            .catch((err) => {
                if (cancelled) return
                setError(
                    err instanceof ApiError && err.status === 404
                        ? 'Local não encontrado ou indisponível.'
                        : err instanceof ApiError
                          ? err.message
                          : 'Não foi possível carregar o local.',
                )
            })
            .finally(() => {
                if (!cancelled) setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [id, reloadKey])

    const applyFavorite = useCallback((spaceId: number, favorite: boolean) => {
        setSpace((s) => (s ? { ...s, is_favorite: favorite } : s))
        queryClient.setQueryData<Space[]>(queryKey, (previous) =>
            previous?.map((item) => item.id === spaceId ? { ...item, is_favorite: favorite } : item),
        )
    }, [queryClient, queryKey])
    const favorites = useFavoriteToggle(applyFavorite)

    // Mantém a nota do cabeçalho em sincronia quando a pessoa avalia ou apaga a avaliação
    const onSummaryChange = useCallback((summary: ReviewSummary) => {
        setSpace((s) => (s ? { ...s, rating_avg: summary.average, reviews_count: summary.count } : s))
    }, [])

    const photos = space ? getSpaceGallery(space) : []
    const illustration = space ? getSpaceIllustration(space) : undefined
    const currentPhoto = photos[active] ?? photos[0]
    const current = illustration && currentPhoto && failedPhotos.has(currentPhoto.src)
        ? illustration : currentPhoto
    const photoCount = photos.length

    function onPhotoError(src: string) {
        if (src !== illustration?.src) {
            setFailedPhotos((previous) => previous.has(src) ? previous : new Set(previous).add(src))
        }
    }

    const prevPhoto = useCallback(() => {
        if (photoCount < 2) return
        setActive((idx) => (idx - 1 + photoCount) % photoCount)
    }, [photoCount])

    const nextPhoto = useCallback(() => {
        if (photoCount < 2) return
        setActive((idx) => (idx + 1) % photoCount)
    }, [photoCount])

    useLayoutEffect(() => {
        if (!lightboxOpen) return
        const trigger = galleryTriggerRef.current
        galleryCloseRef.current?.focus()
        return () => {
            if (trigger?.isConnected) trigger.focus()
        }
    }, [lightboxOpen])

    useEffect(() => {
        const gallery = galleryRef.current
        if (!lightboxOpen || !gallery) return

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setLightboxOpen(false)
            else if (event.key === 'ArrowLeft') prevPhoto()
            else if (event.key === 'ArrowRight') nextPhoto()
            else if (event.key === 'Tab') {
                const buttons = gallery.querySelectorAll('button')
                const first = buttons[0]
                const last = buttons[buttons.length - 1]
                const focused = document.activeElement
                if (gallery.contains(focused) && focused !== (event.shiftKey ? first : last)) return
                const target = event.shiftKey ? last : first
                target.focus()
            } else return
            event.preventDefault()
        }

        document.addEventListener('keydown', handleKeyDown)
        return () => document.removeEventListener('keydown', handleKeyDown)
    }, [lightboxOpen, prevPhoto, nextPhoto])

    async function handleShare() {
        const url = window.location.href
        if (navigator.share && space) {
            try {
                await navigator.share({ title: space.name, url })
                return
            } catch (error) {
                if (error instanceof DOMException && error.name === 'AbortError') return
            }
        }
        try {
            await navigator.clipboard.writeText(url)
            addToast('Link do espaço copiado!', 'success')
        } catch {
            addToast('Não foi possível copiar o link.', 'error')
        }
    }

    return (
        <ComponentBody>
            <nav aria-label="Caminho de navegação" className="text-sm text-slate-700">
                <ol className="flex flex-wrap items-center gap-2">
                    <li><a href={href('home')} className="font-medium hover:underline">Todos os locais</a></li>
                    {space && (
                        <>
                            <li aria-hidden="true">/</li>
                            <li><a href={catalogHash({ search: '', filters: { ...emptyCatalogFilters, city: space.city }, page: 1, view: 'list' })} className="font-medium hover:underline">{space.city}</a></li>
                            <li aria-hidden="true">/</li>
                            <li aria-current="page" className="font-semibold text-slate-900">{space.name}</li>
                        </>
                    )}
                </ol>
            </nav>

            {loading && (
                <div
                    role="status"
                    aria-live="polite"
                    aria-label="Carregando detalhes do espaço"
                    className="mt-6 grid gap-8 lg:grid-cols-[1fr_22rem]"
                >
                    <div className="space-y-6">
                        <Skeleton className="h-9 w-2/3 rounded-lg" />
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="aspect-[16/10] w-full rounded-2xl" />
                        <Skeleton className="h-24 w-full rounded-xl" />
                    </div>
                    <Skeleton className="h-96 rounded-2xl" />
                </div>
            )}

            {error && !loading && (
                <div className="mt-6 space-y-3">
                    <Alert type="error">{error}</Alert>
                    <button
                        type="button"
                        onClick={() => {
                            setLoading(true)
                            setError('')
                            setReloadKey((k) => k + 1)
                        }}
                        className={secondaryButton}
                    >
                        Tentar novamente
                    </button>
                </div>
            )}

            {space && !loading && (
                <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_22rem]">
                    <article className="min-w-0 space-y-10">
                        <header>
                            <div className="flex flex-wrap items-start justify-between gap-4">
                                <div className="min-w-0">
                                    <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                                        {space.name}
                                    </h1>
                                    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                                        {space.rating_avg !== null ? (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    document
                                                        .getElementById('avaliacoes')
                                                        ?.scrollIntoView()
                                                }
                                                className="inline-flex items-center gap-2 text-slate-700 hover:underline cursor-pointer"
                                            >
                                                <Stars value={space.rating_avg} />
                                                <span className="font-semibold text-slate-900">
                                                    {formatRating(space.rating_avg)}
                                                </span>
                                                <span className="text-slate-500">
                                                    ({space.reviews_count}{' '}
                                                    {space.reviews_count === 1 ? 'avaliação' : 'avaliações'})
                                                </span>
                                            </button>
                                        ) : (
                                            <span className="text-slate-500">Sem avaliações ainda</span>
                                        )}
                                        {space.is_free && (
                                            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                                                Gratuito
                                            </span>
                                        )}
                                    </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={handleShare}
                                        className="inline-flex h-10 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100 cursor-pointer"
                                    >
                                        Compartilhar
                                    </button>
                                    <FavoriteButton
                                        variant="full"
                                        active={useLocal ? localFavorites.has(space.id) : space.is_favorite}
                                        onToggle={() => useLocal ? toggleLocalFavorite(space.id) : favorites.toggle(space)}
                                    />
                                </div>
                            </div>
                            {favorites.error && (
                                <div className="mt-3">
                                    <Alert type="error" onClose={favorites.clearError}>
                                        {favorites.error}
                                    </Alert>
                                </div>
                            )}
                            {space.capacity !== null && (
                                <p className="mt-1 flex items-center gap-1.5 text-slate-600">
                                    <UserIcon className="h-4 w-4 shrink-0 text-slate-400" />
                                    Até {space.capacity} {space.capacity === 1 ? 'pessoa' : 'pessoas'}
                                </p>
                            )}
                        </header>

                        {/* Galeria de fotos com navegação e lightbox */}
                        <div>
                            <div className="group relative grid aspect-video place-items-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 text-slate-500 sm:aspect-[16/10]">
                                {current ? (
                                    <button
                                        ref={galleryTriggerRef}
                                        type="button"
                                        onClick={() => setLightboxOpen(true)}
                                        aria-label="Ampliar foto em tela cheia"
                                        className="absolute inset-0 h-full w-full cursor-zoom-in focus-visible:outline-offset-[-4px]"
                                    >
                                        <WorkspaceImage
                                            image={current}
                                            sizes="(min-width: 1024px) 800px, 100vw"
                                            onError={() => onPhotoError(current.src)}
                                            className="h-full w-full object-cover motion-safe:transition-[opacity,transform] motion-safe:duration-300 motion-safe:group-hover:scale-[1.01]"
                                        />
                                    </button>
                                ) : null}

                                <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-slate-950/60 to-transparent" />
                                {current?.illustrative && (
                                    <span className={`pointer-events-none absolute bottom-3 rounded-md bg-slate-950/85 px-2.5 py-1 text-xs font-medium text-white ${photoCount > 1 ? 'left-3' : 'right-3'}`}>
                                        Imagem ilustrativa
                                    </span>
                                )}

                                {photoCount > 1 && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={prevPhoto}
                                            aria-label="Foto anterior"
                                            className="absolute top-1/2 left-3 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-slate-800 shadow-md transition hover:bg-white cursor-pointer"
                                        >
                                            <ChevronLeftIcon className="h-5 w-5" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={nextPhoto}
                                            aria-label="Próxima foto"
                                            className="absolute top-1/2 right-3 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-slate-800 shadow-md transition hover:bg-white cursor-pointer"
                                        >
                                            <ChevronRightIcon className="h-5 w-5" />
                                        </button>
                                        <span role="status" aria-label={`Foto ${active + 1} de ${photoCount}`} className="pointer-events-none absolute right-3 bottom-3 rounded-full bg-slate-900/85 px-3 py-1 text-xs font-medium tabular-nums text-white">
                                            {active + 1} / {photoCount}
                                        </span>
                                    </>
                                )}
                            </div>
                            {current?.credit && (
                                <p className="mt-2 text-xs text-slate-600">
                                    Foto: <a href={current.credit.source} className="underline">{current.credit.author}</a>
                                    {' · '}<a href={current.credit.license_url} className="underline">{current.credit.license}</a>
                                </p>
                            )}
                            {photoCount > 1 && (
                                <ul
                                    aria-label="Galeria de fotos do espaço"
                                    className="mt-3 flex gap-2 overflow-x-auto pb-1"
                                >
                                    {photos.map((photo, index) => (
                                        <li key={photo.src} className="shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => setActive(index)}
                                                aria-label={`Ver foto ${index + 1}`}
                                                aria-current={photo.src === currentPhoto?.src}
                                                className={`relative block h-16 w-24 overflow-hidden rounded-lg border-2 transition cursor-pointer ${
                                                    photo.src === currentPhoto?.src
                                                        ? 'border-indigo-500 ring-2 ring-indigo-500/20'
                                                        : 'border-transparent opacity-70 hover:opacity-100'
                                                }`}
                                            >
                                                <WorkspaceImage
                                                    image={failedPhotos.has(photo.src) ? illustration ?? photo : photo}
                                                    decorative
                                                    sizes="96px"
                                                    loading="lazy"
                                                    onError={() => onPhotoError(photo.src)}
                                                    className="h-full w-full object-cover motion-safe:transition-opacity"
                                                />
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        {space.description && (
                            <section>
                                <h2 className="font-display text-xl font-semibold text-slate-900">Sobre o local</h2>
                                <p className="mt-3 whitespace-pre-line leading-relaxed text-slate-700">
                                    {space.description}
                                </p>
                            </section>
                        )}

                        {!!space.catalog_details?.types?.length && (
                            <section>
                                <h2 className="font-display text-xl font-semibold text-slate-900">Tipos de espaço</h2>
                                <ul className="mt-3 list-inside list-disc text-sm text-slate-700">
                                    {space.catalog_details.types.map(type => <li key={type}>{type}</li>)}
                                </ul>
                            </section>
                        )}

                        {space.amenities.length > 0 && (
                            <section>
                                <h2 className="font-display text-xl font-semibold text-slate-900">Comodidades</h2>
                                <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                                    {space.amenities.map((a) => (
                                        <li
                                            key={a}
                                            className="flex items-center gap-2.5 rounded-xl border border-slate-100 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700"
                                        >
                                            <CheckIcon className="h-4 w-4 shrink-0 text-indigo-600" />
                                            {amenityLabel(a)}
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        )}

                        <section className="space-y-3">
                            <h2 className="font-display text-xl font-semibold text-slate-900">Endereço</h2>
                            <p className="flex items-start gap-1.5 text-slate-700">
                                <MapPinIcon className="mt-1 h-4 w-4 shrink-0 text-indigo-700" />
                                <span>
                                    {formatAddress(space)}
                                    {space.complement ? ` · ${space.complement}` : ''}
                                    {space.zip_code ? ` · CEP ${space.zip_code}` : ''}
                                </span>
                            </p>
                            {destination && (
                                <a className={secondaryButton} href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`}>
                                    Como chegar
                                </a>
                            )}
                            <SpaceMap spaces={mapSpaces} mini />
                        </section>

                        <div className="grid gap-8 md:grid-cols-2">
                            <section>
                                <h2 className="font-display text-xl font-semibold text-slate-900">
                                    Horário de funcionamento
                                </h2>
                                <div className="mt-4">
                                    {status?.open == null ? (
                                        <p className="text-sm text-slate-600">Consulte o site oficial.</p>
                                    ) : (
                                        <>
                                            <p role="status" className={`mb-2 text-sm font-semibold ${status.open ? 'text-emerald-800' : 'text-slate-700'}`}>
                                                {status.open ? 'Aberto agora' : 'Fechado agora'}
                                            </p>
                                            <ScheduleList schedule={space.opening_hours} today={status.day} offLabel="Fechado" label="Horário de funcionamento" />
                                        </>
                                    )}
                                </div>
                            </section>
                            {canBook && (
                                <section>
                                    <h2 className="font-display text-xl font-semibold text-slate-900">
                                        Disponível para locação
                                    </h2>
                                    <div className="mt-4">
                                        <ScheduleList schedule={space.availability} today={status?.day ?? -1} offLabel="Indisponível" label="Disponibilidade para locação" />
                                    </div>
                                </section>
                            )}
                        </div>

                        {related.length > 0 && (
                            <section>
                                <h2 className="font-display text-xl font-semibold text-slate-900">Mais espaços em {space.city}</h2>
                                <ul className="mt-3 grid gap-2 sm:grid-cols-3">
                                    {related.map((other) => (
                                        <li key={other.id}>
                                            <a className="block h-full rounded-xl border border-slate-200 p-3 text-sm font-semibold text-indigo-800 hover:bg-indigo-50" href={href('space', other.id)}>
                                                {other.name}
                                            </a>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        )}
                        {!STATIC_MODE && (
                            <Reviews
                                spaceId={space.id}
                                ownerId={space.owner_id}
                                onSummaryChange={onSummaryChange}
                            />
                        )}
                    </article>

                    {!canBook ? (
                        <aside className="self-start space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
                            <h2 className="font-display text-xl font-semibold text-slate-900">
                                {STATIC_MODE
                                    ? 'Visita e valores'
                                    : space.source_url && !space.osm_ref
                                      ? 'Reservas apenas pelo site oficial'
                                      : 'Reservas indisponíveis pela plataforma'}
                            </h2>
                            {(STATIC_MODE || space.catalog_details) && (
                                <>
                                    {STATIC_MODE && <p className="text-sm text-slate-600">{STATIC_NOTICE}</p>}
                                    {space.is_free && <p className="text-sm font-semibold text-emerald-700">Acesso gratuito</p>}
                                    {priceList(space).map((price) => (
                                        <p key={price.key} className="text-sm">A partir de {formatBRL(price.value)}{price.unit}</p>
                                    ))}
                                </>
                            )}
                            {((space.source_url && !space.osm_ref) || space.catalog_details?.instagram) && (
                                <section aria-labelledby="space-contacts" className="space-y-1">
                                    <h3 id="space-contacts" className="text-sm font-semibold text-slate-900">Contatos</h3>
                                    <ul className="space-y-1 text-sm font-semibold text-indigo-700">
                                        {space.source_url && !space.osm_ref && <li><a href={space.source_url} className="underline">Confirmar informações no site oficial</a></li>}
                                        {space.catalog_details?.instagram && <li><a href={space.catalog_details.instagram} className="underline">Instagram</a></li>}
                                    </ul>
                                </section>
                            )}
                            {space.source_url && space.osm_ref && (
                                <a href={space.source_url} className="text-sm font-semibold text-indigo-700 underline">Consultar fonte do local</a>
                            )}
                            {!!space.catalog_details?.sources.length && (
                                <details className="text-xs text-slate-600">
                                    <summary className="cursor-pointer font-medium">Fontes e datas de consulta</summary>
                                    <ul className="mt-2 space-y-2">
                                        {space.catalog_details.sources.map(source => (
                                            <li key={source.url}>
                                                <a className="underline" href={source.url}>{source.fields}</a>
                                                {' — '}{source.checked_on.split('-').reverse().join('/')}
                                            </li>
                                        ))}
                                    </ul>
                                </details>
                            )}
                            {space.osm_ref && (
                                <p className="text-xs text-slate-600">
                                    Dados ©{' '}
                                    <a href="https://www.openstreetmap.org/copyright" className="underline">
                                        colaboradores do OpenStreetMap (ODbL)
                                    </a>.
                                </p>
                            )}
                        </aside>
                    ) : <BookingWidget space={space} />}
                </div>
            )}

            {/* Lightbox de fotos em tela cheia */}
            {lightboxOpen && current && space && (
                <div
                    ref={galleryRef}
                    role="dialog"
                    aria-modal="true"
                    aria-label={`Galeria de fotos de ${space.name}`}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-xs"
                    onPointerDown={(e) => {
                        if (e.target === e.currentTarget) setLightboxOpen(false)
                    }}
                >
                    <button
                        ref={galleryCloseRef}
                        type="button"
                        onClick={() => setLightboxOpen(false)}
                        aria-label="Fechar galeria"
                        className="absolute top-4 right-4 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 cursor-pointer"
                    >
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2}
                            aria-hidden="true"
                            className="h-5 w-5"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                        </svg>
                    </button>

                    {photoCount > 1 && (
                        <button
                            type="button"
                            onClick={prevPhoto}
                            aria-label="Foto anterior"
                            className="absolute left-4 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 cursor-pointer"
                        >
                            <ChevronLeftIcon className="h-6 w-6" />
                        </button>
                    )}

                    <figure className="flex max-h-[85vh] max-w-5xl flex-col items-center gap-3">
                        <img
                            src={current.src}
                            srcSet={current.srcSet}
                            sizes={current.srcSet ? '(min-width: 1280px) 1152px, 90vw' : undefined}
                            alt={current.alt}
                            width={current.width}
                            height={current.height}
                            onError={() => onPhotoError(current.src)}
                            className="max-h-[80vh] w-auto rounded-xl object-contain shadow-2xl"
                        />
                        <figcaption className="text-xs font-medium text-slate-300">
                            {current.illustrative ? 'Imagem ilustrativa' : `${space.name} · Foto ${active + 1} de ${photoCount}`}
                        </figcaption>
                    </figure>

                    {photoCount > 1 && (
                        <button
                            type="button"
                            onClick={nextPhoto}
                            aria-label="Próxima foto"
                            className="absolute right-4 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 cursor-pointer"
                        >
                            <ChevronRightIcon className="h-6 w-6" />
                        </button>
                    )}
                </div>
            )}
        </ComponentBody>
    )
}
