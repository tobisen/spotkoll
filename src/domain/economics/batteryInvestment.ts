import type { BatteryQuote } from './settings'

export function quotedBatteryAmounts(quote: BatteryQuote) {
  const { priceExcludingVat, vat, greenDeduction } = quote
  if (priceExcludingVat === null || vat === null)
    return { priceIncludingVat: null, netInvestment: null }

  const grossOre = Math.round(priceExcludingVat * 100) + Math.round(vat * 100)
  const deductionOre = greenDeduction === null ? null : Math.round(greenDeduction * 100)
  return {
    priceIncludingVat: grossOre / 100,
    netInvestment:
      deductionOre === null || deductionOre > grossOre ? null : (grossOre - deductionOre) / 100,
  }
}

export function batteryInvestmentPerThroughputKwh(
  netInvestment: number | null,
  referenceCycles: number | null,
  usableKwh: number | null,
) {
  if (
    netInvestment === null ||
    !referenceCycles ||
    referenceCycles <= 0 ||
    !usableKwh ||
    usableKwh <= 0
  )
    return null
  return netInvestment / (referenceCycles * usableKwh)
}
