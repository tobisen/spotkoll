interface InvoiceSection {
  /** Billed lines excluding VAT, in whole öre. Rebates reduce the section. */
  lineAmountsOre: readonly number[]
  vatPercent: number
}

function sumSections(sections: readonly InvoiceSection[]) {
  let netOre = 0
  let vatOre = 0
  for (const section of sections) {
    const sectionNet = section.lineAmountsOre.reduce((sum, amount) => sum + amount, 0)
    netOre += sectionNet
    // Round VAT separately for each issuer and rate, including net credit sections.
    vatOre += Math.sign(sectionNet) * Math.round((Math.abs(sectionNet) * section.vatPercent) / 100)
  }
  return { netOre, vatOre, totalOre: netOre + vatOre }
}

export function settleInvoice(
  purchases: readonly InvoiceSection[],
  compensation: readonly InvoiceSection[],
) {
  const purchase = sumSections(purchases)
  const sale = sumSections(compensation)
  return { purchase, sale, amountDueOre: purchase.totalOre - sale.totalOre }
}
