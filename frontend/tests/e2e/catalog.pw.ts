import { expect, test } from '@playwright/test'
import axe from 'axe-core'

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
    await area.getByRole('button', { name: 'Mesa' }).press('Enter')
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
    await page.evaluate(() => {
        const els = [...document.querySelectorAll<HTMLElement>('main, main *')].filter((element) => element instanceof HTMLElement)
        const sizes = els.map((element) => parseFloat(getComputedStyle(element).fontSize))
        els.forEach((element, index) => { element.style.fontSize = sizes[index] * 2 + 'px' })
    })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
})
