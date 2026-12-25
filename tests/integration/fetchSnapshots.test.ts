import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchSnapshots } from '../../scripts/fetch-prices'
import { fixtureDay, fixtureSnapshot } from '../fixtures/prices'
const folders: string[] = []
afterEach(async () => {
  for (const folder of folders.splice(0)) await rm(folder, { recursive: true, force: true })
})
describe('static publication snapshots', () => {
  it('bounds the public rolling archive while leaving the app and user data outside the snapshot directory', async () => {
    const folder = await mkdtemp(join(tmpdir(), 'spotkoll-bounded-'))
    folders.push(folder)
    await writeFile(
      join(folder, '2026-12-01_SE4.json'),
      JSON.stringify(fixtureSnapshot('2026-12-01')),
    )
    const provider = {
      name: 'fixture',
      getPrices: vi.fn(async (date: string, area: 'SE1' | 'SE2' | 'SE3' | 'SE4') =>
        fixtureDay(date, area),
      ),
    }
    await fetchSnapshots(folder, '2026-12-25', provider)
    await expect(readFile(join(folder, '2026-12-01_SE4.json'), 'utf8')).rejects.toMatchObject({
      code: 'ENOENT',
    })
    expect(JSON.parse(await readFile(join(folder, '2026-12-25_SE4.json'), 'utf8')).area).toBe('SE4')
  })
  it('keeps last validated snapshots on API errors and refuses incomplete replacement files', async () => {
    const folder = await mkdtemp(join(tmpdir(), 'spotkoll-snapshots-'))
    folders.push(folder)
    const provider = {
      name: 'fixture',
      getPrices: vi.fn(async (date: string, area: 'SE1' | 'SE2' | 'SE3' | 'SE4') =>
        fixtureDay(date, area),
      ),
    }
    expect(await fetchSnapshots(folder, '2026-12-25', provider)).toEqual({
      updated: 8,
      availableToday: 4,
    })
    const previous = await readFile(join(folder, '2026-12-25_SE4.json'), 'utf8')
    provider.getPrices.mockRejectedValue(new Error('network failure'))
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    expect(await fetchSnapshots(folder, '2026-12-25', provider)).toEqual({
      updated: 0,
      availableToday: 4,
    })
    expect(await readFile(join(folder, '2026-12-25_SE4.json'), 'utf8')).toBe(previous)
    provider.getPrices.mockImplementation(async (date, area) => fixtureDay(date, area).slice(1))
    expect(await fetchSnapshots(folder, '2026-12-25', provider)).toEqual({
      updated: 0,
      availableToday: 4,
    })
    expect(await readFile(join(folder, '2026-12-25_SE4.json'), 'utf8')).toBe(previous)
  })
  it("fails closed without today's complete data for every area", async () => {
    const folder = await mkdtemp(join(tmpdir(), 'spotkoll-empty-'))
    folders.push(folder)
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const provider = {
      name: 'unavailable',
      getPrices: vi.fn().mockRejectedValue(new Error('offline')),
    }
    await expect(fetchSnapshots(folder, '2026-12-25', provider)).rejects.toThrow(
      'Ingen ny datapublicering',
    )
  })
})
