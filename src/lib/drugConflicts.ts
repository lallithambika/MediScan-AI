import { DRUG_RULES_MAP, toPairKey } from "./drugInteractionRules"
import type { DrugConflict, Medicine } from "./types"

function makeConflictId(pairKey: string) {
  return `conflict-${pairKey}`
}

export function collectActiveMedicines(
  current: Medicine[] = [],
  scheduled: Medicine[] = [],
  history: Medicine[] = [],
): Medicine[] {
  const all = [...current, ...scheduled, ...history]
  const seen = new Set<string>()
  return all.filter((medicine) => {
    const key = medicine.name.toLowerCase()
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export function detectDrugConflicts(activeMedicines: Medicine[]): DrugConflict[] {
  const conflicts: DrugConflict[] = []
  for (let i = 0; i < activeMedicines.length; i += 1) {
    for (let j = i + 1; j < activeMedicines.length; j += 1) {
      const medicineA = activeMedicines[i]
      const medicineB = activeMedicines[j]
      if (!medicineA || !medicineB) continue
      const pairKey = toPairKey(medicineA.name, medicineB.name)
      const rule = DRUG_RULES_MAP.get(pairKey)
      if (!rule) continue
      conflicts.push({
        id: makeConflictId(pairKey),
        medicineA: medicineA.name,
        medicineB: medicineB.name,
        pairKey,
        riskLevel: rule.riskLevel,
        note: rule.note,
      })
    }
  }
  return conflicts
}
