import Dexie from 'dexie'
import { createPinia, setActivePinia } from 'pinia'
import { describe, expect, it } from 'vitest'
import { installation } from '../../src/config/installation'
import { datedContract } from '../../src/domain/economics/prices'
import { database, SolsmartDatabase } from '../../src/services/database/database'
import { emptyHome, emptyPanel, homeSettingsSchema } from '../../src/domain/economics/settings'
import { useHomeSettingsStore } from '../../src/stores/homeSettings'
import { defaultPreferences } from '../../src/stores/preferences'
import { fixtureSnapshot } from '../fixtures/prices'

describe('schema v3 and local settings', () => {
  it('upgrades v2 without changing existing preferences, prices or source metadata', async () => {
    const name = 'migration-home-settings'
    const legacy = new Dexie(name)
    legacy.version(2).stores({
      userSettings: '&id',
      spotPrices: '&id,[area+date],startTime',
      priceDays: '&id,[area+date]',
    })
    const { intervals, ...snapshot } = fixtureSnapshot()
    const row = { ...intervals[0], date: snapshot.date }
    const meta = { ...snapshot, id: `${snapshot.area}:${snapshot.date}` }
    await legacy.table('userSettings').put({ id: 'preferences', value: defaultPreferences })
    await legacy.table('spotPrices').put(row)
    await legacy.table('priceDays').put(meta)
    legacy.close()
    const upgraded = new SolsmartDatabase(name)
    await upgraded.open()
    expect(upgraded.verno).toBe(5)
    expect(await upgraded.userSettings.get('preferences')).toEqual({
      id: 'preferences',
      value: defaultPreferences,
    })
    expect(await upgraded.spotPrices.get(row.id!)).toEqual(row)
    expect(await upgraded.priceDays.get(meta.id)).toEqual(meta)
    expect(await upgraded.homeSettings.count()).toBe(0)
    await upgraded.delete()
  })

  it('starts with the October terms and confirmed equipment, without saving defaults', async () => {
    await database.homeSettings.clear()
    setActivePinia(createPinia())
    const store = useHomeSettingsStore()
    await store.load()

    const contract = store.settings.contracts[0]
    expect(contract).toMatchObject({
      from: '2026-10-01',
      observedFrom: null,
      through: '2026-10-31',
      retail: {
        provider: 'E.ON Energilösningar',
        model: 'quarter',
        markup: { amount: 0.03 },
        monthlyDiscountThrough: '2027-09-30',
      },
      network: {
        provider: 'E.ON Energidistribution',
        profile: false,
        fuse: { amount: 16 },
        transfer: { amount: 0.2584 },
        demandFee: null,
      },
      export: { buyer: 'E.ON Energilösningar', gridBenefit: { amount: 0.1354 } },
    })
    expect(store.settings.battery).toMatchObject({
      manufacturer: 'Emaldo',
      model: 'Power Core AI 2',
      nominal: { amount: 15.36, quality: 'manual' },
      usable: { amount: 14.592, quality: 'estimated' },
      depthOfDischarge: { amount: 95, quality: 'estimated' },
      chargePower: { amount: 10, quality: 'estimated' },
      dischargePower: { amount: 10, quality: 'estimated' },
      minSoc: { amount: 5, quality: 'estimated' },
      maxSoc: { amount: 100, quality: 'estimated' },
      roundTrip: { amount: 90, quality: 'estimated' },
      referenceCycles: { amount: 6000, quality: 'estimated' },
      referenceRemainingCapacity: { amount: 70, quality: 'estimated' },
      currentSoc: null,
      wear: null,
    })
    expect(store.settings.batteryInstallation).toMatchObject({
      installer: 'Solarkraft',
      commissionedOn: null,
      productWarrantyYears: { amount: 10 },
      installationWarrantyYears: { amount: 10 },
      quote: { priceExcludingVat: 99370, vat: 24842.5, greenDeduction: 60243 },
    })
    expect(store.settings.inverter).toMatchObject({
      model: 'EM-INV-02',
      apparentPower: { amount: 10.8 },
      phases: 3,
    })
    expect(store.settings.solarInstallation).toMatchObject({
      supplier: 'E.ON',
      panelManufacturer: 'JA Solar',
      panelCount: 30,
      panelWatts: 395,
      capacityKwp: 11.85,
      roofCount: 2,
      originalInverter: 'Sungrow',
      quote: {
        validThrough: '2022-12-02',
        roundedCapacityKwp: 11.9,
        annualProductionKwh: 8464,
        netInvestment: 186073,
        combinedNetInvestment: 250042.5,
      },
    })
    expect(store.settings.panels).toEqual([emptyPanel(), emptyPanel()])
    expect(store.settings.household.yearly).toBeNull()
    expect(await database.homeSettings.count()).toBe(0)
  })

  it('reads legacy settings with explicit blanks and leaves the saved row intact', async () => {
    const data = emptyHome()
    const contract = data.contracts[0]!
    Reflect.deleteProperty(contract, 'invoiceMonth')
    for (const key of ['product', 'monthlyDiscount', 'monthlyDiscountThrough', 'monthlyFeeBasis'])
      Reflect.deleteProperty(contract.retail, key)
    for (const key of ['product', 'networkProduct', 'gridBenefitMonth'])
      Reflect.deleteProperty(contract.export, key)
    for (const key of ['depthOfDischarge', 'referenceCycles', 'referenceRemainingCapacity'])
      Reflect.deleteProperty(data.battery, key)
    data.battery.chargePower = { amount: 3, quality: 'manual' }
    Reflect.deleteProperty(data, 'batteryInstallation')
    Reflect.deleteProperty(data, 'inverter')
    Reflect.deleteProperty(data, 'solarInstallation')
    Reflect.deleteProperty(data.household, 'heating')
    await database.homeSettings.put({ id: 'home', value: data })
    setActivePinia(createPinia())
    const store = useHomeSettingsStore()
    await store.load()

    const expected = emptyHome()
    expected.battery.chargePower = { amount: 3, quality: 'manual' }
    expect(store.settings).toEqual(expected)
    expect(await database.homeSettings.get('home')).toEqual({ id: 'home', value: data })
  })

  it('restores current installation defaults while retaining past periods and unrelated data', async () => {
    const data = homeSettingsSchema.parse(installation.home)
    const [october, november] = data.contracts
    november!.retail.provider = 'Eget elbolag'
    const future = { ...november!, from: '2027-02-01' }
    data.contracts.push(future)
    data.battery.nominal = { amount: 12, quality: 'manual' }
    data.battery.usable = null
    data.battery.currentSoc = { amount: 50, quality: 'manual' }
    data.battery.wear = { amount: 0.2, quality: 'estimated' }
    data.batteryInstallation.commissionedOn = '2026-10-12'
    data.solarInstallation.panelCount = null
    data.panels = [emptyPanel()]
    data.panels[0]!.orientation = 'Sydväst'
    data.household.daily = { amount: 0, quality: 'estimated' }
    data.guide.step = 4
    const { intervals, ...snapshot } = fixtureSnapshot()
    const price = { ...intervals[0]!, date: snapshot.date }
    const priceDay = { ...snapshot, id: `${snapshot.area}:${snapshot.date}` }
    const preferences = { ...defaultPreferences, theme: 'dark' }
    await database.homeSettings.put({ id: 'home', value: data })
    await database.userSettings.put({ id: 'preferences', value: preferences })
    await database.spotPrices.put(price)
    await database.priceDays.put(priceDay)

    setActivePinia(createPinia())
    const store = useHomeSettingsStore()
    await store.load()
    expect(datedContract(store.settings.contracts, '2026-12-25')?.retail.provider).toBe(
      'Eget elbolag',
    )
    expect(store.settings.solarInstallation.panelCount).toBeNull()
    expect(await store.restoreInstallation('2026-12-25')).toBe(true)
    setActivePinia(createPinia())
    const restored = useHomeSettingsStore()
    await restored.load()

    expect(datedContract(restored.settings.contracts, '2026-10-31')).toEqual(october)
    expect(datedContract(restored.settings.contracts, '2026-12-24')).toEqual(november)
    expect(datedContract(restored.settings.contracts, '2026-12-25')).toMatchObject({
      from: '2026-12-25',
      retail: { provider: 'E.ON Energilösningar', markup: { amount: 0.03, quality: 'estimated' } },
    })
    expect(datedContract(restored.settings.contracts, '2027-02-01')).toEqual(future)
    expect(restored.settings.battery).toMatchObject({
      nominal: { amount: 15.36 },
      usable: { amount: 14.592 },
      currentSoc: data.battery.currentSoc,
      wear: data.battery.wear,
    })
    expect(restored.settings.batteryInstallation.commissionedOn).toBe('2026-10-12')
    expect(restored.settings.solarInstallation).toEqual(installation.home.solarInstallation)
    expect(restored.settings.panels).toEqual(data.panels)
    expect(restored.settings.household).toEqual(data.household)
    expect(restored.settings.guide).toEqual(data.guide)
    expect(await database.userSettings.get('preferences')).toEqual({
      id: 'preferences',
      value: preferences,
    })
    expect(await database.spotPrices.get(price.id)).toEqual(price)
    expect(await database.priceDays.get(priceDay.id)).toEqual(priceDay)
  })

  it('persists guide progress and validated equipment in a fresh store', async () => {
    await database.homeSettings.clear()
    setActivePinia(createPinia())
    const store = useHomeSettingsStore()
    const data = emptyHome()
    data.contracts[0]!.retail.provider = 'Eget elhandelsbolag'
    data.guide.step = 4
    data.household.daily = { amount: 0, quality: 'estimated' }
    expect(await store.save(data)).toBe(true)
    setActivePinia(createPinia())
    const next = useHomeSettingsStore()
    await next.load()
    expect(next.settings.contracts[0]?.retail.provider).toBe('Eget elhandelsbolag')
    expect(next.settings.contracts[0]?.network.provider).toBe('')
    expect(next.settings.guide.step).toBe(4)
    expect(next.settings.household.daily?.amount).toBe(0)
    data.battery.minSoc = { amount: 80, quality: 'manual' }
    data.battery.maxSoc = { amount: 20, quality: 'manual' }
    expect(await next.save(data)).toBe(false)
    expect(next.settings.battery.minSoc).toBeNull()
  })
})
