import { describe, expect, it } from 'vitest'
import { installation } from '../../src/config/installation'
import {
  batteryInvestmentPerThroughputKwh,
  quotedBatteryAmounts,
} from '../../src/domain/economics/batteryInvestment'

describe('battery investment from quoted amounts', () => {
  it('uses the offered net cost and full usable capacity without applying losses or DoD again', () => {
    const { battery, batteryInstallation } = installation.home
    const { priceIncludingVat, netInvestment } = quotedBatteryAmounts(batteryInstallation.quote)
    expect(priceIncludingVat).toBe(124212.5)
    expect(netInvestment).toBe(63969.5)
    expect(
      batteryInvestmentPerThroughputKwh(
        netInvestment,
        battery.referenceCycles!.amount,
        battery.usable!.amount,
      ),
    ).toBeCloseTo(63969.5 / (6000 * 14.592), 10)
    expect(battery.wear).toBeNull()
  })

  it('leaves the net cost unknown for a missing or excessive deduction and accepts explicit zero', () => {
    const base = { priceExcludingVat: 100, vat: 25 }
    expect(quotedBatteryAmounts({ ...base, greenDeduction: null }).netInvestment).toBeNull()
    expect(quotedBatteryAmounts({ ...base, greenDeduction: 126 }).netInvestment).toBeNull()
    expect(quotedBatteryAmounts({ ...base, greenDeduction: 0 }).netInvestment).toBe(125)
    expect(batteryInvestmentPerThroughputKwh(0, 100, 10)).toBe(0)
    expect(batteryInvestmentPerThroughputKwh(100, null, 10)).toBeNull()
    expect(batteryInvestmentPerThroughputKwh(100, 100, 0)).toBeNull()
  })
})
