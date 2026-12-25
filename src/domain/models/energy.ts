export type ElectricityArea = 'SE1' | 'SE2' | 'SE3' | 'SE4'

export interface SpotPriceInterval {
  id: string
  area: ElectricityArea
  startTime: string
  endTime: string
  priceSekPerKwh: number
  source: string
  fetchedAt: string
}
