import type { ElectricityArea, SpotPriceInterval } from '../../domain/models/energy'

/** Date is YYYY-MM-DD in Stockholm; prices exclude VAT, taxes and contract fees. */
export interface SpotPriceProvider {
  readonly name: string
  getPrices(date: string, area: ElectricityArea, signal?: AbortSignal): Promise<SpotPriceInterval[]>
}

export interface WeatherInterval {
  startTime: string
  endTime: string
  temperatureC: number | null
  cloudCoverPercent: number | null
  shortwaveRadiationWm2: number | null
  directRadiationWm2: number | null
  diffuseRadiationWm2: number | null
}

export interface WeatherProvider {
  readonly name: string
  getForecast(latitude: number, longitude: number, signal?: AbortSignal): Promise<WeatherInterval[]>
}
