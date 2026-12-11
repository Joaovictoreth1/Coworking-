// Configuração central do site: navbar e footer leem daqui.
export const APP_NAME = 'Coworking'

export interface NavLink {
    label: string
    href: string
    description?: string
}

export const NAV_LINKS: NavLink[] = [
    { label: 'Início', href: '#/' },
    { label: 'Espaços', href: '#/#espacos' },
    { label: 'Como funciona', href: '#/#como-funciona' },
]

export const NAV_DROPDOWN: { label: string; items: NavLink[] } = {
    label: 'Minha conta',
    items: [
        { label: 'Minhas reservas', href: '#/minhas-reservas', description: 'Acompanhe seus agendamentos' },
        { label: 'Favoritos', href: '#/favoritos', description: 'Espaços que você salvou' },
        { label: 'Anunciar espaço', href: '#/adm/locais', description: 'Gerencie seus locais' },
    ],
}
