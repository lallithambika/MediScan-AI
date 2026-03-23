import { AlertTriangle } from "lucide-react"
import { Card } from "../ui/card"
import type { Medicine, TimeSlot } from "../../lib/types"

interface ConflictWarningCardProps {
  timeSlot: TimeSlot
  medicines: Medicine[]
}

const slotEmoji: Record<TimeSlot, string> = {
  morning: "🌅",
  afternoon: "🌇",
  night: "🌙",
}

const slotTime: Record<TimeSlot, string> = {
  morning: "Morning (9 AM)",
  afternoon: "Afternoon (2 PM)",
  night: "Night (9 PM)",
}

export function ConflictWarningCard({ timeSlot, medicines }: ConflictWarningCardProps) {
  if (medicines.length <= 1) return null

  return (
    <Card className="space-y-2 border-2 border-purple-200 bg-purple-50">
      <div className="flex items-start gap-2">
        <AlertTriangle className="h-5 w-5 text-purple-600 flex-shrink-0 mt-0.5" />
        <div className="flex-1">
          <h3 className="font-semibold text-purple-900">Scheduling Notice</h3>
          <p className="text-sm text-purple-800 mt-1">
            ⚠️ Multiple medicines scheduled together at {slotEmoji[timeSlot]} {slotTime[timeSlot]}:
          </p>

          <ul className="mt-2 space-y-1">
            {medicines.map((medicine) => (
              <li key={medicine.id} className="text-sm text-purple-700 ml-4">
                • <span className="font-medium">{medicine.name}</span> - {medicine.dosage}
              </li>
            ))}
          </ul>

          <p className="text-xs text-purple-600 mt-2 italic">Review timing with your clinician if needed.</p>
        </div>
      </div>
    </Card>
  )
}
