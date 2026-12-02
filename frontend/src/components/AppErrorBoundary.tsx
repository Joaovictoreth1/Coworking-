import { Component, type ReactNode } from 'react'

export default class AppErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
    state = { failed: false }

    static getDerivedStateFromError() {
        return { failed: true }
    }

    render() {
        if (!this.state.failed) return this.props.children

        return (
            <main className="mx-auto max-w-lg space-y-4 px-6 py-16">
                <div role="alert">
                    <h1 className="font-display text-2xl font-bold">Não foi possível carregar a aplicação.</h1>
                    <p className="mt-2 text-slate-600">Recarregue a página para tentar novamente.</p>
                </div>
                <button type="button" className="rounded-md bg-indigo-600 px-4 py-2 font-medium text-white"
                    onClick={() => window.location.reload()}>
                    Recarregar página
                </button>
            </main>
        )
    }
}
