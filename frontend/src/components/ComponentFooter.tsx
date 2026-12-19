import { href } from '../lib/route'
import { APP_NAME, NAV_DROPDOWN, NAV_LINKS, type NavLink } from '../lib/site'
import { STATIC_MODE } from '../lib/staticMode'
import Container from './Container'
import Logo from './Logo'

function FooterColumn({ title, links }: { title: string; links: NavLink[] }) {
    return (
        <nav aria-label={title}>
<<<<<<< HEAD
            <h2 className="text-sm font-semibold text-white">{title}</h2>
            <ul className="mt-3 space-y-2">
=======
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-900">{title}</h2>
            <ul className="mt-3 space-y-2.5">
>>>>>>> ee7001f0e46c50720fa13a23acb25d6867f6b6d9
                {links.map((link) => (
                    <li key={link.href}>
                        <a
                            href={link.href}
<<<<<<< HEAD
                            className="text-sm text-slate-400 transition hover:text-white"
=======
                            className="text-sm text-slate-600 transition hover:text-indigo-600"
>>>>>>> ee7001f0e46c50720fa13a23acb25d6867f6b6d9
                        >
                            {link.label}
                        </a>
                    </li>
                ))}
            </ul>
        </nav>
    )
}

export default function ComponentFooter() {
    return (
<<<<<<< HEAD
        <footer className="border-t border-slate-800 bg-slate-900">
            <Container className="py-10">
                <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
                    <div className="sm:col-span-2 lg:col-span-1">
                        <a href={href('home')} className="inline-flex items-center gap-2.5">
                            <Logo className="h-8 w-8" />
                            <span className="font-display text-lg font-semibold tracking-tight text-white">
                                {APP_NAME}
                            </span>
                        </a>
                        <p className="mt-3 max-w-xs text-sm text-slate-400">
                            Reserve coworkings, salas de reunião e espaços de trabalho por hora, dia ou mês — sem burocracia.
=======
        <footer className="mt-12 border-t border-slate-200/80 bg-white">
            <Container className="py-12">
                <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
                    <div className="sm:col-span-2 lg:col-span-1">
                        <a href={href('home')} className="inline-flex items-center gap-2.5">
                            <Logo className="h-8 w-8" />
                            <span className="font-display text-lg font-bold tracking-tight text-slate-900">
                                {APP_NAME}
                            </span>
                        </a>
                        <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-600">
                            {STATIC_MODE
                                ? 'Explore coworkings, salas de reunião e estações de trabalho em São Paulo. Consulte o site oficial de cada local para confirmar horários e valores.'
                                : 'Encontre e reserve coworkings, salas de reunião e estações de trabalho em todo o Brasil — com confirmação imediata e voucher digital.'}
>>>>>>> ee7001f0e46c50720fa13a23acb25d6867f6b6d9
                        </p>
                    </div>
                    <FooterColumn title="Navegação" links={NAV_LINKS} />
                    <FooterColumn title={NAV_DROPDOWN.label} links={NAV_DROPDOWN.items} />
                </div>
<<<<<<< HEAD
                <p className="mt-10 border-t border-slate-800 pt-6 text-sm text-slate-500">
                    © {new Date().getFullYear()} {APP_NAME}. Todos os direitos reservados.
                </p>
=======
                <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
                    <p>© {new Date().getFullYear()} {APP_NAME}. Todos os direitos reservados.</p>
                    {STATIC_MODE ? (
                        <p>Coworkings, salas privativas e espaços gratuitos em um só lugar.</p>
                    ) : (
                        <p>
                            Parte do catálogo: dados ©{' '}
                            <a href="https://www.openstreetmap.org/copyright" className="underline">
                                colaboradores do OpenStreetMap (ODbL)
                            </a>.
                        </p>
                    )}
                </div>
>>>>>>> ee7001f0e46c50720fa13a23acb25d6867f6b6d9
            </Container>
        </footer>
    )
}
