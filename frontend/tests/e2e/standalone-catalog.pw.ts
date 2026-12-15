import { expect, test } from '@playwright/test'

test('keeps the standalone catalog within the viewport with whole-page text enlargement', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 850 })
    await page.goto('./catalogo.html')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
    await page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Estatísticas' }).click()
    await expect(page.getByRole('heading', { name: 'Espaços por cidade' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
})
