import { expect, test } from '@playwright/test'

test('loads compact catalog photos locally without external requests', async ({ page, baseURL }) => {
    const externalRequests: string[] = []
    const origin = new URL(baseURL!).origin
    await page.route('**/*', (route) => {
        const url = route.request().url()
        if (new URL(url).origin === origin) return route.continue()
        externalRequests.push(url)
        return route.abort()
    })
    await page.goto('./catalogo-compacto.html')
    const firstCard = page.locator('#list .card').first()
    await expect(firstCard.locator('.photo')).toHaveAttribute('data-state', 'loaded')
    await firstCard.getByRole('button', { name: /Ver detalhes/ }).click()
    await expect(page.getByRole('dialog').locator('.photo')).toHaveAttribute('data-state', 'loaded')
    expect(externalRequests).toEqual([])
})
