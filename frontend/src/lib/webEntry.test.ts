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

    it('does not link the no-JavaScript message to catalogs that also need JavaScript', () => {
        const document = new DOMParser().parseFromString(html, 'text/html')

        expect(document.querySelector('body noscript')).not.toBeNull()
        expect(document.querySelector('body noscript a')).toBeNull()
    })

    it.each(['', '#espaco=', '#q=wework', '#/locais/12', '#/?q=wework&espaco=other'])(
        'leaves the React entry alone for %s',
        (hash) => expect(getLegacyCatalogUrl(new URL('https://example.com/' + hash))).toBeUndefined(),
    )
})
