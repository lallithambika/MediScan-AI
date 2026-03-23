/**
 * Toast Notification Display Component
 * Shows in-app notifications with animations
 */

import { useEffect, useState } from 'react'
import { X, AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react'
import { subscribeToNotifications, removeNotification, type Notification } from '../lib/notificationService'

export function ToastContainer() {
  const [notifications, setNotifications] = useState<Notification[]>([])

  useEffect(() => {
    const unsubscribe = subscribeToNotifications(notifications => {
      setNotifications(notifications)
    })
    return () => {
      if (typeof unsubscribe === 'function') {
        unsubscribe()
      }
    }
  }, [])

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 pointer-events-none">
      {notifications.map(notification => (
        <Toast key={notification.id} notification={notification} />
      ))}
    </div>
  )
}

function Toast({ notification }: { notification: Notification }) {
  const [isExiting, setIsExiting] = useState(false)

  const handleClose = () => {
    setIsExiting(true)
    setTimeout(() => {
      removeNotification(notification.id)
    }, 300)
  }

  const getIcon = () => {
    switch (notification.type) {
      case 'success':
        return <CheckCircle2 className="h-5 w-5 text-green-600" />
      case 'error':
        return <AlertCircle className="h-5 w-5 text-red-600" />
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-yellow-600" />
      case 'info':
      default:
        return <Info className="h-5 w-5 text-blue-600" />
    }
  }

  const getBackgroundColor = () => {
    switch (notification.type) {
      case 'success':
        return 'bg-green-50 border-green-200'
      case 'error':
        return 'bg-red-50 border-red-200'
      case 'warning':
        return 'bg-yellow-50 border-yellow-200'
      case 'info':
      default:
        return 'bg-blue-50 border-blue-200'
    }
  }

  const getTextColor = () => {
    switch (notification.type) {
      case 'success':
        return 'text-green-900'
      case 'error':
        return 'text-red-900'
      case 'warning':
        return 'text-yellow-900'
      case 'info':
      default:
        return 'text-blue-900'
    }
  }

  return (
    <div
      className={`
        pointer-events-auto max-w-sm rounded-lg border shadow-lg p-4
        transform transition-all duration-300 ease-in-out
        ${getBackgroundColor()}
        ${
          isExiting
            ? 'opacity-0 translate-x-full'
            : 'opacity-100 translate-x-0'
        }
      `}
    >
      <div className="flex items-start gap-3">
        {getIcon()}
        <div className="flex-1 min-w-0">
          <p className={`font-semibold text-sm ${getTextColor()}`}>
            {notification.title}
          </p>
          <p className={`text-sm mt-1 ${getTextColor()} opacity-90`}>
            {notification.message}
          </p>
          {notification.action && (
            <button
              onClick={() => {
                notification.action?.onClick()
                handleClose()
              }}
              className={`mt-2 text-xs font-semibold px-3 py-1 rounded transition-colors ${
                notification.type === 'success'
                  ? 'bg-green-200 hover:bg-green-300 text-green-900'
                  : notification.type === 'error'
                    ? 'bg-red-200 hover:bg-red-300 text-red-900'
                    : notification.type === 'warning'
                      ? 'bg-yellow-200 hover:bg-yellow-300 text-yellow-900'
                      : 'bg-blue-200 hover:bg-blue-300 text-blue-900'
              }`}
            >
              {notification.action.label}
            </button>
          )}
        </div>
        <button
          onClick={handleClose}
          className={`flex-shrink-0 p-1 rounded hover:bg-white/30 transition-colors ${getTextColor()}`}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
