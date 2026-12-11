import { KeyRound, Mail, ShieldCheck, User as UserIcon } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useAuth } from '../auth/context'
import { Alert } from '../components/admin/FormControls'
import ComponentBody from '../components/ComponentBody'
import Container from '../components/Container'
import Field from '../components/Field'
import { ApiError, authApi, tokenStorage } from '../lib/api'
import { primaryButton } from '../lib/ui'

export default function Profile() {
    const { user } = useAuth()

    const [current, setCurrent] = useState('')
    const [password, setPassword] = useState('')
    const [confirmation, setConfirmation] = useState('')
    const [errors, setErrors] = useState<Record<string, string[]>>({})
    const [message, setMessage] = useState('')
    const [success, setSuccess] = useState('')
    const [submitting, setSubmitting] = useState(false)

    if (!user) return null

    async function handleSubmit(e: FormEvent) {
        e.preventDefault()
        setErrors({})
        setMessage('')
        setSuccess('')

        const token = tokenStorage.get()
        if (!token) {
            setMessage('Sua sessão expirou. Entre novamente.')
            return
        }

        setSubmitting(true)
        try {
            const res = await authApi.changePassword(token, {
                current_password: current,
                password,
                password_confirmation: confirmation,
            })
            setSuccess(res.message)
            setCurrent('')
            setPassword('')
            setConfirmation('')
        } catch (err) {
            if (err instanceof ApiError) {
                setErrors(err.errors)
                if (Object.keys(err.errors).length === 0) setMessage(err.message)
            } else {
                setMessage('Erro inesperado.')
            }
        } finally {
            setSubmitting(false)
        }
    }

    const initial = user.name.trim().charAt(0).toUpperCase()

    return (
        <ComponentBody bare>
            <section className="border-b border-slate-200 bg-gradient-to-br from-indigo-950 via-indigo-800 to-violet-700 text-white">
                <Container className="py-12 sm:py-16">
                    <div className="flex items-center gap-5">
                        <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-white/15 font-display text-3xl font-bold ring-1 ring-white/25">
                            {initial}
                        </span>
                        <div className="min-w-0">
                            <h1 className="truncate font-display text-3xl font-bold tracking-tight sm:text-4xl">
                                {user.name}
                            </h1>
                            <p className="mt-1 truncate text-indigo-100">{user.email}</p>
                        </div>
                    </div>
                </Container>
            </section>

            <Container className="py-10 sm:py-14">
                <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
                    <div className="rounded-2xl border border-slate-200 bg-white p-6">
                        <h2 className="font-display text-xl font-semibold text-slate-900">Sua conta</h2>
                        <dl className="mt-5 space-y-4 text-sm">
                            <div className="flex items-start gap-3">
                                <UserIcon className="mt-0.5 h-5 w-5 text-slate-400" />
                                <div>
                                    <dt className="text-slate-500">Nome</dt>
                                    <dd className="font-medium text-slate-900">{user.name}</dd>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <Mail className="mt-0.5 h-5 w-5 text-slate-400" />
                                <div>
                                    <dt className="text-slate-500">E-mail</dt>
                                    <dd className="font-medium break-all text-slate-900">{user.email}</dd>
                                </div>
                            </div>
                            <div className="flex items-start gap-3">
                                <ShieldCheck className="mt-0.5 h-5 w-5 text-slate-400" />
                                <div>
                                    <dt className="text-slate-500">Perfil de acesso</dt>
                                    <dd className="font-medium text-slate-900">
                                        {user.is_admin ? 'Administrador' : 'Cliente'}
                                    </dd>
                                </div>
                            </div>
                        </dl>
                    </div>

                    <form
                        onSubmit={handleSubmit}
                        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6"
                    >
                        <div className="flex items-center gap-3">
                            <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                                <KeyRound className="h-5 w-5" />
                            </span>
                            <div>
                                <h2 className="font-display text-xl font-semibold text-slate-900">
                                    Alterar senha
                                </h2>
                                <p className="text-sm text-slate-600">
                                    Ao trocar, os outros dispositivos conectados são desconectados.
                                </p>
                            </div>
                        </div>

                        {success && <Alert type="success">{success}</Alert>}
                        {message && <Alert type="error">{message}</Alert>}

                        <Field
                            label="Senha atual"
                            type="password"
                            autoComplete="current-password"
                            value={current}
                            onChange={setCurrent}
                            error={errors.current_password?.[0]}
                            required
                        />
                        <Field
                            label="Nova senha"
                            type="password"
                            autoComplete="new-password"
                            hint="Mínimo de 8 caracteres e diferente da senha atual."
                            value={password}
                            onChange={setPassword}
                            error={errors.password?.[0]}
                            required
                        />
                        <Field
                            label="Confirmar nova senha"
                            type="password"
                            autoComplete="new-password"
                            value={confirmation}
                            onChange={setConfirmation}
                            required
                        />

                        <button type="submit" disabled={submitting} className={primaryButton}>
                            {submitting ? 'Salvando…' : 'Salvar nova senha'}
                        </button>
                    </form>
                </div>
            </Container>
        </ComponentBody>
    )
}
