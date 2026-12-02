// Classes compartilhadas pelos campos de formulário (mesmo visual do componente Field).
export const inputClass = (hasError = false, extra = '') =>
    `w-full rounded-md border bg-white px-3.5 text-slate-900 outline-none transition placeholder:text-slate-600 focus:ring-2 disabled:opacity-50 ${
        hasError
            ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
            : 'border-slate-500 focus:border-indigo-700 focus:ring-indigo-700'
    } ${extra}`

export const primaryButton =
    'press-feedback inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-indigo-700 px-5 font-medium text-white transition hover:bg-indigo-800 disabled:opacity-60 cursor-pointer'

export const secondaryButton =
    'press-feedback inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-slate-500 px-5 font-medium text-slate-800 transition hover:bg-slate-100 disabled:opacity-60 cursor-pointer'
