import { expect, test } from '@playwright/test'
import axe from 'axe-core'

test('discovers the hero image before the React entry is available', async ({ page }) => {
    let releaseEntry!: () => void
    const entryGate = new Promise<void>((resolve) => { releaseEntry = resolve })
    await page.route('**/assets/index-*.js', async (route) => {
        await entryGate
        await route.continue()
    })
    const heroResponse = page.waitForResponse((response) =>
        /\/assets\/hero-[^/]+\.webp$/.test(new URL(response.url()).pathname) && response.ok(),
    )
    try {
        await page.goto('./', { waitUntil: 'commit' })
        const hero = await heroResponse
        const preload = page.locator('link[rel="preload"][as="image"]')
        expect(await preload.evaluate((element: HTMLLinkElement) => element.href)).toBe(hero.url())
        releaseEntry()
        const image = page.locator('.catalog-hero-photo img')
        await expect(image).toBeVisible()
        expect(await image.evaluate((element: HTMLImageElement) => element.currentSrc)).toBe(hero.url())
    } finally {
        releaseEntry()
    }
})

test('loads the room on demand and returns to the original illustration', async ({ page }) => {
    const requested: string[] = []
    page.on('request', (request) => requested.push(request.url()))
    await page.goto('./')
    const area = page.locator('.workspace-exhibit')
    const photo = area.getByRole('img')
    const toggle = area.getByRole('button', { name: 'Modelo 3D' })
    await expect(photo).toBeVisible()
    expect(requested.some((url) => url.includes('/WorkspaceRoom-'))).toBe(false)
    await toggle.press('Enter')
    await expect(area.getByRole('group', { name: 'Ângulos da sala' })).toBeVisible()
    expect(requested.some((url) => url.includes('/WorkspaceRoom-'))).toBe(true)
    await expect(photo).toHaveCount(0)
    await expect(toggle).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(area.getByRole('button', { name: 'Entrada' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(area.getByRole('button', { name: 'Mesa' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(area.getByRole('button', { name: 'Mesa' })).toHaveAttribute('aria-pressed', 'true')
    await toggle.press('Enter')
    await expect(photo).toBeVisible()
})

test('keeps the photo when the room chunk is blocked or motion is reduced', async ({ page }) => {
    await page.route('**/WorkspaceRoom-*.js', (route) => route.abort())
    await page.goto('./')
    const area = page.locator('.workspace-exhibit')
    const toggle = area.getByRole('button', { name: 'Modelo 3D' })
    await toggle.click()
    await expect(area.getByRole('status')).toContainText('Fotografia mantida')
    await expect(area.getByRole('img')).toBeVisible()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(toggle).toBeHidden()
    await expect(area.getByRole('img')).toBeVisible()
})

test('compares three results independently of search and retains details links', async ({ page }) => {
    await page.goto('./')
    const cards = page.getByRole('list', { name: 'Lista de espaços' })
    const buttons = cards.getByRole('button', { name: /^Comparar / })
    const compare = page.getByRole('region', { name: 'Compare espaços' })
    for (const index of [0, 1, 2]) await buttons.nth(index).press('Enter')
    const selected = compare.getByRole('list', { name: 'Espaços selecionados' })
    await expect(selected.getByRole('link')).toHaveCount(3)
    await expect(buttons.nth(3)).toBeDisabled()
    await page.getByRole('searchbox', { name: 'Buscar locais' }).fill('zzzzzzzzzz')
    await expect(page.getByText('Nenhum local encontrado')).toBeVisible()
    await expect(compare.getByRole('status')).toHaveText('3 de 3 espaços selecionados')
    await selected.getByRole('button', { name: /^Remover / }).first().press('Enter')
    await expect(compare.getByRole('heading', { name: 'Compare espaços' })).toBeFocused()
    await expect(selected.getByRole('link')).toHaveCount(2)
    await selected.getByRole('link').first().click()
    await expect(page).toHaveURL(/#\/locais\/\d+$/)
})

test('checks axe and text enlargement on the catalog', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 850 })
    await page.goto('./')
    await expect(page.getByRole('list', { name: 'Lista de espaços' })).toBeVisible()
    await page.evaluate(axe.source)
    const violations = await page.evaluate(async () => {
        const engine = (window as unknown as { axe: typeof axe }).axe
        const { violations } = await engine.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })
        return violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) }))
    })
    expect(violations).toEqual([])
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
    const header = page.getByRole('banner')
    const checkHeader = async () => {
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
        expect(await header.evaluate((element) => {
            const broken = []
            for (const control of element.querySelectorAll('a, button')) {
                const bounds = control.getBoundingClientRect()
                if (!bounds.width || !bounds.height) continue
                if (bounds.left < 0 || bounds.right > innerWidth) broken.push(control.outerHTML)
                const walker = document.createTreeWalker(control, NodeFilter.SHOW_TEXT)
                for (let node = walker.nextNode(); node; node = walker.nextNode()) {
                    if (!node.parentElement?.getClientRects().length) continue
                    for (const word of (node.textContent ?? '').matchAll(/\S+/g)) {
                        const range = document.createRange()
                        range.setStart(node, word.index)
                        range.setEnd(node, word.index + word[0].length)
                        const rects = range.getClientRects()
                        if (rects.length !== 1 || rects[0].left < bounds.left - 1 || rects[0].right > bounds.right + 1) {
                            broken.push(word[0])
                        }
                    }
                }
            }
            return broken
        })).toEqual([])
    }
    await checkHeader()
    await header.getByRole('button', { name: 'Abrir menu' }).click()
    await expect(header.getByRole('navigation', { name: 'Navegação mobile' })).toBeVisible()
    await checkHeader()
    await header.getByRole('button', { name: 'Fechar menu' }).click()
    await header.getByRole('button', { name: 'Menu do usuário' }).click()
    await expect(header.getByRole('link', { name: 'Entrar', exact: true })).toBeVisible()
    await checkHeader()
    await page.keyboard.press('Escape')
    await page.getByRole('list', { name: 'Lista de espaços' }).getByRole('link').first().click()
    await expect(page).toHaveURL(/#\/locais\/\d+$/)
    await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible()
    await checkHeader()
})
