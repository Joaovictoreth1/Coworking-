import { lazy, Suspense, useEffect, useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAuth } from './auth/context'
import ComponentBody from './components/ComponentBody'
import { ToastContainer } from './components/Toast'
import { href, navigate, useRoute, useRouteId, type Route } from './lib/route'
import { STATIC_MODE, STATIC_NOTICE } from './lib/staticMode'
import { primaryButton } from './lib/ui'
import { bookingIntentQuery, readBookingIntent } from './lib/bookingIntent'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import AccessDenied from './pages/AccessDenied'

// Caminho crítico (Home/Login/Register) entra no bundle inicial.
// As demais rotas são carregadas sob demanda (code-splitting), aliviando o
// primeiro carregamento — sobretudo os painéis admin, que são grandes.
const SpaceDetail = lazy(() => import('./pages/SpaceDetail'))
const Favorites = lazy(() => import('./pages/Favorites'))
const MyBookings = lazy(() => import('./pages/MyBookings'))
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'))
const SpacesList = lazy(() => import('./pages/admin/SpacesList'))
const SpaceForm = lazy(() => import('./pages/admin/SpaceForm'))

const ADMIN_ROUTES: Route[] = ['spaces', 'space-new', 'space-edit', 'admin-dashboard']

const ROUTE_TITLES: Record<Route, string> = {
    home: 'Coworking Brasil · Encontre e reserve espaços de trabalho',
    login: 'Entrar · Coworking Brasil',
    register: 'Criar conta · Coworking Brasil',
    'space-detail': 'Detalhes do espaço · Coworking Brasil',
    favorites: 'Meus favoritos · Coworking Brasil',
    'my-bookings': 'Minhas reservas · Coworking Brasil',
    'admin-dashboard': 'Painel administrativo · Coworking Brasil',
    spaces: 'Gerenciar locais · Coworking Brasil',
    'space-new': 'Novo espaço · Coworking Brasil',
    'space-edit': 'Editar espaço · Coworking Brasil',
    'not-found': 'Página não encontrada · Coworking Brasil',
}

function FullScreenLoader({ label }: { label: string }) {
    return (
        <main
            className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-600"
            aria-busy="true"
        >
            <div className="flex items-center gap-3">
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                <span>{label}</span>
            </div>
        </main>
    )
}

function AppContent() {
    const { user, loading } = useAuth()
    const route = useRoute()
    const routeId = useRouteId()

    const isAuthRoute = route === 'login' || route === 'register'
    const isAdminRoute = ADMIN_ROUTES.includes(route)
    const isPrivateRoute = isAdminRoute || route === 'favorites' || route === 'my-bookings'

    useEffect(() => {
        document.title = ROUTE_TITLES[route] ?? ROUTE_TITLES.home
    }, [route])

    useEffect(() => {
        if (loading || STATIC_MODE) return
        // Logou/cadastrou? Sai das telas de autenticação e cai na home ou painel.
        if (user && isAuthRoute) {
            const intent = readBookingIntent(window.location.hash)
            if (intent) navigate('space-detail', intent.spaceId, bookingIntentQuery(intent))
            else navigate('home')
        }
        // Rotas protegidas exigem login
        if (!user && isPrivateRoute) navigate('login')
        // Rotas exclusivas de admin bloqueiam usuários comuns
        if (user && !user.is_admin && route === 'admin-dashboard') navigate('home')
    }, [user, loading, isAuthRoute, isPrivateRoute, route])

    if (STATIC_MODE && (isAuthRoute || isPrivateRoute)) {
        return (
            <ComponentBody>
                <section className="mx-auto max-w-xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
                    <h1 className="font-display text-2xl font-bold text-slate-900">Catálogo de coworkings</h1>
                    <p>{STATIC_NOTICE}</p>
                    <a href={href('home')} className={primaryButton}>Ver espaços</a>
                </section>
            </ComponentBody>
        )
    }

    if (loading) {
        return <FullScreenLoader label="Carregando aplicação..." />
    }

    function continueAuth(next: 'login' | 'register') {
        const intent = readBookingIntent(window.location.hash)
        navigate(next, undefined, intent ? bookingIntentQuery(intent) : '')
    }

    if (!user && route === 'login') return <Login onGoRegister={() => continueAuth('register')} />
    if (!user && route === 'register') return <Register onGoLogin={() => continueAuth('login')} />

    if (route === 'space-detail' && routeId !== null) return <SpaceDetail key={routeId} id={routeId} />

    if (route === 'favorites') return user ? <Favorites /> : null
    if (route === 'my-bookings') return user ? <MyBookings admin={user.is_admin} /> : null

    if (isAdminRoute) {
        if (!user) return null
        if (route === 'admin-dashboard') return user.is_admin ? <AdminDashboard /> : <Home />
        if (route === 'spaces') return <SpacesList />
        if (route === 'space-new') return user.is_admin ? <SpaceForm key="new" id={null} /> : <AccessDenied />
        if (route === 'space-edit' && routeId !== null) return <SpaceForm key={routeId} id={routeId} />
    }

    if (route === 'home') return <Home />

    return (
        <ComponentBody>
            <section className="mx-auto max-w-xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
                <h1 className="font-display text-2xl font-bold text-slate-900">Página não encontrada</h1>
                <p>O endereço mudou ou não está mais disponível.</p>
                <a href={href('home')} className={primaryButton}>Voltar ao catálogo</a>
            </section>
        </ComponentBody>
    )
}

export default function App() {
    const { user } = useAuth()

    return <SessionApp key={user?.id ?? 'guest'} />
}

function SessionApp() {
    const [queryClient] = useState(
        () =>
            new QueryClient({
                defaultOptions: {
                    queries: {
                        staleTime: 1000 * 60 * 2, // 2 minutos de cache
                        retry: 1,
                        refetchOnWindowFocus: false,
                    },
                },
            }),
    )

    return (
        <QueryClientProvider client={queryClient}>
            <Suspense fallback={<FullScreenLoader label="Carregando..." />}>
                <AppContent />
            </Suspense>
            <ToastContainer />
        </QueryClientProvider>
    )
}
