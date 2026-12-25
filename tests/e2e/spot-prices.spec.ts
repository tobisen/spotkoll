import { expect, test } from '@playwright/test'
import { mockPrices } from './helpers'
import { fixtureSnapshot, rawDay, TEST_NOW } from '../fixtures/prices'
test.beforeEach(async ({ page }) => mockPrices(page))

test('today follows Swedish midnight and a manually selected date stays fixed', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-12-25T22:59:30Z') })
  await page.goto('./#/elpriser')
  const date = page.getByLabel('Välj datum')
  await page.getByRole('button', { name: 'Idag', exact: true }).click()
  await expect(date).toHaveValue('2026-12-25')
  await expect(page.getByRole('row')).toHaveCount(97)
  await page.clock.fastForward(60_000)
  await expect(date).toHaveValue('2026-12-26')
  await expect(page.getByRole('button', { name: 'Idag', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  await date.fill('2025-03-30')
  await expect(page.getByRole('row')).toHaveCount(24)
  await page.clock.fastForward(24 * 60 * 60_000)
  await expect(date).toHaveValue('2025-03-30')
  await expect(page.getByRole('row')).toHaveCount(24)
})

test('historical date, hour lengths, sorting and price units work together', async ({ page }) => {
  await page.goto('./#/elpriser')
  await expect(page.getByRole('row')).toHaveCount(97)
  await page.getByLabel('Välj datum').fill('2025-03-30')
  await expect(page.getByRole('row')).toHaveCount(24)
  await expect(page.getByRole('table')).toContainText('60 min')
  await page.getByRole('button', { name: /^Pris \(/ }).click()
  await expect(page.getByRole('columnheader', { name: /^Pris \(/ })).toHaveAttribute(
    'aria-sort',
    'ascending',
  )
  await page.getByText('Jämför billigare och dyrare perioder', { exact: true }).click()
  await page.getByRole('combobox', { name: 'Periodlängd' }).selectOption('4')
  await expect(
    page.getByRole('heading', { name: /Billigaste prisperioderna · 4 timmar/ }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Kr/kWh', exact: true }).click()
  await expect(page.getByRole('columnheader', { name: /^Pris \(/ })).toContainText('kr/kWh')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
test('changing area fetches the new area and never reuses the old area prices', async ({
  page,
}) => {
  await page.goto('./#/elpriser')
  await expect(page.getByRole('row')).toHaveCount(97)
  await page.getByRole('combobox', { name: 'Elområde' }).selectOption('SE1')
  await expect(page.getByRole('heading', { level: 2 }).first()).toContainText('SE1')
  await expect(page.getByRole('table')).toContainText('−20')
  await page.reload()
  await expect(page.getByRole('combobox', { name: 'Elområde' })).toHaveValue('SE1')
  await expect(page.getByRole('table')).toContainText('−20')
})
test('missing tomorrow, missing all prices and partial days are explicit', async ({ page }) => {
  await page.route('https://www.elprisetjustnu.se/api/v1/prices/**', (route) =>
    route.fulfill({ status: 404, headers: { 'Access-Control-Allow-Origin': '*' } }),
  )
  await page.goto('./')
  await page.getByRole('button', { name: 'Imorgon', exact: true }).click()
  await expect(page.getByText('Morgondagens priser är ännu inte publicerade.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Inga priser att visa' })).toBeVisible()
  await expect(page.getByText('Spotpris i exemplet', { exact: true })).toHaveCount(0)
  await page.unroute('https://www.elprisetjustnu.se/api/v1/prices/**')
  await page.route('https://www.elprisetjustnu.se/api/v1/prices/**', (route) =>
    route.fulfill({
      json: rawDay('2026-12-25').slice(1),
      headers: { 'Access-Control-Allow-Origin': '*' },
    }),
  )
  await page.goto('./#/elpriser')
  await page.clock.setFixedTime(TEST_NOW + 16 * 60_000)
  await page.getByRole('button', { name: 'Uppdatera data', exact: true }).click()
  await expect(page.getByText(/Delvis saknade priser:/)).toBeVisible()
})
test('manual refresh and automatic 15-minute refresh make new requests', async ({ page }) => {
  let requests = 0
  page.on('request', (request) => {
    if (request.url().includes('elprisetjustnu.se/api')) requests++
  })
  await page.clock.install({ time: TEST_NOW })
  await page.goto('./')
  await page.getByText('Ändra visning av elpriser', { exact: true }).click()
  await expect(page.getByRole('button', { name: 'Uppdatera data', exact: true })).toBeEnabled()
  expect(requests).toBe(2)
  await page.clock.fastForward(11_000)
  await page.getByRole('button', { name: 'Uppdatera data', exact: true }).click()
  await expect.poll(() => requests).toBe(4)
  await expect(page.getByRole('button', { name: 'Uppdatera data', exact: true })).toBeEnabled()
  // The clock checks cache age every 30 seconds; let the first check after 15 minutes run.
  await page.clock.fastForward(15 * 60_000 + 30_000)
  await expect.poll(() => requests).toBe(6)
})
test('static JSON fallback preserves the original update time', async ({ page }) => {
  await page.route('https://www.elprisetjustnu.se/api/v1/prices/**', (route) =>
    route.abort('failed'),
  )
  await page.route('**/spotkoll/data/prices/*.json', async (route) => {
    const match = /(\d{4}-\d{2}-\d{2})_(SE[1-4])\.json/.exec(route.request().url())!
    await route.fulfill({ json: fixtureSnapshot(match[1], match[2] as 'SE4') })
  })
  await page.goto('./')
  await expect(page.getByText(/Elpriset just nu · publicerad prisfil/).first()).toBeVisible()
  await expect(page.getByText(/13:09 GMT\+1/).first()).toBeVisible()
})
test('offline without cache and network failures have no invented replacement prices', async ({
  page,
  context,
}) => {
  await page.goto('./#/installningar')
  await page.evaluate(async () => navigator.serviceWorker.ready)
  await page.reload()
  await page.evaluate(
    async () =>
      new Promise<void>((resolve) => {
        const r = indexedDB.open('spotkoll')
        r.onsuccess = () => {
          const db = r.result
          const tx = db.transaction(['spotPrices', 'priceDays'], 'readwrite')
          tx.objectStore('spotPrices').clear()
          tx.objectStore('priceDays').clear()
          tx.oncomplete = () => {
            db.close()
            resolve()
          }
        }
      }),
  )
  await context.setOffline(true)
  await page.goto('./')
  await expect(page.getByText(/Ingen internetanslutning/).first()).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Inga priser att visa' })).toBeVisible()
})
test('both days and a cached offline reload retain exact date labels', async ({
  page,
  context,
}) => {
  await page.goto('./')
  await page.getByText('Ändra visning av elpriser', { exact: true }).click()
  await expect(page.getByRole('button', { name: 'Uppdatera data', exact: true })).toBeEnabled()
  await page.getByRole('button', { name: 'Båda', exact: true }).click()
  await page.getByRole('button', { name: 'Visa som tabell' }).click()
  await expect(page.getByRole('row')).toHaveCount(193)
  await page.evaluate(async () => navigator.serviceWorker.ready)
  await page.reload()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText(/sparat på enheten/).first()).toBeVisible()
  await page.getByRole('button', { name: 'Visa som tabell' }).click()
  await expect(page.getByRole('table')).toContainText('2026-12-25')
})

test('pauses background updates and refreshes stale prices on return', async ({ page }) => {
  let requests = 0
  page.on('request', (request) => {
    if (request.url().includes('elprisetjustnu.se/api')) requests++
  })
  await page.clock.install({ time: TEST_NOW })
  await page.goto('./')
  await page.getByText('Ändra visning av elpriser', { exact: true }).click()
  await expect(page.getByRole('button', { name: 'Uppdatera data', exact: true })).toBeEnabled()
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.clock.fastForward(16 * 60_000)
  expect(requests).toBe(2)
  await expect(page.getByText('Behöver uppdateras · äldre än 15 min').first()).toBeVisible()
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect.poll(() => requests).toBe(4)
})
