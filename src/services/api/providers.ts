import type { ElectricityArea, SpotPriceInterval } from '../../domain/models/energy'

/** Boundary only in M1. No live provider is implemented yet. Date is YYYY-MM-DD in Stockholm. */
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
