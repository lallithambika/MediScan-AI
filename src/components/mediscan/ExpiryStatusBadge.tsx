import React from 'react'
import type { ExpiryStatus } from '../../lib/expiryUtils'
import { getExpiryInfo } from '../../lib/expiryUtils'

interface ExpiryStatusBadgeProps {
  expiryDate?: string | null
  medicineName?: string
  size?: 'sm' | 'md' | 'lg'
  showDays?: boolean
  showMessage?: boolean
  compact?: boolean
}

/**
 * Badge component displaying medicine expiry status
 * Compact visual indicator with color-coded status
 */
export const ExpiryStatusBadge: React.FC<ExpiryStatusBadgeProps> = ({
  expiryDate,
  medicineName = 'Medicine',
  size = 'md',
  showDays = true,
  showMessage = false,
  compact = false,
}) => {
  const expiryInfo = getExpiryInfo(medicineName, expiryDate)

  const sizeClasses = {
    sm: 'px-2 py-1 text-xs',
    md: 'px-3 py-1.5 text-sm',
    lg: 'px-4 py-2 text-base',
  }

  const colorMap: Record<ExpiryStatus, { bg: string; text: string; border: string }> = {
    safe: {
      bg: 'bg-green-50',
      text: 'text-green-700',
      border: 'border-green-200',
    },
    'near-expiry': {
      bg: 'bg-yellow-50',
      text: 'text-yellow-700',
      border: 'border-yellow-200',
    },
    critical: {
      bg: 'bg-red-50',
      text: 'text-red-700',
      border: 'border-red-300',
    },
    expired: {
      bg: 'bg-red-100',
      text: 'text-red-800',
      border: 'border-red-400',
    },
  }

  const colors = colorMap[expiryInfo.status]

  if (!expiryDate) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border ${sizeClasses[size]} ${colors.bg} ${colors.text} ${colors.border}`}
        title="No expiry date set"
      >
        <span>?</span>
        {!compact && <span className="hidden sm:inline">No expiry</span>}
      </span>
    )
  }

  return (
    <div className="flex flex-col gap-1">
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${sizeClasses[size]} ${colors.bg} ${colors.text} ${colors.border} transition-colors`}
        title={expiryInfo.displayMessage}
      >
        <span className="text-lg leading-none" aria-label={expiryInfo.status}>
          {expiryInfo.status === 'expired' && '❌'}
          {expiryInfo.status === 'critical' && '⚠️'}
          {expiryInfo.status === 'near-expiry' && '⏰'}
          {expiryInfo.status === 'safe' && '✅'}
        </span>

        {!compact && (
          <span className="hidden sm:inline">
            {expiryInfo.isExpired ? 'Expired' : `${expiryInfo.daysRemaining}d`}
          </span>
        )}
      </span>

      {showMessage && (
        <span className={`${size === 'sm' ? 'text-xs' : size === 'md' ? 'text-xs sm:text-sm' : 'text-sm'} ${colors.text} font-medium`}>
          {expiryInfo.displayMessage}
        </span>
      )}

      {showDays && expiryDate && !compact && (
        <span className={`${size === 'sm' ? 'text-xs' : 'text-xs sm:text-sm'} text-gray-600`}>
          {new Date(expiryDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' })}
        </span>
      )}
    </div>
  )
}

export default ExpiryStatusBadge
