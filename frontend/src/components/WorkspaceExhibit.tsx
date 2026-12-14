import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react'

export default function WorkspaceExhibit({ fallback }: { fallback: ReactNode }) {
    const [view, setView] = useState<'photo' | 'loading' | 'room' | 'unavailable'>('photo')
    const [scene, setScene] = useState<ComponentType | null>(null)
    const [reduced, setReduced] = useState(false)
    const revision = useRef(0)
    const exhibit = useRef<HTMLDivElement>(null)

    useEffect(() => {
        const media = window.matchMedia?.('(prefers-reduced-motion: reduce)')
        if (!media) return
        const requests = revision
        function update() {
            setReduced(Boolean(media?.matches))
            if (media?.matches) {
                requests.current++
                if (exhibit.current?.contains(document.activeElement)) exhibit.current.focus()
                setView('photo')
            }
        }
        update()
        media.addEventListener?.('change', update)
        return () => {
            requests.current++
            media.removeEventListener?.('change', update)
        }
    }, [])

    async function toggle() {
        if (view === 'room' || view === 'loading') {
            revision.current++
            setView('photo')
            return
        }
        if (!window.CSS?.supports('transform-style', 'preserve-3d')) {
            setView('unavailable')
            return
        }
        if (scene) {
            setView('room')
            return
        }
        const request = ++revision.current
        setView('loading')
        try {
            const { default: Room } = await import('./WorkspaceRoom')
            if (request !== revision.current) return
            setScene(() => Room)
            setView('room')
        } catch {
            if (request === revision.current) setView('unavailable')
        }
    }

    const Room = scene
    const active = view === 'room' && Room
    return (
        <div ref={exhibit} tabIndex={-1} className="workspace-exhibit">
            <div className="workspace-controls">
                <span>01 / {active ? 'Sala conceitual' : 'Fotografia de referência'}</span>
                {(!reduced || active) && <button type="button" aria-pressed={Boolean(active)} onClick={toggle}>
                    {view === 'loading' ? 'Cancelar carregamento' : 'Modelo 3D'}
                </button>}
                <span role="status" className="sr-only">
                    {view === 'loading' ? 'Carregando modelo.' : view === 'unavailable' ? 'Modelo indisponível. Fotografia mantida.' : active ? 'Modelo 3D aberto.' : ''}
                </span>
            </div>
            <div className="workspace-frame">{active ? <Room /> : fallback}</div>
        </div>
    )
}
