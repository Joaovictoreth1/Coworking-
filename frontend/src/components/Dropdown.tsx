import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

interface DropdownProps {
    trigger: ReactNode
    triggerClassName?: string
    label?: string
    align?: 'left' | 'right'
    children: (close: () => void) => ReactNode
}

export default function Dropdown({
    trigger,
    triggerClassName = '',
    label,
    align = 'left',
    children,
}: DropdownProps) {
    const [open, setOpen] = useState(false)
    const ref = useRef<HTMLDivElement>(null)
    const triggerRef = useRef<HTMLButtonElement>(null)
    const menuId = useId()

    // Fecha ao clicar fora ou apertar Esc
    useEffect(() => {
        if (!open) return
        const onPointer = (e: PointerEvent) => {
            if (!ref.current?.contains(e.target as Node)) setOpen(false)
        }
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                const focusInside = ref.current?.contains(document.activeElement)
                setOpen(false)
                if (focusInside) triggerRef.current?.focus()
            }
        }
        document.addEventListener('pointerdown', onPointer)
        document.addEventListener('keydown', onKey)
        return () => {
            document.removeEventListener('pointerdown', onPointer)
            document.removeEventListener('keydown', onKey)
        }
    }, [open])

    return (
        <div ref={ref} className="lg:relative">
            <button
                ref={triggerRef}
                type="button"
                aria-expanded={open}
                aria-controls={open ? menuId : undefined}
                aria-label={label}
                onClick={() => setOpen((o) => !o)}
                className={triggerClassName}
            >
                {trigger}
            </button>
            {open && (
                <div
                    id={menuId}
                    className={`absolute z-50 mt-2 w-60 max-w-[calc(100%-2rem)] rounded-md border border-slate-200 bg-white p-1.5 motion-safe:animate-pop lg:max-w-none ${
                        align === 'right' ? 'right-4 lg:right-0' : 'left-4 lg:left-0'
                    }`}
                >
                    {children(() => setOpen(false))}
                </div>
            )}
        </div>
    )
}
