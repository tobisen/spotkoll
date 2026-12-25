import { expect, test } from '@playwright/test'
import Excel from 'exceljs-next'
import { mockPrices } from './helpers'

test('imports CSV and XLSX, handles duplicates and preserves local history', async ({ page }) => {
  await mockPrices(page)
  await page.goto('./#/historik')
  await expect(page.getByRole('heading', { name: 'Historik.' })).toBeVisible()
  await page.getByLabel('Från', { exact: true }).fill('2026-12-25')
  await page.getByLabel('Till och med', { exact: true }).fill('2026-12-25')
  const file = page.getByLabel('Välj fil')
  const csv = Buffer.from('tid;köpt;sålt\n2026-12-25 01:00;1,5;0\n2026-12-25 02:00;2;1')
  await file.setInputFiles({ name: 'värden.csv', mimeType: 'text/csv', buffer: csv })
  await page.getByLabel('Batteristrategi för filen').selectOption('emaldo')
  await page.getByRole('button', { name: 'Nästa: granska' }).click()
  await expect(
    page.getByRole('table', { name: 'Förhandsgranskning av de första fem raderna' }),
  ).toBeVisible()
  await page.getByRole('button', { name: 'Importera och spara' }).click()
  await expect(page.getByText('2 intervall sparade, 0 dubbletter hoppades över.')).toBeVisible()
  await page.getByRole('button', { name: 'Importera och spara' }).click()
  await expect(page.getByText('0 intervall sparade, 2 dubbletter hoppades över.')).toBeVisible()
  await page.getByRole('button', { name: 'Hämta priser för perioden' }).click()
  await expect(page.getByText(/Priser kontrollerade för 1 dygn/)).toBeVisible()
  await page.getByText('Visa sammanställning i tabell').click()
  const table = page.getByRole('table', { name: 'Uppmätt energi och beräknad ekonomi' })
  await expect(table).toContainText('3,50')
  await page.getByLabel('Batteristrategi', { exact: true }).selectOption('emaldo')
  await expect(table).toContainText('3,50')
  const workbook = new Excel.Workbook()
  const sheet = workbook.addWorksheet('Nytt')
  sheet.addRow(['tid', 'köpt', 'sålt'])
  sheet.addRow(['2026-12-25 03:00', 3, 0])
  const buffer = Buffer.from(await workbook.xlsx.writeBuffer())
  await file.setInputFiles({
    name: 'värden.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer,
  })
  await expect(page.getByRole('combobox', { name: 'Arbetsblad' })).toHaveValue('0')
  await page.getByRole('button', { name: 'Nästa: granska' }).click()
  await page.getByRole('button', { name: 'Importera och spara' }).click()
  await expect(page.getByText('1 intervall sparade, 0 dubbletter hoppades över.')).toBeVisible()
  await expect(table).toContainText('6,50')
  await page.reload()
  await page.getByLabel('Från', { exact: true }).fill('2026-12-25')
  await page.getByLabel('Till och med', { exact: true }).fill('2026-12-25')
  await page.getByText('Visa sammanställning i tabell').click()
  await expect(table).toContainText('6,50')
  await page.goto('./')
  const recommendation = page.getByRole('region', { name: 'Dagens batterirekommendation' })
  await recommendation.getByLabel('Aktuell laddningsnivå, %').fill('20')
  await recommendation.getByLabel('Uppskattad dygnsförbrukning, kWh').fill('48')
  await recommendation.getByRole('button', { name: 'Spara rekommendationen i historiken' }).click()
  await expect(
    recommendation.getByText('Rekommendationen har sparats lokalt som en simulering.'),
  ).toBeVisible()
  await page.goto('./#/historik')
  await expect(page.getByRole('heading', { name: 'Sparade batterirekommendationer' })).toBeVisible()
  await expect(page.getByText(/Simulerad egen användning/)).toBeVisible()
  await page.getByText('Visa sparat schema och prisunderlag').click()
  await expect(
    page.getByRole('table', { name: 'Simulerade rekommendationsintervall' }),
  ).toBeVisible()
})

test('adds solar and battery details to an imported interval and keeps them after reload', async ({
  page,
}) => {
  await mockPrices(page)
  await page.goto('./#/historik')
  await page.getByLabel('Från', { exact: true }).fill('2026-12-25')
  await page.getByLabel('Till och med', { exact: true }).fill('2026-12-25')
  await page.getByLabel('Välj fil').setInputFiles({
    name: 'värden.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('tid;köpt;sålt\n2026-12-25 01:00;1,5;0'),
  })
  await page.getByLabel('Batteristrategi för filen').selectOption('emaldo')
  await page.getByRole('button', { name: 'Nästa: granska' }).click()
  await page.getByRole('button', { name: 'Importera och spara' }).click()
  await expect(page.getByText('1 intervall sparade, 0 dubbletter hoppades över.')).toBeVisible()
  await page.getByText('Visa mätvärden i tabell').click()
  await page.getByRole('button', { name: 'Komplettera', exact: true }).click()
  await page.getByLabel('Producerad solel, kWh').fill('10')
  await page.getByLabel('Direkt såld solel, kWh').fill('3')
  await page.getByLabel('Batteriet laddat, kWh').fill('0')
  await page.getByLabel('Batteriet urladdat, kWh').fill('2')
  await page.getByLabel('Total hushållsförbrukning, kWh').fill('8')
  await page.getByLabel('Anteckning').fill('Solig dag')
  await page.getByRole('button', { name: 'Spara ändringar' }).click()
  await expect(page.getByText('Mätvärdet har uppdaterats lokalt.')).toBeVisible()
  await expect(page.getByLabel('Nyckeltal för sparade intervall')).toContainText('7,00')
  await expect(page.getByRole('heading', { name: 'Emaldo AI · 1 registrerade dygn' })).toBeVisible()
  await page.reload()
  await page.getByLabel('Från', { exact: true }).fill('2026-12-25')
  await page.getByLabel('Till och med', { exact: true }).fill('2026-12-25')
  await expect(page.getByLabel('Nyckeltal för sparade intervall')).toContainText('7,00')
  await page.getByText('Visa mätvärden i tabell').click()
  await expect(page.getByText('Solig dag')).toBeVisible()
})

test('saves an incomplete daily log without inventing grid values', async ({ page }) => {
  await mockPrices(page)
  await page.goto('./#/historik')
  await page.getByLabel('Från', { exact: true }).fill('2026-12-25')
  await page.getByLabel('Till och med', { exact: true }).fill('2026-12-25')
  await page.getByText('Registrera eller komplettera ett mätvärde').click()
  await page.getByLabel('Intervallstart, svensk tid').fill('2026-12-25T00:00')
  await page.getByRole('combobox', { name: 'Intervallängd', exact: true }).selectOption('0')
  await page.getByLabel('Producerad solel, kWh').fill('4,5')
  await page.getByRole('combobox', { name: 'Strategi', exact: true }).selectOption('solsmart')
  await page.getByRole('button', { name: 'Spara mätvärde' }).click()
  await expect(page.getByText('Mätvärdet har sparats lokalt.')).toBeVisible()
  const metrics = page.getByLabel('Nyckeltal för sparade intervall')
  await expect(metrics).toContainText('4,50 kWh')
  await expect(metrics).toContainText('Okänt')
  await expect(page.getByRole('heading', { name: 'Solsmart · 1 registrerade dygn' })).toBeVisible()
})
