// @vitest-environment jsdom

import { describe, expect, it } from 'vitest'
import html from '../../index.html?raw'

describe('Vite web entry', () => {
    it('loads the React entry point and provides its mount element', () => {
        const document = new DOMParser().parseFromString(html, 'text/html')

        expect(document.querySelector('#root')).not.toBeNull()
        expect(document.querySelector('script[type="module"][src="/src/main.tsx"]')).not.toBeNull()
    })
})
