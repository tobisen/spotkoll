import type { SpotPriceInterval } from '../../domain/models/energy'

/** Synthetic, fixed summer examples. Never actual prices or an API fallback. */
const today = [
  0.31, 0.26, 0.22, 0.19, 0.21, 0.28, 0.46, 0.68, 0.79, 0.66, 0.51, 0.38, 0.29, 0.24, 0.284, 0.41,
  0.61, 0.87, 0.98, 0.91, 0.73, 0.58, 0.45, 0.36,
]
const tomorrow = [
  0.28, 0.21, 0.15, 0.12, 0.14, 0.25, 0.41, 0.64, 0.71, 0.61, 0.42, 0.25, 0.08, -0.02, -0.05, 0.09,
  0.31, 0.68, 0.82, 0.76, 0.64, 0.49, 0.37, 0.29,
]

function intervals(prices: number[], day: number): SpotPriceInterval[] {
  const midnight = Date.parse(`2026-06-${day}T00:00:00+02:00`)
  return prices.map((price, i) => ({
    id: `demo-${day}-${i}`,
    area: 'SE4',
    startTime: new Date(midnight + i * 3_600_000).toISOString(),
    endTime: new Date(midnight + (i + 1) * 3_600_000).toISOString(),
    priceSekPerKwh: price,
    source: 'Syntetiska demodata – inte verkliga spotpriser',
    fetchedAt: '2026-06-15T12:00:00.000Z',
  }))
}

export const demoDays = {
  today: { label: '15 juni', date: '15 juni 2026', intervals: intervals(today, 15) },
  tomorrow: { label: '16 juni', date: '16 juni 2026', intervals: intervals(tomorrow, 16) },
}
