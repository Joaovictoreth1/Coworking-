import { href } from '../lib/route'

export default function BookingNavigation({ current, admin, spaceId }: {
    current: 'agenda' | 'history' | 'dashboard'
    admin: boolean
    spaceId?: number
}) {
    const items = [
        { key: 'agenda', label: spaceId ? 'Agenda do espaço' : 'Encontrar um espaço', href: spaceId ? href('space-detail', spaceId) + '?agenda=1' : href('home') },
        { key: 'history', label: 'Minhas reservas', href: href('my-bookings') },
        ...(admin ? [{ key: 'dashboard', label: 'Painel administrativo', href: href('admin-dashboard') }] : []),
    ]
    return (
        <nav aria-label="Navegação de reservas" className="flex flex-wrap gap-2">
            {items.map((item) => item.key === current
                ? <span key={item.key} aria-current="page" className="rounded-md bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-900">{item.label}</span>
                : <a key={item.key} href={item.href} className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50">{item.label}</a>)}
        </nav>
    )
}
