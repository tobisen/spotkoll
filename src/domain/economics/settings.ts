import { z } from 'zod'
import { validDate } from '../spot-prices/time'

const date = z.string().refine(validDate)
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/)
const text = z.string().trim().max(100)
const quality = z.enum(['manual', 'estimated'])
const measure = (value: z.ZodNumber) => z.object({ amount: value, quality }).nullable()
const positive = measure(z.number().nonnegative())
const percent = measure(z.number().min(0).max(100))
export const vatSchema = z.object({
  mode: z.enum(['included', 'excluded', 'none']),
  percent: z.number().min(0).max(100),
})
export const chargeSchema = z.object({ amount: z.number(), quality, vat: vatSchema.nullable() })
const charge = chargeSchema.nullable()
const nonnegativeCharge = charge.refine((value) => !value || value.amount >= 0)
export type Charge = z.infer<typeof chargeSchema>
export type Vat = z.infer<typeof vatSchema>
export type Measure = NonNullable<z.infer<typeof positive>>

export const retailSchema = z.object({
  provider: text,
  product: text.default(''),
  model: z.enum(['unknown', 'quarter', 'hour', 'monthly', 'fixed', 'other']),
  hourlyModel: z.enum(['unknown', 'published', 'average']),
  marketVat: vatSchema.nullable(),
  markup: nonnegativeCharge,
  other: nonnegativeCharge,
  monthlyFee: nonnegativeCharge,
  monthlyFeeBasis: z.enum(['monthly', 'annualAverage']).default('monthly'),
  monthlyDiscount: nonnegativeCharge.default(null),
  monthlyDiscountThrough: date.nullable().default(null),
  fixedPrice: charge,
  monthlyPrice: charge,
  monthlyMonth: month.nullable(),
})

export const networkSchema = z.object({
  provider: text,
  region: text,
  subscription: text,
  fuse: measure(z.number().int().positive()),
  profile: z.boolean(),
  transfer: nonnegativeCharge,
  monthlyFee: nonnegativeCharge,
  tax: nonnegativeCharge,
  taxProfile: z.enum(['manual', 'standard', 'reduced']),
  timeModel: z.enum(['unknown', 'flat', 'daily', 'other']),
  timeStart: z.number().int().min(0).max(23).nullable(),
  timeEnd: z.number().int().min(0).max(23).nullable(),
  timeTransfer: nonnegativeCharge,
  demandFee: nonnegativeCharge,
  demandTerms: text,
})

export const exportSchema = z.object({
  buyer: text,
  product: text.default(''),
  networkProduct: text.default(''),
  model: z.enum(['unknown', 'quarter', 'hour', 'fixed', 'other']),
  hourlyModel: z.enum(['unknown', 'published', 'average']),
  spotPercent: positive,
  marketVat: vatSchema.nullable(),
  markup: nonnegativeCharge,
  deduction: nonnegativeCharge,
  fixedPrice: charge,
  gridBenefitModel: z.enum(['unknown', 'fixed', 'spot', 'monthlyAverage']),
  gridBenefit: charge,
  gridBenefitMonth: month.nullable().default(null),
  gridBenefitPercent: positive,
  fees: nonnegativeCharge,
  taxNotes: text,
})

const periodSchema = z
  .object({
    from: date.nullable(),
    observedFrom: date.nullable(),
    through: date.nullable(),
    invoiceMonth: month.nullable().default(null),
    retail: retailSchema,
    network: networkSchema,
    export: exportSchema,
  })
  .refine((value) => !value.from || !value.through || value.from <= value.through)
export type Contract = z.infer<typeof periodSchema>

const batterySchema = z
  .object({
    manufacturer: text,
    model: text,
    nominal: positive,
    usable: positive,
    depthOfDischarge: percent.default(null),
    chargePower: positive,
    dischargePower: positive,
    minSoc: percent,
    maxSoc: percent,
    efficiencyModel: z.enum(['roundTrip', 'separate']),
    chargeEfficiency: measure(z.number().positive().max(100)),
    dischargeEfficiency: measure(z.number().positive().max(100)),
    roundTrip: measure(z.number().positive().max(100)),
    wear: positive,
    currentSoc: percent,
    referenceCycles: measure(z.number().int().positive()).default(null),
    referenceRemainingCapacity: percent.default(null),
  })
  .refine(
    (value) =>
      (!value.minSoc || !value.maxSoc || value.minSoc.amount <= value.maxSoc.amount) &&
      (!value.nominal || !value.usable || value.usable.amount <= value.nominal.amount),
  )

const panelSchema = z.object({
  capacity: positive,
  count: measure(z.number().int().positive()),
  watts: positive,
  orientation: text,
  tilt: measure(z.number().min(0).max(90)),
  inverter: positive,
  losses: percent,
})
const inverterSchema = z.object({
  manufacturer: text,
  model: text,
  apparentPower: positive,
  phases: z.union([z.literal(1), z.literal(3)]).nullable(),
})
const emptyInverter = { manufacturer: '', model: '', apparentPower: null, phases: null } as const
const sek = z.number().nonnegative().multipleOf(0.01).nullable()
const batteryQuoteSchema = z.object({
  priceExcludingVat: sek,
  vat: sek,
  greenDeduction: sek,
})
export type BatteryQuote = z.infer<typeof batteryQuoteSchema>

const batteryInstallationSchema = z.object({
  installer: text,
  commissionedOn: date.nullable(),
  productWarrantyYears: measure(z.number().int().positive()),
  installationWarrantyYears: measure(z.number().int().positive()),
  quote: batteryQuoteSchema,
})
const emptyBatteryInstallation = {
  installer: '',
  commissionedOn: null,
  productWarrantyYears: null,
  installationWarrantyYears: null,
  quote: { priceExcludingVat: null, vat: null, greenDeduction: null },
} as const
const solarInstallationSchema = z.object({
  supplier: text,
  panelManufacturer: text,
  panelDesign: text,
  originalInverter: text,
  roofCovering: text,
  roofDeck: text,
  panelCount: z.number().int().positive().nullable(),
  panelWatts: z.number().positive().nullable(),
  capacityKwp: z.number().positive().nullable(),
  panelAreaM2: z.number().positive().nullable(),
  roofCount: z.number().int().positive().nullable(),
  fuseAmps: z.number().int().positive().nullable(),
  quote: z.object({
    validThrough: date.nullable(),
    roundedCapacityKwp: z.number().positive().nullable(),
    annualProductionKwh: z.number().nonnegative().nullable(),
    originalPriceIncludingVat: sek,
    discount: sek,
    discountedPrice: sek,
    greenDeduction: sek,
    netInvestment: sek,
    combinedNetInvestment: sek,
  }),
})

function emptySolarInstallation(): z.infer<typeof solarInstallationSchema> {
  return {
    supplier: '',
    panelManufacturer: '',
    panelDesign: '',
    originalInverter: '',
    roofCovering: '',
    roofDeck: '',
    panelCount: null,
    panelWatts: null,
    capacityKwp: null,
    panelAreaM2: null,
    roofCount: null,
    fuseAmps: null,
    quote: {
      validThrough: null,
      roundedCapacityKwp: null,
      annualProductionKwh: null,
      originalPriceIncludingVat: null,
      discount: null,
      discountedPrice: null,
      greenDeduction: null,
      netInvestment: null,
      combinedNetInvestment: null,
    },
  }
}

const householdSchema = z.object({
  heating: z.enum(['unknown', 'groundSource', 'other']).default('unknown'),
  yearly: positive,
  daily: positive,
  pattern: z.enum(['unknown', 'even', 'morningEvening', 'daytime']),
})

export const homeSettingsSchema = z.object({
  schemaVersion: z.literal(1),
  contracts: z
    .array(periodSchema)
    .min(1)
    .refine((values) => {
      const dates = values.map(({ from }) => from)
      return new Set(dates).size === dates.length
    }),
  battery: batterySchema,
  batteryInstallation: batteryInstallationSchema.default(() => ({
    ...emptyBatteryInstallation,
    quote: { ...emptyBatteryInstallation.quote },
  })),
  inverter: inverterSchema.default(emptyInverter),
  solarInstallation: solarInstallationSchema.default(emptySolarInstallation),
  panels: z.array(panelSchema).max(30),
  household: householdSchema,
  guide: z.object({ step: z.number().int().min(0).max(6), complete: z.boolean() }),
})
export type HomeSettings = z.infer<typeof homeSettingsSchema>
export type Panel = z.infer<typeof panelSchema>

export function emptyPanel(): Panel {
  return {
    capacity: null,
    count: null,
    watts: null,
    orientation: '',
    tilt: null,
    inverter: null,
    losses: null,
  }
}

export function emptyContract(): Contract {
  return {
    from: null,
    observedFrom: null,
    through: null,
    invoiceMonth: null,
    retail: {
      provider: '',
      product: '',
      model: 'unknown',
      hourlyModel: 'unknown',
      marketVat: null,
      markup: null,
      other: null,
      monthlyFee: null,
      monthlyFeeBasis: 'monthly',
      monthlyDiscount: null,
      monthlyDiscountThrough: null,
      fixedPrice: null,
      monthlyPrice: null,
      monthlyMonth: null,
    },
    network: {
      provider: '',
      region: '',
      subscription: '',
      fuse: null,
      profile: false,
      transfer: null,
      monthlyFee: null,
      tax: null,
      taxProfile: 'manual',
      timeModel: 'unknown',
      timeStart: null,
      timeEnd: null,
      timeTransfer: null,
      demandFee: null,
      demandTerms: '',
    },
    export: {
      buyer: '',
      product: '',
      networkProduct: '',
      model: 'unknown',
      hourlyModel: 'unknown',
      spotPercent: null,
      marketVat: null,
      markup: null,
      deduction: null,
      fixedPrice: null,
      gridBenefitModel: 'unknown',
      gridBenefit: null,
      gridBenefitMonth: null,
      gridBenefitPercent: null,
      fees: null,
      taxNotes: '',
    },
  }
}

export function emptyHome(): HomeSettings {
  return {
    schemaVersion: 1,
    contracts: [emptyContract()],
    battery: {
      manufacturer: '',
      model: '',
      nominal: null,
      usable: null,
      depthOfDischarge: null,
      chargePower: null,
      dischargePower: null,
      minSoc: null,
      maxSoc: null,
      efficiencyModel: 'roundTrip',
      chargeEfficiency: null,
      dischargeEfficiency: null,
      roundTrip: null,
      wear: null,
      currentSoc: null,
      referenceCycles: null,
      referenceRemainingCapacity: null,
    },
    batteryInstallation: {
      ...emptyBatteryInstallation,
      quote: { ...emptyBatteryInstallation.quote },
    },
    inverter: { ...emptyInverter },
    solarInstallation: emptySolarInstallation(),
    panels: [],
    household: { heating: 'unknown', yearly: null, daily: null, pattern: 'unknown' },
    guide: { step: 0, complete: false },
  }
}
