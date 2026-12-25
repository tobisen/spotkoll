import { describe, expect, it } from 'vitest'
import { installation } from '../../src/config/installation'
import { datedContract, intervalEconomics, profileCosts } from '../../src/domain/economics/prices'
import {
  emptyHome,
  homeSettingsSchema,
  type Charge,
  type Vat,
} from '../../src/domain/economics/settings'
import { networkProfiles, taxProfiles } from '../../src/services/profiles/profiles'
import { fixtureDay } from '../fixtures/prices'

const profiles = { network: networkProfiles, tax: taxProfiles }
const inclusive = { mode: 'included', percent: 25 } as const
const exclusive = { mode: 'excluded', percent: 25 } as const
const exempt = { mode: 'none', percent: 0 } as const
function charge(
  amount: number,
  vat: Vat | null = exempt,
  quality: Charge['quality'] = 'manual',
): Charge {
  return { amount, vat, quality }
}
function setup() {
  const home = emptyHome()
  const contract = home.contracts[0]!
  contract.from = '2025-01-01'
  Object.assign(contract.retail, {
    model: 'quarter',
    marketVat: exclusive,
    markup: charge(0.1, exclusive),
    other: charge(0, null),
    monthlyFee: charge(30),
  })
  Object.assign(contract.network, {
    timeModel: 'flat',
    transfer: charge(0.3, inclusive),
    tax: charge(0.36, exclusive),
    monthlyFee: charge(300),
    demandFee: charge(50),
  })
  Object.assign(contract.export, {
    model: 'quarter',
    spotPercent: { amount: 100, quality: 'manual' },
    marketVat: exempt,
    markup: charge(0.125, inclusive),
    deduction: charge(0.04, exclusive),
    gridBenefitModel: 'fixed',
    gridBenefit: charge(0.03),
    fees: charge(0, null),
  })
  return { home, contract }
}
function evaluate(home: ReturnType<typeof emptyHome>, day = fixtureDay()) {
  return [...intervalEconomics(day, homeSettingsSchema.parse(home), profiles).values()]
}

describe('marginal electricity prices', () => {
  it('uses the October invoice tariffs only in October and marks the grid benefit estimate', () => {
    const home = homeSettingsSchema.parse(installation.home)
    const october = fixtureDay('2026-10-25')
    const [price] = evaluate(home, october)
    expect(price?.buy.total).toBeCloseTo((-0.1 + 0.03 + 0.0532 + 0.2584 + 0.36) * 1.25)
    expect(price?.sell).toMatchObject({
      total: null,
      estimated: true,
      missing: ['Avdrag för såld el', 'Övriga försäljningsavgifter'],
      components: expect.arrayContaining([
        { label: 'Nätnytta', amount: 0.1354, quality: 'estimated', vat: exempt },
        { label: 'Påslag för såld el', amount: 0.02, quality: 'manual', vat: exempt },
      ]),
    })
    expect(price?.separateFees.map(({ amount }) => amount)).toEqual([69, -69, 637.5, null])
    expect(evaluate(home, fixtureDay('2026-09-30'))[0]).toMatchObject({
      buy: { total: null },
      sell: { total: null },
      separateFees: [],
    })
    expect(datedContract(home.contracts, '2026-10-01')).toBe(home.contracts[0])
    expect(datedContract(home.contracts, '2026-10-31')).toBe(home.contracts[0])
  })

  it('calculates preliminary prices from November for negative, zero and positive spot prices', () => {
    const home = homeSettingsSchema.parse(installation.home)
    const prices = evaluate(home, fixtureDay('2026-11-01'))
    for (const [index, buy, sell, difference] of [
      [0, 0.752, 0.0554, 0.6966],
      [1, 0.877, 0.1554, 0.7216],
      [2, 1.252, 0.4554, 0.7966],
    ] as const) {
      const calculated = prices[index]!
      expect(calculated.buy).toMatchObject({ estimated: true, missing: [] })
      expect(calculated.sell).toMatchObject({ estimated: true, missing: [] })
      expect(calculated.buy.total).toBeCloseTo(buy)
      expect(calculated.sell.total).toBeCloseTo(sell)
      expect(calculated.difference).toBeCloseTo(difference)
    }
    const latest = prices[0]!
    expect(latest.invoiceMonth).toBe('2026-10')
    expect(latest.buy.components).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ label: 'Elhandelspåslag', quality: 'estimated' }),
        expect.objectContaining({
          label: 'Övriga rörliga elhandelskostnader',
          quality: 'estimated',
        }),
        expect.objectContaining({
          label: 'Rörlig nätavgift och tariffmodell',
          amount: 0.323,
          quality: 'verified',
          verifiedAt: networkProfiles.verifiedAt,
        }),
      ]),
    )
    expect(
      latest.sell.components.slice(1).map(({ label, amount, quality }) => [label, amount, quality]),
    ).toEqual([
      ['Påslag för såld el', 0.02, 'estimated'],
      ['Avdrag för såld el', 0, 'estimated'],
      ['Nätnytta', 0.1354, 'estimated'],
      ['Övriga försäljningsavgifter', 0, 'estimated'],
    ])
  })

  it('changes the dated fees and energy tax at Swedish midnight on New Year', () => {
    const home = homeSettingsSchema.parse(installation.home)
    const oldYear = fixtureDay('2026-12-31', 'SE4', 15, [0]).slice(-1)
    const newYear = fixtureDay('2027-01-01', 'SE4', 15, [0]).slice(0, 1)
    const [before, after] = evaluate(home, [...oldYear, ...newYear])
    expect(before?.buy.total).toBeCloseTo(0.877)
    expect(after?.buy.total).toBeCloseTo(0.8795)
    const taxBefore = before?.buy.components.find(({ label }) => label === 'Energiskatt')
    const taxAfter = after?.buy.components.find(({ label }) => label === 'Energiskatt')
    expect(taxBefore?.amount).toBeCloseTo(0.45)
    expect(taxAfter?.amount).toBeCloseTo(0.4525)
    expect(taxAfter).toMatchObject({
      quality: 'verified',
      verifiedAt: taxProfiles.verifiedAt,
    })
    expect(before?.separateFees.map(({ amount }) => amount)).toEqual([69, -69, 637.5, 0])
    expect(after?.separateFees.map(({ amount }) => amount)).toEqual([69, -69, 626.25, 0])
    expect(after?.sell.total).toBe(before?.sell.total)
    expect(evaluate(home, fixtureDay('2028-01-01'))[0]?.buy.total).toBeNull()
  })

  it('keeps a copied monthly grid benefit in its month and stops the discount after its end date', () => {
    const home = homeSettingsSchema.parse(installation.home)
    const [october, current] = home.contracts
    // Simulate a user who has explicitly extended the dated contract in settings.
    october!.through = '2027-12-31'
    expect(
      evaluate({ ...home, contracts: [october!] }, fixtureDay('2026-11-01'))[0]?.sell.missing,
    ).toContain('Nätnytta')
    const [lastDay] = evaluate(home, fixtureDay('2027-09-30'))
    const [nextDay] = evaluate(home, fixtureDay('2027-10-01'))
    expect(datedContract(home.contracts, '2027-09-30')).toBe(current)
    expect(lastDay?.separateFees.map(({ amount }) => amount)).toEqual([69, -69, 626.25, 0])
    expect(nextDay?.separateFees.map(({ amount }) => amount)).toEqual([69, 626.25, 0])
    expect(lastDay?.buy.total).toBe(nextDay?.buy.total)
    expect(lastDay?.sell.total).toBe(nextDay?.sell.total)
  })

  it('handles component VAT, negative/zero/positive spot, and separate monthly and demand fees', () => {
    const { home } = setup()
    const [negative, zero, positive] = evaluate(home)
    expect(negative?.buy.total).toBeCloseTo(0.75)
    expect(zero?.buy.total).toBeCloseTo(0.875)
    expect(positive?.buy.total).toBeCloseTo(1.25)
    expect(negative?.sell.total).toBeCloseTo(-0.02)
    expect(positive?.sell.total).toBeCloseTo(0.38)
    expect(positive?.difference).toBeCloseTo(0.87)
    expect(positive?.separateFees.map((c) => c.amount)).toEqual([30, 300, 50])
  })

  it('keeps unknowns distinct from explicit zero and carries estimation flags', () => {
    const { home, contract } = setup()
    contract.retail.other = null
    expect(evaluate(home)[0]?.buy).toMatchObject({
      total: null,
      missing: ['Övriga rörliga elhandelskostnader'],
    })
    contract.retail.other = charge(0, null, 'estimated')
    expect(evaluate(home)[0]?.buy.estimated).toBe(true)
    contract.retail.other = charge(0.01, null)
    expect(evaluate(home)[0]?.buy.total).toBeNull()
  })

  it('only uses stored monthly energy prices for their matching calendar month', () => {
    const { home, contract } = setup()
    Object.assign(contract.retail, {
      model: 'monthly',
      monthlyPrice: charge(0.4),
      monthlyMonth: '2026-12',
    })
    const calculated = evaluate(home)
    expect(calculated[0]?.buy.total).toBeCloseTo(1.275)
    expect(calculated[1]?.buy.total).toBe(calculated[0]?.buy.total)
    expect(evaluate(home, fixtureDay('2027-01-01'))[0]?.buy.total).toBeNull()
    contract.retail.model = 'fixed'
    contract.retail.fixedPrice = charge(0.5)
    expect(evaluate(home, fixtureDay('2027-01-01'))[0]?.buy.total).toBeCloseTo(1.375)
  })

  it('uses the contracted hour basis and refuses to average a missing quarter', () => {
    const { home, contract } = setup()
    contract.retail.model = 'hour'
    contract.retail.hourlyModel = 'published'
    expect(evaluate(home)[0]?.buy.total).toBeNull()
    expect(evaluate(home, fixtureDay('2025-03-30', 'SE4', 60))[0]?.buy.total).toBeCloseTo(0.75)
    contract.retail.hourlyModel = 'average'
    const day = fixtureDay('2026-10-25')
    const values = evaluate(home, day)
    expect(values).toHaveLength(100)
    expect(values.slice(0, 4).map((value) => value.buy.total)).toEqual(
      Array(4).fill(values[0]?.buy.total),
    )
    expect(values[0]?.buy.total).toBeCloseTo(1.1875)
    expect(evaluate(home, day.slice(1))[0]?.buy.total).toBeNull()
    contract.retail.model = 'quarter'
    expect(evaluate(home, fixtureDay('2025-03-30', 'SE4', 60))[0]?.buy.total).toBeNull()
  })

  it('uses the dated E.ON network fee and energy tax, with explicit manual overrides', () => {
    const { home, contract } = setup()
    Object.assign(contract.network, {
      provider: 'E.ON Energidistribution',
      region: 'Syd',
      subscription: 'standard',
      fuse: { amount: 20, quality: 'manual' },
      profile: true,
      transfer: null,
      monthlyFee: null,
      tax: null,
      taxProfile: 'standard',
    })
    expect(profileCosts(contract.network, '2026-12-31', profiles).monthlyFee?.amount).toBe(835)
    expect(profileCosts(contract.network, '2027-01-01', profiles).monthlyFee?.amount).toBe(823.75)
    expect(evaluate(home, fixtureDay('2026-12-31'))[0]?.buy.total).toBeCloseTo(0.773)
    expect(evaluate(home, fixtureDay('2027-01-01'))[0]?.buy.total).toBeCloseTo(0.7755)
    expect(evaluate(home, fixtureDay('2026-01-01'))[0]?.buy.total).toBeNull()
    contract.network.transfer = charge(0)
    expect(evaluate(home)[0]?.buy.total).toBeCloseTo(0.45)
    expect(profileCosts(contract.network, '2027-01-01', profiles).transfer?.amount).toBe(0.323)
  })

  it('preserves historical manual contracts and leaves gaps and unknown prior dates incomplete', () => {
    const { home, contract } = setup()
    const newer = structuredClone(contract)
    newer.from = '2027-01-01'
    newer.through = '2027-01-31'
    newer.retail.markup = charge(1)
    home.contracts.unshift(newer)
    expect(datedContract(home.contracts, '2026-12-31')).toBe(contract)
    expect(evaluate(home, fixtureDay('2027-01-01'))[0]?.buy.total).toBeCloseTo(1.625)
    expect(evaluate(home, fixtureDay('2027-02-01'))[0]?.buy.total).toBeNull()
    contract.from = null
    contract.observedFrom = '2026-12-25'
    expect(evaluate(home, fixtureDay('2026-12-24'))[0]?.buy.total).toBeNull()
    expect(evaluate(home)[0]?.buy.estimated).toBe(true)
  })

  it('applies a daily tariff crossing midnight and spot-related network compensation', () => {
    const { home, contract } = setup()
    Object.assign(contract.network, {
      timeModel: 'daily',
      timeStart: 22,
      timeEnd: 6,
      timeTransfer: charge(0.1),
    })
    Object.assign(contract.export, {
      gridBenefitModel: 'spot',
      gridBenefitPercent: { amount: 10, quality: 'manual' },
    })
    const values = evaluate(home)
    expect(values[0]?.buy.total).toBeCloseTo(0.55)
    expect(values[24]?.buy.total).toBeCloseTo(0.75)
    expect(values[2]?.sell.total).toBeCloseTo(0.41)
    contract.network.timeModel = 'other'
    expect(evaluate(home)[0]?.buy.total).toBeNull()
  })
})
