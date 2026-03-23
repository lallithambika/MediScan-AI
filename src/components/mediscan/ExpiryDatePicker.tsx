import React, { useState } from 'react'
import { isValidExpiryDate, formatExpiryDate } from '../../lib/expiryUtils'

interface ExpiryDatePickerProps {
  medicineId: string
  medicineName: string
  onExpiryDateChange: (medicineId: string, expiryDate: string | null) => void
  currentExpiryDate?: string | null
  isOpen?: boolean
  onClose?: () => void
}

/**
 * Modal component for selecting/editing medicine expiry dates
 * Supports manual input and OCR suggestions
 */
export const ExpiryDatePicker: React.FC<ExpiryDatePickerProps> = ({
  medicineId,
  medicineName,
  onExpiryDateChange,
  currentExpiryDate,
  isOpen = false,
  onClose,
}) => {
  const [inputValue, setInputValue] = useState(currentExpiryDate || '')
  const [error, setError] = useState('')

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setInputValue(value)
    setError('')

    if (value && !isValidExpiryDate(value)) {
      setError('Invalid date format. Use YYYY-MM-DD')
    }
  }

  const handleSave = () => {
    if (!inputValue) {
      onExpiryDateChange(medicineId, null)
      onClose?.()
      return
    }

    if (isValidExpiryDate(inputValue)) {
      onExpiryDateChange(medicineId, inputValue)
      onClose?.()
    } else {
      setError('Invalid date format. Use YYYY-MM-DD')
    }
  }

  const handleClear = () => {
    setInputValue('')
    setError('')
    onExpiryDateChange(medicineId, null)
    onClose?.()
  }

  const handleToday = () => {
    setInputValue(formatExpiryDate(new Date()))
    setError('')
  }

  const handleNextMonth = () => {
    const date = new Date()
    date.setMonth(date.getMonth() + 1)
    setInputValue(formatExpiryDate(date))
    setError('')
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-6">
        <h3 className="text-lg font-semibold mb-2 text-gray-900">
          Set Expiry Date
        </h3>
        <p className="text-sm text-gray-600 mb-4">{medicineName}</p>

        <div className="space-y-4">
          {/* Date Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Expiry Date (YYYY-MM-DD)
            </label>
            <input
              type="text"
              placeholder="2026-06-15"
              value={inputValue}
              onChange={handleDateChange}
              className={`w-full px-3 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 ${
                error
                  ? 'border-red-300 focus:ring-red-500'
                  : 'border-gray-300 focus:ring-blue-500'
              }`}
            />
            {error && <p className="text-red-600 text-xs mt-1">{error}</p>}
          </div>

          {/* Quick Select Buttons */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleToday}
              className="px-3 py-2 text-xs font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
            >
              Today
            </button>
            <button
              onClick={handleNextMonth}
              className="px-3 py-2 text-xs font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
            >
              +1 Month
            </button>
          </div>

          {/* Mode Toggle */}
          <div className="text-xs text-gray-600 text-center py-2">
            Or try date picker below
          </div>

          {/* Native Date Picker */}
          <div>
            <input
              type="date"
              value={inputValue}
              onChange={(e) => {
                if (e.target.value) {
                  setInputValue(formatExpiryDate(new Date(e.target.value)))
                  setError('')
                }
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2 pt-2">
            <button
              onClick={handleClear}
              className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
            >
              Clear
            </button>
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSave}
              disabled={!!error && !!inputValue}
              className="flex-1 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 rounded-md transition-colors"
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ExpiryDatePicker
