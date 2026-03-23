import { CheckCircle2, XCircle, Circle } from "lucide-react"
import type { ReactNode } from "react"
import { Card } from "../ui/card"
import { Button } from "../ui/button"
import type { Medicine, TimeSlot } from "../../lib/types"
import { formatRemainingMessage } from "../../lib/adherenceUtils"

interface DoseTrackerCardProps {
  medicine: Medicine
  timeSlot: TimeSlot
  onMarkTaken: (medicineId: string, timeSlot: TimeSlot, date: string) => void
  onMarkSkipped: (medicineId: string, timeSlot: TimeSlot, date: string) => void
  onMarkReset?: (medicineId: string, timeSlot: TimeSlot, date: string) => void
}

const slotTime: Record<TimeSlot, string> = {
  morning: "9:00 AM",
  afternoon: "2:00 PM",
  night: "9:00 PM",
}

const slotEmoji: Record<TimeSlot, string> = {
  morning: "🌅",
  afternoon: "🌇",
  night: "🌙",
}

export function DoseTrackerCard({
  medicine,
  timeSlot,
  onMarkTaken,
  onMarkSkipped,
  onMarkReset,
}: DoseTrackerCardProps) {
  const today = new Date().toISOString().split("T")[0]
  const todayRecord = medicine.doseRecords?.find((r) => r.date === today)
  const status = todayRecord?.[timeSlot]

  // Determine dose status
  let statusIndicator: ReactNode
  let statusColor: string
  let statusBg: string
  let statusText: string
  let actionButtonColor: string

  if (status === true) {
    statusIndicator = <CheckCircle2 className="h-5 w-5 text-emerald-600" />
    statusColor = "border-emerald-200 bg-emerald-50/70"
    statusBg = "bg-emerald-100"
    statusText = "✅ Taken"
    actionButtonColor = "bg-slate-200 hover:bg-slate-300 text-slate-700"
  } else if (status === false) {
    statusIndicator = <XCircle className="h-5 w-5 text-red-600" />
    statusColor = "border-red-200 bg-red-50/70"
    statusBg = "bg-red-100"
    statusText = "❌ Missed"
    actionButtonColor = "bg-slate-200 hover:bg-slate-300 text-slate-700"
  } else {
    statusIndicator = <Circle className="h-5 w-5 text-amber-500" />
    statusColor = "border-amber-200 bg-amber-50/70"
    statusBg = "bg-amber-100"
    statusText = "⏳ Pending"
    actionButtonColor = "bg-slate-200 hover:bg-slate-300 text-slate-700"
  }

  const remaining = medicine.endDate
    ? Math.ceil((new Date(medicine.endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
    : 0

  return (
    <Card className={`space-y-3 border ${statusColor}`}>
      {/* Header with medicine info and status */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-3 flex-1">
          <div className="text-2xl mt-0.5">{slotEmoji[timeSlot]}</div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-900">{medicine.name}</p>
            <p className="text-xs text-slate-600 mt-0.5">{medicine.dosage} • {slotTime[timeSlot]}</p>
          </div>
        </div>
        <div className={`px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1 whitespace-nowrap ${statusBg}`}>
          {statusIndicator}
          <span className="hidden sm:inline">{statusText}</span>
        </div>
      </div>

      {/* Duration and adherence info */}
      <div className="flex items-center justify-between text-xs px-1">
        <span className="text-slate-600">{formatRemainingMessage(remaining)}</span>
        {medicine.adherencePercentage !== undefined && (
          <span className="font-medium text-blue-600">{medicine.adherencePercentage}% adherence</span>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2 pt-1">
        {status !== true && (
          <Button
            onClick={() => onMarkTaken(medicine.id, timeSlot, today)}
            className="flex-1 gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs py-2 font-medium"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>Taken</span>
          </Button>
        )}

        {status !== false && (
          <Button
            onClick={() => onMarkSkipped(medicine.id, timeSlot, today)}
            className="flex-1 gap-1 bg-red-100 hover:bg-red-200 text-red-700 text-xs py-2 font-medium"
          >
            <XCircle className="h-4 w-4" />
            <span>Skip</span>
          </Button>
        )}

        {status && (
          <Button
            onClick={() => (onMarkReset ? onMarkReset(medicine.id, timeSlot, today) : onMarkTaken(medicine.id, timeSlot, today))}
            className={`flex-1 text-xs py-2 font-medium ${actionButtonColor}`}
          >
            Reset
          </Button>
        )}
      </div>
    </Card>
  )
}
