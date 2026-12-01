import { lazy, Suspense, useMemo, useSyncExternalStore } from 'react'
import { mapLocations } from '../lib/mapLocations'
import type { Space } from '../lib/spaces'

const LeafletMap = lazy(() => import('./LeafletMap'))
const offlineMessage = 'O mapa precisa de internet para carregar. Você ainda pode consultar os endereços na lista.'

function subscribe(callback: () => void) {
    window.addEventListener('online', callback)
    window.addEventListener('offline', callback)
    return () => {
        window.removeEventListener('online', callback)
        window.removeEventListener('offline', callback)
    }
}

export default function SpaceMap({ spaces, mini = false }: { spaces: Space[]; mini?: boolean }) {
    const connected = useSyncExternalStore(subscribe, () => navigator.onLine)
    const locations = useMemo(() => mapLocations(spaces), [spaces])
    const unavailable = spaces.length - locations.length
    return (
        <div className="space-y-2">
            {unavailable > 0 && !mini && (
                <p className="text-sm text-slate-600">
                    {unavailable} {unavailable === 1 ? 'local sem coordenadas não aparece' : 'locais sem coordenadas não aparecem'} no mapa.
                </p>
            )}
            {!locations.length ? (
                <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
                    {mini ? 'Coordenadas não informadas.' : 'Nenhum resultado tem coordenadas para exibir no mapa.'}
                </p>
            ) : !connected ? (
                <p role="status" className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">{offlineMessage}</p>
            ) : (
                <Suspense fallback={<p role="status" className="p-4 text-sm text-slate-600">Carregando mapa…</p>}>
                    <LeafletMap locations={locations} mini={mini} offlineMessage={offlineMessage} />
                </Suspense>
            )}
        </div>
    )
}
