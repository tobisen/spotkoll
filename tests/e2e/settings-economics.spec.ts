import { expect, test } from '@playwright/test'
import { mockPrices } from './helpers'

test.beforeEach(async ({ page }) => mockPrices(page))

test('guide skips unknown steps and resumes after reload', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('link', { name: 'Kom igång med dina avtalsuppgifter' }).click()
  await page.getByRole('button', { name: 'Hoppa över' }).click()
  await expect(page.getByRole('heading', { name: 'Vilket elbolag har du?' })).toBeVisible()
  await page.getByRole('button', { name: 'Välj E.ON som elhandlare' }).click()
  await page.getByRole('button', { name: 'Spara och fortsätt' }).click()
  await expect(page.getByText('Steg 3 av 7')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Steg 3 av 7')).toBeVisible()
  await page.getByRole('button', { name: 'Tillbaka' }).click()
  await expect(page.getByLabel('Elhandelsbolag', { exact: true })).toHaveValue(
    'E.ON Energilösningar',
  )
  await page.getByRole('button', { name: 'Hoppa över' }).click()
  for (let step = 3; step < 7; step++) {
    await expect(page.getByText(`Steg ${step} av 7`)).toBeVisible()
    await page.getByRole('button', { name: 'Hoppa över' }).click()
  }
  await expect(page.getByRole('heading', { name: 'Sammanfattning' })).toBeVisible()
  await page.getByRole('button', { name: 'Slutför guiden' }).click()
  await expect(page.getByRole('heading', { name: 'Din energi, i balans.' })).toBeVisible()
  await page.goto('./#/installningar')
  await expect(page.getByLabel('Elhandelsbolag', { exact: true })).toHaveValue(
    'E.ON Energilösningar',
  )
  await expect(page.getByRole('link', { name: 'Öppna installationsguiden' })).toBeVisible()
})

test('verified network prices and explicit zero reach prices view after reload', async ({
  page,
}) => {
  await page.goto('./#/installningar')
  await page.getByLabel('Gäller från', { exact: true }).fill('2026-10-01')
  await page.getByRole('combobox', { name: 'Avtalstyp', exact: true }).selectOption('quarter')
  await page
    .getByRole('combobox', { name: 'Moms för spotdelen', exact: true })
    .selectOption('excluded')
  await page.getByLabel('Elhandelspåslag, kr/kWh', { exact: true }).fill('0')
  await page.getByLabel('Övriga rörliga elhandelskostnader, kr/kWh', { exact: true }).fill('0')
  await page.getByRole('button', { name: 'Välj E.ON som elnätsbolag' }).click()
  await page.getByRole('checkbox', { name: /Använd E.ON:s verifierade/ }).check()
  await page.getByRole('combobox', { name: 'Nätområde', exact: true }).selectOption('Syd')
  await page.getByRole('combobox', { name: 'Abonnemangstyp', exact: true }).selectOption('standard')
  await page.getByRole('combobox', { name: 'Säkringsstorlek', exact: true }).selectOption('20')
  await page
    .getByRole('combobox', { name: 'Underlag för energiskatt', exact: true })
    .selectOption('standard')
  await page
    .getByRole('combobox', { name: 'Modell för försäljning', exact: true })
    .selectOption('fixed')
  await page.getByLabel('Fast ersättningspris, kr/kWh').fill('0.4')
  await page
    .getByRole('combobox', { name: 'Moms för fast ersättningspris', exact: true })
    .selectOption('none')
  await page.getByLabel('Försäljningspåslag, kr/kWh').fill('0')
  await page.getByLabel('Försäljningsavdrag, kr/kWh').fill('0')
  await page
    .getByRole('combobox', { name: 'Modell för nätnytta', exact: true })
    .selectOption('fixed')
  await page.getByLabel('Nätnyttoersättning, kr/kWh').fill('0')
  await page.getByLabel('Övriga försäljningsavgifter, kr/kWh').fill('0')
  await page.getByRole('button', { name: 'Spara avtal och utrustning' }).click()
  await expect(page.getByText('Avtal och utrustning har sparats på den här enheten.')).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Elhandelspåslag, kr/kWh', { exact: true })).toHaveValue('0')
  await page.goto('./#/elpriser')
  await expect(page.getByRole('columnheader', { name: /Köppris/ })).toBeVisible()
  await expect(page.getByRole('columnheader', { name: /Säljpris/ })).toBeVisible()
  await expect(page.getByRole('row').nth(1)).toContainText('64,8')
  await page.getByRole('checkbox', { name: 'Säljpris', exact: true }).uncheck()
  await expect(page.getByRole('columnheader', { name: /Säljpris/ })).toHaveCount(0)
  await page.getByRole('combobox', { name: 'Jämför pris', exact: true }).selectOption('buy')
  await expect(page.getByText(/Förslagen jämför tidsviktat beräknat köppris/)).toBeVisible()
})

test('help search, keyboard dialog, navigation and offline help', async ({
  page,
  context,
  isMobile,
}) => {
  await page.goto('./')
  const helpButton = page.getByRole('button', { name: 'Hjälp om köppris', exact: true })
  if (isMobile) await helpButton.tap()
  else {
    await helpButton.focus()
    await page.keyboard.press('Enter')
  }
  const dialog = page.getByRole('dialog', { name: 'köppris' })
  await expect(dialog).toBeVisible()
  if (!isMobile) {
    await page.keyboard.press('Escape')
    await expect(helpButton).toBeFocused()
    await page.keyboard.press('Enter')
  }
  await dialog.getByRole('link', { name: 'Läs mer i Hjälp & guide' }).click()
  await expect(page.getByRole('heading', { name: 'Köpa och sälja el' })).toBeFocused()
  await page.getByRole('searchbox', { name: 'Sök i hjälpen' }).fill('Verkningsgrad')
  await expect(
    page.getByRole('definition').filter({ hasText: 'Andelen av energin du får tillbaka' }),
  ).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Förstå din E.ON-faktura' })).toHaveCount(0)
  await page.getByRole('searchbox').fill('zzzz')
  await expect(
    page.getByRole('status').filter({ hasText: '0 avsnitt och 0 ord hittades' }),
  ).toBeVisible()
  await page.evaluate(async () => navigator.serviceWorker.ready)
  await page.reload()
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
    .toBe(true)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Hjälp & guide.' })).toBeVisible()
  await page.getByRole('searchbox').fill('nätnytta')
  await expect(page.getByRole('heading', { name: 'Förstå din E.ON-faktura' })).toBeVisible()
})
