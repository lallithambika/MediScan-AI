import { AlertTriangle, ShieldAlert, ShieldCheck } from "lucide-react"
import { Card } from "../ui/card"
import type { DrugConflict, Medicine, Prescription } from "../../lib/types"

function countDuplicates(medicines: Medicine[]): number {
  const seen = new Set<string>()
  let duplicates = 0
  for (const medicine of medicines) {
    const key = medicine.name.toLowerCase()
    if (seen.has(key)) duplicates += 1
    seen.add(key)
  }
  return duplicates
}

export function PrescriptionInsights({
  currentPrescription,
  conflicts,
}: {
  currentPrescription: Prescription | null
  conflicts: DrugConflict[]
}) {
  const medicines = currentPrescription?.medicines ?? []
  const duplicateCount = countDuplicates(medicines)
  const allergyRisks = medicines.filter((medicine) => medicine.riskLevel === "allergy_risk").length
  const unverified = medicines.filter((medicine) => medicine.verificationStatus !== "verified").length
  const highRiskConflicts = conflicts.filter((item) => item.riskLevel === "high").length

  return (
    <Card className="space-y-3">
      <h3 className="text-sm font-semibold text-slate-900">Prescription Intelligence</h3>
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-lg border border-slate-200 bg-white p-2">Duplicates: <strong>{duplicateCount}</strong></div>
        <div className="rounded-lg border border-slate-200 bg-white p-2">Unverified: <strong>{unverified}</strong></div>
        <div className="rounded-lg border border-slate-200 bg-white p-2">Allergy Risks: <strong>{allergyRisks}</strong></div>
        <div className="rounded-lg border border-slate-200 bg-white p-2">Interactions: <strong>{conflicts.length}</strong></div>
      </div>
      {highRiskConflicts > 0 ? (
        <p className="text-xs text-red-700 flex items-center gap-1"><ShieldAlert className="h-4 w-4" />High risk interactions detected.</p>
      ) : conflicts.length > 0 ? (
        <p className="text-xs text-amber-700 flex items-center gap-1"><AlertTriangle className="h-4 w-4" />Interaction warnings found.</p>
      ) : (
        <p className="text-xs text-emerald-700 flex items-center gap-1"><ShieldCheck className="h-4 w-4" />No known interactions from dataset.</p>
      )}
    </Card>
  )
}
