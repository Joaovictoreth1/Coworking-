import { useId } from 'react'
import { catalogSorts, emptyCatalogFilters, type CatalogFilters, type catalogOptions } from '../lib/catalogDiscovery'
import { PRICE_TYPES } from '../lib/spaces'
import { inputClass } from '../lib/ui'

// --- Tipos e Interfaces ---
interface PriceInputProps {
    label: string
    value: string
    onChange: (value: string) => void
    disabled?: boolean
}

interface SpaceFiltersProps {
    value: CatalogFilters
    options: ReturnType<typeof catalogOptions>
    onChange: (next: CatalogFilters) => void
    onClear: () => void
}

// --- Componentes Menores ---
function PriceInput({ label, value, onChange, disabled = false }: PriceInputProps) {
    const id = useId()

    // Extraído para melhorar a leitura do JSX
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        // Remove tudo que não for dígito, ponto ou vírgula
        const sanitizedValue = e.target.value.replace(/[^\d.,]/g, '')
        onChange(sanitizedValue)
    }

    return (
        <div className="w-32">
            <label htmlFor={id} className="mb-1 block text-xs font-medium text-slate-600">
                {label}
            </label>
            <div className="relative">
                <span 
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-500"
                    aria-hidden="true" // Oculto para leitores de tela para evitar redundância
                >
                    R$
                </span>
                <input
                    id={id}
                    type="text"
                    inputMode="decimal"
                    value={value}
                    disabled={disabled}
                    placeholder="0,00"
                    onChange={handleChange}
                    className={`h-10 w-full pl-9 text-sm ${inputClass(disabled)}`}
                />
            </div>
        </div>
    )
}

// --- Componente Principal ---
export default function SpaceFilters({ value, options, onChange, onClear }: SpaceFiltersProps) {
    const sortId = useId()
    
    const isFree = value.priceType === 'free'
    const unit = PRICE_TYPES.find((t) => t.value === value.priceType)?.unit ?? ''
    
    const setFilter = <K extends keyof CatalogFilters>(key: K, newValue: CatalogFilters[K]) => {
        onChange({ ...value, [key]: newValue })
    }

    return (
        <section
            aria-labelledby="filters-heading"
            className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-5"
        >
            {/* Título invisível para leitores de tela melhorar a semântica da <section> */}
            <h2 id="filters-heading" className="sr-only">Filtros de busca</h2>
            <div className="mb-4 grid gap-3 border-b border-slate-100 pb-4 sm:grid-cols-3">
                {([['city', 'Cidade'], ['brand', 'Rede / marca'], ['type', 'Tipo de espaço'], ['amenity', 'Comodidade']] as const).map(([key, label]) => (
                    <label key={key} className="min-w-0 text-xs font-medium text-slate-700">
                        {label}
                        <select value={value[key]} onChange={(event) => setFilter(key, event.target.value)}
                            className={`mt-1 h-10 w-full px-3 text-sm ${inputClass(false)}`}>
                            <option value="">Todos</option>
                            {value[key] && !options[key].includes(value[key]) && <option>{value[key]}</option>}
                            {options[key].map((option) => <option key={option}>{option}</option>)}
                        </select>
                    </label>
                ))}
                <label className="text-xs font-medium text-slate-700">
                    Capacidade mínima
                    <input type="number" min="1" max="100000" value={value.capacity}
                        onChange={(event) => setFilter('capacity', event.target.value)}
                        className={`mt-1 h-10 w-full px-3 text-sm ${inputClass(false)}`} />
                </label>
                <label className="text-xs font-medium text-slate-700">
                    Dia de locação (horário cadastrado)
                    <select value={value.weekday} onChange={(event) => setFilter('weekday', event.target.value)}
                        className={`mt-1 h-10 w-full px-3 text-sm ${inputClass(false)}`}>
                        <option value="">Qualquer dia</option>
                        {['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'].map((day, index) =>
                            <option key={day} value={index}>{day}</option>)}
                    </select>
                </label>
                <div className="flex flex-wrap gap-x-5 gap-y-2 sm:col-span-3">
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                        <input type="checkbox" checked={value.hours} onChange={(event) => setFilter('hours', event.target.checked)} />
                        Com horário informado
                    </label>
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                        <input type="checkbox" checked={value.favorites} onChange={(event) => setFilter('favorites', event.target.checked)} />
                        Favoritos
                    </label>
                </div>
            </div>

            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
                
                {/* Bloco: Tipo de Cobrança */}
                <div>
                    <p className="mb-1.5 text-xs font-medium text-slate-600">
                        Como você quer pagar
                    </p>
                    <div role="group" aria-label="Tipo de cobrança" className="flex flex-wrap gap-2">
                        {PRICE_TYPES.map((type) => {
                            const isActive = value.priceType === type.value
                            
                            // Lógica de classes extraída para limpeza visual
                            const buttonClasses = isActive
                                ? 'border-indigo-500 bg-indigo-50 text-indigo-800'
                                : 'border-slate-200 text-slate-700 hover:bg-slate-100'

                            return (
                                <button
                                    key={type.value || 'all'}
                                    type="button"
                                    aria-pressed={isActive}
                                    onClick={() => setFilter('priceType', type.value)}
                                    className={`h-10 rounded-md border px-4 text-sm font-medium transition ${buttonClasses}`}
                                >
                                    {type.label}
                                </button>
                            )
                        })}
                    </div>
                </div>

                {/* Bloco: Valores e Ordenação */}
                <div className="flex flex-wrap items-end gap-3">
                    {isFree ? (
                        <p className="pb-2.5 text-sm text-slate-600">
                            Mostrando apenas espaços de entrada livre.
                        </p>
                    ) : (
                        <>
                            <PriceInput
                                label={`Preço mínimo${unit ? ` (${unit})` : ''}`}
                                value={value.minPrice}
                                onChange={(v) => setFilter('minPrice', v)}
                            />
                            <PriceInput
                                label={`Preço máximo${unit ? ` (${unit})` : ''}`}
                                value={value.maxPrice}
                                onChange={(v) => setFilter('maxPrice', v)}
                            />
                        </>
                    )}

                    <div className="w-44">
                        <label htmlFor={sortId} className="mb-1 block text-xs font-medium text-slate-600">
                            Ordenar por
                        </label>
                        <select
                            id={sortId}
                            value={value.sort}
                            onChange={(e) => setFilter('sort', e.target.value as CatalogFilters['sort'])}
                            className={`h-10 w-full px-3 text-sm ${inputClass(false)}`}
                        >
                            {catalogSorts.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    {(Object.keys(value) as (keyof CatalogFilters)[]).some((key) => value[key] !== emptyCatalogFilters[key]) && (
                        <button
                            type="button"
                            onClick={onClear}
                            className="h-10 px-1 text-sm font-medium text-indigo-600 transition hover:text-indigo-700 hover:underline"
                        >
                            Limpar filtros
                        </button>
                    )}
                </div>
            </div>
        </section>
    )
}
