import type { Page } from '@playwright/test'
import { rawDay, TEST_NOW } from '../fixtures/prices'
export async function mockPrices(page: Page) {
  await page.clock.setFixedTime(TEST_NOW)
  await page.route('https://api.open-meteo.com/v1/forecast**', async (route) => {
    const start = Date.parse('2026-12-24T00:00:00Z') / 1000
    await route.fulfill({
      json: {
        hourly: {
          time: Array.from({ length: 240 }, (_, i) => start + i * 3600),
          global_tilted_irradiance: Array.from({ length: 240 }, (_, i) =>
            i % 24 >= 8 && i % 24 < 15 ? 300 : 0,
          ),
        },
      },
      headers: { 'Access-Control-Allow-Origin': '*' },
    })
  })
  await page.route('https://www.elprisetjustnu.se/api/v1/prices/**', async (route) => {
    const match = /prices\/(\d{4})\/(\d{2}-\d{2})_(SE[1-4])\.json/.exec(route.request().url())
    if (!match) {
      await route.fulfill({ status: 404 })
      return
    }
    const date = `${match[1]}-${match[2]}`
    const values = match[3] === 'SE1' ? [-0.2, 0, 0.1, 0.2] : [-0.1, 0, 0.3, 0.8]
    await route.fulfill({
      json: rawDay(date, date < '2025-10-01' ? 60 : 15, values),
      headers: { 'Access-Control-Allow-Origin': '*' },
    })
  })
  await page.route('**/spotkoll/data/prices/*.json', (route) => route.fulfill({ status: 404 }))
}
