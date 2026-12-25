import { describe, expect, it } from 'vitest'
import { formatPrice, stockholmTime } from '../../src/utils/format'

describe('Swedish presentation', () => {
  it('converts only at presentation and supports negative values', () => {
    expect(formatPrice(0.284, 'ore')).toBe('28,4')
    expect(formatPrice(0.284, 'sek')).toBe('0,284')
    expect(formatPrice(-0.02, 'ore')).toBe('−2,0')
  })
  it('uses Stockholm time regardless of the runtime timezone', () => {
    expect(stockholmTime('2026-06-15T12:00:00Z')).toBe('14:00')
    expect(stockholmTime('2026-12-15T12:00:00Z')).toBe('13:00')
  })
})
