export type PriceErrorKind = 'missing' | 'network' | 'timeout' | 'invalid' | 'aborted'
export class PriceError extends Error {
  readonly kind: PriceErrorKind
  readonly status?: number
  constructor(kind: PriceErrorKind, message: string, status?: number) {
    super(message)
    this.kind = kind
    this.status = status
  }
}

export async function fetchJson(
  url: string,
  options: {
    signal?: AbortSignal
    timeoutMs?: number
    retries?: number
    fetcher?: typeof fetch
  } = {},
): Promise<unknown> {
  const { signal, timeoutMs = 8000, retries = 2, fetcher = fetch } = options
  for (let attempt = 0; ; attempt++) {
    const controller = new AbortController()
    let timedOut = false
    const abort = () => controller.abort()
    if (signal?.aborted) throw new PriceError('aborted', 'Hämtningen avbröts.')
    signal?.addEventListener('abort', abort, { once: true })
    const timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, timeoutMs)
    let retry: boolean
    try {
      const response = await fetcher(url, {
        signal: controller.signal,
        credentials: 'omit',
        cache: 'no-store',
      })
      if (response.status === 404)
        throw new PriceError('missing', 'Inga publicerade priser finns för det valda dygnet.', 404)
      if (!response.ok)
        throw new PriceError(
          'network',
          'Pristjänsten är inte tillgänglig just nu.',
          response.status,
        )
      const text = await response.text()
      if (text.length > 500_000) throw new PriceError('invalid', 'Prisfilen är för stor.')
      try {
        return JSON.parse(text) as unknown
      } catch {
        throw new PriceError('invalid', 'Pristjänsten skickade en ogiltig prisfil.')
      }
    } catch (e) {
      const error = signal?.aborted
        ? new PriceError('aborted', 'Hämtningen avbröts.')
        : timedOut
          ? new PriceError('timeout', 'Pristjänsten svarade inte i tid.')
          : e instanceof PriceError
            ? e
            : new PriceError('network', 'Det gick inte att nå pristjänsten.')
      retry =
        attempt < retries &&
        (error.kind === 'timeout' ||
          (error.kind === 'network' && (error.status === undefined || error.status >= 500)))
      if (!retry) throw error
    } finally {
      clearTimeout(timer)
      signal?.removeEventListener('abort', abort)
    }
    if (retry)
      await new Promise<void>((resolve, reject) => {
        const stop = () => {
          clearTimeout(delay)
          signal?.removeEventListener('abort', stop)
          reject(new PriceError('aborted', 'Hämtningen avbröts.'))
        }
        const delay = setTimeout(
          () => {
            signal?.removeEventListener('abort', stop)
            resolve()
          },
          300 * 2 ** attempt,
        )
        signal?.addEventListener('abort', stop, { once: true })
        if (signal?.aborted) stop()
      })
  }
}
