import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../auth/context'
import { href } from '../lib/route'
import { APP_NAME, NAV_DROPDOWN, NAV_LINKS } from '../lib/site'
import Container from './Container'
import Dropdown from './Dropdown'
import {
    ChevronDownIcon,
    CloseIcon,
    HeartIcon,
    LoginIcon,
    LogoutIcon,
    MapPinIcon,
    MenuIcon,
    UserIcon,
    UserPlusIcon,
} from './icons'
import Logo from './Logo'

// --- Tipos e Interfaces ---
interface NavbarProps {
    onSearch?: (query: string) => void
}

interface MobileMenuProps {
    isOpen: boolean
    onClose: () => void
    onSearch?: (query: string) => void
}

// --- Estilos Base ---
const linkBase =
    'rounded px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900'
const menuItem =
    'flex w-full items-center gap-2.5 rounded px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-100 hover:text-slate-900'

function ResourcesDropdown() {
    return (
        <Dropdown
            triggerClassName={`${linkBase} flex items-center gap-1 py-2`}
            trigger={
                <>
                    {NAV_DROPDOWN.label}
                    <ChevronDownIcon className="h-4 w-4 text-slate-500" />
                </>
            }
        >
            {(close) =>
                NAV_DROPDOWN.items.map((item) => (
                    <a
                        key={item.href}
                        href={item.href}
                        onClick={close}
                        className="block rounded px-3 py-2 transition hover:bg-slate-100"
                    >
                        <span className="block text-sm font-medium text-slate-900">
                            {item.label}
                        </span>
                        {item.description && (
                            <span className="block text-xs text-slate-600">
                                {item.description}
                            </span>
                        )}
                    </a>
                ))
            }
        </Dropdown>
    )
}

function UserMenu() {
    const { user, logout } = useAuth()

    const initial = user?.name?.trim().charAt(0).toUpperCase()
    const firstName = user?.name?.split(' ')[0]

    return (
        <Dropdown
            align="right"
            label="Menu do usuário"
            triggerClassName="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-100 py-1 pl-1 pr-2.5 text-sm text-slate-800 transition hover:bg-slate-100"
            trigger={
                <>
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-indigo-500 text-xs font-semibold text-white">
                        {initial ? initial : <UserIcon className="h-4 w-4" />}
                    </span>
                    <span className="hidden max-w-28 truncate sm:inline">
                        {user ? firstName : 'Conta'}
                    </span>
                    <ChevronDownIcon className="h-4 w-4 text-slate-600" />
                </>
            }
        >
            {(close) =>
                user ? (
                    <>
                        <div className="px-3 py-2">
                            <p className="truncate text-sm font-medium text-slate-900">{user.name}</p>
                            <p className="truncate text-xs text-slate-600">{user.email}</p>
                        </div>
                        <hr className="my-1 border-slate-200" />
                        <a href={href('profile')} onClick={close} className={menuItem}>
                            <UserIcon className="h-4 w-4" />
                            Meu perfil
                        </a>
                        <a href={href('my-bookings')} onClick={close} className={menuItem}>
                            <span className="text-sm">📅</span>
                            Minhas reservas
                        </a>
                        <a href={href('favorites')} onClick={close} className={menuItem}>
                            <HeartIcon className="h-4 w-4" />
                            Meus favoritos
                        </a>
                        {user.is_admin && (
                            <a href={href('admin-dashboard')} onClick={close} className={menuItem}>
                                <span className="text-sm">📊</span>
                                Dashboard Admin
                            </a>
                        )}
                        <a href={href('spaces')} onClick={close} className={menuItem}>
                            <MapPinIcon className="h-4 w-4" />
                            {user.is_admin ? 'Gerenciar locais' : 'Meus locais'}
                        </a>
                        <button
                            type="button"
                            className={menuItem}
                            onClick={() => {
                                close()
                                logout()
                            }}
                        >
                            <LogoutIcon className="h-4 w-4" />
                            Sair
                        </button>
                    </>
                ) : (
                    <>
                        <a href={href('login')} onClick={close} className={menuItem}>
                            <LoginIcon className="h-4 w-4" />
                            Entrar
                        </a>
                        <a href={href('register')} onClick={close} className={menuItem}>
                            <UserPlusIcon className="h-4 w-4" />
                            Criar conta
                        </a>
                    </>
                )
            }
        </Dropdown>
    )
}

function MobileMenu({ isOpen, onClose }: MobileMenuProps) {
    // Acessibilidade extra: previne rolagem do body quando o menu está aberto
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden'
        } else {
            document.body.style.overflow = ''
        }
        return () => {
            document.body.style.overflow = ''
        }
    }, [isOpen])

    if (!isOpen) return null

    return (
        <div 
            id="mobile-menu" 
            className="absolute left-0 top-16 z-30 w-full border-b border-slate-200 bg-white px-4 pb-4 pt-3 shadow-lg lg:hidden"
        >
            <nav className="flex flex-col gap-1">
                {NAV_LINKS.map((link) => (
                    <a
                        key={link.href}
                        href={link.href}
                        onClick={onClose}
                        className={`${linkBase} py-3`}
                    >
                        {link.label}
                    </a>
                ))}
                            </nav>
        </div>
    )
}

// --- Componente Principal ---
export default function ComponentNavbar(_props: NavbarProps) {
    const [menuOpen, setMenuOpen] = useState(false)
    const closeMenu = useCallback(() => setMenuOpen(false), [])

    // Fecha o menu mobile se a tela for redimensionada para desktop
    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth >= 1024) { // 1024px é o breakpoint 'lg' do Tailwind
                setMenuOpen(false)
            }
        }
        window.addEventListener('resize', handleResize)
        return () => window.removeEventListener('resize', handleResize)
    }, [])

    return (
        <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl">
            <div className="border-b border-slate-200/70">
                <Container>
                    <div className="flex h-16 items-center gap-3">
                        {/* Esquerda: logo + título */}
                        <a href={href('home')} className="mr-auto flex shrink-0 items-center gap-2.5 lg:mr-0">
                            <Logo />
                            <span className="font-display text-lg font-semibold tracking-tight text-slate-900">
                                {APP_NAME}
                            </span>
                        </a>

                        {/* Meio: links, dropdown e pesquisa (desktop) */}
                        <div className="hidden flex-1 items-center justify-center gap-1 lg:flex">
                            {NAV_LINKS.map((link) => (
                                <a key={link.href} href={link.href} className={`${linkBase} py-2`}>
                                    {link.label}
                                </a>
                            ))}
                            <ResourcesDropdown />
                        </div>

                        {/* Direita: usuário + botão do menu mobile */}
                        <div className="flex items-center gap-2">
                            <UserMenu />
                            <button
                                type="button"
                                aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
                                aria-expanded={menuOpen}
                                aria-controls="mobile-menu"
                                onClick={() => setMenuOpen((o) => !o)}
                                className="grid h-9 w-9 place-items-center rounded border border-slate-200 text-slate-700 transition hover:bg-slate-100 lg:hidden"
                            >
                                {menuOpen ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
                            </button>
                        </div>
                    </div>
                </Container>
            </div>

            {/* Menu mobile (agora posicionado absolutamente logo abaixo do header) */}
            <MobileMenu isOpen={menuOpen} onClose={closeMenu} />
        </header>
    )
}
