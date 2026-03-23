import { AlertTriangle, ShieldAlert, ShieldCheck } from "lucide-react"
import { Card } from "../ui/card"
import type { DrugConflict } from "../../lib/types"

export function DrugInteractionSummary({ conflicts }: { conflicts: DrugConflict[] }) {
  const highRisk = conflicts.filter((c) => c.riskLevel === "high").length
  const mediumRisk = conflicts.filter((c) => c.riskLevel === "medium").length
  const lowRisk = conflicts.filter((c) => c.riskLevel === "low").length
  const total = conflicts.length

  return (
    <Card className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-slate-900">Drug Interaction Profile</h3>
        <p className="text-xs text-slate-600 mt-1">Detected interactions across all medicines</p>
      </div>

      {total === 0 ? (
        <div className="flex items-center gap-3 p-3 bg-green-50 border border-green-200 rounded-lg">
          <ShieldCheck className="h-5 w-5 text-green-600 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-green-900">No interactions detected</p>
            <p className="text-xs text-green-700">Your medicines appear safe to use together</p>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* High Risk */}
          {highRisk > 0 && (
            <div className="flex items-center justify-between p-3 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-5 w-5 text-red-600" />
                <div>
                  <p className="text-sm font-medium text-red-900">High Risk</p>
                  <p className="text-xs text-red-700">{highRisk} detected interaction(s)</p>
                </div>
              </div>
              <span className="text-lg font-bold text-red-600">{highRisk}</span>
            </div>
          )}

          {/* Medium Risk */}
          {mediumRisk > 0 && (
            <div className="flex items-center justify-between p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-600" />
                <div>
                  <p className="text-sm font-medium text-amber-900">Medium Risk</p>
                  <p className="text-xs text-amber-700">{mediumRisk} detected interaction(s)</p>
                </div>
              </div>
              <span className="text-lg font-bold text-amber-600">{mediumRisk}</span>
            </div>
          )}

          {/* Low Risk */}
          {lowRisk > 0 && (
            <div className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-blue-600" />
                <div>
                  <p className="text-sm font-medium text-blue-900">Low Risk</p>
                  <p className="text-xs text-blue-700">{lowRisk} detected interaction(s)</p>
                </div>
              </div>
              <span className="text-lg font-bold text-blue-600">{lowRisk}</span>
            </div>
          )}

          <div className="pt-2 border-t border-slate-200">
            <p className="text-xs text-slate-600">
              Total: <strong>{total}</strong> interaction{total !== 1 ? "s" : ""} found
            </p>
          </div>
        </div>
      )}
    </Card>
  )
}
