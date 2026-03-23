import { TrendingUp, Flame } from "lucide-react"
import { Card } from "../ui/card"
import type { Medicine } from "../../lib/types"

interface AdherenceDisplayProps {
  medicine: Medicine
}

export function AdherenceDisplay({ medicine }: AdherenceDisplayProps) {
  const adherence = medicine.adherencePercentage ?? 0
  const streak = medicine.streak ?? 0

  // Color based on adherence percentage
  let adherenceColor: string
  let adherenceLabel: string

  if (adherence >= 80) {
    adherenceColor = "text-green-600 bg-green-50 border-green-200"
    adherenceLabel = "Excellent"
  } else if (adherence >= 60) {
    adherenceColor = "text-blue-600 bg-blue-50 border-blue-200"
    adherenceLabel = "Good"
  } else if (adherence >= 40) {
    adherenceColor = "text-yellow-600 bg-yellow-50 border-yellow-200"
    adherenceLabel = "Fair"
  } else {
    adherenceColor = "text-red-600 bg-red-50 border-red-200"
    adherenceLabel = "Needs Improvement"
  }

  return (
    <Card className={`space-y-3 border-2 ${adherenceColor}`}>
      {/* Medicine Name */}
      <div>
        <h3 className="font-semibold text-slate-900">{medicine.name}</h3>
        <p className="text-xs text-slate-600">{medicine.dosage} • {medicine.frequency}</p>
      </div>

      {/* Adherence Score */}
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            <span className="text-sm font-medium">Adherence Score</span>
          </div>
          <span className="font-bold text-lg">{adherence}%</span>
        </div>

        {/* Progress Bar */}
        <div className="h-2 w-full rounded-full bg-slate-300">
          <div
            className={`h-full rounded-full transition-all ${
              adherence >= 80
                ? "bg-green-500"
                : adherence >= 60
                  ? "bg-blue-500"
                  : adherence >= 40
                    ? "bg-yellow-500"
                    : "bg-red-500"
            }`}
            style={{ width: `${adherence}%` }}
          />
        </div>

        <p className="text-xs text-slate-600">{adherenceLabel} compliance</p>
      </div>

      {/* Streak */}
      <div className="flex items-center justify-between rounded-lg bg-white/50 p-2">
        <div className="flex items-center gap-2">
          <Flame className="h-5 w-5 text-orange-500" />
          <span className="text-sm font-medium text-slate-700">Streak</span>
        </div>
        <span className="text-xl font-bold text-orange-600">{streak}🔥</span>
        <span className="text-xs text-slate-500">days</span>
      </div>

      {/* Motivational message */}
      <div className="rounded bg-slate-100 p-2 text-center">
        {streak > 0 && (
          <p className="text-xs text-slate-700">
            🎉 Keep up the momentum! You're on a {streak}-day streak
          </p>
        )}
        {streak === 0 && adherence === 0 && (
          <p className="text-xs text-slate-600">
            Start taking your medicines to build a consistency streak
          </p>
        )}
        {streak === 0 && adherence > 0 && (
          <p className="text-xs text-slate-600">
            Mark your next dose to start a new consistency streak
          </p>
        )}
      </div>
    </Card>
  )
}
