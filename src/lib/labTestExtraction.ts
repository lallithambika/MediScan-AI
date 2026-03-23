/**
 * Lab Test Extraction Utility
 * Robust extraction of lab test values from OCR text
 * Handles multiple formats: "Test: 100 mg/dL", "Test 100mg/dL", "Test\t100\tmg/dL", etc.
 */

import { getLabReference } from "./labReferenceRanges"

export interface ExtractedLabTest {
  testName: string
  value: number | null
  unit: string | null
  date: string | null
  confidence: number
}

/**
 * Comprehensive regex patterns for lab test parsing
 * Handles multiple formats and variations
 */
const LAB_PATTERNS = [
  // Pattern 1: "Test Name: 123.45 unit" (with colon)
  /^[\s]*([a-zA-Z][a-zA-Z\s\(\)\/\-]{2,50})\s*:\s*([0-9]+(?:\.[0-9]+)?)\s*([a-zA-Z%\/\-]{1,20})?/mi,

  // Pattern 2: "Test Name - 123.45 unit" (with dash)
  /^[\s]*([a-zA-Z][a-zA-Z\s\(\)\/\-]{2,50})\s*[-–]\s*([0-9]+(?:\.[0-9]+)?)\s*([a-zA-Z%\/\-]{1,20})?/mi,

  // Pattern 3: "Test Name\t123.45\tunit" (with tabs)
  /^[\s]*([a-zA-Z][a-zA-Z\s\(\)\/\-]{2,50})\t([0-9]+(?:\.[0-9]+)?)\t([a-zA-Z%\/\-]{1,20})?/mi,

  // Pattern 4: "Test Name 123.45unit" (no space between value and unit)
  /^[\s]*([a-zA-Z][a-zA-Z\s\(\)\/\-]{2,50})\s+([0-9]+(?:\.[0-9]+)?)([a-zA-Z%\/]{1,20})/mi,

  // Pattern 5: "Test Name (unit): value" (reversed)
  /^[\s]*([a-zA-Z][a-zA-Z\s\(\)\/\-]{2,50})\s*(?:\(([a-zA-Z%\/\-]{1,20})\))?\s*:\s*([0-9]+(?:\.[0-9]+)?)/mi,
]

/**
 * Extract date from text (DD/MM/YYYY, MM/DD/YYYY, YYYY-MM-DD, etc.)
 */
function extractDate(text: string): string | null {
  const datePatterns = [
    // ISO format: YYYY-MM-DD
    /\b(\d{4})[-\/](\d{2})[-\/](\d{2})\b/,
    // DD/MM/YYYY or MM/DD/YYYY
    /\b(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})\b/,
    // Month name format: 22 Mar 2026, March 22, 2026
    /\b(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{4})\b/i,
  ]

  for (const pattern of datePatterns) {
    const match = text.match(pattern)
    if (match) {
      if (pattern === datePatterns[0]) {
        // ISO: YYYY-MM-DD
        return `${match[1]}-${match[2]}-${match[3]}`
      } else if (pattern === datePatterns[1]) {
        // Try to detect DD/MM or MM/DD format
        const d1 = parseInt(match[1], 10)
        const year = match[3]
        // If first number > 12, it must be DD/MM
        if (d1 > 12) {
          return `${year}-${match[2]}-${match[1]}`
        }
        // Default to MM/DD
        return `${year}-${match[1]}-${match[2]}`
      } else if (pattern === datePatterns[2]) {
        // Month name format
        const day = match[1].padStart(2, "0")
        const monthNames: Record<string, string> = {
          jan: "01", feb: "02", mar: "03", apr: "04",
          may: "05", jun: "06", jul: "07", aug: "08",
          sep: "09", oct: "10", nov: "11", dec: "12",
        }
        const month = monthNames[match[2].slice(0, 3).toLowerCase()] || "01"
        return `${match[3]}-${month}-${day}`
      }
    }
  }

  return null
}

/**
 * Normalize unit strings (remove extra spaces, consolidate variations)
 */
function normalizeUnit(unit: string | null | undefined): string | null {
  if (!unit) return null

  const normalized = unit
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "")
    .replace(/microgram/g, "mcg")
    .replace(/micromol/g, "micromol")
    .replace(/milligram/g, "mg")
    .replace(/milliunit/g, "mu")
    .replace(/international/g, "iu")

  return normalized || null
}

/**
 * Normalize test name (remove parentheses, consolidate variations)
 */
function normalizeName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/\([^)]*\)/g, "") // Remove (content)
    .trim()
    .replace(/\s+/g, "_")
}

/**
 * Calculate confidence score for extracted test
 * Based on whether reference range exists and value is reasonable
 */
function calculateConfidence(
  testName: string,
  value: number | null,
  unit: string | null,
): number {
  let score = 50 // Base score

  // Reference range exists
  const ref = getLabReference(testName)
  if (ref) {
    // Value is within critical range
    if (
      value !== null &&
      ((ref.criticalLow && value >= ref.criticalLow) ||
        !ref.criticalLow) &&
      ((ref.criticalHigh && value <= ref.criticalHigh) ||
        !ref.criticalHigh)
    ) {
      score += 30
    } else {
      score += 15
    }

    // Unit matches
    if (unit && normalizeUnit(unit) === ref.defaultUnit) {
      score += 20
    } else if (unit && (ref.altUnits?.includes(unit) || false)) {
      score += 15
    } else if (unit) {
      score += 5
    }
  }

  // Value is numeric and reasonable (not obviously wrong)
  if (value !== null && value >= 0 && value < 10000) {
    score += 5
  }

  return Math.min(100, score)
}

/**
 * Extract all lab tests from OCR text
 * Returns structured test data with confidence scoring
 */
export function extractLabTestsFromText(text: string): ExtractedLabTest[] {
  if (!text || text.trim().length === 0) {
    return []
  }

  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)

  const tests: ExtractedLabTest[] = []
  let currentDate: string | null = null
  const seenTests = new Set<string>() // Avoid duplicates

  for (const line of lines) {
    // Try to extract date
    const dateMatch = extractDate(line)
    if (dateMatch) {
      currentDate = dateMatch
      continue
    }

    // Try each pattern
    for (const pattern of LAB_PATTERNS) {
      const match = line.match(pattern)
      if (!match) continue

      const rawName = match[1]?.trim()
      const rawValue = match[2]
      const rawUnit = match[3]

      if (!rawName || !rawValue) continue

      const testName = normalizeName(rawName)
      const value = parseFloat(rawValue)

      // Skip if invalid value
      if (Number.isNaN(value)) continue

      // Skip common false positives
      if (
        testName.includes("date") ||
        testName.includes("time") ||
        testName.includes("page") ||
        testName.includes("note")
      ) {
        continue
      }

      const unit = normalizeUnit(rawUnit)
      const confidence = calculateConfidence(rawName, value, unit)

      // Skip low confidence tests (likely false positives)
      if (confidence < 30) continue

      // Check for duplicates (same test name and value)
      const testKey = `${testName}:${value}`
      if (seenTests.has(testKey)) continue

      seenTests.add(testKey)

      tests.push({
        testName: rawName, // Keep original for display
        value,
        unit,
        date: currentDate,
        confidence,
      })

      break // Only use first matching pattern
    }
  }

  // Sort by confidence (highest first)
  return tests.sort((a, b) => b.confidence - a.confidence)
}

/**
 * Extract tests using multiple passes
 * 1. Primary: Full line patterns
 * 2. Secondary: Inline patterns
 * 3. Fallback: Simple patterns
 */
export function extractLabTestsMultiPass(text: string): ExtractedLabTest[] {
  // Primary pass (structured line patterns)
  const primary = extractLabTestsFromText(text)

  // If we found tests, return them
  if (primary.length > 3) {
    return primary
  }

  // Secondary pass: Try to find simple patterns within lines
  const fallback: ExtractedLabTest[] = []
  const pattern = /([a-zA-Z\s]{3,30})\s*[:\-]?\s*(\d+\.?\d*)\s*([a-zA-Z%/]+)?/g

  for (const match of text.matchAll(pattern)) {
    const testName = match[1].trim()
    const value = parseFloat(match[2])

    if (Number.isNaN(value)) continue

    const unit = match[3] ? normalizeUnit(match[3]) : null
    const confidence = calculateConfidence(testName, value, unit)

    if (confidence > 40) {
      fallback.push({
        testName,
        value,
        unit,
        date: extractDate(text),
        confidence,
      })
    }
  }

  return primary.length > 0 ? primary : fallback
}

/**
 * Extract with strict validation (for high-confidence extraction)
 * Only returns tests that exist in reference ranges
 */
export function extractLabTestsStrict(text: string): ExtractedLabTest[] {
  const tests = extractLabTestsFromText(text)

  return tests.filter((test) => {
    const ref = getLabReference(test.testName)
    return ref !== null && test.confidence > 60
  })
}
