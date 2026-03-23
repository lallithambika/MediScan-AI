/**
 * Expiry Date Tracking Utilities
 * Core functions for calculating days remaining, status classification, and date validation
 */

export type ExpiryStatus = 'safe' | 'near-expiry' | 'critical' | 'expired'

export interface ExpiryInfo {
  status: ExpiryStatus
  daysRemaining: number
  isExpired: boolean
  expiryDate: string | null
  displayMessage: string
  color: 'green' | 'yellow' | 'orange' | 'red'
}

/**
 * Calculate days remaining until expiry
 * @param expiryDate - Date in YYYY-MM-DD or ISO format
 * @returns Number of days remaining (negative if expired)
 */
export function calculateDaysRemaining(expiryDate: string | undefined | null): number {
  if (!expiryDate) return Infinity

  try {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const expiry = new Date(expiryDate)
    expiry.setHours(0, 0, 0, 0)

    const timeDifference = expiry.getTime() - today.getTime()
    const daysRemaining = Math.floor(timeDifference / (1000 * 60 * 60 * 24))

    return daysRemaining
  } catch (error) {
    console.warn(`Invalid expiry date format: ${expiryDate}`)
    return Infinity
  }
}

/**
 * Classify medicine status based on days remaining
 * @param daysRemaining - Days left until expiry
 * @returns Status classification
 */
export function classifyExpiryStatus(daysRemaining: number): ExpiryStatus {
  if (daysRemaining < 0) return 'expired'
  if (daysRemaining <= 3) return 'critical'
  if (daysRemaining <= 7) return 'near-expiry'
  return 'safe'
}

/**
 * Get comprehensive expiry info for a medicine
 * @param medicineName - Name of medicine for display
 * @param expiryDate - Expiry date in YYYY-MM-DD format
 * @returns Expiry information object
 */
export function getExpiryInfo(medicineName: string, expiryDate: string | undefined | null): ExpiryInfo {
  const daysRemaining = calculateDaysRemaining(expiryDate)
  const status = classifyExpiryStatus(daysRemaining)

  let displayMessage = ''
  let color: 'green' | 'yellow' | 'orange' | 'red' = 'green'

  switch (status) {
    case 'expired':
      displayMessage = `${medicineName} has expired`
      color = 'red'
      break
    case 'critical':
      if (daysRemaining === 0) {
        displayMessage = `${medicineName} expires today`
      } else {
        displayMessage = `${medicineName} expires in ${daysRemaining} day${daysRemaining === 1 ? '' : 's'}`
      }
      color = 'red'
      break
    case 'near-expiry':
      displayMessage = `${medicineName} expires in ${daysRemaining} days`
      color = 'orange'
      break
    case 'safe':
      displayMessage = `${medicineName} safe (${daysRemaining} days remaining)`
      color = 'green'
      break
  }

  return {
    status,
    daysRemaining,
    isExpired: status === 'expired',
    expiryDate: expiryDate || null,
    displayMessage,
    color,
  }
}

/**
 * Validate date format (YYYY-MM-DD)
 * @param dateString - Date string to validate
 * @returns True if valid format and valid date
 */
export function isValidExpiryDate(dateString: string): boolean {
  if (!dateString) return false

  // Check format YYYY-MM-DD
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/
  if (!dateRegex.test(dateString)) return false

  // Check if date is valid
  const date = new Date(dateString)
  if (isNaN(date.getTime())) return false

  // Check if the date string actually represents the parsed date
  const [year, month, day] = dateString.split('-').map(Number)
  if (date.getUTCFullYear() !== year || 
      date.getUTCMonth() !== month - 1 || 
      date.getUTCDate() !== day) {
    return false
  }

  return true
}

/**
 * Parse expiry date from various formats found in OCR text
 * Matches formats like: "EXP: MM/YYYY", "EXPIRES: DD/MM/YYYY", "02/2025", etc.
 * @param text - OCR extracted text
 * @returns Array of found expiry dates in YYYY-MM-DD format
 */
export function extractExpiryDatesFromOCR(text: string): string[] {
  if (!text) return []

  const dates: string[] = []

  // Pattern 1: MM/YYYY (common on medicine packages)
  const mmyyyyPattern = /[^\d](0?[1-9]|1[0-2])\/(\d{2}|\d{4})[^\d]/g
  let match
  while ((match = mmyyyyPattern.exec(text)) !== null) {
    const month = match[1].padStart(2, '0')
    let year = match[2]
    // If 2-digit year, assume 20xx
    if (year.length === 2) {
      year = '20' + year
    }
    // Use last day of month
    const lastDay = new Date(parseInt(year), parseInt(month), 0).getDate()
    const dateStr = `${year}-${month}-${String(lastDay).padStart(2, '0')}`
    if (isValidExpiryDate(dateStr) && !dates.includes(dateStr)) {
      dates.push(dateStr)
    }
  }

  // Pattern 2: DD/MM/YYYY
  const ddmmyyyyPattern = /[^\d](0?[1-9]|[12]\d|3[01])\/([01]?\d)\/(\d{2,4})[^\d]/g
  while ((match = ddmmyyyyPattern.exec(text)) !== null) {
    let day = match[1].padStart(2, '0')
    const month = match[2].padStart(2, '0')
    let year = match[3]
    if (year.length === 2) {
      year = '20' + year
    }
    const dateStr = `${year}-${month}-${day}`
    if (isValidExpiryDate(dateStr) && !dates.includes(dateStr)) {
      dates.push(dateStr)
    }
  }

  // Pattern 3: DD-MM-YYYY or similar separators
  const ddmmyyyyDashPattern = /[^\d](0?[1-9]|[12]\d|3[01])[-](0?[1-9]|1[0-2])[-](\d{4})[^\d]/g
  while ((match = ddmmyyyyDashPattern.exec(text)) !== null) {
    const day = match[1].padStart(2, '0')
    const month = match[2].padStart(2, '0')
    const year = match[3]
    const dateStr = `${year}-${month}-${day}`
    if (isValidExpiryDate(dateStr) && !dates.includes(dateStr)) {
      dates.push(dateStr)
    }
  }

  // Pattern 4: YYYY-MM-DD (ISO format)
  const isoPattern = /(\d{4})[-]([01]\d)[-]([0-3]\d)/g
  while ((match = isoPattern.exec(text)) !== null) {
    const dateStr = `${match[1]}-${match[2]}-${match[3]}`
    if (isValidExpiryDate(dateStr) && !dates.includes(dateStr)) {
      dates.push(dateStr)
    }
  }

  return dates
}

/**
 * Sort medicines by expiry date (soonest expiring first)
 * @param medicines - Array of medicine objects with expiryDate
 * @returns Sorted array
 */
export function sortMedicinesByExpiry<T extends { expiryDate?: string }>(medicines: T[]): T[] {
  return [...medicines].sort((a, b) => {
    const daysA = calculateDaysRemaining(a.expiryDate)
    const daysB = calculateDaysRemaining(b.expiryDate)
    return daysA - daysB
  })
}

/**
 * Get summary statistics for medicines based on expiry status
 * @param medicines - Array of medicine objects with expiryDate
 * @returns Summary object with counts
 */
export interface ExpirySummary {
  totalMedicines: number
  safe: number
  nearExpiry: number
  critical: number
  expired: number
}

export function getExpirySummary<T extends { expiryDate?: string }>(medicines: T[]): ExpirySummary {
  const summary: ExpirySummary = {
    totalMedicines: medicines.length,
    safe: 0,
    nearExpiry: 0,
    critical: 0,
    expired: 0,
  }

  medicines.forEach((medicine) => {
    const daysRemaining = calculateDaysRemaining(medicine.expiryDate)
    const status = classifyExpiryStatus(daysRemaining)

    switch (status) {
      case 'expired':
        summary.expired++
        break
      case 'critical':
        summary.critical++
        break
      case 'near-expiry':
        summary.nearExpiry++
        break
      case 'safe':
        summary.safe++
        break
    }
  })

  return summary
}

/**
 * Format date to YYYY-MM-DD for display/storage
 * @param date - Date object or date string
 * @returns Formatted date string
 */
export function formatExpiryDate(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  const year = dateObj.getFullYear()
  const month = String(dateObj.getMonth() + 1).padStart(2, '0')
  const day = String(dateObj.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Get color class for Tailwind based on status
 * @param status - Expiry status
 * @returns Tailwind color class
 */
export function getExpiryColorClass(status: ExpiryStatus): string {
  switch (status) {
    case 'expired':
      return 'bg-red-100 text-red-800 border-red-300'
    case 'critical':
      return 'bg-red-50 text-red-700 border-red-200'
    case 'near-expiry':
      return 'bg-yellow-50 text-yellow-700 border-yellow-200'
    case 'safe':
      return 'bg-green-50 text-green-700 border-green-200'
  }
}

/**
 * Get badge icon emoji based on status
 * @param status - Expiry status
 * @returns Emoji string
 */
export function getExpiryStatusEmoji(status: ExpiryStatus): string {
  switch (status) {
    case 'expired':
      return '❌'
    case 'critical':
      return '⚠️'
    case 'near-expiry':
      return '⏰'
    case 'safe':
      return '✅'
  }
}
