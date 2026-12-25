import { describe, expect, it } from 'vitest'
import { installation } from '../../src/config/installation'
import { settleInvoice } from '../../src/domain/economics/invoice'

describe('E.ON invoice for October 2026', () => {
  it('reconciles the billed amounts, VAT per issuer and production credit to the öre', () => {
    const invoice = installation.history.octoberInvoice
    // Each line is the actual billed amount in öre, excluding VAT.
    const network = { lineAmountsOre: [51000, 23222, 32352], vatPercent: 25 }
    const retail = { lineAmountsOre: [109424, 4781, 2696, 5626, -5520], vatPercent: 25 }
    // The production price line already includes the sales markup.
    const production = { lineAmountsOre: [486, 5776], vatPercent: 0 }

    expect(settleInvoice([network], []).purchase).toEqual({
      netOre: 106574,
      vatOre: 26644,
      totalOre: 133218,
    })
    expect(settleInvoice([retail], []).purchase).toEqual({
      netOre: 117007,
      vatOre: 29252,
      totalOre: 146259,
    })
    expect(settleInvoice([network, retail], [production])).toEqual({
      purchase: {
        netOre: 223581,
        vatOre: 55896,
        totalOre: Math.round(invoice.purchaseSekIncludingVat * 100),
      },
      sale: {
        netOre: 6262,
        vatOre: 0,
        totalOre: Math.round(invoice.exportCompensationSek * 100),
      },
      amountDueOre: Math.round(invoice.amountDueSek * 100),
    })
  })
})
