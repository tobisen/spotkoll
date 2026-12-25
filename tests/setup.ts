import 'fake-indexeddb/auto'
import { beforeEach, vi } from 'vitest'

// Metadata validation must be deterministic even when tests run on another calendar date.
beforeEach(() => vi.setSystemTime(new Date('2026-12-25T12:10:00Z')))

if (typeof window !== 'undefined')
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
