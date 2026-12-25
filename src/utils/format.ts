import type { Preferences } from '../stores/preferences'

export const number = (value: number, decimals = 1) =>
  new Intl.NumberFormat('sv-SE', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value)

export function formatPrice(value: number, unit: Preferences['priceUnit']) {
  return number(unit === 'ore' ? value * 100 : value, unit === 'ore' ? 1 : 3)
}

export const priceUnitLabel = (unit: Preferences['priceUnit']) =>
  unit === 'ore' ? 'öre/kWh' : 'kr/kWh'

export const stockholmTime = (iso: string) =>
  new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Stockholm',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
