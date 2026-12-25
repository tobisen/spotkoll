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
  await expect(page.getByRole('table', { name: 'Ekonomisk jämförelse i kronor' })).toBeVisible()
  await page.getByLabel('Visa kurva och uppföljning för').selectOption('sell')
  await page.getByText('Visa detaljerad dygnsuppföljning').click()
  const daily = page.getByRole('table', { name: 'Simulerade dygn · jämförelse utan batteri' })
  await expect(daily).toBeVisible()
  await expect(
    daily.getByRole('columnheader', { name: 'Ekonomisk förändring före slitage detta dygn, kr' }),
  ).toBeVisible()
  await expect(
    daily.getByRole('columnheader', { name: 'Ekonomisk förändring efter slitage detta dygn, kr' }),
  ).toBeVisible()
  await expect(page.getByText(/periodiserade ekonomiska flöden/)).toBeVisible()
  await expect(page.getByText(/Kvarvarande batterienergi har inte värderats/)).toBeVisible()
  await expect(daily.getByRole('row')).toHaveCount(3)
  await expect(daily).toContainText('48,00')
  const ledger = page.getByRole('table', { name: /Simulerade prisintervall ·/ })
  await expect(ledger.getByRole('row')).toHaveCount(97)
  await expect(ledger).toContainText('Laddar från solel')
  await expect(ledger).toContainText('Till försäljning')
  await expect(ledger).toContainText('Vilar')
  await expect(page.getByText(/Uppmätta energivärden saknas/)).toBeVisible()
  await page.getByLabel('Visa dygn', { exact: true }).selectOption('2026-12-26')
  await expect(ledger).toContainText('26 december 2026')
  await expect(ledger).not.toContainText('Laddar från solel')
  await expect(ledger.getByRole('row')).toHaveCount(97)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  )
  await page.getByText('Laddningsnivå i tabell', { exact: true }).click()
  await expect(page.getByText(/Vid solelsladdning räknas den uteblivna/)).toBeVisible()
  await page.goto('./')
  const recommendation = page.getByRole('region', { name: 'Dagens batterirekommendation' })
  await expect(recommendation.getByText(/aktuell laddningsnivå/)).toBeVisible()
  await recommendation.getByLabel('Aktuell laddningsnivå, %').fill('20')
  await recommendation.getByLabel('Uppskattad dygnsförbrukning, kWh').fill('48')
  await expect(recommendation.getByText(/Beräknad besparing för hela perioden/)).toBeVisible()
  await expect(recommendation.getByText(/Start och slut är 20,0 %/)).toBeVisible()
  await recommendation.getByText('Visa schema för kommande intervall').click()
  await expect(
    recommendation.getByRole('table', { name: 'Simulerat schema för idag och imorgon' }),
  ).toBeVisible()
  await expect(recommendation.getByRole('cell', { name: 'Ladda från elnätet' })).toBeVisible()
  await recommendation.getByText('Jämför med försäljning').click()
  await recommendation.getByLabel('Visa rekommendationsalternativ').selectOption('sell')
  await expect(
    recommendation.getByText(/Försäljning av nätladdad batteriel är ett villkorat alternativ/),
  ).toBeVisible()
})
