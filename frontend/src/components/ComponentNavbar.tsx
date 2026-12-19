import { useState, useEffect, useCallback } from 'react'
import { useAuth } from '../auth/context'
import { href, useRoute } from '../lib/route'
import { APP_NAME } from '../lib/site'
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
    'rounded-lg px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900'
const linkActive = 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 hover:text-indigo-800'
const menuItem =
    'flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-slate-700 transition hover:bg-slate-100 hover:text-slate-900'

<<<<<<< HEAD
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
=======
// --- Hooks Customizados ---
/** Hook para adicionar debounce em um valor (útil para buscas) */
function useDebounce<T>(value: T, delay: number): T {
    const [debouncedValue, setDebouncedValue] = useState<T>(value)

    useEffect(() => {
        const timer = setTimeout(() => setDebouncedValue(value), delay)
        return () => clearTimeout(timer)
    }, [value, delay])

    return debouncedValue
}

// --- Componentes Menores ---
function SearchBar({ onSearch, className = '', placeholder = 'Pesquisar' }: SearchBarProps) {
    const [query, setQuery] = useState('')
    const debouncedQuery = useDebounce(query, 500) // Aguarda 500ms após parar de digitar

    // Dispara a busca automaticamente via debounce
    useEffect(() => {
        if (onSearch) {
            onSearch(debouncedQuery.trim())
        }
    }, [debouncedQuery, onSearch])

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        onSearch?.(query.trim())
    }

    return (
        <form role="search" onSubmit={handleSubmit} className={`relative ${className}`}>
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={placeholder}
                aria-label={placeholder}
                className="h-9 w-full rounded border border-slate-200 bg-slate-100 pl-9 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white"
            />
        </form>
>>>>>>> ee7001f0e46c50720fa13a23acb25d6867f6b6d9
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
                    <span
                        aria-hidden="true"
                        className="grid h-7 w-7 place-items-center rounded-full bg-indigo-500 text-xs font-semibold text-white"
                    >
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
                            <span className="text-sm" aria-hidden="true">📅</span>
                            Minhas reservas
                        </a>
                        <a href={href('favorites')} onClick={close} className={menuItem}>
                            <HeartIcon className="h-4 w-4" />
                            Meus favoritos
                        </a>
                        {user.is_admin && (
                            <a href={href('admin-dashboard')} onClick={close} className={menuItem}>
                                <span className="text-sm" aria-hidden="true">📊</span>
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

<<<<<<< HEAD
function MobileMenu({ isOpen, onClose }: MobileMenuProps) {
    // Acessibilidade extra: previne rolagem do body quando o menu está aberto
=======
function MobileMenu({ isOpen, onClose, onSearch }: MobileMenuProps) {
    const { user } = useAuth()
    const route = useRoute()

    // Acessibilidade extra: previne rolagem do body e fecha com Escape quando o menu está aberto
>>>>>>> ee7001f0e46c50720fa13a23acb25d6867f6b6d9
    useEffect(() => {
        if (!isOpen) {
            document.body.style.overflow = ''
            return
        }
        document.body.style.overflow = 'hidden'
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose()
        }
        document.addEventListener('keydown', onKeyDown)
        return () => {
            document.body.style.overflow = ''
            document.removeEventListener('keydown', onKeyDown)
        }
    }, [isOpen, onClose])

    if (!isOpen) return null

    return (
        <div
            id="mobile-menu"
            className="absolute left-0 top-16 z-30 w-full border-b border-slate-200 bg-white/95 px-4 pb-5 pt-3 shadow-xl backdrop-blur-md lg:hidden"
        >
<<<<<<< HEAD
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
=======
            {onSearch && <SearchBar onSearch={onSearch} className="mb-4" />}
            <nav aria-label="Navegação mobile" className="flex flex-col gap-1">
                <a
                    href={href('home')}
                    onClick={onClose}
                    aria-current={route === 'home' ? 'page' : undefined}
                    className={`${linkBase} py-3 ${route === 'home' ? linkActive : ''}`}
                >
                    Explorar espaços
                </a>
                {user ? (
                    <>
                        <a
                            href={href('my-bookings')}
                            onClick={onClose}
                            aria-current={route === 'my-bookings' ? 'page' : undefined}
                            className={`${linkBase} py-3 ${route === 'my-bookings' ? linkActive : ''}`}
                        >
                            Minhas reservas
                        </a>
                        <a
                            href={href('favorites')}
                            onClick={onClose}
                            aria-current={route === 'favorites' ? 'page' : undefined}
                            className={`${linkBase} py-3 ${route === 'favorites' ? linkActive : ''}`}
                        >
                            Meus favoritos
                        </a>
                        {user.is_admin && (
                            <a
                                href={href('admin-dashboard')}
                                onClick={onClose}
                                aria-current={route === 'admin-dashboard' ? 'page' : undefined}
                                className={`${linkBase} py-3 ${route === 'admin-dashboard' ? linkActive : ''}`}
                            >
                                Dashboard Admin
                            </a>
                        )}
                        <a
                            href={href('spaces')}
                            onClick={onClose}
                            aria-current={route === 'spaces' ? 'page' : undefined}
                            className={`${linkBase} py-3 ${route === 'spaces' ? linkActive : ''}`}
                        >
                            {user.is_admin ? 'Gerenciar locais' : 'Meus locais'}
                        </a>
                    </>
                ) : (
                    <>
                        <a
                            href={href('login')}
                            onClick={onClose}
                            aria-current={route === 'login' ? 'page' : undefined}
                            className={`${linkBase} py-3 ${route === 'login' ? linkActive : ''}`}
                        >
                            Entrar
                        </a>
                        <a
                            href={href('register')}
                            onClick={onClose}
                            aria-current={route === 'register' ? 'page' : undefined}
                            className={`${linkBase} py-3 ${route === 'register' ? linkActive : ''}`}
                        >
                            Criar conta
                        </a>
                    </>
                )}
            </nav>
>>>>>>> ee7001f0e46c50720fa13a23acb25d6867f6b6d9
        </div>
    )
}

// --- Componente Principal ---
<<<<<<< HEAD
export default function ComponentNavbar(_props: NavbarProps) {
=======
export default function ComponentNavbar({ onSearch }: NavbarProps) {
    const { user } = useAuth()
    const route = useRoute()
>>>>>>> ee7001f0e46c50720fa13a23acb25d6867f6b6d9
    const [menuOpen, setMenuOpen] = useState(false)
    const closeMenu = useCallback(() => setMenuOpen(false), [])

    // Fecha o menu mobile se a tela for redimensionada para desktop
    useEffect(() => {
        const handleResize = () => {
            if (window.innerWidth >= 1024) {
                setMenuOpen(false)
            }
        }
        window.addEventListener('resize', handleResize)
        return () => window.removeEventListener('resize', handleResize)
    }, [])

    return (
<<<<<<< HEAD
        <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl">
            <div className="border-b border-slate-200/70">
=======
        <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md">
            <div className="border-b border-slate-200/80">
>>>>>>> ee7001f0e46c50720fa13a23acb25d6867f6b6d9
                <Container>
                    <div className="flex h-16 items-center gap-3">
                        {/* Esquerda: logo + título */}
                        <a href={href('home')} className="mr-auto flex shrink-0 items-center gap-2.5 lg:mr-0">
                            <Logo />
                            <span className="font-display text-lg font-bold tracking-tight text-slate-900">
                                {APP_NAME}
                            </span>
                        </a>

                        {/* Meio: links funcionais com estado ativo (desktop) */}
                        <div className="hidden flex-1 items-center justify-center gap-1 lg:flex">
                            <nav aria-label="Navegação principal" className="flex items-center gap-1">
                                <a
                                    href={href('home')}
                                    aria-current={route === 'home' ? 'page' : undefined}
                                    className={`${linkBase} py-2 ${route === 'home' ? linkActive : ''}`}
                                >
                                    Explorar
                                </a>
<<<<<<< HEAD
                            ))}
                            <ResourcesDropdown />
=======
                                {user && (
                                    <>
                                        <a
                                            href={href('my-bookings')}
                                            aria-current={route === 'my-bookings' ? 'page' : undefined}
                                            className={`${linkBase} py-2 ${route === 'my-bookings' ? linkActive : ''}`}
                                        >
                                            Minhas reservas
                                        </a>
                                        <a
                                            href={href('favorites')}
                                            aria-current={route === 'favorites' ? 'page' : undefined}
                                            className={`${linkBase} py-2 ${route === 'favorites' ? linkActive : ''}`}
                                        >
                                            Favoritos
                                        </a>
                                        {user.is_admin && (
                                            <a
                                                href={href('admin-dashboard')}
                                                aria-current={route === 'admin-dashboard' ? 'page' : undefined}
                                                className={`${linkBase} py-2 ${route === 'admin-dashboard' ? linkActive : ''}`}
                                            >
                                                Admin
                                            </a>
                                        )}
                                    </>
                                )}
                            </nav>
                            {onSearch && <SearchBar onSearch={onSearch} className="ml-3 w-48 xl:w-64" />}
>>>>>>> ee7001f0e46c50720fa13a23acb25d6867f6b6d9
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
