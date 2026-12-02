import { expect, test } from '@playwright/test'

test('the Pages build loads the React catalog at its deploy subpath without an API', async ({ page }) => {
    const apiRequests: string[] = []
    page.on('request', request => {
        if (new URL(request.url()).pathname.startsWith('/api/')) apiRequests.push(request.url())
    })

    await page.goto('http://127.0.0.1:4176/Coworking-/')
    await expect(page.getByRole('heading', { name: 'Encontre o espaço ideal para produzir melhor' })).toBeVisible()
    await expect(page.getByText('Demo estática — reservas, login e cadastro indisponíveis.')).toBeVisible()
    await expect(page.getByText(/\d+ locais no catálogo/)).toBeVisible()
    const firstCard = page.getByRole('article').first()
    const venue = await firstCard.getByRole('heading').innerText()
    await firstCard.getByRole('link').click()
    await expect(page.getByRole('heading', { name: venue, exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Ver agenda' })).toHaveCount(0)
    expect(apiRequests).toEqual([])
})

test('the copied standalone catalog opens offline from disk', async ({ context, page }) => {
    await context.setOffline(true)
    await page.goto(new URL('./.artifacts/pages/catalogo.html', import.meta.url).href)
    await expect(page.getByRole('heading', { name: 'Encontre um espaço para o seu dia de trabalho' })).toBeVisible()
    await page.getByRole('link', { name: 'Explorar catálogo', exact: true }).click()
    await expect(page).toHaveURL(/catalogo\.html#\/catalogo/)
    const firstCard = page.getByRole('article').first()
    const link = firstCard.getByRole('heading').getByRole('link')
    const venue = await link.innerText()
    await link.click()
    await expect(page.getByRole('heading', { name: venue, exact: true, level: 1 })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Fontes e créditos', exact: true })).toBeVisible()
})
