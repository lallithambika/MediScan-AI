import { Calendar, AlertCircle } from "lucide-react"
import { Card } from "../ui/card"
import type { AllergyProfile } from "../../lib/types"

type Props = {
  allergies: AllergyProfile[]
}

export function AllergyTimeline({ allergies }: Props) {
  const allReactions = allergies
    .flatMap((allergy) =>
      (allergy.reactions || []).map((reaction) => ({
        ...reaction,
        allergyName: allergy.allergy,
        allergySeverity: allergy.severity,
      })),
    )
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  if (allReactions.length === 0) {
    return (
      <Card className="text-center space-y-2 py-4">
        <Calendar className="h-6 w-6 text-slate-400 mx-auto" />
        <p className="text-sm text-slate-600">No reaction history recorded</p>
        <p className="text-xs text-slate-500">
          Log reactions when they occur to track patterns
        </p>
      </Card>
    )
  }

  return (
    <Card className="space-y-3">
      <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
        <Calendar className="h-4 w-4 text-slate-600" />
        <p className="text-sm font-semibold text-slate-900">Reaction Timeline</p>
      </div>

      <div className="space-y-2 max-h-96 overflow-y-auto">
        {allReactions.map((reaction, idx) => {
          const date = new Date(reaction.date)
          const isRecent = Date.now() - date.getTime() < 7 * 24 * 60 * 60 * 1000

          return (
            <div key={`${reaction.date}-${idx}`} className="pb-2 border-l-2 border-slate-300 pl-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-semibold text-slate-900">
                      {reaction.allergyName}
                    </p>
                    {isRecent && (
                      <span className="text-xs bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded">
                        Recent
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {date.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                  {reaction.symptoms.length > 0 && (
                    <div className="flex items-center gap-2 mt-1">
                      <AlertCircle className="h-3 w-3 text-slate-500" />
                      <p className="text-xs text-slate-700">
                        {reaction.symptoms.join(", ")}
                      </p>
                    </div>
                  )}
                  {reaction.notes && (
                    <p className="text-xs text-slate-600 italic mt-1 bg-slate-50 px-2 py-1 rounded">
                      {reaction.notes}
                    </p>
                  )}
                </div>
                <span
                  className={`text-xs font-semibold px-2 py-0.5 rounded flex-shrink-0 ${
                    reaction.severity === "high"
                      ? "bg-rose-100 text-rose-700"
                      : reaction.severity === "medium"
                        ? "bg-amber-100 text-amber-700"
                        : "bg-blue-100 text-blue-700"
                  }`}
                >
                  {reaction.severity}
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </Card>
  )
}
