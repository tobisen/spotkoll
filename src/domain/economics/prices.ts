import type { SpotPriceInterval } from '../models/energy'
import { stockholmParts } from '../spot-prices/time'
import type { Charge, Contract, HomeSettings, Vat } from './settings'

export type Provenance = 'verified' | 'manual' | 'estimated'
export interface Cost {
  amount: number
  vat: Vat | null
  quality: Provenance
  source?: string
  verifiedAt?: string
}
export interface Profiles {
  network: {
    vatPercent: number
    source: string
    verifiedAt?: string
    profiles: readonly {
      provider: string
      region: string
      from: string
      through: string
      plans: readonly { subscription: string; fuse: number; transfer: number; monthlyFee: number }[]
    }[]
  }
  tax: {
    vatPercent: number
    source: string
    verifiedAt?: string
    profiles: readonly { from: string; through: string; standard: number; reduced: number }[]
  }
}

export interface Component {
  label: string
  amount: number | null
  quality?: Provenance
  source?: string
  verifiedAt?: string
  vat?: Vat
}
export interface PriceResult {
  total: number | null
  estimated: boolean
  missing: string[]
  components: Component[]
}
export interface IntervalEconomics {
  buy: PriceResult
  sell: PriceResult
  difference: number | null
  separateFees: Component[]
  demandTerms: string
  invoiceMonth: string | null
}

const HOUR = 3_600_000
const QUARTER = HOUR / 4
export function datedContract(contracts: readonly Contract[], date: string) {
  const match = contracts
    .map((contract) => ({ contract, from: contract.from ?? contract.observedFrom }))
    .filter(({ from }) => from !== null && from <= date)
    .sort(
      (a, b) =>
        (b.from ?? '').localeCompare(a.from ?? '') ||
        Number(Boolean(b.contract.from)) - Number(Boolean(a.contract.from)),
    )[0]?.contract
  return match && (!match.through || date <= match.through) ? match : null
}

export function profileCosts(network: Contract['network'], date: string, profiles: Profiles) {
  const period = profiles.network.profiles.find(
    (p) =>
      network.profile &&
      p.provider === network.provider &&
      p.region === network.region &&
      p.from <= date &&
      date <= p.through,
  )
  const plan = period?.plans.find(
    (p) => p.fuse === network.fuse?.amount && p.subscription === network.subscription,
  )
  const supply = profiles.tax.profiles.find((p) => p.from <= date && date <= p.through)
  const rated = (
    amount: number,
    percent: number,
    metadata: { source: string; verifiedAt?: string },
    mode: Vat['mode'],
    quality: Provenance = 'verified',
  ): Cost => ({
    amount,
    vat: { mode, percent },
    quality,
    source: metadata.source,
    verifiedAt: metadata.verifiedAt,
  })
  return {
    transfer: plan
      ? rated(
          plan.transfer,
          profiles.network.vatPercent,
          profiles.network,
          'included',
          network.fuse?.quality === 'estimated' ? 'estimated' : 'verified',
        )
      : null,
    monthlyFee: plan
      ? rated(
          plan.monthlyFee,
          profiles.network.vatPercent,
          profiles.network,
          'included',
          network.fuse?.quality === 'estimated' ? 'estimated' : 'verified',
        )
      : null,
    tax:
      supply && network.taxProfile !== 'manual'
        ? rated(supply[network.taxProfile], profiles.tax.vatPercent, profiles.tax, 'excluded')
        : null,
    flat: Boolean(plan),
  }
}

function component(
  label: string,
  cost: Cost | null,
  kind: 'purchase' | 'revenue' | 'fee' = 'purchase',
): Component {
  if (!cost) return { label, amount: null }
  const { amount, vat, quality, source, verifiedAt } = cost
  if (amount !== 0 && !vat) return { label: `${label} (moms saknas)`, amount: null }
  const factor = 1 + (vat?.percent ?? 0) / 100
  const adjusted =
    kind === 'revenue'
      ? vat?.mode === 'included'
        ? amount / factor
        : amount
      : vat?.mode === 'excluded'
        ? amount * factor
        : amount
  return {
    label,
    amount: kind === 'fee' && adjusted !== 0 ? -adjusted : adjusted,
    quality,
    source,
    verifiedAt,
    vat: vat ?? undefined,
  }
}

function result(components: Component[]): PriceResult {
  const missing = components.filter((c) => c.amount === null).map((c) => c.label)
  return {
    total: missing.length ? null : components.reduce((total, c) => total + (c.amount ?? 0), 0),
    estimated: components.some((c) => c.quality === 'estimated'),
    missing,
    components,
  }
}

function market(
  amount: number | null,
  vat: Vat | null,
  quality: Provenance = 'verified',
): Cost | null {
  return amount === null || !vat || vat.mode === 'included'
    ? null
    : { amount, vat, quality, source: 'https://www.elprisetjustnu.se/elpris-api' }
}

function blendedHours(intervals: readonly SpotPriceInterval[]) {
  const groups = new Map<string, SpotPriceInterval[]>()
  for (const interval of intervals) {
    const start = Date.parse(interval.startTime)
    const key = `${interval.area}:${Math.floor(start / HOUR)}`
    const group = groups.get(key) ?? []
    group.push(interval)
    groups.set(key, group)
  }
  const prices = new Map<string, number>()
  for (const group of groups.values()) {
    group.sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime))
    const start = Date.parse(group[0]!.startTime)
    if (
      group.length !== 4 ||
      start % HOUR !== 0 ||
      !group.every(
        (i, index) =>
          Date.parse(i.startTime) === start + index * QUARTER &&
          Date.parse(i.endTime) === start + (index + 1) * QUARTER,
      )
    )
      continue
    const average = group.reduce((sum, i) => sum + i.priceSekPerKwh, 0) / 4
    for (const interval of group) prices.set(interval.id, average)
  }
  return prices
}

function spotBasis(
  interval: SpotPriceInterval,
  model: string,
  hourModel: string,
  hourly: ReadonlyMap<string, number>,
) {
  const duration = Date.parse(interval.endTime) - Date.parse(interval.startTime)
  if (model === 'quarter' && duration === QUARTER) return interval.priceSekPerKwh
  if (model === 'hour' && hourModel !== 'unknown') {
    if (duration === HOUR && Date.parse(interval.startTime) % HOUR === 0)
      return interval.priceSekPerKwh
    if (hourModel === 'average') return hourly.get(interval.id) ?? null
  }
  return null
}

function purchaseBase(
  retail: Contract['retail'],
  interval: SpotPriceInterval,
  date: string,
  hourly: ReadonlyMap<string, number>,
): Component {
  if (retail.model === 'fixed') return component('Avtalat energipris', retail.fixedPrice)
  if (retail.model === 'monthly')
    return component(
      `Energipris för ${date.slice(0, 7)}`,
      retail.monthlyMonth === date.slice(0, 7) ? retail.monthlyPrice : null,
    )
  const basis = spotBasis(interval, retail.model, retail.hourlyModel, hourly)
  return component('Elhandelns prismodell, spotunderlag och moms', market(basis, retail.marketVat))
}

function saleBase(
  sale: Contract['export'],
  interval: SpotPriceInterval,
  hourly: ReadonlyMap<string, number>,
): Component {
  if (sale.model === 'fixed') return component('Fast ersättning', sale.fixedPrice, 'revenue')
  const basis = spotBasis(interval, sale.model, sale.hourlyModel, hourly)
  const percent = sale.spotPercent
  return component(
    'Säljavtalets spotunderlag, andel och moms',
    basis !== null && percent
      ? market(
          (basis * percent.amount) / 100,
          sale.marketVat,
          percent.quality === 'estimated' ? 'estimated' : 'manual',
        )
      : null,
    'revenue',
  )
}

function gridBenefit(
  sale: Contract['export'],
  interval: SpotPriceInterval,
  date: string,
): Charge | null {
  const value = sale.gridBenefit
  if (sale.gridBenefitModel === 'fixed') return value
  if (sale.gridBenefitModel === 'monthlyAverage')
    return value && sale.gridBenefitMonth === date.slice(0, 7)
      ? { ...value, quality: 'estimated' }
      : null
  const percent = sale.gridBenefitPercent
  const basis = spotBasis(interval, 'quarter', 'unknown', new Map())
  if (sale.gridBenefitModel !== 'spot' || !value || !percent || basis === null) return null
  const includesVat = value.vat?.mode === 'included'
  const fixedNet = includesVat ? value.amount / (1 + value.vat!.percent / 100) : value.amount
  return {
    ...value,
    amount: fixedNet + (basis * percent.amount) / 100,
    vat: includesVat ? { ...value.vat!, mode: 'excluded' } : value.vat,
    quality:
      value.quality === 'estimated' || percent.quality === 'estimated' ? 'estimated' : 'manual',
  }
}

function transferCost(
  network: Contract['network'],
  hour: number,
  endHour: number,
  base: Cost | null,
  flat: boolean,
) {
  const { timeStart: start, timeEnd: end } = network
  if (network.timeModel === 'flat' || (network.timeModel === 'unknown' && flat)) return base
  if (network.timeModel !== 'daily' || start === null || end === null || start === end) return null
  const inWindow = (t: number) => (start < end ? t >= start && t < end : t >= start || t < end)
  if (inWindow(hour) !== inWindow(endHour)) return null
  return inWindow(hour) ? network.timeTransfer : base
}

export function intervalEconomics(
  intervals: readonly SpotPriceInterval[],
  home: HomeSettings,
  profiles: Profiles,
) {
  const hourly = blendedHours(intervals)
  return new Map(
    intervals.map((interval): [string, IntervalEconomics] => {
      const start = stockholmParts(new Date(interval.startTime))
      const end = stockholmParts(Date.parse(interval.endTime) - 1)
      const date = `${start.year}-${start.month}-${start.day}`
      const contract = datedContract(home.contracts, date)
      if (!contract) {
        const unavailable = result([{ label: 'Avtal för det valda datumet', amount: null }])
        return [
          interval.id,
          {
            buy: unavailable,
            sell: unavailable,
            difference: null,
            separateFees: [],
            demandTerms: '',
            invoiceMonth: null,
          },
        ]
      }
      const { retail, network, export: sale } = contract
      const verified = profileCosts(network, date, profiles)
      const discount =
        retail.monthlyDiscount &&
        (!retail.monthlyDiscountThrough || date <= retail.monthlyDiscountThrough)
          ? [component('Kampanjrabatt, kr/månad', retail.monthlyDiscount, 'fee')]
          : []
      const buy = result([
        purchaseBase(retail, interval, date, hourly),
        component('Elhandelspåslag', retail.markup),
        component('Övriga rörliga elhandelskostnader', retail.other),
        component(
          'Rörlig nätavgift och tariffmodell',
          transferCost(
            network,
            Number(start.hour),
            Number(end.hour),
            network.transfer ?? verified.transfer,
            verified.flat,
          ),
        ),
        component('Energiskatt', network.tax ?? verified.tax),
      ])
      const sell = result([
        saleBase(sale, interval, hourly),
        component('Påslag för såld el', sale.markup, 'revenue'),
        component('Avdrag för såld el', sale.deduction, 'fee'),
        component('Nätnytta', gridBenefit(sale, interval, date), 'revenue'),
        component('Övriga försäljningsavgifter', sale.fees, 'fee'),
      ])
      if (!contract.from) {
        buy.estimated = true
        sell.estimated = true
      }
      return [
        interval.id,
        {
          buy,
          sell,
          difference: buy.total === null || sell.total === null ? null : buy.total - sell.total,
          separateFees: [
            component(
              retail.monthlyFeeBasis === 'annualAverage'
                ? 'Elhandel, genomsnitt i kr/månad'
                : 'Elhandel, kr/månad',
              retail.monthlyFee,
            ),
            ...discount,
            component('Elnät, kr/månad', network.monthlyFee ?? verified.monthlyFee),
            component(
              'Effektavgift, kr/kW',
              network.demandFee ??
                (verified.flat
                  ? { amount: 0, vat: null, quality: 'verified', source: profiles.network.source }
                  : null),
            ),
          ],
          demandTerms: network.demandTerms,
          invoiceMonth: contract.invoiceMonth,
        },
      ]
    }),
  )
}

export function batteryMissing(home: HomeSettings) {
  const b = home.battery
  const fields: [string, unknown][] = [
    ['Användbar kapacitet', b.usable],
    ['Maximal laddningseffekt', b.chargePower],
    ['Maximal urladdningseffekt', b.dischargePower],
    ['Lägsta laddningsnivå', b.minSoc],
    ['Högsta laddningsnivå', b.maxSoc],
    ['Aktuell laddningsnivå', b.currentSoc],
    ['Batterislitage', b.wear],
    ['Förbrukningsuppskattning', home.household.yearly ?? home.household.daily],
  ]
  if (b.efficiencyModel === 'roundTrip') fields.push(['Rundreseverkningsgrad', b.roundTrip])
  else
    fields.push(
      ['Laddningsverkningsgrad', b.chargeEfficiency],
      ['Urladdningsverkningsgrad', b.dischargeEfficiency],
    )
  return fields.filter(([, value]) => value === null).map(([label]) => label)
}
