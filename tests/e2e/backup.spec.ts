import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { mockPrices } from './helpers'

test('backs up and restores only after preview and confirmation', async ({ page }) => {
  await mockPrices(page)
  await page.goto('./#/installningar')
  await page.getByLabel('Anläggningens namn').fill('Min sparade anläggning')
  await page.getByRole('button', { name: 'Spara inställningar' }).click()
  await expect(page.getByText('Inställningarna har sparats på den här enheten.')).toBeVisible()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Ladda ner säkerhetskopia' }).click(),
  ])
  const path = await download.path()
  expect(path).not.toBeNull()
  const content = await readFile(path!)
  await page.getByLabel('Anläggningens namn').fill('Ändrat namn')
  await page.getByRole('button', { name: 'Spara inställningar' }).click()
  const file = page.getByLabel('Välj säkerhetskopia')
  await file.setInputFiles({
    name: 'fel.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"version":99}'),
  })
  await expect(
    page.getByRole('alert').filter({ hasText: 'Inga uppgifter har ändrats' }),
  ).toBeVisible()
  await expect(page.getByLabel('Anläggningens namn')).toHaveValue('Ändrat namn')
  await file.setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: content })
  const restore = page.getByRole('button', { name: 'Återställ säkerhetskopian' })
  await expect(restore).toBeDisabled()
  await expect(
    page.getByText('Återställning ersätter alla nuvarande', { exact: false }),
  ).toBeVisible()
  await page
    .getByRole('checkbox', { name: 'Jag förstår att nuvarande lokala uppgifter ersätts.' })
    .check()
  await Promise.all([page.waitForEvent('load'), restore.click()])
  await expect(page.getByLabel('Anläggningens namn')).toHaveValue('Min sparade anläggning')
})
