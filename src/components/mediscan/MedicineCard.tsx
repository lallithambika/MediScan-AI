import { AlertTriangle, CheckCircle2, XCircle, ChevronRight, Calendar, Shield } from "lucide-react"
import { Badge } from "../ui/badge"
import { Card } from "../ui/card"
import type { Medicine } from "../../lib/types"
import { getExpiryInfo } from "../../lib/expiryUtils"

function statusMeta(status: Medicine["verificationStatus"], source?: string) {
  if (status === "verified") {
    const label = source ? `Verified (${source})` : "Verified"
    return { icon: CheckCircle2, label, className: "bg-emerald-100 text-emerald-700 border border-emerald-300" }
  }
  if (status === "uncertain") {
    const label = source ? `Uncertain (${source})` : "Uncertain"
    return { icon: AlertTriangle, label, className: "bg-amber-100 text-amber-700 border border-amber-300" }
  }
  return { icon: XCircle, label: "Not Found", className: "bg-red-100 text-red-700 border border-red-300" }
}

export function MedicineCard({ 
  medicine, 
  onClick,
  onEditExpiry
}: { 
  medicine: Medicine
  onClick?: () => void
  onEditExpiry?: (medicineId: string) => void
}) {
  const meta = statusMeta(medicine.verificationStatus, medicine.validationSource)
  const Icon = meta.icon
  const expiryInfo = getExpiryInfo(medicine.name, medicine.expiryDate)
  const confidenceScore = medicine.validationConfidenceScore ?? medicine.medicineConfidence ?? 0
  
  return (
    <Card
      className={`space-y-3 ${
        onClick ? "cursor-pointer hover:scale-105 hover:shadow-xl transition-all duration-300" : ""
      } ${
        medicine.verificationStatus === "not_found" ? "border-red-200 bg-red-50/30" :
        medicine.verificationStatus === "uncertain" ? "border-amber-200 bg-amber-50/20" :
        "border-emerald-200/50"
      }`}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") onClick()
            }
          : undefined
      }
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1">
          <div className="flex items-baseline gap-2">
            <p className="text-base font-bold text-slate-900">💊 {medicine.name}</p>
            {medicine.dosage && medicine.dosage !== "Not specified" && (
              <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded-full border border-blue-200">{medicine.dosage}</span>
            )}
          </div>
          <p className="text-xs text-slate-600 mt-1.5">
            📅 {medicine.frequency}
          </p>
          {/* Confidence bar */}
          {confidenceScore > 0 && (
            <div className="flex items-center gap-2 mt-2">
              <div className="flex-1 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    confidenceScore >= 80 ? "bg-emerald-500" :
                    confidenceScore >= 50 ? "bg-amber-500" : "bg-red-400"
                  }`}
                  style={{ width: `${confidenceScore}%` }}
                />
              </div>
              <span className="text-[10px] text-slate-500 shrink-0">{confidenceScore}% match</span>
            </div>
          )}
        </div>
        <div className="flex flex-col gap-1 items-end">
          <Badge className={`text-xs ${meta.className}`}>
            <Icon className="mr-1 h-3 w-3" /> {meta.label}
          </Badge>
          {medicine.validationSource && (
            <div className="flex items-center gap-1">
              <Shield className="h-3 w-3 text-slate-400" />
              <span className="text-[10px] text-slate-500">{medicine.validationSource}</span>
            </div>
          )}
          {onClick && <ChevronRight className="h-4 w-4 text-slate-400" />}
        </div>
      </div>

      {/* Expiry Status */}
      <div 
        className={`flex items-center justify-between p-2 rounded-lg border cursor-default ${
          expiryInfo.status === 'expired' 
            ? 'bg-red-50 border-red-200' 
            : expiryInfo.status === 'critical'
            ? 'bg-red-50 border-red-200'
            : expiryInfo.status === 'near-expiry'
            ? 'bg-yellow-50 border-yellow-200'
            : 'bg-green-50 border-green-200'
        }`}
      >
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4" />
          <div className="text-xs">
            <span className="font-semibold">
              {expiryInfo.status === "expired"
                ? "❌ Expired"
                : expiryInfo.status === "critical" || expiryInfo.status === "near-expiry"
                ? "⚠️ Expires soon"
                : "✅ Safe"}
            </span>
            {medicine.expiryDate && (
              <p className="text-slate-600">{new Date(medicine.expiryDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</p>
            )}
          </div>
        </div>
        {onEditExpiry && (
          <button
            onClick={(e) => {
              e.stopPropagation()
              onEditExpiry(medicine.id)
            }}
            className="px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200 rounded transition-colors"
            title="Edit expiry date"
          >
            {medicine.expiryDate ? "Edit" : "Add date"}
          </button>
        )}
      </div>

      {medicine.riskLevel === "allergy_risk" ? (
        <div className="space-y-1">
          <Badge className="bg-rose-100 text-rose-700">⚠️ Allergy Risk Detected</Badge>
          <p className="text-xs text-rose-700">This medicine may trigger a reaction.</p>
          {medicine.matchedAllergy ? (
            <p className="text-xs text-rose-700">Matched allergy: {medicine.matchedAllergy}</p>
          ) : null}
          {medicine.allergySeverity ? (
            <p className="text-xs text-rose-700">Severity: {medicine.allergySeverity}</p>
          ) : null}
          {medicine.alternativeSuggestion ? (
            <p className="text-xs text-rose-700">{medicine.alternativeSuggestion}</p>
          ) : null}
        </div>
      ) : (
        <Badge className="bg-green-100 text-green-700">✅ No allergy risk detected</Badge>
      )}

      {medicine.notes ? (
        <div className="bg-blue-50 rounded-lg p-2 border border-blue-200">
          <p className="text-xs text-blue-800">📝 {medicine.notes}</p>
        </div>
      ) : null}

      {/* Not Found warning */}
      {medicine.verificationStatus === "not_found" && (
        <div className="bg-red-50 rounded-lg p-2 border border-red-200">
          <p className="text-xs text-red-800 font-medium">⚠️ Not in verified database</p>
          <p className="text-xs text-red-700 mt-0.5">Verify this medicine name with your doctor or prescription.</p>
        </div>
      )}
    </Card>
  )
}

