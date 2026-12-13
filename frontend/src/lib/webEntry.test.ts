// @vitest-environment jsdom

import { describe, expect, it } from 'vitest'
import html from '../../index.html?raw'
import { getLegacyCatalogUrl } from './legacyCatalog'

describe('Vite web entry', () => {
    it('loads the React entry point and provides its mount element', () => {
        const document = new DOMParser().parseFromString(html, 'text/html')

        expect(document.querySelector('#root')).not.toBeNull()
        expect(document.querySelector('script[type="module"][src="/src/main.tsx"]')).not.toBeNull()
    })

    it('sends old space links to the original catalog with filters intact', () => {
        const url = new URL('https://example.com/Coworking-/index.html?ref=share#q=wework&espaco=wework-sao-paulo')

        expect(getLegacyCatalogUrl(url)?.href).toBe(
            'https://example.com/Coworking-/catalogo-compacto.html?ref=share#q=wework&espaco=wework-sao-paulo',
        )
    })

    it('links to the HTML catalog from the no-JavaScript message at the configured base path', () => {
        const document = new DOMParser().parseFromString(html, 'text/html')

        expect(document.querySelector('body noscript a')?.getAttribute('href')).toBe('%BASE_URL%catalogo.html')
    })

    it.each(['', '#espaco=', '#q=wework', '#/locais/12', '#/?q=wework&espaco=other'])(
        'leaves the React entry alone for %s',
        (hash) => expect(getLegacyCatalogUrl(new URL('https://example.com/' + hash))).toBeUndefined(),
    )
})
