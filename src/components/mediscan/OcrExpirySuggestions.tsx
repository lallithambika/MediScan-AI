import React, { useState } from 'react'
import type { Medicine } from '../../lib/types'
import { isValidExpiryDate } from '../../lib/expiryUtils'
import { Check, X } from 'lucide-react'

interface OcrExpirySuggestionsProps {
  medicines: Medicine[]
  suggestedExpiries: string[] // Array of found expiry dates
  onApplySuggestion: (medicineId: string, expiryDate: string) => void
  onDismiss?: () => void
}

/**
 * Component to display expiry dates extracted from OCR text
 * Allows users to select which medicine each expiry date applies to
 */
export const OcrExpirySuggestions: React.FC<OcrExpirySuggestionsProps> = ({
  medicines,
  suggestedExpiries,
  onApplySuggestion,
  onDismiss,
}) => {
  const [matched, setMatched] = useState<Record<string, string>>({}) // medicine ID -> expiry date
  const unmatchedMedicines = medicines.filter((m) => !matched[m.id] && !m.expiryDate)
  const unmatchedExpiries = suggestedExpiries.filter((d) => !Object.values(matched).includes(d))

  if (suggestedExpiries.length === 0) return null

  const handleMatch = (medicineId: string, expiryDate: string) => {
    setMatched((prev) => ({
      ...prev,
      [medicineId]: expiryDate,
    }))
  }

  const handleApply = () => {
    Object.entries(matched).forEach(([medicineId, expiryDate]) => {
      if (isValidExpiryDate(expiryDate)) {
        onApplySuggestion(medicineId, expiryDate)
      }
    })
    onDismiss?.()
  }

  const handleDismiss = () => {
    setMatched({})
    onDismiss?.()
  }

  return (
    <div className="bg-blue-50 border-2 border-blue-300 rounded-lg p-4 space-y-3">
      <div className="flex items-start gap-2">
        <span className="text-2xl">📅</span>
        <div>
          <h3 className="font-semibold text-blue-900">Expiry Dates Found in Prescription</h3>
          <p className="text-sm text-blue-800">
            We found {suggestedExpiries.length} expiry date(s) in the text. Match them to your medicines:
          </p>
        </div>
      </div>

      {/* Matching Interface */}
      {unmatchedMedicines.length > 0 && unmatchedExpiries.length > 0 && (
        <div className="bg-white rounded-lg p-3 space-y-3 border border-blue-200">
          {unmatchedExpiries.map((expiryDate) => (
            <div key={expiryDate} className="flex items-center gap-2">
              <span className="text-sm font-mono font-semibold text-blue-700">{expiryDate}</span>
              <button
                onClick={() => {
                  const medicineId = prompt(
                    `Which medicine expires on ${expiryDate}?\n\nAvailable:\n${unmatchedMedicines.map((m) => m.name).join('\n')}`
                  )
                  if (medicineId) {
                    const medicine = unmatchedMedicines.find((m) => m.name.toLowerCase().includes(medicineId.toLowerCase()))
                    if (medicine) {
                      handleMatch(medicine.id, expiryDate)
                    }
                  }
                }}
                className="px-2 py-1 text-xs font-medium text-blue-600 bg-blue-100 hover:bg-blue-200 rounded transition-colors"
              >
                Assign
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Matched Assignments */}
      {Object.entries(matched).length > 0 && (
        <div className="bg-white rounded-lg p-3 space-y-2 border border-green-200">
          <p className="text-xs font-semibold text-gray-700">Matched Assignments:</p>
          {Object.entries(matched).map(([medicineId, expiryDate]) => {
            const medicine = medicines.find((m) => m.id === medicineId)
            return (
              <div key={medicineId} className="flex items-center justify-between text-sm text-gray-700 bg-green-50 p-2 rounded">
                <div className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-green-600" />
                  <span>
                    <strong>{medicine?.name}</strong> → {expiryDate}
                  </span>
                </div>
                <button
                  onClick={() => {
                    setMatched((prev) => {
                      const next = { ...prev }
                      delete next[medicineId]
                      return next
                    })
                  }}
                  className="p-1 text-red-600 hover:bg-red-100 rounded"
                  title="Remove this assignment"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )
          })}
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-2 pt-2">
        <button
          onClick={handleDismiss}
          className="flex-1 px-3 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
        >
          Dismiss
        </button>
        <button
          onClick={handleApply}
          disabled={Object.keys(matched).length === 0}
          className="flex-1 px-3 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 rounded-md transition-colors"
        >
          Apply {Object.keys(matched).length} Dates
        </button>
      </div>
    </div>
  )
}

export default OcrExpirySuggestions
