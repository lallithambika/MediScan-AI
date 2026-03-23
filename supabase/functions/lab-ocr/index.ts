// Supabase Edge Function: lab-ocr
// Backend-first lab extraction endpoint for Milestone 6.
// This function expects OCR text from an upstream extractor and normalizes it.

type LabTest = {
  test_name: string
  value: number | null
  unit: string | null
  date: string | null
}

const unitMapping: Record<string, string> = {
  "g/dl": "g/dL",
  "mg/dl": "mg/dL",
  "mmol/l": "mmol/L",
  "mEq/l": "mEq/L",
  "iu/ml": "IU/mL",
  "cells/ul": "cells/μL",
}

function normalizeUnit(unit: string | null): string | null {
  if (!unit) return null
  const cleaned = unit.trim().toLowerCase().replace(/\s+/g, "")
  return unitMapping[cleaned] ?? unit.trim()
}

function formatDateString(raw: string): string | null {
  const iso = raw.match(/(\d{4})-(\d{2})-(\d{2})/)
  if (iso) return iso[0]
  const dmy = raw.match(/(\d{2})[\/-](\d{2})[\/-](\d{4})/)
  if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`
  return null
}

function extractTests(text: string): LabTest[] {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

  const pattern = /([a-zA-Z][a-zA-Z\s()/-]{2,40})\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?)\s*([a-zA-Z/%°μµ]+(?:\/[a-zA-Z]+)?)?/i
  const tests: LabTest[] = []
  let currentDate: string | null = null

  for (const line of lines) {
    const dateMatch = line.match(/\b(\d{4}-\d{2}-\d{2}|\d{2}[\/-]\d{2}[\/-]\d{4}|\d{1,2}\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4})\b/i)
    if (dateMatch) {
      const maybeDate = dateMatch[1]
      const parsed = formatDateString(maybeDate)
      if (parsed) {
        currentDate = parsed
      }
    }

    const match = line.match(pattern)
    if (!match) continue

    const testName = match[1].trim().toLowerCase()
    const valueRaw = Number.parseFloat(match[2])
    const unit = normalizeUnit(match[3]?.trim() ?? null)

    tests.push({
      test_name: testName,
      value: Number.isFinite(valueRaw) ? valueRaw : null,
      unit,
      date: currentDate,
    })
  }

  return tests
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "content-type": "application/json" },
    })
  }

  try {
    const body = await req.json()
    const ocrText = String(body?.ocr_text ?? "")
    const tests = extractTests(ocrText)
    return new Response(JSON.stringify({ tests }), {
      status: 200,
      headers: { "content-type": "application/json" },
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown parsing error"
    return new Response(JSON.stringify({ error: message }), {
      status: 400,
      headers: { "content-type": "application/json" },
    })
  }
})
