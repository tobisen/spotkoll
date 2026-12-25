import { expect, test } from '@playwright/test'
import { mockPrices } from './helpers'

test('shows the forecast and reuses locally saved data offline', async ({ page, context }) => {
  await mockPrices(page)
  await page.goto('./')
  const summary = page.getByRole('region', { name: 'Solproduktion – prognos' })
  await expect(summary).toContainText('Idag')
  await expect(summary).toContainText('Imorgon')
  await expect(summary).toContainText('19,9')
  await page.getByRole('link', { name: 'Se solprognosen för sju dagar' }).click()
  await expect(page.getByRole('heading', { name: 'Solprognos', exact: true })).toBeVisible()
  await expect(page.getByText('Mest solel väntas omkring')).toBeVisible()
  await expect(page.getByText('Där uppgifter saknas antas')).toBeVisible()
  await page.evaluate(async () => navigator.serviceWorker.ready)
  await page.reload()
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText(/sparad på enheten/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Timme för timme', exact: false })).toBeVisible()
})
