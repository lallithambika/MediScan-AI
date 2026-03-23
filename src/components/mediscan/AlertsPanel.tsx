import { AlertTriangle, AlertCircle, Info, Bell, X, Volume2 } from "lucide-react"
import { useState } from "react"
import { Card } from "../ui/card"
import type { MedicineAlert } from "../../lib/types"
import { useVoiceReminder } from "../../hooks/useVoiceReminder"

interface AlertsPanelProps {
  alerts: MedicineAlert[]
  onDismiss: (alertId: string) => void
}

export function AlertsPanel({ alerts, onDismiss }: AlertsPanelProps) {
  const { isSupported: isVoiceSupported, playReminder } = useVoiceReminder({ autoPlaySound: true, enableSpeech: true })
  const [playingAlertId, setPlayingAlertId] = useState<string | null>(null)

  const activeAlerts = alerts.filter((a) => !a.dismissed)

  const handlePlayVoice = async (alert: MedicineAlert) => {
    setPlayingAlertId(alert.id)
    try {
      await playReminder(alert.message, true)
    } finally {
      setPlayingAlertId(null)
    }
  }

  if (activeAlerts.length === 0) {
    return (
      <div className="rounded-lg border-2 border-green-200 bg-green-50 p-3 text-center">
        <Bell className="mx-auto h-5 w-5 text-green-600 mb-1" />
        <p className="text-sm text-green-700">All set! No pending reminders.</p>
      </div>
    )
  }

  // Group alerts by type (used for future expansion)
  // alertsByType not needed for current implementation

  const getAlertIcon = (type: MedicineAlert["type"]) => {
    switch (type) {
      case "scheduled":
        return <Bell className="h-5 w-5 text-blue-600" />
      case "missed":
        return <AlertTriangle className="h-5 w-5 text-red-600" />
      case "completion_warning":
        return <AlertCircle className="h-5 w-5 text-orange-600" />
      case "conflict":
        return <AlertTriangle className="h-5 w-5 text-purple-600" />
      case "reminder_suggestion":
        return <Info className="h-5 w-5 text-blue-600" />
      default:
        return <Info className="h-5 w-5" />
    }
  }

  const getAlertBgColor = (severity: MedicineAlert["severity"]) => {
    switch (severity) {
      case "critical":
        return "bg-red-50 border-red-200"
      case "warning":
        return "bg-orange-50 border-orange-200"
      default:
        return "bg-blue-50 border-blue-200"
    }
  }

  return (
    <Card className="space-y-2">
      <h3 className="font-semibold text-slate-800 flex items-center gap-2">
        <Bell className="h-5 w-5" />
        Active Alerts ({activeAlerts.length})
      </h3>

      <div className="space-y-2 max-h-96 overflow-y-auto">
        {activeAlerts.map((alert) => (
          <div
            key={alert.id}
            className={`flex gap-3 rounded-lg border-2 p-2 ${getAlertBgColor(alert.severity)}`}
          >
            <div className="flex-shrink-0">{getAlertIcon(alert.type)}</div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-900">{alert.message}</p>
              <p className="text-xs text-slate-600 mt-0.5">
                {alert.medicineName} • {new Date(alert.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </p>
            </div>
            <div className="flex-shrink-0 flex gap-1">
              {isVoiceSupported && alert.type === "scheduled" && (
                <button
                  onClick={() => handlePlayVoice(alert)}
                  disabled={playingAlertId !== null}
                  className="p-1 hover:bg-slate-200 rounded transition disabled:opacity-50"
                  aria-label="Play voice reminder"
                  title="Play voice reminder"
                >
                  <Volume2 className={`h-4 w-4 ${playingAlertId === alert.id ? "text-blue-600" : ""}`} />
                </button>
              )}
              <button
                onClick={() => onDismiss(alert.id)}
                className="p-1 hover:bg-slate-200 rounded transition"
                aria-label="Dismiss alert"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}
