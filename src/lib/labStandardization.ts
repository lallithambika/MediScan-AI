import { LAB_REFERENCE_RANGES } from "./labReferenceRanges"
import type { LabTest } from "./types"

function normalizeUnit(value: number, unit: string): { normalizedValue: number; normalizedUnit: string } {
  const lower = unit.toLowerCase()
  if (lower === "g") return { normalizedValue: value * 1000, normalizedUnit: "mg" }
  if (lower === "mmol") return { normalizedValue: value * 18, normalizedUnit: "mg/dL" }
  return { normalizedValue: value, normalizedUnit: unit }
}

export function classifyLabValue(testName: string, value: number | null): "low" | "normal" | "high" | "invalid" {
  if (value === null || Number.isNaN(value)) return "invalid"
  const key = testName.toLowerCase()
  const range = LAB_REFERENCE_RANGES[key]
  if (!range) return "invalid"
  if (value < range.low) return "low"
  if (value > range.high) return "high"
  return "normal"
}

export function standardizeLabTest(input: {
  reportId: string
  userId: string
  testName: string
  value: number | null
  unit: string | null
  observedAt?: string
}): Omit<LabTest, "id"> {
  const safeUnit = input.unit ?? LAB_REFERENCE_RANGES[input.testName.toLowerCase()]?.defaultUnit ?? null
  const converted = safeUnit && input.value !== null ? normalizeUnit(input.value, safeUnit) : null
  const normalizedValue = converted ? converted.normalizedValue : input.value
  const normalizedUnit = converted ? converted.normalizedUnit : safeUnit
  const status = classifyLabValue(input.testName, normalizedValue)
  const panel = LAB_REFERENCE_RANGES[input.testName.toLowerCase()]?.panel ?? "other"

  return {
    reportId: input.reportId,
    userId: input.userId,
    testName: input.testName,
    value: input.value,
    unit: safeUnit,
    normalizedValue,
    normalizedUnit,
    status,
    observedAt: input.observedAt,
    panel,
  }
}
