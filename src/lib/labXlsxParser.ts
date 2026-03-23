import * as XLSX from "xlsx"

export type ParsedLabRow = {
  test_name: string
  value: number | null
  unit: string | null
  date: string | null
}

const nameCandidates = ["test", "test_name", "name", "investigation"]
const valueCandidates = ["value", "result", "reading"]
const unitCandidates = ["unit", "units"]
const dateCandidates = ["date", "observed_at", "report_date"]

function getValue(record: Record<string, unknown>, keys: string[]): unknown {
  const normalized = Object.fromEntries(Object.entries(record).map(([k, v]) => [k.toLowerCase().trim(), v]))
  for (const key of keys) {
    if (normalized[key] !== undefined) return normalized[key]
  }
  return undefined
}

export async function parseLabXlsx(file: File): Promise<ParsedLabRow[]> {
  const bytes = await file.arrayBuffer()
  const workbook = XLSX.read(bytes, { type: "array" })
  const rows: ParsedLabRow[] = []
  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName]
    const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: null })
    for (const row of jsonRows) {
      const rawName = getValue(row, nameCandidates)
      if (!rawName) continue
      const rawValue = getValue(row, valueCandidates)
      const rawUnit = getValue(row, unitCandidates)
      const rawDate = getValue(row, dateCandidates)
      rows.push({
        test_name: String(rawName).trim().toLowerCase(),
        value: rawValue === null || rawValue === undefined ? null : Number(rawValue),
        unit: rawUnit === null || rawUnit === undefined ? null : String(rawUnit).trim(),
        date: rawDate === null || rawDate === undefined ? null : String(rawDate).trim(),
      })
    }
  }
  return rows.filter((row) => row.test_name.length > 1)
}
