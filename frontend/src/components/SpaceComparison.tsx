import { useRef } from 'react'
import { href } from '../lib/route'
import { comparisonFacts, comparisonLimit } from '../lib/spaceComparison'
import type { Space } from '../lib/spaces'

export default function SpaceComparison({ spaces, onToggle }: { spaces: Space[]; onToggle: (space: Space) => void }) {
    const heading = useRef<HTMLHeadingElement>(null)
    return (
        <section className="catalog-comparison" aria-labelledby="comparison-heading">
            <p className="catalog-kicker">02 / Comparar</p>
            <h2 id="comparison-heading" ref={heading} tabIndex={-1} className="catalog-results-title">Compare espaços</h2>
            <p>Use os botões nos resultados para comparar até {comparisonLimit} locais. A seleção dura enquanto você estiver nesta página.</p>
            <p role="status" className="comparison-count">{spaces.length} de {comparisonLimit} espaços selecionados</p>
            {spaces.length > 0 && (
                <ul className="comparison-grid" aria-label="Espaços selecionados">
                    {spaces.map((space) => (
                        <li key={space.id}>
                            <h3><a href={href('space-detail', space.id)}>{space.name}</a></h3>
                            <dl>
                                {comparisonFacts(space).map(([label, value]) => (
                                    <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                                ))}
                            </dl>
                            <button type="button" className="comparison-button" onClick={() => {
                                heading.current?.focus()
                                onToggle(space)
                            }} aria-label={`Remover ${space.name} da comparação`}>Remover</button>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    )
}
