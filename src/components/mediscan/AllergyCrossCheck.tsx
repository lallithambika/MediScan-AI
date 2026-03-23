import { AlertTriangle, CheckCircle } from "lucide-react"
import { Card } from "../ui/card"
import type { AllergyProfile, Medicine } from "../../lib/types"
import { getMedicinesForAllergy } from "../../lib/allergyDatabase"
import { findConflictingMedicines } from "../../lib/medicineMatchingUtils"

type Props = {
  allergies: AllergyProfile[]
  medicines: Medicine[]
}

export function AllergyCrossCheck({ allergies, medicines }: Props) {
  const conflicts = allergies
    .flatMap((allergy) => {
      const dangerousMeds = getMedicinesForAllergy(allergy.allergy)
      
      // Use smart medicine matching instead of substring comparison
      const matchingMeds = dangerousMeds
        .flatMap((dangerous) =>
          findConflictingMedicines(dangerous, medicines).map((match) => ({
            ...match,
            dangerous,
          }))
        )
        .filter((c, i, arr) => arr.findIndex((x) => x.medicine.id === c.medicine.id) === i) // deduplicate
      
      return matchingMeds.map((med) => ({
        allergy: allergy.allergy,
        allergyId: allergy.id,
        allergyName: allergy.allergy,
        allergySeverity: allergy.severity,
        medicineName: med.medicine.name,
        medicineId: med.medicine.id,
        matchConfidence: med.confidence,
      }))
    })
    .filter((c, i, arr) => arr.findIndex((x) => x.medicineId === c.medicineId) === i) // deduplicate

  if (conflicts.length === 0) {
    return (
      <Card className="space-y-2 bg-emerald-50 border-emerald-200">
        <div className="flex items-start gap-2">
          <CheckCircle className="h-5 w-5 text-emerald-600 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-emerald-900">No Conflicts</p>
            <p className="text-xs text-emerald-800 mt-0.5">
              Your current allergies are safe with your prescribed medicines.
            </p>
          </div>
        </div>
      </Card>
    )
  }

  return (
    <Card className="space-y-2 bg-rose-50 border-rose-200">
      <div className="flex items-start gap-2">
        <AlertTriangle className="h-5 w-5 text-rose-600 mt-0.5" />
        <div className="flex-1">
          <p className="text-sm font-semibold text-rose-900">⚠️ Potential Conflicts</p>
          <p className="text-xs text-rose-800 mt-0.5 mb-2">
            These medicines may interact with your allergies:
          </p>
          <div className="space-y-2">
            {conflicts.map((conflict) => (
              <div
                key={`${conflict.medicineId}-${conflict.allergyId}`}
                className="bg-white rounded p-2 border border-rose-200"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-slate-900">
                      {conflict.medicineName}
                    </p>
                    <p className="text-xs text-slate-600">
                      conflicts with your allergy to{" "}
                      <span className="font-semibold text-rose-700">
                        {conflict.allergyName}
                      </span>
                    </p>
                  </div>
                  <span className={`text-xs font-semibold px-2 py-1 rounded ${
                    conflict.allergySeverity === "high"
                      ? "bg-rose-100 text-rose-700"
                      : conflict.allergySeverity === "medium"
                        ? "bg-amber-100 text-amber-700"
                        : "bg-blue-100 text-blue-700"
                  }`}>
                    {conflict.allergySeverity}
                  </span>
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-rose-800 mt-2">
            💊 Consult your doctor before taking these medicines.
          </p>
        </div>
      </div>
    </Card>
  )
}
