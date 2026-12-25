import {
  emptyContract,
  emptyHome,
  emptyPanel,
  type Charge,
  type Contract,
  type Measure,
  type Vat,
} from '../domain/economics/settings'
import { eonNetwork, eonRetail } from '../services/profiles/profiles'

const vat25: Vat = { mode: 'excluded', percent: 25 }
const vat0: Vat = { mode: 'none', percent: 0 }
const measured = (amount: number): Measure => ({ amount, quality: 'manual' })
const estimated = (amount: number): Measure => ({ amount, quality: 'estimated' })
const charge = (amount: number, vat = vat25): Charge => ({ ...measured(amount), vat })
const carryCharge = (previous: Charge | null): Charge | null =>
  previous && { ...previous, quality: 'estimated' }

// Only publish non-sensitive figures provided from the October 2026 invoice.
const invoice = {
  period: { from: '2026-10-01', through: '2026-10-31' },
  importedKwh: 899,
  exportedKwh: 36,
  purchaseSekIncludingVat: 2794.77,
  exportCompensationSek: 62.62,
  amountDueSek: 2732.15,
} as const
const annualRetailFeeOre = 66_240
const home = emptyHome()
const october = home.contracts[0]!
Object.assign(october, invoice.period)
Object.assign(october.retail, {
  provider: eonRetail.name,
  product: 'Kvartspris tillsvidare Fossilfri el',
  model: 'quarter',
  marketVat: vat25,
  other: charge(0.0532),
  markup: charge(0.03),
  monthlyFee: charge(annualRetailFeeOre / 12 / 100),
  monthlyFeeBasis: 'annualAverage',
  monthlyDiscount: charge(55.2),
  monthlyDiscountThrough: '2027-09-30',
} satisfies Partial<typeof october.retail>)
Object.assign(october.network, {
  provider: eonNetwork.name,
  region: 'Syd',
  subscription: 'high',
  fuse: measured(16),
  transfer: charge(0.2584),
  tax: charge(0.36),
  monthlyFee: charge(510),
  timeModel: 'flat',
  demandTerms: 'Ingen effektavgift specificeras på oktoberfakturan 2026.',
} satisfies Partial<typeof october.network>)
Object.assign(october.export, {
  buyer: eonRetail.name,
  product: 'Elproduktion Spotpris inkl. påslag 2 öre/kWh',
  networkProduct: 'Elproduktion Max 63 A o 43,5 kW, område Syd/Sthlm',
  model: 'quarter',
  spotPercent: measured(100),
  marketVat: vat0,
  markup: charge(0.02, vat0),
  gridBenefitModel: 'monthlyAverage',
  gridBenefit: charge(0.1354, vat0),
  gridBenefitMonth: invoice.period.from.slice(0, 7),
} satisfies Partial<typeof october.export>)

const currentDefaults = emptyContract()
const currentContract = {
  ...currentDefaults,
  from: '2026-11-01',
  invoiceMonth: invoice.period.from.slice(0, 7),
  retail: {
    ...october.retail,
    markup: carryCharge(october.retail.markup),
    other: carryCharge(october.retail.other),
    monthlyFee: carryCharge(october.retail.monthlyFee),
  },
  network: {
    ...currentDefaults.network,
    provider: october.network.provider,
    region: october.network.region,
    subscription: october.network.subscription,
    fuse: october.network.fuse,
    profile: true,
    taxProfile: 'standard',
  },
  export: {
    ...october.export,
    spotPercent: estimated(100),
    markup: carryCharge(october.export.markup),
    deduction: { ...estimated(0), vat: vat0 },
    fees: { ...estimated(0), vat: vat0 },
    gridBenefitModel: 'fixed',
    gridBenefit: carryCharge(october.export.gridBenefit),
    gridBenefitMonth: null,
  },
} satisfies Contract
home.contracts.push(currentContract)

Object.assign(home.battery, {
  manufacturer: 'Emaldo',
  model: 'Power Core AI 2',
  nominal: measured(15.36),
  usable: estimated(14.592),
  depthOfDischarge: estimated(95),
  chargePower: estimated(10),
  dischargePower: estimated(10),
  roundTrip: estimated(90),
  minSoc: estimated(5),
  maxSoc: estimated(100),
  referenceCycles: estimated(6000),
  referenceRemainingCapacity: estimated(70),
} satisfies Partial<typeof home.battery>)
home.batteryInstallation = {
  installer: 'Solarkraft',
  commissionedOn: null,
  productWarrantyYears: measured(10),
  installationWarrantyYears: measured(10),
  quote: {
    priceExcludingVat: 99370,
    vat: 24842.5,
    greenDeduction: 60243,
  },
}
home.inverter = {
  manufacturer: 'Emaldo',
  model: 'EM-INV-02',
  apparentPower: measured(10.8),
  phases: 3,
}
home.solarInstallation = {
  supplier: 'E.ON',
  panelManufacturer: 'JA Solar',
  panelDesign: 'Svart',
  originalInverter: 'Sungrow',
  roofCovering: 'Betongpannor/tegel',
  roofDeck: 'Råspont',
  panelCount: 30,
  panelWatts: 395,
  capacityKwp: 11.85,
  panelAreaM2: 59,
  roofCount: 2,
  fuseAmps: 16,
  quote: {
    validThrough: '2022-12-02',
    roundedCapacityKwp: 11.9,
    annualProductionKwh: 8464,
    originalPriceIncludingVat: 222757,
    discount: 5000,
    discountedPrice: 217757,
    greenDeduction: 31684,
    netInvestment: 186073,
    combinedNetInvestment: 250042.5,
  },
}
home.panels = [emptyPanel(), emptyPanel()]
home.household.heating = 'groundSource'

export const installation = {
  location: {
    plantName: 'Min villa',
    city: 'Växjö',
    area: 'SE4',
  },
  home,
  currentContract,
  batteryProduct: {
    manufacturer: 'Emaldo',
    model: 'Power Core AI 2',
    systemModel: 'EM-SYS-WH-02',
    inverterModel: 'EM-INV-02',
    batteryModuleModel: 'EM-BAT-02',
    verifiedOn: '2026-12-25',
    source: 'https://framerusercontent.com/assets/2Q8kdM4R1mhqKr3nL31dCNcF5sE.pdf',
    chemistry: 'LiFePO4 (LFP)',
    maxModules: 3,
    moduleKwh: 5.12,
    nominalVoltage: 51.2,
    maxChargeCurrent: 200,
    maxDischargeCurrent: 200,
    inverterMaxEfficiency: 97,
    inverterEuropeanEfficiency: 96,
  },
  history: {
    actual: [
      { from: '2025-01-01', through: '2025-12-31', importedKwh: 8959 },
      {
        from: '2026-01-01',
        through: '2026-10-31',
        importedKwh: 7470,
        exportedKwh: 5940,
        exportCompensationSek: 4215.5,
      },
    ],
    forecast: [{ from: '2026-01-01', through: '2026-12-31', importedKwh: 9888 }],
    octoberInvoice: invoice,
  },
} as const
