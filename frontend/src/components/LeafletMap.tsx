import { useEffect, useRef, useState } from 'react'
import { divIcon, latLngBounds, map, marker, tileLayer, type Layer } from 'leaflet'
import { MarkerClusterGroup } from 'leaflet.markercluster'
import 'leaflet/dist/leaflet.css'
import 'leaflet.markercluster/dist/MarkerCluster.Default.css'
import { href } from '../lib/route'
import type { mapLocations } from '../lib/mapLocations'

type Location = ReturnType<typeof mapLocations>[number]
const point = divIcon({
    className: '',
    html: '<span class="block size-5 rounded-full border-2 border-white bg-indigo-700 shadow-md"></span>',
    iconSize: [20, 20],
})

export default function LeafletMap({ locations, mini, offlineMessage }: {
    locations: Location[]
    mini: boolean
    offlineMessage: string
}) {
    const root = useRef<HTMLDivElement>(null)
    const [tilesUnavailable, setTilesUnavailable] = useState(false)

    useEffect(() => {
        if (!root.current) return
        const leaflet = map(root.current, { scrollWheelZoom: false, attributionControl: true })
        leaflet.attributionControl.setPrefix(false)
        const tiles = tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        }).addTo(leaflet)
        let loaded = false
        tiles.on('tileload', () => {
            loaded = true
            setTilesUnavailable(false)
        })
        tiles.on('tileerror', () => {
            if (!loaded) setTilesUnavailable(true)
        })

        const cluster = new MarkerClusterGroup({
            showCoverageOnHover: false, maxClusterRadius: 48,
            clusterLabel: (group) => `${group.getChildCount()} locais agrupados`,
        })
        for (const { space, latitude, longitude } of locations) {
            const popup = document.createElement('div')
            const title = document.createElement('strong')
            title.textContent = space.name
            const city = document.createElement('p')
            city.textContent = space.city
            popup.append(title, city)
            if (!mini) {
                const link = document.createElement('a')
                link.href = href('space', space.id)
                link.textContent = 'Ver detalhes'
                popup.append(link)
            }
            cluster.addLayer(marker([latitude, longitude], { icon: point, title: space.name }).bindPopup(popup))
        }
        leaflet.addLayer(cluster as unknown as Layer)
        const bounds = latLngBounds(locations.map(({ latitude, longitude }) => [latitude, longitude]))
        leaflet.fitBounds(bounds, { maxZoom: mini ? 15 : 13, padding: [22, 22] })
        const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => leaflet.invalidateSize()) : null
        observer?.observe(root.current)
        return () => {
            observer?.disconnect()
            leaflet.remove()
        }
    }, [locations, mini])

    return (
        <>
            <div ref={root} role="region" aria-label={mini ? 'Mapa da localização' : 'Mapa dos espaços'}
                className={`relative z-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 ${mini ? 'h-56' : 'h-[min(60vh,34rem)] min-h-72'}`} />
            {tilesUnavailable && <p role="status" className="text-sm text-slate-700">{offlineMessage}</p>}
        </>
    )
}
