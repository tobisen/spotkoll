import { z } from 'zod'
import type { SolarGroup, SolarHour } from '../../domain/solar/forecast'
import { production } from '../../domain/solar/forecast'
import { fetchJson } from './http'

const response = z.object({
  hourly: z.object({
    time: z.array(z.number().int()),
    global_tilted_irradiance: z.array(z.number().min(0).nullable()),
  }),
})
export const cachedForecast = z.object({
  id: z.literal('vaxjo'),
  signature: z.string(),
  fetchedAt: z.string().datetime(),
  hours: z
    .array(z.object({ start: z.number(), end: z.number(), kwh: z.number().min(0).finite() }))
    .min(1),
})
export interface SolarForecastProvider {
  getForecast(groups: SolarGroup[]): Promise<SolarHour[]>
}
export class OpenMeteoSolarProvider implements SolarForecastProvider {
  async getForecast(groups: SolarGroup[]) {
    const data = await Promise.all(
      groups.map(async (group) => {
        const params = new URLSearchParams({
          latitude: '56.88',
          longitude: '14.81',
          hourly: 'global_tilted_irradiance',
          tilt: String(group.tilt),
          azimuth: String(group.azimuth),
          timezone: 'UTC',
          timeformat: 'unixtime',
          past_days: '1',
          forecast_days: '9',
        })
        const parsed = response.parse(
          await fetchJson(`https://api.open-meteo.com/v1/forecast?${params}`, { retries: 1 }),
        )
        if (
          parsed.hourly.time.length !== parsed.hourly.global_tilted_irradiance.length ||
          !parsed.hourly.time.length
        )
          throw new Error('Ogiltig prognos')
        return parsed.hourly.time.map((time, i) => ({
          time,
          value: parsed.hourly.global_tilted_irradiance[i],
        }))
      }),
    )
    const first = data[0]
    if (!first) return []
    return first.flatMap(({ time }, i) => {
      if (data.some((row) => row[i]?.time !== time || row[i]?.value == null)) return []
      const kwh = data.reduce((sum, row, j) => sum + production(row[i]!.value!, groups[j]!), 0)
      return [{ start: (time - 3600) * 1000, end: time * 1000, kwh }]
    })
  }
}
