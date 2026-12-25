import { expect, test } from '@playwright/test'
import { mockPrices } from './helpers'
test.beforeEach(async ({ page }) => mockPrices(page))

test('first visit shows real-source prices with an accessible price table', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Din energi, i balans.' })).toBeVisible()
  await expect(page.getByText('Verkliga spotpriser', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Visa som tabell' }).click()
  await expect(page.getByRole('table')).toBeVisible()
  await expect(page.getByRole('row')).toHaveCount(193)
  await page.getByRole('button', { name: 'Imorgon', exact: true }).click()
  await expect(page.getByText('Negativt', { exact: true }).first()).toBeVisible()
  await expect(page.getByRole('table')).toContainText('2026-12-26')
})

test('saves preferences, changes units and survives reload', async ({ page }) => {
  await page.goto('./#/installningar')
  await page.getByLabel('Anläggningens namn').fill('Villan vid sjön')
  await page.getByLabel('Ort', { exact: true }).fill('Umeå')
  await page.getByRole('combobox', { name: 'Elområde', exact: true }).selectOption('SE1')
  await page.getByRole('combobox', { name: 'Färgtema', exact: true }).selectOption('dark')
  await page.getByRole('combobox', { name: 'Prisenhet', exact: true }).selectOption('sek')
  await page.getByRole('button', { name: 'Spara inställningar' }).click()
  await expect(page.getByRole('status')).toContainText('sparats på den här enheten')
  await page.reload()
  await expect(page.getByLabel('Ort', { exact: true })).toHaveValue('Umeå')
  await expect(page.getByRole('combobox', { name: 'Elområde', exact: true })).toHaveValue('SE1')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.goto('./')
  await expect(page.getByText('kr/kWh', { exact: true }).first()).toBeVisible()
})

test('all main views can be reached through responsive navigation', async ({ page, isMobile }) => {
  await page.goto('./')
  const views = [
    'Elpriser',
    'Batteri',
    'Solprognos',
    'Historik',
    'Ekonomi',
    'Energilogg',
    'Inställningar',
  ]
  for (const name of views) {
    if (isMobile) {
      await page.getByRole('button', { name: 'Mer', exact: true }).click()
      await page.getByRole('dialog').getByRole('link', { name, exact: true }).click()
    } else {
      const primary = ['Elpriser', 'Batteri', 'Historik'].includes(name)
      if (
        !primary &&
        !(await page
          .locator('.more-navigation')
          .evaluate((node) => (node as HTMLDetailsElement).open))
      )
        await page.getByText('Fler sidor', { exact: true }).click()
      await page
        .getByRole('navigation', { name: primary ? 'Huvudnavigation' : 'Fler sidor', exact: true })
        .getByRole('link', { name, exact: true })
        .click()
    }
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      new RegExp(name === 'Energilogg' ? 'Historik' : name),
    )
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true)
  }
})

test('manifest, icons and worker use the spotkoll base path', async ({ page, request }) => {
  await page.goto('./')
  const manifestUrl = await page.locator('link[rel="manifest"]').getAttribute('href')
  expect(manifestUrl).toContain('/spotkoll/')
  const manifest = await (await request.get(manifestUrl!)).json()
  expect(manifest.start_url).toBe('/spotkoll/')
  expect(manifest.scope).toBe('/spotkoll/')
  expect(manifest.icons.some((icon: { purpose: string }) => icon.purpose === 'maskable')).toBe(true)
  for (const icon of manifest.icons) {
    const response = await request.get(new URL(icon.src, 'http://127.0.0.1:4173/spotkoll/').href)
    expect(response.ok()).toBe(true)
    expect(response.headers()['content-type']).toContain('image/png')
  }
  await page.evaluate(async () => navigator.serviceWorker.ready)
  const scope = await page.evaluate(async () => (await navigator.serviceWorker.ready).scope)
  expect(scope).toBe('http://127.0.0.1:4173/spotkoll/')
})

test('cached app shell and all routes work after an offline reload', async ({ page, context }) => {
  await page.goto('./')
  await page.evaluate(async () => navigator.serviceWorker.ready)
  await page.reload()
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
    .toBe(true)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Din energi, i balans.' })).toBeVisible()
  await expect(page.getByRole('status').filter({ hasText: 'Du är offline' })).toBeVisible()
  await page.goto('./#/installningar')
  await expect(page.getByLabel('Ort', { exact: true })).toHaveValue('Växjö')
})

test('keyboard skip link and install help work', async ({ page, browserName }) => {
  await page.goto('./')
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab')
  await expect(page.getByRole('link', { name: 'Hoppa till innehållet' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#main-content')).toBeFocused()
  await expect(page.getByRole('heading', { name: 'Din energi, i balans.' })).toBeVisible()
  await page
    .getByRole('button', { name: 'Installera appen', exact: true })
    .filter({ visible: true })
    .click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.getByText('iPhone och iPad', { exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).not.toBeVisible()
})

test('follows system theme and handles an unknown direct hash link', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await page.goto('./')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.goto('./#/finns-inte')
  await expect(page.getByRole('heading', { name: 'Sidan finns inte' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('link', { name: 'Till översikten', exact: true })).toBeVisible()
})
