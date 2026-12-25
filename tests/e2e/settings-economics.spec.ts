import { expect, test } from '@playwright/test'
import { mockPrices } from './helpers'

test.beforeEach(async ({ page }) => mockPrices(page))

test('a fresh installation shows all current prices and their estimated basis', async ({
  page,
}) => {
  await page.goto('./')
  const prices = page.getByRole('region', { name: 'Aktuella priser' })
  const card = (name: string) => prices.getByRole('article').filter({ hasText: name })
  await expect(card('Ditt köppris')).toContainText('75,2')
  await expect(card('Ditt säljpris')).toContainText('5,5')
  await expect(prices.getByText('Uppskattat pris')).toHaveCount(2)
  await expect(page.getByText(/Beräknat utifrån ditt senast kända elavtal/)).toBeVisible()
  await page.getByText('Så räknas priserna ut', { exact: true }).click()
  await expect(page.getByText('Spotpris just nu', { exact: true })).toBeVisible()
  await expect(page.getByText('Skillnad mellan köp och sälj', { exact: true })).toBeVisible()
  await page.getByText('Så räknas köp- och säljpriset', { exact: true }).click()
  await expect(
    page.getByText(/Senast verifierade fakturaunderlag är från oktober 2026/),
  ).toBeVisible()
  await expect(page.getByText('Elhandel, genomsnitt i kr/månad', { exact: true })).toBeVisible()
  await expect(page.getByText('kontrollerat 2026-12-25', { exact: false }).first()).toBeVisible()
})

test('guide skips unknown steps and resumes after reload', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Din energi, i balans.' })).toBeVisible()
  await expect(page.getByRole('link', { name: /installationsguiden/i })).toHaveCount(0)
  await page.goto('./#/installningar')
  const openGuide = page.getByRole('link', { name: 'Öppna installationsguiden' })
  await openGuide.click()
  await expect(page.getByLabel('Ort', { exact: true })).toHaveValue('Växjö')
  await page.getByRole('link', { name: 'Till översikten', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Din energi, i balans.' })).toBeVisible()
  await page.goto('./#/installningar')
  await openGuide.click()
  await page.getByRole('button', { name: 'Hoppa över' }).click()
  await expect(page.getByRole('heading', { name: 'Vilket elbolag har du?' })).toBeVisible()
  const provider = page.getByLabel('Elhandelsbolag', { exact: true })
  await expect(provider).toHaveValue('E.ON Energilösningar')
  await provider.fill('Eget elhandelsbolag')
  await page.getByRole('button', { name: 'Spara och fortsätt' }).click()
  await expect(page.getByText('Steg 3 av 7')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Steg 3 av 7')).toBeVisible()
  await page.getByRole('button', { name: 'Tillbaka' }).click()
  await expect(provider).toHaveValue('Eget elhandelsbolag')
  await page.getByRole('button', { name: 'Välj E.ON som elhandlare' }).click()
  await page.getByRole('button', { name: 'Spara och fortsätt' }).click()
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
  for (const section of [
    'elhandel',
    'elnät',
    'försäljning av el',
    'batteri',
    'hushållets förbrukning',
  ])
    await page.getByText('Visa och ändra ' + section, { exact: true }).click()
  const periods = page.getByRole('combobox', { name: 'Redigera period' })
  await expect(page.getByLabel('Gäller från', { exact: true })).toHaveValue('2026-11-01')
  await periods.selectOption('0')
  await expect(page.getByLabel('Gäller från', { exact: true })).toHaveValue('2026-10-01')
  await expect(page.getByLabel('Gäller till och med', { exact: true })).toHaveValue('2026-10-31')
  await expect(page.getByLabel('Fast elhandelsavgift, kr/månad', { exact: true })).toHaveValue(
    '55.2',
  )
  await expect(page.getByLabel('Rabattens slutdatum', { exact: true })).toHaveValue('2027-09-30')
  await expect(page.getByLabel('Växelriktarens modell', { exact: true })).toHaveValue('EM-INV-02')
  await expect(page.getByLabel('Nominell kapacitet, kWh', { exact: true })).toHaveValue('15.36')
  await expect(page.getByLabel('Uppskattad årsförbrukning, kWh', { exact: true })).toHaveValue('')
  await page.getByRole('button', { name: 'Kopiera till ny avtalsperiod' }).click()
  await page.getByLabel('Gäller från', { exact: true }).fill('2026-12-01')
  await page.getByRole('combobox', { name: 'Avtalstyp', exact: true }).selectOption('quarter')
  await page
    .getByRole('combobox', { name: 'Moms för spotdelen', exact: true })
    .selectOption('excluded')
  await page.getByLabel('Elhandelspåslag, kr/kWh', { exact: true }).fill('0')
  await page.getByLabel('Övriga rörliga elhandelskostnader, kr/kWh', { exact: true }).fill('0')
  await expect(page.getByLabel('Elnätsbolag', { exact: true })).toHaveValue(
    'E.ON Energidistribution',
  )
  await page.getByRole('checkbox', { name: /Använd E.ON:s verifierade/ }).check()
  await page.getByRole('combobox', { name: 'Nätområde', exact: true }).selectOption('Syd')
  await page.getByRole('combobox', { name: 'Abonnemangstyp', exact: true }).selectOption('standard')
  await page.getByRole('combobox', { name: 'Säkringsstorlek', exact: true }).selectOption('20')
  await page.getByLabel('Rörlig nätavgift, kr/kWh', { exact: true }).clear()
  await page.getByLabel('Fast nätavgift, kr/månad', { exact: true }).clear()
  await page.getByLabel('Energiskatt, kr/kWh', { exact: true }).clear()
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
  await page.getByText('Visa och ändra elhandel', { exact: true }).click()
  await expect(page.getByLabel('Elhandelspåslag, kr/kWh', { exact: true })).toHaveValue('0')
  await periods.selectOption('0')
  await expect(page.getByLabel('Elhandelspåslag, kr/kWh', { exact: true })).toHaveValue('0.03')
  await page.goto('./#/elpriser')
  await expect(page.getByRole('columnheader', { name: /Köppris/ })).toBeVisible()
  await expect(page.getByRole('columnheader', { name: /Säljpris/ })).toBeVisible()
  await expect(page.getByRole('row').nth(1)).toContainText('64,8')
  await page.getByRole('checkbox', { name: 'Säljpris', exact: true }).uncheck()
  await expect(page.getByRole('columnheader', { name: /Säljpris/ })).toHaveCount(0)
  await page.getByText('Jämför billigare och dyrare perioder', { exact: true }).click()
  await page.getByRole('combobox', { name: 'Jämför pris', exact: true }).selectOption('buy')
  await expect(page.getByText(/Förslagen jämför tidsviktat beräknat köppris/)).toBeVisible()
})

test('@critical restoring the installation asks first and preserves earlier settings and theme', async ({
  page,
}) => {
  await page.goto('./#/installningar')
  const theme = page.getByRole('combobox', { name: 'Färgtema', exact: true })
  await theme.selectOption('dark')
  await page.getByRole('button', { name: 'Spara inställningar', exact: true }).click()
  await page.getByText('Visa och ändra elhandel', { exact: true }).click()
  await page.getByText('Visa och ändra batteri', { exact: true }).click()
  const markup = page.getByLabel('Elhandelspåslag, kr/kWh', { exact: true })
  await markup.fill('0.12')
  const battery = page.getByLabel('Användbar kapacitet, kWh', { exact: true })
  await battery.fill('12')
  const save = page.getByRole('button', { name: 'Spara avtal och utrustning' })
  await save.click()
  await expect(page.getByText('Avtal och utrustning har sparats på den här enheten.')).toBeVisible()
  await page.reload()
  await page.getByText('Visa och ändra elhandel', { exact: true }).click()
  await page.getByText('Visa och ändra batteri', { exact: true }).click()
  await expect(markup).toHaveValue('0.12')
  await expect(battery).toHaveValue('12')
  const restore = page.getByRole('button', { name: 'Läs in anläggningens standardvärden' })
  await restore.click()
  const dialog = page.getByRole('dialog', { name: 'Läs in anläggningens standardvärden?' })
  await expect(dialog.getByText(/Förifyllda batteri- och växelriktaruppgifter/)).toBeVisible()
  await dialog.getByRole('button', { name: 'Avbryt', exact: true }).click()
  await expect(dialog).toHaveCount(0)
  await expect(markup).toHaveValue('0.12')
  await expect(battery).toHaveValue('12')
  await restore.click()
  await dialog.getByRole('button', { name: 'Läs in och spara', exact: true }).click()
  await expect(
    page.getByText('Anläggningens standardvärden har sparats på den här enheten.'),
  ).toBeVisible()
  await page.reload()
  await page.getByText('Visa och ändra elhandel', { exact: true }).click()
  await page.getByText('Visa och ändra batteri', { exact: true }).click()
  await expect(page.getByLabel('Gäller från', { exact: true })).toHaveValue('2026-12-25')
  await expect(markup).toHaveValue('0.03')
  await expect(battery).toHaveValue('14.592')
  await expect(theme).toHaveValue('dark')
  await page.getByRole('combobox', { name: 'Redigera period' }).selectOption('1')
  await expect(markup).toHaveValue('0.12')
})

test('solar offer and roof groups can be edited independently', async ({ page }) => {
  await page.goto('./#/installningar?del=solpaneler')
  const solar = page.getByRole('group', { name: 'Solpaneler', exact: true })
  const total = solar.getByLabel('Totalt antal paneler, st', { exact: true })
  const offer = solar.getByLabel('Samlad nettoinvestering inklusive Emaldo-batteriet, kr')
  const firstRoof = solar.getByRole('group', { name: 'Panelgrupp 1' })
  const secondRoof = solar.getByRole('group', { name: 'Panelgrupp 2' })
  await expect(total).toHaveValue('30')
  await expect(solar.getByLabel('Total nominell effekt, kWp')).toHaveValue('11.85')
  await expect(solar.getByLabel('Prognos för årsproduktion enligt offert, kWh')).toHaveValue('8464')
  await expect(offer).toHaveValue('250042.5')
  await expect(solar.getByLabel('Ursprunglig växelriktare enligt offert')).toHaveValue('Sungrow')
  await expect(page.getByLabel('Växelriktarens modell', { exact: true })).toHaveValue('EM-INV-02')
  await expect(firstRoof.getByLabel('Antal paneler, st', { exact: true })).toHaveValue('')
  await expect(secondRoof.getByLabel('Antal paneler, st', { exact: true })).toHaveValue('')
  await expect(secondRoof.getByLabel('Lutning, grader', { exact: true })).toHaveValue('')
  const orientation = firstRoof.getByLabel('Väderstreck', { exact: true })
  await expect(orientation).toHaveValue('')
  await orientation.fill('Sydväst')
  await offer.clear()
  await page.getByRole('button', { name: 'Spara avtal och utrustning' }).click()
  await expect(page.getByText('Avtal och utrustning har sparats på den här enheten.')).toBeVisible()
  await page.reload()
  await expect(total).toHaveValue('30')
  await expect(offer).toHaveValue('')
  await expect(orientation).toHaveValue('Sydväst')
  await expect(secondRoof.getByLabel('Väderstreck', { exact: true })).toHaveValue('')
})

test('battery quote and editable assumptions stay separate from battery wear', async ({ page }) => {
  await page.goto('./#/installningar?del=batteri')
  await expect(page.getByLabel('Installatör', { exact: true })).toHaveValue('Solarkraft')
  await expect(page.getByLabel('Driftsättningsdatum', { exact: true })).toHaveValue('')
  await page.getByText('Verifierade produktuppgifter för Power Core AI 2', { exact: true }).click()
  await expect(page.getByText('LiFePO4 (LFP)', { exact: true })).toBeVisible()
  await expect(page.getByText(/63\s969,50 kr/)).toBeVisible()
  const cost = page.getByText(/kr\/kWh före omvandlingsförluster/)
  await expect(cost).toContainText('0,73 kr/kWh')
  await expect(page.getByLabel('Underlag för användbar kapacitet')).toHaveValue('estimated')
  const cycles = page.getByLabel('Referens för fulla laddningscykler, cykler', { exact: true })
  await cycles.fill('5000')
  await page.getByLabel('Urladdningsdjup, %', { exact: true }).fill('90')
  await expect(cost).toContainText('0,88 kr/kWh')
  await page.getByRole('button', { name: 'Spara avtal och utrustning' }).click()
  await expect(page.getByText('Avtal och utrustning har sparats på den här enheten.')).toBeVisible()
  await page.reload()
  await expect(cycles).toHaveValue('5000')
  await expect(cost).toContainText('0,88 kr/kWh')
  await expect(
    page.getByLabel('Uppskattat batterislitage, kr/laddad kWh', { exact: true }),
  ).toHaveValue('')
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
