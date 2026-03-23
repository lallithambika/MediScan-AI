import React from 'react'
import type { Medicine } from '../../lib/types'
import { getExpirySummary, sortMedicinesByExpiry, getExpiryInfo } from '../../lib/expiryUtils'
import ExpiryStatusBadge from './ExpiryStatusBadge'

interface ExpiryAlertPanelProps {
  medicines: Medicine[]
  onMedicineClick?: (medicineId: string) => void
}

/**
 * Panel showing expiry status summary and alerts for medicines
 * Displays categorized list of medicines by expiry status
 */
export const ExpiryAlertPanel: React.FC<ExpiryAlertPanelProps> = ({ medicines, onMedicineClick }) => {
  const summary = getExpirySummary(medicines)
  const sortedMedicines = sortMedicinesByExpiry(medicines)

  // Filter into categories
  const expiredMedicines = sortedMedicines.filter((m) => getExpiryInfo(m.name, m.expiryDate).status === 'expired')
  const criticalMedicines = sortedMedicines.filter((m) => getExpiryInfo(m.name, m.expiryDate).status === 'critical')
  const nearExpiryMedicines = sortedMedicines.filter((m) => getExpiryInfo(m.name, m.expiryDate).status === 'near-expiry')
  const noExpiryMedicines = sortedMedicines.filter((m) => !m.expiryDate)

  // Determine if there are any alerts
  const hasAlerts = expiredMedicines.length > 0 || criticalMedicines.length > 0 || nearExpiryMedicines.length > 0

  if (!hasAlerts && noExpiryMedicines.length === 0) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <div className="flex items-center gap-2">
          <span className="text-2xl">✅</span>
          <div>
            <h3 className="font-semibold text-green-900">All medicines are safe</h3>
            <p className="text-sm text-green-800">{medicines.length} medicine(s) with valid expiry dates</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Summary Stats */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <h3 className="font-semibold text-gray-900 mb-3">Expiry Summary</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-900">{summary.safe}</div>
            <div className="text-xs text-gray-600">Safe</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-yellow-600">{summary.nearExpiry}</div>
            <div className="text-xs text-gray-600">Near Expiry</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-red-600">{summary.critical}</div>
            <div className="text-xs text-gray-600">Critical</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-red-800">{summary.expired}</div>
            <div className="text-xs text-gray-600">Expired</div>
          </div>
        </div>
      </div>

      {/* Expired Medicines Alert */}
      {expiredMedicines.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-2xl">❌</span>
            <h3 className="font-semibold text-red-900">{expiredMedicines.length} Expired Medicine(s)</h3>
          </div>
          <ul className="space-y-2">
            {expiredMedicines.map((medicine) => (
              <li
                key={medicine.id}
                onClick={() => onMedicineClick?.(medicine.id)}
                className="flex items-center justify-between p-2 bg-red-100 rounded-md hover:bg-red-200 cursor-pointer transition-colors"
              >
                <span className="text-sm font-medium text-red-900">{medicine.name}</span>
                <span className="text-xs text-red-700">{medicine.expiryDate}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Critical Medicines Alert */}
      {criticalMedicines.length > 0 && (
        <div className="bg-red-50 border border-red-300 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-2xl">⚠️</span>
            <h3 className="font-semibold text-red-900">{criticalMedicines.length} Critical (0-2 days)</h3>
          </div>
          <ul className="space-y-2">
            {criticalMedicines.map((medicine) => (
              <li
                key={medicine.id}
                onClick={() => onMedicineClick?.(medicine.id)}
                className="flex items-center justify-between p-2 bg-red-100 rounded-md hover:bg-red-200 cursor-pointer transition-colors"
              >
                <span className="text-sm font-medium text-red-900">{medicine.name}</span>
                <ExpiryStatusBadge expiryDate={medicine.expiryDate} medicineName={medicine.name} size="sm" compact />
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Near Expiry Medicines Warning */}
      {nearExpiryMedicines.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-2xl">⏰</span>
            <h3 className="font-semibold text-yellow-900">{nearExpiryMedicines.length} Near Expiry (3-7 days)</h3>
          </div>
          <ul className="space-y-2">
            {nearExpiryMedicines.map((medicine) => (
              <li
                key={medicine.id}
                onClick={() => onMedicineClick?.(medicine.id)}
                className="flex items-center justify-between p-2 bg-yellow-100 rounded-md hover:bg-yellow-200 cursor-pointer transition-colors"
              >
                <span className="text-sm font-medium text-yellow-900">{medicine.name}</span>
                <ExpiryStatusBadge expiryDate={medicine.expiryDate} medicineName={medicine.name} size="sm" compact />
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* No Expiry Date Set */}
      {noExpiryMedicines.length > 0 && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-2xl">❓</span>
            <h3 className="font-semibold text-gray-900">{noExpiryMedicines.length} No Expiry Date Set</h3>
          </div>
          <ul className="space-y-2">
            {noExpiryMedicines.map((medicine) => (
              <li
                key={medicine.id}
                onClick={() => onMedicineClick?.(medicine.id)}
                className="flex items-center justify-between p-2 bg-gray-100 rounded-md hover:bg-gray-200 cursor-pointer transition-colors"
              >
                <span className="text-sm font-medium text-gray-900">{medicine.name}</span>
                <span className="text-xs text-gray-600">Add expiry date</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export default ExpiryAlertPanel
