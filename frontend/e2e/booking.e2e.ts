import { expect, test, type Page } from '@playwright/test'

const venue = 'Sala de reunião Bela Vista'

async function signIn(page: Page, email: string) {
    await page.getByLabel('E-mail').fill(email)
    await page.getByLabel('Senha', { exact: true }).fill('12345678')
    await page.getByRole('button', { name: 'Entrar', exact: true }).click()
}

function futureWeekday() {
    const day = new Date()
    day.setUTCDate(day.getUTCDate() + 14)
    while ([0, 6].includes(day.getUTCDay())) day.setUTCDate(day.getUTCDate() + 1)
    return day.toISOString().slice(0, 10)
}

test('resumes a selected slot after login, confirms it and cancels it', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: 'Encontre o espaço ideal para produzir melhor' })).toBeVisible()
    await page.getByRole('combobox', { name: 'Cidade', exact: true }).selectOption('São Paulo')
    await page.getByLabel('Capacidade mínima').fill('8')
    await page.getByRole('search', { name: 'Buscar espaços de coworking' }).getByRole('searchbox').fill(venue)
    await expect(page.getByText('1 local na busca', { exact: true })).toBeVisible()
    await page.getByRole('link', { name: new RegExp(venue) }).click()
    await expect(page.getByRole('heading', { name: venue, exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Ver agenda' }).click()

    const date = futureWeekday()
    const start = '10:00'
    const end = '11:00'
    await page.getByLabel('Data', { exact: true }).fill(date)
    await page.getByText('Ver horários livres e ocupados', { exact: true }).click()
    await page.getByRole('button', { name: /10:00–11:00.*Livre/ }).click()
    await page.getByRole('button', { name: 'Entrar para Reservar' }).click()
    await expect(page).toHaveURL(/#\/login\?/)
    await signIn(page, 'bruno@teste.com')
    await expect(page.getByLabel('Data', { exact: true })).toHaveValue(date)
    await expect(page.getByLabel('Entrada', { exact: true })).toHaveValue(start)
    await expect(page.getByLabel('Saída', { exact: true })).toHaveValue(end)
    await expect(page.getByText('Total estimado:', { exact: true }).locator('..')).toContainText(/R\$\s*25,00/)
    const created = page.waitForResponse(response =>
        /\/api\/spaces\/\d+\/bookings$/.test(response.url()) && response.request().method() === 'POST')
    await page.getByRole('button', { name: 'Confirmar Reserva' }).click()
    expect((await created).status()).toBe(201)

    await expect(page.getByRole('heading', { name: 'Minhas Reservas' })).toBeVisible()
    const booking = page.getByRole('article').filter({ has: page.getByRole('heading', { name: venue, exact: true }) })
        .filter({ has: page.getByText('Confirmada', { exact: true }) })
        .filter({ hasText: '10:00 às 11:00' })
    await booking.getByRole('button', { name: 'Comprovante' }).click()
    await expect(page.getByRole('dialog')).toContainText('10:00 às 11:00')
    await page.keyboard.press('Escape')
    await booking.getByRole('button', { name: 'Cancelar', exact: true }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Confirmar Cancelamento' }).click()
    await expect(page.getByText('Reserva cancelada com sucesso.', { exact: true })).toBeVisible()
    await expect(booking).toHaveCount(0)

    await page.getByRole('button', { name: 'Canceladas', exact: true }).click()
    await expect(page.getByRole('article').filter({ hasText: venue }).filter({ hasText: '10:00 às 11:00' }).first())
        .toContainText('Cancelada')
})

test('renders API-backed dashboard metrics for an administrator', async ({ page }) => {
    await page.goto('/#/login')
    await signIn(page, 'admin@teste.com')
    await expect(page.getByRole('heading', { name: 'Encontre o espaço ideal para produzir melhor' })).toBeVisible()
    await page.getByRole('button', { name: 'Menu do usuário' }).click()
    const response = page.waitForResponse(result => result.url().endsWith('/api/admin/metrics'))
    await page.getByRole('link', { name: 'Dashboard Admin' }).click()
    await expect(page.getByRole('heading', { name: 'Dashboard Administrativo' })).toBeVisible()
    const metrics = await response
    expect(metrics.ok()).toBe(true)
    const totals = await metrics.json()
    expect(totals.active_reservations).toBeGreaterThan(0)
    await expect(page.getByText('Reservas ativas', { exact: true }).locator('..')).toContainText(String(totals.active_reservations))
    await expect(page.getByText('Taxa de Ocupação Hoje', { exact: true }).locator('..')).toContainText(`${totals.occupancy_rate}%`)
})
