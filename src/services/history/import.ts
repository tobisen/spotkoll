import { stockholmParts, validDate } from '../../domain/spot-prices/time'
import {
  measurementSchema,
  type Measurement,
  type strategySchema,
} from '../../domain/history/models'
import type { z } from 'zod'

export type Cell = string | number | Date | null
export interface Sheet {
  name: string
  rows: Cell[][]
}

export function parseCsv(text: string): Cell[][] {
  const delimiter =
    (text.split(/\r?\n/, 1)[0]?.match(/;/g)?.length ?? 0) >
    (text.split(/\r?\n/, 1)[0]?.match(/,/g)?.length ?? 0)
      ? ';'
      : ','
  const rows: Cell[][] = []
  let row: Cell[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!
    if (ch === '"') {
      if (quoted && text[i + 1] === '"') {
        cell += '"'
        i++
      } else quoted = !quoted
    } else if (ch === delimiter && !quoted) {
      row.push(cell)
      cell = ''
    } else if ((ch === '\n' || ch === '\r') && !quoted) {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(cell)
      cell = ''
      if (row.some((value) => String(value).trim())) rows.push(row)
      row = []
    } else cell += ch
  }
  if (quoted) throw new Error('CSV-filen har ofullständiga citattecken.')
  row.push(cell)
  if (row.some((value) => String(value).trim())) rows.push(row)
  return rows
}

export async function readSheets(file: File): Promise<Sheet[]> {
  if (file.size > 5_000_000) throw new Error('Filen får vara högst 5 MB.')
  if (/\.csv$/i.test(file.name))
    return [{ name: 'CSV', rows: parseCsv((await file.text()).replace(/^\uFEFF/, '')) }]
  if (!/\.xlsx$/i.test(file.name)) throw new Error('Välj en CSV- eller XLSX-fil.')
  const Excel = await import('exceljs-next')
  const workbook = new Excel.Workbook()
  await workbook.xlsx.load(await file.arrayBuffer(), {
    maxEntryUncompressedSize: 20_000_000,
    maxTotalUncompressedSize: 40_000_000,
  })
  return workbook.worksheets.map((sheet) => {
    if (sheet.rowCount > 50000 || sheet.columnCount > 100)
      throw new Error('Arbetsbladet har för många rader eller kolumner.')
    const rows: Cell[][] = []
    sheet.eachRow({ includeEmpty: false }, (row) => {
      const values: Cell[] = []
      row.eachCell({ includeEmpty: true }, (cell, column) => {
        const value = cell.value
        values[column - 1] =
          value instanceof Date || typeof value === 'string' || typeof value === 'number'
            ? value
            : null
      })
      rows.push(values)
    })
    return { name: sheet.name, rows }
  })
}

export function parseTime(value: Cell): number {
  // Excel dates have no timezone. Preserve their displayed wall time.
  const text =
    value instanceof Date
      ? value.toISOString().slice(0, 16)
      : String(value ?? '')
          .trim()
          .replace(' ', 'T')
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/i.test(text)) {
    const time = Date.parse(text)
    if (validDate(text.slice(0, 10)) && Number.isFinite(time)) return time
  }
  const match = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::00)?$/.exec(text)
  if (!match || !validDate(match[1]!) || Number(match[2]) > 23 || Number(match[3]) > 59)
    throw new Error('Ogiltig tid. Ange datum och klockslag.')
  const local = Date.parse(`${match[1]}T${match[2]}:${match[3]}:00Z`)
  const choices = [local - 3600000, local - 7200000].filter((candidate) => {
    const p = stockholmParts(candidate)
    return (
      `${p.year}-${p.month}-${p.day}` === match[1] && p.hour === match[2] && p.minute === match[3]
    )
  })
  if (choices.length !== 1)
    throw new Error(
      'Tiden är tvetydig eller finns inte vid tidsomställningen. Ange tidszon, exempelvis +01:00.',
    )
  return choices[0]!
}

export function energy(value: Cell): number | null {
  if (value === null || String(value).trim() === '') return null
  const text = String(value).trim().replace(/\s/g, '').replace(',', '.')
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) throw new Error('Ogiltigt energivärde.')
  const valueNumber = Number(text)
  if (!Number.isFinite(valueNumber)) throw new Error('Ogiltigt energivärde.')
  return valueNumber
}
export function importRows(
  rows: Cell[][],
  columns: { time: number; bought: number; sold: number },
  minutes: number,
  strategy: z.infer<typeof strategySchema>,
  source: 'manual' | 'import' = 'import',
): Measurement[] {
  if (
    !Number.isInteger(minutes) ||
    minutes < 1 ||
    minutes > 60 ||
    columns.time < 0 ||
    columns.bought < -1 ||
    columns.sold < -1 ||
    (columns.bought === -1 && columns.sold === -1) ||
    columns.time === columns.bought ||
    columns.time === columns.sold ||
    (columns.bought >= 0 && columns.bought === columns.sold)
  )
    throw new Error('Välj olika kolumner och en giltig intervallängd.')
  if (rows.length > 50000) throw new Error('Filen har för många rader.')
  return rows.map((row, index) => {
    try {
      const start = parseTime(row[columns.time] ?? null)
      const end = start + minutes * 60000
      if (
        (stockholmParts(start).minute !== '00' &&
          Number(stockholmParts(start).minute) % minutes !== 0) ||
        stockholmParts(start).second !== '00' ||
        stockholmParts(start).day !== stockholmParts(end - 1).day
      )
        throw new Error('Intervallet måste ligga inom ett dygn och börja på en intervallgräns.')
      const startIso = new Date(start).toISOString(),
        endIso = new Date(end).toISOString()
      const bought = columns.bought < 0 ? null : energy(row[columns.bought] ?? null)
      const sold = columns.sold < 0 ? null : energy(row[columns.sold] ?? null)
      if (bought === null && sold === null) throw new Error('Ange köpt eller såld el.')
      return measurementSchema.parse({
        id: startIso,
        start: startIso,
        end: endIso,
        bought,
        sold,
        strategy,
        source,
      })
    } catch (error) {
      throw new Error(
        `Rad ${index + 2}: ${error instanceof Error ? error.message : 'Ogiltiga mätvärden.'}`,
        { cause: error },
      )
    }
  })
}
