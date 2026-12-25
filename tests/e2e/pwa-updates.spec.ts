import { createServer } from 'node:http'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { extname, resolve, sep } from 'node:path'
import { expect, test as base, type Page } from '@playwright/test'
import appPackage from '../../package.json' with { type: 'json' }
import { mockPrices } from './helpers'

const previewVersion = '0.2.0-upgrade-fixture'
const appPath = '/spotkoll/'
const contentTypes: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
}

interface ReleaseSite {
  url: string
  publish: () => void
  failWorker: (fail: boolean) => void
}

const test = base.extend<{ releaseSite: ReleaseSite }, { baseline: string }>({
  baseline: [
    async ({ browserName }, use) => {
      const outDir = await mkdtemp(resolve(tmpdir(), `spotkoll-${browserName}-`))
      try {
        const { build } = await import('vite')
        await build({
          logLevel: 'error',
          define: { __SOLSMART_VERSION__: JSON.stringify(previewVersion) },
          build: { outDir, emptyOutDir: true },
        })
        await use(outDir)
      } finally {
        await rm(outDir, { recursive: true, force: true })
      }
    },
    { scope: 'worker' },
  ],
  releaseSite: async ({ baseline }, use) => {
    let root = baseline
    let blocked = false
    const server = createServer((request, response) => {
      const pathname = new URL(request.url ?? '/', 'http://localhost').pathname
      const asset = resolve(root, pathname.slice(appPath.length) || 'index.html')
      if (!pathname.startsWith(appPath) || !asset.startsWith(root + sep)) {
        response.writeHead(404).end()
        return
      }
      if (blocked && pathname === `${appPath}sw.js`) {
        response.writeHead(503).end()
        return
      }
      const type = contentTypes[extname(asset)] ?? 'application/octet-stream'
      void readFile(asset).then(
        (body) =>
          response.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' }).end(body),
        () => response.writeHead(404).end(),
      )
    })
    await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready))
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('Testservern kunde inte starta.')
    try {
      await use({
        url: `http://127.0.0.1:${address.port}${appPath}`,
        publish: () => {
          root = resolve('dist')
        },
        failWorker: (fail) => {
          blocked = fail
        },
      })
    } finally {
      await new Promise<void>((closed) => server.close(() => closed()))
    }
  },
})

test.describe.configure({ mode: 'default' })

async function waitForController(page: Page) {
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
    .toBe(true)
}

async function startControlling(page: Page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.reload()
  await waitForController(page)
}

async function foreground(page: Page) {
  // Exercise the visibility event without relying on desktop focus behavior in headless mode.
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
}

test.beforeEach(async ({ page }) => {
  await mockPrices(page)
})

test('applies a foreground update and keeps settings, prices and unrelated caches', async ({
  page,
  context,
  releaseSite,
}) => {
  await page.goto(releaseSite.url + '#/installningar')
  await page.getByLabel('Anläggningens namn').fill('Testanläggning')
  const theme = page.getByRole('combobox', { name: 'Färgtema', exact: true })
  await theme.selectOption('dark')
  await page.getByRole('button', { name: 'Spara inställningar' }).click()
  await expect(page.getByText('Inställningarna har sparats på den här enheten.')).toBeVisible()
  await page.getByText('Visa och ändra elhandel', { exact: true }).click()
  const markup = page.getByLabel('Elhandelspåslag, kr/kWh', { exact: true })
  await markup.fill('0.12')
  await page.getByRole('button', { name: 'Spara avtal och utrustning' }).click()
  await expect(page.getByText('Avtal och utrustning har sparats på den här enheten.')).toBeVisible()
  await page.goto(releaseSite.url + '#/kom-igang')
  await page.getByRole('button', { name: 'Hoppa över' }).click()
  await expect(page.getByText('Steg 2 av 7')).toBeVisible()
  await page.goto(releaseSite.url + '#/elpriser')
  await expect(page.getByRole('row')).toHaveCount(97)
  await expect(page.getByRole('button', { name: 'Uppdatera data', exact: true })).toBeEnabled()
  await startControlling(page)
  const oldEntry = await page.evaluate(async () => {
    await caches.open('other-application')
    return document.querySelector<HTMLScriptElement>('script[type="module"]')?.src
  })
  expect(oldEntry).toBeTruthy()

  releaseSite.publish()
  await foreground(page)
  await expect(page.getByText('En ny version av Solsmart finns tillgänglig.')).toBeVisible()
  await page.getByRole('button', { name: 'Uppdatera nu', exact: true }).click()
  await expect(page.getByText('En ny version av Solsmart finns tillgänglig.')).toHaveCount(0)
  await expect
    .poll(() =>
      page.evaluate(() => document.querySelector<HTMLScriptElement>('script[type="module"]')?.src),
    )
    .not.toBe(oldEntry)
  expect(page.url()).toContain('#/elpriser')
  await waitForController(page)
  await expect
    .poll(() =>
      page.evaluate(async (entry) => Boolean(entry && (await caches.match(entry))), oldEntry),
    )
    .toBe(false)
  expect(await page.evaluate(() => caches.has('other-application'))).toBe(true)

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText(/sparat på enheten/).first()).toBeVisible()
  await expect(page.getByRole('row')).toHaveCount(97)
  await page.goto(releaseSite.url + '#/installningar')
  await expect(page.getByLabel('Anläggningens namn')).toHaveValue('Testanläggning')
  await expect(theme).toHaveValue('dark')
  await page.getByText('Visa och ändra elhandel', { exact: true }).click()
  await expect(markup).toHaveValue('0.12')
  await page.goto(releaseSite.url + '#/kom-igang')
  await expect(page.getByText('Steg 2 av 7')).toBeVisible()
  await page.goto(releaseSite.url + '#/hjalp?avsnitt=update')
  await expect(page.getByText(/Aktuell version på den här enheten/)).toContainText(
    appPackage.version,
  )
})

test('checks when opened and offers an already downloaded update', async ({
  context,
  page,
  releaseSite,
}) => {
  await page.addInitScript(() => {
    const update = ServiceWorkerRegistration.prototype.update
    ServiceWorkerRegistration.prototype.update = function () {
      document.documentElement?.setAttribute('data-update-checked', 'true')
      return update.call(this)
    }
  })
  await page.goto(releaseSite.url + '#/hjalp?avsnitt=update')
  await expect(page.getByText(/Aktuell version på den här enheten/)).toContainText(previewVersion)
  await startControlling(page)
  await expect(page.locator('html')).toHaveAttribute('data-update-checked', 'true')

  releaseSite.publish()
  await foreground(page)
  await expect(page.getByRole('button', { name: 'Uppdatera nu', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Senare', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Uppdatera nu', exact: true })).toBeHidden()

  const reopened = await context.newPage()
  await reopened.goto(releaseSite.url + '#/hjalp?avsnitt=update')
  await expect(reopened.getByText(/Aktuell version på den här enheten/)).toContainText(
    previewVersion,
  )
  await expect(reopened.getByRole('button', { name: 'Uppdatera nu', exact: true })).toBeVisible()
  await reopened.getByRole('button', { name: 'Uppdatera nu', exact: true }).click()
  await expect(reopened.getByText(/Aktuell version på den här enheten/)).toContainText(
    appPackage.version,
  )
  await expect(page.getByRole('button', { name: 'Uppdatera nu', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Uppdatera nu', exact: true }).click()
  await expect(page.getByText(/Aktuell version på den här enheten/)).toContainText(
    appPackage.version,
  )
})

test('recovers from a failed check and a waiting worker that does not activate', async ({
  page,
  releaseSite,
}) => {
  await page.goto(releaseSite.url + '#/hjalp?avsnitt=update')
  await startControlling(page)
  releaseSite.failWorker(true)
  await page.reload()
  await expect(
    page.getByText(/Det gick inte att kontrollera om Solsmart har en ny version/),
  ).toBeVisible()
  await expect(page.getByText(/Aktuell version på den här enheten/)).toContainText(previewVersion)

  releaseSite.failWorker(false)
  releaseSite.publish()
  await page.getByRole('button', { name: 'Försök igen', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Uppdatera nu', exact: true })).toBeVisible()
  await page.clock.install()
  await page.evaluate(() => {
    const send = ServiceWorker.prototype.postMessage
    ServiceWorker.prototype.postMessage = function () {
      // Simulate one activation message lost while the worker is suspended.
      ServiceWorker.prototype.postMessage = send
    }
  })
  await page.getByRole('button', { name: 'Uppdatera nu', exact: true }).click()
  await page.clock.fastForward(13_000)
  await expect(page.getByRole('alert')).toContainText('Den nya versionen kunde inte starta.')
  await page.getByRole('button', { name: 'Uppdatera nu', exact: true }).click()
  await expect(page.getByText(/Aktuell version på den här enheten/)).toContainText(
    appPackage.version,
  )
})
