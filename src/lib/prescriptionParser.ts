/**
 * Prescription Parsing Engine
 * Extracts structured medicine data from raw OCR text
 * Handles: dosage, frequency, and field normalization
 */

export interface ParsedMedicine {
  name: string
  dosage: string
  frequency: string
  route?: string // oral, topical, injection, etc
}

import { validateMedicine } from "./medicineDataset"

export interface ParsedPrescription {
  medicines: ParsedMedicine[]
  patientName?: string
  doctorName?: string
  rawText: string
  errors?: string[]
}

/**
 * Normalize medicine name (remove formulation keywords)
 */
function normalizeMedicineName(name: string): string {
  return name
    .replace(/\b(tablet|tab|capsule|cap|caplet|ointment|gel|syrup|solution|suspension|injection|drops|cream|lotion)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim()
}

/**
 * Extract dosage strings like "500mg", "1g", "10ml", "2 tabs"
 */
function extractDosage(text: string): string | null {
  // Match patterns: number + unit (mg, g, ml, tabs, etc)
  const dosagePattern = /(\d+(?:\.\d+)?)\s*(?:x\s*)?(\d+(?:\.\d+)?)?\s*(mg|gm|g|ml|mcg|iu|units|tablet|tab|capsule|cap|caplet)/i
  const match = text.match(dosagePattern)
  
  if (match) {
    const amount = match[1]
    const multiplier = match[3]
    const unit = match[4]
    
    // Handle "2x500mg" -> "500mg" or "1000mg"
    if (multiplier) {
      const total = parseFloat(amount) * parseFloat(multiplier)
      return `${total}${unit}`
    }
    
    return `${amount}${unit}`
  }
  
  return null
}

/**
 * Normalize frequency text to standard format
 * Handles: OD, BD, TDS, once daily, twice daily, morning/night, etc
 */
function normalizeFrequency(frequencyText: string): string {
  const freq = frequencyText.toLowerCase().trim()
  
  // Standard abbreviations
  const abbreviationMap: Record<string, string> = {
    "od": "1 time daily",
    "bd": "2 times daily",
    "tds": "3 times daily",
    "qid": "4 times daily",
    "sos": "as needed",
    "stat": "immediately",
    "hs": "at bedtime",
  }
  
  // Check abbreviations first
  for (const [abbr, full] of Object.entries(abbreviationMap)) {
    if (freq === abbr || freq.startsWith(abbr + " ") || freq.startsWith(abbr + ".")) {
      return full
    }
  }
  
  // Text-based patterns as array of tuples
  const textPatterns: Array<[RegExp, string]> = [
    [/once\s+(?:a\s+)?day|once\s+daily|single|1x/i, "1 time daily"],
    [/twice\s+(?:a\s+)?day|twice\s+daily|2x/i, "2 times daily"],
    [/thrice\s+(?:a\s+)?day|thrice\s+daily|three\s+times|3x/i, "3 times daily"],
    [/four\s+times|4x|qid/i, "4 times daily"],
    [/every\s+(?:6|6)\s*(?:hours|hrs)/i, "every 6 hours"],
    [/every\s+(?:8|8)\s*(?:hours|hrs)/i, "every 8 hours"],
    [/every\s+(?:12|12)\s*(?:hours|hrs)/i, "every 12 hours"],
    [/before\s+(?:food|meals?)/i, "before food"],
    [/after\s+(?:food|meals?)/i, "after food"],
    [/with\s+(?:food|meals?)/i, "with food"],
    [/morning\s+(?:and\s+)?evening/i, "morning and evening"],
    [/at\s+(?:bed|night|sleep)/i, "at bedtime"],
  ]
  
  // Try to match text patterns
  for (const [pattern, replacement] of textPatterns) {
    if (pattern.test(freq)) {
      return replacement
    }
  }
  
  // If no match, return as-is if it's reasonable
  if (freq.length > 0 && freq.length < 50) {
    return freq
  }
  
  return "Not specified"
}

/**
 * Extract route of administration (oral, topical, injection)
 */
function extractRoute(text: string): string | undefined {
  const routePatterns: Array<[RegExp, string]> = [
    [/\b(oral|by\s+mouth|po|p\.o\.)\b/i, "oral"],
    [/\b(topical|external|apply)\b/i, "topical"],
    [/\b(injection|iv|im|sc)\b/i, "injection"],
    [/\b(inhalation|inhale|aerosol)\b/i, "inhalation"],
    [/\b(eye|ophthalmic)\b/i, "eye"],
    [/\b(ear|otic)\b/i, "ear"],
    [/\b(nose|nasal)\b/i, "nasal"],
    [/\b(sublingual|under\s+tongue)\b/i, "sublingual"],
  ]
  
  for (const [pattern, route] of routePatterns) {
    if (pattern.test(text)) {
      return route
    }
  }
  
  return undefined
}

/**
 * Fallback function to extract medicine names from raw text using database lookup
 */
function extractMedicinesFromRawText(rawText: string): ParsedMedicine[] {
  console.info("Running fallback medicine extraction")
  const medicines: ParsedMedicine[] = []
  const lines = rawText.split(/[\n\r]/).filter((line) => line.trim().length > 0)
  const processedNames = new Set<string>()

  console.info(`Processing ${lines.length} lines for fallback extraction`)
  
  for (const line of lines) {
    const trimmed = line.trim()

    // Skip very short lines or obvious non-medicine lines
    if (trimmed.length < 3 || trimmed.match(/^(patient|doctor|dr|date|signature|address|phone|age|sex|weight|height)/i)) {
      continue
    }

    // Clean the line: remove common prescription formatting
    let cleanLine = trimmed
      .replace(/^\d+\.\s*/, '') // Remove numbering like "1. "
      .replace(/\s*\d+\s*(mg|gm|g|ml|mcg|iu|tablet|tab|capsule|cap|caplet)/gi, '') // Remove dosage
      .replace(/\s*(od|bd|tds|sos|once|twice|thrice|daily|morning|evening|night)/gi, '') // Remove frequency
      .replace(/[^\w\s-]/g, ' ') // Remove special characters except hyphens
      .replace(/\s+/g, ' ') // Normalize spaces
      .trim()

    // Try different substrings of the cleaned line
    const words = cleanLine.split(/\s+/)
    for (let i = 0; i < words.length; i++) {
      for (let j = i + 1; j <= words.length; j++) {
        const candidate = words.slice(i, j).join(' ').toLowerCase()

        if (candidate.length < 3 || processedNames.has(candidate)) continue

        const validation = validateMedicine(candidate)
        if (validation.status !== "not_found") {
          const medicineName = validation.medicine?.name || candidate

          if (!processedNames.has(medicineName.toLowerCase())) {
            console.info(`Fallback found medicine: "${medicineName}" from candidate "${candidate}"`)
            processedNames.add(medicineName.toLowerCase())

            medicines.push({
              name: medicineName,
              dosage: "Not specified",
              frequency: "Not specified",
              route: extractRoute(trimmed),
            })
            break // Found a medicine in this line, move to next line
          }
        }
      }
    }
  }

  return medicines
}

/**
 * Extract field from prescription text (doctor name, patient name)
 */
function extractField(text: string, labels: string[]): string | undefined {
  const lines = text.split(/\n/)
  
  for (const line of lines) {
    const lower = line.toLowerCase()
    const label = labels.find((l) => lower.includes(l))
    
    if (label) {
      const value = line
        .substring(line.toLowerCase().indexOf(label) + label.length)
        .replace(/^[:\s\-]+/, "")
        .trim()
      
      if (value && value.length > 0 && value.length < 100) {
        return value
      }
    }
  }
  
  return undefined
}

/**
 * Main parsing function
 * Converts raw OCR text into structured medicine objects
 */

export function parsePrescription(rawText: string): ParsedPrescription {
  console.info("parsePrescription called with text length:", rawText.length)
  console.info("Raw text preview:", rawText.substring(0, 200) + "...")
  
  if (!rawText || rawText.trim().length === 0) {
    return {
      medicines: [],
      rawText,
      errors: ["Empty prescription text"],
    }
  }

  let errors: string[] = []
  const medicines: ParsedMedicine[] = []
  
  // Extract patient and doctor names
  const patientName = extractField(rawText, ["patient", "pt.", "pt", "name"])
  const doctorName = extractField(rawText, ["doctor", "dr.", "dr", "physician", "prescribed by"])
  
  // Split by common delimiters and patterns
  const lines = rawText.split(/[\n\r]/).filter((line) => line.trim().length > 0)
  
  // Patterns to identify medicine lines
  const medicineIndicators = /\b(mg|gm|g|ml|mcg|iu|tablet|tab|capsule|cap|caplet|ointment|syrup|solution|drops|cream|od|bd|tds|sos|injection|inj|cream|gel|lotion)\b/i
  const frequencyIndicators = /\b(daily|once|twice|thrice|morning|evening|night|meals?|food|sos|od|bd|tds|hours|hrs|before|after|with)\b/i
  
  for (const line of lines) {
    const trimmed = line.trim()
    
    // Skip labels and metadata
    if (trimmed.length < 5 || trimmed.match(/^(patient|doctor|dr|date|signature)([:\s]|$)/i)) {
      continue
    }
    
    // Check if line likely contains a medicine
    const hasMedicineKeyword = medicineIndicators.test(trimmed)
    const hasFrequencyKeyword = frequencyIndicators.test(trimmed)

    if (!hasMedicineKeyword && !hasFrequencyKeyword) {
      // Fallback: if text looks like a known medicine name
      const candidateName = normalizeMedicineName(trimmed)
      const validation = validateMedicine(candidateName)
      if (candidateName && validation.status !== "not_found") {
        medicines.push({
          name: candidateName,
          dosage: "Not specified",
          frequency: "Not specified",
          route: extractRoute(trimmed),
        })
        continue
      }
      continue
    }

    // Try to extract medicine components
    const dosage = extractDosage(trimmed)
    if (!dosage) {
      // If no dosage found but has frequency, might still be a medicine line
      if (!hasFrequencyKeyword) continue
    }
    
    // Extract medicine name (everything before the dosage/frequency section)
    let medicineName = trimmed
    if (dosage) {
      const dosageIndex = trimmed.toLowerCase().indexOf(dosage.toLowerCase())
      if (dosageIndex > 0) {
        medicineName = trimmed.substring(0, dosageIndex)
      } else {
        // Dosage found but not at expected position, still try to extract name
        medicineName = trimmed.replace(new RegExp(dosage.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"), "")
      }
    }
    
    medicineName = normalizeMedicineName(medicineName).trim()
    
    // Extract frequency
    let frequency = "Not specified"
    const frequencyMatch = trimmed.match(
      /(?:once|twice|thrice|daily|morning|evening|night|od|bd|tds|sos|as\s+needed|every\s+\d+\s+hours?|before\s+food|after\s+food)[a-z\s]*/i
    )
    if (frequencyMatch) {
      frequency = normalizeFrequency(frequencyMatch[0])
    }
    
    // Extract route
    const route = extractRoute(trimmed)
    
    // Validate extracted data
    if (!medicineName || medicineName.length < 2) {
      errors.push(`Could not extract medicine name from: "${trimmed}"`)
      continue
    }
    
    medicines.push({
      name: medicineName,
      dosage: dosage || "Not specified",
      frequency,
      ...(route && { route }),
    })
  }
  
  if (medicines.length === 0) {
    errors.push("No medicines could be extracted from the prescription")
  }

  // Fallback: Try to extract medicine names from raw text using database lookup
  if (medicines.length === 0) {
    const fallbackMedicines = extractMedicinesFromRawText(rawText)
    if (fallbackMedicines.length > 0) {
      console.info(`Fallback found ${fallbackMedicines.length} medicines:`, fallbackMedicines.map(m => m.name))
      medicines.push(...fallbackMedicines)
      errors = errors.filter(e => e !== "No medicines could be extracted from the prescription")
    }
  }

  console.info(`Final result: ${medicines.length} medicines parsed:`, medicines.map(m => `${m.name} (${m.dosage})`))

  return {
    medicines,
    patientName,
    doctorName,
    rawText,
    errors: errors.length > 0 ? errors : undefined,
  }
}

export default parsePrescription
