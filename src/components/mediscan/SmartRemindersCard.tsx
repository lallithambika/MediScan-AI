import { Lightbulb } from "lucide-react"
import { Card } from "../ui/card"
import type { Medicine } from "../../lib/types"
import { getSmartReminders, getTipByFrequency } from "../../lib/medicineReminders"

interface SmartRemindersCardProps {
  medicine: Medicine
}

export function SmartRemindersCard({ medicine }: SmartRemindersCardProps) {
  const reminders = getSmartReminders(medicine)
  const frequencyTip = getTipByFrequency(medicine.frequency)

  return (
    <Card className="space-y-3 border-2 border-amber-200 bg-amber-50">
      <div className="flex items-center gap-2">
        <Lightbulb className="h-5 w-5 text-amber-600" />
        <h3 className="font-semibold text-amber-900">Smart Tips</h3>
      </div>

      {/* Frequency Tip */}
      <div className="rounded bg-amber-100 p-2">
        <p className="text-sm text-amber-800">⏰ {frequencyTip}</p>
      </div>

      {/* Medicine-specific reminders */}
      <div className="space-y-2">
        {reminders.slice(0, 3).map((reminder, idx) => (
          <div key={idx} className="rounded bg-white p-2 text-sm">
            <p className="text-amber-900 font-medium">{reminder.title}</p>
            <p className="text-xs text-amber-700 mt-0.5">{reminder.description}</p>
          </div>
        ))}
      </div>

      <p className="text-xs text-amber-700 italic">
        💡 Follow these tips for better medication effectiveness
      </p>
    </Card>
  )
}
