export const STOCKHOLM = 'Europe/Stockholm'
const partsFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: STOCKHOLM,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

export function stockholmParts(time: number | Date) {
  return Object.fromEntries(partsFormatter.formatToParts(time).map((p) => [p.type, p.value]))
}
export function stockholmDate(time: number | Date = Date.now()): string {
  const p = stockholmParts(time)
  return `${p.year}-${p.month}-${p.day}`
}
export function validDate(date: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(Date.parse(`${date}T00:00:00Z`)) &&
    new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date
  )
}
export function addDays(date: string, days: number): string {
  if (!validDate(date)) throw new Error('Ogiltigt datum.')
  const d = new Date(`${date}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}
export function midnight(date: string): number {
  if (!validDate(date)) throw new Error('Ogiltigt datum.')
  const target = Date.parse(`${date}T00:00:00Z`)
  let guess = target
  for (let i = 0; i < 3; i++) {
    const p = stockholmParts(guess)
    const observed = Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}Z`)
    guess += target - observed
  }
  return guess
}
export function dayBounds(date: string) {
  return { start: midnight(date), end: midnight(addDays(date, 1)) }
}
export function intervalTime(iso: string): string {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: STOCKHOLM,
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'shortOffset',
  }).format(new Date(iso))
}
export function displayDate(date: string): string {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: STOCKHOLM,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(midnight(date)))
}
