import { z } from 'zod'
import { retailSchema } from '../../domain/economics/settings'
import networkJson from './eon-network.json'
import taxJson from './swedish-tax.json'
import retailJson from './eon-retail.json'

const period = z.object({ from: z.iso.date(), through: z.iso.date() })
const metadata = z.object({
  schemaVersion: z.literal(1),
  verifiedAt: z.iso.date(),
  source: z.url(),
})
export const networkProfiles = metadata
  .extend({
    vatPercent: z.number(),
    profiles: z.array(
      period.extend({
        provider: z.string(),
        region: z.string(),
        plans: z.array(
          z.object({
            subscription: z.string(),
            fuse: z.number().int().positive(),
            transfer: z.number().nonnegative(),
            monthlyFee: z.number().nonnegative(),
          }),
        ),
      }),
    ),
  })
  .parse(networkJson)

export const taxProfiles = metadata
  .extend({
    vatPercent: z.number(),
    profiles: z.array(period.extend({ standard: z.number(), reduced: z.number() })),
  })
  .parse(taxJson)

export const eonRetail = metadata
  .extend({
    id: z.string(),
    name: z.string(),
    from: z.iso.date(),
    through: z.iso.date().nullable(),
    exportSource: z.url(),
    exportInformation: z.url(),
    models: z.array(retailSchema.shape.model),
  })
  .parse(retailJson)

export const eonNetwork = {
  id: 'eon-network',
  name: 'E.ON Energidistribution',
  exportSource: 'https://www.eon.se/el/elnat/salja-el',
  effectSource: 'https://www.eon.se/el/elnat/effekt',
}
