import { expect, test } from '@playwright/test'
import { mockPrices } from './helpers'
test('@critical battery simulation compares household use and conditional export', async ({
  page,
}) => {
  await mockPrices(page)
  await page.goto('./#/batteri')
  await expect(page.getByRole('heading', { name: 'Batterisimulator.' })).toBeVisible()
  await expect(page.getByText('Emaldo Power Core AI 2', { exact: false }).first()).toBeVisible()
  await page.getByLabel('Aktuell laddningsnivå, %', { exact: true }).fill('5')
  await page.getByLabel('Önskad laddningsnivå, %', { exact: true }).fill('100')
  await page.getByLabel('Hushållets samtidiga effektbehov, kW').fill('2')
  await expect(page.getByLabel('Laddning från', { exact: true }).locator('option')).not.toHaveCount(
    1,
  )
  await page.getByLabel('Laddning från', { exact: true }).selectOption({ index: 1 })
  await page.getByLabel('Laddning till', { exact: true }).selectOption({ index: 16 })
  await page.getByLabel('Urladdning från', { exact: true }).selectOption({ index: 17 })
  await page.getByLabel('Urladdning till', { exact: true }).selectOption({ index: 48 })
  await expect(page.getByRole('table', { name: 'Ekonomisk jämförelse i kronor' })).toBeVisible()
  await expect(
    page.getByText(/Försäljning av nätladdad batteriel är ett villkorat scenario/),
  ).toBeVisible()
  await expect(page.getByText(/Slitagekostnad är okänd/)).toBeVisible()
  await page.getByLabel('Ladda från', { exact: true }).selectOption('solar')
  await expect(page.getByLabel('Tillgängligt solelöverskott, kW')).toBeVisible()
  await page.getByLabel('Tillgängligt solelöverskott, kW').fill('3')
  await expect(page.getByRole('table')).toBeVisible()
  await page.getByLabel('Visa laddningskurva för').selectOption('sell')
  await page.getByText('Laddningsnivå i tabell', { exact: true }).click()
  await expect(page.getByText(/Vid solelsladdning räknas den uteblivna/)).toBeVisible()
})
