import { supabase } from "./supabase"
import { standardizeLabTest } from "./labStandardization"
import type { LabReport, LabTest } from "./types"

type LabReportRow = {
  id: string
  user_id: string
  source_type: "pdf" | "image" | "xlsx" | "manual"
  file_name?: string | null
  report_date?: string | null
  created_at: string
}

type LabTestRow = {
  id: string
  report_id: string
  user_id: string
  test_name: string
  value: number | null
  unit: string | null
  normalized_value: number | null
  normalized_unit: string | null
  status: "low" | "normal" | "high" | "invalid"
  observed_at?: string | null
  panel?: string | null
}

export async function createLabReport(input: {
  userId: string
  sourceType: "pdf" | "image" | "xlsx" | "manual"
  fileName?: string
  reportDate?: string
}): Promise<LabReport> {
  const { data, error } = await supabase
    .from("lab_reports")
    .insert({
      user_id: input.userId,
      source_type: input.sourceType,
      file_name: input.fileName,
      report_date: input.reportDate,
    })
    .select("*")
    .single<LabReportRow>()
  if (error) throw new Error("Failed to create lab report.")
  return mapLabReport(data)
}

export async function addLabTests(
  reportId: string,
  userId: string,
  tests: Array<{ test_name: string; value: number | null; unit: string | null; date: string | null }>,
): Promise<LabTest[]> {
  const rows = tests.map((test) =>
    standardizeLabTest({
      reportId,
      userId,
      testName: test.test_name,
      value: test.value,
      unit: test.unit,
      observedAt: test.date ?? undefined,
    }),
  )
  const { data, error } = await supabase
    .from("lab_tests")
    .insert(
      rows.map((row) => ({
        report_id: row.reportId,
        user_id: row.userId,
        test_name: row.testName,
        value: row.value,
        unit: row.unit,
        normalized_value: row.normalizedValue,
        normalized_unit: row.normalizedUnit,
        status: row.status,
        observed_at: row.observedAt,
        panel: row.panel,
      })),
    )
    .select("*")
    .returns<LabTestRow[]>()
  if (error) throw new Error("Failed to save lab tests.")
  return (data ?? []).map(mapLabTest)
}

export async function parseLabReportWithApi(ocrText: string): Promise<
  Array<{ test_name: string; value: number | null; unit: string | null; date: string | null }>
> {
  const { data, error } = await supabase.functions.invoke("lab-ocr", {
    body: { ocr_text: ocrText },
  })
  if (error) {
    // Fallback to client-side parsing when Edge Function is unavailable.
    return parseLabTextFallback(ocrText)
  }
  const tests = data?.tests ?? []
  if (!tests.length) {
    return parseLabTextFallback(ocrText)
  }
  return tests
}

export async function fetchLabData(userId: string): Promise<{ reports: LabReport[]; tests: LabTest[] }> {
  const [{ data: reports, error: reportError }, { data: tests, error: testError }] = await Promise.all([
    supabase.from("lab_reports").select("*").eq("user_id", userId).order("created_at", { ascending: false }).returns<LabReportRow[]>(),
    supabase.from("lab_tests").select("*").eq("user_id", userId).returns<LabTestRow[]>(),
  ])
  if (reportError || testError) throw new Error("Failed to load lab data.")
  return {
    reports: (reports ?? []).map(mapLabReport),
    tests: (tests ?? []).map(mapLabTest),
  }
}

function mapLabReport(row: LabReportRow): LabReport {
  return {
    id: row.id,
    userId: row.user_id,
    sourceType: row.source_type,
    fileName: row.file_name ?? undefined,
    reportDate: row.report_date ?? undefined,
    createdAt: row.created_at,
  }
}

function mapLabTest(row: LabTestRow): LabTest {
  return {
    id: row.id,
    reportId: row.report_id,
    userId: row.user_id,
    testName: row.test_name,
    value: row.value,
    unit: row.unit,
    normalizedValue: row.normalized_value,
    normalizedUnit: row.normalized_unit,
    status: row.status,
    observedAt: row.observed_at ?? undefined,
    panel: row.panel ?? undefined,
  }
}

function parseLabTextFallback(text: string): Array<{ test_name: string; value: number | null; unit: string | null; date: string | null }> {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
  const results: Array<{ test_name: string; value: number | null; unit: string | null; date: string | null }> = []
  let currentDate: string | null = null

  const pattern = /([a-zA-Z][a-zA-Z\s()/-]{2,40})\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?)\s*([a-zA-Z/%]+(?:\/[a-zA-Z]+)?)?/i
  for (const line of lines) {
    const dateMatch = line.match(/\b(\d{2})[-/](\d{2})[-/](\d{4})\b/)
    if (dateMatch) {
      currentDate = `${dateMatch[3]}-${dateMatch[2]}-${dateMatch[1]}`
    }
    const match = line.match(pattern)
    if (!match) continue
    const value = Number.parseFloat(match[2])
    results.push({
      test_name: match[1].trim().toLowerCase(),
      value: Number.isFinite(value) ? value : null,
      unit: match[3]?.trim() ?? null,
      date: currentDate,
    })
  }
  return results
}
