import type { ElectricityArea, SpotPriceInterval } from '../../domain/models/energy'
import { validDate } from '../../domain/spot-prices/time.ts'
import type { SpotPriceProvider } from './providers'
import { fetchJson, PriceError } from './http.ts'
import { normalizePrices, validateSnapshot } from './spotPriceValidation.ts'

export function priceEndpoint(date: string, area: ElectricityArea) {
  if (!validDate(date) || !['SE1', 'SE2', 'SE3', 'SE4'].includes(area))
    throw new PriceError('invalid', 'Välj ett giltigt datum och elområde.')
  return `https://www.elprisetjustnu.se/api/v1/prices/${date.slice(0, 4)}/${date.slice(5)}_${area}.json`
}
export class ElprisetjustnuProvider implements SpotPriceProvider {
  readonly name = 'Elpriset just nu'
  private readonly request: typeof fetchJson
  constructor(request: typeof fetchJson = fetchJson) {
    this.request = request
  }
  async getPrices(date: string, area: ElectricityArea, signal?: AbortSignal) {
    const input = await this.request(priceEndpoint(date, area), { signal })
    try {
      return normalizePrices(input, date, area)
    } catch {
      throw new PriceError(
        'invalid',
        'Pristjänstens data kunde inte valideras. Inga ogiltiga värden används.',
      )
    }
  }
}
export class StaticSpotPriceProvider implements SpotPriceProvider {
  readonly name = 'Publicerad prisfil'
  private readonly base: string
  private readonly request: typeof fetchJson
  constructor(base: string, request: typeof fetchJson = fetchJson) {
    this.base = base
    this.request = request
  }
  async getPrices(date: string, area: ElectricityArea, signal?: AbortSignal) {
    priceEndpoint(date, area)
    const input = await this.request(`${this.base}data/prices/${date}_${area}.json`, {
      signal,
      retries: 0,
    })
    try {
      return validateSnapshot(input, date, area).intervals.map((i) => ({
        ...i,
        source: `${i.source} · publicerad prisfil`,
      }))
    } catch {
      throw new PriceError('invalid', 'Den publicerade prisfilen kunde inte valideras.')
    }
  }
}
export class FallbackSpotPriceProvider implements SpotPriceProvider {
  readonly name = 'Spotpriser med reservkälla'
  private readonly primary: SpotPriceProvider
  private readonly fallback: SpotPriceProvider
  constructor(primary: SpotPriceProvider, fallback: SpotPriceProvider) {
    this.primary = primary
    this.fallback = fallback
  }
  async getPrices(
    date: string,
    area: ElectricityArea,
    signal?: AbortSignal,
  ): Promise<SpotPriceInterval[]> {
    try {
      return await this.primary.getPrices(date, area, signal)
    } catch (primaryError) {
      if (signal?.aborted) throw primaryError
      try {
        return await this.fallback.getPrices(date, area, signal)
      } catch {
        throw primaryError
      }
    }
  }
}
