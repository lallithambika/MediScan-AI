import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react"
import type { LabAlert } from "../../lib/types"

interface LabAlertsPanelProps {
  labAlerts: LabAlert[]
  onDismiss?: (alertId: string) => void
}

export function LabAlertsPanel({ labAlerts, onDismiss }: LabAlertsPanelProps) {
  const activeAlerts = labAlerts.filter((a) => !a.dismissed)
  if (activeAlerts.length === 0) {
    return (
      <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-xs text-green-700">
        <CheckCircle2 className="inline mr-1" /> No active lab alerts.
      </div>
    )
  }

  return (
    <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-red-700 font-semibold">
          <AlertTriangle className="w-4 h-4" />
          {activeAlerts.length} Lab Alert{activeAlerts.length > 1 ? "s" : ""}
        </div>
        {onDismiss ? (
          <button
            onClick={() => activeAlerts.forEach((alert) => onDismiss(alert.id))}
            className="text-xs text-blue-600 hover:underline"
          >
            Dismiss all
          </button>
        ) : null}
      </div>

      <div className="space-y-2">
        {activeAlerts.map((alert) => (
          <div key={alert.id} className="flex justify-between gap-2 items-start rounded-md border border-red-100 bg-white p-2">
            <div>
              <div className="text-xs font-semibold text-red-900">{alert.testName}</div>
              <div className="text-xs text-red-700">{alert.message}</div>
              <div className="text-[11px] text-slate-500">{new Date(alert.timestamp).toLocaleString()}</div>
            </div>
            {onDismiss ? (
              <button
                className="text-red-600 hover:text-red-800"
                onClick={() => onDismiss(alert.id)}
                title="Dismiss alert"
              >
                <XCircle className="h-4 w-4" />
              </button>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  )
}
