// Configuração central do site: navbar e footer leem daqui.
<<<<<<< HEAD
export const APP_NAME = 'Coworking'
=======
export const APP_NAME = 'Coworking Brasil'
>>>>>>> ee7001f0e46c50720fa13a23acb25d6867f6b6d9

export interface NavLink {
    label: string
    href: string
    description?: string
}

export const NAV_LINKS: NavLink[] = [
<<<<<<< HEAD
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
=======
    { label: 'Explorar espaços', href: '#/' },
    { label: 'Minhas reservas', href: '#/minhas-reservas' },
    { label: 'Meus favoritos', href: '#/favoritos' },
]

export const NAV_DROPDOWN: { label: string; items: NavLink[] } = {
    label: 'Conta',
    items: [
        { label: 'Entrar', href: '#/login', description: 'Acesse suas reservas e favoritos' },
        { label: 'Criar conta', href: '#/cadastro', description: 'Cadastre-se gratuitamente em segundos' },
        { label: 'Gerenciar locais', href: '#/admin/locais', description: 'Cadastre ou edite seus espaços' },
>>>>>>> ee7001f0e46c50720fa13a23acb25d6867f6b6d9
    ],
}
